/* Utilidades puras: fechas flexibles, notas, texto. Sin DOM. (Los formatos de fecha están en idioma.js) */
(function () {
  var MR = window.MR = window.MR || {};
  function dos(n) { return (n < 10 ? "0" : "") + n; }

  /* Fechas: se guardan como "AAAA", "AAAA-MM" o "AAAA-MM-DD"; la precisión es la longitud. */
  MR.hoy = function (d) {
    d = d || new Date();
    return d.getFullYear() + "-" + dos(d.getMonth() + 1) + "-" + dos(d.getDate());
  };
  MR.precision = function (f) {
    if (!f) return null;
    return f.length >= 10 ? "dia" : f.length >= 7 ? "mes" : "anio";
  };
  MR.fechaValida = function (f) {
    if (typeof f !== "string") return false;
    var m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(f);
    if (!m) return false;
    var a = +m[1], mes = m[2] ? +m[2] : 1, dia = m[3] ? +m[3] : 1;
    if (a < 1900 || a > 2100 || mes < 1 || mes > 12) return false;
    var tope = new Date(a, mes, 0).getDate();
    return dia >= 1 && dia <= tope;
  };
  /* Clave para ordenar: las fechas imprecisas van al principio de su periodo. */
  MR.claveFecha = function (f) {
    if (!f) return "";
    return f.length >= 10 ? f : f.length >= 7 ? f + "-00" : f + "-00-00";
  };
  MR.anioDe = function (f) { return f ? f.slice(0, 4) : ""; };

  /* Fecha que representa a la ficha: cuándo la terminé o, si no, cuándo la empecé. */
  MR.fechaPrincipal = function (ficha) { return ficha.fin || ficha.inicio || ""; };
  MR.textoFechas = function (ficha) {
    if (ficha.inicio && ficha.fin && ficha.inicio !== ficha.fin) return MR.fmtFecha(ficha.inicio) + " – " + MR.fmtFecha(ficha.fin);
    return MR.fmtFecha(ficha.fin || ficha.inicio);
  };

  /* Notas */
  MR.fmtNota = function (n) {
    if (n === null || n === undefined || n === "") return "";
    return String(Math.round(n * 2) / 2).replace(".", ",");
  };
  MR.veredictoDeNota = function (n) {
    if (n === null || n === undefined) return null;
    return n >= 9 ? "encanto" : n >= 7 ? "gusto" : n >= 5 ? "regular" : "no";
  };
  MR.veredicto = function (id) {
    return MR.VEREDICTOS.find(function (v) { return v.id === id; }) || null;
  };
  MR.textoLeyenda = function (leyenda, nota) {
    if (nota === null || nota === undefined) return "";
    var base = leyenda[String(Math.floor(nota))] || "";
    return base;
  };

  /* Texto */
  MR.normalizar = function (s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  };
  MR.hash = function (s) {
    var h = 2166136261;
    s = String(s || "");
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };
  MR.nuevoId = function () {
    var r = "";
    var abc = "abcdefghijklmnopqrstuvwxyz0123456789";
    for (var i = 0; i < 6; i++) r += abc[Math.floor(Math.random() * abc.length)];
    return "f" + Date.now().toString(36) + r;
  };
  MR.clonar = function (o) { return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); };
  MR.plural = function (n, uno, muchos) { return n + " " + MR.t(n === 1 ? uno : muchos); };

  /* Texto que se busca de una ficha (título, opinión, etiquetas, personas y datos propios). */
  MR.textoBusqueda = function (f) {
    var partes = [f.titulo, f.opinion].concat(f.etiquetas || [], f.con || []);
    var det = f.det || {};
    for (var k in det) {
      MR.listaDe(det[k]).forEach(function (v) {
        if (typeof v !== "string" || /^https:\/\//.test(v)) return;
        partes.push(v);
        var tr = MR.tOp(v); if (tr !== v) partes.push(tr);
      });
    }
    return MR.normalizar(partes.join(" "));
  };

  /* Campos de elección: el valor puede ser un texto o una lista de textos. */
  MR.listaDe = function (v) {
    if (Array.isArray(v)) return v.filter(function (x) { return x !== null && x !== undefined && x !== ""; });
    if (v === null || v === undefined || v === "") return [];
    return [v];
  };
  MR.mismoTexto = function (a, b) { return MR.normalizar(a) === MR.normalizar(b); };
  /* Opciones que se ofrecen en un campo de elección: las incluidas, las añadidas por ti y las que ya tenga la ficha. */
  MR.opcionesDe = function (campo, elegidos) {
    var propias = MR.store ? MR.store.opcionesPropias(campo.lista) : [];
    var todas = (campo.antes || []).concat(MR.LISTAS[campo.lista] || [], propias, elegidos || []);
    var vistas = [], salida = [];
    todas.forEach(function (o) {
      if (typeof o !== "string" || !o.trim()) return;
      var k = MR.normalizar(o);
      if (vistas.indexOf(k) >= 0) return;
      vistas.push(k); salida.push(o);
    });
    return salida;
  };
  /* Texto para mostrar el valor de un campo de la ficha. */
  MR.textoCampo = function (c, v) {
    if (v === null || v === undefined || v === "") return null;
    if (c.tipo === "si_no") return MR.t(v ? "Sí" : "No");
    if (c.tipo === "opcion") { var o = c.opciones.find(function (x) { return x[0] === v; }); return o ? MR.t(o[1]) : String(v); }
    if (c.tipo === "numero") return String(v).replace(".", ",") + (c.sufijo ? " " + c.sufijo : "");
    if (c.tipo === "eleccion") { var l = MR.listaDe(v).map(MR.tOp); return l.length ? l.join(", ") : null; }
    if (typeof v === "object") return null;
    return String(v);
  };

  /* Por dónde va una lectura: { n, u } con el número y la unidad (capítulo, página, tomo). */
  MR.fmtNumero = function (n) { return String(n).replace(".", ","); };
  MR.progresoLimpio = function (campo, v) {
    if (!v || typeof v !== "object") return null;
    var n = typeof v.n === "string" ? (v.n.trim() === "" ? NaN : Number(v.n.trim().replace(",", "."))) : v.n;
    if (typeof n !== "number" || !isFinite(n) || n < 0 || n > 999999) return null;
    var us = campo.unidades || [];
    return { n: Math.round(n * 10) / 10, u: us.indexOf(v.u) >= 0 ? v.u : us[0] };
  };
  MR.campoProgreso = function (categoria) {
    return MR.cat(categoria).campos.find(function (c) { return c.tipo === "progreso"; }) || null;
  };
  /* La unidad con la que se empieza: la última que usaste en esa categoría en este dispositivo. */
  MR.unidadPorDefecto = function (categoria, campo) {
    var u = MR.local.leer("unidad-" + categoria, null);
    return campo.unidades.indexOf(u) >= 0 ? u : campo.unidades[0];
  };
  /* Lo que hace falta para enseñarlo: { campo, n (o null), u, total (o null), unidad }. null si la categoría no lleva la cuenta. */
  MR.progreso = function (f) {
    var campo = MR.campoProgreso(f.categoria);
    if (!campo) return null;
    var bruto = f.det ? f.det[campo.id] : null;
    var v = MR.progresoLimpio(campo, bruto);
    var u = v ? v.u : (bruto && campo.unidades.indexOf(bruto.u) >= 0 ? bruto.u : MR.unidadPorDefecto(f.categoria, campo));
    var total = null, deTotal = campo.totales ? campo.totales[u] : null;
    if (deTotal && f.det) {
      var x = f.det[deTotal];
      if (typeof x === "string" && /^\s*\d+(?:[.,]\d+)?(?:\s+\D.*)?$/.test(x)) x = Number(x.trim().split(/\s/)[0].replace(",", "."));
      if (typeof x === "number" && isFinite(x) && x > 0) total = x;
    }
    return { campo: campo, n: v ? v.n : null, u: u, total: total, unidad: MR.UNIDADES[u] };
  };
  /* «Capítulo 245 de 1200», «Capítulo 245» o, en corto, «Cap. 245». Vacío si todavía no hay número. */
  MR.textoProgreso = function (pr, corto) {
    if (!pr || pr.n === null) return "";
    var n = MR.fmtNumero(pr.n);
    if (corto) return MR.t(pr.unidad.corto, { n: n });
    return pr.total !== null && pr.n <= pr.total ? MR.t(pr.unidad.de, { n: n, total: MR.fmtNumero(pr.total) }) : MR.t(pr.unidad.en, { n: n });
  };
  /* Lo que dice la dirección de la página donde se lee. De momento, las de wtr-lab, que llevan la novela y el capítulo:
     https://wtr-lab.com/en/novel/8683/my-girlfriend-is-a-cello-player/chapter-12 (o, en las antiguas, …/serie-8683/…).
     Devuelve { titulo, capitulo } (capitulo puede ser null) o null. El título sale de la dirección: es aproximado. */
  MR.leerEnlaceLectura = function (texto) {
    if (typeof texto !== "string" || texto.length > 600) return null;
    var m = texto.trim().match(/^https:\/\/(?:www\.)?wtr-lab\.com\/(?:[a-z]{2}(?:-[a-z]{2,4})?\/)?(?:novel\/\d+|serie-\d+)\/([a-z0-9]+(?:-[a-z0-9]+)*)(?:\/(?:old\/)?chapter-(\d{1,6}))?\/?(?:[?#]\S*)?$/i);
    if (!m) return null;
    var palabras = m[1].toLowerCase().split("-").join(" ").slice(0, 200), n = m[2] ? Number(m[2]) : 0;
    return { titulo: palabras.charAt(0).toUpperCase() + palabras.slice(1), capitulo: n > 0 ? n : null };
  };
  /* El enlace de la página donde se lee, si la ficha lo tiene y es una dirección https. */
  MR.enlaceLectura = function (f) {
    var campo = MR.cat(f.categoria).campos.find(function (c) { return c.tipo === "enlace" && c.lectura; });
    var v = campo && f.det ? f.det[campo.id] : null;
    return typeof v === "string" && /^https:\/\/\S+$/.test(v.trim()) ? v.trim() : null;
  };

  /* Un punto del mapa: latitud y longitud dentro de sus límites. */
  MR.puntoValido = function (p) {
    return !!p && typeof p === "object" && typeof p.lat === "number" && typeof p.lng === "number"
      && isFinite(p.lat) && isFinite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;
  };
  /* Lo deja con seis decimales (unos diez centímetros): de sobra para un sitio y sin ruido al guardar. */
  MR.puntoLimpio = function (p) {
    if (!MR.puntoValido(p)) return null;
    return { lat: Math.round(p.lat * 1e6) / 1e6, lng: Math.round(p.lng * 1e6) / 1e6 };
  };

  /* Lee dónde está un sitio en lo que se pega: unas coordenadas ("41.40363, 2.17436") o un enlace de mapa que
     las lleve dentro. Devuelve { punto, vista } o null; vista quiere decir que el enlace solo dice qué zona
     se veía, no el sitio exacto. Los enlaces cortos (maps.app.goo.gl/…) no llevan nada dentro: dan null. */
  MR.leerPunto = function (texto) {
    if (typeof texto !== "string") return null;
    var s = texto.trim();
    if (!s || s.length > 3000) return null;
    var D = "(-?\\d{1,3}\\.\\d+)", COMA = "\\s*,[\\s+]*";
    function par(m, vista, alReves) {
      if (!m) return null;
      var p = MR.puntoLimpio(alReves ? { lat: Number(m[2]), lng: Number(m[1]) } : { lat: Number(m[1]), lng: Number(m[2]) });
      return p ? { punto: p, vista: !!vista } : null;
    }
    function busca(patron) { return s.match(new RegExp(patron, "i")); }
    /* Coordenadas sueltas: las dos con decimales, para no confundirlas con otra cosa. */
    var m = s.match(/^\(?\s*(-?\d{1,2}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)\s*\)?$/);
    if (m) return par(m);
    if (/^geo:/i.test(s)) return par(busca("^geo:" + D + "," + D));
    if (!/^https?:\/\/\S+$/i.test(s)) return null;
    try { s = decodeURIComponent(s); } catch (e) { /* se lee tal como viene */ }
    return par(busca("!3d(-?\\d{1,3}(?:\\.\\d+)?)!4d(-?\\d{1,3}(?:\\.\\d+)?)"))                       /* Google Maps: el sitio */
      || par(busca("[?&](?:q|query|destination|daddr|coordinate)=(?:loc:)?\\s*" + D + COMA + D))      /* una búsqueda por coordenadas */
      || par(busca("[?&]mlat=" + D + "&mlon=" + D))                                                   /* OpenStreetMap: el marcador */
      || par(busca("/(?:search|place|dir)/+\\s*" + D + COMA + D + "(?:[/?#]|$)"))
      || par(busca("[?&](?:ll|center)=" + D + COMA + D), true)                                        /* desde aquí, solo la zona que se veía */
      || par(busca("/@" + D + "," + D), true)
      || par(busca("!2d" + D + "!3d" + D), true, true)
      || par(busca("#map=\\d+(?:\\.\\d+)?/" + D + "/" + D), true);
  };

  /* El «código plus» que Google Maps enseña en la ficha de cada sitio (Open Location Code): entero («8FH4C5M2+2G»)
     o corto con la población detrás («C5M2+2G Barcelona»). Dice dónde está sin consultar nada.
     Devuelve { codigo, corto, lugar } o null. */
  var ALFA_PLUS = "23456789CFGHJMPQRVWX";
  MR.leerCodigoPlus = function (texto) {
    if (typeof texto !== "string" || texto.length > 200) return null;
    var m = texto.trim().match(/^([23456789CFGHJMPQRVWX]{2,8})\+([23456789CFGHJMPQRVWX]{2,5})(?:[\s,]+(\S.*))?$/i);
    if (!m || m[1].length % 2) return null;
    /* el código, en mayúsculas; la población, tal como se escribió */
    return { codigo: (m[1] + "+" + m[2]).toUpperCase(), corto: m[1].length < 8, lugar: (m[3] || "").trim().slice(0, 120) };
  };
  /* La casilla de un código entero: su esquina de abajo a la izquierda y lo que mide. */
  function casillaPlus(codigo) {
    var c = codigo.replace("+", ""), lat = -90, lng = -180, res = 400, i;
    for (i = 0; i < 10 && i < c.length; i += 2) {
      res /= 20;
      lat += ALFA_PLUS.indexOf(c.charAt(i)) * res; lng += ALFA_PLUS.indexOf(c.charAt(i + 1)) * res;
    }
    var alto = res, ancho = res;
    for (i = 10; i < c.length; i++) {
      var d = ALFA_PLUS.indexOf(c.charAt(i));
      alto /= 5; ancho /= 4;
      lat += Math.floor(d / 4) * alto; lng += (d % 4) * ancho;
    }
    return { lat: lat, lng: lng, alto: alto, ancho: ancho };
  }
  /* El punto de un código plus. A uno corto le falta el principio: se completa con el de un punto cercano
     (la población que lo acompaña) y se toma la casilla que queda más cerca de él. */
  MR.puntoDeCodigoPlus = function (codigo, cerca) {
    var leido = MR.leerCodigoPlus(codigo);
    if (!leido) return null;
    var c = leido.codigo, faltan = 8 - c.indexOf("+");
    if (!faltan) { var e = casillaPlus(c); return MR.puntoLimpio({ lat: e.lat + e.alto / 2, lng: e.lng + e.ancho / 2 }); }
    if (!MR.puntoValido(cerca)) return null;
    var la = Math.min(cerca.lat + 90, 180 - 1e-9), lo = ((cerca.lng + 180) % 360 + 360) % 360, paso = 400, antes = "", i;
    for (i = 0; i < faltan; i += 2) {
      paso /= 20;
      antes += ALFA_PLUS.charAt(Math.floor(la / paso) % 20) + ALFA_PLUS.charAt(Math.floor(lo / paso) % 20);
    }
    var k = casillaPlus(antes + c), lat = k.lat + k.alto / 2, lng = k.lng + k.ancho / 2;
    if (cerca.lat + paso / 2 < lat && lat - paso >= -90) lat -= paso;
    else if (cerca.lat - paso / 2 > lat && lat + paso <= 90) lat += paso;
    if (cerca.lng + paso / 2 < lng) lng -= paso; else if (cerca.lng - paso / 2 > lng) lng += paso;
    if (lng < -180) lng += 360; else if (lng > 180) lng -= 360;
    return MR.puntoLimpio({ lat: lat, lng: lng });
  };

  /* Dónde abrir un sitio o un viaje en el mapa: el enlace pegado si lo hay; si no, el punto marcado; si no, una búsqueda. */
  MR.enlaceMapa = function (f) {
    var d = f.det || {};
    function esEnlace(x) { return typeof x === "string" && /^https:\/\/\S+$/.test(x.trim()); }
    var punto = MR.puntoLimpio(d.punto);
    if (esEnlace(d.mapa)) return { url: d.mapa.trim(), exacto: true, enlace: true, punto: punto };
    if (esEnlace(d.direccion)) return { url: d.direccion.trim(), exacto: true, enlace: true, punto: punto };
    if (punto) return { url: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(punto.lat + "," + punto.lng), exacto: true, punto: punto };
    var partes = [];
    if (f.categoria === "comer") { if (!d.ciudad && !d.direccion) return null; partes = [f.titulo, d.direccion, d.ciudad]; }
    else if (f.categoria === "viajes") { partes = [d.destino, d.pais]; }
    partes = partes.filter(function (x) { return typeof x === "string" && x.trim(); });
    if (!partes.length) return null;
    return { url: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(partes.join(", ")), exacto: false };
  };

  /* Ficha vacía con valores por defecto para una categoría. */
  MR.fichaNueva = function (categoria) {
    var c = MR.cat(categoria);
    return {
      id: MR.nuevoId(), titulo: "", categoria: c.id, estado: "terminado",
      inicio: null, fin: MR.hoy(), nota: null, veredicto: null, veredictoManual: false,
      subnotas: {}, opinion: "", etiquetas: [], con: [], favorito: false, det: {},
      prioridad: null, recomendado: "", motivo: "", portada: null
    };
  };

  /* Estado equivalente cuando la categoría no tiene el que traía la ficha. */
  MR.estadoCompatible = function (c, estado) {
    if (c.estados.indexOf(estado) >= 0) return estado;
    if (estado === "al_dia" && c.estados.indexOf("en_curso") >= 0) return "en_curso";
    return "terminado";
  };

  /* Deja la ficha lista para guardar: quita lo que no aplica a su estado y categoría. */
  MR.prepararFicha = function (f) {
    var c = MR.cat(f.categoria);
    var x = MR.clonar(f);
    x.titulo = String(x.titulo || "").trim();
    if (c.estados.indexOf(x.estado) < 0) x.estado = MR.estadoCompatible(c, x.estado);
    if (x.estado === "pendiente") { x.inicio = null; x.fin = null; x.nota = null; x.veredicto = null; x.veredictoManual = false; x.subnotas = {}; }
    if (x.estado === "en_curso" || x.estado === "al_dia") { x.fin = null; }
    if (c.fechaUnica) x.inicio = null;
    if (x.estado !== "pendiente") { x.prioridad = null; }
    if (x.estado !== "abandonado") x.motivo = "";
    if (x.nota === null || x.nota === undefined) { if (!x.veredictoManual) x.veredicto = null; }
    else if (!x.veredictoManual) x.veredicto = MR.veredictoDeNota(x.nota);
    var det = {};
    c.campos.forEach(function (campo) {
      var v = x.det ? x.det[campo.id] : undefined;
      if (v === undefined || v === null || v === "") return;
      if (campo.tipo === "numero") { v = Number(v); if (!isFinite(v)) return; }
      if (campo.tipo === "punto") { v = MR.puntoLimpio(v); if (!v) return; }
      if (campo.tipo === "progreso") { v = MR.progresoLimpio(campo, v); if (!v) return; }
      if (campo.tipo === "eleccion") {
        var lista = MR.listaDe(v).map(function (t) { return String(t).trim(); }).filter(Boolean);
        if (!lista.length) return;
        v = campo.varias ? lista : lista[0];
      }
      if (typeof v === "string") { v = v.trim(); if (!v) return; }
      det[campo.id] = v;
    });
    x.det = det;
    var sub = {};
    (c.subnotas || []).forEach(function (k) {
      var v = x.subnotas ? x.subnotas[k] : null;
      if (v !== null && v !== undefined && v !== "") sub[k] = Number(v);
    });
    x.subnotas = sub;
    x.etiquetas = (x.etiquetas || []).map(function (t) { return String(t).trim(); }).filter(Boolean);
    x.con = (x.con || []).map(function (t) { return String(t).trim(); }).filter(Boolean);
    /* Portada: identificador de una imagen subida o dirección https de una imagen. */
    if (typeof x.portada !== "string" || !(/^[A-Za-z0-9_-]{6,80}$/.test(x.portada) || /^https:\/\/\S+$/.test(x.portada))) x.portada = null;
    /* Lo que puso la última sugerencia elegida: se guarda solo lo que sigue tal cual en la ficha (lo que hayas
       cambiado a mano ya es tuyo), para poder quitarlo si un día eliges otra obra. */
    var s = x.sug, sug = null;
    if (s && typeof s === "object" && !Array.isArray(s) && typeof s.clave === "string" && s.clave) {
      sug = { clave: s.clave.slice(0, 120), fuente: typeof s.fuente === "string" ? s.fuente.slice(0, 60) : "", portada: null, det: {} };
      if (typeof s.portada === "string" && s.portada === x.portada) sug.portada = s.portada;
      var sd = s.det && typeof s.det === "object" && !Array.isArray(s.det) ? s.det : {};
      /* (al preparar la ficha un «496» pasa a ser 496 y una opción suelta, una lista de una: eso no es haberlo cambiado) */
      var llano = function (v) { return JSON.stringify(MR.listaDe(v).map(function (y) { return String(y).trim(); })); };
      Object.keys(det).forEach(function (k) {
        if (sd[k] !== undefined && sd[k] !== null && llano(sd[k]) === llano(det[k])) sug.det[k] = MR.clonar(det[k]);
      });
    }
    if (sug) x.sug = sug; else delete x.sug;
    return x;
  };

  /* Revisa una ficha que viene de fuera (una copia importada) y la deja con la forma que espera la web.
     Devuelve null si no se puede aprovechar. */
  MR.sanearFicha = function (b) {
    if (!b || typeof b !== "object" || Array.isArray(b)) return null;
    var titulo = typeof b.titulo === "string" ? b.titulo.trim().slice(0, 300) : "";
    if (!titulo || !MR.CATEGORIAS.some(function (c) { return c.id === b.categoria; })) return null;
    function texto(v) { return typeof v === "string" ? v : ""; }
    function lista(v) { return Array.isArray(v) ? v.filter(function (x) { return typeof x === "string"; }) : []; }
    function objeto(v) { return v && typeof v === "object" && !Array.isArray(v) ? MR.clonar(v) : {}; }
    function num(v) { return typeof v === "number" && isFinite(v) && v > 0 ? v : 0; }
    function nota(v) { return typeof v === "number" && v >= 0 && v <= 10 ? Math.round(v * 2) / 2 : null; }
    var x = MR.fichaNueva(b.categoria);
    if (typeof b.id === "string" && /^[A-Za-z0-9_-]{4,64}$/.test(b.id)) x.id = b.id;
    x.titulo = titulo;
    x.estado = MR.ESTADOS[b.estado] ? b.estado : "terminado";
    x.inicio = MR.fechaValida(b.inicio) ? b.inicio : null;
    x.fin = MR.fechaValida(b.fin) ? b.fin : null;
    x.nota = nota(b.nota);
    x.veredicto = MR.veredicto(b.veredicto) ? b.veredicto : null;
    x.veredictoManual = b.veredictoManual === true;
    var sub = objeto(b.subnotas);
    Object.keys(sub).forEach(function (k) { sub[k] = nota(sub[k]); if (sub[k] === null) delete sub[k]; });
    x.subnotas = sub;
    x.opinion = texto(b.opinion);
    x.etiquetas = lista(b.etiquetas);
    x.con = lista(b.con);
    x.favorito = b.favorito === true;
    x.det = objeto(b.det);
    x.prioridad = MR.PRIORIDADES.some(function (p) { return p.id === b.prioridad; }) ? b.prioridad : null;
    x.recomendado = texto(b.recomendado);
    x.motivo = texto(b.motivo);
    x.portada = typeof b.portada === "string" ? b.portada : null;
    if (b.sug && typeof b.sug === "object" && !Array.isArray(b.sug)) x.sug = MR.clonar(b.sug);
    x = MR.prepararFicha(x);
    x.creado = num(b.creado) || Date.now();
    x.modificado = num(b.modificado) || x.creado;
    if (num(b.borrado)) x.borrado = b.borrado;
    if (b.ejemplo === true) x.ejemplo = true;
    x.v = MR.VERSION_ESQUEMA;
    return x;
  };

  /* Fechas que tocan al cambiar de estado: rellena solo lo que esté vacío. */
  MR.alCambiarEstado = function (f, estado) {
    var x = Object.assign({}, f, { estado: estado });
    var hoy = MR.hoy();
    var c = MR.cat(f.categoria);
    if ((estado === "en_curso" || estado === "al_dia") && !x.inicio && !c.fechaUnica) x.inicio = hoy;
    if ((estado === "terminado" || estado === "abandonado") && !x.fin) x.fin = hoy;
    return x;
  };

  MR.diasDesde = function (ms) { return Math.floor((Date.now() - ms) / 86400000); };
})();
