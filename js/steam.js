/* Traer los juegos de Steam y de otras tiendas. De las otras se trae el archivo de Playnite, un programa de ordenador que
   las junta todas (ninguna deja que otra web les pida tu lista).
   Los de Steam: la lista que Steam da de tu cuenta se convierte en fichas de videojuegos.
   Steam no deja que otra web le pida esa lista. Si está puesto el puente (MR.STEAM_PUENTE, de eines/steam), basta con
   iniciar sesión en Steam y él la trae. Si no, la web solo prepara el enlace y tú traes el texto: la clave y el número de
   la cuenta no se guardan ni se envían a ningún otro sitio. */
(function () {
  var MR = window.MR, U = MR.ui;
  var P = MR.P, html = P.html, useState = P.useState;
  var Icono = U.Icono;
  var t = MR.t;
  var RECIENTE = 30;            /* días: lo jugado desde entonces sale «En curso» */
  var DESCARTADOS = "steam-no"; /* los que se dejaron sin marcar, para no volver a proponerlos en este dispositivo */

  var clave = MR.claveTitulo;
  function limpio(nombre) { return typeof nombre === "string" ? nombre.replace(/[™®©]/g, "").replace(/\s+/g, " ").trim().slice(0, 300) : ""; }

  /* Las tiendas listan aparte las pruebas de un juego («… Open Beta») y algunas de sus partes («… - Multiplayer»). Son el mismo
     juego: si también está en la lista, sus horas se suman a él, y el juego guarda en «partes» el nombre de lo que ha sumado. */
  var PARTE = /^(.+?)[\s:–—-]*\(?\b((?:(?:open|closed|public|technical|limited)\s+)*(?:multiplayer|single[\s-]?player|campaign|zombies|alpha|beta|demo|playtest|test|testing|experimental|staging)(?:\s+(?:alpha|beta|test|server|branch|build|weekend))*)\)?$/i;
  function juntarPartes(l) {
    var por = {};
    l.forEach(function (j) { var k = clave(j.nombre); por[k] = por[k] || j; });
    return l.filter(function (j) {
      var m = PARTE.exec(j.nombre), el = m && por[clave(m[1])];
      if (!el || el === j) return true;
      el.horas += j.horas;
      if (j.ultima && (!el.ultima || j.ultima > el.ultima)) el.ultima = j.ultima;
      if (j.horas >= 1) el.partes = (el.partes || []).concat(m[2]);
      (j.tiendas || []).forEach(function (x) { if (el.tiendas.indexOf(x) < 0) el.tiendas.push(x); });
      return false;
    });
  }
  /* Lo último jugado, primero; y las horas, enteras. */
  function porFecha(l) {
    l.forEach(function (j) { j.horas = Math.round(j.horas); });
    return l.sort(function (x, y) { return (y.ultima || "").localeCompare(x.ultima || "") || y.horas - x.horas; });
  }

  /* Los juegos que se entienden de un texto que no ha llegado bien: en el móvil es fácil que se corte al copiarlo, que se
     pegue dos veces o que traiga saltos de línea en medio. Lo que falte no echa a perder lo demás. */
  function sueltos(texto) {
    return (texto.match(/\{(?:[^{}"]|"(?:[^"\\]|\\.)*")*\}/g) || []).map(function (x) {
      try {
        var g = JSON.parse(x.replace(/[\u0000-\u001f]+/g, "")), n = /"name"\s*:\s*("(?:[^"\\]|\\.)*")/.exec(x);
        if (n) g.name = JSON.parse(n[1].replace(/[\u0000-\u001f]+/g, " "));   /* (en el nombre, el salto suele caer en un espacio) */
        return g;
      } catch (e) { return null; }
    }).filter(function (g) { return g && g.appid; });
  }
  /* Lo pegado → { juegos: [{ app, nombre, horas, ultima (o null), partes }], lo último jugado primero; pocos: cuántos tienen menos
     de una hora; total y faltan: cuántos dice Steam que hay y cuántos no han llegado, si el texto se ha cortado (si no, 0) }. */
  function leer(texto) {
    var datos = null, total = 0;
    try { datos = JSON.parse(texto.slice(texto.indexOf("{"), texto.lastIndexOf("}") + 1)); } catch (e) {}
    var r = datos && typeof datos === "object" ? datos.response : null;
    if (!r || typeof r !== "object") {
      r = { games: sueltos(texto) };
      if (!r.games.length) throw { mensaje: /verify your\s+key/i.test(texto) ? t("Steam no reconoce esa clave. Vuelve a copiarla de «Ver mi clave».") : t("Aquí no hay ningún juego de Steam. Abre tu lista, selecciona todo el texto y cópialo.") };
      total = Number((/"game_count"\s*:\s*(\d+)/.exec(texto) || [])[1]) || 0;
    }
    if (!Array.isArray(r.games)) throw { mensaje: t("Steam no ha dado ningún juego. Comprueba el número de tu cuenta y que la clave sea tuya.") };
    var vistos = {};
    var l = juntarPartes(r.games.map(function (g) {
      var app = g && String(g.appid), nombre = limpio(g && g.name);
      if (!nombre || !/^\d{1,10}$/.test(app) || vistos[app]) return null;
      vistos[app] = true;
      var seg = Number(g.rtime_last_played);   /* (de lo jugado hace muchos años, Steam no sabe el día y da uno inventado) */
      return { app: app, nombre: nombre, horas: (Number(g.playtime_forever) || 0) / 60, ultima: seg > 1041379200 ? MR.hoy(new Date(seg * 1000)) : null };
    }).filter(Boolean));
    if (!l.length) throw { mensaje: t("La lista ha llegado sin los nombres de los juegos. Ábrela con el enlace de aquí.") };
    var juegos = porFecha(l.filter(function (j) { return j.horas >= 1; }));
    return { juegos: juegos, pocos: l.length - juegos.length, total: total, faltan: Math.max(0, total - Object.keys(vistos).length) };
  }

  /* El archivo que deja en el ordenador el complemento «Playnite Library Exporter» → como leer(), y cada juego con su
     tienda y su plataforma. Muchas tiendas no dicen las horas: esos van aparte, en sinHoras. */
  var PLATAFORMAS = [[/switch 2/i, "Switch 2"], [/switch/i, "Switch"], [/playstation 5/i, "PS5"], [/playstation 4/i, "PS4"], [/xbox series/i, "Xbox Series"], [/xbox one/i, "Xbox One"], [/pc|windows|linux|mac/i, "PC"]];
  function leerPlaynite(texto) {
    var datos = null;
    try { datos = JSON.parse(String(texto).replace(/^\uFEFF/, "")); } catch (e) {}
    var l = Array.isArray(datos) ? datos : datos && datos.games;
    if (!Array.isArray(l) || (l.length && !l.some(function (g) { return g && typeof g.name === "string" && "playniteId" in g; }))) throw { mensaje: t("Este no es el archivo de Playnite. Se llama «playnite-library.json».") };
    var por = {}, orden = [];
    l.forEach(function (g) {
      var nombre = limpio(g && g.name), k = clave(nombre);
      if (!k || g.hidden === true) return;
      var horas = Math.max(0, Number(g.playtimeSeconds) || 0) / 3600, dia = Date.parse(g.lastActivity), plats = Array.isArray(g.platforms) ? g.platforms.join("|") : "";
      var plat = PLATAFORMAS.find(function (x) { return x[0].test(plats); }), tienda = typeof g.sourceName === "string" ? g.sourceName.trim().slice(0, 40) : "";
      var ultima = dia > 1356998400000 && dia < Date.now() + 86400000 ? MR.hoy(new Date(dia)) : null, x = por[k];
      /* (el mismo juego en dos tiendas es uno: las horas se suman) */
      if (!x) { x = por[k] = { app: "", nombre: nombre, horas: 0, ultima: null, tiendas: [], plataforma: plat ? plat[1] : "PC" }; orden.push(x); }
      x.horas += horas;
      if (ultima && (!x.ultima || ultima > x.ultima)) x.ultima = ultima;
      if (tienda && x.tiendas.indexOf(tienda) < 0) x.tiendas.push(tienda);
      if (Number.isInteger(g.steamAppId) && g.steamAppId > 0) x.app = String(g.steamAppId);
      else if (!x.app) x.app = "p:" + k;
    });
    if (!orden.length) throw { mensaje: t("El archivo de Playnite no tiene ningún juego. Conecta tus tiendas en Playnite y vuelve a sacarlo.") };
    orden = juntarPartes(orden);
    var con = porFecha(orden.filter(function (x) { return x.horas >= 1; })), sin = orden.filter(function (x) { return x.horas < 1; });
    sin.forEach(function (x) { x.horas = 0; });
    sin.sort(function (x, y) { return MR.comparar(x.nombre, y.nombre); });
    return { juegos: con, sinHoras: sin, pocos: 0 };
  }

  /* Qué es nuevo y qué ya está apuntado. De lo apuntado solo cambian las horas, y solo si en Steam hay más. */
  function comparar(juegos, fichas) {
    var porApp = {}, porTitulo = {}, r = { nuevos: [], suben: [], iguales: 0 };
    fichas.forEach(function (f) {
      if (f.categoria !== "videojuegos" || f.ejemplo || !MR.entendida(f)) return;
      var m = /\/steam\/apps\/(\d+)\//.exec(f.portada || "") || /\/steam\/apps\/(\d+)\//.exec((f.sug && f.sug.portada) || "");
      if (m && !porApp[m[1]]) porApp[m[1]] = f;
      if (!porTitulo[clave(f.titulo)]) porTitulo[clave(f.titulo)] = f;
    });
    juegos.forEach(function (j) {
      var f = porApp[j.app] || porTitulo[clave(j.nombre)];
      if (!f) { r.nuevos.push(j); return; }
      var antes = Number(f.det && f.det.horas) || 0;
      if (f.estado !== "pendiente" && j.horas > antes) r.suben.push({ ficha: f, antes: antes, horas: j.horas });
      else r.iguales++;
    });
    return r;
  }
  function estadoDe(j) { return !j.horas ? "pendiente" : j.ultima && MR.diasDesde(new Date(j.ultima + "T12:00:00").getTime()) <= RECIENTE ? "en_curso" : "terminado"; }
  function aFicha(j, estado) {
    var f = MR.fichaNueva("videojuegos");
    f.titulo = j.nombre; f.estado = estado; f.fin = estado === "pendiente" ? null : j.ultima;
    f.det = { plataforma: j.plataforma || "PC" };
    if (j.horas) f.det.horas = j.horas;
    if (/^\d+$/.test(j.app)) f.portada = MR.sugerencias.caratulaDeSteam(j.app);
    return MR.prepararFicha(f);
  }

  /* Ir a iniciar sesión en Steam. El número al azar vuelve con la respuesta: así se sabe que se había pedido desde aquí. */
  function conectar() {
    var estado = Array.from(crypto.getRandomValues(new Uint8Array(16)), function (x) { return x.toString(16).padStart(2, "0"); }).join("");
    MR.local.guardar("steam-estado", { estado: estado, cuando: Date.now() });
    window.location.href = MR.STEAM_PUENTE + "/entrar?estat=" + estado;
  }
  /* La vuelta de Steam llega en la dirección («#steam=pase&estat=…» o «#steam-no=motivo»). Se lee una vez y se limpia ya,
     para que el pase no quede en el historial. → { pase } | { error } | null */
  function leerVuelta() {
    var h = window.location.hash || "", m = /^#steam=([0-9a-f.]+)&estat=([0-9a-f]{32})$/.exec(h), no = /^#steam-no=(\w+)$/.exec(h);
    if (!m && !no) return null;
    var x = MR.local.leer("steam-estado", null);
    MR.local.quitar("steam-estado");
    try { window.history.replaceState(null, "", window.location.pathname + window.location.search); } catch (e) {}
    if (!MR.STEAM_PUENTE || !x || Date.now() - x.cuando > 1800000) return null;   /* no se había pedido desde aquí */
    if (m) return m[2] === x.estado ? { pase: m[1] } : null;
    return { error: no[1] === "cancel" ? t("No has llegado a iniciar sesión en Steam.") : t("Steam no ha podido confirmar que eres tú. Vuelve a probar.") };
  }
  function traer(pase) {
    return fetch(MR.STEAM_PUENTE + "/jocs", { headers: { Authorization: "Bearer " + pase }, referrerPolicy: "no-referrer", credentials: "omit" }).then(function (r) {
      if (!r.ok) throw { mensaje: r.status === 401 ? t("La conexión con Steam ha caducado. Vuelve a conectar.") : t("Steam no contesta ahora. Prueba dentro de un rato.") };
      return r.text();
    }, function () { throw { mensaje: t("Steam no contesta ahora. Prueba dentro de un rato.") }; }).then(function (texto) {
      if (/"response":\s*\{\s*\}/.test(texto)) throw { mensaje: t("Steam no ha dado ningún juego. En la privacidad de tu perfil, «Detalles de los juegos» tiene que estar en público.") };
      return texto;
    });
  }

  /* p: de ("steam" o "playnite"), alCerrar, puntuar(id), verMapa */
  U.HojaSteam = function (p) {
    var playnite = p.de === "playnite", titulo = playnite ? t("Mis juegos de otras tiendas") : t("Mis juegos de Steam");
    var refArchivo = P.useRef(null), cuadro = P.useRef(null), leido = P.useRef("");   /* leido: el último texto que se ha leído */
    var eV = useState(function () { var v = MR.steam.vuelta; MR.steam.vuelta = null; return v; }), vuelta = eV[0];
    var eT = useState(!!(vuelta && vuelta.pase)), trayendo = eT[0], setTrayendo = eT[1];
    var e1 = useState(""), llave = e1[0], setLlave = e1[1];
    var e2 = useState(""), cuenta = e2[0], setCuenta = e2[1];
    var e3 = useState(""), texto = e3[0], setTexto = e3[1];
    var e4 = useState((vuelta && vuelta.error) || ""), error = e4[0], setError = e4[1];
    var e5 = useState(null), lista = e5[0], setLista = e5[1];   /* { nuevos, suben, iguales, pocos } */
    var e6 = useState({}), fuera = e6[0], setFuera = e6[1];     /* juegos sin marcar */
    var e7 = useState({}), estados = e7[0], setEstados = e7[1];
    var e8 = useState(false), ocupado = e8[0], setOcupado = e8[1];
    var e9 = useState(null), hecho = e9[0], setHecho = e9[1];   /* { texto, deshacer, primera, sinFoto }: ya guardado, con juegos por puntuar */
    var buenas = /^[0-9a-f]{32}$/i.test(llave.trim()) && /^7656\d{13}$/.test(cuenta.trim());
    var enlace = "https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=" + llave.trim() + "&steamid=" + cuenta.trim() + "&include_appinfo=1&include_played_free_games=1&format=json";

    P.useEffect(function () {
      if (!vuelta || !vuelta.pase) return;
      traer(vuelta.pase).then(ensenar, function (e) { setError(e.mensaje); }).then(function () { setTrayendo(false); });
    }, []);
    function ver(ev) { ev.preventDefault(); ensenar(texto); }
    /* Con el botón, lo copiado sustituye a lo que hubiera en el cuadro: pegando a mano, se añade. */
    function pegar(x) { setTexto(x.trim()); ensenar(x.trim()); }
    function noDeja() { setError(t("El navegador no deja leer lo copiado: pégalo tú en el cuadro.")); cuadro.current.focus(); }
    /* Al pegar a mano, los juegos salen solos en cuanto el texto acaba de llegar. */
    P.useEffect(function () {
      var id = setTimeout(function () { if (texto.trim() && leido.current !== texto) ensenar(texto); }, 250);
      return function () { clearTimeout(id); };
    }, [texto]);
    function elegido(ev) {
      var a = ev.target.files && ev.target.files[0];
      ev.target.value = "";
      if (a) a.text().then(ensenar, function () { setError(t("No se ha podido leer el archivo.")); });
    }
    /* Los que no tienen horas no salen de entrada (suelen ser juegos regalados); se piden con un botón y llegan sin marcar. */
    function conSinHoras() {
      var c = comparar(lista.sinHoras, MR.store.activas()), no = Object.assign({}, fuera);
      c.nuevos.forEach(function (j) { no[j.app] = true; });
      setFuera(no);
      setLista(Object.assign({}, lista, { nuevos: lista.nuevos.concat(c.nuevos), iguales: lista.iguales + c.iguales, sinHoras: [] }));
    }
    function ensenar(texto) {
      leido.current = texto;
      try {
        var l = playnite ? leerPlaynite(texto) : leer(texto), c = comparar(l.juegos, MR.store.activas());
        c.pocos = l.pocos; c.sinHoras = l.sinHoras || []; c.faltan = l.faltan; c.total = l.total;
        setError(""); setFuera(MR.traer.fuera(DESCARTADOS, c.nuevos.map(function (j) { return j.app; }))); setEstados({}); setLista(c);
      } catch (e) { setError(e.mensaje || t("No se ha podido completar. Vuelve a intentarlo.")); }
    }
    var elegidos = lista ? lista.nuevos.filter(function (j) { return !fuera[j.app]; }) : [];
    var cuantos = elegidos.length + (lista ? lista.suben.length : 0);
    async function guardar() {
      setOcupado(true);
      var ahora = Date.now(), nuevas = elegidos.map(function (j) { return aFicha(j, estados[j.app] || estadoDe(j)); });
      var antes = lista.suben.map(function (x) { return x.ficha; });
      var cambiadas = lista.suben.map(function (x) { var f = MR.clonar(x.ficha); f.det = Object.assign({}, f.det, { horas: x.horas }); return f; });
      try {
        var deshacer = await MR.traer.guardar(nuevas, cambiadas, antes);
        MR.traer.recordar(DESCARTADOS, lista.nuevos.map(function (j) { return j.app; }), fuera);
        var texto = [nuevas.length ? MR.plural(nuevas.length, "juego añadido", "juegos añadidos") : "",
          cambiadas.length ? MR.plural(cambiadas.length, "ficha con las horas al día", "fichas con las horas al día") : ""].filter(Boolean).join(" · ");
        /* los terminados llegan sin nota: se ofrece ponérsela ya, empezando por el más reciente */
        var acabados = nuevas.filter(MR.sinValorar).sort(function (a, b) { return (b.fin || "").localeCompare(a.fin || ""); });
        var r = { texto: texto, deshacer: deshacer, sinFoto: MR.traer.sinFoto(nuevas) };
        if (!acabados.length) { MR.traer.seguir(r, p); return; }
        if (r.sinFoto.length) MR.portadas.buscar(r.sinFoto);
        setHecho(Object.assign(r, { primera: acabados[0].id }));
      } catch (e) { console.warn(e); setOcupado(false); MR.avisarFallo(e); }
    }
    function fila(j) {
      return { clave: j.app, titulo: j.nombre, sub: [j.horas ? MR.fmtNumero(j.horas) + " h" : "", j.ultima ? MR.fmtFecha(j.ultima) : "", (j.tiendas || []).join(", "), j.partes ? t("con {partes}", { partes: j.partes.join(", ") }) : ""].filter(Boolean).join(" · "),
        lado: function (si) {
          return html`<span class="campo"><select aria-label=${t("Estado de {titulo}", { titulo: j.nombre })} disabled=${!si} value=${estados[j.app] || estadoDe(j)} onChange=${function (e) { var x = Object.assign({}, estados); x[j.app] = e.target.value; setEstados(x); }}>
            ${(j.horas ? [] : ["pendiente"]).concat("en_curso", "terminado", "abandonado").map(function (k) { return html`<option key=${k} value=${k}>${MR.nombreEstado("videojuegos", k)}</option>`; })}</select></span>`;
        } };
    }

    if (hecho) return html`<${U.Hoja} titulo=${titulo} alCerrar=${p.alCerrar} id="steam-cuerpo"
      pie=${html`<button type="button" class="boton secundario" data-accion="steam-ahora-no" onClick=${p.alCerrar}>${t("Ahora no")}</button>
        <button type="button" class="boton" data-accion="steam-puntuar" onClick=${function () { p.alCerrar(); p.puntuar(hecho.primera); }}>${t("Ponerles nota")}</button>`}>
      <div class="traer-pasos" data-steam="hecho"><h3 role="status">${hecho.texto}</h3>
        <p>${t("Llegan sin tu nota. Puedes ponérsela ahora, uno tras otro, o más tarde desde la ficha de cada juego.")}</p>
        ${hecho.sinFoto.length > 0 && html`<p class="ayuda">${t("Fuera de Steam llegan sin carátula: se están buscando.")}</p>`}
        <div class="acciones"><button type="button" class="enlace" data-accion="steam-deshacer" onClick=${function () { hecho.deshacer(); p.alCerrar(); }}>${t("Deshacer")}</button></div></div>
    </${U.Hoja}>`;

    var pie = lista && html`<button type="button" class="boton secundario" disabled=${ocupado} onClick=${function () { setLista(null); }}>${t("Volver atrás")}</button>
      <button type="button" class="boton" data-accion="steam-guardar" disabled=${ocupado || !cuantos} onClick=${guardar}>${ocupado ? t("Guardando…") : t("Guardar {n}", { n: cuantos })}</button>`;
    return html`<${U.Hoja} titulo=${titulo} alCerrar=${p.alCerrar} pie=${pie} id="steam-cuerpo">
      ${!lista && playnite && html`<div class="traer-pasos" data-steam="playnite">
        <p>${t("Epic, GOG, Rockstar, Ubisoft, EA, Xbox o PlayStation no dejan que otra web lea tus juegos. Playnite, un programa gratuito para Windows, los junta todos y los deja en un archivo.")}</p>
        <ol class="pasos-lista">
          <li>${t("Instala Playnite y conecta tus tiendas.")} <a class="enlace" href="https://playnite.link" target="_blank" rel="noopener noreferrer">${t("Ir a Playnite")}</a></li>
          <li>${t("En sus complementos, instala «Playnite Library Exporter». Deja el archivo en «Documentos», carpeta «PlayniteLibraryExport», y lo pone al día él solo.")}</li>
          <li>${t("Elige aquí ese archivo. Las próximas veces, solo este paso.")}</li>
        </ol>
        ${error && html`<p class="error-campo" role="alert">${error}</p>`}
        <div class="acciones"><button type="button" class="boton" data-accion="playnite-archivo" onClick=${function () { refArchivo.current.click(); }}><${Icono} n="descargar" t=${17} />${t("Elegir el archivo")}</button></div>
        <input type="file" accept="application/json,.json" class="solo-lector" tabindex="-1" aria-hidden="true" data-archivo-playnite="1" ref=${refArchivo} onChange=${elegido} />
        <p class="ayuda">${t("El archivo se lee aquí mismo: no se envía a ningún sitio.")}</p>
      </div>`}
      ${!lista && !playnite && MR.STEAM_PUENTE && html`<div class="traer-pasos" data-steam="conectar">
        ${trayendo ? html`<p role="status">${t("Trayendo tus juegos de Steam…")}</p>` : html`
          <p>${t("Inicia sesión en Steam y tus juegos vienen solos, con sus horas. Después eliges cuáles guardar.")}</p>
          ${error && html`<p class="error-campo" role="alert">${error}</p>`}
          <div class="acciones"><button type="button" class="boton" data-accion="steam-conectar" onClick=${conectar}><${Icono} n="fuera" t=${17} />${t("Conectar con Steam")}</button></div>
          <p class="ayuda">${t("La sesión se inicia en la página de Steam: aquí no se ve tu contraseña ni se guarda nada de tu cuenta.")}</p>`}
      </div>`}
      ${!lista && !playnite && !MR.STEAM_PUENTE && html`<form class="traer-pasos" onSubmit=${ver}>
        <p>${t("Steam no deja que otra web lea tus juegos, así que la lista la traes tú. Son dos pasos.")}</p>
        <h3>${t("1. Abre tu lista")}</h3>
        <div class="campo"><label for="steam-llave">${t("Tu clave de Steam")}</label>
          <input class="entrada" id="steam-llave" type="password" autocomplete="off" spellcheck=${false} value=${llave} onInput=${function (e) { setLlave(e.target.value); }} />
          <span class="ayuda">${t("Te la da Steam gratis; si pide un dominio, escribe «localhost».")} <a class="enlace" href="https://steamcommunity.com/dev/apikey" target="_blank" rel="noopener noreferrer">${t("Ver mi clave")}</a></span></div>
        <div class="campo"><label for="steam-cuenta">${t("El número de tu cuenta")}</label>
          <input class="entrada" id="steam-cuenta" type="text" inputmode="numeric" autocomplete="off" placeholder="7656…" value=${cuenta} onInput=${function (e) { setCuenta(e.target.value); }} />
          <span class="ayuda">${t("Son 17 cifras: salen arriba, bajo tu nombre.")} <a class="enlace" href="https://store.steampowered.com/account/" target="_blank" rel="noopener noreferrer">${t("Ver mi cuenta")}</a></span></div>
        <div class="acciones">${buenas
          ? html`<a class="boton secundario" data-accion="steam-abrir" href=${enlace} target="_blank" rel="noopener noreferrer"><${Icono} n="fuera" t=${17} />${t("Abrir mi lista")}</a>`
          : html`<button type="button" class="boton secundario" data-accion="steam-abrir" disabled><${Icono} n="fuera" t=${17} />${t("Abrir mi lista")}</button>`}</div>
        <p class="ayuda">${t("La clave es como una contraseña: no se la des a nadie. Aquí no se guarda; solo se pone en el enlace, que queda en el historial del navegador.")}</p>
        <h3>${t("2. Pega aquí todo el texto que sale")}</h3>
        <div class="acciones"><${U.BotonPegar} clase="boton" icono=${true} accion="steam-pegar" poner=${pegar} noDeja=${noDeja} /></div>
        <div class="campo"><textarea id="steam-texto" class="entrada" rows="3" ref=${cuadro} spellcheck=${false} aria-label=${t("Texto de la lista de Steam")} aria-invalid=${!!error} value=${texto} onInput=${function (e) { setTexto(e.target.value); setError(""); }}></textarea>
          ${error && html`<span class="error-campo" role="alert">${error}</span>`}</div>
        ${texto.trim() && leido.current === texto && !error && html`<div class="acciones"><button type="submit" class="boton secundario" data-accion="steam-ver">${t("Ver mis juegos")}</button></div>`}
      </form>`}
      ${lista && html`<div class="traer-pasos">
        ${lista.faltan > 0 && html`<p role="status" data-steam="cortada">${t("Han llegado {n} juegos de {total}: el texto se ha cortado al copiarlo. Guarda estos, o vuelve atrás y pega también lo que falta.", { n: lista.total - lista.faltan, total: lista.total })}</p>`}
        ${lista.suben.length > 0 && html`<section data-steam="suben"><h3>${t("Ya los tienes: se ponen las horas al día")}</h3>
          <div class="lista">${lista.suben.map(function (x) {
            return html`<div class="fila" key=${x.ficha.id}><span class="fila-cuerpo"><span class="fila-titulo">${x.ficha.titulo}</span></span><b class="num">${x.antes ? MR.fmtNumero(x.antes) + " → " : ""}${MR.fmtNumero(x.horas)} h</b></div>`; })}</div></section>`}
        ${lista.nuevos.length > 0 ? html`<div class="traer-pasos" data-steam="nuevos"><${U.ListaElegir} fuera=${fuera} poner=${setFuera} grupos=${[{ id: "videojuegos", titulo: t("Nuevos"), cosas: lista.nuevos.map(fila),
          ayuda: t("No se sabe si los has terminado: los jugados este último mes salen «En curso» y los demás, «Terminado». Cámbialo donde no sea así.") }]} /></div>`
          : !lista.suben.length && !lista.sinHoras.length && html`<div class="vacio"><h3>${t("Ya está todo al día")}</h3><p>${t("No hay juegos nuevos ni horas que cambiar.")}</p></div>`}
        ${lista.sinHoras.length > 0 && html`<div class="acciones"><button type="button" class="boton secundario pequeno" data-accion="playnite-sin-horas" onClick=${conSinHoras}>${t("Ver también los que no tienen horas ({n})", { n: lista.sinHoras.length })}</button></div>`}
        ${lista.pocos + lista.iguales > 0 && html`<p class="ayuda" data-steam="resto">${[
          lista.iguales ? t("Ya apuntados y sin cambios: {n}.", { n: lista.iguales }) : "",
          lista.pocos ? t("Con menos de una hora, que no salen: {n}.", { n: lista.pocos }) : ""].filter(Boolean).join(" ")}</p>`}
      </div>`}
    </${U.Hoja}>`;
  };

  MR.steam = { leer: leer, leerPlaynite: leerPlaynite, comparar: comparar, vuelta: leerVuelta() };
})();
