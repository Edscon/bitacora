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
    ultimo: null,                                 /* el último mapa creado (para diagnóstico y pruebas) */
    deSitios: null                                /* y el que enseña todos los sitios, si está a la vista */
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

  /* Al pulsar, Leaflet enfoca el mapa y el navegador desplaza la página para enseñarlo entero: el dedo o el ratón se
     queda en otro sitio y el toque se pierde. Se enfoca igual, pero sin mover la página. */
  function sinSaltos(mapa) {
    var el = mapa.getContainer();
    el.focus = function () { HTMLElement.prototype.focus.call(el, { preventScroll: true }); };
  }

  /* De ver el mundo entero a ver un portal. (Del 19 en adelante no hay dibujo más fino: se agranda el que hay.) */
  var JUNTOS = 26;   /* a menos píxeles que estos, dos puntos se tapan */
  var ZOOM = { minZoom: 2, maxZoom: 21 };
  function dibujo(L) { return L.tileLayer(M.TESELAS, { minZoom: 2, maxZoom: 21, maxNativeZoom: 19, attribution: ATRIBUCION }); }
  /* La rueda del ratón acerca y aleja solo cuando ya se ha tocado el mapa: si no, atraparía a quien baja por la página. */
  function conRueda(mapa) {
    mapa.on("focus", function () { mapa.scrollWheelZoom.enable(); });
    mapa.on("blur", function () { if (!mapa.aPantalla) mapa.scrollWheelZoom.disable(); });
  }
  /* El botón que pone un mapa a toda la pantalla y lo devuelve a su sitio. vivo.current.mapa: el mapa; quieto: si en su sitio no se arrastra. */
  function usarPantalla(vivo, quieto) {
    var e = useState(false), grande = e[0], setGrande = e[1];
    useEffect(function () {
      var mapa = vivo.current && vivo.current.mapa;
      if (!mapa) return;
      mapa.aPantalla = grande;
      mapa.scrollWheelZoom[grande ? "enable" : "disable"]();
      if (quieto) mapa.dragging[grande ? "enable" : "disable"]();
      mapa.invalidateSize({ animate: false });
      if (!grande) return;
      function tecla(ev) { if (ev.key === "Escape") { ev.preventDefault(); ev.stopImmediatePropagation(); setGrande(false); } }
      window.addEventListener("keydown", tecla, true);
      return function () { window.removeEventListener("keydown", tecla, true); };
    }, [grande]);
    var nombre = grande ? t("Cerrar el mapa grande") : t("Ver el mapa a toda la pantalla");
    return { clase: grande ? " a-pantalla" : "", boton: html`<button type="button" class="mapa-ampliar" data-accion="ampliar-mapa" aria-pressed=${grande} aria-label=${nombre} title=${nombre}
      onClick=${function () { setGrande(!grande); }}><${Icono} n=${grande ? "cerrar" : "ampliar"} t=${20} /></button>` };
  }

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
    var caja = Array.isArray(x.boundingbox) ? x.boundingbox.map(Number) : [];   /* sur, norte, oeste, este */
    var cajaBien = caja.length === 4 && caja.every(isFinite) && MR.puntoValido({ lat: caja[0], lng: caja[2] }) && MR.puntoValido({ lat: caja[1], lng: caja[3] });
    return {
      caja: cajaBien ? caja : null, conNumero: !!txt(a.house_number),
      punto: punto, nombre: nombre.slice(0, 120), resto: trozos.slice(0, 6).join(", ").slice(0, 200),
      osm: /^[nwr]/.test(txt(x.osm_type)) && /^\d+$/.test(String(x.osm_id)) ? x.osm_type.charAt(0).toUpperCase() + x.osm_id : "", tipo: txt(x.type),
      ciudad: (txt(a.city) || txt(a.town) || txt(a.village) || txt(a.municipality) || txt(a.hamlet)).slice(0, 80),
      direccion: (calle ? calle + (txt(a.house_number) ? ", " + txt(a.house_number) : "") : "").slice(0, 120)
    };
  }
  /* cerca: un punto de la zona donde se está mirando; lo que caiga por allí sale primero (no deja fuera lo demás). */
  M.buscar = function (texto, cerca) {
    var zona = "";
    if (MR.puntoValido(cerca)) {
      zona = "&viewbox=" + [Math.max(-180, cerca.lng - 0.6), Math.min(90, cerca.lat + 0.4), Math.min(180, cerca.lng + 0.6), Math.max(-90, cerca.lat - 0.4)]
        .map(function (n) { return Math.round(n * 1000) / 1000; }).join(",");
    }
    return pedir(M.BUSCADOR + "/search?format=jsonv2&addressdetails=1&limit=5&accept-language=" + encodeURIComponent(MR.idioma)
      + zona + "&q=" + encodeURIComponent(texto)).then(function (d) { return (Array.isArray(d) ? d : []).map(lugar).filter(Boolean); });
  };
  /* Con el mismo nombre salen también pueblos, casas y aparcamientos: primero, donde se come; y, entre ellos, los de esa ciudad. */
  M.deComer = function (x) { return /^(restaurant|fast_food|food_court|cafe|bar|pub|biergarten|ice_cream)$/.test(x.tipo); };
  M.primeroDeComer = function (lista, ciudad) {
    var c = MR.normalizar(ciudad || "");
    function peso(x) { return (M.deComer(x) ? 2 : 0) + (c && MR.normalizar(x.ciudad) === c ? 1 : 0); }
    return lista.map(function (x, i) { return { x: x, i: i }; }).sort(function (a, b) { return peso(b.x) - peso(a.x) || a.i - b.i; }).map(function (y) { return y.x; });
  };
  M.direccionDe = function (punto) {
    return pedir(M.BUSCADOR + "/reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=" + encodeURIComponent(MR.idioma)
      + "&lat=" + punto.lat + "&lon=" + punto.lng).then(lugar);
  };

  /* Qué se come en un sitio de OpenStreetMap, dicho por su número («N123»): «italian;pizza», o "" si no lo dice. */
  M.cocinaDe = function (numero) {
    return pedir(M.BUSCADOR + "/lookup?format=jsonv2&extratags=1&osm_ids=" + numero).then(function (d) {
      var e = Array.isArray(d) && d[0] && d[0].extratags;
      return e && typeof e.cuisine === "string" ? e.cuisine.toLowerCase() : "";
    });
  };

  /* Cómo se llama una ciudad en el idioma de la web («London» → «Londres»). */
  M.nombreDe = function (numero) {
    return pedir(M.BUSCADOR + "/lookup?format=jsonv2&osm_ids=" + numero + "&accept-language=" + encodeURIComponent(MR.idioma)).then(function (d) {
      return Array.isArray(d) && d[0] && typeof d[0].name === "string" ? d[0].name.trim().slice(0, 120) : "";
    });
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
  /* La zona en la que se está mirando, para que el buscador empiece por lo de cerca: el centro del mapa abierto
     (si no enseña medio país) o, si aún no hay mapa, el último punto marcado. null si no hay por dónde saberlo. */
  M.zona = function (soloMapa) {
    if (M.ultimo) {
      if (M.ultimo.getZoom() < 8) return null;
      var c = M.ultimo.getCenter().wrap();
      return MR.puntoLimpio({ lat: c.lat, lng: c.lng });
    }
    if (soloMapa) return null;   /* para lo que no admite adivinar: solo vale la zona que se está viendo */
    var i = M.inicio();
    return i === M.CENTRO ? null : { lat: i.lat, lng: i.lng };
  };
  /* Lleva el mapa abierto a un resultado sin poner el punto. Dice si ha podido. */
  M.acercar = function (r) {
    if (!M.ultimo || !r) return false;
    if (r.caja) M.ultimo.fitBounds([[r.caja[0], r.caja[2]], [r.caja[1], r.caja[3]]], { maxZoom: 17, animate: false });
    else M.ultimo.setView([r.punto.lat, r.punto.lng], 15, { animate: false });
    return true;
  };

  /* ---------- el mapa en sí ----------
     p: punto, editable, vista (cuando cambia, el mapa se centra en el punto), alCambiar(punto), etiqueta, pequeno;
     resultados (lo que ha salido al buscar) y alElegir(resultado) */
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
        var ini = q.punto ? { lat: q.punto.lat, lng: q.punto.lng, zoom: ed ? 17 : 16 } : M.inicio();
        mapa = L.map(caja.current, { center: [ini.lat, ini.lng], zoom: ini.zoom, scrollWheelZoom: false, boxZoom: false, minZoom: ZOOM.minZoom, maxZoom: ZOOM.maxZoom,
          dragging: ed, keyboard: ed });   /* (el de la ficha no se arrastra con un dedo, para poder bajar por la página; con dos, se acerca) */
        if (ed) conRueda(mapa);
        mapa.attributionControl.setPrefix(false); sinSaltos(mapa);
        var capa = dibujo(L).addTo(mapa);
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
        vivo.current = { mapa: mapa, pintar: pintar, vista: q.vista };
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

    /* Lo que ha salido al buscar se marca con su número y el mapa se acerca: al primero y a los que caen por su zona
       (los demás se quedan en la lista, para no acabar enseñando medio mundo). */
    useEffect(function () {
      var m = vivo.current, L = window.L, lista = p.resultados || [];
      if (!m || !lista.length) return;
      var marcas = lista.map(function (x, i) {
        return L.marker([x.punto.lat, x.punto.lng], { icon: L.divIcon({ className: "mapa-num", iconSize: [28, 28], html: String(i + 1) }), title: x.nombre, alt: x.nombre, keyboard: false, zIndexOffset: 100 - i })
          .on("click", function () { ultimo.current.alElegir(x); }).addTo(m.mapa);
      });
      m.mapa.fitBounds(lista.filter(function (x) { return MR.distancia(x.punto, lista[0].punto) < 30000; }).map(function (x) { return [x.punto.lat, x.punto.lng]; }), { maxZoom: 16, padding: [36, 36], animate: false });
      return function () { marcas.forEach(function (x) { x.remove(); }); };
    }, [p.resultados, fase]);

    var pantalla = usarPantalla(vivo, !p.editable);
    return html`<div class=${"mapa" + (p.pequeno ? " pequeno" : "") + pantalla.clase} data-mapa=${fase} role="group" aria-label=${p.etiqueta}>
      <div class="mapa-lienzo" ref=${caja}></div>
      ${fase === "listo" && pantalla.boton}
      ${fase === "cargando" && html`<p class="mapa-nota">${t("Cargando el mapa…")}</p>`}
      ${fase === "error" && html`<p class="mapa-nota" role="alert">${t("No se ha podido cargar el mapa. Si hay un punto guardado, no se pierde.")}</p>`}
      ${fase === "listo" && sinDibujo && html`<p class="mapa-nota abajo">${t("Sin conexión no se ve el dibujo del mapa; el punto se guarda igual.")}</p>`}
    </div>`;
  }

  /* Junta los sitios por zonas: los que caen a menos de 25 km de otro. Cada una se llama como la ciudad que más sale.
     { lista (la que más tiene, primero), lejos: si hay demasiada distancia para verlas todas a la vez, primera: por cuál empezar } */
  function zonasDe(con) {
    var grupos = [];
    con.forEach(function (x) {
      var juntos = grupos.filter(function (g) { return g.some(function (y) { return MR.distancia(x.punto, y.punto) < 25000; }); });
      grupos = grupos.filter(function (g) { return juntos.indexOf(g) < 0; });
      grupos.push([].concat.apply([x], juntos));
    });
    var nombres = {};
    var lista = grupos.map(function (g) {
      var veces = {}, mejor = "";
      g.forEach(function (x) { var c = typeof x.ficha.det.ciudad === "string" && x.ficha.det.ciudad.trim(); if (c) { veces[c] = (veces[c] || 0) + 1; if (!mejor || veces[c] > veces[mejor]) mejor = c; } });
      return { nombre: mejor || g[0].ficha.titulo, puntos: g.map(function (x) { return x.punto; }) };
    }).sort(function (a, b) { return b.puntos.length - a.puntos.length || MR.comparar(a.nombre, b.nombre); });
    lista.forEach(function (z) { if (nombres[z.nombre]) z.nombre += " " + (++nombres[z.nombre]); else nombres[z.nombre] = 1; });
    var lejos = lista.some(function (z) { return MR.distancia(z.puntos[0], lista[0].puntos[0]) > 300000; });
    var u = MR.puntoLimpio(MR.local.leer("ultimo-punto", null));
    var primera = u && lista.find(function (z) { return z.puntos.some(function (q) { return MR.distancia(q, u) < 25000; }); }) || lista[0] || null;
    return { lista: lista, lejos: lejos, primera: primera };
  }

  /* Los sitios guardados que no tienen punto: se buscan todos de una vez por su nombre, y se dice que sí o que no a
     cada uno. Si el enlace guardado ya dice dónde está, no se pregunta a nadie. p: fichas (las que no tienen punto) */
  function PonerPuntos(p) {
    var e1 = useState({}), hallado = e1[0], setHallado = e1[1];   /* id → { sitio, otros } | { nada } | { fallo } */
    var e2 = useState(false), buscando = e2[0], setBuscando = e2[1];
    var vivo = useRef(true);
    useEffect(function () {
      vivo.current = true;
      if (M.alAbrir === "buscar") { M.alAbrir = ""; buscarTodos(); }   /* (se ha pedido antes de llegar aquí) */
      return function () { vivo.current = false; };
    }, []);
    function apuntar(id, r) { setHallado(function (h) { var n = Object.assign({}, h); n[id] = r; return n; }); }
    /* seguro: es un sitio de comer y se ha buscado con su ciudad; solo esos se pueden poner todos de golpe */
    function candidato(lista, ciudad) { return lista.length ? { sitio: lista[0], otros: lista.slice(1), ciudad: ciudad, seguro: !!ciudad && M.deComer(lista[0]) } : { nada: true }; }
    function buscarUno(f) {
      var d = f.det || {}, enlace = typeof d.mapa === "string" && MR.leerPunto(d.mapa.trim());
      if (enlace) return Promise.resolve({ otros: [], seguro: true, sitio: { nombre: f.titulo, direccion: d.direccion || "", ciudad: d.ciudad || "", punto: enlace.punto } });
      var ciudad = String(d.ciudad || "").trim();
      return M.buscar(f.titulo + (ciudad ? ", " + ciudad : ""), ciudad ? null : M.zona()).then(function (l) { return candidato(M.primeroDeComer(l, ciudad), ciudad); });
    }
    function buscarTodos() {
      var cola = p.fichas.filter(function (f) { return !hallado[f.id] || hallado[f.id].fallo; });
      setBuscando(true);
      (function sigue() {
        var f = cola.shift();
        if (!vivo.current) return;
        if (!f) { setBuscando(false); return; }
        /* (de uno en uno, como pide el buscador; si falla, no se insiste con los demás) */
        buscarUno(f).then(function (r) { if (vivo.current) { apuntar(f.id, r); sigue(); } },
          function () { if (vivo.current) { apuntar(f.id, { fallo: true }); setBuscando(false); } });
      })();
    }
    function poner(fichas) {
      fichas.reduce(function (antes, f) {
        return antes.then(function () {
          var s = hallado[f.id].sitio, n = MR.clonar(f);
          n.det = Object.assign({}, n.det, { punto: s.punto });
          if (!n.det.ciudad && s.ciudad) n.det.ciudad = s.ciudad;
          if (!n.det.direccion && s.direccion) n.det.direccion = s.direccion;
          return MR.store.guardar(MR.prepararFicha(n));
        });
      }, Promise.resolve()).then(function () {
        MR.avisar(fichas.length === 1 ? t("«{titulo}» ya está en el mapa.", { titulo: fichas[0].titulo }) : t("{n} sitios más en el mapa.", { n: fichas.length }),
          { accion: { texto: t("Deshacer"), hacer: function () { fichas.forEach(function (f) { MR.store.guardar(f); }); } } });
      }, function () { MR.avisar(t("No se ha podido guardar. Vuelve a intentarlo."), { error: true }); });
    }
    var dudas = p.fichas.filter(function (f) { return hallado[f.id] && hallado[f.id].sitio; });
    var seguras = dudas.filter(function (f) { return hallado[f.id].seguro; });
    var nada = p.fichas.filter(function (f) { return hallado[f.id] && hallado[f.id].nada; });
    var fallo = p.fichas.some(function (f) { return hallado[f.id] && hallado[f.id].fallo; });
    var quedan = p.fichas.some(function (f) { return !hallado[f.id] || hallado[f.id].fallo; });
    return html`<section class="poner-puntos" data-poner-puntos=${p.fichas.length}>
      <p>${p.fichas.length === 1 ? t("Hay 1 sitio que no sale en el mapa.") : t("Hay {n} sitios que no salen en el mapa.", { n: p.fichas.length })}</p>
      ${(quedan || buscando) && html`<button type="button" class="boton pequeno" data-accion="buscar-puntos" disabled=${buscando} onClick=${buscarTodos}>
        <${Icono} n="buscar" t=${15} />${buscando ? t("Buscando…") : fallo ? t("No ha contestado: volver a buscar") : t("Buscar dónde están")}</button>`}
      ${dudas.length > 0 && html`<ul class="puntos-dudas" aria-label=${t("Resultados de la búsqueda")}>
        ${dudas.map(function (f) {
          var s = hallado[f.id].sitio;
          return html`<li key=${f.id} data-duda=${f.id}>
            <div><b>${f.titulo}</b><span>${[s.nombre === f.titulo ? "" : s.nombre, s.direccion, s.ciudad].filter(Boolean).join(" · ") || s.resto || t("Lo dice su enlace")}</span></div>
            <button type="button" class="boton pequeno" data-si=${f.id} aria-label=${t("Poner «{titulo}» en el mapa", { titulo: f.titulo })} onClick=${function () { poner([f]); }}>${t("Es este")}</button>
            <button type="button" class="boton secundario pequeno" data-no=${f.id} aria-label=${t("No es «{titulo}»", { titulo: f.titulo })} onClick=${function () { apuntar(f.id, candidato(hallado[f.id].otros, hallado[f.id].ciudad)); }}>${t("No")}</button></li>`;
        })}</ul>`}
      ${seguras.length > 1 && !buscando && html`<button type="button" class="boton secundario pequeno" data-accion="todos-puntos" onClick=${function () { poner(seguras); }}>${t("Poner los {n} que coinciden en nombre y ciudad", { n: seguras.length })}</button>`}
      ${nada.length > 0 && html`<p class="ayuda" role="status" data-nada=${nada.length}>${t("Sin encontrar: {sitios}. Ábrelos, pulsa Editar y márcalos en «Ubicación».", { sitios: nada.map(function (f) { return f.titulo; }).join(", ") })}</p>`}
    </section>`;
  }

  /* Todos los sitios de una lista en un solo mapa. Tocar un punto abre su ficha.
     p: fichas (las que pasan la búsqueda y los filtros), categoria, abrir(id) */
  U.MapaSitios = function (p) {
    var caja = useRef(null), vivo = useRef(null), ultimo = useRef(p); ultimo.current = p;
    var e1 = useState("cargando"), fase = e1[0], setFase = e1[1];
    var e2 = useState(false), sinDibujo = e2[0], setSinDibujo = e2[1];
    var con = [], sin = [];
    p.fichas.forEach(function (f) { var pt = MR.puntoLimpio(f.det && f.det.punto); if (pt) con.push({ ficha: f, punto: pt }); else sin.push(f); });
    var hay = con.length > 0;
    /* Dónde estoy: solo si se pide, y no se guarda en ningún sitio: al salir del mapa se olvida. */
    var e3 = useState(null), yo = e3[0], setYo = e3[1];
    var e4 = useState(false), ubicando = e4[0], setUbicando = e4[1];
    var e5 = useState(""), falloYo = e5[0], setFalloYo = e5[1];
    var montado = useRef(true);
    useEffect(function () { montado.current = true; return function () { montado.current = false; }; }, []);
    function ubicar() {
      if (ubicando) return;
      if (!navigator.geolocation) { setFalloYo(t("Este navegador no deja saber tu ubicación.")); return; }
      setUbicando(true); setFalloYo("");
      navigator.geolocation.getCurrentPosition(function (pos) {
        if (!montado.current) return;
        setUbicando(false);
        var pt = MR.puntoLimpio({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        if (pt) setYo(pt); else setFalloYo(t("No he podido saber dónde estás. Vuelve a probar."));
      }, function (e) {
        if (!montado.current) return;
        setUbicando(false);
        setFalloYo(e && e.code === 1 ? t("No tengo permiso para ver tu ubicación. Puedes darlo en los ajustes del navegador.") : t("No he podido saber dónde estás. Vuelve a probar."));
      }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
    }
    /* Las zonas donde tienes sitios, para ir de una a otra. Si están muy lejos entre sí, verlos todos a la vez no
       enseña nada: se empieza por la zona del último punto que marcaste. */
    var zonas = zonasDe(con), e6 = useState(null), elegida = e6[0], setElegida = e6[1];
    var zona = elegida === null ? (zonas.lejos ? zonas.primera : null) : zonas.lista.find(function (z) { return z.nombre === elegida; }) || null;
    function verZona(n) { setYo(null); setElegida(n); }
    var pantalla = usarPantalla(vivo, false);
    var cerca = yo ? con.map(function (x) { return { ficha: x.ficha, punto: x.punto, metros: MR.distancia(yo, x.punto) }; })
      .sort(function (a, b) { return a.metros - b.metros; }).slice(0, 5) : [];
    /* solo se vuelve a encuadrar cuando cambian los puntos, no cada vez que se guarda algo */
    var cuales = con.map(function (x) { return x.ficha.id + "," + x.punto.lat + "," + x.punto.lng; }).sort().join("|") + (yo ? "|yo," + yo.lat + "," + yo.lng : zona ? "|zona," + zona.nombre : "");
    var comoSon = con.map(function (x) { return x.ficha.id + x.ficha.estado + x.ficha.titulo; }).sort().join("|");

    useEffect(function () {
      if (!hay) return;
      var activo = true, mapa = null, obs = null;
      setFase("cargando");
      M.cargar().then(function (L) {
        if (!activo || !caja.current) return;
        mapa = L.map(caja.current, { center: [M.CENTRO.lat, M.CENTRO.lng], zoom: M.CENTRO.zoom, scrollWheelZoom: false, minZoom: ZOOM.minZoom, maxZoom: ZOOM.maxZoom });
        mapa.attributionControl.setPrefix(false); sinSaltos(mapa); conRueda(mapa);
        var grupo = L.featureGroup().addTo(mapa), marcaYo = null, dibujada = false, buenas = 0;
        function dibujar() {   /* (el dibujo se pide ya encuadrado, para no bajar trozos que no se van a ver) */
          if (dibujada) return;
          dibujada = true;
          var capa = dibujo(L).addTo(mapa);
          capa.on("tileload", function () { buenas++; if (activo) setSinDibujo(false); });
          capa.on("tileerror", function () { if (activo && !buenas) setSinDibujo(true); });
        }
        /* n: { donde, nombre, clase, html, tam, pie, dato, valor, hacer } */
        function marca(n) {
          var m = L.marker(n.donde, { title: n.nombre, alt: n.nombre, riseOnHover: true, autoPanOnFocus: false,
            icon: L.divIcon({ className: "mapa-pin" + n.clase, iconSize: n.tam, iconAnchor: n.pie, html: n.html }) });
          m.on("click", n.hacer);
          m.addTo(grupo);
          var el = m.getElement();
          if (!el) return;
          el.setAttribute("aria-label", n.nombre); el.dataset[n.dato] = n.valor;
          /* con el teclado, el mapa va hacia el punto enfocado; con el ratón no se mueve, que se perdería el clic */
          el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); n.hacer(); } });
          el.addEventListener("focus", function () { if (el.matches(":focus-visible")) mapa.panInside(m.getLatLng(), { padding: [36, 44], animate: false }); });
        }
        function como(x) { return x.ficha.titulo + " · " + MR.nombreEstado(x.ficha.categoria, x.ficha.estado); }
        function ponerUno(x) {
          marca({ donde: [x.punto.lat, x.punto.lng], nombre: como(x), clase: x.ficha.estado === "pendiente" ? " quiero" : "", html: PIN, tam: [30, 38], pie: [15, 37],
            dato: "sitio", valor: x.ficha.id, hacer: function () { ultimo.current.abrir(x.ficha.id); } });
        }
        /* Al tocarlo, el mapa se acerca hasta separarlos; si están en el mismo portal, sale la lista. */
        function ponerJuntos(l) {
          var caja = L.latLngBounds(l.map(function (x) { return [x.punto.lat, x.punto.lng]; })), centro = caja.getCenter();
          marca({ donde: centro, clase: " mapa-juntos" + (l.every(function (x) { return x.ficha.estado === "pendiente"; }) ? " quiero" : ""), html: "<b><span>" + l.length + "</span></b>", tam: [36, 36], pie: [18, 18],
            nombre: t("{n} sitios", { n: l.length }) + ": " + l.slice(0, 6).map(function (x) { return x.ficha.titulo; }).join(", ") + (l.length > 6 ? "…" : ""), dato: "juntos", valor: l.length,
            hacer: function () {
              if (MR.distancia(caja.getSouthWest(), caja.getNorthEast()) > 12) { mapa.fitBounds(caja, { padding: [60, 60], maxZoom: 20, animate: false }); return; }
              var d = document.createElement("div");
              d.className = "mapa-lista";
              l.forEach(function (x) {
                var b = document.createElement("button");
                b.type = "button"; b.className = "enlace"; b.textContent = como(x); b.dataset.enLista = x.ficha.id;
                b.addEventListener("click", function () { ultimo.current.abrir(x.ficha.id); });
                d.appendChild(b);
              });
              L.popup({ closeButton: false, offset: [0, -10], maxWidth: 240, maxHeight: 220 }).setLatLng(centro).setContent(d).openOn(mapa);
              d.firstChild.focus();
            } });
        }
        vivo.current = {
          mapa: mapa, puntos: "", lista: [], grupos: "",
          /* Los que a este zoom se taparían salen en un solo punto con cuántos son. Si no cambia quién va con quién, no se toca nada. */
          poner: function () {
            var z = mapa.getZoom(), l = [];
            this.lista.forEach(function (x) {
              var q = mapa.project([x.punto.lat, x.punto.lng], z), g = l.find(function (o) { return Math.abs(o.q.x - q.x) < JUNTOS && Math.abs(o.q.y - q.y) < JUNTOS; });
              if (g) g.cosas.push(x); else l.push({ q: q, cosas: [x] });
            });
            var clave = l.map(function (g) { return g.cosas.map(function (x) { return x.ficha.id; }).join("+"); }).join("|");
            if (clave === this.grupos) return;
            this.grupos = clave;
            mapa.closePopup(); grupo.clearLayers();
            l.forEach(function (g) { if (g.cosas.length > 1) ponerJuntos(g.cosas); else ponerUno(g.cosas[0]); });
          },
          pintar: function (lista, clave, yo, cerca, zona) {
            if (marcaYo) { marcaYo.remove(); marcaYo = null; }
            if (yo) marcaYo = L.marker([yo.lat, yo.lng], { interactive: false, keyboard: false, zIndexOffset: 500, icon: L.divIcon({ className: "mapa-yo", iconSize: [20, 20] }) }).addTo(mapa);
            this.lista = lista; this.grupos = "";
            if (this.puntos !== clave) { this.puntos = clave;
              /* sabiendo dónde estoy, se enseña eso y los tres sitios más próximos; si no, todos */
              var ver = yo ? [yo].concat(cerca.slice(0, 3).map(function (x) { return x.punto; })) : zona ? zona.puntos : lista.map(function (x) { return x.punto; });
              mapa.fitBounds(L.latLngBounds(ver.map(function (q) { return [q.lat, q.lng]; })), { padding: [36, 44], maxZoom: 16, animate: false }); }
            this.poner();
            dibujar();
          }
        };
        if (window.ResizeObserver) { obs = new ResizeObserver(function () { if (mapa) mapa.invalidateSize(); }); obs.observe(caja.current); }
        mapa.on("zoomend", function () { if (vivo.current) vivo.current.poner(); });
        M.deSitios = mapa;
        setFase("listo");
      }, function () { if (activo) setFase("error"); });
      return function () {
        activo = false; vivo.current = null;
        if (obs) obs.disconnect();
        if (mapa) { if (M.deSitios === mapa) M.deSitios = null; mapa.remove(); }
      };
    }, [hay]);
    useEffect(function () { if (vivo.current && hay) vivo.current.pintar(con, cuales, yo, cerca, zona); }, [cuales, comoSon, fase, MR.idioma]);

    var quiero = con.filter(function (x) { return x.ficha.estado === "pendiente"; }).length;
    var listaSin = html`<div class="lista">${sin.map(function (f) {
        return html`<button type="button" class="fila lt-enlace" key=${f.id} onClick=${function () { p.abrir(f.id); }}>
          <span class="fila-cuerpo"><span class="fila-titulo">${f.titulo}</span>${f.det && typeof f.det.ciudad === "string" && f.det.ciudad && html`<span class="fila-sub">${f.det.ciudad}</span>`}</span><${Icono} n="derecha" t=${18} /></button>`;
      })}</div>`;
    return html`<div class="mapa-sitios">
      ${hay && zonas.lista.length > 1 && html`<div class="faceta-ops mapa-zonas" role="group" aria-label=${t("Zona del mapa")}>
        <button type="button" class="opcion" data-zona="" aria-pressed=${!zona && !yo} onClick=${function () { verZona(""); }}>${t("Todo")}</button>
        ${zonas.lista.map(function (z) {
          return html`<button type="button" class="opcion" key=${z.nombre} data-zona=${z.nombre} aria-pressed=${zona === z && !yo} onClick=${function () { verZona(z.nombre); }}>${z.nombre} <small>${z.puntos.length}</small></button>`;
        })}</div>`}
      ${hay && html`<div class=${"mapa grande" + pantalla.clase} data-mapa=${fase} role="group" aria-label=${t("Mapa con todos los sitios")}>
        <div class="mapa-lienzo" ref=${caja}></div>
        ${fase === "listo" && pantalla.boton}
        ${fase === "cargando" && html`<p class="mapa-nota">${t("Cargando el mapa…")}</p>`}
        ${fase === "error" && html`<p class="mapa-nota" role="alert">${t("No se ha podido cargar el mapa. Si hay un punto guardado, no se pierde.")}</p>`}
        ${fase === "listo" && sinDibujo && html`<p class="mapa-nota abajo">${t("Sin conexión no se ve el dibujo del mapa.")}</p>`}
      </div>
      <div class="mapa-leyenda">
        ${con.length > quiero && html`<span data-leyenda="visitado"><i class="mapa-pin"></i>${MR.nombreEstado(p.categoria, "terminado")} <b>${con.length - quiero}</b></span>`}
        ${quiero > 0 && html`<span data-leyenda="quiero"><i class="mapa-pin quiero"></i>${MR.nombreEstado(p.categoria, "pendiente")} <b>${quiero}</b></span>`}
        <button type="button" class="boton secundario pequeno" data-accion="cerca" disabled=${ubicando || fase !== "listo"} onClick=${ubicar}><${Icono} n="localizar" t=${15} />${ubicando ? t("Buscando dónde estás…") : t("Qué tengo cerca")}</button>
      </div>
      ${falloYo && html`<p class="error-campo" role="alert">${falloYo}</p>`}
      ${yo && html`<section data-cerca="1"><p class="ayuda" role="status">${t("Lo más cerca de ti, en línea recta. Tu ubicación no se guarda.")}</p>
        <div class="lista">${cerca.map(function (x) {
          return html`<button type="button" class="fila lt-enlace" key=${x.ficha.id} onClick=${function () { p.abrir(x.ficha.id); }}>
            <span class="fila-cuerpo"><span class="fila-titulo">${x.ficha.titulo}</span><span class="fila-sub">${MR.nombreEstado(x.ficha.categoria, x.ficha.estado)}</span></span><b class="distancia">${MR.fmtDistancia(x.metros)}</b></button>`;
        })}</div></section>`}`}
      ${!hay && html`<div class="vacio"><h3>${t("Ningún sitio tiene punto en el mapa")}</h3></div>`}
      ${sin.length > 0 && html`<${PonerPuntos} key="poner" fichas=${sin} />`}
      ${sin.length > 0 && (hay ? html`<details class="mapa-sin" data-sin-punto=${sin.length}>
        <summary>${sin.length === 1 ? t("1 sitio sin punto en el mapa") : t("{n} sitios sin punto en el mapa", { n: sin.length })}</summary>
        ${listaSin}
      </details>` : html`<div data-sin-punto=${sin.length}>${listaSin}</div>`)}
    </div>`;
  };

  /* El mapa de una ficha: solo enseña el punto. */
  U.MapaPunto = function (p) {
    var punto = MR.puntoLimpio(p.punto);
    if (!punto) return null;
    return html`<${Lienzo} punto=${punto} pequeno=${true} etiqueta=${t("Mapa con el punto de {titulo}", { titulo: p.titulo || "" })} />`;
  };

  /* El bloque «Ubicación» del formulario. Lo primero es el enlace de Google Maps: si lleva dentro dónde está el sitio
     (o se pegan unas coordenadas), el punto se pone solo. Si no lo lleva —los enlaces cortos del móvil—, se puede
     buscar por el nombre, pegar su «código plus», usar la ubicación del móvil o tocar el mapa.
     p: campo, campoEnlace, ficha, alRellenar(fijos, siVacios, titulo) — lo de fijos se pone siempre; lo de siVacios, solo donde
     no hay nada; titulo, el nombre del sitio si venía pegado junto al enlace (solo se usa si la ficha aún no tiene título). */
  U.CampoPunto = function (p) {
    var det = p.ficha.det || {};
    var punto = MR.puntoLimpio(det.punto);
    var ce = p.campoEnlace || null;
    var enlace = ce && typeof det[ce.id] === "string" ? det[ce.id] : "";
    var enlaceBien = /^https:\/\/\S+$/.test(enlace.trim());
    /* mientras se escriben unas coordenadas a mano todavía no se da por malo: se leen al terminar */
    var enlaceMal = !!enlace.trim() && !enlaceBien && !/^\(?\s*-?\d[\d.,;\s-]*\)?$/.test(enlace.trim())
      && !/^[2-9CFGHJMPQRVWX]{1,8}(?:\+.*)?$/i.test(enlace.trim());   /* ni un código plus a medio escribir */
    var e1 = useState(!!punto), abierto = e1[0], setAbierto = e1[1];
    var e2 = useState(null), q = e2[0], setQ = e2[1];              /* null: aún no se ha escrito; se propone el título y la ciudad */
    var e3 = useState(null), resultados = e3[0], setResultados = e3[1];
    var e4 = useState(""), tarea = e4[0], setTarea = e4[1];        /* "" | buscando | ubicando */
    var e5 = useState(null), aviso = e5[0], setAviso = e5[1];      /* { texto, error } */
    var e6 = useState(0), vista = e6[0], setVista = e6[1];
    var vivo = useRef(true), nVista = useRef(0), nombrePegado = useRef("");
    var leido = useRef(enlace.trim());                             /* el último enlace en el que ya se ha mirado si lleva el punto */
    var ultimo = useRef(p); ultimo.current = p;
    useEffect(function () { return function () { vivo.current = false; }; }, []);

    var propuesto = [p.ficha.titulo, det.direccion, det.ciudad]
      .filter(function (x) { return typeof x === "string" && x.trim() && !/^https:\/\//.test(x.trim()); })
      .map(function (x) { return x.trim(); }).join(", ");
    var texto = q === null ? propuesto : q;
    /* Si el punto llega de fuera (al elegir el sitio en el título), el mapa se abre y va hacia él. */
    var cual = punto ? punto.lat + "," + punto.lng : "", mio = useRef(cual);
    useEffect(function () {
      if (cual && cual !== mio.current) { mio.current = cual; setAbierto(true); setResultados(null); setAviso(null); centrar(); }
    }, [cual]);
    /* Hay enlace, pero no dice dónde está y todavía no hay punto: se explica y se ofrece buscarlo. */
    var delEnlace = enlaceBien && !punto ? MR.leerPunto(enlace.trim()) : null;   /* el enlace lo dice, pero el punto se quitó */
    var sinPunto = enlaceBien && !punto && !delEnlace;

    function vacio(k) { var d = ultimo.current.ficha.det || {}; return !(typeof d[k] === "string" && d[k].trim()); }
    /* Todo lo que este bloque cambia en la ficha pasa por aquí, de una sola vez por gesto. */
    function rellenar(fijos, siVacios) {
      if (fijos.punto) mio.current = fijos.punto.lat + "," + fijos.punto.lng;
      var nombre = nombrePegado.current; nombrePegado.current = "";
      ultimo.current.alRellenar(fijos, siVacios, nombre);
    }
    function centrar() { nVista.current++; setVista(nVista.current); }
    /* Pone el punto y, de paso, lo que falte de ciudad y dirección. Devuelve si ha rellenado algo. */
    function poner(r, fijos) {
      var faltan = {}, relleno = false;
      if (r.ciudad && vacio("ciudad")) { faltan.ciudad = r.ciudad; relleno = true; }
      if (r.direccion && vacio("direccion")) { faltan.direccion = r.direccion; relleno = true; }
      rellenar(Object.assign({}, fijos, { punto: r.punto }), faltan);
      MR.local.guardar("ultimo-punto", r.punto);
      return relleno;
    }
    /* Si falta la ciudad o la dirección, se pregunta (una vez) cuál corresponde a ese punto. Si no contesta, no pasa nada. */
    function completar(pt, alRellenar) {
      if (!vacio("ciudad") && !vacio("direccion")) return;
      M.direccionDe(pt).then(function (r) {
        if (!vivo.current || !r) return;
        var ahora = MR.puntoLimpio((ultimo.current.ficha.det || {}).punto);
        if (!ahora || ahora.lat !== pt.lat || ahora.lng !== pt.lng) return;   /* el punto ya es otro */
        var faltan = {};
        if (r.ciudad && vacio("ciudad")) faltan.ciudad = r.ciudad;
        if (r.direccion && vacio("direccion")) faltan.direccion = r.direccion;
        if (!Object.keys(faltan).length) return;
        rellenar({}, faltan);
        setAviso({ texto: alRellenar });
      }, function () {});
    }
    /* Un punto que llega ya hecho (del enlace, de unas coordenadas o del móvil): se pone, se enseña y se completa. */
    function llegar(pt, fijos, mensaje, mensajeRelleno) {
      poner({ punto: pt }, fijos);
      setAbierto(true); centrar(); setResultados(null);
      setAviso({ texto: mensaje });
      completar(pt, mensajeRelleno);
    }

    function delEnlaceAlMapa(hay, fijos) {
      llegar(hay.punto, fijos,
        hay.vista ? t("El enlace solo dice qué zona se veía: he puesto el punto en el centro. Muévelo si no cae encima del sitio.")
          : t("He leído en el enlace dónde está y lo he puesto en el mapa."),
        hay.vista ? t("El enlace solo dice qué zona se veía: he puesto el punto en el centro y he rellenado lo que faltaba de ciudad y dirección. Revísalo.")
          : t("He leído en el enlace dónde está y lo he puesto en el mapa. También he rellenado lo que faltaba de ciudad y dirección: revísalo."));
    }

    /* Lo que se escribe o se pega en el enlace. entero: ha llegado de golpe (pegado) o se ha terminado de escribir.
       Devuelve el texto con el que se queda el campo. */
    function cambiarEnlace(bruto, entero) {
      var valor = String(bruto || "");
      var pasa = {}, antes = enlace.trim();
      if (!entero) { pasa[ce.id] = valor; rellenar(pasa); if (aviso) setAviso(null); return valor; }
      var limpio = valor.trim();
      var dentro = limpio.match(/https:\/\/\S+/);
      if (dentro) {
        /* «Nombre del sitio https://…», como lo comparte el móvil: el enlace va a su campo y el nombre, al título si aún no hay */
        var delante = limpio.slice(0, dentro.index).split(/[\r\n]+/).map(function (x) { return x.replace(/[\s:·|–—-]+$/, "").trim(); }).filter(Boolean);
        nombrePegado.current = (delante[0] || "").slice(0, 120);
        limpio = dentro[0];
      }
      if (limpio === leido.current) { if (limpio !== enlace || nombrePegado.current) { pasa[ce.id] = limpio; rellenar(pasa); } return limpio; }
      leido.current = limpio;
      if (MR.leerCodigoPlus(limpio)) {
        /* un código plus no es un enlace: va al buscador del mapa, que sabe leerlo */
        leido.current = ""; pasa[ce.id] = "";
        buscar(limpio, pasa);
        return "";
      }
      var hay = MR.leerPunto(limpio);
      if (hay && !/^https:\/\/\S+$/.test(limpio)) {
        /* unas coordenadas sueltas: no son un enlace, van derechas al punto */
        leido.current = ""; pasa[ce.id] = "";
        llegar(hay.punto, pasa, t("Punto puesto en esas coordenadas."), t("Punto puesto en esas coordenadas. He rellenado lo que faltaba de ciudad y dirección: revísalo."));
        return "";
      }
      pasa[ce.id] = limpio;
      if (hay) { delEnlaceAlMapa(hay, pasa); return limpio; }
      rellenar(pasa);
      var otro = /^https:\/\/\S+$/.test(limpio) && /^https:\/\/\S+$/.test(antes) && antes !== limpio;
      setAviso(punto && otro ? { texto: t("El punto del mapa sigue donde estaba. Si este enlace es de otro sitio, muévelo o quítalo.") } : null);
      return limpio;
    }
    /* Cuántas letras seguidas han entrado de una vez: una al teclear; muchas al pegar (aunque el largo total no cambie). */
    function entradas(viejo, nuevo) {
      var a = 0, tope = Math.min(viejo.length, nuevo.length);
      while (a < tope && viejo.charCodeAt(a) === nuevo.charCodeAt(a)) a++;
      var z = 0;
      while (z < tope - a && viejo.charCodeAt(viejo.length - 1 - z) === nuevo.charCodeAt(nuevo.length - 1 - z)) z++;
      return nuevo.length - a - z;
    }
    function alEscribirEnlace(e) {
      var valor = e.target.value;
      var deGolpe = /^insertFrom/.test(e.inputType || "") || entradas(enlace, valor) > 1;
      var queda = cambiarEnlace(valor, deGolpe);
      if (queda !== valor) e.target.value = queda;
    }
    function alTerminarEnlace(e) {
      var queda = cambiarEnlace(e.target.value, true);
      if (queda !== e.target.value) e.target.value = queda;
    }
    /* Lo que comparte el móvil llega en varias líneas (nombre, y debajo el enlace) y el campo se comería los saltos:
       se lee del portapapeles tal cual. Si es solo un enlace o un texto cualquiera, el pegado sigue su curso. */
    function alPegarEnlace(e) {
      var crudo = "";
      try { crudo = e.clipboardData.getData("text") || ""; } catch (x) { return; }
      if (!/\S\s+https:\/\/\S+/.test(crudo)) return;
      e.preventDefault();
      e.target.value = cambiarEnlace(crudo, true);
    }

    /* Lo que se prueba cuando el texto entero no da nada: sin el nombre («Bar, calle, ciudad» → «calle, ciudad») y,
       al final, solo con lo último («ciudad»). El buscador de OpenStreetMap exige que case todo lo escrito, así que
       un sitio que no tiene apuntado no sale ni con la dirección bien puesta. */
    function recortes(txt) {
      var partes = txt.split(",").map(function (x) { return x.trim(); }).filter(Boolean), salida = [];
      if (partes.length > 2) salida.push(partes.slice(1).join(", "));
      if (partes.length > 1) salida.push(partes[partes.length - 1]);
      return salida.map(function (x) { return { texto: x, falta: partes[0] }; });
    }
    function sinRed() {
      if (!vivo.current) return;
      setTarea("");
      setAviso({ texto: t("No se ha podido buscar. Comprueba la conexión; mientras tanto puedes tocar el punto en el mapa."), error: true });
    }
    /* Un código plus: el entero dice el punto sin consultar nada; al corto hay que saberle la población. */
    function conCodigoPlus(plus, fijos) {
      var puesto = t("Punto puesto con el código plus."), relleno = t("Punto puesto con el código plus. He rellenado lo que faltaba de ciudad y dirección: revísalo.");
      function mal(texto) { if (fijos) rellenar(fijos); setAbierto(true); setResultados(null); setAviso({ texto: texto, error: true }); }
      if (!plus.corto) {
        var entero = MR.puntoDeCodigoPlus(plus.codigo);
        if (entero) llegar(entero, fijos, puesto, relleno); else mal(t("Ese código plus no corresponde a ningún sitio. Revísalo."));
        return;
      }
      if (!plus.lugar) {
        /* sin población solo se cuenta desde el mapa que se está viendo, no desde el último sitio que se marcó */
        var zona = M.zona(true), pt = zona ? MR.puntoDeCodigoPlus(plus.codigo, zona) : null;
        if (pt) { llegar(pt, fijos, t("Punto puesto con el código plus, contando desde la zona que enseña el mapa. Comprueba que cae donde toca."), relleno); return; }
        mal(t("A ese código plus le falta la población. Escríbelo con ella detrás, como «C5M2+2G Barcelona»."));
        return;
      }
      if (fijos) rellenar(fijos);
      setAbierto(true); setTarea("buscando"); setAviso(null); setResultados(null);
      /* la población se busca sin dar preferencia a la zona del mapa: si este mira otra ciudad, saldría una calle
         de allí que se llama igual y el punto caería donde no es */
      M.buscar(plus.lugar).then(function (lista) {
        if (!vivo.current) return;
        setTarea("");
        var pt = lista.length ? MR.puntoDeCodigoPlus(plus.codigo, lista[0].punto) : null;
        if (pt) llegar(pt, null, puesto, relleno);
        else setAviso({ texto: t("No he encontrado «{lugar}» para situar el código plus. Deja detrás del código solo el nombre de la población.", { lugar: plus.lugar }), error: true });
      }, sinRed);
    }
    /* fijos: lo que hay que dejar puesto en la ficha a la vez (cuando el texto viene del campo del enlace). */
    function buscar(forzado, fijos) {
      var txt = (typeof forzado === "string" ? forzado : texto).trim();
      if (!txt) { if (fijos) rellenar(fijos); return; }
      setQ(typeof forzado === "string" ? forzado : texto);   /* desde aquí el texto es el tuyo: ya no sigue al título ni a la dirección */
      if (tarea) { if (fijos) rellenar(fijos); setAbierto(true); return; }   /* hay otra búsqueda en marcha: el texto queda en el buscador */
      var plus = MR.leerCodigoPlus(txt);
      if (plus) { conCodigoPlus(plus, fijos); return; }
      var hay = MR.leerPunto(txt);
      if (hay) {
        /* en el buscador también valen unas coordenadas o un enlace que las lleve */
        llegar(hay.punto, fijos, t("Punto puesto en esas coordenadas."), t("Punto puesto en esas coordenadas. He rellenado lo que faltaba de ciudad y dirección: revísalo."));
        return;
      }
      if (fijos) rellenar(fijos);
      if (/^https?:\/\/\S+$/i.test(txt)) {
        setResultados(null);
        setAviso({ texto: t("Ese enlace no lleva dentro dónde está el sitio. Busca por el nombre o por la dirección."), error: true });
        return;
      }
      setTarea("buscando"); setAviso(null); setResultados(null);
      var intentos = [{ texto: txt }].concat(recortes(txt)), n = 0, zona = M.zona();
      (function probar() {
        /* la preferencia por la zona del mapa es para el nombre; un recorte ya dice la calle o la población */
        M.buscar(intentos[n].texto, n ? null : zona).then(function (lista) {
          if (!vivo.current) return;
          if (!lista.length && n + 1 < intentos.length) { n++; probar(); return; }
          setTarea("");
          if (!lista.length) {
            setResultados(lista);
            setAviso({ texto: t("No he encontrado nada con ese texto. Prueba con la dirección o con el código plus del sitio, o mueve el mapa y toca donde esté."), error: true });
            return;
          }
          /* lo que sale de un recorte no es el sitio: sirve para acercar el mapa */
          setResultados(n ? lista.map(function (r) { return Object.assign({}, r, { aprox: true }); }) : lista);
          if (n) setAviso({ texto: t("No encuentro «{nombre}» en este mapa: no todos los sitios están en él. Esto es lo que sale con «{resto}»: elige lo que quede más cerca y toca después el mapa donde esté el sitio.", { nombre: intentos[n].falta, resto: intentos[n].texto }) });
        }, sinRed);
      })();
    }
    /* Al pedir el mapa se busca ya por el nombre: es lo que se iba a hacer con el siguiente toque. */
    function buscarNombre() {
      setAbierto(true);
      if (propuesto) buscar(propuesto);
      else setAviso({ texto: t("Escribe el nombre del sitio o su dirección en el buscador y pulsa Buscar.") });
    }
    function elegir(r) {
      if (r.aprox && !r.conNumero) {
        /* la calle o la población, no el sitio: el mapa se va allí y el punto lo pones tú, para no guardar uno que no es */
        if (!M.acercar(r)) return;
        if (r.ciudad && vacio("ciudad")) rellenar({}, { ciudad: r.ciudad });
        setResultados(null);
        setAviso({ texto: t("He llevado el mapa a {sitio}. Toca donde esté el sitio para poner el punto.", { sitio: r.nombre }) });
        return;
      }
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
        llegar(pt, null, t("Punto puesto donde estás ahora."), t("Punto puesto donde estás ahora. He rellenado lo que faltaba de ciudad y dirección: revísalo."));
      }, function (e) {
        if (!vivo.current) return;
        setTarea("");
        setAviso({ texto: e && e.code === 1
          ? t("No tengo permiso para ver tu ubicación. Puedes darlo en los ajustes del navegador, o buscar el sitio por su nombre.")
          : t("No he podido saber dónde estás. Vuelve a probar o busca el sitio por su nombre."), error: true });
      }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
    }
    function tocado(pt) { rellenar({ punto: pt }); MR.local.guardar("ultimo-punto", pt); setAviso(null); }
    function quitar() { rellenar({ punto: null }); setAviso(null); setResultados(null); }

    /* (lo que sale de un recorte es la calle o la población, no el sitio: no se marca) */
    var enMapa = !!resultados && resultados.length > 0 && !resultados[0].aprox;
    return html`<fieldset class="campo ancho campo-punto" data-campo="punto">
      <legend>${t(p.campo.etiqueta)}</legend>
      ${!abierto && !sinPunto && html`<div class="acciones"><button type="button" class="boton secundario pequeno" data-accion="abrir-mapa" onClick=${buscarNombre}><${Icono} n="buscar" t=${15} />${t("Buscarlo en el mapa")}</button></div>`}
      ${ce && html`
        <input class=${"entrada" + (enlaceMal ? " mal" : "")} id=${"campo-" + ce.id} type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck=${false}
          placeholder=${abierto || sinPunto ? t("Enlace de Google Maps") : t("O pega su enlace de Google Maps")} aria-label=${t(ce.etiqueta)} value=${enlace} aria-invalid=${enlaceMal}
          onInput=${alEscribirEnlace} onChange=${alTerminarEnlace} onPaste=${alPegarEnlace}
          onKeyDown=${function (e) { if (e.key === "Enter") { e.preventDefault(); alTerminarEnlace(e); } }} />
        ${enlaceMal && html`<span class="error-campo">${t("El enlace tiene que empezar por https://")}</span>`}
        ${!enlace.trim() && !punto && html`<span class="ayuda">${t("También valen unas coordenadas o su código plus.")}</span>`}
        ${sinPunto && html`<span class="ayuda" data-pista="sin-punto">${t("El enlace ya abrirá Google Maps, pero los cortos no dicen dónde está. Para verlo en este mapa, búscalo por el nombre o pega su código plus.")}</span>`}`}
      ${(sinPunto || delEnlace) && html`<div class="acciones">
        ${sinPunto && html`<button type="button" class="boton pequeno" data-accion="buscar-nombre" disabled=${!!tarea} onClick=${buscarNombre}><${Icono} n="buscar" t=${15} />${t("Buscarlo por el nombre")}</button>`}
        ${delEnlace && html`<button type="button" class="boton pequeno" data-accion="leer-enlace" onClick=${function () { delEnlaceAlMapa(delEnlace, null); }}><${Icono} n="lugar" t=${15} />${t("Poner en el mapa el sitio del enlace")}</button>`}
      </div>`}
      ${abierto && html`
        <div class="mapa-buscar" role="search">
          <input class="entrada" id="campo-punto-buscar" type="search" enterkeyhint="search" autocomplete="off" spellcheck=${false}
            value=${texto} placeholder=${t("Nombre, dirección o código plus")} aria-label=${t("Buscar en el mapa")}
            onInput=${function (e) { setQ(e.target.value); }}
            onKeyDown=${function (e) { if (e.key === "Enter") { e.preventDefault(); buscar(); } }} />
          <button type="button" class="boton pequeno" data-accion="buscar-mapa" disabled=${!!tarea || !texto.trim()} onClick=${buscar}>
            <${Icono} n="buscar" t=${15} />${tarea === "buscando" ? t("Buscando…") : t("Buscar")}</button>
        </div>
        ${resultados && resultados.length > 0 && html`<ul class=${"mapa-resultados" + (enMapa ? " con-numero" : "")} aria-label=${t("Resultados de la búsqueda")}>
          ${resultados.map(function (r, i) {
            return html`<li key=${i}><button type="button" onClick=${function () { elegir(r); }}><b>${r.nombre}</b>${r.resto && html`<span>${r.resto}</span>`}</button></li>`;
          })}
        </ul>`}
        <${Lienzo} punto=${punto} editable=${true} vista=${vista} alCambiar=${tocado} resultados=${enMapa ? resultados : null} alElegir=${elegir} etiqueta=${t("Mapa para marcar el punto")} />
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
