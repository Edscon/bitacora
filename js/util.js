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

  /* Lo que hace falta para buscar una ficha se calcula una vez, y no a cada letra que se escribe: una ficha guardada
     no cambia, se pone otra en su lugar. Al cambiar de idioma se vuelve a calcular. */
  function unaVez(calcular) {
    var hechas = new WeakMap(), idioma = null;
    return function (f, x) {
      if (idioma !== MR.idioma) { idioma = MR.idioma; hechas = new WeakMap(); }
      var suyas = hechas.get(f), k = x ? "si" : "no";
      if (!suyas) hechas.set(f, suyas = {});
      return k in suyas ? suyas[k] : (suyas[k] = calcular(f, x));
    };
  }
  /* Texto que se busca de una ficha (título, categoría, años, opinión, etiquetas, personas y datos propios). */
  MR.textoBusqueda = unaVez(function (f) {
    var c = MR.cat(f.categoria);
    var partes = [f.titulo, f.opinion, c.nombre, c.singular, MR.t(c.nombre), MR.t(c.singular), MR.anioDe(f.inicio)].concat(MR.fechasDe(f).map(MR.anioDe), f.etiquetas || [], f.con || [], MR.vecesDe(f).map(function (v) { return v.comentario; }), MR.otrosNombres(f));
    var det = f.det || {};
    for (var k in det) {
      MR.listaDe(det[k]).forEach(function (v) {
        if (typeof v !== "string" || /^https:\/\//.test(v)) return;
        partes.push(v);
        var tr = MR.tOp(v); if (tr !== v) partes.push(tr);
      });
    }
    return MR.normalizar(partes.join(" "));
  });
  /* Lo que se dice de una ficha sin que esté escrito en ella: cómo se llama también su categoría, su estado, si es favorita,
     quién la recomendó y en qué mes fue. Solo cuentan si se escriben enteras: así no salen mientras se teclea otra cosa. */
  var TAMBIEN = {
    videojuegos: "juego joc", peliculas: "peli film cine cinema", series: "", libros: "novela novel·la", manga: "comic", manhwa: "comic webtoon",
    comer: "restaurante restaurant bar", viajes: "vacaciones vacances escapada"
  };
  var PEQUENAS = " & a al als amb and aquel aquell aquella con d de del dels den des e el els en es i l la las les lo los me mi per por que un una uno unos unas y ".split(" ");
  function palabrasDe(s) { return MR.normalizar(s).split(/[^\p{L}\p{N}·]+/u).filter(Boolean); }
  /* sin el plural ni el género: «favoritos» y «favorita» son lo mismo */
  function raiz(w) { return w.length < 4 ? w : w.replace(/e?s$/, "").replace(/[aeo]$/, ""); }
  /* y en catalán «preferit» es «preferides» */
  function clave(w) { return raiz(w).replace(/t$/, "d"); }
  MR.sinPequenas = function (palabras) {
    var l = palabras.filter(function (w) { return PEQUENAS.indexOf(w) < 0; });
    return l.length ? l : palabras;
  };
  MR.loQueEs = unaVez(function (f, apodos) {
    var c = MR.cat(f.categoria), estados = [(MR.ESTADOS[f.estado] || {}).nombre, (c.nombresEstado || {})[f.estado]].filter(Boolean), partes = [c.nombre, c.singular].concat(apodos ? TAMBIEN[c.id] : [], estados);
    partes = partes.concat(partes.map(function (x) { return MR.CA[x]; }));
    if (f.favorito) partes.push("favorito preferit");
    if (f.recomendado) partes.push("recomendado recomanat recomendo recomano " + f.recomendado);
    MR.fechasDe(f).concat(f.inicio || []).forEach(function (x) { var m = +String(x).slice(5, 7); if (m) partes = partes.concat(MR.nombresMes(m)); });
    return new Set(MR.sinPequenas(palabrasDe(partes.filter(Boolean).join(" "))).map(clave));
  });
  /* Un título escrito de otra manera. Vale igual para buscarlo entre las fichas que para proponerlo al apuntarlo (fuentes.js).
     · El número, en cifras o en romanos: «final fantasy 7» es «Final Fantasy VII». La primera palabra no cuenta: «X-Men» no es «10-Men».
     · O con letras, en los tres idiomas: «8 apellidos vascos» es «Ocho apellidos vascos», e «it takes 2», «It Takes Two». En un título
       de una sola palabra no: «Seven» y «Once» se llaman así, y quien escribe «11» no busca «Once».
       (escrito: lo que se está escribiendo. Su última palabra puede estar a medias, y con letras no cuenta: «the set» puede ser
       «The Settlers», y no «The Seven…».) */
  var ROMANOS = { ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10, xi: 11, xii: 12, xiii: 13, xiv: 14, xv: 15, xvi: 16, xvii: 17, xviii: 18, xix: 19, xx: 20 };
  var CON_LETRAS = {};
  ["uno one", "dos dues two", "tres three", "cuatro quatre four", "cinco cinc five", "seis sis six", "siete set seven", "ocho vuit eight", "nueve nou nine", "diez deu ten", "once onze eleven",
    "doce dotze twelve", "trece tretze thirteen", "catorce catorze fourteen", "quince quinze fifteen", "dieciseis setze sixteen", "diecisiete disset seventeen", "dieciocho divuit eighteen",
    "diecinueve dinou nineteen", "veinte vint twenty"].forEach(function (l, i) { l.split(" ").forEach(function (w) { CON_LETRAS[w] = i + 1; }); });
  [[30, "treinta trenta thirty"], [40, "cuarenta quaranta forty"], [50, "cincuenta cinquanta fifty"], [100, "cien cent hundred"], [1000, "mil thousand"]].forEach(function (x) { x[1].split(" ").forEach(function (w) { CON_LETRAS[w] = x[0]; }); });
  MR.conCifras = function (ps, escrito) {
    var fin = ps.length < 2 ? 0 : escrito ? ps.length - 1 : ps.length;
    return ps.map(function (w, i) { return i && ROMANOS[w] ? String(ROMANOS[w]) : i < fin && CON_LETRAS[w] ? String(CON_LETRAS[w]) : w; });
  };
  /* · Todo junto: «spiderman» es «Spider-Man», «onepiece», «One Piece», y «starwars», «Star Wars». A medio escribir vale si llega justo
     al final de una palabra del título («xmen») o si ya son seis letras («dragonb»): con menos, «theo» sería «The Office».
     → 0 es igual, 1 empieza así, 3 nada de eso. (ps: las palabras del título) */
  MR.todoJunto = function (a, ps) { return junto(a, pegadas(ps), 0); };
  /* · La «y» entre dos palabras: unos títulos la llevan con letras, en su idioma, y otros con «&» (que claveTitulo ya quita), así que
     no cuenta: «law and order» es «Law & Order», y «rick y morty», «Rick and Morty». Y «versus» o «v» es «vs» («Ford v Ferrari»).
     (escrito: la última palabra se queda como está, que puede estar a medias.) */
  var Y = { and: 1, y: 1, i: 1, e: 1, et: 1, und: 1, n: 1 }, CONTRA = { v: 1, versus: 1 };
  MR.sinY = function (ps, escrito) {
    var fin = escrito ? ps.length - 1 : ps.length;
    return ps.filter(function (w, i) { return !i || i >= fin || !Y[w]; }).map(function (w, i) { return i && CONTRA[w] ? "vs" : w; });
  };
  /* · El número de una segunda parte, a secas o con «parte», «volumen» o «capítulo»: «El padrino 2» es «El padrino. Parte II», y «Kill Bill 2»,
     «Kill Bill: Volumen 2». (ps: las palabras, con el número ya en cifras) */
  var ES_PARTE = /^(?:part|parte|vol|volum|volume|volumen|capitol|capitulo|chapter)$/;
  MR.sinParte = function (ps) { return ps.filter(function (w, i) { return !i || !ES_PARTE.test(w) || !/^\d+$/.test(ps[i + 1] || ""); }); };
  /* Con todo eso, la clave de una obra o de un sitio: dos títulos con la misma son lo mismo escrito de otra manera («Hades 2» y
     «Hades II», «Spiderman» y «Spider-Man», «Pau i Treva» y «Pau & Treva»). Sirve para encontrar lo que ya tienes, escrito o traído de
     fuera, y las fichas repetidas. Alguna vez junta dos que no lo son («Mega Man X» y «Mega Man 10»): la que se llama justo así va delante. */
  MR.claveObra = function (titulo) {
    var ps = MR.claveTitulo(titulo).split(" ");
    return MR.sinParte(MR.conCifras(ps.filter(function (w, i) { return !i || i === ps.length - 1 || !Y[w]; }))).join("");
  };
  /* (las palabras de un título, todas juntas, y dónde empieza cada una; y lo escrito, a, desde la palabra i) */
  function pegadas(ps) { var n = 0; return { ps: ps, todo: ps.join(""), cortes: ps.map(function (w) { var o = n; n += w.length; return o; }) }; }
  function junto(a, t, i) {
    var o = t.cortes[i], fin = o + a.length;
    if (i > t.ps.length - 2 || a.length < 3 || !t.todo.startsWith(a, o)) return 3;
    if (fin === t.todo.length) return 0;
    return a.length >= 6 || t.cortes.indexOf(fin, i + 2) >= 0 ? 1 : 3;
  }
  /* (desde el principio de cualquiera de sus palabras: «noway») */
  function juntas(a, t) { for (var i = 0; i < t.ps.length - 1; i++) if (junto(a, t, i) < 3) return true; return false; }
  /* ¿Lleva el título de la ficha esa palabra, escrita de una de esas maneras? (Se pregunta por cada ficha a cada letra que se teclea:
     lo del título se calcula una vez, y lo de la palabra también.) Un número con letras solo cuenta entre más palabras («hades dos»):
     quien busca «dos» a secas no quiere todas las segundas partes. */
  var suTitulo = unaVez(function (f) { var t = pegadas(MR.claveTitulo(f.titulo).split(" ").filter(Boolean)); t.cifras = MR.conCifras(t.ps); return t; });
  var limpias = new Map();
  function limpia(w) {
    var x = limpias.get(w);
    if (x) return x;
    if (limpias.size > 200) limpias.clear();
    var a = MR.claveTitulo(w).replace(/ /g, "");
    limpias.set(w, x = { a: a, n: /^\d+$/.test(a) ? a : String(ROMANOS[a] || ""), letras: String(CON_LETRAS[a] || "") });
    return x;
  }
  function deOtraManera(f, w, varias) {
    var x = limpia(w), t = suTitulo(f), n = x.n || (varias ? x.letras : "");
    return n ? t.cifras.indexOf(n) >= 0 : juntas(x.a, t);
  }
  /* (lo que solo encaja por lo que la ficha es: ni es su título ni está escrito en ella) */
  MR.encajaSinTexto = function (f, palabras) { var texto = MR.textoBusqueda(f), varias = palabras.length > 1; return palabras.some(function (w) { return texto.indexOf(w) < 0 && !deOtraManera(f, w, varias); }); };
  /* ¿Sale todo lo buscado, contando también lo que la ficha es? «justo»: tal como se ha escrito; si no, vale otro plural o género, y «bar», «peli»… */
  MR.encaja = function (f, palabras, justo) {
    var texto = " " + MR.textoBusqueda(f), es = null, varias = palabras.length > 1;
    return palabras.every(function (w) {
      if (texto.indexOf(w) >= 0 || deOtraManera(f, w, varias)) return true;
      es = es || MR.loQueEs(f, !justo);
      var r = raiz(w);
      return es.has(clave(w)) || (!justo && r.length >= 4 && texto.indexOf(" " + r) >= 0);
    });
  };
  /* Las épocas, como se dicen: «verano 2025», «hace dos años», «el mes pasado», «agosto del año pasado», «ayer», «el sábado», «12 de marzo»,
     «del 3 al 7 de marzo». Devuelve { tramos: [[desde, hasta]…], resto: las demás palabras }; null si no se habla de ninguna.
     «suelta»: una estación sin decir de qué año; vale la de cualquiera. */
  var NUMEROS = "un una uno|dos dues|tres|cuatro quatre|cinco cinc|seis sis|siete set|ocho vuit|nueve nou|diez deu".split("|").map(function (x) { return x.split(" "); });
  var TEMPORADAS = [["primavera", "03-01", "06-30"], ["verano estiu", "06-01", "09-30"], ["otono tardor", "09-01", "12-20"], ["invierno hivern", "12-01", "03-31"],
    ["navidad navidades nadal", "12-20", "01-07"]];
  var DIAS = "domingo diumenge|lunes dilluns|martes dimarts|miercoles dimecres|jueves dijous|viernes divendres|sabado dissabte".split("|").map(function (x) { return x.split(" "); });
  var PARTE = "(?: (?:por|a) la (?:manana|tarde|noche|tarda|nit)| al mati)?";
  MR.epocaDe = function (busqueda, hoy) {
    hoy = hoy || MR.hoy();
    var s = " " + palabrasDe(busqueda).join(" ") + " ", anio = +hoy.slice(0, 4);
    function saca(re) { var m = re.exec(s); if (m) s = s.replace(m[0], "  "); return m; }
    function dia(y, m, d) { return new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10); }
    /* hace n días, semanas, meses o años */
    function atras(n, unidad) {
      var y = anio, m = +hoy.slice(5, 7) - 1, d = +hoy.slice(8, 10);
      if (unidad[0] === "a") return [(y - n) + "-01-01", (y - n) + "-12-31"];
      if (unidad[0] === "m") return [dia(y, m - n, 1), dia(y, m - n + 1, 0)];
      if (unidad[0] === "d") return [dia(y, m, d - n), dia(y, m, d - n)];
      var lunes = d - (new Date(Date.UTC(y, m, d)).getUTCDay() + 6) % 7 - 7 * n;
      return [dia(y, m, lunes), dia(y, m, lunes + 6)];
    }
    var MESES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (i) { return MR.nombresMes(i).map(MR.normalizar); }), MES = "(" + MESES.join("|").replace(/,/g, "|") + ")";
    function mesDe(w) { return MESES.findIndex(function (x) { return x.indexOf(w) >= 0; }) + 1; }
    /* los días que hace del último sábado, contando desde ayer (o desde hoy) */
    function haceDe(cual, desdeHoy) { var n = (new Date(hoy + "T00:00:00Z").getUTCDay() - cual + 7) % 7; return n || (desdeHoy ? 0 : 7); }
    var UNIDAD = "(anos?|anys?|mes(?:es|os)?|semanas?|setman(?:a|es)|dia|dias|dies)", tramo = null, deAnio = null, m;
    if ((m = saca(new RegExp(" (?:del? |des del |el )?(?:(\\d{1,2})(?: (?:de |d )?" + MES + ")? (?:a|al|hasta el|fins al) )?(\\d{1,2}) (?:de |d )?" + MES + "(?: (?:de |del )?(\\d{4}))? ")))) {
      var mes2 = mesDe(m[4]), mes1 = m[2] ? mesDe(m[2]) : mes2, a = m[5] ? +m[5] : anio;
      if (!m[5] && dia(a, mes2 - 1, +m[3]) > hoy) a--;
      tramo = [dia(a - (mes1 > mes2 ? 1 : 0), mes1 - 1, +(m[1] || m[3])), dia(a, mes2 - 1, +m[3])];
    }
    else if ((m = saca(/ (?:(?:el|este|aquest) )?(?:finde|fin de semana|cap de setmana)( pasado| passat)? /))) {
      var sab = haceDe(6, !m[1]);
      tramo = [atras(sab, "d")[0], atras(sab - 1, "d")[0]];
    }
    else if ((m = saca(new RegExp(" (?:hace|fa) (\\d{1,2}|\\p{L}+) " + UNIDAD + " ", "u")))
      || (m = saca(new RegExp(" (?:hace|fa) un (par|parell) (?:de |d )" + UNIDAD + " ")))) {
      var n = /^\d/.test(m[1]) ? +m[1] : /^par/.test(m[1]) ? 2 : NUMEROS.findIndex(function (x) { return x.indexOf(m[1]) >= 0; }) + 1;
      if (!n) return null;
      tramo = atras(n, m[2]);
    }
    else if ((m = saca(new RegExp(" " + UNIDAD + " (?:pasad[oa]|passa(?:t|da)) ")) || saca(new RegExp(" pasad[oa] " + UNIDAD + " ")))) tramo = atras(1, m[1]);
    else if ((m = saca(new RegExp(" (?:est[ea]|aquest|aquesta) " + UNIDAD + " ")))) tramo = atras(0, m[1]);
    else if (saca(/ enguany /)) tramo = atras(0, "a");
    else if (saca(/ (?:anteayer|antes de ayer|abans d ahir|despus ahir) /)) tramo = atras(2, "d");
    else if (saca(new RegExp(" (?:(?:ayer|ahir)" + PARTE + "|anoche|anit) "))) tramo = atras(1, "d");
    else if (saca(/ (?:hoy|avui|(?:esta|aquesta) (?:manana|tarde|noche|tarda|nit)|aquest mati) /)) tramo = atras(0, "d");
    else if ((m = saca(new RegExp(" (?:(?:el|este|aquest) )?(" + DIAS.map(function (x) { return x.join("|"); }).join("|") + ")(?: pasado| passat)?" + PARTE + " ")))) {
      tramo = atras(haceDe(DIAS.findIndex(function (x) { return x.indexOf(m[1]) >= 0; })), "d");
    }
    if (tramo && tramo[0].slice(4) === "-01-01" && tramo[1].slice(4) === "-12-31") deAnio = +tramo[0].slice(0, 4);

    /* una estación o un mes, de un año, del pasado o el último que hubo */
    var tramos = tramo ? [tramo] : null, suelta = false;
    if (!tramo || deAnio) {
      var mes = 0, t = TEMPORADAS.find(function (x) { return x[0].split(" ").some(function (w) { return s.indexOf(" " + w + " ") >= 0 && (m = w); }); });
      for (var i = 1; !t && i <= 12; i++) {
        m = MR.nombresMes(i).map(MR.normalizar).find(function (w) { return s.indexOf(" " + w + " ") >= 0; });
        if (m) { mes = i; t = ["", ("0" + i).slice(-2) + "-01", ("0" + i).slice(-2) + "-31"]; }
      }
      if (t) {
        var da = t[2] < t[1];   /* da la vuelta al año */
        var de = function (y) { return [y + "-" + t[1], (da ? y + 1 : y) + "-" + t[2]]; };
        s = s.replace(" " + m + " ", " @ ");
        var ultima = saca(/ @ (pasad[oa]|passat|passada) /) || saca(/ pasad[oa] @ /), esta = !ultima && saca(/ (este|esta|aquest|aquesta|estas|aquestes) @ /);
        var y = deAnio || (!ultima && !esta && (saca(/ ((?:19|20)\d\d) /) || [])[1]);
        s = s.replace("@", " ");
        if (y) { y = +y; tramos = [de(y)]; if (t[1] === "12-01" && da) tramos.push(de(y - 1)); }
        else if (ultima || esta) {
          y = anio;
          while (de(y)[0] > hoy || (ultima && de(y)[1] >= hoy)) y--;
          tramos = [de(y)];
        }
        else if (mes) return null;   /* un mes a secas ya lo entiende loQueEs */
        else { suelta = true; tramos = []; for (y = anio; y > anio - 80; y--) tramos.push(de(y)); }
      }
    }
    return tramos && { tramos: tramos, suelta: suelta, resto: s.split(" ").filter(function (w) { return w && PEQUENAS.indexOf(w) < 0; }) };
  };
  /* Una fecha sin día o sin mes solo cuenta si toda ella cae dentro. */
  MR.esDeEpoca = function (f, epoca) {
    return MR.fechasDe(f).concat(f.inicio || []).some(function (x) {
      var a = (x + "-01-01").slice(0, 10), b = x + ["-12-31", "-28", ""][x.split("-").length - 1];
      return epoca.tramos.some(function (r) { return a >= r[0] && b <= r[1]; });
    });
  };
  /* Lo cerca que está una ficha de lo que se busca: 0, su título empieza así; 1, lo buscado son palabras de su título;
     2, son palabras de otro dato; 3, sale dentro de una palabra del título («man» en «Superman»); 4, solo dentro de una
     palabra de otro dato («one» en «emociones»). */
  MR.cercania = function (f, busqueda) {
    var q = MR.claveTitulo(busqueda), titulo = MR.claveTitulo(f.titulo);
    if (!q) return 0;
    function mide(q, titulo) {
      if (titulo.indexOf(q) === 0) return 0;
      /* (todo junto, «onepiece», cuenta como sus palabras) */
      var t = pegadas(titulo.split(" "));
      if (q.indexOf(" ") < 0 && juntas(q, t)) return junto(q, t, 0) < 3 ? 0 : 1;
      function estan(texto, suyo) { return q.split(" ").every(function (w) { return (" " + texto).indexOf(" " + w) >= 0 || (suyo && juntas(w, t)); }); }
      return estan(titulo, true) || MR.otrosNombres(f).some(function (n) { return estan(MR.claveTitulo(n)); }) ? 1 : estan(MR.claveTitulo(MR.textoBusqueda(f))) ? 2
        : q.split(" ").every(function (w) { return titulo.indexOf(w) >= 0; }) ? 3 : 4;
    }
    /* (y con el número en cifras, «final fantasy 7», si lo escrito o el título lo llevan en romanos, o al revés) */
    var n = mide(q, titulo), qc = MR.conCifras(q.split(" ")).join(" "), tc = MR.conCifras(titulo.split(" ")).join(" ");
    return n && (qc !== q || tc !== titulo) ? Math.min(n, mide(qc, tc)) : n;
  };
  /* ¿Empieza así alguna palabra del título o de las personas, con una letra de más, de menos, cambiada o dos giradas?
     La primera letra ha de ser la buena, y las palabras de menos de cuatro letras no se adivinan. */
  MR.seParece = function (f, palabra) {
    return MR.normalizar([f.titulo].concat(f.con || []).join(" ")).split(/[^\p{L}\p{N}]+/u).some(function (w) {
      if (w.indexOf(palabra) === 0) return true;
      if (palabra.length < 4) return false;
      var i = 0;
      while (i < palabra.length && palabra[i] === w[i]) i++;
      if (i === 0) return false;
      function sigue(a, b) { return w.slice(i + b).indexOf(palabra.slice(i + a)) === 0; }
      return sigue(1, 1) || sigue(1, 0) || sigue(0, 1) || (palabra[i] === w[i + 1] && palabra[i + 1] === w[i] && sigue(2, 2));
    });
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
  /* Los nombres de las opciones de un campo → cómo se guarda cada una. Se hacen una vez, y otra si cambian las añadidas por ti */
  var nombradas = {};
  function nombresDe(campo) {
    var id = (campo.lista || campo.id) + (campo.antes || ""), propias = campo.lista && MR.store ? MR.store.opcionesPropias(campo.lista).join("|") : "", x = nombradas[id];
    if (x && x.propias === propias) return x;
    x = nombradas[id] = { propias: propias, tal: new Map(), clave: new Map(), hay: new Set() };
    (campo.tipo === "opcion" ? campo.opciones : MR.opcionesDe(campo, []).map(function (o) { return [o, o]; })).forEach(function (o) {
      x.hay.add(o[0]);
      [o[1], MR.CA[o[1]]].filter(Boolean).forEach(function (n) {
        [[x.tal, MR.normalizar(n)], [x.clave, MR.claveTitulo(n)]].forEach(function (y) { if (y[1] && !y[0].has(y[1])) y[0].set(y[1], o[0]); });
      });
    });
    return x;
  }
  /* La opción de un campo que nombra un texto, tal como se guarda, o "" si no es ninguna: con su nombre, en castellano o en catalán, o con otro
     («Play 5», «Disney Plus», «en el cine»: MR.OTROS_NOMBRES). campo: el campo, o solo el nombre de la lista. justo: solo si es lo mismo; «Steam»
     va en «PC», pero no son lo mismo. */
  MR.opcionDe = function (campo, texto, justo) {
    if (typeof campo === "string") campo = { lista: campo };
    var n = nombresDe(campo), otros = MR.OTROS_NOMBRES[campo.lista || campo.id], suya = n.tal.get(MR.normalizar(texto).trim());
    if (suya || !otros) return suya || "";
    var k = MR.claveTitulo(texto).replace(/^(?:(?:(?:en|a|al|on|para|per|for|de)(?:\s(?:el|la))?|edicion|edicio|version|versio|libro|llibre|cocina|cuina|comida|menjar|restaurante?)\s)+(?=\S)/, "");
    var otra = k && !n.clave.has(k) && otros.find(function (o) { return [o[1], !justo && o[2]].some(function (re) { return re && re.test(k); }); });
    return n.clave.get(k) || (otra && n.hay.has(otra[0]) ? otra[0] : "");
  };
  /* Lo que se busca, con las plataformas por su nombre: «juegos de play 5» → «juegos de ps5». null si ya estaban así */
  MR.conOpciones = function (palabras) {
    var r = [], i = 0;
    function opcion(n) { var x = palabras.slice(i, i + n).join(" "); return MR.normalizar(MR.opcionDe("consolas", x, true) || MR.opcionDe("video", x, true)); }
    while (i < palabras.length) {
      var n = [3, 2, 1].find(function (n) { return i + n <= palabras.length && opcion(n); });
      r = r.concat(n ? opcion(n).split(" ") : palabras[i]);
      i += n || 1;
    }
    return r.join(" ") === palabras.join(" ") ? null : r;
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

  /* Por dónde vas: { n, u } con el número y la unidad (capítulo, página, tomo, porcentaje) y, en las series, además
     «t», la temporada. En los videojuegos el avance son las horas jugadas, que se guardan como un número suelto. */
  MR.fmtNumero = function (n) { return String(n).replace(".", ","); };
  /* Con el punto de los miles, para totales: 1.983 */
  MR.fmtMiles = function (n) {
    try { return new Intl.NumberFormat(MR.idioma, { maximumFractionDigits: 1, useGrouping: "always" }).format(n); } catch (e) { return MR.fmtNumero(Math.round(n * 10) / 10); }
  };
  function numeroDe(v) {
    var n = typeof v === "string" ? (v.trim() === "" ? NaN : Number(v.trim().replace(",", "."))) : v;
    return typeof n === "number" && isFinite(n) && n >= 0 && n <= 999999 ? Math.round(n * 10) / 10 : null;
  }
  MR.progresoLimpio = function (campo, v) {
    if (campo.progreso) return numeroDe(v);
    if (!v || typeof v !== "object") return null;
    var us = campo.unidades || [], u = us.indexOf(v.u) >= 0 ? v.u : us[0];
    var n = numeroDe(v.n), t = campo.temporada ? numeroDe(v.t) : null;
    if (t !== null) t = Math.min(999, Math.round(t));
    if (n === null) {
      if (t === null) return null;
      n = 1;   /* solo se ha dicho la temporada: se empieza por su primer capítulo */
    }
    var tope = (MR.UNIDADES[u] || {}).tope;
    if (tope && n > tope) n = tope;
    var limpio = { n: n, u: u };
    if (t !== null) limpio.t = t;
    return limpio;
  };
  MR.campoProgreso = function (categoria) {
    return MR.cat(categoria).campos.find(function (c) { return c.tipo === "progreso" || !!c.progreso; }) || null;
  };
  /* La unidad con la que se empieza: la última que usaste en esa categoría en este dispositivo y, si no, la que tiene
     su total apuntado (de un libro se suelen saber las páginas, no los capítulos). */
  MR.unidadPorDefecto = function (f, campo) {
    var u = MR.local.leer("unidad-" + f.categoria, null);
    if (campo.unidades.indexOf(u) >= 0) return u;
    return campo.unidades.find(function (x) { var de = campo.totales && campo.totales[x]; return de && f.det && f.det[de]; }) || campo.unidades[0];
  };
  /* Lo que hace falta para enseñarlo: { campo, n (o null), u, t (temporada, o null), total (o null), unidad, llano }.
     null si la categoría no lleva la cuenta. */
  MR.progreso = function (f) {
    var campo = MR.campoProgreso(f.categoria);
    if (!campo) return null;
    var bruto = f.det ? f.det[campo.id] : null;
    if (campo.progreso) {
      return { campo: campo, n: MR.progresoLimpio(campo, bruto), u: campo.progreso, t: null, total: null, unidad: MR.UNIDADES[campo.progreso], llano: true };
    }
    var v = MR.progresoLimpio(campo, bruto);
    var u = v ? v.u : (bruto && campo.unidades.indexOf(bruto.u) >= 0 ? bruto.u : MR.unidadPorDefecto(f, campo));
    var total = null, deTotal = campo.totales ? campo.totales[u] : null;
    if (deTotal && f.det) {
      var x = f.det[deTotal];
      if (typeof x === "string" && /^\s*\d+(?:[.,]\d+)?(?:\s+\D.*)?$/.test(x)) x = Number(x.trim().split(/\s/)[0].replace(",", "."));
      if (typeof x === "number" && isFinite(x) && x > 0) total = x;
    }
    if (MR.UNIDADES[u].tope) total = MR.UNIDADES[u].tope;
    return { campo: campo, n: v ? v.n : null, u: u, t: v && v.t !== undefined ? v.t : null, total: total, unidad: MR.UNIDADES[u], llano: false };
  };
  /* Cuántos capítulos, páginas o tomos tiene (u: la unidad), o 0 si no se sabe. En los mangas lo dice el texto: «42 tomos», «700 capítulos» */
  MR.totalDe = function (f, u) {
    var campo = MR.campoProgreso(f.categoria), de = campo && campo.totales && campo.totales[u], x = String((f.det || {})[de || "total"] || "");
    var m = (de ? /^\s*(\d+)/ : u === "tomo" ? /(\d+)\s*(?:tom|vol)/i : /(\d+)\s*(?:cap|ch)/i).exec(x);
    return m ? Number(m[1]) : 0;
  };
  /* «Capítulo 245 de 1200», «Capítulo 245», «Temporada 2, capítulo 5» o, en corto, «Cap. 245» y «T2 · Cap. 5».
     Vacío si todavía no hay número. */
  MR.textoProgreso = function (pr, corto) {
    if (!pr || pr.n === null) return "";
    var n = MR.fmtNumero(pr.n), base;
    if (corto) base = MR.t(pr.unidad.corto, { n: n });
    else base = pr.total !== null && !pr.unidad.tope && pr.n <= pr.total ? MR.t(pr.unidad.de, { n: n, total: MR.fmtNumero(pr.total) }) : MR.t(pr.unidad.en, { n: n });
    if (pr.t === null || pr.t === undefined) return base;
    return corto ? MR.t("T{t} · {resto}", { t: pr.t, resto: base }) : MR.t("Temporada {t}, {resto}", { t: pr.t, resto: MR.minus(base) });
  };
  /* El número que toca al sumar (o restar) uno. */
  MR.pasoProgreso = function (pr, n, d) {
    var x = Math.max(0, Math.round(((n === null || n === undefined ? 0 : n) + d) * 10) / 10);
    return pr.unidad.tope ? Math.min(pr.unidad.tope, x) : x;
  };
  /* La ficha con el avance cambiado, lista para guardar. cambio: { n, t } (lo que no se dé se queda como está;
     n a null lo quita). null si la categoría no lleva la cuenta. */
  MR.conProgreso = function (f, cambio) {
    var pr = MR.progreso(f);
    if (!pr) return null;
    var x = MR.clonar(f);
    x.det = x.det || {};
    var n = cambio.n !== undefined ? cambio.n : pr.n, t = cambio.t !== undefined ? cambio.t : pr.t;
    if (pr.llano) { if (n === null) delete x.det[pr.campo.id]; else x.det[pr.campo.id] = n; }
    else if (n === null && (t === null || t === undefined)) delete x.det[pr.campo.id];
    else {
      var v = { n: n, u: pr.u };
      if (t !== null && t !== undefined) v.t = t;
      x.det[pr.campo.id] = v;
    }
    return MR.prepararFicha(x);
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

  /* Metros en línea recta entre dos puntos, y cómo se escriben: «350 m», «1,2 km», «24 km». */
  MR.distancia = function (a, b) {
    var r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2), y = Math.sin((b.lng - a.lng) * r / 2);
    return 12742000 * Math.asin(Math.min(1, Math.sqrt(x * x + Math.cos(a.lat * r) * Math.cos(b.lat * r) * y * y)));
  };
  MR.fmtDistancia = function (m) {
    if (m < 995) return Math.max(10, Math.round(m / 10) * 10) + " m";
    if (m < 9950) return (Math.round(m / 100) / 10).toFixed(1).replace(".", ",").replace(",0", "") + " km";
    return Math.round(m / 1000) + " km";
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

  /* Repeticiones: las veces que se ha vuelto a jugar, ver, leer o ir. La primera vez es la propia ficha (su fecha,
     su nota y su opinión); cada una de las demás es { id, fecha, nota, comentario } en ficha.veces, de la más
     antigua a la más reciente. Así no hay que duplicar la ficha. */
  MR.vecesLimpias = function (lista) {
    if (!Array.isArray(lista)) return [];
    var vistos = {};
    return lista.slice(0, 200).map(function (v, i) {
      if (!v || typeof v !== "object" || Array.isArray(v)) return null;
      var id = typeof v.id === "string" && /^[A-Za-z0-9_-]{4,64}$/.test(v.id) && !vistos[v.id] ? v.id : MR.nuevoId();
      vistos[id] = true;
      return {
        id: id, fecha: MR.fechaValida(v.fecha) ? v.fecha : null,
        nota: typeof v.nota === "number" && v.nota >= 0 && v.nota <= 10 ? Math.round(v.nota * 2) / 2 : null,
        comentario: typeof v.comentario === "string" ? v.comentario.trim().slice(0, 5000) : "", i: i
      };
    }).filter(Boolean).sort(function (a, b) {
      return MR.claveFecha(a.fecha).localeCompare(MR.claveFecha(b.fecha)) || a.i - b.i;
    }).map(function (v) { delete v.i; return v; });
  };
  MR.vecesDe = function (f) { return f && Array.isArray(f.veces) ? f.veces : []; };
  /* Todas las veces, la de la ficha incluida, de la más reciente a la más antigua:
     { id (null: la de la ficha), fecha, nota, comentario, primera (es la más antigua) }. */
  MR.historial = function (f) {
    var todas = [{ id: null, fecha: MR.fechaPrincipal(f) || null, nota: f.nota === undefined ? null : f.nota, comentario: "" }]
      .concat(MR.vecesDe(f)).map(function (v, i) { return { v: v, i: i }; })
      .sort(function (a, b) { return MR.claveFecha(a.v.fecha).localeCompare(MR.claveFecha(b.v.fecha)) || a.i - b.i; })
      .map(function (x, i) { return Object.assign({}, x.v, { primera: i === 0 }); });
    return todas.reverse();
  };
  /* La nota que vale hoy: la de la última vez que se puntuó. { nota, fecha, propia (es la de la ficha) } */
  MR.ultimaNota = function (f) {
    if (!MR.vecesDe(f).length) return { nota: f.nota === undefined ? null : f.nota, fecha: MR.fechaPrincipal(f) || null, propia: true };
    var h = MR.historial(f);
    for (var i = 0; i < h.length; i++) if (h[i].nota !== null && h[i].nota !== undefined) return { nota: h[i].nota, fecha: h[i].fecha, propia: h[i].id === null, vez: h[i].id };
    return { nota: null, fecha: null, propia: true };
  };
  MR.notaDe = function (f) { return MR.ultimaNota(f).nota; };
  /* Todas las fechas en que pasó: la de la ficha y las de sus repeticiones. */
  MR.fechasDe = function (f) {
    return [MR.fechaPrincipal(f)].concat(MR.vecesDe(f).map(function (v) { return v.fecha || ""; })).filter(Boolean);
  };
  /* La última vez: la más reciente de todas (la de la ficha, si no se ha repetido). Es la que cuenta al ordenar. */
  MR.ultimaFecha = function (f) {
    if (!MR.vecesDe(f).length) return MR.fechaPrincipal(f);
    return MR.fechasDe(f).reduce(function (m, x) { return MR.claveFecha(x) > MR.claveFecha(m) ? x : m; }, "");
  };
  /* Y el veredicto que la acompaña: el de la ficha si la nota es la suya; si es de una repetición, el que toca a esa nota. */
  MR.veredictoDe = function (f) {
    var u = MR.ultimaNota(f);
    return u.propia ? (f.veredicto || null) : MR.veredictoDeNota(u.nota);
  };
  /* La nota pone el veredicto, si no se ha elegido a mano; y pulsar otra vez el elegido a mano lo vuelve a dejar en el de la nota. */
  MR.conNota = function (f, n) { return Object.assign({}, f, { nota: n }, f.veredictoManual ? null : { veredicto: MR.veredictoDeNota(n) }); };
  MR.conVeredicto = function (f, id) {
    var auto = MR.veredictoDeNota(f.nota);
    if (f.veredicto === id && f.veredictoManual) return Object.assign({}, f, { veredicto: auto, veredictoManual: false });
    return Object.assign({}, f, { veredicto: id, veredictoManual: id !== auto });
  };
  /* ¿Terminada y sin nota ni veredicto? */
  MR.sinValorar = function (f) { return f.estado === "terminado" && MR.entendida(f) && MR.notaDe(f) === null && !MR.veredictoDe(f); };
  /* La ficha con una repetición añadida o cambiada (la que tenga su mismo id), lista para guardar. */
  MR.conVez = function (f, vez) {
    var x = MR.clonar(f);
    var resto = MR.vecesDe(x).filter(function (v) { return v.id !== vez.id; });
    x.veces = resto.concat([vez]);
    return MR.prepararFicha(x);
  };
  MR.sinVez = function (f, id) {
    var x = MR.clonar(f);
    x.veces = MR.vecesDe(x).filter(function (v) { return v.id !== id; });
    return MR.prepararFicha(x);
  };
  /* Para buscar muchas veces entre las fichas por su título: → (categoría, título) → [fichas]. Vale también con los otros nombres que se les
     conocen («Ataque a los titanes» es «Attack on Titan») y escrito de otra manera (MR.claveObra: «Hades 2» es «Hades II»); delante, las que se
     llaman justo así: si tienes «Mega Man X» y «Mega Man 10», cada una es la suya. */
  MR.porNombre = function (fichas) {
    var por = {};
    fichas.forEach(function (f) {
      if (f.ejemplo || !MR.entendida(f)) return;
      [f.titulo].concat(MR.otrosNombres(f)).forEach(function (n, i) { var k = f.categoria + "|" + MR.claveObra(n); (por[k] = por[k] || []).push({ ficha: f, k: MR.claveTitulo(n), otro: i > 0 }); });
    });
    return function (categoria, titulo) {
      var k = MR.claveTitulo(titulo);
      function lejos(x) { return (x.k === k ? 0 : 2) + (x.otro ? 1 : 0); }
      return (por[categoria + "|" + MR.claveObra(titulo)] || []).slice().sort(function (a, b) { return lejos(a) - lejos(b); }).map(function (x) { return x.ficha; });
    };
  };
  /* Fichas que ya existen con ese título en esa categoría (sin contar la que se está editando). Ni las mayúsculas ni
     los signos cuentan: «Elden Ring: Nightreign» es «ELDEN RING Nightreign». Ni cómo se escriba (MR.claveObra): «Hades 2» es «Hades II». */
  MR.mismoTitulo = function (fichas, titulo, categoria, menosId) {
    var k = MR.claveObra(titulo);
    if (k.length < 2) return [];
    return fichas.filter(function (f) {
      return f.id !== menosId && f.categoria === categoria && !f.borrado && MR.claveObra(f.titulo) === k;
    });
  };

  /* Una ficha de ejemplo que se edita, se puntúa o se repite pasa a ser del usuario: borrar los ejemplos no se la lleva. */
  MR.yaPropia = function (f) { var x = Object.assign({}, f); delete x.ejemplo; return x; };

  /* «DARK SOULS™: REMASTERED» y «Dark Souls Remastered» son el mismo juego. Y «Assassin's Creed» y «assassins creed», «SPY×FAMILY» y «Spy x Family». */
  MR.claveTitulo = function (titulo) {
    return MR.normalizar(String(titulo || "").replace(/[™®©]/g, "").replace(/×/g, " x ").replace(/(\p{L})['’‘`´](s|t|m|d|re|ve|ll)(?![\p{L}\p{N}])/giu, "$1$2")).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  };
  /* …y hay quien escribe «assassin creed»: el título sin esa «s». */
  MR.sinPosesivo = function (titulo) { return String(titulo || "").replace(/(\p{L})['’‘`´]s(?![\p{L}\p{N}])/giu, "$1"); };
  /* Una expansión (un DLC) es un videojuego con el género «Expansión». Su juego es el que tiene el título por el que
     empieza el suyo: «Elden Ring: Shadow of the Erdtree» va con «Elden Ring». No se guarda nada: se mira al enseñarlo. */
  MR.esExpansion = function (f) { return f.categoria === "videojuegos" && MR.listaDe(f.det && f.det.genero).indexOf("Expansión") >= 0; };
  MR.juegoDe = function (f, fichas) {
    if (!MR.esExpansion(f)) return null;
    var k = MR.claveTitulo(f.titulo) + " ", mejor = null, largo = 0;
    fichas.forEach(function (g) {
      if (g.categoria !== "videojuegos" || g.borrado || g.id === f.id || MR.esExpansion(g)) return;
      var suya = MR.claveTitulo(g.titulo);
      if (suya && k.indexOf(suya + " ") === 0 && suya.length > largo) { mejor = g; largo = suya.length; }
    });
    return mejor;
  };
  MR.expansionesDe = function (f, fichas) {
    if (f.categoria !== "videojuegos" || MR.esExpansion(f)) return [];
    return fichas.filter(function (g) { return MR.esExpansion(g) && !g.borrado && MR.juegoDe(g, fichas) === f; });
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
    /* Las repeticiones se conservan siempre, aunque la ficha cambie de estado: no se pierde nada. */
    var veces = MR.vecesLimpias(x.veces);
    if (veces.length) x.veces = veces; else delete x.veces;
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
    if (Array.isArray(b.veces)) x.veces = MR.clonar(b.veces);
    x = MR.prepararFicha(x);
    x.creado = num(b.creado) || Date.now();
    x.modificado = num(b.modificado) || x.creado;
    if (num(b.borrado)) x.borrado = b.borrado;
    if (b.ejemplo === true) x.ejemplo = true;
    x.v = MR.VERSION_ESQUEMA;
    return x;
  };

  /* Una ficha recién leída de la base de datos, con la forma que espera la web. No cambia nada de lo guardado:
     solo suple aquí, en memoria, lo que falte o venga con otra forma, para que nada falle al pintarla.
     El estado y la categoría se dejan como vengan: si esta versión no los conoce, lo dice MR.entendida. */
  MR.leerFicha = function (datos, id) {
    var x = datos && typeof datos === "object" ? datos : {};
    function texto(v) { return typeof v === "string" ? v : v === null || v === undefined ? "" : String(v); }
    function lista(v) { return Array.isArray(v) ? v.filter(function (y) { return typeof y === "string"; }) : []; }
    function objeto(v) { return !!v && typeof v === "object" && !Array.isArray(v); }
    x.id = id;
    ["titulo", "categoria", "estado", "opinion", "motivo", "recomendado"].forEach(function (k) { x[k] = texto(x[k]); });
    if (!MR.fechaValida(x.inicio)) x.inicio = null;
    if (!MR.fechaValida(x.fin)) x.fin = null;
    if (!(typeof x.nota === "number" && x.nota >= 0 && x.nota <= 10)) x.nota = null;
    if (!objeto(x.subnotas)) x.subnotas = {};
    if (!objeto(x.det)) x.det = {};
    x.etiquetas = lista(x.etiquetas);
    x.con = lista(x.con);
    if (Array.isArray(x.veces)) x.veces = x.veces.filter(objeto); else delete x.veces;
    if (typeof x.portada !== "string") x.portada = null;
    if (!(typeof x.borrado === "number" && x.borrado > 0)) delete x.borrado;
    return x;
  };
  /* ¿Entiende esta versión la ficha? No, si trae un estado o una categoría que aquí no existen o la guardó un formato
     de datos más nuevo. Esas fichas se enseñan, pero no se cambian: guardarlas desde aquí les quitaría lo que no se conoce. */
  MR.entendida = function (f) {
    return !!MR.ESTADOS[f.estado] && MR.CATEGORIAS.some(function (c) { return c.id === f.categoria; }) && !(f.v > MR.VERSION_ESQUEMA);
  };

  /* Fechas que tocan al cambiar de estado: rellena solo lo que esté vacío. */
  MR.alCambiarEstado = function (f, estado) {
    var x = Object.assign({}, f, { estado: estado });
    var hoy = MR.hoy();
    var c = MR.cat(f.categoria);
    if ((estado === "en_curso" || estado === "al_dia") && !x.inicio && !c.fechaUnica) x.inicio = hoy;
    if ((estado === "terminado" || estado === "abandonado") && !x.fin) x.fin = hoy;
    /* una serie que se acaba se ha visto, como poco, hasta la temporada por la que se iba */
    var voy = x.det && x.det.voy, van = voy && typeof voy === "object" ? Number(voy.t) : 0;
    if (estado === "terminado" && van > 0 && c.campos.some(function (k) { return k.id === "temporadas"; }) && !(Number(x.det.temporadas) >= van)) x.det = Object.assign({}, x.det, { temporadas: van });
    return x;
  };

  MR.diasDesde = function (ms) { return Math.floor((Date.now() - ms) / 86400000); };
})();
