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
  var SIN_DIA = "steam-sin-dia"; /* los números de los juegos de los que Steam no dice qué día empezaste: no se vuelve a pedir */
  var FINAL = "fin:";           /* la clave de una fila que cambia el último día: esto y el id de la ficha */

  var clave = MR.claveTitulo;
  /* Un instante de Steam (en segundos) → su día, o null. (De lo jugado hace muchos años no sabe el día y da uno inventado.) */
  function diaDe(seg) { return Number(seg) > 1041379200 ? MR.hoy(new Date(seg * 1000)) : null; }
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
      if (j.primera && (!el.primera || j.primera < el.primera)) el.primera = j.primera;
      if (j.horas >= 1) el.partes = (el.partes || []).concat(m[2]);
      (j.tiendas || []).forEach(function (x) { if (el.tiendas.indexOf(x) < 0) el.tiendas.push(x); });
      return false;
    });
  }
  /* Lo último jugado, primero; y las horas, enteras. (Un primer día que va detrás del último no vale.) */
  function porFecha(l) {
    l.forEach(function (j) { j.horas = Math.round(j.horas); if (j.ultima && j.primera > j.ultima) j.primera = null; });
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
  /* Lo que contesta Steam, si el texto ha llegado entero; si no, null. */
  function respuesta(texto) {
    try { var datos = JSON.parse(texto.slice(texto.indexOf("{"), texto.lastIndexOf("}") + 1)), r = datos && datos.response; return r && typeof r === "object" ? r : null; } catch (e) { return null; }
  }
  function malaClave(texto) { return /verify your\s+key/i.test(texto) ? t("Steam no reconoce esa clave. Vuelve a copiarla de «Ver mi clave».") : ""; }
  function noSonDias(texto) { return malaClave(texto) || t("Ese no es el texto de las fechas. Ábrelo con el botón, cópialo entero y vuelve a pegarlo."); }
  /* Steam da en otro texto, sin los nombres, el primer día que se jugó a cada cosa → { por: { número: { horas, primera, ultima } }, cortado }.
     null: lo pegado no es ese texto. */
  function leerDias(texto) {
    if (!/"last_playtime"/.test(texto)) return null;
    var r = respuesta(texto), dias = {};
    ((r && r.games) || sueltos(texto)).forEach(function (g) {
      if (!g || !("last_playtime" in g)) return;
      var primeros = ["", "windows_", "mac_", "linux_", "deck_"].map(function (k) { return diaDe(g["first_" + k + "playtime"]); }).filter(Boolean).sort();
      dias[g.appid] = { horas: (Number(g.playtime_forever) || 0) / 60, primera: primeros[0] || null, ultima: diaDe(g.last_playtime) };
    });
    return { por: dias, cortado: !r };
  }
  /* Lo pegado → { juegos: [{ app, nombre, horas, primera y ultima (días, o null), partes }], lo último jugado primero; pocos:
     cuántos tienen menos de una hora; total y faltan: cuántos dice Steam que hay y cuántos no han llegado, si el texto se ha
     cortado (si no, 0) }. dias: lo de cada número (de leerDias), si se tiene; con el botón de conectar, el primer día ya viene en la lista. */
  function leer(texto, dias) {
    var total = 0, r = respuesta(texto);
    if (!r) {
      r = { games: sueltos(texto) };
      if (!r.games.length) throw { mensaje: malaClave(texto) || t("Aquí no hay ningún juego de Steam. Abre tu lista, selecciona todo el texto y cópialo.") };
      total = Number((/"game_count"\s*:\s*(\d+)/.exec(texto) || [])[1]) || 0;
    }
    if (!Array.isArray(r.games)) throw { mensaje: t("Steam no ha dado ningún juego. Comprueba el número de tu cuenta y que la clave sea tuya.") };
    var vistos = {};
    var l = juntarPartes(r.games.map(function (g) {
      var app = g && String(g.appid), nombre = limpio(g && g.name);
      if (!nombre || !/^\d{1,10}$/.test(app) || vistos[app]) return null;
      vistos[app] = true;
      return { app: app, nombre: nombre, horas: (Number(g.playtime_forever) || 0) / 60, primera: dias && dias[app] ? dias[app].primera : diaDe(g.first_playtime), ultima: diaDe(g.rtime_last_played) };
    }).filter(Boolean));
    if (!l.length) throw { mensaje: t("La lista ha llegado sin los nombres de los juegos. Ábrela con el enlace de aquí.") };
    var juegos = porFecha(l.filter(function (j) { return j.horas >= 1; }));
    return { juegos: juegos, pocos: l.length - juegos.length, total: total, faltan: Math.max(0, total - Object.keys(vistos).length) };
  }
  /* El número de Steam de una ficha: lo dice su carátula. */
  function numeroDe(f) { var m = /\/steam\/apps\/(\d+)\//.exec((f.portada || "") + " " + ((f.sug && f.sug.portada) || "")); return m ? m[1] : ""; }
  function esMia(f) { return f.categoria === "videojuegos" && !f.ejemplo && MR.entendida(f); }
  /* Solo con los días no se sabe cómo se llama cada juego: valen para los que ya están apuntados. */
  function apuntados(dias, fichas) {
    var mios = fichas.filter(function (f) { return esMia(f) && dias[numeroDe(f)]; });
    if (!mios.length) throw { mensaje: t("Esto son las fechas. Pega antes tu lista, que es donde salen los nombres de los juegos.") };
    return { pocos: 0, juegos: porFecha(mios.concat(sinDia(fichas).filter(function (f) { return mios.indexOf(f) < 0; })).map(function (f) { var n = numeroDe(f); return Object.assign({ app: n, nombre: f.titulo, horas: 0 }, dias[n]); })) };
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

  function reciente(dia) { return MR.diasDesde(new Date(dia + "T12:00:00").getTime()) <= RECIENTE; }
  /* Qué es nuevo y qué ya está apuntado. De lo apuntado solo cambian las horas, si en Steam hay más, y el día en que se empezó, si falta:
     cambian: [{ ficha, antes, horas, inicio }], con lo que no cambia sin poner. sinDia: de cuántos no se sabe qué día se empezaron.
     finales: [{ ficha, fin }], los que podrían acabar otro día: se había dado por acabado y se ha vuelto a jugar (si las repeticiones
     se apuntan a mano, no), o sigue «En curso» y hace más de un mes que no se juega. */
  function comparar(juegos, fichas) {
    var porApp = {}, porTitulo = MR.porNombre(fichas), r = { nuevos: [], cambian: [], finales: [], iguales: 0, sinDia: 0 };   /* (por cualquiera de sus nombres: «Los Sims 4») */
    fichas.filter(esMia).forEach(function (f) {
      var n = numeroDe(f);
      if (n && !porApp[n]) porApp[n] = f;
    });
    juegos.forEach(function (j) {
      var f = porApp[j.app] || (porTitulo["videojuegos|" + clave(j.nombre)] || [])[0], x = { ficha: f }, final = false;
      if (!j.primera && !(f && (f.inicio || f.estado === "pendiente"))) r.sinDia++;
      if (!f) { r.nuevos.push(j); return; }
      if (f.estado !== "pendiente") {
        var antes = Number(f.det && f.det.horas) || 0;
        if (j.horas > antes) { x.antes = antes; x.horas = j.horas; }
        if (!f.inicio && j.primera && (!f.fin || j.primera.slice(0, f.fin.length) <= f.fin)) x.inicio = j.primera;
        if (j.ultima && MR.listaDe((f.det || {}).plataforma).indexOf(j.plataforma || "PC") >= 0)
          final = f.estado === "en_curso" ? !reciente(j.ultima) && !(f.inicio > j.ultima) : !!f.fin && antes > 0 && !!x.horas && j.ultima.slice(0, f.fin.length) > f.fin && !MR.vecesDe(f).length;
      }
      if (final) r.finales.push({ ficha: f, fin: j.ultima });
      if (x.horas || x.inicio) r.cambian.push(x); else if (!final) r.iguales++;
    });
    return r;
  }
  /* Los juegos de Steam que en la línea temporal no salen enteros, porque no se sabe qué día se empezaron. Los que Steam tampoco sabe, no. */
  function sinDia(fichas) {
    var no = MR.local.leer(SIN_DIA, []);
    return fichas.filter(function (f) { return esMia(f) && f.estado !== "pendiente" && !f.inicio && f.det && f.det.horas && MR.listaDe(f.det.plataforma).indexOf("PC") >= 0 && numeroDe(f) && no.indexOf(numeroDe(f)) < 0; });
  }
  function callarDias(c) { if (c.preguntado && !c.cortado) MR.local.guardar(SIN_DIA, MR.local.leer(SIN_DIA, []).concat(sinDia(MR.store.activas()).map(numeroDe))); }
  function estadoDe(j) { return !j.horas ? "pendiente" : j.ultima && reciente(j.ultima) ? "en_curso" : "terminado"; }
  function aFicha(j, estado) {
    var f = MR.fichaNueva("videojuegos");
    f.titulo = j.nombre; f.estado = estado; f.fin = estado === "pendiente" ? null : j.ultima;
    f.inicio = j.primera || null;
    f.det = { plataforma: j.plataforma || "PC" };
    if (j.horas) f.det.horas = j.horas;
    if (/^\d+$/.test(j.app)) f.portada = MR.sugerencias.caratulaDeSteam(j.app);
    return conGenero(MR.prepararFicha(f), MR.sugerencias.generosSabidos([j.app])[j.app]);
  }

  /* Steam no dice el género: lo sabe Wikidata, por el número del juego. Se pregunta mientras se elige qué guardar, para que las
     fichas ya lleguen con él. A las que no (y a las de Playnite: de ese archivo no sale nada antes de guardar), se lo pone la web al guardarlas o al abrirse. */
  var SIN_GENERO = "steam-sin-genero";   /* los números de los que Wikidata no lo sabe: en este dispositivo no se vuelve a preguntar */
  function seBusca() { return MR.store.estado.enLinea && MR.sugerencias.activas(); }
  function conGenero(f, g) { return g ? MR.sugerencias.rellenar(f, { clave: g.clave, fuente: "Wikidata", titulo: f.titulo, det: { genero: g.genero } }).ficha : f; }
  /* (con «sug» ya se le ha puesto algo una vez: si no tiene género, es que se lo han quitado) */
  function sinGenero(fichas) {
    var no = MR.local.leer(SIN_GENERO, []);
    return fichas.filter(function (f) { return f && !f.borrado && esMia(f) && !f.sug && !MR.listaDe(f.det && f.det.genero).length && numeroDe(f) && no.indexOf(numeroDe(f)) < 0; });
  }
  /* traidas: las que se acaban de guardar (no se avisa: si no se quieren, se deshace todo junto). Sin ellas, todas. */
  async function ponerGeneros(traidas) {
    var faltan = sinGenero(traidas || MR.store.activas());
    if (!faltan.length || !seBusca()) return;
    var g = await MR.sugerencias.generosDeSteam(faltan.map(numeroDe));
    MR.local.guardar(SIN_GENERO, MR.local.leer(SIN_GENERO, []).concat(faltan.map(numeroDe).filter(function (n) { return g[n] === null; })));
    await MR.completar.libre();
    var antes = sinGenero(faltan.map(function (f) { return MR.store.ficha(f.id); })).filter(function (f) { return g[numeroDe(f)]; });
    if (!antes.length) return;
    var hechas = await MR.store.guardarVarias(antes.map(function (f) { return conGenero(f, g[numeroDe(f)]); }), true);
    if (!traidas) MR.avisar(antes.length === 1 ? t("Se ha puesto el género a un juego.") : t("Se ha puesto el género a {n} juegos.", { n: antes.length }), { accion: { texto: t("Deshacer"), hacer: function () {
      /* (con «sug» vacío, ningún otro dispositivo se lo vuelve a poner) */
      MR.store.guardarVarias(MR.traer.sinTocar(antes, hechas).map(function (f) { return Object.assign(MR.clonar(f), { sug: { clave: g[numeroDe(f)].clave, fuente: "Wikidata", portada: null, det: {} } }); }), true).catch(MR.avisarFallo);
    } } });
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

  /* p: de ("steam" o "playnite"), dias (se abre desde la línea temporal: solo faltan las fechas), alCerrar, puntuar(id), verMapa */
  U.HojaSteam = function (p) {
    var playnite = p.de === "playnite", titulo = playnite ? t("Mis juegos de otras tiendas") : t("Mis juegos de Steam");
    var refArchivo = P.useRef(null), cuadro = P.useRef(null), alCuadro = P.useRef(false), espera = P.useRef(0), leido = P.useRef("");   /* leido: el último texto que se ha leído */
    var traido = P.useRef({});   /* { lista, dias }: el texto de la lista y lo que decía el de las fechas. Llegan por separado y se juntan */
    var eV = useState(function () { var v = MR.steam.vuelta; MR.steam.vuelta = null; return v; }), vuelta = eV[0];
    var eT = useState(!!(vuelta && vuelta.pase)), trayendo = eT[0], setTrayendo = eT[1];
    var e1 = useState(""), llave = e1[0], setLlave = e1[1];
    var e2 = useState(""), cuenta = e2[0], setCuenta = e2[1];
    var e3 = useState(""), texto = e3[0], setTexto = e3[1];
    var e4 = useState((vuelta && vuelta.error) || ""), error = e4[0], setError = e4[1];
    var e5 = useState(null), lista = e5[0], setLista = e5[1];   /* { nuevos, cambian, finales, iguales, pocos, sinDia, preguntado, cortado } */
    var e6 = useState({}), fuera = e6[0], setFuera = e6[1];     /* juegos sin marcar */
    var e7 = useState({}), estados = e7[0], setEstados = e7[1];
    var e8 = useState(false), ocupado = e8[0], setOcupado = e8[1];
    var e9 = useState(null), hecho = e9[0], setHecho = e9[1];   /* { texto, deshacer, primera, faltan }: ya guardado, con juegos por puntuar */
    var conLlave = /^[0-9a-f]{32}$/i.test(llave.trim());
    /* Un botón que abre en otra pestaña lo que da Steam; mientras falte la clave (o el número), no se puede pulsar */
    function abrir(accion, texto, listo, metodo, mas) {
      return listo ? html`<a class="boton secundario" data-accion=${accion} href=${"https://api.steampowered.com/IPlayerService/" + metodo + "/v1/?key=" + llave.trim() + mas + "&format=json"} target="_blank" rel="noopener noreferrer"><${Icono} n="fuera" t=${17} />${texto}</a>`
        : html`<button type="button" class="boton secundario" data-accion=${accion} disabled><${Icono} n="fuera" t=${17} />${texto}</button>`;
    }
    function abrirDias() { return abrir("steam-abrir-dias", t("Abrir las fechas"), conLlave, "ClientGetLastPlayedTimes", ""); }

    P.useEffect(function () {
      if (!vuelta || !vuelta.pase) return;
      traer(vuelta.pase).then(ensenar, function (e) { setError(e.mensaje); }).then(function () { setTrayendo(false); });
    }, []);
    function ver(ev) { ev.preventDefault(); ensenar(texto); }
    /* Con el botón, lo copiado sustituye a lo que hubiera en el cuadro: pegando a mano, se añade. */
    function pegar(x) { clearTimeout(espera.current); setTexto(x.trim()); ensenar(x.trim()); }
    function pegarDias(x) { if (leerDias(x)) pegar(x); else setError(noSonDias(x)); }
    function noDeja() {
      setError(t("El navegador no deja leer lo copiado: pégalo tú en el cuadro."));
      if (cuadro.current) cuadro.current.focus(); else { alCuadro.current = true; setLista(null); }   /* (el cuadro está en la pantalla de antes) */
    }
    P.useEffect(function () { if (alCuadro.current && cuadro.current) { alCuadro.current = false; cuadro.current.focus(); } });
    /* Al pegar a mano, los juegos salen solos en cuanto el texto acaba de llegar. */
    function escribir(x) {
      setTexto(x); setError("");
      clearTimeout(espera.current);
      espera.current = setTimeout(function () { if (x.trim() && leido.current !== x) ensenar(x); }, 250);
    }
    P.useEffect(function () { return function () { clearTimeout(espera.current); }; }, []);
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
        var fichas = MR.store.activas(), dias = playnite ? null : leerDias(texto), nombres = /"name"/.test(texto), nueva = !dias || nombres;   /* (en el cuadro pueden estar los dos textos) */
        if (p.dias && nueva && !nombres) throw { mensaje: noSonDias(texto) };
        if (dias && !Object.keys(dias.por).some(function (n) { return dias.por[n].primera; })) throw { mensaje: t("Steam no dice en ese texto qué día empezaste cada juego.") };
        var texto1 = nueva ? texto : traido.current.lista, dias1 = dias ? Object.assign({}, traido.current.dias, dias.por) : traido.current.dias;
        var l = playnite ? leerPlaynite(texto) : texto1 ? leer(texto1, dias1) : apuntados(dias1, fichas), c = comparar(l.juegos, fichas);
        var primera = !traido.current.lista && !traido.current.dias;
        traido.current = { lista: texto1, dias: dias1 };
        c.pocos = l.pocos; c.sinHoras = l.sinHoras || []; c.faltan = l.faltan; c.total = l.total;
        /* preguntado: Steam ya ha dicho los que sabe (con el botón de conectar llegan con la lista) */
        c.preguntado = !playnite && (!!MR.STEAM_PUENTE || !!dias1 || l.juegos.some(function (j) { return j.primera; }));
        c.cortado = !!dias && dias.cortado && c.sinDia > 0;
        if (!c.nuevos.length && !c.cambian.length) callarDias(c);
        setError(""); setLista(c);
        if (seBusca() && !playnite) MR.sugerencias.generosDeSteam(c.nuevos.map(function (j) { return j.app; }).filter(function (n) { return /^\d+$/.test(n); }));
        if (nueva || primera) {
          var no = MR.traer.fuera(DESCARTADOS, c.nuevos.map(function (j) { return j.app; }));
          c.finales.forEach(function (x) { if (x.ficha.estado === "en_curso") no[FINAL + x.ficha.id] = true; });
          setFuera(no); setEstados({});
        }
      } catch (e) { setError(e.mensaje || t("No se ha podido completar. Vuelve a intentarlo.")); }
    }
    var elegidos = lista ? lista.nuevos.filter(function (j) { return !fuera[j.app]; }) : [], alDia = lista ? lista.cambian.filter(function (x) { return !fuera[x.ficha.id]; }) : [];
    var acaban = lista ? lista.finales.filter(function (x) { return !fuera[FINAL + x.ficha.id]; }) : [];
    var antes = alDia.concat(acaban).map(function (x) { return x.ficha; }).filter(function (f, i, l) { return l.indexOf(f) === i; });   /* (uno puede estar en los dos grupos) */
    var cuantos = elegidos.length + antes.length;
    async function guardar() {
      setOcupado(true);
      var nuevas = elegidos.map(function (j) { return aFicha(j, estados[j.app] || estadoDe(j)); });
      var cambiadas = antes.map(function (g) {
        var f = MR.clonar(g), x = alDia.find(function (y) { return y.ficha === g; }) || {}, acaba = acaban.find(function (y) { return y.ficha === g; });
        if (x.horas) f.det = Object.assign({}, f.det, { horas: x.horas });
        if (x.inicio) f.inicio = x.inicio;
        if (acaba) { f.fin = acaba.fin; if (f.estado === "en_curso") f.estado = "terminado"; }
        return f;
      });
      try {
        var deshacer = await MR.traer.guardar(nuevas, cambiadas, antes);
        ponerGeneros(nuevas).catch(function (e) { console.warn(e); });
        MR.traer.recordar(DESCARTADOS, lista.nuevos.map(function (j) { return j.app; }), fuera);
        callarDias(lista);
        var texto = [nuevas.length ? MR.plural(nuevas.length, "juego añadido", "juegos añadidos") : "",
          cambiadas.length ? MR.plural(cambiadas.length, "juego puesto al día", "juegos puestos al día") : ""].filter(Boolean).join(" · ");
        /* los terminados llegan sin nota: se ofrece ponérsela ya, empezando por el más reciente */
        var acabados = nuevas.concat(cambiadas.filter(function (f, i) { return f.estado !== antes[i].estado; })).filter(MR.sinValorar).sort(function (a, b) { return (b.fin || "").localeCompare(a.fin || ""); });
        var r = { texto: texto, deshacer: deshacer, faltan: MR.traer.faltan(nuevas) };
        if (!acabados.length) { MR.traer.seguir(r, p); return; }
        if (r.faltan.length) MR.completar.buscar(r.faltan);
        setHecho(Object.assign(r, { primera: acabados[0].id }));
      } catch (e) { console.warn(e); setOcupado(false); MR.avisarFallo(e); }
    }
    /* Uno que ya está: solo lo que le cambia */
    function filaAlDia(x) {
      var f = x.ficha;
      return { clave: f.id, titulo: f.titulo, sub: [x.horas ? (x.antes ? MR.fmtNumero(x.antes) + " → " : "") + MR.fmtNumero(x.horas) + " h" : "",
        !x.inicio ? "" : f.fin ? MR.textoFechas({ inicio: x.inicio, fin: f.fin }) : t("Desde {fecha}", { fecha: MR.fmtFecha(x.inicio) })].filter(Boolean).join(" · ") };
    }
    function filaFinal(x) { return { clave: FINAL + x.ficha.id, titulo: x.ficha.titulo, sub: (x.ficha.fin ? MR.fmtFecha(x.ficha.fin) + " → " : "") + MR.fmtFecha(x.fin) }; }
    function conFinal(enCurso) { return lista.finales.filter(function (x) { return (x.ficha.estado === "en_curso") === enCurso; }).map(filaFinal); }
    function fila(j) {
      return { clave: j.app, titulo: j.nombre, sub: [j.horas ? MR.fmtNumero(j.horas) + " h" : "", MR.textoFechas({ inicio: j.primera, fin: j.ultima }), (j.tiendas || []).join(", "), j.partes ? t("con {partes}", { partes: j.partes.join(", ") }) : ""].filter(Boolean).join(" · "),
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
        ${hecho.faltan.length > 0 && html`<p class="ayuda">${t("Fuera de Steam llegan sin carátula: se están buscando.")}</p>`}
        <div class="acciones"><button type="button" class="enlace" data-accion="steam-deshacer" onClick=${function () { hecho.deshacer(); p.alCerrar(); }}>${t("Deshacer")}</button></div></div>
    </${U.Hoja}>`;

    var campoLlave = html`<div class="campo"><label for="steam-llave">${t("Tu clave de Steam")}</label>
      <input class="entrada" id="steam-llave" type="password" autocomplete="off" spellcheck=${false} value=${llave} onInput=${function (e) { setLlave(e.target.value); }} />
      <span class="ayuda">${t("Te la da Steam gratis; si pide un dominio, escribe «localhost».")} <a class="enlace" href="https://steamcommunity.com/dev/apikey" target="_blank" rel="noopener noreferrer">${t("Ver mi clave")}</a></span></div>`;
    var faltanDias = lista && !playnite && !lista.preguntado && lista.sinDia > 0;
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
        <p>${p.dias ? t("Steam sabe qué día empezaste cada juego. Con esas fechas salen enteros en la línea temporal, del primer día al último.") : t("Steam no deja que otra web lea tus juegos, así que la lista la traes tú. Son dos pasos.")}</p>
        <h3>${p.dias ? t("1. Abre las fechas") : t("1. Abre tu lista")}</h3>
        ${campoLlave}
        ${!p.dias && html`<div class="campo"><label for="steam-cuenta">${t("El número de tu cuenta")}</label>
          <input class="entrada" id="steam-cuenta" type="text" inputmode="numeric" autocomplete="off" placeholder="7656…" value=${cuenta} onInput=${function (e) { setCuenta(e.target.value); }} />
          <span class="ayuda">${t("Son 17 cifras: salen arriba, bajo tu nombre.")} <a class="enlace" href="https://store.steampowered.com/account/" target="_blank" rel="noopener noreferrer">${t("Ver mi cuenta")}</a></span></div>`}
        <div class="acciones">${p.dias ? abrirDias() : abrir("steam-abrir", t("Abrir mi lista"), conLlave && /^7656\d{13}$/.test(cuenta.trim()), "GetOwnedGames", "&steamid=" + cuenta.trim() + "&include_appinfo=1&include_played_free_games=1")}</div>
        <p class="ayuda">${t("La clave es como una contraseña: no se la des a nadie. Aquí no se guarda; solo se pone en el enlace, que queda en el historial del navegador.")}</p>
        <h3>${t("2. Pega aquí todo el texto que sale")}</h3>
        <div class="acciones"><${U.BotonPegar} clase="boton" icono=${true} accion="steam-pegar" poner=${pegar} noDeja=${noDeja} /></div>
        <div class="campo"><textarea id="steam-texto" class="entrada" rows="3" ref=${cuadro} spellcheck=${false} aria-label=${t("Texto de la lista de Steam")} aria-invalid=${!!error} value=${texto} onInput=${function (e) { escribir(e.target.value); }}></textarea>
          ${error && html`<span class="error-campo" role="alert">${error}</span>`}</div>
        ${texto.trim() && leido.current === texto && !error && html`<div class="acciones"><button type="submit" class="boton secundario" data-accion="steam-ver">${t("Ver mis juegos")}</button></div>`}
      </form>`}
      ${lista && html`<div class="traer-pasos" data-steam="lista">
        ${lista.faltan > 0 && html`<p role="status" data-steam="cortada">${t("Han llegado {n} juegos de {total}: el texto se ha cortado al copiarlo. Guarda estos, o vuelve atrás y pega también lo que falta.", { n: lista.total - lista.faltan, total: lista.total })}</p>`}
        ${lista.cortado && html`<p role="status" data-steam="cortado">${t("Faltan las fechas de {n} juegos: puede que el texto se haya cortado al copiarlo. Guarda estas, o vuelve atrás y pega también lo que falta.", { n: lista.sinDia })}</p>`}
        ${faltanDias && html`<section class="traer-falta" data-steam="dias">
          <h3>${t("Falta el día en que empezaste cada juego")}</h3>
          <p>${t("Con él, cada juego sale entero en la línea temporal, del primer día al último, y no como un punto. Steam da las fechas en otro texto: ábrelo, cópialo entero y pégalo.")}</p>
          ${!conLlave && campoLlave}
          <div class="acciones">${abrirDias()}<${U.BotonPegar} clase="boton" icono=${true} accion="steam-pegar-dias" siempre=${true} poner=${pegarDias} noDeja=${noDeja} /></div>
          ${error && html`<p class="error-campo" role="alert">${error}</p>`}
        </section>`}
        ${lista.nuevos.length + lista.cambian.length + lista.finales.length > 0 ? html`<${U.ListaElegir} fuera=${fuera} poner=${setFuera} grupos=${[
          { id: "nuevos", titulo: t("Nuevos"), cosas: lista.nuevos.map(fila), ayuda: t("No se sabe si los has terminado: los jugados este último mes salen «En curso» y los demás, «Terminado». Cámbialo donde no sea así.") },
          { id: "cambian", titulo: t("Se ponen al día"), cosas: lista.cambian.map(filaAlDia) },
          { id: "siguen", titulo: t("Has vuelto a jugar"), cosas: conFinal(false), ayuda: t("Los tenías terminados: ahora llegan hasta el último día que has jugado. Desmarca los que quieras dejar como estaban.") },
          { id: "parados", titulo: t("¿Has terminado alguno?"), cosas: conFinal(true), ayuda: t("Los tienes «En curso» y hace más de un mes que no juegas. El que marques queda «Terminado» el último día que jugaste.") }]} />`
          : !lista.sinHoras.length && !faltanDias && html`<div class="vacio"><h3>${t("Ya está todo al día")}</h3><p>${t("No hay juegos nuevos ni horas que cambiar.")}</p></div>`}
        ${lista.sinHoras.length > 0 && html`<div class="acciones"><button type="button" class="boton secundario pequeno" data-accion="playnite-sin-horas" onClick=${conSinHoras}>${t("Ver también los que no tienen horas ({n})", { n: lista.sinHoras.length })}</button></div>`}
        ${lista.pocos + lista.iguales > 0 && html`<p class="ayuda" data-steam="resto">${[
          lista.iguales ? t("Ya apuntados y sin cambios: {n}.", { n: lista.iguales }) : "",
          lista.pocos ? t("Con menos de una hora, que no salen: {n}.", { n: lista.pocos }) : ""].filter(Boolean).join(" ")}</p>`}
      </div>`}
    </${U.Hoja}>`;
  };

  MR.steam = { leer: leer, leerDias: leerDias, leerPlaynite: leerPlaynite, comparar: comparar, sinDia: sinDia, ponerGeneros: ponerGeneros, vuelta: leerVuelta() };
})();
