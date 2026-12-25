/* Traer las listas de AniList (manga, manhwa, novelas, series y películas de anime) con el nombre de usuario. Las listas
   públicas se pueden leer sin clave ni iniciar sesión. No se guarda nada hasta elegirlo. */
(function () {
  "use strict";
  var P = window.htmPreact, html = P.html, useState = P.useState, t = MR.t, U = MR.ui, Icono = U.Icono;
  var USUARIO = "anilist-usuario", DESCARTADOS = "anilist-no";   /* en este dispositivo: quién eres allí y lo que dejaste sin marcar */
  var LLENAR = "llenar";   /* la marca de «rellenar lo que falta», en la misma lista que las demás */
  var PREGUNTA = "query($u:String,$t:MediaType,$c:Int){MediaListCollection(userName:$u,type:$t,chunk:$c,perChunk:500){hasNextChunk lists{entries{status updatedAt " +
    "score(format:POINT_100) progress startedAt{year month day} completedAt{year month day} media{id format countryOfOrigin title{english romaji} coverImage{extraLarge large} " + MR.sugerencias.CAMPOS_ANILIST + "}}}}}";
  var ESTADOS = { CURRENT: "en_curso", REPEATING: "terminado", PAUSED: "en_curso", COMPLETED: "terminado", DROPPED: "abandonado", PLANNING: "pendiente" };

  function pedir(usuario, tipo, trozo) {
    return fetch("https://graphql.anilist.co", { method: "POST", referrerPolicy: "no-referrer", credentials: "omit",
      headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ query: PREGUNTA, variables: { u: usuario, t: tipo, c: trozo } })
    }).then(function (r) {
      if (r.ok) return r.json();
      throw { mensaje: r.status === 404 ? t("AniList no encuentra a «{nombre}», o su lista es privada.", { nombre: usuario }) : t("AniList no contesta ahora. Prueba dentro de un rato.") };
    }, function () { throw { mensaje: t("AniList no contesta ahora. Prueba dentro de un rato.") }; }).then(function (d) {
      var c = (d && d.data && d.data.MediaListCollection) || {}, l = [];
      (c.lists || []).forEach(function (x) { l = l.concat(x.entries || []); });
      if (!c.hasNextChunk || trozo >= 20) return l;
      return pedir(usuario, tipo, trozo + 1).then(function (mas) { return l.concat(mas); });
    });
  }
  function fecha(d) {
    if (!d || !d.year) return null;
    var f = [String(d.year)].concat(d.month ? [d.month].concat(d.day ? [d.day] : []) : []).map(function (n) { return String(n).padStart(2, "0"); }).join("-");
    return MR.fechaValida(f) ? f : null;
  }
  function categoriaDe(m, tipo) {
    if (tipo === "ANIME") return m.format === "MOVIE" ? "peliculas" : m.format === "MUSIC" ? null : "series";
    return m.format === "NOVEL" ? "libros" : m.countryOfOrigin === "JP" ? "manga" : "manhwa";
  }
  /* Lo que da AniList → fichas por guardar. La misma obra puede estar en varias listas suyas: cuenta una vez. */
  function aFichas(entradas, tipo) {
    var vistas = {}, l = [];
    entradas.forEach(function (e) {
      var m = e && e.media, estado = e && ESTADOS[e.status];
      if (!m || !estado || vistas[m.id]) return;
      vistas[m.id] = true;
      var c = categoriaDe(m, tipo), titulo = String((m.title && (m.title.english || m.title.romaji)) || "").trim().slice(0, 300), img = m.coverImage || {};
      if (!c || !titulo) return;
      var f = MR.fichaNueva(c), visto = estado === "en_curso" || estado === "abandonado";
      f.titulo = titulo;
      f.estado = c === "peliculas" && estado === "en_curso" ? "pendiente" : estado;
      f.inicio = fecha(e.startedAt); f.fin = fecha(e.completedAt);
      if (f.inicio && f.fin && f.inicio > f.fin) f.inicio = null;
      if (e.score > 0) f.nota = Math.min(100, e.score) / 10;
      f.portada = img.extraLarge || img.large || null;
      var obra = { clave: "al:" + m.id, fuente: "AniList", titulo: titulo, det: MR.sugerencias.datosDeAnilist(m, c) };
      f.det = Object.assign({}, obra.det);
      if (visto && e.progress > 0 && c !== "peliculas") f.det.voy = { n: e.progress, u: "capitulo" };
      l.push({ clave: obra.clave, tocada: e.updatedAt || 0, obra: obra, parte: c === "series", ficha: MR.prepararFicha(f) });   /* (allí cada temporada va aparte) */
    });
    return l;
  }
  /* Lo que AniList sabe y la ficha no tiene: la portada, el autor, los géneros… */
  function llena(f, x) { return MR.sugerencias.rellenar(f, x.obra, x.ficha.portada ? { portada: x.ficha.portada } : null); }
  /* Lo de siempre (MR.traer.comparar) y, además, en qué fichas tuyas se puede rellenar lo que falta: llenan */
  function comparar(cosas, fichas) {
    var r = MR.traer.comparar(cosas, fichas), cambian = new Set(r.avanzan.map(function (x) { return x.ficha; }));
    r.llenan = r.tuyas.map(function (x) { return { ficha: x.ficha, campos: llena(x.ficha, x.con).campos, llenar: function (f) { return llena(f, x.con).ficha; } }; }).filter(function (x) { return x.campos.length; });
    r.llenan.forEach(function (x) { cambian.add(x.ficha); });
    r.iguales = r.tuyas.filter(function (x) { return !cambian.has(x.ficha); }).map(function (x) { return x.ficha.titulo; });
    return r;
  }

  /* p: alCerrar */
  U.HojaAnilist = function (p) {
    var e1 = useState(function () { var u = MR.local.leer(USUARIO, ""); return typeof u === "string" ? u : ""; }), usuario = e1[0], setUsuario = e1[1];
    var e2 = useState(""), error = e2[0], setError = e2[1];
    var e3 = useState(false), ocupado = e3[0], setOcupado = e3[1];
    var e4 = useState(null), lista = e4[0], setLista = e4[1];
    var e5 = useState({}), fuera = e5[0], setFuera = e5[1];
    function claves(l) { return l.nuevos.concat(l.avanzan).map(function (x) { return x.clave; }); }
    function traer(ev) {
      ev.preventDefault();
      /* (vale también la dirección del perfil) */
      var u = usuario.trim().replace(/^.*anilist\.co\/user\/([^/?#]+).*$/i, "$1").replace(/^@/, "");
      if (!u || ocupado) return;
      setOcupado(true); setError("");
      Promise.all([pedir(u, "MANGA", 1), pedir(u, "ANIME", 1)]).then(function (r) {
        var cosas = aFichas(r[0], "MANGA").concat(aFichas(r[1], "ANIME")).sort(function (x, y) { return y.tocada - x.tocada; });   /* primero, lo último que tocaste */
        if (!cosas.length) throw { mensaje: t("La lista de «{nombre}» está vacía.", { nombre: u }) };
        var c = comparar(cosas, MR.store.activas());
        MR.local.guardar(USUARIO, u);
        setFuera(MR.traer.fuera(DESCARTADOS, claves(c))); setLista(c); setOcupado(false);
      }).catch(function (e) { console.warn(e); setOcupado(false); setError((e && e.mensaje) || t("No se ha podido completar. Vuelve a intentarlo.")); });
    }
    function puestas(cuales) { return lista ? lista[cuales].filter(function (x) { return !fuera[x.clave]; }) : []; }
    var elegidas = puestas("nuevos"), avanzan = puestas("avanzan"), llenan = lista && !fuera[LLENAR] ? lista.llenan : [];
    var cuantas = elegidas.length + new Set(avanzan.concat(llenan).map(function (x) { return x.ficha; })).size;
    async function guardar() {
      setOcupado(true);
      try {
        var r = await MR.traer.guardarComparada({ nuevas: elegidas.map(function (x) { return x.ficha; }), avanzan: avanzan, completan: [], llenan: llenan });
        MR.traer.recordar(DESCARTADOS, claves(lista), fuera);
        MR.traer.seguir(r, p);
      } catch (e) { console.warn(e); setOcupado(false); MR.avisarFallo(e); }
    }
    function fila(x) {
      var f = x.ficha, voy = f.det.voy;
      return { clave: x.clave, titulo: f.titulo, imagen: f.portada, sub: [MR.nombreEstado(f.categoria, f.estado), voy ? t("Capítulo {n}", { n: voy.n }) : "", f.fin ? MR.fmtFecha(f.fin) : "", f.nota === null || f.nota === undefined ? "" : "★ " + MR.fmtNota(f.nota)].filter(Boolean).join(" · ") };
    }
    var grupos = lista ? [{ id: LLENAR, cosas: lista.llenan.length ? [{ clave: LLENAR, titulo: t("Rellenar lo que falta en {fichas} que ya tienes", { fichas: MR.plural(lista.llenan.length, "ficha", "fichas") }),
      sub: lista.llenan.reduce(function (l, x) { return l.concat(x.campos.filter(function (c) { return l.indexOf(c) < 0; })); }, []).map(function (c) { return t(c); }).join(" · ") }] : [] }].concat(MR.CATEGORIAS.map(function (c) { return { id: c.id, titulo: t(c.nombre), cosas: lista.nuevos.filter(function (x) { return x.ficha.categoria === c.id; }).map(fila) }; })) : [];
    var pie = lista && html`<button type="button" class="boton secundario" disabled=${ocupado} onClick=${function () { setLista(null); }}>${t("Volver atrás")}</button>
      <button type="button" class="boton" data-accion="anilist-guardar" disabled=${ocupado || !cuantas} onClick=${guardar}>${ocupado ? t("Guardando…") : t("Guardar {n}", { n: cuantas })}</button>`;
    return html`<${U.Hoja} titulo=${t("Mis listas de AniList")} alCerrar=${p.alCerrar} pie=${pie} id="anilist-cuerpo">
      ${!lista && html`<form class="traer-pasos" data-anilist="pedir" onSubmit=${traer}>
        <p>${t("Escribe tu nombre de usuario y vienen tus mangas, manhwas, novelas y anime, con el capítulo, la nota y las fechas. Después eliges qué guardar.")}</p>
        <div class="campo"><label for="anilist-usuario">${t("Tu nombre en AniList")}</label>
          <input class="entrada" id="anilist-usuario" type="text" autocomplete="off" autocapitalize="none" spellcheck=${false} maxlength="120" aria-invalid=${!!error} value=${usuario} onInput=${function (e) { setUsuario(e.target.value); setError(""); }} />
          ${error && html`<span class="error-campo" role="alert">${error}</span>`}
          <span class="ayuda">${t("Tu lista tiene que ser pública. No hace falta contraseña.")}</span></div>
        <div class="acciones"><button type="submit" class="boton" data-accion="anilist-traer" disabled=${ocupado || !usuario.trim()}><${Icono} n="descargar" t=${17} />${ocupado ? t("Buscando…") : t("Ver mi lista")}</button></div>
      </form>`}
      ${lista && html`<div class="traer-pasos" data-anilist="lista">
        <${U.Comparada} lista=${lista} grupos=${grupos} fuera=${fuera} poner=${setFuera} />
        ${![lista.nuevos, lista.avanzan, lista.llenan].some(function (l) { return l.length; }) && html`<div class="vacio"><h3>${t("Ya está todo al día")}</h3></div>`}
      </div>`}
    </${U.Hoja}>`;
  };
})();
