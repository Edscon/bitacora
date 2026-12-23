/* Traer las listas de AniList (manga, manhwa, novelas, series y películas de anime) con el nombre de usuario. Las listas
   públicas se pueden leer sin clave ni iniciar sesión. No se guarda nada hasta elegirlo. */
(function () {
  "use strict";
  var P = window.htmPreact, html = P.html, useState = P.useState, t = MR.t, U = MR.ui, Icono = U.Icono;
  var USUARIO = "anilist-usuario", DESCARTADOS = "anilist-no";   /* en este dispositivo: quién eres allí y lo que dejaste sin marcar */
  var PREGUNTA = "query($u:String,$t:MediaType,$c:Int){MediaListCollection(userName:$u,type:$t,chunk:$c,perChunk:500){hasNextChunk lists{entries{status " +
    "score(format:POINT_100) progress startedAt{year month day} completedAt{year month day} media{id format countryOfOrigin title{english romaji} coverImage{extraLarge large}}}}}}";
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
  function aFichas(entradas, tipo, ahora) {
    var vistas = {}, l = [];
    entradas.forEach(function (e) {
      var m = e && e.media, estado = e && ESTADOS[e.status];
      if (!m || !estado || vistas[m.id]) return;
      vistas[m.id] = true;
      var c = categoriaDe(m, tipo), titulo = String((m.title && (m.title.english || m.title.romaji)) || "").trim().slice(0, 300), img = m.coverImage || {};
      if (!c || !titulo) return;
      var f = MR.fichaNueva(c), visto = estado === "en_curso" || estado === "abandonado";
      f.creado = ahora; f.titulo = titulo;
      f.estado = c === "peliculas" && estado === "en_curso" ? "pendiente" : estado;
      f.inicio = fecha(e.startedAt); f.fin = fecha(e.completedAt);
      if (f.inicio && f.fin && f.inicio > f.fin) f.inicio = null;
      if (e.score > 0) f.nota = Math.min(100, e.score) / 10;
      f.portada = img.extraLarge || img.large || null;
      if (visto && e.progress > 0 && c !== "peliculas") f.det = { voy: { n: e.progress, u: "capitulo" } };
      l.push({ clave: "al:" + m.id, ficha: MR.prepararFicha(f) });
    });
    return l;
  }
  /* Qué es nuevo y qué ya está. De lo que ya está solo cambia el capítulo de lo que se está leyendo, y solo hacia delante. */
  function comparar(cosas, fichas) {
    var por = {}, r = { nuevos: [], suben: [], iguales: 0 };
    function clave(f) { return f.categoria + "|" + MR.claveTitulo(f.titulo); }
    fichas.forEach(function (f) { if (!f.ejemplo && MR.entendida(f) && !por[clave(f)]) por[clave(f)] = f; });
    cosas.forEach(function (x) {
      var f = por[clave(x.ficha)], voy = x.ficha.det.voy, antes = f && f.det && f.det.voy;
      if (!f) { r.nuevos.push(x); return; }
      if (voy && f.estado === "en_curso" && f.categoria !== "series" && (!antes || (antes.u === "capitulo" && antes.n < voy.n))) r.suben.push({ ficha: f, antes: antes ? antes.n : 0, n: voy.n });
      else r.iguales++;
    });
    return r;
  }

  /* p: alCerrar */
  U.HojaAnilist = function (p) {
    var e1 = useState(function () { var u = MR.local.leer(USUARIO, ""); return typeof u === "string" ? u : ""; }), usuario = e1[0], setUsuario = e1[1];
    var e2 = useState(""), error = e2[0], setError = e2[1];
    var e3 = useState(false), ocupado = e3[0], setOcupado = e3[1];
    var e4 = useState(null), lista = e4[0], setLista = e4[1];
    var e5 = useState({}), fuera = e5[0], setFuera = e5[1];
    function traer(ev) {
      ev.preventDefault();
      /* (vale también la dirección del perfil) */
      var u = usuario.trim().replace(/^.*anilist\.co\/user\/([^/?#]+).*$/i, "$1").replace(/^@/, "");
      if (!u || ocupado) return;
      setOcupado(true); setError("");
      Promise.all([pedir(u, "MANGA", 1), pedir(u, "ANIME", 1)]).then(function (r) {
        var ahora = Date.now(), cosas = aFichas(r[0], "MANGA", ahora).concat(aFichas(r[1], "ANIME", ahora));
        if (!cosas.length) throw { mensaje: t("La lista de «{nombre}» está vacía.", { nombre: u }) };
        var c = comparar(cosas, MR.store.activas()), antes = MR.local.leer(DESCARTADOS, []), no = {};
        c.nuevos.forEach(function (x) { if (Array.isArray(antes) && antes.indexOf(x.clave) >= 0) no[x.clave] = true; });
        MR.local.guardar(USUARIO, u);
        setFuera(no); setLista(c); setOcupado(false);
      }).catch(function (e) { console.warn(e); setOcupado(false); setError((e && e.mensaje) || t("No se ha podido completar. Vuelve a intentarlo.")); });
    }
    var elegidas = lista ? lista.nuevos.filter(function (x) { return !fuera[x.clave]; }) : [], cuantas = elegidas.length + (lista ? lista.suben.length : 0);
    async function guardar() {
      setOcupado(true);
      var nuevas = elegidas.map(function (x) { return x.ficha; }), antes = lista.suben.map(function (x) { return x.ficha; });
      var cambiadas = lista.suben.map(function (x) { var f = MR.clonar(x.ficha); f.det = Object.assign({}, f.det, { voy: { n: x.n, u: "capitulo" } }); return f; });
      try {
        await MR.store.guardarVarias(nuevas.concat(cambiadas));
        MR.local.guardar(DESCARTADOS, lista.nuevos.filter(function (x) { return fuera[x.clave]; }).map(function (x) { return x.clave; }));
        p.alCerrar();
        MR.avisar([nuevas.length ? MR.plural(nuevas.length, "ficha añadida", "fichas añadidas") : "", cambiadas.length ? MR.plural(cambiadas.length, "capítulo al día", "capítulos al día") : ""].filter(Boolean).join(" · "),
          { accion: { texto: t("Deshacer"), hacer: function () {
            Promise.all([MR.store.eliminarVarias(nuevas.map(function (f) { return f.id; })), antes.length ? MR.store.guardarVarias(antes) : null]).catch(MR.avisarFallo);
          } } });
      } catch (e) { console.warn(e); setOcupado(false); MR.avisarFallo(e); }
    }
    function marcar(cosas, si) { var x = Object.assign({}, fuera); cosas.forEach(function (c) { if (si) delete x[c.clave]; else x[c.clave] = true; }); setFuera(x); }
    var grupos = lista ? MR.CATEGORIAS.map(function (c) { return { cat: c, cosas: lista.nuevos.filter(function (x) { return x.ficha.categoria === c.id; }) }; }).filter(function (g) { return g.cosas.length; }) : [];
    var pie = lista && html`<button type="button" class="boton secundario" disabled=${ocupado} onClick=${function () { setLista(null); }}>${t("Volver atrás")}</button>
      <button type="button" class="boton" data-accion="anilist-guardar" disabled=${ocupado || !cuantas} onClick=${guardar}>${ocupado ? t("Guardando…") : t("Guardar {n}", { n: cuantas })}</button>`;
    return html`<${U.Hoja} titulo=${t("Mis listas de AniList")} alCerrar=${p.alCerrar} pie=${pie} id="anilist-cuerpo">
      ${!lista && html`<form class="steam-pasos" data-anilist="pedir" onSubmit=${traer}>
        <p>${t("Escribe tu nombre de usuario y vienen tus mangas, manhwas, novelas y anime, con el capítulo, la nota y las fechas. Después eliges qué guardar.")}</p>
        <div class="campo"><label for="anilist-usuario">${t("Tu nombre en AniList")}</label>
          <input class="entrada" id="anilist-usuario" type="text" autocomplete="off" autocapitalize="none" spellcheck=${false} maxlength="120" aria-invalid=${!!error} value=${usuario} onInput=${function (e) { setUsuario(e.target.value); setError(""); }} />
          ${error && html`<span class="error-campo" role="alert">${error}</span>`}
          <span class="ayuda">${t("Tu lista tiene que ser pública. No hace falta contraseña.")}</span></div>
        <div class="acciones"><button type="submit" class="boton" data-accion="anilist-traer" disabled=${ocupado || !usuario.trim()}><${Icono} n="descargar" t=${17} />${ocupado ? t("Buscando…") : t("Ver mi lista")}</button></div>
      </form>`}
      ${lista && html`<div class="steam-pasos" data-anilist="lista">
        ${lista.suben.length > 0 && html`<section data-anilist="suben"><h3>${t("Ya los tienes: se pone el capítulo al día")}</h3>
          <div class="lista">${lista.suben.map(function (x) {
            return html`<div class="fila" key=${x.ficha.id}><span class="fila-cuerpo"><span class="fila-titulo">${x.ficha.titulo}</span></span><b class="num">${x.antes ? MR.fmtNumero(x.antes) + " → " : ""}${MR.fmtNumero(x.n)}</b></div>`; })}</div></section>`}
        ${grupos.map(function (g) {
          var todas = g.cosas.every(function (x) { return !fuera[x.clave]; });
          return html`<section key=${g.cat.id} data-grupo=${g.cat.id}>
            <div class="steam-cab"><h3>${t(g.cat.nombre)} <span class="cuenta">${g.cosas.length}</span></h3>
              <button type="button" class="enlace" data-todas=${g.cat.id} onClick=${function () { marcar(g.cosas, !todas); }}>${todas ? t("Desmarcar todos") : t("Marcar todos")}</button></div>
            <div class="lista">${g.cosas.map(function (x) {
              var f = x.ficha, si = !fuera[x.clave], voy = f.det.voy;
              return html`<div class=${"fila steam-juego" + (si ? " elegida" : "")} key=${x.clave} data-de=${f.titulo}>
                <button type="button" class="fila-cuerpo steam-marca" aria-pressed=${si} onClick=${function () { marcar([x], !si); }}>
                  <span class="marca-elegir">${si && html`<${Icono} n="hecho" t=${16} />`}</span>
                  ${f.portada && html`<img class="portada-hallada" src=${f.portada} alt="" loading="lazy" referrerpolicy="no-referrer" />`}
                  <span><span class="fila-titulo">${f.titulo}</span><span class="fila-sub">${[MR.nombreEstado(f.categoria, f.estado), voy ? t("Capítulo {n}", { n: voy.n }) : "", f.fin ? MR.fmtFecha(f.fin) : "", f.nota === null || f.nota === undefined ? "" : "★ " + MR.fmtNota(f.nota)].filter(Boolean).join(" · ")}</span></span></button></div>`; })}</div></section>`; })}
        ${!cuantas && !lista.nuevos.length && html`<div class="vacio"><h3>${t("Ya está todo al día")}</h3></div>`}
        ${lista.iguales > 0 && html`<p class="ayuda">${t("Ya apuntados y sin cambios: {n}.", { n: lista.iguales })}</p>`}
      </div>`}
    </${U.Hoja}>`;
  };

  /* De dónde se pueden traer cosas, en un solo sitio para todas las pantallas. */
  var DE = [
    { id: "steam", texto: function () { return t("Juegos de Steam"); }, para: ["videojuegos"] },
    { id: "playnite", texto: function () { return t("Juegos de otras tiendas"); }, para: ["videojuegos"] },
    { id: "anilist", texto: function () { return t("Manga y anime de AniList"); }, para: ["manga", "manhwa", "series"] }
  ];
  /* p: ver(id), categoria (solo lo que le sirve; sin ella, todo), copia() (además, una copia), botones */
  U.Traer = function (p) {
    var l = DE.filter(function (x) { return !p.categoria || x.para.indexOf(p.categoria) >= 0; });
    if (!l.length) return null;
    if (p.botones) return html`<div class="acciones">${l.map(function (x) {
      return html`<button type="button" class="boton secundario" key=${x.id} data-accion=${x.id} onClick=${function () { p.ver(x.id); }}><${Icono} n="descargar" t=${17} />${x.texto()}</button>`; })}</div>`;
    return html`<p class="vacio-traer"><span>${t("¿Ya lo tienes en otro sitio?")}</span>
      ${l.map(function (x) { return html`<button type="button" class="enlace" key=${x.id} data-traer=${x.id} onClick=${function () { p.ver(x.id); }}>${x.texto()}</button>`; })}
      ${p.copia && html`<button type="button" class="enlace" data-traer="copia" onClick=${p.copia}>${t("Una copia de esta web")}</button>`}</p>`;
  };
})();
