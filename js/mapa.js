/* Mapa para marcar dónde está un sitio.
   El dibujo del mapa y la búsqueda de direcciones son de OpenStreetMap; la biblioteca que lo pinta (Leaflet)
   solo se carga cuando hace falta un mapa, para no frenar el resto de la web. */
(function () {
  var MR = window.MR, U = MR.ui;
  var P = MR.P, html = P.html, useState = P.useState, useEffect = P.useEffect, useRef = P.useRef;
  var Icono = U.Icono, t = MR.t;

  var M = MR.mapa = {
    TESELAS: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    BUSCADOR: "https://nominatim.openstreetmap.org",
    CENTRO: { lat: 40.2, lng: -3.2, zoom: 5 },   /* vista de partida cuando todavía no hay ningún punto */
    PAUSA: 1100,                                  /* el buscador pide no pasar de una consulta por segundo */
    ultimo: null                                  /* el último mapa creado (para diagnóstico y pruebas) */
  };
  var ATRIBUCION = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';
  var PIN = '<svg viewBox="0 0 30 38" width="30" height="38" aria-hidden="true"><path d="M15 1C7.27 1 1 7.2 1 14.85 1 24.5 12.3 35 14.2 36.7a1.2 1.2 0 0 0 1.6 0C17.7 35 29 24.5 29 14.85 29 7.2 22.73 1 15 1z" fill="currentColor" stroke="#fff" stroke-width="2"/><circle cx="15" cy="14.6" r="5" fill="#fff"/></svg>';

  /* ---------- carga de la biblioteca ---------- */
  var carga = null;
  M.cargar = function () {
    if (window.L && window.L.map) return Promise.resolve(window.L);
    if (carga) return carga;
    carga = new Promise(function (ok, mal) {
      var faltan = 2, roto = false;
      var css = document.createElement("link"), guion = document.createElement("script");
      function hecho() { if (roto || --faltan > 0) return; if (window.L && window.L.map) ok(window.L); else fallo(); }
      function fallo() { if (roto) return; roto = true; carga = null; css.remove(); guion.remove(); mal(new Error("mapa")); }
      css.rel = "stylesheet"; css.href = "vendor/leaflet.css"; css.onload = hecho; css.onerror = fallo;
      guion.src = "vendor/leaflet.js"; guion.onload = hecho; guion.onerror = fallo;
      document.head.appendChild(css); document.head.appendChild(guion);
    });
    return carga;
  };

  /* ---------- búsqueda de sitios y direcciones ---------- */
  var ultimaConsulta = 0;
  function pedir(url) {
    var espera = Math.max(0, M.PAUSA - (Date.now() - ultimaConsulta));
    ultimaConsulta = Date.now() + espera;
    return new Promise(function (ok) { setTimeout(ok, espera); }).then(function () {
      var corte = typeof AbortController === "function" ? new AbortController() : null;
      var reloj = setTimeout(function () { if (corte) corte.abort(); }, 12000);
      return fetch(url, { signal: corte ? corte.signal : undefined, headers: { Accept: "application/json" } })
        .then(function (r) { if (!r.ok) throw new Error("buscador " + r.status); return r.json(); })
        .then(function (d) { clearTimeout(reloj); return d; }, function (e) { clearTimeout(reloj); throw e; });
    });
  }
  function lugar(x) {
    if (!x || typeof x !== "object") return null;
    var punto = MR.puntoLimpio({ lat: Number(x.lat), lng: Number(x.lon) });
    if (!punto) return null;
    var a = (x.address && typeof x.address === "object") ? x.address : {};
    function txt(v) { return typeof v === "string" ? v.trim() : ""; }
    var trozos = txt(x.display_name).split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    var nombre = txt(x.name) || trozos[0] || t("Sitio sin nombre");
    if (trozos[0] === nombre) trozos.shift();
    var calle = txt(a.road) || txt(a.pedestrian) || txt(a.footway) || txt(a.square) || txt(a.path);
    return {
      punto: punto, nombre: nombre.slice(0, 120), resto: trozos.slice(0, 6).join(", ").slice(0, 200),
      ciudad: (txt(a.city) || txt(a.town) || txt(a.village) || txt(a.municipality) || txt(a.hamlet)).slice(0, 80),
      direccion: (calle ? calle + (txt(a.house_number) ? ", " + txt(a.house_number) : "") : "").slice(0, 120)
    };
  }
  M.buscar = function (texto) {
    return pedir(M.BUSCADOR + "/search?format=jsonv2&addressdetails=1&limit=5&accept-language=" + encodeURIComponent(MR.idioma)
      + "&q=" + encodeURIComponent(texto)).then(function (d) { return (Array.isArray(d) ? d : []).map(lugar).filter(Boolean); });
  };
  M.direccionDe = function (punto) {
    return pedir(M.BUSCADOR + "/reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=" + encodeURIComponent(MR.idioma)
      + "&lat=" + punto.lat + "&lon=" + punto.lng).then(lugar);
  };

  /* Por dónde empieza el mapa si la ficha no tiene punto: cerca del último que marcaste. */
  M.inicio = function () {
    var p = MR.puntoLimpio(MR.local.leer("ultimo-punto", null));
    if (!p) {
      var mejor = null;
      MR.store.activas().forEach(function (f) {
        var q = f.det ? MR.puntoLimpio(f.det.punto) : null;
        if (q && (!mejor || (f.modificado || 0) > mejor.cuando)) mejor = { punto: q, cuando: f.modificado || 0 };
      });
      p = mejor ? mejor.punto : null;
    }
    return p ? { lat: p.lat, lng: p.lng, zoom: 13 } : M.CENTRO;
  };

  /* ---------- el mapa en sí ----------
     p: punto, editable, vista (cuando cambia, el mapa se centra en el punto), alCambiar(punto), etiqueta, pequeno */
  function Lienzo(p) {
    var caja = useRef(null), vivo = useRef(null);
    var e1 = useState("cargando"), fase = e1[0], setFase = e1[1];
    var e2 = useState(false), sinDibujo = e2[0], setSinDibujo = e2[1];
    var ultimo = useRef(p); ultimo.current = p;
    var lat = p.punto ? p.punto.lat : null, lng = p.punto ? p.punto.lng : null;

    useEffect(function () {
      var activo = true, mapa = null, obs = null;
      M.cargar().then(function (L) {
        if (!activo || !caja.current) return;
        var q = ultimo.current, ed = !!q.editable;
        var ini = q.punto ? { lat: q.punto.lat, lng: q.punto.lng, zoom: 16 } : M.inicio();
        mapa = L.map(caja.current, { center: [ini.lat, ini.lng], zoom: ini.zoom, scrollWheelZoom: false, boxZoom: false,
          dragging: ed, touchZoom: ed, doubleClickZoom: ed, keyboard: ed });
        mapa.attributionControl.setPrefix(false);
        var capa = L.tileLayer(M.TESELAS, { maxZoom: 19, attribution: ATRIBUCION }).addTo(mapa);
        var buenas = 0;
        capa.on("tileload", function () { buenas++; if (activo) setSinDibujo(false); });
        capa.on("tileerror", function () { if (activo && !buenas) setSinDibujo(true); });
        var icono = L.divIcon({ className: "mapa-pin", iconSize: [30, 38], iconAnchor: [15, 37], html: PIN });
        var marcador = null;
        function avisar(ll) {
          var limpio = MR.puntoLimpio({ lat: ll.lat, lng: ll.lng });
          if (limpio && ultimo.current.alCambiar) ultimo.current.alCambiar(limpio);
        }
        function pintar(pt, centrar) {
          if (!pt) { if (marcador) { marcador.remove(); marcador = null; } return; }
          if (!marcador) {
            marcador = L.marker([pt.lat, pt.lng], { icon: icono, draggable: ed, keyboard: false, autoPan: true }).addTo(mapa);
            if (ed) marcador.on("dragend", function () { avisar(marcador.getLatLng().wrap()); });
          } else marcador.setLatLng([pt.lat, pt.lng]);
          if (centrar) mapa.setView([pt.lat, pt.lng], Math.max(mapa.getZoom(), 17));
        }
        if (ed) mapa.on("click", function (e) { avisar(e.latlng.wrap()); });
        pintar(q.punto, false);
        /* Si el hueco cambia de tamaño (al desplegar «Más detalles», al girar el móvil), el mapa se recoloca. */
        if (window.ResizeObserver) { obs = new ResizeObserver(function () { if (mapa) mapa.invalidateSize(); }); obs.observe(caja.current); }
        vivo.current = { pintar: pintar, vista: q.vista };
        M.ultimo = mapa;
        setFase("listo");
      }, function () { if (activo) setFase("error"); });
      return function () {
        activo = false; vivo.current = null;
        if (obs) obs.disconnect();
        if (mapa) { if (M.ultimo === mapa) M.ultimo = null; mapa.remove(); }
      };
    }, []);

    useEffect(function () {
      var m = vivo.current;
      if (!m) return;
      var centrar = p.vista !== m.vista;
      m.vista = p.vista;
      m.pintar(p.punto, centrar);
    }, [lat, lng, p.vista, fase]);

    return html`<div class=${"mapa" + (p.pequeno ? " pequeno" : "")} data-mapa=${fase} role="group" aria-label=${p.etiqueta}>
      <div class="mapa-lienzo" ref=${caja}></div>
      ${fase === "cargando" && html`<p class="mapa-nota">${t("Cargando el mapa…")}</p>`}
      ${fase === "error" && html`<p class="mapa-nota" role="alert">${t("No se ha podido cargar el mapa. Si hay un punto guardado, no se pierde.")}</p>`}
      ${fase === "listo" && sinDibujo && html`<p class="mapa-nota abajo">${t("Sin conexión no se ve el dibujo del mapa; el punto se guarda igual.")}</p>`}
    </div>`;
  }

  /* El mapa de una ficha: solo enseña el punto. */
  U.MapaPunto = function (p) {
    var punto = MR.puntoLimpio(p.punto);
    if (!punto) return null;
    return html`<${Lienzo} punto=${punto} pequeno=${true} etiqueta=${t("Mapa con el punto de {titulo}", { titulo: p.titulo || "" })} />`;
  };

  /* El campo del formulario: buscar el sitio, usar la ubicación del móvil o tocar el mapa.
     p: campo, ficha, alRellenar(cambios) — el punto se pone siempre; ciudad y dirección, solo si estaban vacías. */
  U.CampoPunto = function (p) {
    var det = p.ficha.det || {};
    var punto = MR.puntoLimpio(det.punto);
    var e1 = useState(!!punto), abierto = e1[0], setAbierto = e1[1];
    var e2 = useState(null), q = e2[0], setQ = e2[1];              /* null: aún no se ha escrito; se propone el título y la ciudad */
    var e3 = useState(null), resultados = e3[0], setResultados = e3[1];
    var e4 = useState(""), tarea = e4[0], setTarea = e4[1];        /* "" | buscando | ubicando */
    var e5 = useState(null), aviso = e5[0], setAviso = e5[1];      /* { texto, error } */
    var e6 = useState(0), vista = e6[0], setVista = e6[1];
    var vivo = useRef(true), nVista = useRef(0);
    var ultimo = useRef(p); ultimo.current = p;
    useEffect(function () { return function () { vivo.current = false; }; }, []);

    var propuesto = [p.ficha.titulo, det.direccion, det.ciudad]
      .filter(function (x) { return typeof x === "string" && x.trim() && !/^https:\/\//.test(x.trim()); })
      .map(function (x) { return x.trim(); }).join(", ");
    var texto = q === null ? propuesto : q;

    function vacio(k) { var d = ultimo.current.ficha.det || {}; return !(typeof d[k] === "string" && d[k].trim()); }
    function centrar() { nVista.current++; setVista(nVista.current); }
    /* Pone el punto y, de paso, lo que falte de ciudad y dirección. Devuelve si ha rellenado algo. */
    function poner(r) {
      var cambios = { punto: r.punto }, relleno = false;
      if (r.ciudad && vacio("ciudad")) { cambios.ciudad = r.ciudad; relleno = true; }
      if (r.direccion && vacio("direccion")) { cambios.direccion = r.direccion; relleno = true; }
      ultimo.current.alRellenar(cambios);
      MR.local.guardar("ultimo-punto", r.punto);
      return relleno;
    }
    function buscar() {
      var txt = texto.trim();
      if (!txt || tarea) return;
      setQ(texto);   /* desde aquí el texto es el tuyo: ya no sigue al título ni a la dirección */
      setTarea("buscando"); setAviso(null); setResultados(null);
      M.buscar(txt).then(function (lista) {
        if (!vivo.current) return;
        setTarea(""); setResultados(lista);
        if (!lista.length) setAviso({ texto: t("No he encontrado nada con ese texto. Prueba con la dirección, o mueve el mapa y toca donde esté."), error: true });
      }, function () {
        if (!vivo.current) return;
        setTarea("");
        setAviso({ texto: t("No se ha podido buscar. Comprueba la conexión; mientras tanto puedes tocar el punto en el mapa."), error: true });
      });
    }
    function elegir(r) {
      var relleno = poner(r);
      centrar(); setResultados(null);
      setAviso({ texto: relleno ? t("Punto puesto. He rellenado lo que faltaba de ciudad y dirección: revísalo.") : t("Punto puesto.") });
    }
    function ubicar() {
      if (tarea) return;
      if (!navigator.geolocation) { setAviso({ texto: t("Este navegador no deja saber tu ubicación."), error: true }); return; }
      setTarea("ubicando"); setAviso(null); setResultados(null);
      navigator.geolocation.getCurrentPosition(function (pos) {
        if (!vivo.current) return;
        setTarea("");
        var pt = MR.puntoLimpio({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        if (!pt) { setAviso({ texto: t("No he podido saber dónde estás. Vuelve a probar o busca el sitio por su nombre."), error: true }); return; }
        poner({ punto: pt });
        centrar();
        setAviso({ texto: t("Punto puesto donde estás ahora.") });
        if (!vacio("ciudad") && !vacio("direccion")) return;
        /* Si falta la ciudad o la dirección, se pregunta cuál corresponde a ese punto. Si no contesta, no pasa nada. */
        M.direccionDe(pt).then(function (r) {
          if (!vivo.current || !r) return;
          var ahora = MR.puntoLimpio((ultimo.current.ficha.det || {}).punto);
          if (!ahora || ahora.lat !== pt.lat || ahora.lng !== pt.lng) return;   /* el punto ya es otro */
          var cambios = {};
          if (r.ciudad && vacio("ciudad")) cambios.ciudad = r.ciudad;
          if (r.direccion && vacio("direccion")) cambios.direccion = r.direccion;
          if (!Object.keys(cambios).length) return;
          ultimo.current.alRellenar(cambios);
          setAviso({ texto: t("Punto puesto donde estás ahora. He rellenado lo que faltaba de ciudad y dirección: revísalo.") });
        }, function () {});
      }, function (e) {
        if (!vivo.current) return;
        setTarea("");
        setAviso({ texto: e && e.code === 1
          ? t("No tengo permiso para ver tu ubicación. Puedes darlo en los ajustes del navegador, o buscar el sitio por su nombre.")
          : t("No he podido saber dónde estás. Vuelve a probar o busca el sitio por su nombre."), error: true });
      }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
    }
    function tocado(pt) { ultimo.current.alRellenar({ punto: pt }); MR.local.guardar("ultimo-punto", pt); setAviso(null); }
    function quitar() { p.alRellenar({ punto: null }); setAviso(null); setResultados(null); }

    return html`<fieldset class="campo ancho campo-punto" data-campo="punto">
      <legend>${t(p.campo.etiqueta)}</legend>
      ${!abierto && html`<div class="acciones">
          <button type="button" class="boton secundario pequeno" data-accion="abrir-mapa" onClick=${function () { setAbierto(true); }}><${Icono} n="lugar" t=${15} />${t("Marcar en el mapa")}</button>
        </div>
        <span class="ayuda">${t("Para dejar guardado dónde está: búscalo, usa tu ubicación o toca el mapa.")}</span>`}
      ${abierto && html`
        <div class="mapa-buscar" role="search">
          <input class="entrada" id="campo-punto-buscar" type="search" enterkeyhint="search" autocomplete="off" spellcheck=${false}
            value=${texto} placeholder=${t("Nombre del sitio o dirección")} aria-label=${t("Buscar en el mapa")}
            onInput=${function (e) { setQ(e.target.value); }}
            onKeyDown=${function (e) { if (e.key === "Enter") { e.preventDefault(); buscar(); } }} />
          <button type="button" class="boton pequeno" data-accion="buscar-mapa" disabled=${!!tarea || !texto.trim()} onClick=${buscar}>
            <${Icono} n="buscar" t=${15} />${tarea === "buscando" ? t("Buscando…") : t("Buscar")}</button>
        </div>
        ${resultados && resultados.length > 0 && html`<ul class="mapa-resultados" aria-label=${t("Resultados de la búsqueda")}>
          ${resultados.map(function (r, i) {
            return html`<li key=${i}><button type="button" onClick=${function () { elegir(r); }}><b>${r.nombre}</b>${r.resto && html`<span>${r.resto}</span>`}</button></li>`;
          })}
        </ul>`}
        <${Lienzo} punto=${punto} editable=${true} vista=${vista} alCambiar=${tocado} etiqueta=${t("Mapa para marcar el punto")} />
        <div class="acciones">
          <button type="button" class="boton secundario pequeno" data-accion="mi-ubicacion" disabled=${!!tarea} onClick=${ubicar}>
            <${Icono} n="localizar" t=${15} />${tarea === "ubicando" ? t("Buscando dónde estás…") : t("Usar mi ubicación")}</button>
          ${punto && html`<button type="button" class="boton secundario pequeno" data-accion="quitar-punto" onClick=${quitar}>${t("Quitar el punto")}</button>`}
        </div>
        ${aviso && html`<span class=${aviso.error ? "error-campo" : "ayuda fuerte"} role="status" data-aviso-mapa=${aviso.error ? "error" : "bien"}>${aviso.texto}</span>`}
        <span class="ayuda">${punto ? t("Toca el mapa para mover el punto, o arrastra el marcador para afinarlo.")
          : t("Todavía no hay punto. Busca el sitio, usa tu ubicación o toca el mapa donde esté.")}</span>`}
    </fieldset>`;
  };
})();
