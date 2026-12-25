/* Armazón: navegación, cabecera, estado de guardado y arranque. */
(function () {
  var MR = window.MR, U = MR.ui, V = MR.vistas;
  var P = MR.P, html = P.html, useState = P.useState, useEffect = P.useEffect;
  var Icono = U.Icono;
  var t = MR.t;
  var HOJAS_TRAER = { steam: U.HojaSteam, playnite: U.HojaSteam, anilist: U.HojaAnilist, lista: U.HojaLista };   /* (las demás se traen con un archivo) */

  var RUTAS_FIJAS = ["inicio", "fichas", "pendientes", "tiempo", "resumen", "mas", "ajustes", "papelera"];
  /* #nueva es el atajo «Añadir una ficha» del icono de la app: abre el formulario directamente. */
  var atajoNueva = (window.location.hash || "") === "#nueva";
  /* Lo que ha compartido otra app llega en la dirección (share_target del manifest). Se apunta en el dispositivo y la
     dirección se limpia ya, antes de que haya historial: así no se abre dos veces, ni se pierde si primero hay que
     entrar en la cuenta o acabar otra ficha. */
  (function () {
    try {
      var q = new URLSearchParams(window.location.search), o = { titulo: q.get("titulo"), texto: q.get("texto"), enlace: q.get("enlace") };
      if (!o.titulo && !o.texto && !o.enlace) return;
      MR.local.guardar("compartido", { datos: o, cuando: Date.now() });
      window.history.replaceState(null, "", window.location.pathname + window.location.hash);
    } catch (e) {}
  })();
  function leerRuta() {
    var h = (window.location.hash || "").replace(/^#/, "");
    if (RUTAS_FIJAS.indexOf(h) >= 0 || MR.catPorRuta(h)) return h;
    return "inicio";
  }
  function esLista(ruta) { return ruta === "fichas" || !!MR.catPorRuta(ruta); }

  /* Las pantallas en que se busca sin salir de ellas. */
  function seBusca(ruta) { return ruta === "pendientes" || esLista(ruta); }

  function enfocarBuscador() {
    var caja = ["buscar-global", "buscar-lista"].map(function (id) { return document.getElementById(id); }).find(function (x) { return x && x.offsetParent; });
    if (caja) { caja.focus(); caja.select(); }
    return !!caja;
  }

  function Sinc(p) {
    var S = p.S;
    var subiendo = S.guardando > 0;
    var estado = subiendo ? "guardando" : S.errorGuardado ? "error" : S.sinSubir > 0 ? "sin_subir" : (!S.enLinea || S.provisional) ? "sin_conexion" : "bien";
    var texto = { guardando: t("Guardando…"), error: t("Sin guardar"), sin_subir: t("Sin subir"), sin_conexion: t("Sin conexión"), bien: t("Guardado") }[estado];
    var titulo = estado === "error" ? S.errorGuardado
      : estado === "sin_subir" ? t("Hay cambios guardados en este dispositivo que se subirán cuando vuelva la conexión.")
      : estado === "sin_conexion" ? t("Estás viendo la copia de este dispositivo. Puedes seguir apuntando: se subirá al volver la conexión.")
      : t("Tus datos están guardados en tu cuenta.");
    var mal = estado === "error" || estado === "sin_subir" || estado === "sin_conexion";
    return html`<span class=${"sinc" + (mal ? " mal" : "")} title=${titulo} role="status" data-sinc=${estado}>
      <${Icono} n=${subiendo ? "recargar" : mal ? "sin_nube" : "nube"} t=${16} />${mal   /* el porqué, a un toque: en el móvil no hay ratón que lo enseñe */
        ? html`<button type="button" class="sinc-texto" onClick=${function () { MR.avisar(titulo, { clave: "sinc" }); }}>${texto}</button>`
        : html`<span class="sinc-texto">${texto}</span>`}
    </span>`;
  }

  function mensajeSesion(e) {
    var c = (e && e.code) || "";
    if (c === "auth/popup-closed-by-user" || c === "auth/cancelled-popup-request" || c === "auth/user-cancelled") return "";
    if (c === "auth/popup-blocked") return t("El navegador ha bloqueado la ventana de Google. Permite las ventanas emergentes para esta página o entra con correo y contraseña.");
    if (c === "auth/network-request-failed") return t("No hay conexión. Para entrar por primera vez en este dispositivo hace falta internet.");
    if (c === "auth/invalid-credential" || c === "auth/wrong-password" || c === "auth/user-not-found" || c === "auth/invalid-email" || c === "auth/missing-password")
      return t("El correo o la contraseña no son correctos.");
    if (c === "auth/too-many-requests") return t("Demasiados intentos. Espera unos minutos y vuelve a probar.");
    if (c === "auth/user-disabled") return t("Esta cuenta está desactivada.");
    if (c === "auth/unauthorized-domain") return t("Esta dirección no está autorizada en Firebase (Authentication → Settings → Authorized domains).");
    if (c === "auth/configuration-not-found") return t("El inicio de sesión todavía no está activado en el proyecto de Firebase (Authentication → Get started).");
    if (c === "auth/operation-not-allowed") return t("Esta forma de entrar no está activada en Firebase (Authentication → Sign-in method).");
    if (c === "auth/operation-not-supported-in-this-environment" || c === "auth/web-storage-unsupported")
      return t("Este navegador no deja entrar con Google aquí. Usa correo y contraseña.");
    if (c === "auth/weak-password") return t("La contraseña es demasiado corta: usa al menos 8 caracteres.");
    if (c === "auth/requires-recent-login") return t("Por seguridad, cierra la sesión, vuelve a entrar y repítelo.");
    return t("No se ha podido completar. Vuelve a intentarlo.") + (c ? " (" + c + ")" : "");
  }
  MR.mensajeSesion = mensajeSesion;

  function SelectorIdioma() {
    return html`<div class="idiomas" role="group" aria-label=${t("Idioma")}>
      ${MR.IDIOMAS.map(function (x) {
        return html`<button type="button" class="enlace" key=${x[0]} lang=${x[0]} data-idioma=${x[0]} aria-pressed=${MR.idioma === x[0]} onClick=${function () { MR.ponerIdioma(x[0]); }}>${x[1]}</button>`;
      })}
    </div>`;
  }

  /* Pantalla para entrar: con Google o con correo y contraseña. No hay registro: la cuenta es la tuya. */
  function Entrada() {
    var e1 = useState(""), correo = e1[0], setCorreo = e1[1];
    var e2 = useState(""), clave = e2[0], setClave = e2[1];
    var e3 = useState(""), ocupado = e3[0], setOcupado = e3[1];
    var e4 = useState(""), error = e4[0], setError = e4[1];
    var e5 = useState(""), aviso = e5[0], setAviso = e5[1];
    async function hacer(que, fn) {
      if (ocupado) return;
      setOcupado(que); setError(""); setAviso("");
      try { await fn(); } catch (e) { console.warn("sesión", e); setError(mensajeSesion(e)); }
      setOcupado("");
    }
    function google() { hacer("google", function () { return MR.nube.entrarConGoogle(); }); }
    function conCorreo(ev) {
      ev.preventDefault();
      hacer("correo", function () { return MR.nube.entrarConCorreo(correo.trim(), clave); });
    }
    function recordar() {
      if (!correo.trim()) { setAviso(""); setError(t("Escribe tu correo arriba y vuelve a pulsar.")); return; }
      hacer("recordar", function () {
        return MR.nube.recordarClave(correo.trim()).then(function () {
          setAviso(t("Si ese correo tiene cuenta, recibirás un mensaje para poner una contraseña nueva."));
        });
      });
    }
    return html`<div class="entrada-pagina">
      <div class="entrada-caja">
        <span class="logo"><${Icono} n="logo" t=${60} /></span>
        <span class="marca">${t("Bitácora")}</span>
        <p class="entrada-lema">${t("Tu registro de juegos, películas, series, libros, manga, sitios y viajes.")}</p>
        <button type="button" class="boton ancho" data-entrar="google" disabled=${!!ocupado} onClick=${google}>
          ${ocupado === "google" ? t("Abriendo Google…") : t("Continuar con Google")}</button>
        <div class="separador"><span>${t("o con correo y contraseña")}</span></div>
        <form class="entrada-form" onSubmit=${conCorreo}>
          <div class="campo"><label for="e-correo">${t("Correo")}</label>
            <input class="entrada" id="e-correo" type="email" autocomplete="username" autocapitalize="off" spellcheck=${false} required value=${correo} onInput=${function (e) { setCorreo(e.target.value); }} /></div>
          <div class="campo"><label for="e-clave">${t("Contraseña")}</label>
            <input class="entrada" id="e-clave" type="password" autocomplete="current-password" required value=${clave} onInput=${function (e) { setClave(e.target.value); }} /></div>
          <button type="submit" class="boton secundario ancho" data-entrar="correo" disabled=${!!ocupado}>${ocupado === "correo" ? t("Entrando…") : t("Entrar")}</button>
        </form>
        <button type="button" class="enlace" disabled=${!!ocupado} onClick=${recordar}>${t("He olvidado la contraseña")}</button>
        ${error && html`<p class="error-campo" role="alert">${error}</p>`}
        ${aviso && html`<p class="ayuda" role="status">${aviso}</p>`}
        <${SelectorIdioma} />
      </div>
    </div>`;
  }

  function Arranque(p) {
    var S = p.S;
    if (S.fase === "sin_sesion") return html`<${Entrada} />`;
    if (S.fase === "sin_configurar") {
      return html`<div class="arranque">
        <span class="marca">${t("Bitácora")}</span>
        <p><b>${t("Falta conectar la base de datos.")}</b></p>
        <p>${t("Copia los datos de tu proyecto de Firebase en js/firebase-config.js. Los pasos están en el archivo README.")}</p>
      </div>`;
    }
    if (S.fase === "error") {
      return html`<div class="arranque">
        <span class="marca">${t("Bitácora")}</span>
        <p><b>${t("No se han podido leer tus datos.")}</b></p>
        <p>${S.detalle}</p>
        <div class="acciones">
          <button type="button" class="boton" onClick=${function () { MR.store.reintentar(); }}>${t("Reintentar")}</button>
          ${S.usuario && html`<button type="button" class="boton secundario" onClick=${function () { MR.nube.salir(); }}>${t("Cerrar sesión")}</button>`}
        </div>
      </div>`;
    }
    return html`<div class="arranque" aria-busy="true">
      <span class="marca">${t("Bitácora")}</span>
      <span class="pulso"></span>
      <p>${S.lento ? t("Tus datos tardan en llegar. Sigo intentándolo; no hace falta recargar la página.") : t("Abriendo tus fichas…")}</p>
    </div>`;
  }

  function App() {
    var e0 = useState(0), tick = e0[1];
    var e1 = useState(leerRuta()), ruta = e1[0], setRuta = e1[1];
    var e2 = useState(null), abierta = e2[0], setAbierta = e2[1];
    /* { id, vez }: la ficha que se abre con una repetición ya empezada (viene del aviso de título repetido) */
    var eR = useState(null), repetir = eR[0], setRepetir = eR[1];
    var eL = useState(0), lista = eL[0], setLista = eL[1];
    var eU = useState(null), vuelta = eU[0], setVuelta = eU[1];
    var ePt = useState(null), puntuando = ePt[0], setPuntuando = ePt[1];
    var e3 = useState(null), form = e3[0], setForm = e3[1];
    var e4 = useState(""), busqueda = e4[0], setBusqueda = e4[1];
    var eD = useState(false), repetidas = eD[0], setRepetidas = eD[1];   /* la hoja de las fichas repetidas */
    var eP = useState(null), faltan = eP[0], setFaltan = eP[1];   /* la hoja de lo que falta y no está claro: { ids, hechas } */
    useEffect(function () { MR.completar.alVer = setFaltan; }, []);
    useEffect(function () { MR.completar.quieto = !!form; }, [form]);
    var eS = useState(null), traer = eS[0], setTraer = eS[1];   /* la hoja para traer cosas: { de: "steam", "playnite" (las otras tiendas), "anilist", "goodreads", "letterboxd", "googlemaps" o "lista", y con qué se abre } */
    function verTraer(de, datos) { setTraer(Object.assign({}, datos, { de: de })); }
    var eI = useState(null), imagen = eI[0], setImagen = eI[1];   /* el resumen de un año en una imagen: { anio, cuentas, cifras } */
    var S = MR.store.estado;

    useEffect(function () {
      function repintar() { tick(function (v) { return v + 1; }); }
      var baja = MR.store.suscribir(repintar);
      /* Si los datos han cambiado entre el primer pintado y esta suscripción, se pinta otra vez. */
      repintar();
      return baja;
    }, []);
    useEffect(function () { return MR.alCambiarIdioma(function () { tick(function (v) { return v + 1; }); }); }, []);
    useEffect(function () {
      function alCambiar() {
        setRuta(leerRuta());
        var el = document.getElementById("principal");
        if (el) el.scrollTop = 0;
      }
      window.addEventListener("hashchange", alCambiar);
      return function () { window.removeEventListener("hashchange", alCambiar); };
    }, []);

    /* Atajos: «/» va a buscar y «n» añade. No hacen nada mientras se escribe, con algo abierto o con Ctrl, Alt o Cmd. */
    var alAtajo = P.useRef(null);
    alAtajo.current = function (e) {
      if (S.fase !== "listo" || e.defaultPrevented || e.repeat || e.isComposing || e.ctrlKey || e.altKey || e.metaKey || MR.capas.hay()) return;
      if (e.target.closest && e.target.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "/") {
        if (enfocarBuscador()) e.preventDefault();
      } else if (e.key === "n" || e.key === "N") { e.preventDefault(); anadir(); }
    };
    useEffect(function () {
      function tecla(e) { alAtajo.current(e); }
      document.addEventListener("keydown", tecla);
      return function () { document.removeEventListener("keydown", tecla); };
    }, []);

    /* Si quedó algo a medio escribir (fallo al guardar, recarga), se recupera al abrir. */
    var listo = S.fase === "listo";
    useEffect(function () {
      if (!listo) return;
      var b = MR.local.leer("borrador", null);
      if (b && b.ficha && Date.now() - (b.cuando || 0) < 14 * 86400000) {
        setForm({ inicial: b.ficha, esNueva: !!b.esNueva, recuperado: true, rechazada: !!b.rechazada, puesto: b.puesto, llegado: b.llegado });
        return;
      }
      if (b) MR.local.quitar("borrador");
      if (atajoNueva) {
        atajoNueva = false;
        try { window.history.replaceState(null, "", window.location.pathname + window.location.search); } catch (e) {}
        anadir();
      }
    }, [listo]);

    /* Algo apuntado sin conexión que el servidor no ha aceptado: se guarda en este dispositivo
       y se vuelve a abrir en el formulario (cuando no haya otro abierto) para no perderlo. */
    var e5 = useState(0), cola = e5[0], setCola = e5[1];
    useEffect(function () {
      MR.store.alRechazar(function (doc, esNueva) {
        var lista = MR.local.leer("rechazadas", []).filter(function (x) { return x && x.ficha && x.ficha.id !== doc.id; });
        lista.push({ ficha: doc, esNueva: !!esNueva, cuando: Date.now() });
        MR.local.guardar("rechazadas", lista);
        setCola(function (v) { return v + 1; });
      });
      return function () { MR.store.alRechazar(null); };
    }, []);
    useEffect(function () {
      if (!listo || form) return;
      /* Si hay un borrador pendiente de recuperar, primero ese; las rechazadas esperan en su lista. */
      if (MR.local.leer("borrador", null)) return;
      var lista = MR.local.leer("rechazadas", []);
      var x = lista[0];
      if (!x || !x.ficha) { if (lista.length) MR.local.guardar("rechazadas", lista.slice(1)); return; }
      MR.local.guardar("rechazadas", lista.slice(1));
      MR.local.guardar("borrador", { ficha: x.ficha, esNueva: !!x.esNueva, rechazada: true, cuando: Date.now() });
      setForm({ inicial: x.ficha, esNueva: !!x.esNueva, recuperado: true, rechazada: true });
    }, [listo, form, cola]);
    /* A los juegos de Steam les falta el género: se pone de fondo, cuando ya se ve todo y con lo último que hay en la cuenta. */
    var alDia = listo && !S.provisional;
    useEffect(function () {
      if (!alDia) return;
      var luego = setTimeout(function () { MR.steam.ponerGeneros().catch(function (e) { console.warn(e); }); }, 3000);
      return function () { clearTimeout(luego); };
    }, [alDia]);
    /* De vuelta de iniciar sesión en Steam: se abre la hoja, que trae los juegos. */
    useEffect(function () { if (listo && MR.steam.vuelta) verTraer("steam"); }, [listo]);
    /* Lo compartido, cuando no haya otra cosa a medias (el borrador y las rechazadas van primero). */
    useEffect(function () {
      if (!listo || form || MR.local.leer("borrador", null) || MR.local.leer("rechazadas", []).length) return;
      var x = MR.local.leer("compartido", null);
      if (!x) return;
      MR.local.quitar("compartido");
      var datos = x.datos && Date.now() - (x.cuando || 0) < 86400000 ? x.datos : null, lista = datos && MR.listaCompartida(datos);
      if (lista) { verTraer("lista", { texto: lista }); return; }
      var f = datos ? MR.fichaCompartida(datos, MR.local.leer("ultima-categoria", "videojuegos")) : null;
      if (f) setForm({ inicial: f, esNueva: true, modificada: true, compartida: true, llegado: f, sugerir: !!f.titulo && !f.det.mapa, entero: true });
    }, [listo, form, cola]);

    function ir(r) {
      if (leerRuta() === r) { var el = document.getElementById("principal"); if (el) el.scrollTop = 0; return; }
      MR.capas.despues(function () { window.location.hash = r; });
    }
    /* titulo: lo que se había buscado sin encontrarlo; el formulario se abre con él puesto y con sus sugerencias */
    function anadir(categoria, estado, titulo) {
      var suya = categoria || (MR.catPorRuta(ruta) || {}).id, ultima = MR.local.leer("ultima-categoria", "videojuegos"), f = MR.fichaNueva(suya || (titulo ? MR.queSera(titulo, ultima) : ultima));
      if (estado === "pendiente") { f.estado = "pendiente"; f.fin = null; }
      var llegado = titulo ? MR.conEnlace(f, titulo) : null;
      if (titulo) f = llegado || Object.assign(f, { titulo: titulo });
      MR.quitarAvisos();
      setForm({ inicial: f, esNueva: true, llegado: llegado, sugerir: !!titulo, entero: !!titulo, sabida: !!suya });
    }
    /* La expansión de un juego: con su título empezado y su plataforma. */
    function anadirExpansion(juego) {
      var f = MR.fichaNueva("videojuegos");
      f.titulo = juego.titulo + ": "; f.det = { genero: ["Expansión"] };
      if (juego.det && juego.det.plataforma) f.det.plataforma = MR.clonar(juego.det.plataforma);
      MR.quitarAvisos();
      setForm({ inicial: f, esNueva: true, sugerir: true });
    }
    function editar(ficha, modificada, campo) { MR.quitarAvisos(); setForm({ inicial: ficha, esNueva: false, modificada: !!modificada, campo: campo }); }
    /* Desde lo que no ha salido, y de vuelta a la hoja: el título, con sus sugerencias, o el mapa de un sitio. */
    function corregir(ficha) {
      var sitio = ficha.categoria === "comer";
      MR.quitarAvisos(); setForm({ inicial: ficha, esNueva: false, sugerir: !sitio, campo: sitio ? "campo-punto" : undefined, deVuelta: true });
    }
    /* Darlo por terminado desde una lista: la nota, y de vuelta a la lista. */
    function completar(ficha) { MR.quitarAvisos(); setForm({ inicial: ficha, esNueva: false, modificada: true, enLista: true }); }
    function terminar(ficha) { completar(MR.alCambiarEstado(ficha, "terminado")); }
    /* de una sin nota a la siguiente: se cierra de una vez, sin volver por todas */
    function pasarA(id) { setPuntuando(id); setAbierta(id); }
    /* Desde una lista, la ficha sabe cuáles van antes y después (serie: los ids, tal como estaban al abrirla). */
    var eS = useState(null), serie = eS[0], setSerie = eS[1];
    function abrir(id, ids) { setSerie(ids || null); setAbierta(id); }
    function pasar(id) { MR.quitarAvisos(); setPuntuando(null); setRepetir(null); setAbierta(id); }
    function abrirRepitiendo(id, vez) { setSerie(null); setRepetir(vez ? { id: id, vez: vez } : null); setAbierta(id); }
    /* Una ficha abierta desde otra (lo que se hizo en un viaje): al cerrarla se vuelve a la primera. */
    function abrirOtra(id) { setVuelta(id === vuelta ? null : abierta); setAbierta(id); }   /* (volver a la de antes no deja otra debajo) */
    function cerrarFicha() { setPuntuando(null); setAbierta(vuelta); setVuelta(null); setRepetir(null); }
    /* La búsqueda es de las listas: vale al pasar de una a otra, y al irse a otra pantalla se quita. */
    useEffect(function () { if (!seBusca(ruta)) setBusqueda(""); }, [ruta]);
    /* La lupa del móvil: el buscador está en las listas; desde otra pantalla se va a Fichas y, al llegar, se enfoca. */
    var vaABuscar = P.useRef(false);
    useEffect(function () { if (vaABuscar.current) { vaABuscar.current = false; enfocarBuscador(); } }, [ruta]);
    function irABuscar() { if (!enfocarBuscador() && ruta !== "fichas") { vaABuscar.current = true; ir("fichas"); } }
    function buscar(q) {
      setBusqueda(q);
      if (q && !seBusca(ruta)) ir("fichas");
    }

    /* Una lista con unas fichas concretas (las que hay detrás de una cifra del resumen). grupo: { texto, ids } */
    function verGrupo(r, grupo) { V.ponerGrupo(r, grupo); setBusqueda(""); ir(r); }

    /* Desde una ficha, todas las de una persona o una etiqueta. Se navega con la ficha ya cerrada (su capa del
       historial, retirada), y la lista se vuelve a montar por si ya se estaba en ella. */
    function verFiltro(filtro) {
      V.ponerFiltro(filtro); setBusqueda(""); setLista(function (n) { return n + 1; });
      setAbierta(null); setVuelta(null); setRepetir(null);
      setTimeout(function () { ir("fichas"); }, 0);
    }

    if (!listo) return html`<${Arranque} S=${S} /><${U.Avisos} />`;

    var fichas = MR.store.activas();
    var catRuta = MR.catPorRuta(ruta);
    var cuentas = {};
    fichas.forEach(function (f) { cuentas[f.categoria] = (cuentas[f.categoria] || 0) + 1; });
    var nPendientes = fichas.filter(function (f) { return f.estado === "pendiente"; }).length;
    var fichaAbierta = abierta ? MR.store.ficha(abierta) : null;
    if (fichaAbierta && fichaAbierta.borrado) fichaAbierta = null;
    var enSerie = null;
    if (fichaAbierta && serie && !vuelta) {
      var hay = serie.map(function (id) { return MR.store.ficha(id); }).filter(function (f) { return f && !f.borrado; });
      var aqui = hay.indexOf(fichaAbierta);
      if (aqui >= 0 && hay.length > 1) enSerie = { antes: hay[aqui - 1], despues: hay[aqui + 1], n: aqui + 1, total: hay.length };
    }

    function cerrarTraer() { setTraer(null); }
    function verMapa() {   /* los sitios recién traídos, en el mapa (que busca los que no tienen punto) */
      MR.mapa.alAbrir = true;
      setBusqueda(""); setLista(function (n) { return n + 1; });
      setTimeout(function () { ir(MR.cat("comer").ruta); }, 0);
    }
    var comun = { fichas: fichas, abrir: abrir, anadir: anadir, ir: ir, verTraer: verTraer, provisional: S.provisional, completar: completar, repetir: abrirRepitiendo };
    var vista;
    if (ruta === "inicio") vista = html`<${V.Inicio} ...${comun} verGrupo=${verGrupo} verRepetidas=${function () { setRepetidas(true); }} />`;
    else if (ruta === "pendientes") vista = html`<${V.Pendientes} ...${comun} terminar=${terminar} busqueda=${busqueda} buscar=${buscar} />`;
    else if (ruta === "ajustes") vista = html`<${V.Ajustes} ...${comun} />`;
    else if (ruta === "papelera") vista = html`<${V.Papelera} ...${comun} />`;
    else if (ruta === "tiempo") vista = html`<${V.Tiempo} ...${comun} />`;
    else if (ruta === "resumen") vista = html`<${V.Resumen} ...${comun} verGrupo=${verGrupo} verImagen=${setImagen} />`;
    else if (ruta === "mas") vista = html`<${V.Mas} ...${comun} />`;
    else vista = html`<${V.Fichas} key=${"lista" + lista} ...${comun} categoria=${catRuta ? catRuta.id : null} busqueda=${busqueda} buscar=${buscar} verFaltan=${setFaltan} />`;

    function NavItem(n) {
      return html`<button type="button" class="nav-item" aria-current=${n.activo ? "page" : undefined} onClick=${function () { ir(n.ruta); }}>
        ${n.sello ? html`<${U.Sello} categoria=${n.sello} />` : html`<${Icono} n=${n.icono} t=${18} />`}
        <span>${n.texto}</span>${n.cuenta !== undefined && html`<span class="cuenta">${n.cuenta}</span>`}
      </button>`;
    }

    return html`<div class="app">
      <button type="button" class="boton saltar" onClick=${function () { document.getElementById("principal").focus(); }}>${t("Saltar al contenido")}</button>
      <aside class="lateral">
        <span class="marca">${t("Bitácora")}</span>
        <button type="button" class="boton ancho" aria-keyshortcuts="n" onClick=${function () { anadir(); }}><${Icono} n="mas" t=${18} />${t("Añadir ficha")}<kbd aria-hidden="true">N</kbd></button>
        <nav class="nav-lista" aria-label=${t("Secciones")}>
          ${NavItem({ ruta: "inicio", icono: "inicio", texto: t("Inicio"), activo: ruta === "inicio" })}
          ${NavItem({ ruta: "fichas", icono: "fichas", texto: t("Todas las fichas"), activo: ruta === "fichas", cuenta: fichas.length || undefined })}
          ${NavItem({ ruta: "pendientes", icono: "pendiente", texto: t("Pendientes"), activo: ruta === "pendientes", cuenta: nPendientes || undefined })}
          ${NavItem({ ruta: "tiempo", icono: "tiempo", texto: t("Línea temporal"), activo: ruta === "tiempo" })}
          ${NavItem({ ruta: "resumen", icono: "resumen", texto: t("Resumen"), activo: ruta === "resumen" })}
        </nav>
        <nav class="nav-lista" aria-label=${t("Categorías")}>
          <span class="nav-titulo">${t("Categorías")}</span>
          ${MR.CATEGORIAS.map(function (c) {
            return NavItem({ ruta: c.ruta, sello: c.id, texto: t(c.nombre), activo: ruta === c.ruta, cuenta: cuentas[c.id] });
          })}
        </nav>
        <nav class="nav-lista" aria-label=${t("Otros")} style="margin-top:auto">
          ${NavItem({ ruta: "ajustes", icono: "ajustes", texto: t("Ajustes"), activo: ruta === "ajustes" })}
          ${NavItem({ ruta: "papelera", icono: "papelera", texto: t("Papelera"), activo: ruta === "papelera" })}
        </nav>
      </aside>

      <header class="barra">
        <span class="marca">${t("Bitácora")}</span>
        <label class="busqueda busqueda-ancha">
          <${Icono} n="buscar" t=${18} />
          <span class="solo-lector">${t("Buscar en todas las fichas")}</span>
          <input type="search" id="buscar-global" aria-keyshortcuts="/" placeholder=${t("Buscar por título, etiqueta, persona, año…")} value=${busqueda} onInput=${function (e) { buscar(e.target.value); }} />
          ${!busqueda && html`<kbd aria-hidden="true">/</kbd>`}
          ${busqueda && html`<button type="button" aria-label=${t("Borrar búsqueda")} onClick=${function () { setBusqueda(""); }}><${Icono} n="cerrar" t=${16} /></button>`}
        </label>
        ${MR.store.activas().length > 0 && html`<button type="button" class="boton-icono solo-movil" data-accion="buscar" aria-label=${t("Buscar en todas las fichas")} onClick=${irABuscar}><${Icono} n="buscar" /></button>`}
        <${Sinc} S=${S} />
      </header>

      <main class="principal" id="principal" tabindex="-1">
        ${S.errorGuardado && html`<div class="pagina" style="padding-bottom:0"><div class="banda aviso" role="alert">
          <${Icono} n="aviso" /><p>${S.errorGuardado}</p></div></div>`}
        <${U.Red} de=${ruta}>${vista}</${U.Red}>
      </main>

      <nav class="navinf" aria-label=${t("Secciones")}>
        <button type="button" aria-current=${ruta === "inicio" ? "page" : undefined} onClick=${function () { ir("inicio"); }}><${Icono} n="inicio" t=${22} />${t("Inicio")}</button>
        <button type="button" aria-current=${esLista(ruta) ? "page" : undefined} onClick=${function () { ir("fichas"); }}><${Icono} n="fichas" t=${22} />${t("Fichas")}</button>
        <button type="button" class="nav-mas" aria-label=${ruta === "pendientes" ? t("Añadir pendiente") : t("Añadir ficha")}
          onClick=${function () { if (ruta === "pendientes") anadir(V.pendientesDe || null, "pendiente"); else anadir(); }}><span class="redondo"><${Icono} n="mas" t=${24} /></span></button>
        <button type="button" data-nav="tiempo" aria-current=${ruta === "tiempo" ? "page" : undefined} onClick=${function () { ir("tiempo"); }}><${Icono} n="tiempo" t=${22} />${t("Línea")}</button>
        <button type="button" data-nav="mas" aria-current=${["mas", "pendientes", "resumen", "ajustes", "papelera"].indexOf(ruta) >= 0 ? "page" : undefined} onClick=${function () { ir("mas"); }}><${Icono} n="puntos" t=${22} />${t("Más")}</button>
      </nav>

      ${fichaAbierta && !form && html`<${U.Red} key=${fichaAbierta.id} de=${fichaAbierta.id} alCerrar=${cerrarFicha}>
        <${V.FichaAbierta} key=${fichaAbierta.id} ficha=${fichaAbierta} alCerrar=${cerrarFicha} abrirOtra=${abrirOtra} anadirExpansion=${anadirExpansion} pasarA=${pasarA} serie=${enSerie} pasar=${pasar} puntuando=${puntuando === fichaAbierta.id} verFiltro=${verFiltro} editar=${editar}
          repetir=${repetir && repetir.id === fichaAbierta.id ? repetir.vez : null} /></${U.Red}>`}
      ${form && html`<${U.Red} key=${form.inicial.id + (form.esNueva ? "n" : "e")} de=${form.inicial.id} alCerrar=${function () { setForm(null); }}>
        <${U.Formulario} key=${form.inicial.id + (form.esNueva ? "n" : "e")} sabida=${form.sabida} verLista=${function (x) { setForm(null); verTraer("lista", x); }} inicial=${form.inicial} esNueva=${form.esNueva} sugerir=${form.sugerir} entero=${form.entero} llegado=${form.llegado} puesto=${form.puesto} recuperado=${form.recuperado} rechazada=${form.rechazada} modificada=${form.modificada} campo=${form.campo} compartida=${form.compartida}
          alCerrar=${function () { setForm(null); }}
          alCompletar=${completar}
          alIrA=${function (id, vez) { setForm(null); abrirRepitiendo(id, vez); }}
          alGuardar=${function (g) { setForm(null); if (form.enLista) MR.avisar(t("Marcada como {estado}", { estado: MR.minus(MR.nombreEstado(g.categoria, g.estado)) }), { accion: { texto: t("Abrir la ficha"), hacer: function () { setAbierta(g.id); } } }); else if (!form.esNueva && !form.deVuelta) setAbierta(g.id); }} /></${U.Red}>`}
      ${traer && html`<${U.Red} de=${traer.de} alCerrar=${cerrarTraer}><${HOJAS_TRAER[traer.de] || U.HojaArchivo} ...${traer} alCerrar=${cerrarTraer} puntuar=${pasarA} verMapa=${verMapa} /></${U.Red}>`}
      ${repetidas && html`<${U.Red} de="repetidas" alCerrar=${function () { setRepetidas(false); }}><${U.HojaRepetidas} fichas=${fichas} alCerrar=${function () { setRepetidas(false); }} /></${U.Red}>`}
      ${faltan && !form && html`<${U.Red} de="portadas" alCerrar=${function () { setFaltan(null); }}><${U.HojaCompletar} ...${faltan} editar=${corregir} alCerrar=${function () { setFaltan(null); }} /></${U.Red}>`}
      ${imagen && html`<${U.Red} de=${imagen.anio} alCerrar=${function () { setImagen(null); }}><${U.ImagenDelAnio} ...${imagen} alCerrar=${function () { setImagen(null); }} /></${U.Red}>`}
      <${U.Avisos} />
      <${U.Dialogo} />
    </div>`;
  }

  /* Instalación como app: el navegador avisa cuando se puede ofrecer (Chrome, Edge, Android). */
  MR.instalacion = { evento: null, hecha: false };
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    MR.instalacion.evento = e;
    window.dispatchEvent(new Event("bitacola-instalable"));
  });
  window.addEventListener("appinstalled", function () {
    MR.instalacion.evento = null; MR.instalacion.hecha = true;
    window.dispatchEvent(new Event("bitacola-instalable"));
  });

  /* El service worker guarda la web en el dispositivo para que abra sin conexión, y trae las versiones nuevas.
     Como lo que se abre es la copia guardada, una versión nueva llega unos segundos después de abrir:
     - si acabas de abrir y no has tocado nada, la web se pone al día sola;
     - si ya estás haciendo algo, sale un aviso que no se va hasta que lo pulsas (o lo dejas para luego);
     - y como la app instalada puede pasar días abierta de fondo, se vuelve a mirar al volver a ella. */
  function registrarSW() {
    if (!("serviceWorker" in navigator) || window.__BITACOLA_SIN_SW) return;
    var sw = navigator.serviceWorker, teniaControl = !!sw.controller, registro = null, mirado = Date.now(), tocado = false;
    function alTocar() {
      tocado = true;
      window.removeEventListener("pointerdown", alTocar, true); window.removeEventListener("keydown", alTocar, true);
    }
    window.addEventListener("pointerdown", alTocar, true);
    window.addEventListener("keydown", alTocar, true);
    try {
      if (window.sessionStorage.getItem("bitacora:actualizada")) {
        window.sessionStorage.removeItem("bitacora:actualizada");
        MR.avisar(t("Web actualizada a la versión nueva."));
      }
    } catch (e) {}
    sw.register("sw.js").then(function (r) { registro = r; }).catch(function (e) { console.warn("sw", e); });
    sw.addEventListener("controllerchange", function () {
      if (!teniaControl) { teniaControl = true; return; }
      var fase = MR.store.estado.fase;
      if (!tocado && (fase === "listo" || fase === "sin_sesion") && !document.querySelector(".hoja, .dialogo")) {
        try { window.sessionStorage.setItem("bitacora:actualizada", "1"); } catch (e) {}
        window.location.reload();
        return;
      }
      MR.avisar(t("Hay una versión nueva de la web."), { fijo: true, clave: "version",
        accion: { texto: t("Actualizar"), hacer: function () { window.location.reload(); } } });
    });
    function mirar() {
      if (!registro || document.visibilityState !== "visible" || window.navigator.onLine === false) return;
      if (Date.now() - mirado < 5 * 60000) return;
      mirado = Date.now();
      registro.update().catch(function () {});
    }
    document.addEventListener("visibilitychange", mirar);
    window.addEventListener("online", mirar);
    setInterval(mirar, 30 * 60000);
  }

  function arrancar() {
    var raiz = document.getElementById("app");
    raiz.textContent = "";
    P.render(html`<${App} />`, raiz);
    MR.store.iniciar();
    registrarSW();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arrancar);
  else arrancar();
})();
