/* Traer los libros de Goodreads, las películas de Letterboxd y los sitios de Google Maps con el archivo que cada web deja descargar. El archivo se
   lee aquí mismo y no se guarda nada hasta elegirlo. Las columnas se buscan por su nombre, no por el sitio que ocupan. */
(function () {
  "use strict";
  var P = window.htmPreact, html = P.html, useState = P.useState, t = MR.t, U = MR.ui, Icono = U.Icono;

  /* ---------------- Leer ---------------- */
  /* Un CSV → [{ columna: valor }], con los nombres de columna en minúsculas. Entre comillas puede haber comas, saltos de
     línea y comillas dobladas. esCabecera(fila), opcional: lo que haya antes de esa fila se salta. */
  function leerCsv(texto, esCabecera) {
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
    if (esCabecera) while (filas.length && !esCabecera(filas[0])) filas.shift();
    var cab = (filas.shift() || []).map(function (x) { return x.trim().toLowerCase(); });
    return filas.filter(function (f) { return f.length > 1; }).map(function (f) {
      var o = {};
      cab.forEach(function (k, j) { o[k] = (f[j] || "").trim(); });
      return o;
    });
  }
  /* Los archivos de un .zip que interesan (cuales: su final) → [{ nombre, texto }]. El índice está al final del archivo; cada entrada va tal cual o comprimida. */
  async function leerZip(bytes, cuales) {
    var d = new DataView(bytes), fin = d.byteLength - 22, l = [];
    while (fin >= 0 && d.getUint32(fin, true) !== 0x06054b50) fin--;
    if (fin < 0) throw new Error("zip");
    var n = d.getUint16(fin + 10, true), en = d.getUint32(fin + 16, true);
    for (var i = 0; i < n; i++) {
      var como = d.getUint16(en + 10, true), peso = d.getUint32(en + 20, true), largo = d.getUint16(en + 28, true), de = d.getUint32(en + 42, true);
      var nombre = new TextDecoder().decode(new Uint8Array(bytes, en + 46, largo));
      en += 46 + largo + d.getUint16(en + 30, true) + d.getUint16(en + 32, true);
      if (!cuales.test(nombre)) continue;
      var desde = de + 30 + d.getUint16(de + 26, true) + d.getUint16(de + 28, true), trozo = new Blob([bytes.slice(desde, desde + peso)]);
      if (como === 8) {
        if (!window.DecompressionStream) throw { mensaje: t("Este navegador no puede abrir el .zip. Descomprímelo y elige aquí sus archivos.") };
        l.push({ nombre: nombre, texto: await new Response(trozo.stream().pipeThrough(new DecompressionStream("deflate-raw"))).text() });
      } else if (!como) l.push({ nombre: nombre, texto: await trozo.text() });
    }
    return l;
  }
  async function leerArchivos(archivos, cuales) {
    var l = [];
    for (var i = 0; i < archivos.length; i++) {
      var b = await archivos[i].arrayBuffer(), x = new Uint8Array(b);
      if (x[0] === 80 && x[1] === 75) l = l.concat(await leerZip(b, cuales));   /* «PK»: un .zip */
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

  /* Google Maps da los sitios destacados y tus reseñas en un GeoJSON, y cada lista en un CSV que solo trae el nombre, una nota y
     el enlace. Los nombres de los campos han cambiado con los años: se miran sin mayúsculas ni separadores. Google no dice de
     qué es cada sitio: si es de comer se adivina por el nombre (o el de su lista), y eso solo decide qué sale marcado. */
  var DE_COMER = /restaura|ristorant|\bbar\b|\bcafe|coffee|pizz|sushi|ramen|burger|hambur|tavern|tabern|tasca|\bbraser|asador|grill|steak|\bfood|gastro|bistro|brunch|baker|pastis|pastel|patisser|\bforn\b|\bhorno\b|panader|gelat|helad|ice cream|xocolat|chocolat|cervec|cervez|brew|\bpub\b|vermut|bodega|celler|cantina|trattor|osteria|izakaya|noodle|kebab|\btaco|taquer|curry|\bthai|tapas|pintxo|marisq|arros|arroc|paella|\bcuina|\bcocina|kitchen|\bfonda\b|\bmeson\b|\bcomer\b|\bcomida|menjar/;
  function campos(o) { var r = {}; Object.keys(o || {}).forEach(function (k) { r[k.toLowerCase().replace(/[^a-z]/g, "")] = o[k]; }); return r; }
  function mismoSitio(a, b) {
    if (MR.puntoValido(a.punto) && MR.puntoValido(b.punto)) return MR.distancia(a.punto, b.punto) < 300;
    return !a.ciudad || !b.ciudad || MR.normalizar(a.ciudad) === MR.normalizar(b.ciudad);
  }
  function googlemaps(archivos) {
    var l = [], por = {};
    function apuntar(o) {
      var titulo = String(o.titulo || "").trim().slice(0, 300), url = String(o.url || "").trim().replace(/^http:/i, "https:"), k = MR.claveTitulo(titulo);
      if (!titulo) return;
      var leido = o.punto || (MR.leerPunto(url) || {}).punto, d = {}, zona = /(?:^|,)\s*(?:[A-Z]{1,2}-)?\d{4,5}\s+([^,\d]+)/.exec(o.direccion || "");
      if (/^https:\/\/\S+$/.test(url)) d.mapa = url;
      if (leido) d.punto = leido;
      if (o.direccion) d.direccion = String(o.direccion).trim().slice(0, 300);
      if (zona) d.ciudad = zona[1].trim();
      var x = (por[k] = por[k] || []).find(function (y) { return mismoSitio(y.det, d); });
      if (!x) { x = { titulo: titulo, det: {}, nota: null, texto: "", listas: [], tocada: "", vez: por[k].length }; por[k].push(x); l.push(x); }
      Object.keys(d).forEach(function (c) { if (!x.det[c]) x.det[c] = d[c]; });
      if (o.nota) x.nota = o.nota;
      if (o.texto && x.texto.indexOf(o.texto) < 0) x.texto = (x.texto ? x.texto + "\n\n" : "") + o.texto;
      if (o.estuve) x.estuve = true;
      if (o.lista && x.listas.indexOf(o.lista) < 0) x.listas.push(o.lista);
      if (o.dia > x.tocada) x.tocada = o.dia;
    }
    archivos.forEach(function (a) {
      if (!/json$/i.test(a.nombre)) {
        var lista = a.nombre.replace(/^.*\//, "").replace(/\.csv$/i, "");
        leerCsv(a.texto, function (f) { return f.some(function (v) { return v.trim().toLowerCase() === "url"; }); }).forEach(function (x) {
          if (/\/maps|maps\.|goo\.gl/i.test(x.url || "")) apuntar({ titulo: x.title || x["título"] || x["títol"], url: x.url, texto: llano([x.note || x.nota, x.comment || x.comentario || x.comentari].filter(Boolean).join("\n")), lista: lista });
        });
        return;
      }
      var j = null;
      try { j = JSON.parse(a.texto); } catch (e) { return; }
      (j && Array.isArray(j.features) ? j.features : []).forEach(function (s) {
        var p = campos(s && s.properties), en = campos(p.location), g = campos(en.geocoordinates), c = (s && s.geometry && s.geometry.coordinates) || [];
        var punto = MR.puntoLimpio({ lat: Number(c[1]), lng: Number(c[0]) });
        if (!punto || (!punto.lat && !punto.lng)) punto = MR.puntoLimpio({ lat: parseFloat(g.latitude), lng: parseFloat(g.longitude) });
        var nota = deCinco(p.fivestarratingpublished || p.starrating || p.rating), texto = llano(p.reviewtextpublished || p.reviewcomment || p.review);
        apuntar({ titulo: en.name || en.businessname || p.title || p.name, url: p.googlemapsurl || p.url, direccion: en.address || p.address, punto: punto, nota: nota, texto: texto,
          estuve: !!(nota || texto), dia: String(p.date || p.published || "").slice(0, 10) });
      });
    });
    return l.map(function (x) {
      var f = MR.fichaNueva("comer");
      f.inicio = f.fin = null;   /* el día de la reseña no es el de la visita */
      f.titulo = x.titulo; f.estado = x.estuve ? "terminado" : "pendiente"; f.nota = x.nota; f.opinion = x.texto; f.det = x.det;
      return { clave: "gm:" + MR.claveTitulo(x.titulo) + "|" + (x.det.ciudad || x.vez), tocada: x.tocada, sub: [x.det.ciudad || x.det.direccion, x.listas.join(", ")].filter(Boolean).join(" · "), aqui: "",
        deComer: DE_COMER.test(MR.normalizar(x.titulo + " " + x.listas.join(" "))), ficha: MR.prepararFicha(f) };
    });
  }

  /* Qué es nuevo, qué tenías pendiente y ya has terminado, y qué sigue igual. Dos películas con el mismo título y otro año son
     distintas; y vale el título en inglés o en castellano. De lo tuyo solo se pone lo que falta.
     Un sitio que ya tenías y al que le falta el punto, la dirección, la ciudad o el enlace sale en completan. */
  function comparar(cosas, fichas) {
    var por = {}, r = { nuevos: [], acaban: [], completan: [], iguales: 0 }, vistas = {}, usadas = {}, nombres = {};
    cosas.forEach(function (x) { var k = MR.claveTitulo(x.ficha.titulo); nombres[k] = (nombres[k] || 0) + 1; });
    fichas.forEach(function (f) { if (!f.ejemplo && MR.entendida(f)) { var k = f.categoria + "|" + MR.claveTitulo(f.titulo); (por[k] = por[k] || []).push(f); } });
    cosas.forEach(function (x) {
      var n = x.ficha, k = n.categoria + "|" + MR.claveTitulo(n.titulo), a = n.det.estreno;
      var f = (por[k] || []).concat((x.aqui && por[n.categoria + "|" + MR.claveTitulo(x.aqui)]) || []).find(function (g) { var b = g.det && g.det.estreno; return n.categoria === "comer" ? !usadas[g.id] && mismoSitio(n.det, g.det || {}) : !a || !b || Math.abs(a - b) <= 1; });
      if (n.categoria === "comer") {
        k += "|" + x.clave;
        if (f) {
          usadas[f.id] = true;
          var falta = DONDE.some(function (c) { return n.det[c] && !(f.det && f.det[c]); });
          if (falta && !(n.estado === "terminado" && f.estado === "pendiente")) {
            r.completan.push({ clave: x.clave, ficha: f, con: n, seguro: nombres[MR.claveTitulo(n.titulo)] === 1 });
            return;
          }
        }
      }
      if (f && n.estado === "terminado" && (f.estado === "pendiente" || f.estado === "en_curso") && !vistas[f.id]) { vistas[f.id] = true; r.acaban.push({ ficha: f, con: n }); }
      else if (f || vistas[k + (a || "")]) r.iguales++;
      else { vistas[k + (a || "")] = true; r.nuevos.push(x); }
    });
    return r;
  }
  var DONDE = ["punto", "direccion", "ciudad", "mapa"];
  function completada(x) {
    var f = MR.clonar(x.ficha);
    f.det = f.det || {};
    DONDE.forEach(function (c) { if (x.con.det[c] && !f.det[c]) f.det[c] = x.con.det[c]; });
    return MR.prepararFicha(f);
  }
  function acabada(x) {
    var f = x.con.categoria === "comer" ? completada(x) : MR.clonar(x.ficha), n = x.con;
    f.estado = "terminado"; f.fin = n.fin || f.fin || null;
    if (f.nota === null || f.nota === undefined) f.nota = n.nota;
    if (!f.opinion) f.opinion = n.opinion;
    if (n.veces && !MR.vecesDe(f).length) f.veces = MR.clonar(n.veces);
    return MR.prepararFicha(f);
  }

  /* ---------------- La hoja ---------------- */
  var WEBS = {
    goodreads: { leer: goodreads, cat: "libros", recuerdo: "goodreads-no", acepta: ".csv,text/csv", titulo: function () { return t("Mis libros de Goodreads"); },
      ir: "https://www.goodreads.com/review/import", irTexto: function () { return t("Ir a Goodreads"); },
      paso: function () { return t("En Goodreads, desde un ordenador, pulsa «Export Library» y descarga el archivo cuando esté listo."); } },
    googlemaps: { leer: googlemaps, recuerdo: "googlemaps-no", acepta: ".zip,.json,.csv,application/zip,application/json,text/csv", cat: "comer", titulo: function () { return t("Mis sitios de Google Maps"); },
      ir: "https://takeout.google.com/", irTexto: function () { return t("Ir a Google Takeout"); },
      paso: function () { return t("En Google Takeout, pulsa «Desmarcar todo» y marca solo «Guardado» y «Maps (tus sitios)». Google te manda un correo cuando el archivo está listo."); } },
    letterboxd: { leer: letterboxd, cat: "peliculas", recuerdo: "letterboxd-no", acepta: ".zip,.csv,application/zip,text/csv", titulo: function () { return t("Mis películas de Letterboxd"); },
      ir: "https://letterboxd.com/settings/data/", irTexto: function () { return t("Ir a Letterboxd"); },
      paso: function () { return t("En Letterboxd, abre los ajustes, apartado «Data», y pulsa «Export your data». Se descarga un .zip."); } }
  };
  /* p: de ("goodreads", "letterboxd" o "googlemaps"), alCerrar, verPortadas(ids), verMapa() */
  U.HojaArchivo = function (p) {
    var web = WEBS[p.de], cat = web.cat, deMapas = cat === "comer", ref = P.useRef(null);
    var e1 = useState(""), error = e1[0], setError = e1[1];
    var e2 = useState(false), ocupado = e2[0], setOcupado = e2[1];
    var e3 = useState(null), lista = e3[0], setLista = e3[1];
    var e4 = useState({}), fuera = e4[0], setFuera = e4[1];
    var e5 = useState(null), hecho = e5[0], setHecho = e5[1];   /* { texto, deshacer, sinFoto } */
    var e6 = useState(true), aqui = e6[0], setAqui = e6[1];   /* títulos en castellano, los que se conocen */
    var e7 = useState(false), estuve = e7[0], setEstuve = e7[1];   /* de Google Maps: los que no tienen nota ni reseña, ya visitados */
    function claves(l) { return l.nuevos.concat(l.completan).map(function (x) { return x.clave; }); }
    async function elegido(ev) {
      var a = Array.from(ev.target.files || []);
      ev.target.value = "";
      if (!a.length) return;
      setOcupado(true); setError("");
      try {
        var cosas = web.leer(await leerArchivos(a, deMapas ? /\.(csv|json)$/i : /\.csv$/i)).sort(function (x, y) { return y.tocada.localeCompare(x.tocada); });
        if (!cosas.length) throw { mensaje: t("Aquí no hay nada que traer. Comprueba que es el archivo que te ha dado la web, sin cambiarle el nombre.") };
        var c = comparar(cosas, MR.store.activas());
        var no = MR.traer.fuera(web.recuerdo, claves(c));
        if (deMapas) c.nuevos.forEach(function (x) { if (!x.deComer && !x.ficha.nota) no[x.clave] = true; });
        c.completan.forEach(function (x) { if (!x.seguro) no[x.clave] = true; });
        setFuera(no); setLista(c);
      } catch (e) { console.warn(e); setError((e && e.mensaje) || t("No se ha podido leer el archivo.")); }
      setOcupado(false);
    }
    var elegidas = lista ? lista.nuevos.filter(function (x) { return !fuera[x.clave]; }) : [], completar = lista ? lista.completan.filter(function (x) { return !fuera[x.clave]; }) : [];
    var cuantas = elegidas.length + completar.length + (lista ? lista.acaban.length : 0);
    async function guardar() {
      setOcupado(true);
      var nuevas = elegidas.map(function (x) { return estuve && deMapas ? Object.assign({}, x.ficha, { estado: "terminado" }) : aqui && x.aqui ? Object.assign({}, x.ficha, { titulo: x.aqui }) : x.ficha; });
      try {
        var deshacer = await MR.traer.guardar(nuevas, lista.acaban.map(acabada).concat(completar.map(completada)), lista.acaban.concat(completar).map(function (x) { return x.ficha; }));
        MR.traer.recordar(web.recuerdo, claves(lista), fuera);
        var texto = [nuevas.length ? MR.plural(nuevas.length, "ficha añadida", "fichas añadidas") : "", lista.acaban.length ? MR.plural(lista.acaban.length, "terminada", "terminadas") : "", completar.length ? MR.plural(completar.length, "completada", "completadas") : ""].filter(Boolean).join(" · ");
        var sinFoto = MR.store.estado.enLinea ? MR.portadas.faltan(nuevas).map(function (f) { return f.id; }) : [];
        if (deMapas) { setHecho({ texto: texto, deshacer: deshacer, sinPunto: nuevas.concat(completar.map(completada)).filter(function (f) { return !f.det.punto; }).length }); return; }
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
        ${deMapas ? html`<button type="button" class="boton" data-accion="archivo-mapa" onClick=${function () { p.alCerrar(); p.verMapa(); }}><${Icono} n="lugar" t=${17} />${t("Verlos en el mapa")}</button>`
          : html`<button type="button" class="boton" data-accion="archivo-portadas" onClick=${function () { p.alCerrar(); p.verPortadas(hecho.sinFoto); }}><${Icono} n="buscar" t=${17} />${t("Buscar portadas ({n})", { n: hecho.sinFoto.length })}</button>`}`}>
      <div class="traer-pasos" data-archivo="hecho"><h3 role="status">${hecho.texto}</h3>
        <p>${!deMapas ? t("Llegan sin portada: se pueden buscar todas de una vez.") : hecho.sinPunto ? t("Sin punto en el mapa: {n}. Allí se buscan todos de una vez.", { n: hecho.sinPunto }) : t("Todos tienen ya su punto en el mapa.")}</p>
        <div class="acciones"><button type="button" class="enlace" data-accion="archivo-deshacer" onClick=${function () { hecho.deshacer(); p.alCerrar(); }}>${t("Deshacer")}</button></div></div>
    </${U.Hoja}>`;

    var grupos = !lista ? [] : deMapas ? [
      { id: "completar", titulo: t("Ya los tenías: se completan"), ayuda: t("Solo se pone lo que falta. Comprueba que es el mismo sitio."), cosas: lista.completan.map(function (x) {
        return { clave: x.clave, titulo: x.ficha.titulo, sub: x.con.det.direccion || x.con.det.ciudad || "" }; }) },
      { id: "de-comer", titulo: t("Sitios de comer"), cosas: lista.nuevos.filter(function (x) { return x.deComer || x.ficha.nota; }).map(fila) },
      { id: "otros", titulo: t("Los demás"), ayuda: t("Google no dice qué es cada sitio. Marca los que sean de comer."), cosas: lista.nuevos.filter(function (x) { return !x.deComer && !x.ficha.nota; }).map(fila) }
    ] : MR.cat(cat).estados.slice().reverse().map(function (k) { return { id: k, titulo: MR.nombreEstado(cat, k), cosas: lista.nuevos.filter(function (x) { return x.ficha.estado === k; }).map(fila) }; });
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
        ${deMapas && lista.nuevos.some(function (x) { return x.ficha.estado === "pendiente"; }) && html`<p class="ayuda" data-estuve=${estuve ? "si" : "no"}>${estuve ? t("Se guardan todos como «Visitado».") : t("Los que no has puntuado se guardan como «Quiero ir».")}${" "}
          <button type="button" class="enlace" data-accion="ya-estuve" onClick=${function () { setEstuve(!estuve); }}>${estuve ? t("Dejarlos en «Quiero ir»") : t("Ya he estado en todos")}</button></p>`}
        <${U.ListaElegir} grupos=${grupos} fuera=${fuera} poner=${setFuera} />
        ${!cuantas && !lista.nuevos.length && !lista.completan.length && html`<div class="vacio"><h3>${t("Ya está todo al día")}</h3></div>`}
        ${lista.iguales > 0 && html`<p class="ayuda">${t("Ya apuntados y sin cambios: {n}.", { n: lista.iguales })}</p>`}
      </div>`}
    </${U.Hoja}>`;
  };
})();
