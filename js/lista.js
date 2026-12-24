/* Una lista que ya tienes escrita (la nota del móvil, un mensaje, unas filas de una hoja de cálculo): una cosa por línea.
   De cada una se entiende lo que se pueda —la nota, la fecha, por dónde vas, el autor o la ciudad— y se enseña antes de
   guardar nada. Lo que no se entiende se queda en el título. No se envía a ningún sitio. */
(function () {
  "use strict";
  var P = window.htmPreact, html = P.html, useState = P.useState, useMemo = P.useMemo, useEffect = P.useEffect, useRef = P.useRef, t = MR.t, U = MR.ui, Icono = U.Icono;

  /* ---------------- Entender lo escrito ---------------- */
  var TOPE = 2000;   /* líneas que se leen */
  /* Lo que va delante y no es del título: quién y cuándo lo escribió (un chat copiado de WhatsApp), viñetas y números de lista */
  var CHAT = /^(?:\[[\d\s\/.,:apm\u202f-]{8,30}\]|\d{1,2}\/\d{1,2}\/\d{2,4},?\s+\d{1,2}:\d{2}[^-]{0,8}-)\s*[^:]{1,40}:\s+/i;
  var VINETA = /^(?:[-–—*+]\s+|[•▪▸►➤‣◦·]\s*|\d{1,3}[.)]\s+|\d{1,4}\t(?=.*\p{L}))/u;   /* (y la primera columna de una hoja, si es un número) */
  var HECHA = /^\[[xX✓✔]\]|[✅✔☑✓]\uFE0F?/, POR_HACER = /^(?:\[\s?\]|[☐⬜◻▢]\uFE0F?)\s*/;
  var MARCADA = new RegExp(HECHA.source + "|(?:^|[\\s*-])\\[\\s?\\]|[☐⬜◻▢]");
  var ENLACE = /https?:\/\/[^\s<>"]+/i, EMOJI = /[\p{Extended_Pictographic}\p{RI}\u200D\uFE0F]+/gu;
  var NO_SE_LEE = /\/\/[^\/]*(?:goodreads|amazon|amzn|wikipedia|anilist|myanimelist|mangaupdates|casadellibro|fnac)/i;   /* páginas que hablan de la obra: no son donde se lee */
  var CALLE = /^(?:c\/|calle|carrer|av\.|avda|avenida|avinguda|pla[zçc]a|pl\.|paseo|passeig|pg\.|rambla|ronda|travess)/i;
  /* Detrás de qué separador acaba el título: un paréntesis al final o, si no, el último guion, barra, punto y coma, dos puntos o coma */
  var ACOMPANA = /^(.*\S)\s*[(\[]([^()\[\]]+)[)\]]$|^(.*\S)(?:\s+(?:[-–—|·=→]{1,2}|->)\s+|\s*;\s*|:\s+|(,)\s+)(.+?)$/;
  var SUELTO = /^(.*[\p{L}!?)])\s+(\d{1,4}(?:[.,]\d)?)$/u;   /* «One Piece 1100» */
  /* una línea que es solo una nota o un enlace, o la dirección de un sitio, es de lo que va justo encima */
  var SOLO_NOTA = /^(?:\d{1,2}(?:[.,]\d{1,2})?\s*\/\s*(?:10|5)|[★⭐☆½\uFE0F\s]+)$/;
  var COLUMNAS = /^(?:t[ií]tulo|t[ií]tol|title|nombre|nom|name)\s*(?:\t|;)/i;   /* la primera fila de una hoja de cálculo */
  var D = "(?:^|[\\s(\\[,·|-])", NO_SIGUE = "(?![\\d\\p{L}\\/])";
  var NOTAS = [
    [new RegExp(D + "(\\d{1,2}(?:[.,]\\d{1,2})?)\\s*\\/\\s*(10|5)" + NO_SIGUE, "u"), function (m) { return numero(m[1]) * 10 / m[2]; }],
    [/((?:[★⭐]\uFE0F?\s*){2,5}|[★⭐](?=☆))(½)?[\s☆]*/, function (m) { return m[1].match(/[★⭐]/g).length * 2 + (m[2] ? 1 : 0); }],
    [/[★⭐]\uFE0F?\s*(\d{1,2}(?:[.,]\d{1,2})?)(?!\d)/, function (m) { return numero(m[1]); }],                                    /* como la escribe esta web */
    [/(\d{1,2}(?:[.,]\d{1,2})?)\s*[★⭐]\uFE0F?/, function (m) { return numero(m[1]) * (numero(m[1]) <= 5 ? 2 : 1); }],           /* «4★» es sobre cinco */
    [new RegExp(D + "(?:nota|puntuaci[oó]n?)\\s*:?\\s*(\\d{1,2}(?:[.,]\\d{1,2})?)" + NO_SIGUE, "iu"), function (m) { return numero(m[1]); }]
  ];
  var FECHA = new RegExp(D + "(\\d{1,2}[\\/.-]\\d{1,2}[\\/.-](?:\\d{4}|\\d{2})|\\d{4}-\\d{2}-\\d{2})" + NO_SIGUE, "u");
  function tras(palabras) { return new RegExp(D + "(?:" + palabras + ")\\.?\\s*#?(\\d{1,5}(?:[.,]\\d)?)(?:\\s*(?:\\/|de)\\s*(\\d{1,5}))?" + NO_SIGUE, "iu"); }
  var AVANCE = {
    capitulo: tras("cap[ií]tulos?|cap[ií]tols?|caps?|chapter|ch|episodios?|episodis?|ep|[ce](?=\\.?\\d)"),
    tomo: tras("tomos?|toms?|volumen|volums?|vol"),
    pagina: tras("p[áa]ginas?|p[àa]gin(?:a|es)|p[áàa]gs?|p(?=\\.?\\s?\\d)"),
    porcentaje: new RegExp(D + "(\\d{1,3})\\s?%", "u"),
    hora: new RegExp(D + "(\\d{1,5}(?:[.,]\\d)?)\\s?(?:h|hs|hrs?|horas?|hores?)\\.?" + NO_SIGUE, "iu")
  };
  var TEMPORADA = new RegExp(D + "(?:(?:t|s|temp|temporada)\\.?\\s*(\\d{1,2})(?:\\s*[,·x-]?\\s*(?:e|ep|cap|cap[ií]tulo|cap[ií]tol|episodio|episodi)\\.?\\s*(\\d{1,4}))?|(\\d{1,2})x(\\d{1,3}))" + NO_SIGUE, "iu");
  var RECOMIENDA = /(?:^|\s)(?:[Rr]ecomenda\p{L}*|[Rr]ecomend[oó]|[Rr]ecomana\p{L}*)\s*(?:por|per|de|:)?\s*(?:el |la |en |l'|na )?(\p{Lu}[^,;:]{1,40})$/u;
  /* un nombre de persona: palabras con mayúscula (y sus «de», «van»…), sin empezar por un artículo */
  var PERSONA = /^(?!(?:El|La|Los|Las|Els|Les|Un|Una|The)\s)\p{Lu}[\p{L}'’.-]*(?:\s+(?:\p{Lu}[\p{L}'’.-]*|de|del|la|van|von|der|di|da|i|y|e)){0,5}$/u;
  var DE_UNA_SAGA = /saga|trilog|serie|edici|libro|llibre|parte\b|part\b/i;

  /* Las palabras que encabezan una lista: de qué es («Pelis:») y en qué estado está («Por leer»). Una línea hecha solo de ellas no es un título. */
  var PALABRAS = {};
  [["categoria", "videojuegos", "juegos videojuegos jocs videojocs games"], ["categoria", "peliculas", "pelis peliculas pel licules films movies cine cinema"],
    ["categoria", "series", "series"], ["categoria", "libros", "libros llibres books lecturas lectures"], ["categoria", "manga", "manga mangas mangues"],
    ["categoria", "manhwa", "manhwa manhwas webtoon webtoons"], ["categoria", "comer", "restaurantes restaurants bares bars menjar comer"], ["categoria", "viajes", "viajes viatges"],
    ["estado", "pendiente", "pendiente pendientes pendent pendents ver veure leer llegir jugar ir anar visitar quiero vull queremos volem wishlist watchlist"],
    ["estado", "en_curso", "viendo mirando veient mirant leyendo llegint jugando jugant curso curs medias mitges"], ["estado", "al_dia", "dia"],
    ["estado", "terminado", "visto vista vistos vistas vist vistes leido leidos leidas llegit llegits llegides jugado jugados jugadas jugat jugats jugades terminado terminados terminadas acabado acabados acabadas acabat acabats acabades hecho hechos fet fets fetes completado completados completat completats visitado visitados visitadas visitat visitats visitades"],
    ["estado", "abandonado", "abandonado abandonados abandonadas abandonat abandonats abandonades dejado dejados dejadas deixat deixats deixades"],
    ["", "", "lista llista de del mis meus meves el els la les los las lo que ya ja he hemos hem para per por a al en i y tengo tinc"]
  ].forEach(function (x) { x[2].split(" ").forEach(function (w) { PALABRAS[w] = x; }); });
  /* «Pelis por ver», «Leídos 2024:» → { categoria, estado, fecha, recomendado }; {} si es otra cabecera (acaba en dos puntos); null si no lo es */
  function cabecera(l) {
    var dos = /:$/.test(l), limpia = l.replace(EMOJI, "").replace(/^[#\s]+|[:\s]+$/g, ""), k = MR.claveTitulo(limpia), dia = k.match(/(?:^| )((?:19|20)\d\d)(?: |$)/), r = {};
    var palabras = k.replace(/(?:^| )(?:19|20)\d\d(?= |$)/, " ").split(" ").filter(Boolean);
    var suyas = palabras.map(function (w) { return PALABRAS[w]; });
    if (palabras.length && suyas.every(Boolean) && suyas.some(function (x) { return x[0]; })) suyas.forEach(function (x) { if (x[0]) r[x[0]] = x[1]; });
    else if (!dos) return null;
    if (dia && (dos || r.estado)) r.fecha = dia[1];
    if (dos && RECOMIENDA.test(limpia)) r.recomendado = RECOMIENDA.exec(limpia)[1].trim();
    return r;
  }

  function numero(x) { return Number(String(x).replace(",", ".")); }
  /* «12/05/2024», «2024-05-12», «mayo de 2024», «5/2024» → como se guarda la fecha. "" si no es una fecha o no ha llegado. */
  function fecha(x) {
    var m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4}|\d{2})$/.exec(x), r = null, mes = 0, w;
    if (m) r = [m[3].length === 2 ? "20" + m[3] : m[3], m[2], m[1]];
    else if ((m = /^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/.exec(x))) r = [m[1], m[2], m[3]];
    else if ((m = /^(\d{1,2})\/(\d{4})$/.exec(x))) r = [m[2], m[1]];
    else if ((m = /^(?:(\d{1,2}) (?:de |d'))?(\p{L}{3,})\.?(?: de| del)? (\d{4})$/iu.exec(x))) {
      w = MR.normalizar(m[2]);
      while (mes < 12 && !MR.nombresMes(mes + 1).some(function (n) { return MR.normalizar(n).indexOf(w) === 0; })) mes++;
      r = mes < 12 ? [m[3], mes + 1, m[1]] : null;
    }
    r = r ? r.filter(Boolean).map(function (n) { return String(n).padStart(2, "0"); }).join("-") : "";
    return MR.fechaValida(r) && r <= MR.hoy() ? r : "";
  }
  /* Lo que sobra al quitar trozos: paréntesis vacíos, separadores al principio o al final y espacios de más */
  function limpiar(x) {
    return x.replace(/[(\[]\s*[)\]]/g, " ").replace(/\s+/g, " ").replace(/(?:\s*\|)+\s*/g, " | ").replace(/^[\s,;:|·=→–—-]+(?=\S)|[\s,;:|·=→–—-]+$/g, "").trim();
  }

  /* El nombre que se lee en una dirección («…/film/perfect-days/», «…/maps/place/Can+Paixano/»); si no lo lleva, la propia dirección */
  function nombreEn(url) {
    var m = /\/maps\/place\/([^\/@?]+)/.exec(url), partes = url.replace(/^https?:\/\/[^\/?#]*|[?#].*$/g, "").split("/").filter(Boolean), x = "";
    try { x = decodeURIComponent(m ? m[1] : partes.length > 1 ? partes[partes.length - 1] : ""); } catch (e) { /* se queda la dirección */ }
    x = x.replace(/\.html?$/, "").replace(/^\d+[.-]/, "").replace(/[-_+\s]+/g, " ").replace(/\s*\([^)]*\)$/, "").trim();   /* (y sin el «(película)» de Wikipedia) */
    return (m && x) || /\p{L}{3}.*\s|\s.*\p{L}{3}|^\p{L}\p{Ll}{2,}$/u.test(x) ? x : url.replace(/^https?:\/\/(?:www\.)?|\/$/g, "");
  }

  /* Una línea → su ficha, o null si no dice nada. dice: { categoria, estado, fecha, recomendado } (lo elegido y lo de su cabecera);
     suelto: qué es el número con el que acaban casi todas ("nota", "capitulo" o "anio"), si es que acaban así. */
  function deLinea(l, dice, suelto) {
    var url = MR.primerEnlace(l, ENLACE), hecho = false, porHacer = false, m, i;
    l = l.replace(new RegExp(ENLACE.source, "gi"), " ").trim().replace(CHAT, "").replace(VINETA, "").replace(/\t/g, " | ");
    if (POR_HACER.test(l)) { porHacer = true; l = l.replace(POR_HACER, ""); }
    if (HECHA.test(l) || /^~{1,2}[^~]+~/.test(l)) { hecho = true; l = l.replace(new RegExp(HECHA.source, "g"), " ").trim(); }   /* (también lo tachado) */
    l = limpiar(l.replace(VINETA, "").replace(/(^|\s)[*_~]{1,3}(?=\S)/g, "$1").replace(/([^\s*_~])[*_~]{1,3}(?=[\s.,:;)]|$)/g, "$1"));
    var f = (url && MR.fichaCompartida({ titulo: l, enlace: url }, dice.categoria)) || MR.fichaNueva(dice.categoria);
    l = l || f.titulo || nombreEn(url);
    var cat = MR.cat(f.categoria), entera = l, avanza = f.estado === "en_curso", temporadas = 0, dichas = "";
    var lleva = cat.campos.find(function (c) { return c.tipo === "progreso" || c.progreso; }), unidades = lleva ? lleva.unidades || [lleva.progreso] : [];
    var lectura = cat.campos.find(function (c) { return c.lectura; });
    f.inicio = null; f.fin = null; f.recomendado = dice.recomendado || "";
    if (url && lectura && f.opinion === url && !NO_SE_LEE.test(url)) { f.det[lectura.id] = url; f.opinion = ""; }

    function campo(id) { return cat.campos.some(function (c) { return c.id === id; }); }
    function sacar(re, hacer) {   /* quita de la línea lo que casa con «re», si «hacer» lo da por bueno */
      var x = re.exec(l);
      if (!x || hacer(x) === false) return;
      l = limpiar(l.slice(0, x.index) + " " + l.slice(x.index + x[0].length));
    }
    function conocido(x) { return (MR.FAMOSAS[cat.id] || []).some(function (n) { return MR.claveTitulo(n) === MR.claveTitulo(x); }); }   /* «Mob Psycho 100» se llama así */
    function ponerNota(n) { if (f.nota !== null || !(n >= 0 && n <= 10)) return false; f.nota = Math.round(n * 2) / 2; return true; }
    function ponerFecha(d) { if (!d || f.fin) return false; f.fin = d; return true; }
    /* un año suelto: el de estreno, el del viaje o la visita, o (en lo que no lleva ninguno) solo sirve para distinguir la obra */
    function ponerAnio(a) {
      if (+a > new Date().getFullYear() + 5) return false;
      if (campo("estreno")) f.det.estreno = +a; else if (cat.id === "comer" || cat.id === "viajes") return ponerFecha(fecha("1/" + a) && a);
      return true;
    }
    function ponerAvance(u, n, total, temporada) {
      if (!lleva || f.det[lleva.id]) return false;
      f.det[lleva.id] = lleva.progreso ? n : Object.assign({ n: n, u: u }, temporada ? { t: temporada } : {});
      var suTotal = cat.campos.find(function (c) { return c.id === ((lleva.totales && lleva.totales[u]) || "total"); });
      if (total && suTotal) f.det[suTotal.id] = suTotal.tipo === "texto" ? String(total) : total;
      avanza = true;
      return true;
    }
    /* «(PS5)», «Netflix», «Terror, Drama»: las opciones de algún campo de la categoría */
    function opciones(x) {
      return cat.campos.some(function (c) {
        var l2 = c.tipo === "eleccion" ? MR.opcionesDe(c, []).map(function (o) { return [o, o, MR.tOp(o)]; }) : c.tipo === "opcion" ? c.opciones.map(function (o) { return [o[0], o[1], t(o[1])]; }) : null;
        if (!l2) return false;
        var suyas = (c.varias ? x.split(/\s*[,\/]\s*/) : [x]).map(function (y) { return l2.find(function (o) { return MR.mismoTexto(o[1], y) || MR.mismoTexto(o[2], y); }); });
        if (!suyas.every(Boolean)) return false;
        suyas = suyas.map(function (o) { return o[0]; });
        f.det[c.id] = c.varias ? suyas.concat(f.det[c.id] || []) : suyas[0];
        return true;
      });
    }
    /* ¿Se entiende lo que acompaña al título? por: "(" (iba entre paréntesis), "," o "-" (cualquier otro separador) */
    function entender(x, por) {
      var n;
      if ((por !== "," || cat.id !== "comer") && /^\d{1,2}(?:[.,]\d{1,2})?$/.test(x) && suelto !== "capitulo" && ponerNota(numero(x))) return true;
      if (/^(?:19|20)\d\d$/.test(x) && suelto !== "capitulo") return ponerAnio(x);
      if (/^\d{1,5}$/.test(x) && unidades.indexOf("capitulo") >= 0) return ponerAvance("capitulo", +x);
      if (ponerFecha(fecha(x)) || opciones(x)) return true;
      if ((n = RECOMIENDA.exec(x))) { f.recomendado = n[1].trim(); return true; }
      var varias = x.split(/\s+/).length;
      if (campo("autor") || (campo("director") && por === "(")) {
        if (!PERSONA.test(x) || DE_UNA_SAGA.test(x) || varias < (cat.id === "libros" && por !== "," ? 1 : 2)) return false;
        f.det[campo("autor") ? "autor" : "director"] = x; return true;
      }
      if (cat.id === "comer") {
        n = x.replace(/^\d{5}\s+/, "");
        if (CALLE.test(x)) f.det.direccion = x; else if (!f.det.ciudad && varias <= 5 && /^\p{Lu}[^\d]+$/u.test(n)) f.det.ciudad = n; else return false;
        return true;
      }
      if (cat.id === "viajes" && (n = MR.nombrePais(x))) { f.det.pais = n; return true; }
      return false;
    }

    /* 1. lo que se reconoce en cualquier sitio de la línea */
    sacar(FECHA, function (x) { return ponerFecha(fecha(x[1])); });
    for (i = 0; i < NOTAS.length && f.nota === null; i++) sacar(NOTAS[i][0], function (x) { return ponerNota(NOTAS[i][1](x)); });
    if (/[❤♥⭐★]/.test(l)) { f.favorito = true; l = l.replace(/[★☆]/g, " "); }
    l = limpiar(l.replace(EMOJI, " "));
    if (lleva && lleva.temporada) sacar(TEMPORADA, function (x) {   /* «T3» en una serie acabada: las temporadas que se han visto */
      if (!x[2] && !x[4] && (hecho || (!porHacer && (dice.estado === "terminado" || f.nota !== null || f.fin)))) { temporadas = +x[1]; return true; }
      return ponerAvance("capitulo", +(x[2] || x[4] || 1), 0, +(x[1] || x[3]));
    });
    if (cat.id === "videojuegos") sacar(/(?:^|[\s(,-])1\d\d\s?%/, function () { f.det.completo = true; hecho = !porHacer; });
    if (campo("temporadas")) sacar(/(?:^|[\s(,-])(\d{1,2})\s+temporad(?:as?|es)(?!\p{L})/iu, function (x) { temporadas = +x[1]; dichas = x[0].replace(/^[\s(,-]+/, ""); });
    if (campo("precio")) sacar(/(?:^|[\s(,-])(€{1,4})(?!\S)/, function (x) { return opciones(x[1]); });
    unidades.forEach(function (u) { sacar(AVANCE[u], function (x) { return ponerAvance(u, numero(x[1]), x[2] && +x[2]); }); });
    if (unidades.length > 1 || (lleva && lleva.totales)) sacar(new RegExp(D + "(\\d{1,5})\\s*\\/\\s*(\\d{1,5})" + NO_SIGUE, "u"), function (x) { return +x[1] <= +x[2] && ponerAvance(cat.id === "libros" ? "pagina" : "capitulo", +x[1], +x[2]); });
    /* 2. lo que acompaña al título, de atrás hacia delante, mientras se entienda */
    if (suelto && cat.id !== "viajes" && !conocido(l) && (m = SUELTO.exec(l)) && entender(m[2], "-")) l = m[1];
    while ((m = ACOMPANA.exec(l)) && entender((m[2] || m[5]).trim(), m[2] ? "(" : m[4] || "-")) l = limpiar(m[1] || m[3]);
    /* (un viaje se suele llamar así, «Roma 2019»: el año se entiende y también se queda en el título) */
    if (cat.id === "viajes" && (m = /\s((?:19|20)\d\d)$/.exec(l))) ponerAnio(m[1]);
    /* 3. el título: sin comillas ni punto final, y con mayúscula */
    if (!/[\p{L}\p{N}]/u.test(l)) l = limpiar(entera);
    l = l.replace(/^["“«‘'](.+)["”»’']$/, "$1").replace(/([^.\s]{3})\.$/, "$1");
    if (/^\p{Ll}[\p{Ll}\d'’-]*(?:[\s:,!?]|$)/u.test(l)) l = l.charAt(0).toUpperCase() + l.slice(1);
    if (!/[\p{L}\p{N}]/u.test(l) || /^etc(?:[èé]tera)?[.…]*$/i.test(l)) return null;
    f.titulo = l.slice(0, 200);
    if (cat.id === "viajes" && !f.det.pais) f.det.pais = MR.nombrePais(l.replace(/\s(?:19|20)\d\d$/, ""));   /* «Japón», sin más */
    /* 4. el estado: el de la lista, salvo que la línea diga otra cosa */
    var e = hecho ? "terminado" : porHacer ? "pendiente" : dice.estado;
    if (e === "pendiente" && !porHacer) e = f.nota !== null || f.fin ? "terminado" : avanza ? "en_curso" : e;
    f.estado = MR.estadoCompatible(cat, e);
    if (dice.fecha && !f.fin && f.estado === "terminado") f.fin = dice.fecha;
    if (temporadas && f.estado === "terminado") f.det.temporadas = temporadas; else if (dichas) f.opinion = dichas;
    /* lo que ese estado no guarda no se pierde: una fecha en lo que está en curso es la de inicio; en lo pendiente, va escrito */
    if (f.estado === "en_curso" || f.estado === "al_dia") { f.inicio = f.fin; f.fin = null; }
    if (f.estado === "pendiente") f.opinion = [f.nota === null ? "" : "★ " + MR.fmtNota(f.nota), f.fin ? MR.fmtFecha(f.fin) : "", f.opinion].filter(Boolean).join(" · ");
    return MR.prepararFicha(f);
  }

  /* El texto, en trozos: cada cosa con lo que dice de ella su cabecera. Una sola línea con varias cosas («Dune, Alien, Matrix y Origen») se parte. */
  function trocear(texto, categoria, estado) {
    var lineas = String(texto || "").split(/[\r\n]+/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, TOPE);
    var r = [], dice = { categoria: categoria, estado: estado };
    function apuntar(c) {   /* una categoría nueva empieza de cero; un estado sigue en la que estaba */
      if (c.categoria || c.estado || c.fecha) dice = { categoria: c.categoria || dice.categoria, suya: !!c.categoria || dice.suya,
        estado: c.estado || (c.categoria ? estado : dice.estado), suyo: !!c.estado || (!c.categoria && dice.suyo) };
      else dice = Object.assign({}, dice);
      dice.fecha = c.fecha || ""; dice.recomendado = c.recomendado || "";
    }
    lineas.forEach(function (l) {
      var limpia = l.replace(CHAT, ""), c = cabecera(limpia.replace(VINETA, "")), delante = /^([^:]{2,40}):\s+(\S.*)$/.exec(limpia), partes = null;
      if (c || COLUMNAS.test(l)) { if (c) apuntar(c); return; }
      c = delante && cabecera(delante[1]);
      if (c) { apuntar(c); l = delante[2]; }
      var antes = r[r.length - 1], sola = limpia.replace(ENLACE, "").trim() === "";
      if (antes && !c && (sola ? !ENLACE.test(antes.l) : SOLO_NOTA.test(limpia) || (dice.categoria === "comer" && CALLE.test(limpia) && !ENLACE.test(antes.l)))) { antes.l += (sola ? " " : " | ") + limpia; return; }
      if (c || lineas.length === 1) {
        var seguida = l.replace(/[,;\s]+etc[.…]*$|\s*(?:\.{3}|…)$/i, ""), acaba = seguida !== l;   /* (si acaba en «etc.», es una lista aunque sea corta) */
        partes = [[/\s*[•▪►➤]\s*/, 2], [/\s*;\s*/, 2], [/\s*,\s*/, /libros|comer|viajes/.test(dice.categoria) ? 4 : c || acaba ? 2 : 3]].map(function (x) {
          var y = seguida.split(x[0]).filter(Boolean);
          return y.length < x[1] || (y.length < 3 && !y.every(function (z) { return /\p{L}/u.test(z); })) ? null : y.length < 3 && !c && !acaba ? y : y.concat(y.pop().split(/\s+(?:y|i|e)\s+(.+)/).filter(Boolean));
        }).find(Boolean);
      }
      (partes || [l]).forEach(function (x) { r.push({ l: x, dice: dice }); });
    });
    return r;
  }
  function conNumero(trozos) { return trozos.map(function (x) { return SUELTO.exec(limpiar(x.l.replace(EMOJI, " "))); }).filter(Boolean); }
  /* Si casi todas acaban en un número y son cosas distintas (no «Rocky 2», «Rocky 3»), qué es ese número */
  function numeroSuelto(trozos, categoria) {
    var con = conNumero(trozos), nombres = {};
    con.forEach(function (m) { nombres[MR.claveTitulo(m[1])] = true; });
    if (con.length < 3 || con.length < trozos.length * 0.6 || Object.keys(nombres).length < con.length) return "";
    var suma = con.reduce(function (n, m) { return n + numero(m[2]); }, 0);
    if (con.every(function (m) { return numero(m[2]) <= 10; })) return suma >= con.length * 5 ? "nota" : "";   /* (con números bajos son segundas partes: «Dune 2», «Joker 2») */
    if (con.every(function (m) { return /^(?:19|20)\d\d$/.test(m[2]); })) return "anio";
    return categoria === "manga" || categoria === "manhwa" ? "capitulo" : "";
  }
  /* Lo mismo, por categorías. Donde hay pocas para saberlo vale lo de las demás: quien puntúa así sus series, puntúa así sus
     mangas (un 2 no: será «Dune 2»). Y un manga que acaba en 1100 va por ese capítulo, aunque esté solo. */
  function numerosSueltos(trozos) {
    var por = {}, r = {}, notas = numeroSuelto(trozos, "") === "nota", capitulos = false;
    trozos.forEach(function (x) { var c = x.dice.categoria; (por[c] = por[c] || []).push(x); });
    Object.keys(por).forEach(function (c) { r[c] = numeroSuelto(por[c], c); notas = notas || r[c] === "nota"; capitulos = capitulos || r[c] === "capitulo"; });
    Object.keys(por).forEach(function (c) {
      var ns = conNumero(por[c]).map(function (m) { return numero(m[2]); });
      if (r[c] || !ns.length) return;
      if (notas && ns.every(function (n) { return n >= 5 && n <= 10; })) r[c] = "nota";
      else if (/^man/.test(c) && ns.every(function (n) { return n > (capitulos ? 10 : 99) && !(n >= 1900 && n < 2100); })) r[c] = "capitulo";
    });
    return r;
  }
  /* Lo que se ha entendido de cada una, para enseñarlo debajo del título (la fecha y la nota las pone la lista para elegir) */
  function entendido(f) {
    var d = f.det, pr = MR.progreso(f);
    return [d.autor || d.director || [d.direccion, d.ciudad].filter(Boolean).join(", ") || d.pais, d.estreno]
      .concat(MR.cat(f.categoria).campos.filter(function (c) { return c.tipo === "eleccion" || c.tipo === "opcion"; }).map(function (c) { return d[c.id] === undefined ? "" : MR.textoCampo(c, d[c.id]); }))
      .concat(f.inicio ? t("Desde {fecha}", { fecha: MR.fmtFecha(f.inicio) }) : "", pr && pr.n !== null ? MR.textoProgreso(pr) : "", d.temporadas ? MR.plural(d.temporadas, "temporada", "temporadas") : "", d.completo ? t("Completado al 100 %") : "", f.favorito ? t("Favorito") : "", f.recomendado ? t("Recomendado por {quien}", { quien: f.recomendado }) : "",
        d.mapa || d.enlace || /^https?:/.test(f.opinion) ? t("con enlace") : f.opinion).filter(Boolean).join(" · ");
  }
  /* → [{ clave, ficha, sub, suya, suyo }], en el orden de la lista. suya, suyo: la categoría y el estado los dice la propia lista, no lo que se ha elegido */
  MR.leerLista = function (texto, categoria, estado) {
    var trozos = trocear(texto, categoria, estado), suelto = numerosSueltos(trozos);
    return trozos.map(function (x) {
      var f = deLinea(x.l, x.dice, suelto[x.dice.categoria]);
      return f && { suya: !!x.dice.suya || f.categoria !== x.dice.categoria, suyo: !!x.dice.suyo || MARCADA.test(x.l), clave: [f.categoria, MR.claveTitulo(f.titulo), f.det.estreno || f.det.ciudad || (f.categoria === "viajes" && MR.anioDe(f.fin)) || ""].join("|"), ficha: f, sub: entendido(f) };
    }).filter(Boolean);
  };
  /* Lo que otra app comparte, si es una lista y no una página o un sitio: dos líneas o más y ningún enlace (o varios) */
  MR.listaCompartida = function (o) {
    var texto = typeof o.texto === "string" ? o.texto.trim() : "", titulo = typeof o.titulo === "string" ? o.titulo.trim() : "";
    var lineas = texto.split(/[\r\n]+/).filter(function (l) { return l.replace(ENLACE, "").trim(); }), enlaces = [texto, titulo, o.enlace || ""].join(" ").match(/https?:\/\//gi) || [];
    return lineas.length < 2 || enlaces.length === 1 ? "" : (titulo && texto.indexOf(titulo) !== 0 ? titulo + ":\n" : "") + texto;
  };

  /* ---------------- La hoja ---------------- */
  var CLAVE = "lista-escrita";   /* lo que se dejó a medias en este dispositivo */
  /* un ejemplo de cada categoría: enseña qué se puede poner al lado del título */
  var EJEMPLOS = {
    videojuegos: "Elden Ring 9,5/10\nHollow Knight (Switch)\nStardew Valley 120 h", peliculas: "Dune (2021) 9/10\nParásitos\nInterstellar 12/05/2024",
    series: "The Bear T2 E5\nDark 9/10\nSeverance", libros: "1984 - George Orwell\nEl hobbit 8/10\nDune cap. 12", manga: "One Piece cap. 1100\nMonster 10/10\nVagabond",
    manhwa: "Solo Leveling cap. 179\nTower of God 9/10\nLookism", comer: "Can Paixano, Barcelona\nCasa Montaña, Valencia 8/10", viajes: "Roma, Italia\nLisboa 2019\nJapón"
  };
  /* p: categoria, estado, texto (lo que ya viene escrito), alCerrar, verPortadas(ids), verMapa() */
  U.HojaLista = function (p) {
    var inicial = useRef(null);
    if (!inicial.current) {
      var x = !p.texto && MR.local.leer(CLAVE, null), previa = x && typeof x.texto === "string" && x.texto.trim() ? x : null, id = (previa || p).categoria || MR.local.leer("ultima-categoria", "");
      var laCat = MR.CATEGORIAS.some(function (c) { return c.id === id; }) ? MR.cat(id) : MR.CATEGORIAS[0];
      inicial.current = { texto: previa ? previa.texto : p.texto || "", categoria: laCat.id, estado: MR.estadoCompatible(laCat, (previa || p).estado || "pendiente"), sabida: !!(previa || p.categoria) };
    }
    var e1 = useState(inicial.current.texto), texto = e1[0], setTexto = e1[1];
    var e2 = useState(inicial.current.categoria), cat = e2[0], setCat = e2[1];
    var e3 = useState(inicial.current.estado), estado = e3[0], setEstado = e3[1];
    var e4 = useState({}), fuera = e4[0], setFuera = e4[1];
    var e5 = useState(false), ocupado = e5[0], setOcupado = e5[1];
    var e6 = useState(null), hecho = e6[0], setHecho = e6[1];
    var area = useRef(null), listo = useRef(false);
    useEffect(function () { if (area.current && !texto) area.current.focus(); }, []);
    P.useLayoutEffect(function () {   /* (antes de pintar: si se cierra enseguida, lo último escrito también queda) */
      if (listo.current) return;
      if (texto.trim()) MR.local.guardar(CLAVE, { texto: texto, categoria: cat, estado: estado }); else MR.local.quitar(CLAVE);
    }, [texto, cat, estado]);
    var cosas = useMemo(function () { return MR.leerLista(texto, cat, estado); }, [texto, cat, estado]);
    var lista = useMemo(function () { return MR.traer.comparar(cosas, MR.store.activas()); }, [cosas, MR.store.estado.version]);
    var nuevas = lista.nuevos.filter(function (x) { return !fuera[x.clave]; }), completar = lista.completan.filter(function (x) { return !fuera[x.clave]; });
    var cuantas = nuevas.length + completar.length + lista.acaban.length, hay = lista.nuevos.length + lista.completan.length + lista.acaban.length + lista.iguales.length;
    var cats = MR.CATEGORIAS.map(function (c) { return c.id; }).filter(function (id) { return cosas.some(function (x) { return x.ficha.categoria === id; }); });
    /* lo que ya dice la propia lista («Pelis por ver:») no se pregunta */
    var suya = cosas.length > 0 && cosas.every(function (x) { return x.suya; }), suyo = cosas.length > 0 && cosas.every(function (x) { return x.suyo; }), deEstado = suya && cats.length === 1 ? cats[0] : cat;
    function cerrar() {
      if (ocupado) return;
      if (!hecho && texto.trim()) MR.avisar(t("Lo que has escrito se queda aquí: al volver a abrir la lista, sigue ahí."));
      p.alCerrar();
    }
    function pegar() {
      /* (con lo pegado se quita el teclado del móvil, para que se vea lo que se ha entendido) */
      navigator.clipboard.readText().then(function (x) { if (x.trim()) { setTexto(x.trim()); area.current.blur(); } }, function () { if (area.current) area.current.focus(); });
    }
    async function guardar() {
      setOcupado(true);
      try {
        var r = await MR.traer.guardarComparada(nuevas.map(function (x) { return x.ficha; }), lista.acaban, completar);
        listo.current = true; MR.local.quitar(CLAVE); MR.local.guardar("ultima-categoria", cat);
        if (r.sigue) { setHecho(r); setOcupado(false); return; }
        p.alCerrar();
        MR.avisar(r.texto, { accion: { texto: t("Deshacer"), hacer: r.deshacer } });
      } catch (e) { console.warn(e); setOcupado(false); MR.avisarFallo(e); }
    }
    if (hecho) return html`<${U.Traido} titulo=${t("Una lista escrita")} hecho=${hecho} alCerrar=${p.alCerrar} verPortadas=${p.verPortadas} verMapa=${p.verMapa} />`;
    var puedePegar = !!(navigator.clipboard && navigator.clipboard.readText);
    return html`<${U.Hoja} titulo=${t("Una lista escrita")} alCerrar=${cerrar} id="lista-cuerpo" pie=${hay > 0 && html`
      <button type="button" class="boton" data-accion="lista-guardar" disabled=${ocupado || !cuantas} onClick=${guardar}>${ocupado ? t("Guardando…") : t("Guardar {n}", { n: cuantas })}</button>`}>
      <div class="traer-pasos" data-lista-escrita="1">
        <div class="campo">
          <div class="campo-cab"><label for="l-texto">${t("Una cosa por línea")}</label>
            ${texto ? html`<button type="button" class="enlace" key="borrar" data-accion="lista-borrar" onClick=${function () { setTexto(""); area.current.focus(); }}>${t("Borrar")}</button>`
              : puedePegar && html`<button type="button" class="enlace" key="pegar" data-accion="lista-pegar" onClick=${pegar}>${t("Pegar lo copiado")}</button>`}</div>
          <textarea id="l-texto" class="lista-texto" ref=${area} value=${texto} placeholder=${EJEMPLOS[cat]} spellcheck="false" onInput=${function (e) { setTexto(e.target.value); }}></textarea>
          <span class="ayuda">${t("Al lado del título se entiende la nota, la fecha, por dónde vas, el autor o la ciudad.")}</span>
        </div>
        ${!suya && html`<${U.ElegirCategoria} valor=${cat} plegada=${inicial.current.sabida} plegar=${true} elegir=${function (id) { setCat(id); setEstado(MR.estadoCompatible(MR.cat(id), estado)); }} />`}
        ${!suyo && html`<${U.ElegirEstado} categoria=${deEstado} valor=${MR.estadoCompatible(MR.cat(deEstado), estado)} elegir=${setEstado} />`}
        ${hay > 0 && html`<${U.Comparada} lista=${lista} cats=${cats} conCategoria=${suya} fuera=${fuera} poner=${setFuera} />`}
      </div>
    </${U.Hoja}>`;
  };
})();
