/* Entender lo que viene escrito de fuera: una lista (la nota del móvil, un mensaje, unas filas de una hoja de cálculo), una línea, un
   enlace o lo que comparte otra app. De cada cosa se entiende lo que se pueda —de qué es, la nota, la fecha, por dónde vas, el autor o
   la ciudad—; lo demás se queda en el título. No se envía a ningún sitio. */
(function () {
  "use strict";
  var t = MR.t;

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
  /* Un sitio de un mapa */
  var MAPAS = /^https:\/\/(?:maps\.app\.goo\.gl\/|goo\.gl\/maps\/|maps\.google\.[a-z.]{2,6}\/|(?:www\.)?google\.[a-z.]{2,6}\/maps|maps\.apple\.com\/|(?:www\.)?openstreetmap\.org\/)/i;
  /* El primer enlace de un texto (el protocolo, http o https, según «re»), sin la puntuación que lo cierra. Un paréntesis final es suyo si lo abre él: «…/Dune_(novela)» */
  MR.primerEnlace = function (texto, re) {
    var m = String(texto || "").match(re || /https:\/\/[^\s<>"]+/i);
    return m ? m[0].replace(m[0].indexOf("(") < 0 ? /[.,;:!?)\]]+$/ : /[.,;:!?\]]+$/, "") : "";
  };

  var TOPE = 2000;   /* líneas que se leen */
  /* Lo que va delante y no es del título: quién y cuándo lo escribió (un chat copiado de WhatsApp), viñetas y números de lista */
  var CHAT = /^(?:\[[\d\s\/.,:apm\u202f-]{8,30}\]|\d{1,2}\/\d{1,2}\/\d{2,4},?\s+\d{1,2}:\d{2}[^-]{0,8}-)\s*[^:]{1,40}:\s+/i;
  var VINETA = /^(?:[-–—*+]\s+|[•▪▸►➤‣◦·]\s*|\d{1,3}[.)]\s+|\d{1,4}\t(?=.*\p{L}))/u;   /* (y la primera columna de una hoja, si es un número) */
  var HECHA = /^\[[xX✓✔]\]|[✅✔☑✓]\uFE0F?/, POR_HACER = /^(?:\[\s?\]|[☐⬜◻▢]\uFE0F?)\s*/;
  var MARCADA = new RegExp(HECHA.source + "|(?:^|[\\s*-])\\[\\s?\\]|[☐⬜◻▢]");
  var ENLACE = /https?:\/\/[^\s<>"]+/i, ENLACES = new RegExp(ENLACE.source, "gi"), EMOJI = /[\p{Extended_Pictographic}\p{RI}\u200D\uFE0F]+/gu;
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
  /* Las editoriales que más salen: ni son el autor ni hacen falta («Patria (Tusquets, 2016)») */
  var EDITORIAL = /^(?:(?:editorial|ediciones|edicions)\s.+|planeta(?: c[oó]mic| de agostini)?|siruela|tusquets|anagrama|alfaguara|seix barral|salamandra|destino|debols[!i]llo|alianza(?: editorial)?|lumen|acantilado|minotauro|nova|plaza (?:&|y) jan[eé]s|grijalbo|roca(?: editorial)?|suma(?: de letras)?|espasa|cr[ií]tica|taurus|ariel|paid[oó]s|columna|proa|emp[uú]ries|la magrana|la campana|quaderns crema|galaxia gutenberg|impedimenta|n[oó]rdica|sexto piso|perif[eé]rica|libros del asteroide|blackie books|c[aá]tedra|austral|gigamesh|valdemar|capit[aá]n swing|periscopi|molino|montena|norma(?: editorial)?|panini(?: comics| manga)?|ivrea|ecc(?: ediciones)?|milky way|penguin(?: random house| books)?|random house|harpercollins)$/i;
  /* Dónde se ve o se juega, detrás del título y sin separar («Dark en Netflix», «Elden Ring PS5»): lo que no puede ser otra cosa, lo que
     casi nunca lo es (detrás de dos palabras: «Kill Switch» es un juego) y lo que no vale ni detrás de un título conocido («Sonic Prime»). Lo demás
     («Barbie en el cine»), solo detrás de uno («Una noche en el cine»). */
  var SEGURO = /^(?:en|a|on|per|para|for)\s(?!(?:el|la)\s|(?:max|apple|cine|cinema|tele|television|televisi[oó]n?|m[oó]vil|m[oò]bil|papel|paper|digital)$)|^(?:nintendo|play ?station|play ?\d|ps ?\d|pc$|xbox|steam deck|netflix|hbo|filmin|crunchyroll|sky ?showtime|disney\s?(?:\+|plus)|prime ?video|amazon prime|apple ?tv|movistar plus|tv ?3|3 ?cat|kindle|audible)/i;
  var LUGAR = /^(?:(?:en|a|al|on|per|para|for)\s(?:(?:el|la)\s)?)?(?!(?:en|al?|on|per|para|for|de|el|la)\s)[^()\[\]]+$/i;
  var CASI = /^(?:switch(?: ?2)?|steam)$/i;
  var NUNCA = /^(?:prime|max|apple|deck|vr|cine|cinema|tele|televisi[oó]n?|digital|papel|paper|web|online)$/i;

  /* Las palabras que encabezan una lista: de qué es («Pelis:») y en qué estado está («Por leer»). Una línea hecha solo de ellas no es un título.
     (Lo que se hace con cada cosa también dice de qué es: lo que está «por leer» no es una película.) */
  var PALABRAS = {};
  [["categoria", "videojuegos", "juegos videojuegos jocs videojocs games"], ["categoria", "peliculas", "pelis peliculas pel licules licula films movies cine cinema"],
    ["categoria", "series", "series miniseries shows animes"], ["categoria", "libros", "libros llibres books ebooks novelas novel lecturas lectures"], ["categoria", "manga", "manga mangas mangues"],
    ["categoria", "manhwa", "manhwa manhwas webtoon webtoons"], ["categoria", "comer", "restaurantes restaurants bares bars menjar comer"], ["categoria", "viajes", "viajes viatges"],
    ["estado", "pendiente", "pendiente pendientes pendent pendents ver veure leer llegir jugar ir anar visitar quiero vull queremos volem wishlist watchlist"],
    ["estado", "en_curso", "viendo mirando veient mirant leyendo llegint jugando jugant curso curs medias mitges"], ["estado", "al_dia", "dia"],
    ["estado", "terminado", "visto vista vistos vistas vist vistes leido leidos leidas llegit llegits llegides jugado jugados jugadas jugat jugats jugades terminado terminados terminadas acabado acabados acabadas acabat acabats acabades hecho hechos fet fets fetes completado completados completat completats visitado visitados visitadas visitat visitats visitades"],
    ["estado", "abandonado", "abandonado abandonados abandonadas abandonat abandonats abandonades dejado dejados dejadas deixat deixats deixades"],
    ["", "", "lista llista de del mis meus meves el els la les los las lo que ya ja he hemos hem para per por a al en i y tengo tinc the of tv television televisio video especial special"]
  ].forEach(function (x) { x[2].split(" ").forEach(function (w) { PALABRAS[w] = x; }); });
  var ACCIONES = [[/^(?:ver$|veure|vei|vie|vist|mira|watch)/, ["peliculas", "series"]], [/^(?:lei|ley|leer|llegi)/, ["libros", "manga", "manhwa"]], [/^juga/, ["videojuegos"]]];
  /* «Pelis por ver», «Leídos 2024:» → { categoria, estado, caben (de qué puede ser), fecha, recomendado }; {} si es otra cabecera (acaba en
     dos puntos); null si no lo es */
  function cabecera(l) {
    var dos = /:$/.test(l), limpia = l.replace(EMOJI, "").replace(/^[#\s]+|[:\s]+$/g, ""), k = MR.claveTitulo(limpia), dia = k.match(/(?:^| )((?:19|20)\d\d)(?: |$)/), r = {};
    var palabras = k.replace(/(?:^| )(?:19|20)\d\d(?= |$)/, " ").split(" ").filter(Boolean);
    var suyas = palabras.map(function (w) { return PALABRAS[w]; });
    if (palabras.length && suyas.every(Boolean) && suyas.some(function (x) { return x[0]; })) {
      suyas.forEach(function (x) { if (x[0]) r[x[0]] = x[1]; });
      ACCIONES.forEach(function (x) { if (palabras.some(function (w) { return x[0].test(w); })) r.caben = x[1]; });
    }
    else if (!dos) return null;
    if (dia && (dos || r.estado)) r.fecha = dia[1];
    if (dos && RECOMIENDA.test(limpia)) r.recomendado = RECOMIENDA.exec(limpia)[1].trim();
    return r;
  }
  function palabra(w) { return PALABRAS[w + "s"] || PALABRAS[w]; }
  /* De qué son unas palabras: «libro», «Serie de TV 2008–2013», «videojuego». justas: no pueden decir nada más. Una «serie de manga» es un manga */
  function deQue(x, justas) {
    var ps = MR.claveTitulo(x).split(" ").filter(function (w) { return w && !/^(?:19|20)\d\d$/.test(w); }).map(palabra), son = ps.filter(function (y) { return y && y[0] === "categoria"; });
    var una = son.find(function (y) { return y[1] !== "series"; }) || son[0];
    return una && (!justas || ps.every(function (y) { return y && y[0] !== "estado"; })) ? una[1] : "";
  }

  /* ---------------- Una página: de qué es y cómo se llama la obra, por su dirección y por el título que le pone la web ---------------- */
  /* Las webs que no lo dicen con palabras en la dirección, por el nombre de su dominio: [de qué pueden ser, cuáles, dónde se ve o se juega lo que
     tienen («lee»: ahí se lee)]. Sus páginas hablan de la obra: sabido el título, el enlace ya no dice nada más. */
  var WEBS = {};
  [["videojuegos", "steampowered steamcommunity epicgames gog itch", "PC"], ["videojuegos", "playstation xbox nintendo howlongtobeat igdb backloggd rawg steamdb instant-gaming eneba dekudeals"],
    ["peliculas", "letterboxd boxd"], ["peliculas series", "imdb filmaffinity themoviedb trakt justwatch rottentomatoes sensacine decine21 mubi rtve atresplayer mitele"],
    ["peliculas series", "netflix", "Netflix"], ["peliculas series", "primevideo", "Prime Video"], ["peliculas series", "disneyplus", "Disney+"], ["peliculas series", "hbomax max hbo", "HBO Max"],
    ["peliculas series", "tv.apple", "Apple TV+"], ["peliculas series", "movistarplus", "Movistar Plus+"], ["peliculas series", "filmin", "Filmin"], ["peliculas series", "skyshowtime", "SkyShowtime"],
    ["series peliculas", "3cat", "3Cat"], ["series", "crunchyroll", "Crunchyroll"], ["series", "tvmaze thetvdb tvtime"],
    ["libros", "goodreads thestorygraph openlibrary casadellibro todostuslibros lecturalia planetadelibros penguinlibros kobo audible"], ["manga manhwa", "mangaupdates listadomanga mangabaka"],
    ["manga manhwa", "mangadex", "lee"], ["manga", "shueisha", "lee"], ["manhwa", "webtoons tapas tappytoon", "lee"], ["libros", "wattpad royalroad wtr-lab", "lee"],
    ["", "wikipedia anilist myanimelist metacritic amazon amzn fnac google"]
  ].forEach(function (x) { x[1].split(" ").forEach(function (m) { WEBS[m] = { de: x[0].split(" ").filter(Boolean), en: x[2] === "lee" ? "" : x[2] || "", lee: x[2] === "lee" }; }); });
  var OTRA_DIRECCION = { "s.team": "steampowered", "g.co": "google", "share.google": "google", "a.co": "amazon", "watch.amazon.com": "primevideo", "tv.apple.com": "tv.apple" };
  /* cómo se llaman, si no es como su dirección */
  var SE_LLAMA = { steampowered: "steam", steamcommunity: "steam", themoviedb: "themoviedatabase", wikipedia: "viquipedia", "tv.apple": "appletv", max: "hbomax", shueisha: "mangaplus", amzn: "amazon", boxd: "letterboxd", thestorygraph: "storygraph" };
  /* «https://store.steampowered.com/app/…» → «steampowered» */
  function marcaDe(url) {
    var web = (/^https?:\/\/(?:www\.)?([^\/?#:]+)/i.exec(url) || ["", ""])[1].toLowerCase(), partes = web.split("."), n = partes.length - 2;
    if (n > 0 && /^(?:com?|org|net|gob|edu)$/.test(partes[n])) n--;
    return OTRA_DIRECCION[web] || partes[Math.max(0, n)];
  }
  /* ¿Se nombra ahí la web? «Wikipedia, la enciclopedia libre», «GOG.com», «Disney+» */
  function nombra(x, marca) {
    var k = MR.claveTitulo(x).replace(/ /g, "");
    return [marca.replace(/\W/g, ""), SE_LLAMA[marca] || ""].some(function (n) { return n.length > 3 ? k.indexOf(n) >= 0 || (k.length > 3 && n.indexOf(k) === 0) : !!n && k.replace(/com$/, "") === n; });
  }
  var SEPARA = /\s+[-–—|·•»:]\s+|:\s+/g, INVISIBLE = /[\u200B-\u200F\u202A-\u202E\u2060\uFEFF™®©]/g;
  /* Lo que la web pone detrás («Juegos de PS4 y PS5», «Reviews, film + cast», «Tráiler oficial») y delante («Ver One Piece», «Ahorra un 40 % en ELDEN RING»), y las
     maneras de recomendarlo */
  var DETRAS = /^(?:juegos?|games?|v[ií]deojuegos?|programas?|aplicaciones|desc[aá]rga\p{L}*|download|ver|veure|watch|online|pel[ií]culas?|movies?|films?|series?|libros?|books?|e-?books?|epub|manga|manhwa|webtoon|anime|reviews?|cr[ií]ticas?|rese[ñn]as?|opiniones|fotos|photos|restaurantes?|restaurants?|(?:official |launch |final )*(?:tr[aá]iler|teaser|gameplay)|official|comprar?|buy|tapa (?:dura|blanda)|men[uú]|reserva|(?:todos los |tots els )?(?:cap[ií]tulos|cap[ií]tols|episodios|episodis)|(?:serie|sèrie) complet\p{L}*)(?!\p{L})/iu;
  var RECOMENDADO = /^[¡¿]?\s*(?:mira|echa(?:le)? un vistazo a|dale un vistazo a|te recomiendo|et recomano|fes un cop d['’]ull a|has visto|ya has visto|check out|have you seen|seen)(?!\p{L})\s*/iu;
  var DELANTE = /^(?:ver|veure|watch|comprar?|buy|desc[aá]rga(?:r|te)?|download|juega a|(?:ahorra|save|estalvia)\s(?:un\s)?\d+\s?%\s(?:en|on)|-\d+\s?%|how long is|cu[aá]nto dura)\s+/i;
  var ESTOY = /(?:viendo|mirant|watching|leyendo|llegint|reading|jugando a|jugant a|playing)\s+(.+?)[.!]\s/i;
  var NADA = /^(?:this|that|it|es[aeo]|est[aeo]|aquest[ae]?|això)?\s*(?:title|t[ií]tulo|page|p[aá]gina|link|enlace|app)?$/i;
  /* El título sin lo que le pone la web → { l, resto: lo que se ha quitado detrás }; l es "" si no dice cómo se llama */
  function sinWeb(x, marca, conocida) {
    var m, i, cortes, resto = "", cortado = false;
    x = x.replace(INVISIBLE, "").replace(/\s+/g, " ").replace(/\s*[⭐★]\uFE0F?\s*\d+(?:[.,]\d+)?\s*\|.*$/, "").trim();
    if ((m = /^([^"“«]*)["“«]([^"”»]{2,150})["”»]([^"”»]*)$/.exec(x)) && (nombra(m[1], marca) || nombra(m[3], marca) || RECOMENDADO.test(m[1]))) x = m[2];
    /* («Crítica de ‘Dune’: arena y silencio»: entre comillas hay un título conocido) */
    else if ((m = Array.from(x.matchAll(/(?:^|[\s(¡¿])["“«'‘]([^"”»'’]{2,100})["”»'’](?=[\s,.:;!?)]|$)/g)).find(function (y) { return MR.sugerencias.deQueEs(y[1]).length; }))) x = m[1];
    /* «ELDEN RING en Steam» */
    if ((m = /^(.+)\s(?:en|on|a|at|de|by|in)\s((?:(?!\s[-–—]\s)[^()|:·•»]){2,40}?)[\s.!¡?]*$/i.exec(x)) && nombra(m[2], marca)) { cortado = true; x = m[1]; }
    /* desde el primer trozo que la nombra, fuera; y si es el de delante («Prime Video: One Piece»), solo ese */
    cortes = Array.from(x.matchAll(SEPARA));
    i = cortes.findIndex(function (c, n) { return nombra(x.slice(c.index + c[0].length, cortes[n + 1] ? cortes[n + 1].index : x.length), marca); });
    if (i >= 0) { cortado = true; resto = x.slice(cortes[i].index); x = x.slice(0, cortes[i].index); }
    else if (cortes.length && nombra(x.slice(0, cortes[0].index), marca)) { cortado = true; x = x.slice(cortes[0].index + cortes[0][0].length); }
    if (conocida || cortado) {
      if ((m = ESTOY.exec(x + " "))) x = m[1];
      while ((m = /^(.*\S)\s+[-–—|·•»:]\s+(\S.*)$/.exec(x)) && (DETRAS.test(m[2]) || deQue(m[2], true))) {
        i = /^\D+((?:19|20)\d\d)$/.exec(m[2]);   /* («Película 2021») */
        resto = m[2] + " " + resto; x = m[1] + (i && m[1].indexOf("(") < 0 ? " (" + i[1] + ")" : "");
      }
      [RECOMENDADO, DELANTE].forEach(function (re) {
        var y = x.replace(re, "");
        if (NADA.test(y)) x = "";   /* («Te recomiendo esto») */
        else if (y !== x && /^[\p{Lu}\d"“«¿¡(]/u.test(y) && !MR.sugerencias.deQueEs(x).length) x = /^(?:how|cu)/i.test(x) ? y.replace(/\?$/, "") : y;   /* («Watch Dogs» se llama así) */
      });
      x = x.replace(/\s+(?:reviews?|(?:official )?trailer)$/i, "");
      /* («Berserk (ベルセルク)»: el nombre original, o el mismo) */
      if ((m = /^(.+?)\s*\((.+)\)$/.exec(x)) && (MR.mismoTexto(m[1], m[2]) || !/[\p{Script=Latin}\d]/u.test(m[2]))) x = m[1];
    }
    x = limpiar(x);
    return { l: NADA.test(x) || MR.claveTitulo(x).replace(/ /g, "") === marca ? "" : x, resto: resto, cortado: cortado };
  }
  /* El nombre que se lee en una dirección («…/film/perfect-days/», «…/app/1245620/ELDEN_RING/»), o "" si no lo lleva. De un paréntesis solo se queda
     lo que dice de qué es («Dune_(novela)») */
  function nombreEn(url) {
    var sitio = /\/maps\/place\/([^\/@?]+)/.exec(url), partes = sitio ? [sitio[1]] : url.replace(/^https?:\/\/[^\/?#]*|[?#].*$/g, "").split("/").filter(Boolean), x;
    if (partes.length < 2 && !sitio) return "";
    for (var i = partes.length - 1; i >= 0; i--) {
      try { x = decodeURIComponent(partes[i]); } catch (e) { continue; }
      if (/^[\da-f]{8}-[\da-f]{4}-/i.test(x)) continue;
      x = x.replace(/\.html?$/, "").replace(/^\d+[.-]/, "").replace(/[-_+\s]+/g, " ").replace(/^(?:libro|ebook|comprar)\s/i, "").replace(/\s\d{5,}$/, "")
        .replace(/\s*\(([^)]*)\)$/, function (todo, y) { return deQue(y, true) ? todo : ""; }).trim();
      if (sitio && x) return x;
      if (!/\p{L}{3}.*\s|\s.*\p{L}{3}|^\p{L}\p{Ll}{2,}$/u.test(x) || deQue(x.replace(/\d+/g, ""), true) || /^(?:list|index|home|detail|title|overview|watch|view|store|product|item|wiki|app|details|episode|reviews?)$/i.test(x)) continue;
      return x;
    }
    return "";
  }
  /* Un título a gritos: «ELDEN RING» se llama «Elden Ring»; si no se conoce, «EL NOMBRE DEL VIENTO», «PATRICK ROTHFUSS» */
  function sinGritar(l, de) {
    return l.split(" | ").map(function (x, i) {
      if (/\p{Ll}/u.test(x) || !/\p{Lu}{2}.*\s.*\p{Lu}{2}/u.test(x)) return x;
      return (!i && MR.sugerencias.seLlama(x)) || (i || de === "videojuegos" ? x.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, function (todo, a, b) { return a + b.toUpperCase(); }) : x[0] + x.slice(1).toLowerCase());
    }).join(" | ");
  }
  /* texto: lo que acompaña al enlace. → { l: cómo se llama la obra ("" si no se sabe), de: su categoría ("" si no se sabe), caben: de cuáles puede ser, en: dónde se ve o se juega } */
  function leerPagina(texto, url) {
    if (MAPAS.test(url)) return { l: texto, de: "comer" };
    if (MR.leerEnlaceLectura(url)) return { l: texto, de: "libros" };
    var marca = marcaDe(url), web = WEBS[marca], suyas = web ? web.de : [], x = sinWeb(texto, marca, !!web), nombre = nombreEn(url), l = x.l || nombre, de = "", caben = suyas, m;
    if (!x.l) {
      if (web && !MR.sugerencias.deQueEs(l).length) l = l.replace(/\s((?:19|20)\d\d)$/, " ($1)");   /* «…/film/dune-2021/» */
      if (suyas[0] === "videojuegos") l = l.replace(/(?:\s(?:pc|mac|steam|ps[345]|xbox|one|series|x|s|switch|nintendo|epic|games|gog|key|europe))+$/i, function (y) { return " (" + y.trim() + ")"; });
      l = l.replace(/^[^(]+?(?=\s\(|$)/, function (y) { return MR.sugerencias.seLlama(y) || y; });   /* («the-bear» es «The Bear») */
    }
    if (x.l && (m = /\s\([^)]*\)$/.exec(nombre)) && l.indexOf("(") < 0) l += m[0];
    /* de qué es: lo que diga su dirección («/film/…», «/es/juegos/…») o, si no, lo que se ha quitado del título («Amazon.es: Libros»), si cabe en esa web */
    var dice = url.replace(/^https?:\/\/[^\/?#]*|[?#].*$/g, "").split("/").map(function (y) { return y === "tv" ? "series" : y === "m" && marca === "rottentomatoes" ? "peliculas" : deQue(y, true); }).find(Boolean) || deQue(x.resto);
    if (suyas.length === 1) de = suyas[0];
    else if (dice === "manga") caben = ["manga", "manhwa"];   /* (muchas webs no los distinguen) */
    else if (dice && (!suyas.length || suyas.indexOf(dice) >= 0)) de = dice;
    else if (x.cortado && /^(?:imdb|filmaffinity)$/.test(marca)) de = "peliculas";   /* (las series lo dicen en el título) */
    if (de === "libros") {   /* la saga y su número, fuera; y el autor, detrás de una barra */
      l = l.replace(/\s*\([^()]*(?:#\s?\d[\d.]*|\s\d{1,2})\)/, "").replace(/^(.+)\s+(?:by|e-?[bB]ook (?:de|by))\s+(?=\p{Lu})/u, "$1 | ").replace(/\s+:\s+([\p{L}'’. -]+), ([\p{L}'’. -]+)$/u, " | $2 $1");
      if ((m = /^(.+)\sde\s(\p{Lu}.*)$/u.exec(l)) && PERSONA.test(m[2]) && MR.sugerencias.deQueEs(m[1]).indexOf("libros") >= 0) l = m[1] + " | " + m[2];
    }
    l = sinGritar(l.replace(/\s+directed by\s+(.+)$/i, " ($1)"), de);
    return { l: l, de: de, caben: de || !caben.length ? null : caben, en: web && l ? web.en : "" };
  }
  /* Una línea que es una frase («Ayer vi Dune en HBO»), sin lo que lleve delante; en un chat, «ayer» es el de aquel día. null si no lo es */
  function frase(linea, sabe) {
    var chat = CHAT.exec(linea), dia = chat && /(\d{1,2}\/\d{1,2}\/\d{2,4})/.exec(chat[0]);
    return MR.frase(linea.replace(CHAT, "").replace(VINETA, ""), sabe || MR.sugerencias.deQueEs, dia ? fecha(dia[1]) : "");
  }
  /* Una cosa y lo que ella misma dice de qué es, con un enlace, un paréntesis o el verbo: «Dune (libro)», «Fallout (la serie)», «He leído Dune».
     → [{ l: la línea sin eso, linea: tal como estaba, dice }]; más de uno si la frase habla de varias («He visto Dune y Alien») */
  function trozo(linea, dice, sabe) {
    var url = MR.primerEnlace(linea, ENLACE), pag = url ? leerPagina(linea.replace(CHAT, "").replace(VINETA, "").replace(ENLACES, " ").trim(), url) : null, suya = pag ? pag.de : "", mas = {};
    var l = (pag ? pag.l : linea).replace(/\s*[(\[]([^()\[\]]{3,40})[)\]]/g, function (todo, x) {
      var de = deQue(x, true), anio = /(?:19|20)\d\d/.exec(x);
      if (!de) return todo;
      suya = de;
      /* (y si además es dónde se ve, en qué se lee o qué se come —«cine», «ebook», «bar»—, se queda para leerlo) */
      return MR.cat(de).campos.some(function (c) { return c.id !== "genero" && /^(?:eleccion|opcion)$/.test(c.tipo) && MR.opcionDe(c, x); }) ? todo : anio ? " (" + anio[0] + ")" : "";
    });
    if (suya) mas = { categoria: suya, suya: true }; else if (pag && pag.caben) mas = { caben: pag.caben };
    if (pag && pag.en) mas.en = pag.en;
    var dicho = url ? null : frase(l, sabe);
    if (dicho) {
      if (!suya && dicho.categoria) mas = { categoria: dicho.categoria, suya: true }; else if (!suya && dicho.caben) mas.caben = dicho.caben;
      if (dicho.estado) { mas.estado = dicho.estado; mas.suyo = true; }
      if (dicho.recomendado) mas.recomendado = dicho.recomendado;
      mas.frase = dicho;
    }
    dice = Object.assign({}, dice, mas);
    if (dicho) return dicho.titulos.map(function (x) { return { l: [x].concat(dicho.piezas).join(" | "), linea: dicho.titulos[1] ? x : linea, dice: dice }; });
    return [{ l: url ? (l + " " + url).trim() : l, linea: linea, dice: dice }];
  }
  function juntos(listas) { return [].concat.apply([], listas); }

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

  /* El enlace de una línea, en su campo: el del mapa, el de donde se lee o, si la página no es de las que hablan de una obra, escrito en la
     opinión, que no se pierda. → el título, si solo lo dice él */
  function ponerEnlace(f, url, titulo) {
    var web = WEBS[marcaDe(url)], lee = MR.leerEnlaceLectura(url), lectura = MR.cat(f.categoria).campos.find(function (c) { return c.lectura; }), punto;
    if (f.categoria === "comer" && MAPAS.test(url)) {
      f.det.mapa = url;
      if ((punto = MR.leerPunto(url))) f.det.punto = punto.punto;
    } else if (lectura && (!web || web.lee) && /^https:/i.test(url)) {
      f.det[lectura.id] = url;
      if (lee && f.categoria === "libros") {
        f.det.formato = "online";
        if (lee.capitulo) { f.estado = "en_curso"; f.det.voy = { n: lee.capitulo, u: "capitulo" }; }
      }
    } else if (!web || !(titulo || nombreEn(url))) f.opinion = url;
    return !titulo && lee ? lee.titulo : "";
  }

  /* Una línea → su ficha, o null si no dice nada. dice: { categoria, estado, fecha, recomendado } (lo elegido y lo de su cabecera);
     suelto: qué es el número con el que acaban casi todas ("nota", "capitulo" o "anio"), si es que acaban así. */
  function deLinea(l, dice, suelto) {
    var url = MR.primerEnlace(l, ENLACE), hecho = false, porHacer = false, m, i;
    l = l.replace(CHAT, "").replace(ENLACES, " ").trim().replace(VINETA, "").replace(/\t/g, " | ");
    if (POR_HACER.test(l)) { porHacer = true; l = l.replace(POR_HACER, ""); }
    if (HECHA.test(l) || /^~{1,2}[^~]+~/.test(l)) { hecho = true; l = l.replace(new RegExp(HECHA.source, "g"), " ").trim(); }   /* (también lo tachado) */
    l = limpiar(l.replace(VINETA, "").replace(/(^|\s)[*_~]{1,3}(?=\S)/g, "$1").replace(/([^\s*_~])[*_~]{1,3}(?=[\s.,:;)]|$)/g, "$1"));
    var f = MR.fichaNueva(dice.categoria), cat = MR.cat(f.categoria);
    f.estado = "pendiente"; f.inicio = null; f.fin = null; f.recomendado = dice.recomendado || "";
    var dicho = dice.frase || {}, cuando = dice.estado !== "pendiente" && dicho.cuando;
    if (dicho.con) f.con = dicho.con.slice();
    if (dicho.opinion) f.opinion = dicho.opinion;
    if (dicho.pedido) f.det.pedido = dicho.pedido;
    if (dicho.gasto && campo("gasto")) f.det.gasto = dicho.gasto; else if (dicho.costo) f.opinion = [dicho.costo, f.opinion].filter(Boolean).join(". ");
    if (cuando) { f.fin = cuando[1]; if (cuando[0] !== cuando[1]) f.inicio = cuando[0]; }
    if (url) l = ponerEnlace(f, url, l) || l || nombreEn(url) || url.replace(/^https?:\/\/(?:www\.)?|\/$/g, "");
    var entera = l, avanza = f.estado === "en_curso", temporadas = 0, dichas = "";
    var lleva = cat.campos.find(function (c) { return c.tipo === "progreso" || c.progreso; }), unidades = lleva ? lleva.unidades || [lleva.progreso] : [];

    function campo(id) { return cat.campos.some(function (c) { return c.id === id; }); }
    function sacar(re, hacer) {   /* quita de la línea lo que casa con «re», si «hacer» lo da por bueno */
      var x = re.exec(l);
      if (!x || hacer(x) === false) return;
      l = limpiar(l.slice(0, x.index) + " " + l.slice(x.index + x[0].length));
    }
    function conocido(x) { return MR.sugerencias.deQueEs(x).indexOf(cat.id) >= 0; }   /* «Mob Psycho 100» se llama así */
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
    /* «(PS5)», «Disney Plus», «Terror, Drama»: las opciones de algún campo de la categoría */
    function opciones(x) {
      return cat.campos.some(function (c) {
        if (c.tipo !== "eleccion" && c.tipo !== "opcion") return false;
        var suyas = (c.varias ? x.split(/\s*[,\/]\s*/) : [x]).map(function (y) { return MR.opcionDe(c, y); });
        if (!suyas.every(Boolean)) return false;
        if (c.varias) f.det[c.id] = suyas.concat(f.det[c.id] || []); else f.det[c.id] = f.det[c.id] || suyas[0];   /* («PS5/PC»: la primera) */
        return true;
      });
    }
    /* …y sin nada que la separe */
    function alFinal() {
      var ps = l.split(" ");
      for (var n = Math.min(5, ps.length - 1); n > 0; n--) {
        var fin = ps.slice(-n).join(" "), antes = ps.slice(0, -n).join(" ");
        if (LUGAR.test(fin) && (SEGURO.test(fin) || (CASI.test(fin) && / /.test(antes)) || (!NUNCA.test(fin) && conocido(antes))) && !/^(?:de|del|of|y|i|and|&|the|la|el)$/.test(ps[ps.length - n - 1]) && cat.campos.some(function (c) { return /^(?:donde|plataforma|formato)$/.test(c.id) && MR.opcionDe(c, fin); }) && opciones(fin)) { l = antes; return true; }
      }
      return false;
    }
    /* ¿Se entiende lo que acompaña al título? por: "(" (iba entre paréntesis; "(," si con otras cosas), "," o "-" (cualquier otro separador) */
    function entender(x, por) {
      var n;
      if ((por !== "," || cat.id !== "comer") && /^\d{1,2}(?:[.,]\d{1,2})?$/.test(x) && suelto !== "capitulo" && ponerNota(numero(x))) return true;
      if (/^(?:19|20)\d\d$/.test(x) && suelto !== "capitulo") return ponerAnio(x);
      if (/^\d{1,5}$/.test(x) && unidades.indexOf("capitulo") >= 0) return ponerAvance("capitulo", +x);
      if (ponerFecha(fecha(x)) || opciones(x)) return true;
      if ((n = RECOMIENDA.exec(x))) { f.recomendado = n[1].trim(); return true; }
      var varias = x.split(/\s+/).length;
      if (campo("autor") && por[0] === "(" && EDITORIAL.test(x)) return true;
      if (campo("autor") || (campo("director") && por[0] === "(")) {
        if (!PERSONA.test(x) || DE_UNA_SAGA.test(x) || varias < (cat.id === "libros" && !/,/.test(por) ? 1 : 2)) return false;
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
    /* Varias cosas en el mismo paréntesis («Netflix, 2017», «Denis Villeneuve, 2021»): o se entienden todas o no se toca */
    function entenderVarias(x) {
      var partes = x.split(/\s*[,;\/|·]\s*/), antes = MR.clonar(f), quien = campo("autor") ? "autor" : "director", quienes = [];
      if (partes.length > 1 && partes.every(function (y) {
        if (campo("autor") && /^\d{1,3}$/.test(y)) return false;   /* («Mistborn, 1»: el número de la saga) */
        delete f.det[quien];
        return entender(y, "(,") && (!f.det[quien] || quienes.push(f.det[quien]));
      })) { if (quienes.length) f.det[quien] = quienes.join(", "); return true; }
      f = antes;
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
    if (cat.id === "videojuegos") sacar(/[\s(,-]1\d\d\s?%/, function () { f.det.completo = true; hecho = !porHacer; });
    if (campo("temporadas")) sacar(/(?:^|[\s(,-])(\d{1,2})\s+temporad(?:as?|es)(?!\p{L})/iu, function (x) { temporadas = +x[1]; dichas = x[0].replace(/^[\s(,-]+/, ""); });
    if (campo("precio")) sacar(/(?:^|[\s(,-])(€{1,4})(?!\S)/, function (x) { return opciones(x[1]); });
    unidades.forEach(function (u) { sacar(AVANCE[u], function (x) { return ponerAvance(u, numero(x[1]), x[2] && +x[2]); }); });
    if (unidades.length > 1 || (lleva && lleva.totales)) sacar(new RegExp(D + "(\\d{1,5})\\s*\\/\\s*(\\d{1,5})" + NO_SIGUE, "u"), function (x) { return +x[1] <= +x[2] && ponerAvance(cat.id === "libros" ? "pagina" : "capitulo", +x[1], +x[2]); });
    /* 2. lo que acompaña al título, de atrás hacia delante, mientras se entienda */
    if (suelto && cat.id !== "viajes" && !conocido(l) && (m = SUELTO.exec(l)) && entender(m[2], "-")) l = m[1];
    while (((m = ACOMPANA.exec(l)) && !(NUNCA.test(m[5] || "") && l[m[3].length] === ":") && (entender((m[2] || m[5]).trim(), m[2] ? "(" : m[4] || "-") || (m[2] && entenderVarias(m[2]))) && (l = limpiar(m[1] || m[3]))) || (!conocido(l) && alFinal()));
    /* (un viaje se suele llamar así, «Roma 2019»: el año se entiende y también se queda en el título) */
    if (cat.id === "viajes" && (m = /\s((?:19|20)\d\d)$/.exec(l))) ponerAnio(m[1]);
    if (dice.en && !f.det.donde && !f.det.plataforma) opciones(dice.en);
    /* 3. el título: sin comillas ni punto final, y con mayúscula */
    if (!/[\p{L}\p{N}]/u.test(l) || /^(?:el|la|els|les|los|las)$/i.test(l)) l = limpiar(entera);   /* («El episodio 3») */
    l = l.replace(/^["“«‘'](.+)["”»’']$/, "$1").replace(/([^.\s]{3})\.$/, "$1");
    if (/^\p{Ll}[\p{Ll}\d'’-]*(?:[\s:,!?]|$)/u.test(l)) l = l.charAt(0).toUpperCase() + l.slice(1);
    if (!/[\p{L}\p{N}]/u.test(l) || /^etc(?:[èé]tera)?[.…]*$/i.test(l)) return null;
    f.titulo = l.slice(0, 200);
    if (url && !MR.sonSitios(cat.id)) f.titulo = MR.tituloAqui(cat.id, l, f.det.estreno || f.det.autor) || f.titulo;   /* (una página la llama como quiere) */
    if (cat.id === "viajes" && !f.det.pais) f.det.pais = MR.nombrePais(l.replace(/\s(?:19|20)\d\d$/, ""));   /* «Japón», sin más */
    /* 4. el estado: el de la lista, salvo que la línea diga otra cosa */
    var e = hecho ? "terminado" : porHacer ? "pendiente" : dice.estado;
    if (e === "pendiente" && !porHacer) e = f.nota !== null || f.fin ? "terminado" : avanza ? "en_curso" : e;
    f.estado = MR.estadoCompatible(cat, e);
    if (dice.fecha && !f.fin && f.estado === "terminado") f.fin = dice.fecha;
    if (temporadas && (f.estado === "terminado" || (dice.frase && f.estado === "en_curso"))) f.det.temporadas = temporadas; else if (dichas) f.opinion = dichas;
    /* lo que ese estado no guarda no se pierde: una fecha en lo que está en curso es la de inicio; en lo pendiente, va escrito */
    if (f.estado === "en_curso" || f.estado === "al_dia") { f.inicio = f.fin; f.fin = null; }
    if (dicho.veredicto && f.estado !== "pendiente") f = MR.conVeredicto(f, dicho.veredicto);
    if (f.estado === "pendiente") f.opinion = [f.nota === null ? "" : "★ " + MR.fmtNota(f.nota), f.fin ? MR.fmtFecha(f.fin) : "", f.opinion].filter(Boolean).join(" · ");
    return MR.prepararFicha(f);
  }

  /* El texto, en trozos: cada cosa con lo que dice de ella su cabecera. Una sola línea con varias cosas («Dune, Alien, Matrix y Origen») se
     parte. (sabe: de qué es un título, si se conoce). Una lista ya partida, [línea…], se deja como está. */
  function trocear(texto, categoria, estado, sabe) {
    if (Array.isArray(texto)) return juntos(texto.map(function (x) { return trozo(x, { categoria: categoria, estado: estado }, sabe); }));
    var lineas = String(texto || "").split(/[\r\n]+/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, TOPE);
    var r = [], dice = { categoria: categoria, estado: estado };
    function apuntar(c) {   /* una categoría nueva empieza de cero; un estado sigue en la que estaba (y «Leídos», detrás de «Pelis», ya no dice que lo sean) */
      if (c.categoria || c.estado || c.fecha) dice = { categoria: c.categoria || dice.categoria, suya: !!c.categoria || (!!dice.suya && (!c.caben || c.caben.indexOf(dice.categoria) >= 0)),
        caben: c.categoria ? null : c.caben || dice.caben,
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
      if ((c || (lineas.length === 1 && !frase(l, sabe))) && !ENLACE.test(l)) {
        var seguida = l.replace(/[,;\s]+etc[.…]*$|\s*(?:\.{3}|…)$/i, ""), acaba = seguida !== l;   /* (si acaba en «etc.», es una lista aunque sea corta) */
        partes = [[/\s*[•▪►➤]\s*/, 2], [/\s*;\s*/, 2], [/\s*,\s*/, /libros|comer|viajes/.test(dice.categoria) ? 4 : c || acaba ? 2 : 3]].map(function (x) {
          var y = seguida.split(x[0]).filter(Boolean), varios = !!sabe && y.filter(function (z) { return sabe(z).length; }).length > 1;   /* («Dune, Drácula» son dos libros) */
          return y.length < (varios ? 2 : x[1]) || (y.length < 3 && !varios && !y.every(function (z) { return /\p{L}/u.test(z); })) ? null : y.length < 3 && !c && !acaba ? y : y.concat(y.pop().split(/\s+(?:y|i|e)\s+(.+)/).filter(Boolean));
        }).find(Boolean);
      }
      (partes || [l]).forEach(function (x) { r.push({ l: x, dice: dice }); });
    });
    return juntos(r.map(function (x) { return trozo(x.l, x.dice, sabe); }));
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
      .concat(f.inicio ? t("Desde {fecha}", { fecha: MR.fmtFecha(f.inicio) }) : "", pr && pr.n !== null ? MR.textoProgreso(pr) : "", d.temporadas ? MR.plural(d.temporadas, "temporada", "temporadas") : "", d.completo ? t("Completado al 100 %") : "", f.favorito ? t("Favorito") : "", f.con.length ? t("con {personas}", { personas: f.con.join(", ") }) : "", f.recomendado ? t("Recomendado por {quien}", { quien: f.recomendado }) : "",
        d.mapa || d.enlace || /^https?:/.test(f.opinion) ? t("con enlace") : f.opinion).filter(Boolean).join(" · ");
  }
  MR.loEntendido = entendido;
  /* De qué puede ser una línea por su título: sus categorías, de donde más lo es a donde menos. f: como se ha leído. El título puede llevar aún
     detrás lo que ahí no se entiende («Hollow Knight (Switch)», «One Piece 1100»): se mira si empieza por uno conocido y, si se lee como de
     esa categoría, si se queda en él, o en él con un número o un subtítulo («Far Cry 6»). */
  function deQueEs(x, f, sabe) {
    var ps = MR.claveTitulo(f.titulo).split(" ").slice(0, 14), son = [], justas = [];
    for (var n = ps.length; n && !son.length; n--) son = sabe(ps.slice(0, n).join(" "));
    son = son.filter(function (c) {
      var g = c === f.categoria ? f : deLinea(x.l, Object.assign({}, x.dice, { categoria: c }), ""), t = !g ? [""] : x.dice.frase ? g.titulo.split(" | ") : [g.titulo];
      var es = [/$/, /\s+(?:\d{1,4}(?:[.,]\d)?|[IVX]+)$/, /\s*:.*$/].some(function (sin) { return sabe(t[0].replace(sin, "")).indexOf(c) >= 0; });
      if (es && t.length < 2) justas.push(c);   /* (de una frase, donde no sobra nada: «The Last of Us en HBO» es la serie) */
      return es;
    });
    return justas.length ? justas : son;
  }
  /* …y lo que no se conoce, por dónde se ve, se juega o se lee: «Una cosa (PS5)», «Una cosa en Netflix». null si no lo dice */
  function porDonde(x) {
    return [["videojuegos"], ["series", "peliculas"], ["libros"]].find(function (son) { var g = deLinea(x.l, Object.assign({}, x.dice, { categoria: son[0] }), ""); return !!g && !!(g.det.plataforma || g.det.formato); }) || null;
  }
  /* En una lista que es casi toda de una categoría, lo que solo se conoce de otra puede ser también de esa: el libro de una película, la
     película de un libro, el anime de un manga */
  var TAMBIEN = { libros: ["peliculas", "series"], peliculas: ["libros"], series: ["libros", "manga", "manhwa"] };
  /* Un sitio no se conoce por el nombre: un restaurante se puede llamar «Origen» */
  MR.sonSitios = function (categoria) { return categoria === "comer" || categoria === "viajes"; };
  /* texto: la lista, o [línea…] si cada una es una cosa y nada más.
     → [{ linea, clave, ficha, sub, suya, suyo, movida, puesta }], en el orden de la lista. suya, suyo: la categoría y el estado los dice la
     propia lista, no lo que se ha elegido. puestas: { línea: categoría }, las que se han elegido una a una (puesta).
     como: de qué son las cosas de las que la lista no lo dice.
       "todo" (o nada): de «categoria».
       "resto": lo que se sabe de qué es, de eso (movida); lo demás, de «categoria».
       "adivina": igual, pero lo demás, de lo que sean más de las que se saben, si hay para decirlo: dos, o una de cada tres.
     Con ella van «categoria», la que ha quedado para lo demás, y «otras», cuántas son o serían de otra. */
  MR.leerLista = function (texto, categoria, estado, como, puestas) {
    var mias = null, trozos = trocear(texto, categoria, estado, como && sabe), fichas, cambia = false, otras = 0, todas = {}, primeras = {};
    /* de qué es un título: de lo que es el conocido o, si no lo es, de lo que lo tienes tú apuntado */
    function sabe(titulo) {
      var son = MR.sugerencias.deQueEs(titulo);
      if (son.length) return son;
      if (!mias) { mias = {}; MR.store.activas().forEach(function (f) { var k = MR.claveObra(f.titulo); if (!f.ejemplo && MR.entendida(f)) mias[k] = (mias[k] || []).concat(f.categoria); }); }
      return mias[MR.claveObra(titulo)] || son;
    }
    function leer() { var suelto = numerosSueltos(trozos); fichas = trozos.map(function (x) { return deLinea(x.l, x.dice, suelto[x.dice.categoria]); }); }
    if (puestas) trozos.forEach(function (x) { x.puesta = !!puestas[x.linea]; if (x.puesta) x.dice = Object.assign({}, x.dice, { categoria: puestas[x.linea], suya: true }); });
    leer();
    var libres = !como ? [] : trozos.map(function (x, i) {
      if (x.dice.suya || !fichas[i] || fichas[i].categoria !== x.dice.categoria) return null;   /* (lo dice su cabecera, ella misma o su enlace) */
      var caben = x.dice.caben, son = deQueEs(x, fichas[i], sabe).filter(function (c) { return !caben || caben.indexOf(c) >= 0; });
      if (!son.length && !MR.sonSitios(categoria)) { var ahi = porDonde(x) || [], de = caben ? caben.filter(function (c) { return ahi.indexOf(c) >= 0; }) : ahi; if (de.length) caben = de; }
      x.son = son.length ? son : caben || [];
      return { x: x, son: x.son, conocida: son.length > 0 };
    }).filter(Boolean);
    var sabidas = libres.filter(function (y) { return y.son.length; });
    sabidas.forEach(function (y) { primeras[y.son[0]] = (primeras[y.son[0]] || 0) + 1; y.son.forEach(function (c) { todas[c] = (todas[c] || 0) + 1; }); });
    function casiTodas(c) { return todas[c] >= sabidas.length * 0.75; }
    function mas(de) { return Object.keys(de).reduce(function (a, c) { return de[c] > (de[a] || 0) ? c : a; }, categoria); }
    /* (con sitios o viajes, al menos la mitad; y si las que se saben son de varias, lo demás sí serán sitios) */
    var sitios = MR.sonSitios(categoria), bastan = sabidas.length >= (sitios ? libres.length / 2 : Math.min(2, libres.length / 3));
    if (como === "adivina" && bastan && !casiTodas(categoria)) categoria = casiTodas(mas(todas)) ? mas(todas) : sitios ? categoria : mas(primeras);
    var deUna = casiTodas(categoria), reparte = como === "resto" || (como === "adivina" && (bastan || !sitios));
    libres.forEach(function (y) {
      /* (lo que puede ser de varias, «One Piece», de donde más lo es, menos en una lista que es casi toda de otra de ellas) */
      var caben = y.x.dice.caben, queda = y.son.indexOf(categoria) >= 0 ? deUna || !y.conocida : deUna && !caben && (TAMBIEN[categoria] || []).indexOf(y.son[0]) >= 0;
      var otra = y.son.length > 0 && y.son[0] !== categoria && !queda, c = otra && reparte ? y.son[0] : categoria;
      if (otra) otras++;
      if (c !== y.x.dice.categoria) { y.x.dice = Object.assign({}, y.x.dice, { categoria: c }); cambia = true; }
      y.x.movida = c !== categoria;
    });
    if (cambia) leer();
    var r = trozos.map(function (x, i) {
      var f = fichas[i], sobra = f && x.dice.frase ? f.titulo.split(" | ") : [];
      if (sobra.length > 1) { f.titulo = sobra.shift(); f.opinion = [f.opinion].concat(sobra.map(function (y) { return y.charAt(0).toUpperCase() + y.slice(1); })).filter(Boolean).join(". "); }   /* (de una frase, lo que ahí no se entiende es un comentario) */
      if (f && x.dice.frase) f.titulo = MR.sugerencias.conSuTitulo(f.categoria, f.titulo) || f.titulo;   /* («Dune 2» es «Dune: Parte Dos» si es la película, y «El mesías de Dune» si es el libro) */
      return f && { linea: x.linea, suya: !!x.dice.suya || f.categoria !== x.dice.categoria, suyo: !!x.dice.suyo || MARCADA.test(x.l), movida: !!x.movida, puesta: !!x.puesta,
        clave: [f.categoria, MR.claveTitulo(f.titulo), f.det.estreno || f.det.ciudad || (f.categoria === "viajes" && MR.anioDe(f.fin)) || ""].join("|"), ficha: f, sub: entendido(f), son: x.son || [], frase: x.dice.frase || null };
    }).filter(Boolean);
    r.categoria = categoria; r.otras = otras;
    return r;
  };

  /* ---------------- Lo que comparte otra app: { titulo, texto, enlace }, todo opcional ---------------- */
  /* Si es una lista y no una página o un sitio (ningún enlace, o varios, y dos líneas o más o una frase que habla de varias cosas), su texto; si no, "" */
  MR.listaCompartida = function (o) {
    var texto = typeof o.texto === "string" ? o.texto.trim() : "", titulo = typeof o.titulo === "string" ? o.titulo.trim() : "";
    var cosas = texto.split(/[\r\n]+/).filter(function (l) { return l.replace(ENLACES, "").trim(); }).length, solos = (texto.match(/^\s*https?:/gim) || []).length;
    var enlaces = ([texto, titulo, o.enlace || ""].join(" ").match(ENLACES) || []).filter(function (e, i, l) { return l.indexOf(e) === i; });
    if (enlaces.length === 1 || (Math.max(cosas, solos) < 2 && !((MR.leerTitulo(texto || titulo, "videojuegos") || { titulos: [] }).titulos.length > 1))) return "";
    return !texto ? titulo : (titulo && texto.indexOf(titulo) !== 0 ? titulo + ":\n" : "") + texto;
  };
  /* Una cosa → su ficha, a medio rellenar, o null si no hay nada aprovechable. categoria: de qué es, si no se sabe: la última que se usó. */
  MR.fichaCompartida = function (o, categoria) {
    var textos = [o.titulo, o.texto, o.enlace].map(function (x) { return typeof x === "string" ? x.trim().slice(0, 3000) : ""; });
    var url = [textos[2], textos[1], textos[0]].map(function (x) { return MR.primerEnlace(x, ENLACE); }).find(Boolean) || "", lineas = [], l;
    (textos[0] + "\n" + textos[1]).replace(ENLACES, "\n").split(/[\r\n]+/).forEach(function (x) { x = x.trim().slice(0, 300); if (limpiar(x) && lineas.indexOf(x) < 0) lineas.push(x); });
    l = lineas[0] || "";
    if (!l && !url) return null;
    if (MAPAS.test(url)) l = [l, lineas.slice(1).find(function (x) { return CALLE.test(x); })].filter(Boolean).join(" | ");
    else if (MR.leerEnlaceLectura(url)) l = "";   /* (lo dice mejor la dirección) */
    else if (url) l = lineas.find(function (x) { return leerPagina(x, url).l; }) || "";
    if (!url) {
      categoria = MR.queSera(l, categoria);
      /* (una frase se queda en el título: el formulario la pone en su sitio, lo dice y se puede deshacer) */
      var y = MR.leerTitulo(l, categoria, true);
      if (y && y.titulos.length < 2) return Object.assign(MR.alCambiarEstado(MR.fichaNueva(y.ficha.categoria), "pendiente"), { titulo: l });
    }
    var x = MR.leerLista([(l + " " + url).trim()], categoria, "pendiente", "adivina")[0], f = x && x.ficha;
    if (!f || !url) return f || null;
    if (!l && !f.det.enlace && !nombreEn(url)) f.titulo = "";
    if (f.categoria !== "comer" && !MR.leerEnlaceLectura(url)) {   /* (la nota y la fecha que diga una página no son las tuyas) */
      f.estado = "pendiente"; f.nota = null; f.fin = null; f.favorito = false; delete f.det.voy;
    }
    return f;
  };
  /* De qué es un título, o una frase, si nadie lo ha dicho. categoria: la última que se usó, que vale si puede ser de ella tanto como de otra
     («Dune» no es, de entrada, la serie); si ya lo tienes apuntado, de lo que lo tienes. */
  MR.queSera = function (texto, categoria) {
    var x = MR.leerLista([texto], categoria, "pendiente", "adivina")[0];
    if (!x || x.son.length < 2) return x ? x.ficha.categoria : categoria;
    var mias = MR.store.activas().filter(function (f) { return !f.ejemplo; }), c = x.ficha.categoria;
    var tengo = x.son.filter(function (y) { return MR.mismoTitulo(mias, x.ficha.titulo, y).length > 0; }), pueden = tengo.length ? tengo : MR.sugerencias.deQueEs(x.ficha.titulo, true).filter(function (y) { return x.son.indexOf(y) >= 0; });
    return !pueden.length || pueden.indexOf(c) >= 0 ? c : pueden[0];
  };
  /* Lo que dice el título del formulario, si es algo más que un título: una frase («Ayer vi Dune en HBO, un 9») o una línea de lista («The Bear
     T2 E5»); esta, con un título conocido delante («50/50 Heroes» no es la página 50 de «Heroes») y sin lo que puede ser un subtítulo («Dune:
     House Atreides», «Babel (1)», «Physical: 100»).
     elegida: esa categoría la has elegido tú; y si es "tocada", para ese título: es de eso, aunque sea más conocido de otra cosa.
     → null, o { texto, titulos (más de uno si habla de varias cosas), ficha, frase, linea: lo entendido, para enseñarlo } */
  MR.leerTitulo = function (texto, categoria, elegida) {
    if (!/\s/.test(String(texto || "").trim()) || ENLACE.test(texto)) return null;
    if (!elegida) categoria = MR.queSera(texto, categoria);
    function conocido(y) { return MR.sugerencias.deQueEs(y.ficha.titulo).length > 0; }
    var r = MR.leerLista([texto], categoria, "pendiente", "adivina", elegida === "tocada" ? { [texto.trim()]: categoria } : null), x = r[0];
    if (!x) return null;
    if (!x.frase) {
      var varias = /,.*,/.test(texto) ? MR.leerLista(texto, categoria, "pendiente", "adivina") : [];
      if (varias.length > 1 && varias.every(conocido)) r = varias;
      else if (!conocido(x) || MR.claveTitulo(texto).indexOf(MR.claveTitulo(x.ficha.titulo)) !== 0 || /: ?\d+$/.test(texto) || x.ficha.opinion || x.ficha.det.autor || MR.sonSitios(x.ficha.categoria) || (x.ficha.nota !== null && !/\/ ?10|[★⭐]/.test(texto)) || MR.claveTitulo(x.ficha.titulo) === MR.claveTitulo(texto)) return null;
    }
    var f = x.ficha, estado = x.frase ? x.frase.estado : f.estado === "pendiente" ? "" : f.estado;
    return { texto: texto, titulos: r.map(function (y) { return y.ficha.titulo; }), ficha: f, frase: x.frase, estado: estado,
      linea: [t(MR.cat(f.categoria).singular), estado && MR.nombreEstado(f.categoria, f.estado), f.fin && MR.fmtFecha(f.fin), x.sub, f.nota !== null ? "★ " + MR.fmtNota(f.nota) : f.veredicto && MR.nombreVeredicto(MR.veredicto(f.veredicto), f.estado)].filter(Boolean).join(" · ") };
  };
  /* …y la ficha con cada cosa en su sitio. Lo que no dice se queda como estaba. */
  MR.conLeido = function (f, x) {
    var y = x.ficha, dicho = x.frase || {}, r = Object.assign(MR.clonar(f), { categoria: y.categoria, titulo: y.titulo, det: Object.assign({}, f.det, y.det) });
    if (y.inicio || y.fin) { r.inicio = y.inicio; r.fin = y.fin; }
    r = MR.alCambiarEstado(r, x.estado ? y.estado : MR.estadoCompatible(MR.cat(y.categoria), f.estado));
    if (dicho.sinFecha) r.inicio = r.fin = null;
    if (y.nota !== null || y.veredicto) { r.nota = y.nota; r.veredicto = y.veredicto; r.veredictoManual = y.veredictoManual; }
    y.con.forEach(function (z) { if (r.con.indexOf(z) < 0) r.con.push(z); });
    if (y.recomendado) r.recomendado = y.recomendado;
    if (y.favorito) r.favorito = true;
    r.opinion = [f.opinion, y.opinion].filter(Boolean).join(". ");
    return r;
  };
  /* Una ficha con lo que dice el enlace que hay en un texto, o null si no lo hay: cómo se llama, de qué es y lo que tenga vacío. Sigue en su
     estado, si el enlace no dice por dónde vas. */
  MR.conEnlace = function (f, texto) {
    var x = ENLACE.test(texto) && MR.fichaCompartida({ texto: texto }, f.categoria);
    return x ? MR.alCambiarEstado(Object.assign({}, f, { categoria: x.categoria, titulo: x.titulo, opinion: f.opinion || x.opinion, det: Object.assign({}, x.det, f.det) }),
      x.estado === "en_curso" ? x.estado : MR.estadoCompatible(MR.cat(x.categoria), f.estado)) : null;
  };
})();
