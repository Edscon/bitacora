/* Traer los libros de Goodreads y las películas de Letterboxd con el archivo que cada web deja descargar. El archivo se
   lee aquí mismo y no se guarda nada hasta elegirlo. Las columnas se buscan por su nombre, no por el sitio que ocupan. */
(function () {
  "use strict";
  var P = window.htmPreact, html = P.html, useState = P.useState, t = MR.t, U = MR.ui, Icono = U.Icono;

  /* ---------------- Leer ---------------- */
  /* Un CSV → [{ columna: valor }], con los nombres de columna en minúsculas. Entre comillas puede haber comas, saltos de
     línea y comillas dobladas. */
  function leerCsv(texto) {
    var filas = [], fila = [], v = "", dentro = false, s = String(texto).replace(/^\uFEFF/, "");
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (dentro) { if (c !== "\"") v += c; else if (s[i + 1] === "\"") { v += c; i++; } else dentro = false; }
      else if (c === "\"") dentro = true;
      else if (c === ",") { fila.push(v); v = ""; }
      else if (c === "\n") { fila.push(v); filas.push(fila); fila = []; v = ""; }
      else if (c !== "\r") v += c;
    }
    if (v || fila.length) { fila.push(v); filas.push(fila); }
    var cab = (filas.shift() || []).map(function (x) { return x.trim().toLowerCase(); });
    return filas.filter(function (f) { return f.length > 1; }).map(function (f) {
      var o = {};
      cab.forEach(function (k, j) { o[k] = (f[j] || "").trim(); });
      return o;
    });
  }
  /* Los CSV de un .zip → [{ nombre, texto }]. El índice está al final del archivo; cada entrada va tal cual o comprimida. */
  async function leerZip(bytes) {
    var d = new DataView(bytes), fin = d.byteLength - 22, l = [];
    while (fin >= 0 && d.getUint32(fin, true) !== 0x06054b50) fin--;
    if (fin < 0) throw new Error("zip");
    var n = d.getUint16(fin + 10, true), en = d.getUint32(fin + 16, true);
    for (var i = 0; i < n; i++) {
      var como = d.getUint16(en + 10, true), peso = d.getUint32(en + 20, true), largo = d.getUint16(en + 28, true), de = d.getUint32(en + 42, true);
      var nombre = new TextDecoder().decode(new Uint8Array(bytes, en + 46, largo));
      en += 46 + largo + d.getUint16(en + 30, true) + d.getUint16(en + 32, true);
      if (!/\.csv$/i.test(nombre)) continue;
      var desde = de + 30 + d.getUint16(de + 26, true) + d.getUint16(de + 28, true), trozo = new Blob([bytes.slice(desde, desde + peso)]);
      if (como === 8) {
        if (!window.DecompressionStream) throw { mensaje: t("Este navegador no puede abrir el .zip. Descomprímelo y elige aquí sus archivos .csv.") };
        l.push({ nombre: nombre, texto: await new Response(trozo.stream().pipeThrough(new DecompressionStream("deflate-raw"))).text() });
      } else if (!como) l.push({ nombre: nombre, texto: await trozo.text() });
    }
    return l;
  }
  async function leerArchivos(archivos) {
    var l = [];
    for (var i = 0; i < archivos.length; i++) {
      var b = await archivos[i].arrayBuffer(), x = new Uint8Array(b);
      if (x[0] === 80 && x[1] === 75) l = l.concat(await leerZip(b));   /* «PK»: un .zip */
      else l.push({ nombre: archivos[i].name, texto: new TextDecoder().decode(x) });
    }
    return l;
  }

  /* ---------------- De cada web a fichas ---------------- */
  function fecha(v) { var f = String(v || "").replace(/\//g, "-"); return MR.fechaValida(f) ? f : null; }
  function entero(v) { var n = parseInt(v, 10); return n > 0 ? n : null; }
  function deCinco(v) { var n = parseFloat(v); return n > 0 && n <= 5 ? n * 2 : null; }   /* allí las notas van hasta 5 */
  function llano(v) { return new DOMParser().parseFromString(String(v || "").replace(/<br\s*\/?>/gi, "\n"), "text/html").body.textContent.trim(); }

  function goodreads(archivos) {
    var l = [];
    archivos.forEach(function (a) {
      leerCsv(a.texto).forEach(function (x, i) {
        if (!x.title || x["exclusive shelf"] === undefined) return;
        var f = MR.fichaNueva("libros"), balda = x["exclusive shelf"], leido = fecha(x["date read"]), formato = x.binding || "";
        f.inicio = f.fin = null;   /* (una ficha nueva trae la fecha de hoy) */
        f.titulo = x.title.replace(/\s*\([^()]*#[^()]*\)$/, "").slice(0, 300);   /* «Título (Saga, #1)» */
        f.estado = balda === "currently-reading" ? "en_curso" : /not-finish|dnf|abandon/.test(balda) ? "abandonado"
          : balda === "read" || (balda !== "to-read" && leido) ? "terminado" : "pendiente";
        if (f.estado === "terminado" || f.estado === "abandonado") f.fin = leido;
        f.nota = f.estado === "pendiente" ? null : deCinco(x["my rating"]);
        f.opinion = llano(x["my review"]);
        f.det = {};
        if (x.author) f.det.autor = x.author.replace(/\s+/g, " ");
        if (entero(x["number of pages"])) f.det.paginas = entero(x["number of pages"]);
        if (f.estado !== "pendiente" && formato) f.det.formato = /audi/i.test(formato) ? "audiolibro" : /kindle|ebook|nook/i.test(formato) ? "ebook" : "papel";
        l.push({ clave: "gr:" + (x["book id"] || i), tocada: leido || fecha(x["date added"]) || "", sub: f.det.autor || "", aqui: MR.tituloAqui("libros", f.titulo, f.det.autor), ficha: MR.prepararFicha(f) });
      });
    });
    return l;
  }

  /* Letterboxd lo reparte en varios archivos: el diario (cada vez que la viste, con su día), lo visto, las notas, las
     críticas y lo que quieres ver. Se junta por título y año. En «watched» la fecha es la del apunte: no se usa. */
  function letterboxd(archivos) {
    var por = {}, l = [];
    archivos.forEach(function (a) {
      if (/(^|\/)(deleted|orphaned|likes|lists)\//i.test(a.nombre)) return;
      var cual = (/(diary|watched|ratings|reviews|watchlist)[^/]*$/i.exec(a.nombre) || [])[1];
      if (cual) leerCsv(a.texto).forEach(function (x) {
        if (!x.name) return;
        var k = MR.claveTitulo(x.name) + "|" + (x.year || ""), o = por[k];
        if (!o) { o = por[k] = { titulo: x.name, anio: entero(x.year), vista: false, nota: null, dias: {}, tocada: "" }; l.push(o); }
        var f = fecha(x["watched date"]), n = deCinco(x.rating), apunte = f || fecha(x.date) || "";
        if (apunte > o.tocada) o.tocada = apunte;
        cual = cual.toLowerCase();
        if (cual === "watchlist") return;
        o.vista = true;
        if (cual === "ratings") o.nota = n;
        if (cual === "diary" || cual === "reviews") {
          var texto = llano(x.review), d = f || "";
          var v = o.dias[d] || (o.dias[d] = { fecha: f, nota: null, comentario: "" });
          if (n !== null) v.nota = n;
          if (texto) v.comentario = texto;
        }
      });
    });
    return l.map(function (o) {
      /* una crítica sin día es de la última vez, no una vez más */
      var suelta = o.dias[""], con = Object.keys(o.dias).filter(Boolean).sort(), ultima = o.dias[con[con.length - 1]];
      if (suelta && ultima) { delete o.dias[""]; if (ultima.nota === null) ultima.nota = suelta.nota; ultima.comentario = ultima.comentario || suelta.comentario; }
      var f = MR.fichaNueva("peliculas"), dias = Object.keys(o.dias).sort().map(function (d) { return o.dias[d]; }), una = dias.shift();
      f.titulo = o.titulo.slice(0, 300);
      f.inicio = f.fin = null;
      f.estado = o.vista ? "terminado" : "pendiente";
      if (una) { f.fin = una.fecha; f.nota = una.nota; f.opinion = una.comentario; if (dias.length) f.veces = dias; }
      if (f.nota === null && !dias.length) f.nota = o.nota;
      f.det = o.anio ? { estreno: o.anio } : {};
      return { clave: "lb:" + MR.claveTitulo(o.titulo) + "|" + (o.anio || ""), tocada: o.tocada, sub: o.anio ? String(o.anio) : "", aqui: MR.tituloAqui("peliculas", f.titulo, o.anio), ficha: MR.prepararFicha(f) };
    });
  }

  /* Qué es nuevo, qué tenías pendiente y ya has terminado, y qué sigue igual. Dos películas con el mismo título y otro año son
     distintas; y vale el título en inglés o en castellano. De lo tuyo solo se pone lo que falta. */
  function comparar(cosas, fichas) {
    var por = {}, r = { nuevos: [], acaban: [], iguales: 0 }, vistas = {};
    fichas.forEach(function (f) { if (!f.ejemplo && MR.entendida(f)) { var k = f.categoria + "|" + MR.claveTitulo(f.titulo); (por[k] = por[k] || []).push(f); } });
    cosas.forEach(function (x) {
      var n = x.ficha, k = n.categoria + "|" + MR.claveTitulo(n.titulo), a = n.det.estreno;
      var f = (por[k] || []).concat((x.aqui && por[n.categoria + "|" + MR.claveTitulo(x.aqui)]) || []).find(function (g) { var b = g.det && g.det.estreno; return !a || !b || Math.abs(a - b) <= 1; });
      if (f && n.estado === "terminado" && (f.estado === "pendiente" || f.estado === "en_curso") && !vistas[f.id]) { vistas[f.id] = true; r.acaban.push({ ficha: f, con: n }); }
      else if (f || vistas[k + (a || "")]) r.iguales++;
      else { vistas[k + (a || "")] = true; r.nuevos.push(x); }
    });
    return r;
  }
  function acabada(x) {
    var f = MR.clonar(x.ficha), n = x.con;
    f.estado = "terminado"; f.fin = n.fin || f.fin || null;
    if (f.nota === null || f.nota === undefined) f.nota = n.nota;
    if (!f.opinion) f.opinion = n.opinion;
    if (n.veces && !MR.vecesDe(f).length) f.veces = MR.clonar(n.veces);
    return MR.prepararFicha(f);
  }

  /* ---------------- La hoja ---------------- */
  var WEBS = {
    goodreads: { leer: goodreads, recuerdo: "goodreads-no", acepta: ".csv,text/csv", titulo: function () { return t("Mis libros de Goodreads"); },
      ir: "https://www.goodreads.com/review/import", irTexto: function () { return t("Ir a Goodreads"); },
      paso: function () { return t("En Goodreads, desde un ordenador, pulsa «Export Library» y descarga el archivo cuando esté listo."); } },
    letterboxd: { leer: letterboxd, recuerdo: "letterboxd-no", acepta: ".zip,.csv,application/zip,text/csv", titulo: function () { return t("Mis películas de Letterboxd"); },
      ir: "https://letterboxd.com/settings/data/", irTexto: function () { return t("Ir a Letterboxd"); },
      paso: function () { return t("En Letterboxd, abre los ajustes, apartado «Data», y pulsa «Export your data». Se descarga un .zip."); } }
  };
  /* p: de ("goodreads" o "letterboxd"), alCerrar, verPortadas(ids) */
  U.HojaArchivo = function (p) {
    var web = WEBS[p.de], ref = P.useRef(null);
    var e1 = useState(""), error = e1[0], setError = e1[1];
    var e2 = useState(false), ocupado = e2[0], setOcupado = e2[1];
    var e3 = useState(null), lista = e3[0], setLista = e3[1];
    var e4 = useState({}), fuera = e4[0], setFuera = e4[1];
    var e5 = useState(null), hecho = e5[0], setHecho = e5[1];   /* { texto, deshacer, sinFoto } */
    var e6 = useState(true), aqui = e6[0], setAqui = e6[1];   /* títulos en castellano, los que se conocen */
    function claves(l) { return l.nuevos.map(function (x) { return x.clave; }); }
    async function elegido(ev) {
      var a = Array.from(ev.target.files || []);
      ev.target.value = "";
      if (!a.length) return;
      setOcupado(true); setError("");
      try {
        var cosas = web.leer(await leerArchivos(a)).sort(function (x, y) { return y.tocada.localeCompare(x.tocada); });
        if (!cosas.length) throw { mensaje: t("Aquí no hay nada que traer. Comprueba que es el archivo que te ha dado la web, sin cambiarle el nombre.") };
        var c = comparar(cosas, MR.store.activas());
        setFuera(MR.traer.fuera(web.recuerdo, claves(c))); setLista(c);
      } catch (e) { console.warn(e); setError((e && e.mensaje) || t("No se ha podido leer el archivo.")); }
      setOcupado(false);
    }
    var elegidas = lista ? lista.nuevos.filter(function (x) { return !fuera[x.clave]; }) : [], cuantas = elegidas.length + (lista ? lista.acaban.length : 0);
    async function guardar() {
      setOcupado(true);
      var nuevas = elegidas.map(function (x) { return aqui && x.aqui ? Object.assign({}, x.ficha, { titulo: x.aqui }) : x.ficha; });
      try {
        var deshacer = await MR.traer.guardar(nuevas, lista.acaban.map(acabada), lista.acaban.map(function (x) { return x.ficha; }));
        MR.traer.recordar(web.recuerdo, claves(lista), fuera);
        var texto = [nuevas.length ? MR.plural(nuevas.length, "ficha añadida", "fichas añadidas") : "", lista.acaban.length ? MR.plural(lista.acaban.length, "terminada", "terminadas") : ""].filter(Boolean).join(" · ");
        var sinFoto = MR.store.estado.enLinea ? MR.portadas.faltan(nuevas).map(function (f) { return f.id; }) : [];
        if (sinFoto.length) { setHecho({ texto: texto, deshacer: deshacer, sinFoto: sinFoto }); return; }
        p.alCerrar();
        MR.avisar(texto, { accion: { texto: t("Deshacer"), hacer: deshacer } });
      } catch (e) { console.warn(e); setOcupado(false); MR.avisarFallo(e); }
    }
    function fila(x) {
      var f = x.ficha, h = MR.ultimaNota(f).nota, dia = MR.ultimaFecha(f), veces = MR.vecesDe(f).length + 1;
      return { clave: x.clave, titulo: aqui && x.aqui ? x.aqui : f.titulo, sub: [aqui && x.aqui ? f.titulo : "", x.sub, dia ? MR.fmtFecha(dia) : "", h === null ? "" : "★ " + MR.fmtNota(h), veces > 1 ? MR.plural(veces, "vez", "veces") : ""].filter(Boolean).join(" · ") };
    }

    if (hecho) return html`<${U.Hoja} titulo=${web.titulo()} alCerrar=${p.alCerrar} id="archivo-cuerpo"
      pie=${html`<button type="button" class="boton secundario" data-accion="archivo-ahora-no" onClick=${p.alCerrar}>${t("Ahora no")}</button>
        <button type="button" class="boton" data-accion="archivo-portadas" onClick=${function () { p.alCerrar(); p.verPortadas(hecho.sinFoto); }}><${Icono} n="buscar" t=${17} />${t("Buscar portadas ({n})", { n: hecho.sinFoto.length })}</button>`}>
      <div class="traer-pasos" data-archivo="hecho"><h3 role="status">${hecho.texto}</h3>
        <p>${t("Llegan sin portada: se pueden buscar todas de una vez.")}</p>
        <div class="acciones"><button type="button" class="enlace" data-accion="archivo-deshacer" onClick=${function () { hecho.deshacer(); p.alCerrar(); }}>${t("Deshacer")}</button></div></div>
    </${U.Hoja}>`;

    var cat = p.de === "goodreads" ? "libros" : "peliculas";
    var grupos = lista ? MR.cat(cat).estados.slice().reverse().map(function (k) { return { id: k, titulo: MR.nombreEstado(cat, k), cosas: lista.nuevos.filter(function (x) { return x.ficha.estado === k; }).map(fila) }; }) : [];
    var pie = lista && html`<button type="button" class="boton secundario" disabled=${ocupado} onClick=${function () { setLista(null); }}>${t("Volver atrás")}</button>
      <button type="button" class="boton" data-accion="archivo-guardar" disabled=${ocupado || !cuantas} onClick=${guardar}>${ocupado ? t("Guardando…") : t("Guardar {n}", { n: cuantas })}</button>`;
    return html`<${U.Hoja} titulo=${web.titulo()} alCerrar=${p.alCerrar} pie=${pie} id="archivo-cuerpo">
      ${!lista && html`<div class="traer-pasos" data-archivo="pedir">
        <ol class="pasos-lista">
          <li>${web.paso()} <a class="enlace" href=${web.ir} target="_blank" rel="noopener noreferrer">${web.irTexto()}</a></li>
          <li>${t("Elige aquí ese archivo, tal como ha llegado.")}</li>
        </ol>
        ${error && html`<p class="error-campo" role="alert">${error}</p>`}
        <div class="acciones"><button type="button" class="boton" data-accion="archivo-elegir" disabled=${ocupado} onClick=${function () { ref.current.click(); }}><${Icono} n="descargar" t=${17} />${t("Elegir el archivo")}</button></div>
        <input type="file" multiple accept=${web.acepta} class="solo-lector" tabindex="-1" aria-hidden="true" data-archivo-web="1" ref=${ref} onChange=${elegido} />
        <p class="ayuda">${t("El archivo se lee aquí mismo: no se envía a ningún sitio.")}</p>
      </div>`}
      ${lista && html`<div class="traer-pasos" data-archivo="lista">
        ${lista.acaban.length > 0 && html`<section data-archivo="acaban"><h3>${t("Los tenías por terminar: pasan a terminados")}</h3>
          <div class="lista">${lista.acaban.map(function (x) {
            return html`<div class="fila" key=${x.ficha.id}><span class="fila-cuerpo"><span class="fila-titulo">${x.ficha.titulo}</span><span class="fila-sub">${x.con.fin ? MR.fmtFecha(x.con.fin) : ""}</span></span></div>`; })}</div></section>`}
        ${lista.nuevos.some(function (x) { return x.aqui; }) && html`<p class="ayuda" data-titulos=${aqui ? "aqui" : "alli"}>${aqui ? t("Los títulos más conocidos salen en castellano.") : t("Los títulos salen como en la otra web.")}${" "}
          <button type="button" class="enlace" data-accion="titulos-aqui" onClick=${function () { setAqui(!aqui); }}>${aqui ? t("Dejarlos en inglés") : t("Ponerlos en castellano")}</button></p>`}
        <${U.ListaElegir} grupos=${grupos} fuera=${fuera} poner=${setFuera} />
        ${!cuantas && !lista.nuevos.length && html`<div class="vacio"><h3>${t("Ya está todo al día")}</h3></div>`}
        ${lista.iguales > 0 && html`<p class="ayuda">${t("Ya apuntados y sin cambios: {n}.", { n: lista.iguales })}</p>`}
      </div>`}
    </${U.Hoja}>`;
  };
})();
