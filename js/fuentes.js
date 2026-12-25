/* Sugerencias al escribir un título: dónde se busca según la categoría y cómo se pasa lo encontrado
   a los campos de la ficha. Ninguna fuente pide clave ni cuenta. Lo único que sale de la web es el
   texto del título (y, al elegir una sugerencia, la petición de su imagen).

     libros        Open Library + MangaBaka (novelas web y ligeras)
     manga, manhwa AniList
     series        TVmaze
     películas     Wikipedia (en tu idioma y en inglés, de donde sale el cartel)
     videojuegos   Wikipedia en inglés (la carátula: Steam, Wikipedia y Twitch, por ese orden)

   Si al elegir una sugerencia ninguna de sus imágenes sirve de portada (no hay, no carga o no es vertical),
   se pregunta por su título a otras fuentes: la tienda de Microsoft y CheapShark (que dice qué juego es en Steam)
   para los videojuegos, y Apple Books para los libros. Lo mismo al pulsar «Buscar una portada». Y si Wikipedia u
   Open Library no contestan, los juegos y los libros se buscan en esas dos tiendas. */
(function () {
  var MR = window.MR, t = MR.t;

  var MIN = 3;              /* letras a partir de las que se busca (ver «basta») */
  var ESPERA_MAX = 9000;    /* lo que se espera a las fuentes, en ms */
  var TOPE = 5;             /* sugerencias que se enseñan */
  var pausas = {};          /* fuente → hasta cuándo no se le pregunta (si pide ir más despacio) */
  var memoria = new Map();  /* búsquedas ya hechas en esta visita */
  var memoriaOtras = new Map();  /* y lo que se propuso de otra categoría con cada una */
  var enteras = new Map();  /* títulos conocidos ya preguntados en esta visita, para no repetirlo con cada letra */

  /* ---------- piezas comunes ---------- */
  function pedir(fuente, url, opciones, senal) {
    if (pausas[fuente] && pausas[fuente] > Date.now()) return Promise.reject(new Error(fuente + " en pausa"));
    var o = Object.assign({ signal: senal, referrerPolicy: "no-referrer", credentials: "omit" }, opciones || {});
    return fetch(url, o).catch(function (e) {
      /* No ha llegado respuesta (o el navegador no deja leerla, que es como llega a veces un «vas demasiado deprisa»):
         se deja a esa fuente tranquila unos segundos en vez de insistir con cada letra. */
      if (!e || e.name !== "AbortError") pausas[fuente] = Date.now() + 15000;
      throw e;
    }).then(function (r) {
      if (r.status === 429 || r.status === 503 || r.status === 403) {   /* (Apple lo dice con un 403) */
        var s = parseInt(r.headers.get("Retry-After"), 10);
        pausas[fuente] = Date.now() + Math.min(Math.max(isNaN(s) ? 30 : s, 5), 300) * 1000;
      }
      if (!r.ok) throw new Error(fuente + " " + r.status);
      return r.json();
    });
  }
  function consulta(pares) {
    return Object.keys(pares).map(function (k) { return encodeURIComponent(k) + "=" + encodeURIComponent(pares[k]); }).join("&");
  }
  function palabras(s) { return MR.claveTitulo(s).split(" ").filter(Boolean); }
  /* AniList y la tienda de Microsoft no encuentran nada si la pregunta lleva tildes o diéresis («Pokémon», «Nausicaä», «Röki»), aunque
     el título las lleve, ni con el apóstrofo curvo que ponen los móviles («Boy’s Abyss», «Don’t Starve»): a esas se les pregunta sin
     tildes y con el apóstrofo recto. */
  function sinAdornos(x) { return String(x).normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").replace(/[’‘ʼ`´]/g, "'"); }
  /* Cuánto se parece un título a lo escrito: 0 es igual, 1 empieza igual (con el artículo o sin él: «padri», «El Padrino»), 2 tiene
     todas las palabras, 3 nada de eso. «Assassin's Creed» se escribe también «assassins creed» y «assassin creed»: valen los dos.
     (Un título interminable que las lleva sueltas, como el de un bando de 1701 con sesenta palabras, no cuenta como parecido.) */
  var LARGO = 20;
  var ARTICULO = /^(?:the|an?|el|la|lo|los|las|els?|les|l|una?) (?=.)/;
  function empieza(a, b) { return b.indexOf(a) === 0 || b.replace(ARTICULO, "").indexOf(a) === 0; }
  function parecido(texto, titulo) {
    var sinS = MR.sinPosesivo(titulo), n = parecidoCon(texto, titulo);
    return n && sinS !== String(titulo || "") ? Math.min(n, parecidoCon(texto, sinS)) : n;
  }
  /* Quien escribe «final fantasy 7» busca «Final Fantasy VII», y con «rocky 2», «Rocky II»: una cifra romana que no es la primera
     palabra vale también por su número (de II a XX; la «I» suelta no, que es una palabra). Y el número con letras: «8 apellidos
     vascos» es «Ocho apellidos vascos» (MR.conCifras). */
  var conCifras = MR.conCifras;
  /* Lo escrito todo junto (MR.todoJunto): «spiderman» es «Spider-Man», y «onepiece», «One Piece»; con el artículo del título o sin él
     («lastofus»). → 0 es igual, 1 empieza así, 3 nada de eso. (pb: las palabras del título) */
  function pegado(a, pb) { return Math.min(MR.todoJunto(a, pb), ARTICULO.test(pb.join(" ")) ? MR.todoJunto(a, pb.slice(1)) : 3); }
  /* «law and order» es «Law & Order», y «rick y morty», «Rick and Morty» (MR.sinY): entre dos palabras la «y» no cuenta, y «versus»
     o «v» es «vs» («Ford v Ferrari»). */
  var sinY = MR.sinY;
  function parecidoCon(texto, titulo) {
    var pa = palabras(texto), pb = palabras(titulo), n = parecidas(pa, pb);
    if (!n) return 0;
    if (pa.length === 1) n = Math.min(n, pegado(pa[0], pb));
    if (!n) return 0;
    var ya = sinY(pa, true), yb = sinY(pb);
    if (ya.join(" ") !== pa.join(" ") || yb.join(" ") !== pb.join(" ")) n = Math.min(n, parecidas(ya, yb));
    if (!n) return 0;
    var ca = conCifras(pa), cb = conCifras(pb);
    return ca.join(" ") === pa.join(" ") && cb.join(" ") === pb.join(" ") ? n : Math.min(n, parecidas(ca, cb));
  }
  function parecidas(pa, pb) {
    if (!pa.length || !pb.length) return 3;
    var a = pa.join(" "), b = pb.join(" ");
    if (a === b) return 0;
    /* (entero, también con el artículo de más: «el camino de los reyes» es «Camino de los reyes») */
    if (empieza(a, b) || a.replace(ARTICULO, "") === b) return 1;
    var todas = pa.every(function (w, i) {
      return pb.some(function (x) { return i === pa.length - 1 ? x.indexOf(w) === 0 : x === w; });
    });
    return todas && pb.length <= LARGO ? 2 : 3;
  }
  /* ¿Empieza el título por lo escrito, en palabras enteras? «It Ends With Us» con «it», sí; «Itai no wa…», no. */
  function enPalabras(texto, titulo) {
    var pa = palabras(texto);
    return !!pa.length && [titulo, MR.sinPosesivo(titulo)].some(function (x) {
      var pb = palabras(x), b = pb.join(" ") + " ";
      return empieza(pa.join(" ") + " ", b) || empieza(pa.join(" ").replace(ARTICULO, "") + " ", b);
    });
  }
  /* Para ordenar: delante, lo que es más probable que se esté escribiendo. Cuenta lo conocida que es la obra («fama»,
     en la medida de cada fuente) y cuánto se parece su título: quien escribe «One» casi siempre busca «One Piece», y no
     una obra que se llama «One» a secas y no conoce nadie. */
  var PESO = [6, 1, 0.03, 0.001];
  /* (otroNombre: la fuente sabe que se conoce por lo escrito, aunque su título no se parezca. Cuenta como si empezara así, 1, o como
     si llevara esas palabras, 2) */
  function notaDe(texto, s) { return Math.min(parecido(texto, s.titulo), s.otroNombre || 3); }
  function puntos(fama, nota) { return (fama > 0 ? fama : 1) * PESO[nota]; }
  /* Una expansión (un DLC) es parte de otro juego: va detrás de él y se dice lo que es. */
  function esExpansion(descs) {
    return descs.some(function (d) { return /\bexpansion\b|downloadable content|\bDLC\b|expansi[oó]n?\b|contenido descargable|contingut (?:descarregable|baixable)/i.test(d); });
  }
  /* De los nombres de una obra, el que más se parece a lo que se ha escrito (o a alguno de los textos, si son varios); si empatan, el primero. */
  function mejorTitulo(texto, candidatos) {
    var mejor = "", nota = 9;
    candidatos.forEach(function (c) {
      c = limpiarTitulo(c);
      if (!c) return;
      var n = Math.min.apply(null, [].concat(texto).map(function (x) { return parecido(x, c); }));
      if (n < nota) { nota = n; mejor = c; }
    });
    return mejor;
  }
  /* (y con los acentos en una sola letra: Open Library da «Pedro Páramo» con la tilde suelta) */
  function limpiarTitulo(x) { return String(x || "").normalize("NFC").replace(/\s+/g, " ").trim(); }
  function sinParentesis(x) { return limpiarTitulo(x).replace(/\s*\([^()]*\)$/, ""); }
  function anioDe(textos) {
    for (var i = 0; i < textos.length; i++) {
      var m = /\b(1[89]\d\d|20\d\d)\b/.exec(textos[i] || "");
      if (m) return +m[1];
    }
    return null;
  }
  function unir(partes) { return partes.filter(function (x) { return x !== null && x !== undefined && x !== ""; }).join(" · "); }
  /* Géneros de la lista de la web a partir de los textos de una fuente. tabla: [[expresión, "Género"], …].
     Salen primero los que más veces aparecen. */
  function generos(textos, tabla, lista, tope) {
    var cuenta = [], validos = MR.LISTAS[lista] || [];
    (textos || []).forEach(function (x) {
      tabla.forEach(function (par) {
        if (!par[0].test(x)) return;
        [].concat(par[1]).forEach(function (g) {
          var ya = cuenta.find(function (c) { return c.g === g; });
          if (ya) ya.n++; else cuenta.push({ g: g, n: 1, i: cuenta.length });
        });
      });
    });
    return cuenta.filter(function (c) { return validos.indexOf(c.g) >= 0; })
      .sort(function (a, b) { return b.n - a.n || a.i - b.i; })
      .slice(0, tope || 4).map(function (c) { return c.g; });
  }

  /* ---------- las imágenes de una sugerencia ---------- */
  /* El marco de las portadas es vertical (3:4). De una sugerencia solo se toma una imagen de esa forma: una apaisada
     o cuadrada (la carátula de algunos juegos, una foto) se vería recortada, así que no se pone y se busca otra. */
  function vertical(ancho, alto) { var r = ancho / alto; return ancho > 0 && alto > 0 && r >= 0.55 && r <= 0.85; }
  var medidas = new Map();   /* dirección de una imagen → si es vertical (lo dice su fuente o ya se ha visto cargada) */
  var rotas = new Map();     /* dirección → cuándo falló al cargar: se da por mala un par de minutos */
  function recortar(mapa) { if (mapa.size > 400) mapa.delete(mapa.keys().next().value); }
  function medida(url, ancho, alto) {
    if (!url || !(ancho > 0) || !(alto > 0)) return null;
    var v = vertical(ancho, alto);
    medidas.set(url, v); rotas.delete(url); recortar(medidas);
    return v;
  }
  function rota(url) { if (url) { rotas.set(url, Date.now()); recortar(rotas); } }
  /* true: es vertical; false: no sirve (no lo es, o no carga); null: todavía no se sabe. */
  function formaDe(url) {
    if (!url) return false;
    if (medidas.has(url)) return medidas.get(url);
    var cuando = rotas.get(url);
    if (cuando) { if (Date.now() - cuando < 120000) return false; rotas.delete(url); }
    return null;
  }
  /* Las imágenes que una sugerencia puede dar de portada, de la que más se prefiere a la que menos. Cada una es
     { mini, ligera, portada }: la que se enseña, la que se enlaza y la que se copia. Si la que se copia hay que
     pedirla a otra dirección (o a varias, por orden), van en «copia». */
  function imagenes(s) {
    if (!s) return [];
    var suyas = s.imagenes || (s.portada || s.ligera ? [{ mini: s.mini || "", ligera: s.ligera || "", portada: s.portada || "" }] : []);
    return s.extra && s.extra.length ? suyas.concat(s.extra) : suyas;   /* detrás, las de las fuentes de más */
  }
  /* La dirección por la que se conoce una imagen: la pequeña, que es la que se enseña. */
  function muestra(im) { return (im && (im.mini || im.ligera || im.portada)) || ""; }
  /* La que toca ahora: la primera que no se sabe mala. { imagen, vista } (vista: ya se sabe que es vertical) o null. */
  function mejor(s) {
    var l = imagenes(s);
    for (var i = 0; i < l.length; i++) {
      var f = formaDe(muestra(l[i]));
      if (f !== false) return { imagen: l[i], vista: f === true };
    }
    return null;
  }
  /* Carga una imagen para saber su forma: true, false (no es vertical o no está) o null (no ha llegado a tiempo). */
  function cargar(url) {
    return new Promise(function (ok) {
      var img = new Image(), hecho = false;
      var reloj = setTimeout(function () { rota(url); fin(null); }, 8000);   /* tarda demasiado: se deja estar un rato */
      function fin(v) { if (hecho) return; hecho = true; clearTimeout(reloj); img.onload = img.onerror = null; ok(v); }
      img.referrerPolicy = "no-referrer";
      img.onload = function () { fin(medida(url, img.naturalWidth, img.naturalHeight)); };
      img.onerror = function () { rota(url); fin(false); };
      img.src = url;
    });
  }
  /* Algunas direcciones (las carátulas de Twitch) no fallan cuando el juego no está: llevan a una imagen de relleno.
     Esas («relleno») se piden de otra manera, que deja ver si han llevado a otra parte; lo que miden ya se sabe. */
  function sinRelleno(im) {
    var u = muestra(im);
    return fetch(u, { mode: "cors", credentials: "omit", referrerPolicy: "no-referrer" }).then(function (r) {
      if (!r.ok || r.redirected || /404_boxart/.test(r.url)) { medidas.set(u, false); recortar(medidas); return false; }
      return medida(u, im.ancho, im.alto);
    }, function () { rota(u); return false; });
  }
  var mirando = new Map();   /* comprobaciones en marcha, para no pedir dos veces la misma imagen */
  /* Mira si una imagen sirve de portada: true, false o null (no ha llegado a tiempo). */
  function comprobar(im) {
    var u = muestra(im), f = formaDe(u);
    if (f !== null) return Promise.resolve(f);
    if (mirando.has(u)) return mirando.get(u);
    var p = (im.relleno ? sinRelleno(im) : cargar(u)).then(function (v) { mirando.delete(u); return v; });
    mirando.set(u, p);
    return p;
  }
  /* Las imágenes de más de una sugerencia: las de otras fuentes a las que solo se pregunta cuando hace falta.
     Se piden una vez; si la petición falla, se podrá volver a intentar. Resuelve con la lista (puede estar vacía). */
  function extras(s) {
    if (!s || !s.masImagenes) return Promise.resolve([]);
    if (!s.pidiendo) {
      s.pidiendo = Promise.resolve().then(function () { return s.masImagenes(); }).then(function (l) {
        s.extra = (Array.isArray(l) ? l : []).filter(function (im) { return im && muestra(im); });
        return s.extra;
      }, function () { s.pidiendo = null; return []; });
    }
    return s.pidiendo;
  }
  /* Busca, por orden, la primera imagen de la sugerencia que carga y es vertical; si ninguna de las suyas sirve,
     pregunta a las fuentes de más y sigue con las que den. Resuelve con ella o con null. */
  function elegirImagen(s) {
    var i = 0, pedidas = false;
    function paso() {
      var l = imagenes(s);
      if (i >= l.length) {
        if (pedidas || !s.masImagenes) return Promise.resolve(null);
        pedidas = true;
        return extras(s).then(paso);
      }
      var im = l[i++];
      return comprobar(im).then(function (v) { return v === true ? im : paso(); });
    }
    return paso();
  }

  /* ---------- Open Library: libros ---------- */
  var GEN_LIBRO = [
    [/science.?fiction|sci-?fi\b|ciencia.?ficci[oó]n|ci[eè]ncia.?ficci[oó]/i, "Ciencia ficción"],
    [/fantasy|fantas[ií]a|fant[aà]sti/i, "Fantasía"],
    [/mystery|detective|misterio|novela negra|polic[ií]aca/i, "Misterio"],
    [/thriller|suspense/i, "Suspense"],
    [/love stories|romance|rom[aá]ntica/i, "Romántica"],
    [/historical fiction|fiction, historical|(?:novela|ficci[oó]n) hist[oó]rica/i, "Histórica"],
    [/horror|terror/i, "Terror"],
    [/biograph|biograf|memoirs/i, "Biografía"],
    [/\bessays?\b|ensayo/i, "Ensayo"],
    [/popular science|popular works|divulgaci[oó]n/i, "Divulgación"],
    [/self-help|self help|autoayuda|personal development|desarrollo personal/i, "Desarrollo personal"],
    [/poetry|poes[ií]a/i, "Poesía"],
    [/comics|graphic novels|c[oó]mic/i, "Cómic"],
    [/young adult|juvenile|juvenil|para j[oó]venes/i, "Juvenil"],
    [/classics?\b|cl[aá]sic/i, "Clásico"],
    [/short stories|relatos|cuentos/i, "Relatos"],
    [/^fiction$|^novela?s?$|fiction, general|general fiction|literary fiction|^ficci[oó]n literaria$/i, "Novela"]
  ];
  function consultaOpenLibrary(texto) {
    var fin = /\s$/.test(texto);
    var ps = texto.replace(/[+\-!(){}\[\]^"~*?:\\\/&|]/g, " ").trim().split(/\s+/).filter(Boolean);
    if (!ps.length) return "";
    var ult = ps[ps.length - 1];
    /* La última palabra puede estar a medias: vale entera o como principio (solo con 4 letras o más, que si no tarda mucho). */
    if (!fin && ult.length >= 4) ps[ps.length - 1] = "(" + ult + " OR " + ult + "*)";
    return "title:(" + ps.join(" ") + ")";
  }
  function openLibrary(texto, senal) { return enOpenLibrary(consultaOpenLibrary(texto), texto, senal); }
  /* Varios títulos enteros en una sola petición: va despacio, y así salen tres conocidos por lo que costaba uno.
     (La misma lista vale para todos: de ella se coge el que se llama como cada uno.) */
  function variosDeOpenLibrary(titulos, senal) {
    return enOpenLibrary(titulos.map(function (x) { return consultaOpenLibrary(x + " "); }).filter(Boolean).join(" OR "), titulos, senal);
  }
  function enOpenLibrary(q, texto, senal) {
    if (!q) return Promise.resolve([]);
    var url = "https://openlibrary.org/search.json?" + consulta({
      q: q, lang: MR.idioma, limit: 20,
      fields: "key,title,author_name,first_publish_year,cover_i,number_of_pages_median,readinglog_count,subject,editions,editions.title,editions.language,editions.cover_i"
    });
    return pedir("Open Library", url, null, senal).then(function (d) {
      return ((d && d.docs) || []).map(function (x) {
        var ed = (x.editions && x.editions.docs && x.editions.docs[0]) || {};
        /* La edición que devuelve es la que mejor casa con lo escrito y con tu idioma. (Sin la colección: «… (El archivo de las tormentas 1)».) */
        /* (Y los de las obras conocidas, escritos como aquí: cada edición los pone a su manera, «El Señor De Los Anillos», «HABITOS ATOMICOS».) */
        var nombres = [sinColeccion(String(ed.title || "").split(" / ")[0]), sinColeccion(x.title)].filter(Boolean)
          .map(function (n) { return MR.escritoAqui("libros", n) || n; });
        var titulo = mejorTitulo(texto, nombres);
        if (!titulo) return null;
        var autores = limpiarTitulo((x.author_name || []).slice(0, 2).join(", "));
        var imagen = ed.cover_i || x.cover_i;
        var det = {};
        if (autores) det.autor = autores;
        if (x.number_of_pages_median > 0) det.paginas = x.number_of_pages_median;
        var g = generos(x.subject, GEN_LIBRO, "generos_libro", 3);
        if (g.length) det.genero = g;
        return {
          clave: "ol:" + x.key, fuente: "Open Library", titulo: titulo, nombres: nombres, fama: x.readinglog_count,
          linea: unir([autores, x.first_publish_year > 0 ? x.first_publish_year : ""]),   /* (hay obras con el año 0) */
          mini: imagen ? "https://covers.openlibrary.org/b/id/" + imagen + "-M.jpg" : "",
          portada: imagen ? "https://covers.openlibrary.org/b/id/" + imagen + "-L.jpg" : "",
          det: det,
          masImagenes: function () { return portadasDeAppleBooks(titulo, (x.author_name || [])[0] || ""); }
        };
      }).filter(Boolean).filter(function (s, i, todas) {
        /* Registros a medias (sin autor ni portada): sobran si hay alguno completo. */
        return s.mini || s.det.autor || !todas.some(function (o) { return o.mini || o.det.autor; });
      });
    });
  }

  /* ---------- AniList: manga y manhwa ---------- */
  var GEN_COMIC = [
    [/^action$/i, "Acción"], [/^adventure$/i, "Aventura"], [/^comedy$/i, "Comedia"], [/^drama$/i, "Drama"],
    [/^fantasy$/i, "Fantasía"], [/^romance$/i, "Romance"], [/^sci-fi$/i, "Ciencia ficción"], [/^horror$/i, "Terror"],
    [/^mystery$/i, "Misterio"], [/^sports$/i, "Deportes"], [/^supernatural$/i, "Sobrenatural"],
    [/^psychological$/i, "Psicológico"], [/^slice of life$/i, "Vida cotidiana"],
    [/^isekai$/i, "Isekai"], [/^martial arts$/i, "Artes marciales"], [/^historical$/i, "Histórico"]
  ];
  var DEMOGRAFIAS = { shounen: "Shonen", seinen: "Seinen", shoujo: "Shojo", josei: "Josei" };
  /* lo que hay que pedir para datosDeAnilist */
  var CAMPOS_ANILIST = "status chapters volumes startDate{year} genres tags{name rank} staff(perPage:6,sort:RELEVANCE){edges{role node{name{full}}}}";
  /* La primera búsqueda, por lo que mejor casa y por lo más conocido; las demás son títulos enteros, y basta con lo primero.
     Van todas en una petición: solo deja hacer treinta por minuto. */
  function preguntaAnilist(cuantas) {
    function pagina(nombre, n, i, orden) { return nombre + ":Page(perPage:" + n + "){media(search:$q" + i + ",type:MANGA,format_in:$f,isAdult:false,sort:[" + orden + "]){...m}}"; }
    var q = ["$f:[MediaFormat]"], x = pagina("fama", 8, 0, "POPULARITY_DESC");
    for (var i = 0; i < cuantas; i++) { q.push("$q" + i + ":String"); x += pagina("p" + i, i ? 3 : 8, i, "SEARCH_MATCH,POPULARITY_DESC"); }
    return "query(" + q.join() + "){" + x + "}fragment m on Media{id popularity title{romaji english} synonyms format countryOfOrigin coverImage{large extraLarge} " + CAMPOS_ANILIST + "}";
  }
  /* El título de una obra: el suyo, si casa con lo escrito. Si no, el nombre por el que se la conoce fuera: primero los que
     parecen en castellano, que los da mezclados con los de todos los idiomas. */
  function deAqui(x) { return /\b(?:el|los|las|de la|del|y|una?|mis?|con|para|por|en|que|sin|al)\b/i.test(x) && !/[ãõêôąćęłńśźżăđ]|\b(?:o|os|da|do|dos|das|um|uma|le|les|des|du|et|il|di|della|gli)\b/i.test(x); }
  function tituloAnilist(texto, m) {
    var ti = m.title || {}, suyo = mejorTitulo(texto, [ti.english, ti.romaji]), otros = m.synonyms || [];
    if (parecido(texto, suyo) < 3) return suyo;
    var otro = mejorTitulo(texto, otros.filter(deAqui).concat(otros));
    return parecido(texto, otro) < 3 ? otro : suyo || otro;
  }
  /* Lo que AniList sabe de una obra, en los campos de la categoría a la que va (al traer tus listas vienen también las
     novelas, las series y las películas de anime). */
  function datosDeAnilist(m, destino) {
    var video = destino === "series" || destino === "peliculas", nombres = [], det = {}, g;
    ((m.staff && m.staff.edges) || []).forEach(function (e) {
      var n = e.node && e.node.name && e.node.name.full;
      if (n && (video ? /^director$/i : /^(story|art|original)/i).test(String(e.role || "").trim()) && nombres.indexOf(n) < 0) nombres.push(n);
    });
    nombres = nombres.slice(0, 3).join(", ");
    var textos = (m.genres || []).concat((m.tags || []).filter(function (x) { return x.rank >= 50; }).map(function (x) { return x.name; }));
    if (video) {
      det.genero = ["Anime"].concat(generos(textos, GEN_SERIE.concat(GEN_COMIC), "generos_video", 4));
      if (destino === "series") { if (m.status === "FINISHED") det.emision = "finalizada"; else if (m.status === "RELEASING") det.emision = "en_emision"; return det; }
      if (nombres) det.director = nombres;
      if (m.startDate && m.startDate.year) det.estreno = m.startDate.year;
      return det;
    }
    if (nombres) det.autor = nombres;
    if (destino === "libros") {
      if (m.chapters > 0) det.capitulos = m.chapters;
      det.genero = ["Novela"].concat(generos(textos, GEN_LIBRO, "generos_libro", 3).filter(function (x) { return x !== "Novela"; }));
      return det;
    }
    g = generos(textos, GEN_COMIC, "generos_comic", 5);
    if (g.length) det.genero = g;
    if (destino === "manhwa") { if (m.chapters > 0) det.total = String(m.chapters); }
    else if (m.chapters > 0 && m.volumes > 0) det.total = t("{c} capítulos, {v} tomos", { c: m.chapters, v: m.volumes });
    else if (m.chapters > 0) det.total = t("{c} capítulos", { c: m.chapters });
    else if (m.volumes > 0) det.total = t("{v} tomos", { v: m.volumes });
    if (m.status === "FINISHED") det.publicacion = "finalizado";
    else if (m.status === "RELEASING" || m.status === "HIATUS") det.publicacion = "en_publicacion";
    if (destino === "manga") {
      var demo = (m.tags || []).map(function (x) { return DEMOGRAFIAS[String(x.name).toLowerCase()]; }).filter(Boolean)[0];
      if (demo) det.demografia = demo;
    }
    return det;
  }
  function anilist(formatos) {
    /* → una lista por cada texto */
    function varias(textos, senal) {
      var v = { f: formatos };
      textos.forEach(function (x, i) { v["q" + i] = sinAdornos(x.trim()); });
      return pedir("AniList", "https://graphql.anilist.co", {
        method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({ query: preguntaAnilist(textos.length), variables: v })
      }, senal).then(function (d) {
        var r = (d && d.data) || {};
        return textos.map(function (texto, i) {
          var vistas = {};
          return ((r["p" + i] && r["p" + i].media) || []).concat((!i && r.fama && r.fama.media) || []).filter(function (m) {
            if (!m || vistas[m.id]) return false;
            return (vistas[m.id] = true);
          }).map(function (m) {
            var titulo = tituloAnilist(texto, m);
            if (!titulo) return null;
            var destino = m.countryOfOrigin === "JP" ? "manga" : "manhwa";
            var tipo = m.countryOfOrigin === "JP" ? t("Manga") : m.countryOfOrigin === "KR" ? t("Manhwa") : t("Manhua");
            var det = datosDeAnilist(m, destino);
            var img = m.coverImage || {};
            return {
              clave: "al:" + m.id, fuente: "AniList", titulo: titulo, fama: m.popularity, categoria: destino,
              linea: unir([tipo, m.startDate && m.startDate.year, det.autor]),
              mini: img.large || img.extraLarge || "", portada: img.extraLarge || img.large || "", det: det
            };
          }).filter(Boolean);
        });
      });
    }
    return { nombre: "AniList", enteros: 2, varias: varias, buscar: function (texto, senal) { return varias([texto], senal).then(function (l) { return l[0]; }); } };
  }

  /* ---------- MangaBaka: novelas web y novelas ligeras ----------
     Un catálogo abierto que junta los de MangaUpdates, MyAnimeList, AniList y Kitsu. Tiene las novelas web chinas,
     coreanas y japonesas (las que se leen en webs como wtr-lab) con sus capítulos totales, que Open Library no lleva.
     Es de uso libre para cosas personales, citándolo: https://mangabaka.org/developers/concepts/license-and-attribution */
  function tituloMangaBaka(texto, titulos) {
    /* Por orden de preferencia: el oficial en inglés, otros en inglés, el de tu idioma, la transcripción y el resto.
       De todos se queda el que más se parece a lo escrito. */
    var orden = [[], [], [], [], []];
    (Array.isArray(titulos) ? titulos : []).forEach(function (x) {
      if (!x || typeof x.title !== "string") return;
      var l = String(x.language || "").toLowerCase(), oficial = Array.isArray(x.traits) && x.traits.indexOf("official") >= 0;
      orden[l === "en" ? (oficial ? 0 : 1) : l.split("-")[0] === MR.idioma ? 2 : /-(latn|ro)$/.test(l) ? 3 : 4].push(x.title);
    });
    return mejorTitulo(texto, [].concat.apply([], orden));
  }
  function mangabaka(texto, senal) {
    var url = "https://api.mangabaka.org/v2/series/search?" + consulta({ q: texto.trim(), type: "novel", limit: 8 })
      + "&content_rating=safe&content_rating=suggestive";
    return pedir("MangaBaka", url, null, senal).then(function (d) {
      return ((d && Array.isArray(d.data) && d.data) || []).map(function (x) {
        if (!x || typeof x !== "object" || x.merged_with) return null;
        var titulo = tituloMangaBaka(texto, x.titles);
        if (!titulo || (parecido(texto, titulo) > 2 && !esErrata(texto, titulo))) return null;   /* (busca a ojo: para «dune» propone «Cold Sands») */
        var autores = (Array.isArray(x.authors) ? x.authors : []).filter(function (a) { return typeof a === "string" && a.trim(); }).slice(0, 2).join(", ");
        var capitulos = Math.round(Number(x.total_chapters));
        if (!(capitulos > 0 && capitulos < 100000)) capitulos = 0;
        var det = {};
        if (autores) det.autor = autores;
        if (capitulos) det.capitulos = capitulos;
        det.genero = ["Novela"];
        var s = {
          clave: "mb:" + x.id, fuente: "MangaBaka", titulo: titulo,
          fama: 1e6 / (Number(x.popularity && x.popularity.global && x.popularity.global.current) || 1e6),   /* (da su puesto: el 1 es la más conocida) */ categoria: "libros", det: det,
          linea: unir([t("Novela"), anioDe([x.published && x.published.start_date]), autores, capitulos ? t("{c} capítulos", { c: capitulos }) : ""]),
          masImagenes: function () { return portadasDeAppleBooks(titulo, autores.split(", ")[0] || ""); }
        };
        /* La portada se pide a la medida (el ancho va en la dirección) y la fuente dice lo que mide la original,
           así que se sabe si es vertical sin cargarla. La copia sale de otro servidor suyo, que es el que deja leerla. */
        var c = x.cover && typeof x.cover === "object" ? x.cover : {};
        var plantilla = typeof c.url_template === "string" ? c.url_template : "";
        function texto0(v) { return typeof v === "string" && /^https:\/\//.test(v) ? v : ""; }
        function ancho(n) { return /^https:\/\//.test(plantilla) ? plantilla.replace("{width}", n).replace("{format}", "jpg") : ""; }
        var mini = ancho(120) || texto0(c.x150), ligera = ancho(360) || texto0(c.x250) || texto0(c.x350);
        if (mini || ligera) {
          if (medida(mini || ligera, c.width, c.height) === false) s.sinVertical = true;
          else {
            var grande = texto0(c.x350), copia = grande ? [grande.replace("@1/", "@2/"), grande] : [];
            s.imagenes = [{ mini: mini, ligera: ligera, portada: "", copia: copia.filter(function (u, i) { return copia.indexOf(u) === i; }) }];
          }
        }
        return s;
      }).filter(Boolean);
    });
  }

  /* ---------- Apple Books: portadas de libros, y los libros mismos cuando Open Library no contesta ----------
     Su buscador es abierto y tiene las ediciones en castellano y en catalán. Solo deja preguntar unas veinte veces por
     minuto: se usa al elegir un libro sin portada, al pulsar «Buscar una portada» o si falla la otra fuente. */
  function enApple(texto, cuantos, senal) {
    return pedir("Apple Books", "https://itunes.apple.com/search?" + consulta({
      term: texto.trim(), media: "ebook", entity: "ebook", limit: cuantos, country: MR.idioma === "en" ? "us" : "es"
    }), null, senal).then(function (d) { return ((d && Array.isArray(d.results) && d.results) || []).filter(function (r) { return r && typeof r === "object"; }); });
  }
  /* la dirección de la imagen lleva la medida: se pide pequeña para enseñarla y grande para copiarla */
  function portadaDeApple(r) {
    if (typeof r.artworkUrl100 !== "string" || !/^https:\/\/[a-z0-9-]+\.mzstatic\.com\/\S+\/100x100bb\.(?:jpg|png)$/.test(r.artworkUrl100)) return null;
    var base = r.artworkUrl100.replace(/100x100bb\.(?:jpg|png)$/, "");
    return { mini: base + "200x300bb.jpg", ligera: base + "400x600bb.jpg", portada: base + "600x900bb.jpg" };
  }
  /* «Dune (Las crónicas de Dune 1)», «El imperio final (Nacidos de la bruma [Mistborn] 1)» → el título, sin la colección ni la edición */
  function sinColeccion(x) {
    var antes, y = limpiarTitulo(x);
    do { antes = y; y = y.replace(/\s*(?:\([^()]*\)|\[[^\[\]]*\])$/, "").replace(/\[[^\[\]]*\]/g, " ").trim(); } while (y !== antes);
    return limpiarTitulo(y) || limpiarTitulo(x);   /* (si todo él va entre paréntesis, «(Sic)», se queda como está) */
  }
  function portadasDeAppleBooks(titulo, autor) {
    var deAutor = palabras(autor || "").filter(function (w) { return w.length > 2; });
    return enApple(titulo + " " + (autor || ""), 8).then(function (l) {
      return l.filter(function (r) {
        /* el mismo libro: se llama igual (o uno empieza como el otro: «Mistborn» y «Mistborn: El imperio final») y es de ese autor */
        var suyo = sinParentesis(r.trackName);
        if (parecido(titulo, suyo) > 1 && parecido(suyo, titulo) > 1) return false;
        var firmas = palabras(r.artistName || "");
        return !deAutor.length || deAutor.some(function (w) { return firmas.indexOf(w) >= 0; });
      }).map(portadaDeApple).filter(Boolean).slice(0, 3);
    });
  }
  /* Los libros que casan con lo escrito. De cada uno hay muchas ediciones: queda la que más gente ha valorado. Los autores vienen con los
     traductores, en cualquier orden: es quien más sale en la respuesta. Busca por palabras enteras: si no casa nada, se prueba sin la
     última, que puede estar a medias. */
  function librosDeApple(texto, senal, entero) {
    var ps = texto.trim().split(/\s+/);
    return losDeApple(texto, texto, senal).then(function (l) { return l.length || ps.length < 2 || entero ? l : losDeApple(ps.slice(0, -1).join(" "), texto, senal); });
  }
  function losDeApple(pregunta, texto, senal) {
    return enApple(pregunta, 40, senal).then(function (l) {
      var veces = {}, vistos = {};
      function firmas(r) { return String(r.artistName || "").split(/, | & /).map(limpiarTitulo).filter(Boolean); }
      l.forEach(function (r) { firmas(r).forEach(function (n) { veces[n] = (veces[n] || 0) + 1; }); });
      return l.map(function (r) {
        return { r: r, titulo: sinColeccion(r.trackName), autor: firmas(r).reduce(function (a, n) { return a && veces[a] >= veces[n] ? a : n; }, ""), votos: Number(r.userRatingCount) || 0 };
      }).filter(function (x) { return x.titulo && parecido(texto, x.titulo) < 3 && !/^(?:pack|resumen|summary|trilog[ií]a|estuche)\b/i.test(x.titulo); })
        .sort(function (a, b) { return b.votos - a.votos; }).filter(function (x) {
          var k = MR.claveTitulo(x.titulo) + "|" + MR.normalizar(x.autor).split(" ").pop();
          return vistos[k] ? false : (vistos[k] = true);
        }).map(function (x) {
          var im = portadaDeApple(x.r) || { mini: "", ligera: "", portada: "" }, det = {}, suyos = Array.isArray(x.r.genres) ? x.r.genres : [];
          /* (todo lo de fantasía va también en «Ciencia ficción y fantasía») */
          var g = generos(suyos.filter(function (y) { return !/fic\S+ y fantas/i.test(y) || suyos.length < 3; }), GEN_LIBRO, "generos_libro", 3);
          if (x.autor) det.autor = x.autor;
          if (g.length) det.genero = g;
          return { clave: "ab:" + x.r.trackId, fuente: "Apple Books", deRepuesto: true, titulo: x.titulo, fama: x.votos, linea: x.autor, mini: im.mini, ligera: im.ligera, portada: im.portada, det: det, completar: null };
        });
    });
  }

  /* ---------- TVmaze: series ---------- */
  var GEN_SERIE = [
    [/^action$/i, "Acción"], [/^adventure$/i, "Aventura"], [/^anime$/i, "Anime"], [/^animation$/i, "Animación"],
    [/^comedy$/i, "Comedia"], [/^crime$/i, "Crimen"], [/^documentary$/i, "Documental"], [/^drama$/i, "Drama"],
    [/^fantasy$/i, "Fantasía"], [/^history$/i, "Histórico"], [/^horror$/i, "Terror"], [/^mystery$/i, "Misterio"],
    [/^music$/i, "Musical"], [/^romance$/i, "Romance"], [/^science-fiction$/i, "Ciencia ficción"],
    [/^thriller$/i, "Suspense"], [/^war$/i, "Bélico"], [/^(family|children)$/i, "Familiar"]
  ];
  /* Entre dos series que se llaman igual, quien tiene la web en castellano o en catalán busca antes la que está en uno de esos idiomas
     («Crims», la de TV3 y no una inglesa del mismo nombre), si no es mucho menos vista: hasta tantos puestos de los 100 de TVmaze. */
  var DE_AQUI = /^(Spanish|Catalan)$/, MARGEN_AQUI = 30;
  function tvmaze(texto, senal, entero) {
    function preguntar(q) {
      return pedir("TVmaze", "https://api.tvmaze.com/search/shows?" + consulta({ q: q }), null, senal);
    }
    var q = texto.trim(), ps = q.split(/\s+/);
    return preguntar(q).then(function (d) {
      /* Busca por el nombre entero: si no sale nada, se prueba sin la última palabra, que puede estar a medias. */
      if ((!d || !d.length) && ps.length > 1 && !entero && !/\s$/.test(texto)) return preguntar(ps.slice(0, -1).join(" "));
      return d;
    }).then(function (d) {
      var shows = (d || []).map(function (r) { return r.show || {}; }).filter(function (s) { return s.name; });
      var l = shows.map(function (s) {
        var cadena = ((s.webChannel || s.network || {}).name) || "";
        var det = {};
        var g = generos((s.genres || []).concat([s.type || ""]), GEN_SERIE, "generos_video", 4);
        if (g.length) det.genero = g;
        if (s.status === "Ended") det.emision = "finalizada";
        else if (s.status === "Running") det.emision = "en_emision";
        /* (hay una TV3 en media Europa) */
        var plataforma = !/^tv ?3$/i.test(cadena) || ((s.network || {}).country || {}).code === "ES" ? MR.opcionDe("video", cadena) : "";
        if (plataforma) det.plataforma = plataforma;
        var img = s.image || {};
        return {
          clave: "tv:" + s.id, fuente: "TVmaze", titulo: limpiarTitulo(s.name),
          fama: 100 / (100.3 - Math.min(100, Number(s.weight) || 0)),   /* (da un puesto de 0 a 100, con medio millar de series en cada uno) */
          linea: unir([String(s.premiered || "").slice(0, 4), cadena]),
          /* La imagen original pesa demasiado para enlazarla: se copia reducida; si no se puede, queda la pequeña. */
          mini: img.medium || "", portada: img.original || img.medium || "", ligera: img.medium || "", det: det
        };
      });
      /* (la de aquí pasa delante de la que se llama igual: se cambian la fama, que es lo que las ordena) */
      l.forEach(function (x, i) {
        if (!DE_AQUI.test(shows[i].language || "")) return;
        var k = MR.claveTitulo(x.titulo), puesto = Number(shows[i].weight) || 0;
        l.forEach(function (y, j) {
          if (y.fama <= x.fama || DE_AQUI.test(shows[j].language || "") || MR.claveTitulo(y.titulo) !== k || (Number(shows[j].weight) || 0) - puesto > MARGEN_AQUI) return;
          var f = x.fama; x.fama = y.fama; y.fama = f;
        });
      });
      return l;
    });
  }

  /* ---------- Wikipedia: películas y videojuegos ---------- */
  var GEN_PELI = [
    [/science fiction/i, "Ciencia ficción"], [/\baction\b/i, "Acción"], [/adventure/i, "Aventura"], [/\banime\b/i, "Anime"],
    [/animated|animation/i, "Animación"], [/comed(y|ies)/i, "Comedia"], [/crime|gangster|heist/i, "Crimen"],
    [/documentar/i, "Documental"], [/drama/i, "Drama"], [/fantasy/i, "Fantasía"], [/historical/i, "Histórico"],
    [/mystery/i, "Misterio"], [/musical/i, "Musical"], [/romance|romantic/i, "Romance"], [/thriller/i, "Suspense"],
    [/horror|slasher/i, "Terror"], [/\bwar\b/i, "Bélico"], [/superhero/i, "Superhéroes"], [/children's|family/i, "Familiar"]
  ];
  var GEN_JUEGO = [
    [/role[- ]playing|\brpgs?\b/i, "Rol"], [/\baction\b|hack[- ]and[- ]slash/i, "Acción"], [/adventure|walking sim/i, "Aventura"], [/platform/i, "Plataformas"],
    [/metroidvania/i, "Metroidvania"], [/souls(?:like|vania)/i, "Soulslike"], [/roguelike|roguelite/i, "Roguelike"], [/shooter/i, "Shooter"],
    [/strateg|tactics|tactical ro|\b4x\b|wargame|tower defen[cs]e|city[- ]building|battle arena|deck[- ]building|collectible card/i, "Estrategia"], [/puzzle/i, "Puzles"],
    [/^(?!.*(?:walking|immersive) sim).*(?:simulat|\bsims?\b|city[- ]building)/i, "Simulación"], [/\bsports\b|football|soccer|basketball|baseball|hockey|\bgolf\b|tennis|skateboard/i, "Deportes"],
    [/racing/i, "Carreras"], [/\bfighting games?\b|^fighting$|beat 'em up/i, "Lucha"], [/horror/i, "Terror"], [/survival/i, "Supervivencia"],
    [/open-world|open world/i, "Mundo abierto"], [/stealth/i, "Sigilo"], [/visual novel/i, "Novela visual"], [/\bindie\b/i, "Indie"]
  ];
  var WIKI = {
    peliculas: { plantillas: { en: "Infobox film", es: "Ficha de película", ca: "Infotaula pel·lícula" }, tabla: GEN_PELI, lista: "generos_video",
      /* categorías que dicen de qué género es: las que acaban en «films» */
      vale: function (c) { return /films$/i.test(c); } },
    videojuegos: { plantillas: { en: "Infobox video game" }, tabla: GEN_JUEGO, lista: "generos_juego",
      vale: function (c) { return !/^video games? (about|set|based|featuring|developed|scored|with|directed|produced|written|using|containing)|award|franchise|engine/i.test(c); } }
  };
  function api(wiki) { return "https://" + wiki + ".wikipedia.org/w/api.php?"; }
  function consultaWiki(texto) {
    var fin = /\s$/.test(texto);
    var ps = texto.replace(/["*~\\:()\[\]{}!|<>]/g, " ").trim().split(/\s+/)
      .map(function (w) { return w.replace(/^-+/, ""); }).filter(Boolean);
    if (!ps.length) return "";
    var ult = ps[ps.length - 1];
    if (!fin && ult.length >= 3) ps[ps.length - 1] = ult + "*";   /* la última palabra puede estar a medias */
    return ps.join(" ");
  }
  function esCartel(wiki, url) {
    /* En inglés la imagen de la ficha es el cartel o la carátula. En catalán, solo si está subida allí;
       en castellano suele ser una foto cualquiera, así que no se usa. */
    return wiki === "en" || (wiki === "ca" && /\/wikipedia\/ca\//.test(url));
  }
  /* La imagen de una página solo vale de portada si es vertical; si no, se apunta que la había y no servía. */
  function tomarImagen(o, wiki, mini) {
    if (medida(mini.source, mini.width, mini.height) === false) o.descartada = true;
    else o.minis[wiki] = mini.source;
  }
  /* La carátula de un juego sale primero de Steam: la de su biblioteca (600×900), que siempre es vertical. Después,
     la de Wikipedia si es vertical, y después la de Twitch, que tiene una carátula a 3:4 de casi todos los juegos
     (también los de consola que no están en Steam) y la da por el nombre del juego. El número del juego en Steam y
     cómo se llama en Twitch los tiene Wikidata: una sola petición para todos. */
  var STEAM = "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/";
  var TWITCH = "https://static-cdn.jtvnw.net/ttv-boxart/";
  function deSteam(numero) {
    /* se enlaza la de 300×450 y se copia la de 600×900 */
    return { mini: STEAM + numero + "/library_600x900.jpg", ligera: STEAM + numero + "/library_600x900.jpg", portada: STEAM + numero + "/library_600x900_2x.jpg" };
  }
  /* La de Twitch se pide por el nombre del juego: primero como dice Wikidata que se llama allí y, si no hay nada con
     ese nombre («siFalla»), con el título. Cuando Twitch no tiene un juego, su dirección lleva a una imagen de
     relleno: por eso «relleno» (ver sinRelleno). */
  function deTwitch(nombres) {
    var vistos = {};
    return nombres.map(limpiarTitulo).filter(function (n) {
      var k = n.toLowerCase();
      if (!n || n.length > 120 || vistos[k]) return false;
      vistos[k] = true;
      return true;
    }).map(function (n, i) {
      var base = TWITCH + encodeURIComponent(n);
      var im = { mini: base + "-285x380.jpg", ligera: base + "-285x380.jpg", portada: base + "-600x800.jpg", relleno: true, ancho: 285, alto: 380 };
      if (i) im.siFalla = true;
      return im;
    });
  }
  /* Lo que dice Wikidata de unos elementos, en una sola petición: { Q123: [lo de cada propiedad] }. Llega como texto; si una
     propiedad tiene varios valores, separados por comas. */
  function wikidata(pares, senal) {
    return pedir("Wikidata", "https://www.wikidata.org/w/api.php?" + consulta(Object.assign({ format: "json", formatversion: 2, origin: "*" }, pares)), null, senal);
  }
  function deWikidata(elementos, propiedades, senal) {
    return wikidata({
      action: "expandtemplates", prop: "wikitext",
      text: elementos.map(function (q) { return q + "=" + propiedades.map(function (p) { return "{{#property:" + p + "|from=" + q + "}}"; }).join("|"); }).join("\n")
    }, senal).then(function (d) {
      var r = {}, ultima = propiedades.length - 1;
      String((d && d.expandtemplates && d.expandtemplates.wikitext) || "").split("\n").forEach(function (linea) {
        var m = /^\s*(Q\d+)=(.*)$/.exec(linea), v = m && m[2].split("|");
        if (m && elementos.indexOf(m[1]) >= 0) r[m[1]] = v.slice(0, ultima).concat(v.slice(ultima).join("|"));
      });
      return r;
    });
  }
  var EN_STEAM = "P1733", EN_TWITCH = "P4467", SU_GENERO = "P136";
  var enWikidata = {};   /* elemento de Wikidata → { steam: su número, twitch: cómo se llama allí } (lo que tenga) */
  function numerosDeWikidata(obras, senal) {
    var faltan = obras.map(function (o) { return o.clave; }).filter(function (q) { return /^Q\d+$/.test(q) && !(q in enWikidata); });
    return (faltan.length ? deWikidata(faltan, [EN_STEAM, EN_TWITCH], senal) : Promise.resolve({})).then(function (r) {
      faltan.forEach(function (q) {
        var v = r[q] || [], steam = /^\s*(\d{1,10})\b/.exec(v[0] || ""), twitch = limpiarTitulo(v[1]);   /* si hay varios números, el primero */
        enWikidata[q] = {};
        if (steam) enWikidata[q].steam = steam[1];
        if (twitch && twitch.length <= 120 && !/[<>{}\[\]]/.test(twitch)) enWikidata[q].twitch = twitch;
      });
    }, function () {}).then(function () {
      obras.forEach(function (o) { o.numeros = enWikidata[o.clave] || {}; });
      return obras;
    });
  }
  /* Los géneros de unos juegos por su número de Steam, sin buscarlos por el nombre: { 504230: { clave, genero: ["Plataformas"] } };
     de los que Wikidata no lo tiene, null, y los que falten es que ha dejado de contestar. Va por tandas: qué elemento es cada
     número y, de esos, el género. Lo que ya se sabe no se vuelve a pedir (generosSabidos lo da sin preguntar). */
  var TANDA = 18, deCadaNumero = {}, colaGeneros = Promise.resolve();   /* (la búsqueda de Wikidata no admite más de 300 letras) */
  function generosDeSteam(numeros) {
    colaGeneros = colaGeneros.then(async function () {
      var faltan = numeros.filter(function (n, i) { return !(n in deCadaNumero) && numeros.indexOf(n) === i; });
      while (faltan.length) await generosDeTanda(faltan.splice(0, TANDA));
    }).catch(function (e) { console.warn(e); }).then(function () { return generosSabidos(numeros); });
    return colaGeneros;
  }
  async function generosDeTanda(numeros) {
    var d = await wikidata({ action: "query", list: "search", srsearch: "haswbstatement:" + numeros.map(function (n) { return EN_STEAM + "=" + n; }).join("|"), srlimit: 50, srprop: "" });
    if (!d || !d.query) throw new Error("Wikidata");
    var elementos = (d.query.search || []).map(function (x) { return x.title; }).filter(function (q) { return /^Q\d+$/.test(q); });
    var r = elementos.length ? await deWikidata(elementos, [EN_STEAM, SU_GENERO]) : {};
    numeros.forEach(function (n) { deCadaNumero[n] = null; });
    Object.keys(r).forEach(function (q) {
      var g = generos(r[q][1].split(","), GEN_JUEGO, "generos_juego", 4);
      if (g.length) (r[q][0].match(/\d+/g) || []).forEach(function (n) { if (deCadaNumero[n] === null) deCadaNumero[n] = { clave: "wp:" + q, genero: g }; });
    });
  }
  function generosSabidos(numeros) { var r = {}; numeros.forEach(function (n) { if (n in deCadaNumero) r[n] = deCadaNumero[n]; }); return r; }
  /* ¿Es el mismo juego? Se llama igual o es una edición suya («Hollow Knight: Voidheart Edition»); no vale otro
     juego de la serie («Hollow Knight: Silksong», «Portal 2»). */
  function llano(x) { return MR.claveTitulo(x); }
  function mismoJuego(buscado, encontrado) {
    var a = llano(buscado), b = llano(encontrado);
    if (!a || !b) return false;
    if (a === b) return true;
    if (b.indexOf(a + " ") !== 0) return false;
    return /^(?:(?:[a-z0-9]+ ){0,2}edition|remastered|remaster|hd|definitive|complete|deluxe|goty|game of the year(?: edition)?|director s cut|(?:for )?(?:windows|xbox|pc)\b.*)$/.test(b.slice(a.length + 1));
  }
  function primeroElIgual(titulo, nombre) {
    var igual = llano(titulo);
    return function (x, y) { return (llano(nombre(x)) === igual ? 0 : 1) - (llano(nombre(y)) === igual ? 0 : 1); };
  }
  /* CheapShark dice qué número tiene en Steam un juego por su nombre: sirve cuando Wikidata no lo sabe. */
  function steamPorNombre(titulo) {
    return pedir("CheapShark", "https://www.cheapshark.com/api/1.0/games?" + consulta({ title: titulo, limit: 10 }), null).then(function (d) {
      return (Array.isArray(d) ? d : []).filter(function (x) {
        return x && /^[1-9]\d{0,9}$/.test(String(x.steamAppID || "")) && mismoJuego(titulo, x.external);
      }).sort(primeroElIgual(titulo, function (x) { return x.external; })).slice(0, 1).map(function (x) { return deSteam(String(x.steamAppID)); });
    });
  }
  /* La tienda de Microsoft tiene un póster vertical (2:3) de los juegos que vende para Xbox y PC. */
  function enXbox(texto, cuantos, senal) {
    var url = "https://displaycatalog.mp.microsoft.com/v7.0/productFamilies/Games/products?" + consulta({ query: sinAdornos(texto), market: "US", languages: "en-US", $top: cuantos });
    return pedir("Microsoft Store", url, null, senal).then(function (d) {
      return ((d && Array.isArray(d.Products) && d.Products) || []).filter(function (p) { return p && fichaXbox(p).ProductTitle; });
    });
  }
  function fichaXbox(p) { return (Array.isArray(p.LocalizedProperties) && p.LocalizedProperties[0]) || {}; }
  function posterXbox(p) {
    var im = (fichaXbox(p).Images || []).find(function (i) {
      return i && i.ImagePurpose === "Poster" && typeof i.Uri === "string" && vertical(i.Width, i.Height);
    });
    var u = im ? (/^\/\//.test(im.Uri) ? "https:" : "") + im.Uri : "";
    if (!/^https:\/\/store-images\.s-microsoft\.com\/image\/[\w.\-]+$/.test(u)) return null;
    medida(u + "?w=300&h=450", im.Width, im.Height);   /* la tienda dice lo que mide: no hace falta cargarla para saberlo */
    return { mini: u + "?w=300&h=450", ligera: u + "?w=300&h=450", portada: u + "?w=600&h=900" };
  }
  function postersDeXbox(titulo) {
    return enXbox(titulo, 6).then(function (l) {
      return l.filter(function (p) { return p.ProductKind === "Game" && mismoJuego(titulo, fichaXbox(p).ProductTitle); })
        .sort(primeroElIgual(titulo, function (p) { return fichaXbox(p).ProductTitle; })).map(posterXbox).filter(Boolean).slice(0, 2);
    });
  }
  /* El nombre del juego, sin lo que le pone la tienda: la edición, la máquina y las mayúsculas («ELDEN RING»). */
  function sinEdicion(nombre) {
    var limpio = limpiarTitulo(String(nombre).replace(/[™®©]/g, "").replace(/(?:\s*[-–—:]\s*(?:\S+(?:\s*&\s*\S+)?\s+)?|\s+(?:(?:deluxe|premium|ultimate|standard|complete|definitive|gold|special|anniversary|legendary|enhanced|digital|launch|windows|goty)\s+)*)Edition\b.*$/i, "")
      .replace(/\s*[-–—:(]\s*(?:remastered|(?:for )?(?:windows|pc|xbox))\b.*$/i, ""));
    var gritos = limpio.match(/\b[A-Z]{3,}\b/g) || [];
    return gritos.length < 2 ? limpio : limpio.replace(/\b[A-Z]{3,}\b/g, function (w) { return /^[IVX]+$/.test(w) ? w : w[0] + w.slice(1).toLowerCase(); });
  }
  /* La misma tienda, como repuesto cuando la Wikipedia no contesta: los juegos que casan con lo escrito, los más
     valorados primero. Lo que se vende para otro juego («Durable») es una expansión, si la ha valorado bastante gente:
     el resto son trajes, monedas y paquetes de idioma. Las ediciones de un mismo juego se quedan en una.
     Busca por palabras enteras: si no sale nada, se prueba sin la última, que puede estar a medias. */
  function juegosDeXbox(texto, senal, entero) {
    var ps = texto.trim().split(/\s+/);
    return losDeXbox(texto, texto, senal).then(function (l) {
      return l.length || ps.length < 2 || entero ? l : losDeXbox(ps.slice(0, -1).join(" "), texto, senal);
    });
  }
  function losDeXbox(pregunta, texto, senal) {
    return enXbox(pregunta, 20, senal).then(function (l) {
      var puestos = [];
      return l.map(function (p) {
        var m = (Array.isArray(p.MarketProperties) && p.MarketProperties[0]) || {}, uso = (Array.isArray(m.UsageData) && m.UsageData[m.UsageData.length - 1]) || {};
        return { p: p, titulo: sinEdicion(fichaXbox(p).ProductTitle), deTienda: /\b(?:bundle|launcher|pre-?order|demo|pack|content|pass)\b/i.test(fichaXbox(p).ProductTitle), votos: Number(uso.RatingCount) || 0, anio: anioDe([m.OriginalReleaseDate]), expansion: p.ProductKind === "Durable" };
      }).filter(function (x) {
        return !x.deTienda && (x.expansion ? x.votos >= 1000 : x.p.ProductKind === "Game" && x.votos >= 50) && parecido(texto, x.titulo) < 3;
      }).sort(function (a, b) { return b.votos - a.votos; }).filter(function (x) {
        if (puestos.some(function (y) { return mismoJuego(y, x.titulo) || mismoJuego(x.titulo, y); })) return false;
        puestos.push(x.titulo); return true;
      }).map(function (x) {
        var im = posterXbox(x.p) || { mini: "", ligera: "", portada: "" };
        return { clave: "ms:" + x.p.ProductId, fuente: "Microsoft Store", deRepuesto: true, titulo: x.titulo, fama: x.votos * (x.expansion ? 0.1 : 1),
          linea: unir([x.anio, x.expansion ? t("Expansión") : ""]), mini: im.mini, ligera: im.ligera, portada: im.portada, det: x.expansion ? { genero: ["Expansión"] } : {},
          /* los géneros, solo al elegirla */
          completar: function (senal2) {
            return pedir("Microsoft Store", "https://displaycatalog.mp.microsoft.com/v7.0/products?" + consulta({ bigIds: x.p.ProductId, market: "US", languages: "en-US", fieldsTemplate: "Details" }), null, senal2).then(function (d) {
              var de = (d && Array.isArray(d.Products) && d.Products[0] && d.Products[0].Properties) || {};
              var g = generos([].concat(de.Categories || de.Category || []), GEN_JUEGO, "generos_juego", 4);
              if (x.expansion) g.unshift("Expansión");
              return g.length ? { genero: g } : {};
            });
          } };
      });
    });
  }
  /* Las imágenes de más de un juego: la de Steam buscándolo por el nombre (si Wikidata no dio su número) y el póster
     de la tienda de Microsoft. Si una de las dos falla, vale lo de la otra. */
  function masDeJuego(titulo, conSteam) {
    function nada() { return []; }
    return Promise.all([conSteam ? [] : steamPorNombre(titulo).catch(nada), postersDeXbox(titulo).catch(nada)])
      .then(function (r) { return r[0].concat(r[1]); });
  }
  function wikipedia(categoria) {
    var conf = WIKI[categoria];
    return function (texto, senal) {
      var q = consultaWiki(texto);
      if (!q) return Promise.resolve([]);
      var deAqui = MR.idioma === "ca" ? ["ca", "es"] : ["es"];
      var wikis = deAqui.concat(["en"]).filter(function (w) { return conf.plantillas[w]; });
      var otro = MR.idioma;   /* en la inglesa se pide también el nombre en tu idioma */
      return Promise.all(wikis.map(function (w) {
        var pares = {
          action: "query", format: "json", formatversion: 2, origin: "*", generator: "search",
          gsrsearch: q + " hastemplate:\"" + conf.plantillas[w] + "\"", gsrlimit: 12,
          prop: "pageimages|description|pageprops" + (wikis.length > 1 ? "|langlinks" : ""),
          piprop: "thumbnail", pithumbsize: 500, pilicense: "any", ppprop: "wikibase_item"
        };
        if (wikis.length > 1) { pares.lllang = w === "en" ? otro : "en"; pares.lllimit = 50; }
        return pedir("Wikipedia", api(w) + consulta(pares), null, senal)
          .then(function (d) { return { w: w, paginas: (d && d.query && d.query.pages) || [] }; },
            function (e) { return { w: w, paginas: [], fallo: e }; });
      })).then(function (partes) {
        if (partes.every(function (p) { return p.fallo; })) throw partes[0].fallo;
        var obras = [], porClave = {};
        partes.forEach(function (parte) {
          parte.paginas.forEach(function (p) {
            var clave = (p.pageprops && p.pageprops.wikibase_item) || (parte.w + ":" + p.pageid);
            var o = porClave[clave];
            if (!o) { o = porClave[clave] = { clave: clave, titulos: {}, enlazados: {}, paginas: {}, descs: {}, minis: {}, indice: 99, cerca: 99 }; obras.push(o); }
            o.titulos[parte.w] = sinParentesis(p.title);
            o.paginas[parte.w] = p.title;
            if (p.description) o.descs[parte.w] = p.description;
            if (p.thumbnail && p.thumbnail.source && esCartel(parte.w, p.thumbnail.source)) tomarImagen(o, parte.w, p.thumbnail);
            (p.langlinks || []).forEach(function (l) {
              if (!o.paginas[l.lang]) o.paginas[l.lang] = l.title;
              if (!o.enlazados[l.lang]) o.enlazados[l.lang] = sinParentesis(l.title);
            });
            o.indice = Math.min(o.indice, p.index || 99);
            if (parte.w !== "en" || wikis.length === 1) o.cerca = Math.min(o.cerca, p.index || 99);
          });
        });
        obras.forEach(function (o) {
          o.titulo = mejorTitulo(texto, deAqui.concat(["en"]).map(function (w) { return o.titulos[w] || o.enlazados[w]; }));
          o.nota = parecido(texto, o.titulo);
        });
        /* La Wikipedia busca en todo el artículo. Si un título no casa con lo escrito, solo se queda cuando la de tu
           idioma lo pone entre los dos primeros: suele ser la obra que allí se conoce por otro nombre (escribes
           «origen» y el artículo se llama «Inception»). El resto de los que no casan es ruido. La que pone la primera
           cuenta como las que empiezan así; la segunda, como las que llevan esas palabras. */
        if (obras.some(function (o) { return o.nota < 3; })) obras = obras.filter(function (o) { return o.nota < 3 || o.cerca <= 2; });
        /* No dice cuánta gente la mira, pero su orden ya lo tiene en cuenta. */
        obras.forEach(function (o) {
          if (o.nota === 3 && o.cerca <= 2) { o.otroNombre = o.cerca; o.nota = o.cerca; }
          o.expansion = categoria === "videojuegos" && esExpansion(Object.keys(o.descs).map(function (w) { return o.descs[w]; }));
          o.fama = 1000 / o.indice * (o.expansion ? 0.1 : 1);
        });
        obras.sort(function (a, b) { return puntos(b.fama, b.nota) - puntos(a.fama, a.nota) || a.indice - b.indice; });
        obras = obras.slice(0, TOPE);
        /* A las que solo han salido en tu idioma les falta el cartel: se pide a la inglesa, todas de una vez. */
        var sin = obras.filter(function (o) { return !o.titulos.en && !o.minis.ca && o.paginas.en; });
        if (!sin.length) return obras;
        return pedir("Wikipedia", api("en") + consulta({
          action: "query", format: "json", formatversion: 2, origin: "*", redirects: 1,
          titles: sin.map(function (o) { return o.paginas.en; }).join("|"),
          prop: "pageimages", piprop: "thumbnail", pithumbsize: 500, pilicense: "any"
        }), null, senal).then(function (d) {
          var qy = (d && d.query) || {}, paso = {};
          (qy.normalized || []).concat(qy.redirects || []).forEach(function (x) { paso[x.from] = x.to; });
          sin.forEach(function (o) {
            var nombre = o.paginas.en;
            for (var i = 0; i < 3 && paso[nombre]; i++) nombre = paso[nombre];
            var p = (qy.pages || []).find(function (x) { return x.title === nombre; });
            if (p && p.thumbnail && p.thumbnail.source) tomarImagen(o, "en", p.thumbnail);
          });
          return obras;
        }, function () { return obras; });
      }).then(function (obras) {
        return categoria === "videojuegos" ? numerosDeWikidata(obras, senal) : obras;
      }).then(function (obras) {
        return obras.map(function (o) {
          var descs = deAqui.concat(["en"]).map(function (w) { return o.descs[w]; }).filter(Boolean);
          var anio = anioDe(descs.concat(Object.keys(o.paginas).map(function (w) { return o.paginas[w]; })));
          var det = {}, director = "";
          if (categoria === "peliculas") {
            var m = /\bby ([^,;()]+)$/i.exec(o.descs.en || "") || /dirigida por ([^,;()]+)$/i.exec(o.descs.es || "")
              || /dirigida per ([^,;()]+)$/i.exec(o.descs.ca || "");
            if (m) { director = m[1].trim(); det.director = director; }
            if (anio) det.estreno = anio;
          }
          if (o.expansion) det.genero = ["Expansión"];
          var img = o.minis.en || o.minis.ca || "";
          var s = {
            clave: "wp:" + o.clave, fuente: "Wikipedia", titulo: o.titulo, fama: o.fama, otroNombre: o.otroNombre || 0,
            linea: unir([anio, director, o.expansion ? t("Expansión") : ""]) || descs[0] || "", mini: img, portada: img, det: det
          };
          if (categoria === "videojuegos") {
            /* Por orden: Steam, Wikipedia (si es vertical) y Twitch. Si ninguna carga, al elegirlo se pregunta a las de más. */
            var num = o.numeros || {}, varias = [];
            if (num.steam) varias.push(deSteam(num.steam));
            if (img) varias.push({ mini: img, ligera: "", portada: img });
            var enIngles = o.titulos.en || o.titulo;
            varias = varias.concat(deTwitch([num.twitch || "", enIngles]));
            if (varias.length) s.imagenes = varias;
            s.masImagenes = function () { return masDeJuego(enIngles, !!num.steam); };
          }
          /* Había imagen, pero no vertical, y no hay otra: se dice al elegirla. */
          if (!img && !imagenes(s).length && o.descartada) s.sinVertical = true;
          if (o.paginas.en) {
            /* Los géneros salen de las categorías de la página inglesa y se piden solo al elegirla. */
            s.completar = function (senal2) {
              return pedir("Wikipedia", api("en") + consulta({
                action: "query", format: "json", formatversion: 2, origin: "*", redirects: 1,
                titles: o.paginas.en, prop: "categories", cllimit: "max", clshow: "!hidden"
              }), null, senal2).then(function (d) {
                var p = d && d.query && d.query.pages && d.query.pages[0];
                var cats = ((p && p.categories) || []).map(function (c) { return String(c.title).replace(/^[^:]+:/, ""); }).filter(conf.vale);
                var g = generos(cats, conf.tabla, conf.lista, 4);
                if (o.expansion) g.unshift("Expansión");
                return g.length ? { genero: g } : {};
              });
            };
          }
          return s;
        });
      });
    };
  }

  /* ---------- OpenStreetMap: sitios de comer ----------
     Photon es el buscador de OpenStreetMap hecho para ir escribiendo (el otro, Nominatim, no lo permite). Trae el punto,
     la ciudad y la dirección; el tipo de cocina se pide al elegirlo. https://github.com/komoot/photon */
  var COCINAS = [
    [/tapas|pintxo/, "Tapas"], [/catalan/, "Catalana"], [/spanish|regional/, "Española"], [/mediterran/, "Mediterránea"], [/paella|rice/, "Arrocería"],
    [/barbecue|grill|steak/, "Asador"], [/seafood|fish/, "Marisco"], [/pizza/, "Pizzería"], [/italian|pasta/, "Italiana"], [/ramen/, "Ramen"], [/sushi/, "Sushi"],
    [/japanese/, "Japonesa"], [/chinese|dumpling/, "China"], [/korean/, "Coreana"], [/thai/, "Tailandesa"], [/indian/, "India"], [/mexican|tacos?/, "Mexicana"],
    [/peruvian/, "Peruana"], [/kebab/, "Kebab"], [/arab|lebanese|moroccan|syrian/, "Árabe"], [/burger/, "Hamburguesas"], [/vegetarian|vegan/, "Vegetariana"],
    [/brunch|breakfast/, "Brunch"], [/coffee/, "Cafetería"], [/ice_cream|cake|dessert|donut|crepe|waffle|pastry|chocolate/, "Postres"]
  ];
  var LOCALES = { restaurant: "", fast_food: "", food_court: "", cafe: "Cafetería", bar: "Bar", pub: "Bar", biergarten: "Bar", ice_cream: "Postres" };
  function deCocina(tipo, cuisine) {
    var l = COCINAS.filter(function (c) { return c[0].test(cuisine); }).map(function (c) { return c[1]; }).slice(0, 3);
    return l.length ? l : LOCALES[tipo] ? [LOCALES[tipo]] : [];
  }
  /* desde: por qué zona se mira; si no se dice, la del último punto marcado (se manda a 1 km, no el sitio); null, ninguna */
  function redondo(z) { return z ? { lat: Math.round(z.lat * 100) / 100, lng: Math.round(z.lng * 100) / 100 } : null; }
  function sitios(texto, senal, desde) {
    var z = desde === undefined ? MR.mapa.zona() : desde, zona = z ? { lat: z.lat.toFixed(2), lon: z.lng.toFixed(2), zoom: 12 } : {};
    var url = "https://photon.komoot.io/api/?" + consulta(Object.assign({ q: texto.trim(), limit: 10 }, zona))
      + Object.keys(LOCALES).map(function (k) { return "&osm_tag=amenity:" + k; }).join("");
    return pedir("OpenStreetMap", url, null, senal).then(function (d) {
      return ((d && d.features) || []).map(function (x, i) {
        var a = x.properties || {}, c = (x.geometry && x.geometry.coordinates) || [], punto = MR.puntoLimpio({ lat: Number(c[1]), lng: Number(c[0]) });
        if (!a.name || !punto || !c.length) return null;
        var ciudad = a.city || a.town || a.village || a.locality || a.county || "";
        var calle = a.street ? a.street + (a.housenumber ? ", " + a.housenumber : "") : "";
        var det = { punto: punto, ciudad: String(ciudad).slice(0, 80), direccion: String(calle).slice(0, 120), cocina: deCocina(a.osm_value, "") };
        var osm = /^[NWR]$/.test(a.osm_type) && /^\d+$/.test(String(a.osm_id)) ? a.osm_type + a.osm_id : "";
        return {
          clave: "osm:" + (osm || punto.lat + "," + punto.lng), fuente: "OpenStreetMap", titulo: String(a.name).trim().slice(0, 300), fama: 1000 / (i + 1),
          linea: unir([calle, ciudad, a.countrycode && a.countrycode !== "ES" ? a.country : ""]), mini: "", portada: "", det: det,
          completar: osm ? cocinaDe(osm, a.osm_value) : null
        };
      }).filter(Boolean);
    });
  }
  function cocinaDe(osm, tipo) {
    return function () {
      return MR.mapa.cocinaDe(osm).then(function (cuisine) { var l = deCocina(tipo, cuisine); return l.length ? { cocina: l } : {}; });
    };
  }
  /* Lo mismo con el buscador del mapa, que solo admite una pregunta cada vez: por eso va con un botón. */
  function sitiosAMano(texto, desde) {
    return MR.mapa.buscar(texto, redondo(desde === undefined ? MR.mapa.zona() : desde)).then(function (l) {
      return MR.mapa.primeroDeComer(l).map(function (x) {
        return {
          otraCosa: !MR.mapa.deComer(x),   /* (un pueblo o una calle que se llaman igual) */
          clave: "osm:" + (x.osm || x.punto.lat + "," + x.punto.lng), fuente: "OpenStreetMap", titulo: x.nombre, linea: unir([x.direccion, x.ciudad]) || x.resto, fama: 0, mini: "", portada: "",
          det: { punto: x.punto, ciudad: x.ciudad, direccion: x.direccion, cocina: deCocina(x.tipo, "") }, completar: x.osm ? cocinaDe(x.osm, x.tipo) : null
        };
      });
    });
  }
  /* Dónde puede estar un sitio que ya está apuntado (js/completar.js). rapido: en Photon, que busca a ojo y trae también otros que no tienen
     nada que ver (esos se quitan); si no, en el buscador del mapa, que entiende las ciudades en cualquier idioma. Con su ciudad no se
     dice por qué zona se mira. */
  function sitio(f, rapido) {
    var ciudad = String((f.det || {}).ciudad || "").trim(), texto = String(f.titulo || "").trim() + (ciudad ? ", " + ciudad : ""), desde = ciudad ? null : undefined;
    if (!rapido) return sitiosAMano(texto, desde);
    var control = new AbortController(), reloj = setTimeout(function () { control.abort(); }, FUENTES.comer[0].maximo);
    return sitios(texto, control.signal, desde).finally(function () { clearTimeout(reloj); }).then(function (l) {
      return l.filter(function (s) { return MR.coinciden(f, s) >= 0 && (Math.min(parecido(f.titulo, s.titulo), parecido(s.titulo, f.titulo)) < 3 || esErrata(f.titulo, s.titulo)); });
    });
  }

  /* ---------- Viajes: a dónde ----------
     Los países los sabe decir el navegador en cualquier idioma, sin preguntar a nadie. Las ciudades, las islas y las
     regiones salen de Photon, que las da con el nombre de allí («London», «Firenze»); al elegir una se pregunta
     una vez cómo se llama en el idioma de la web. */
  var PAISES = ("AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ "
    + "EC EE EG ER ES ET FI FJ FM FO FR GA GB GD GE GH GI GL GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KZ "
    + "LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PF PG PH PK PL PR PS PT PW PY "
    + "QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VN VU WS XK YE ZA ZM ZW").split(" ");
  function pais(codigo, escrito) {
    try { return new Intl.DisplayNames([MR.idioma], { type: "region" }).of(codigo) || escrito || ""; } catch (e) { return escrito || ""; }
  }
  /* El país que se ha escrito, en castellano, catalán o inglés, con su nombre en el idioma de la web; "" si no es ninguno.
     Los que no salen en la lista de países y se escriben como si lo fueran se dejan tal cual. */
  var comoPais = null, CASI = /^(?:escocia|inglaterra|anglaterra|gales|gal les|irlanda del nor(?:te|d)|holanda|ee ?uu|usa)$/;
  MR.nombrePais = function (texto) {
    if (!comoPais) {
      comoPais = {};
      ["es", "ca", "en"].forEach(function (i) {
        try { var n = new Intl.DisplayNames([i], { type: "region" }); PAISES.forEach(function (c) { comoPais[MR.claveTitulo(n.of(c))] = c; }); } catch (e) { /* un navegador que no los sabe */ }
      });
    }
    var k = MR.claveTitulo(texto);
    return comoPais[k] ? pais(comoPais[k], texto) : CASI.test(k) ? texto.trim() : "";
  };
  function destinos(texto, senal) {
    var q = MR.normalizar(texto.trim());
    var paises = PAISES.map(function (c) { return pais(c, ""); }).filter(function (n) { return n && MR.normalizar(n).indexOf(q) === 0; }).map(function (n) {
      return { clave: "pais:" + MR.normalizar(n), fuente: "OpenStreetMap", titulo: n, linea: MR.t("País"), fama: 2000, mini: "", portada: "", det: { pais: n }, completar: null };
    });
    var url = "https://photon.komoot.io/api/?" + consulta({ q: texto.trim(), limit: 20 }) + "&osm_tag=place&osm_tag=boundary:administrative";
    return pedir("OpenStreetMap", url, null, senal).then(function (d) {
      return paises.concat(((d && d.features) || []).map(function (x, i) {
        var a = x.properties || {}, nombre = String(a.name || "").trim().slice(0, 120);
        if (!nombre || !/^(city|state|other|county|district)$/.test(a.type) || (a.osm_key === "place" && !/^(city|town|village|island|archipelago|state|region|province)$/.test(a.osm_value))) return null;
        var p = pais(a.countrycode, a.country), osm = /^[NWR]$/.test(a.osm_type) && /^\d+$/.test(String(a.osm_id)) ? a.osm_type + a.osm_id : "";
        return {
          clave: "osm:" + (osm || nombre + i), fuente: "OpenStreetMap", titulo: nombre, linea: unir([a.state && a.state !== nombre ? a.state : "", p]), fama: 1000 / (i + 1), mini: "", portada: "",
          otroNombre: 2, det: { destino: nombre, pais: p },
          completar: osm ? function () { return MR.mapa.nombreDe(osm).then(function (n) { return n ? { titulo: n, destino: n } : {}; }); } : null
        };
      }).filter(Boolean));
    }).catch(function (e) { if (!paises.length || (e && e.name === "AbortError")) throw e; return paises; });
  }

  var FUENTES = {
    /* imagenes: de dónde más salen imágenes (solo reciben la petición de la imagen);
       enteros: por cuántos títulos conocidos se le pregunta además de por lo escrito (ver «completar»);
       maximo: lo que se la espera, en ms, si es menos de lo normal; aMano: a quién preguntar con un botón cuando
       no contesta o no sale nada (no se le puede preguntar con cada letra);
       sinImagen: no trae ninguna, así que no se le piden portadas;
       repuesto: a quién se le pregunta lo mismo si no contesta;
       varias: lo mismo que «buscar», con varios textos en una sola petición;
       juntos: varios títulos enteros en una sola petición, que da una lista para todos;
       extra: a quién más se le pregunta por el título de una obra cuando hace falta otra portada */
    libros: [{ nombre: "Open Library", enteros: 3, juntos: variosDeOpenLibrary, buscar: openLibrary, maximo: 5000, extra: ["Apple Books"], repuesto: { nombre: "Apple Books", buscar: librosDeApple } }, { nombre: "MangaBaka", buscar: mangabaka }],
    manga: [anilist(["MANGA", "ONE_SHOT"])],
    manhwa: [anilist(["MANGA", "ONE_SHOT"])],
    series: [{ nombre: "TVmaze", enteros: 2, buscar: tvmaze }],
    peliculas: [{ nombre: "Wikipedia", enteros: 1, buscar: wikipedia("peliculas") }],
    comer: [{ nombre: "OpenStreetMap", buscar: sitios, sinImagen: true, maximo: 4500, aMano: sitiosAMano }],
    viajes: [{ nombre: "OpenStreetMap", buscar: destinos, sinImagen: true, maximo: 4500 }],
    videojuegos: [{ nombre: "Wikipedia", enteros: 1, buscar: wikipedia("videojuegos"), imagenes: ["Steam", "Twitch"], extra: ["CheapShark", "Microsoft Store"], repuesto: { nombre: "Microsoft Store", buscar: juegosDeXbox } }]
  };

  /* Lo probable que es que se busque esa. (Un manga cuando se busca un manhwa, o al revés, tiene que ser bastante más conocido para ir delante.) */
  function peso(texto, s, categoria) { return puntos(s.fama, notaDe(texto, s)) * (s.categoria && s.categoria !== categoria ? 0.1 : 1); }
  /* Ordena lo de cada fuente por lo probable que es y lo junta alternándolas, porque cada una mide la fama a su manera.
     Pero no a ciegas: si lo siguiente de una lleva lo escrito en palabras enteras (o es un título conocido) y lo de la otra solo
     empieza por esas letras, va antes la primera: con «it», «It Ends With Us» antes que «Itai no wa Iya nanode…».
     Quita repetidos (y lo que, sin más dato que el título, se llama como otra que sí los trae) y, si algo se parece a lo escrito
     (aunque sea con una errata), lo que no se parece. De los libros, además, los registros repetidos de una misma fuente: Open Library
     tiene a veces varios del mismo, así que tras el primero de un título solo pasan los que firma otra persona (son otro libro). */
  function mezclar(partes, texto, categoria) {
    var listas = partes.filter(Boolean).map(function (l) {
      return l.map(function (s, i) { return { s: s, i: i, p: peso(texto, s, categoria) }; })
        .sort(function (a, b) { return b.p - a.p || a.i - b.i; }).map(function (x) { return x.s; });
    }), todas = [], vistos = {}, conDatos = {};
    function lejos(s) { return s.conocida || enPalabras(texto, s.titulo) ? 0 : 1; }
    for (var turno = 0, quedan = true; quedan;) {
      var mejor = -1, m = 9;
      for (var j = 0; j < listas.length; j++) {
        var n = (turno + j) % listas.length, s = listas[n][0];
        if (s && lejos(s) < m) { m = lejos(s); mejor = n; }
      }
      quedan = mejor >= 0;
      if (quedan) { todas.push(listas[mejor].shift()); turno = (mejor + 1) % listas.length; }
    }
    var firmados = {};   /* fuente|título → los apellidos de quien firma los que ya han salido */
    function apellido(s) { return palabras(String((s.det && s.det.autor) || "").split(",")[0]).pop() || ""; }
    todas.forEach(function (s) { if (s.linea) conDatos[MR.claveTitulo(s.titulo)] = true; });
    var unicas = todas.filter(function (s) {
      var t = MR.claveTitulo(s.titulo), k = t + "|" + MR.normalizar(s.linea), antes = categoria === "libros" && firmados[s.fuente + "|" + t], a = apellido(s);
      if (vistos[k] || (!s.linea && !s.mini && !s.portada && conDatos[t]) || (antes && (!a || antes[a]))) return false;
      vistos[k] = true;
      if (categoria === "libros") (firmados[s.fuente + "|" + t] = antes || {})[a] = true;
      return true;
    });
    var tal = unicas.some(function (s) { return !s.errata && notaDe(texto, s) < 3; });
    var suyas = unicas.filter(function (s) { return s.errata ? s.errata < 2 || !tal : notaDe(texto, s) < 3 || esErrata(texto, s.titulo); }), lista = suyas.length ? suyas : unicas;
    /* (la que se llama justo como lo escrito no se queda fuera por poco conocida: si no ha entrado ninguna, va en el último sitio) */
    var k = MR.claveTitulo(texto), igual = function (s) { return MR.claveTitulo(s.titulo) === k; }, fuera = lista.slice(TOPE).filter(igual)[0];
    if (fuera && !lista.slice(0, TOPE).some(igual)) lista = lista.slice(0, TOPE - 1).concat(fuera);
    return lista.slice(0, TOPE).map(function (s) {
      /* (una obra conocida que la fuente da toda en mayúsculas, «ELDEN RING», se escribe como aquí) */
      var n = /\p{Ll}/u.test(s.titulo) ? "" : MR.escritoAqui(s.categoria || categoria, s.titulo);
      return n && n !== s.titulo ? Object.assign({}, s, { titulo: n }) : s;
    });
  }

  /* Los títulos muy conocidos (js/famosas.js) que pueden ser lo que se está escribiendo, de más a menos probable: los que empiezan así
     («naru» → «Naruto»; por otro de sus nombres, «el juego del cal» → «El juego del calamar») y, detrás, los que llevan una palabra
     que empieza así («calam»: «dentro»). → [{ n, k, pide, corto, obra, dentro, otra }], con el nombre por el que hay que preguntar: TVmaze no
     sabe que ese es «Squid Game» («k2» es el título sin la «s» de «Assassin's»: quien escribe «assassin cre» busca ese).
     Si ya está escrito entero no hay nada que completar: solo ese, si se pregunta por otro nombre o si tiene más de uno. Entonces
     («escrito») no hace falta preguntar otra vez: basta con mirar si lo que contesten es esa obra, se llame allí como se llame.
     («otra»: las demás de la saga que se ha escrito; por ellas solo se pregunta donde se puede hacer de una vez.)
     (Menos si está escrito a su manera, «boys abyss» por «Boy's Abyss»: hay fuentes que sin el apóstrofo no lo encuentran.) */
  /* (con el número en cifras: «final fantasy 7» es «Final Fantasy VII», y «8 apellidos», «Ocho apellidos vascos») */
  function cifras(x) { return x.kc || (x.kc = conCifras(x.k.split(" ")).join(" ")); }
  /* (y sin la «y» de en medio: «law and order» es «Law & Order») */
  function sinLaY(x) { return x.ky || (x.ky = sinY(x.k.split(" ")).join(" ")); }
  /* (y el nombre de la saga: «Fallout 4», «Uncharted 2: El reino de los ladrones»; SAGAS, los que así no se ven: «Mario Kart Wii») */
  var SAGAS = { videojuegos: ["Pokémon", "Zelda", "Super Mario", "Mario Kart", "Donkey Kong", "Kirby", "Sonic", "Metroid", "Crash", "NBA 2K", "Lego"] };
  function saga(x) { var s = x.n.replace(/\s*:.*$/, "").replace(/\s+(?:\d{1,2}|[IVX]+)$/, ""); return (x.corto && !x.saga) || s === x.n ? "" : MR.claveTitulo(s); }
  /* Los títulos conocidos por alguna de sus claves («de»: cómo se saca cada una, de la que más vale a la que menos): Map clave → el
     primero que la lleva. Se hace una vez y queda en la propia lista, que al leer una nota pegada se pregunta por cada línea. */
  function indice(todos, nombre, de) {
    var por = todos[nombre];
    if (!por) {
      por = todos[nombre] = new Map();
      de.forEach(function (sacar) { todos.forEach(function (x) { var k = sacar(x); if (k && !por.has(k)) por.set(k, x); }); });
    }
    return por;
  }
  /* El título conocido que es justo lo escrito (a: su clave), también con el número de la otra manera, «los cien», sin la «y», o sin decir que
     es la «parte» 2. (maneras: esas cuatro, si se va a mirar en más de una lista) */
  function sinParte(k) { return MR.sinParte(k.split(" ")).join(" "); }
  function maneras(a) { var ps = a.split(" "), n = conCifras(ps).join(" "); return [a, n, sinY(ps, true).join(" "), sinParte(n)]; }
  function elEscrito(todos, a, suyas) {
    var por = indice(todos, "porNombre", [function (x) { return x.k; }, function (x) { return x.k2; }, function (x) { return !x.corto && cifras(x); }, function (x) { return !x.corto && sinLaY(x); }, function (x) { return !x.corto && sinParte(cifras(x)); }]);
    var m = suyas || maneras(a);
    return por.get(a) || por.get(m[1]) || por.get(m[2]) || por.get(m[3]);
  }
  /* Lo que se pregunta muchas veces seguidas (al leer una lista, cada trozo de cada línea), ya contestado: clave → respuesta */
  var MUCHAS = 30000;
  function yaDicho(como) {
    var ya = new Map();
    return function (x) {
      if (ya.has(x)) return ya.get(x);
      if (ya.size >= MUCHAS) ya.clear();
      var r = como(x);
      ya.set(x, r);
      return r;
    };
  }
  function deSaga(c, a) {
    return indice(MR.famosas(c), "porSaga", [saga].concat((SAGAS[c] || []).map(function (s) { var k = MR.claveTitulo(s); return function (y) { return (" " + y.k + " ").indexOf(" " + k + " ") >= 0 ? k : ""; }; }))).get(a);
  }
  /* de qué es un título: [{ c: categoría, puesto }], de donde lo es más a donde menos */
  var SOLO_DICHO = 1e5;
  var susCategorias = yaDicho(function (titulo) {
    var a = MR.claveTitulo(titulo), l = [], m = a && maneras(a), sin = a && (/^(.+) \d{1,2}$/.exec(m[3]) || [])[1];
    if (a) Object.keys(FUENTES).forEach(function (c) {
      var todos = MR.famosas(c), x = elEscrito(todos, a, m), suya = x || deSaga(c, a);
      /* «Dune 2» no es el título de ninguna, sino cómo se dice: detrás de las que se llaman así de verdad, por lo conocida que es «Dune» y, de un
         libro, que se dice menos, detrás de las demás */
      if (x && x.corto && x.saga && !empieza(a, MR.claveTitulo(x.pide))) l.push({ c: c, puesto: SOLO_DICHO * (c === "libros" ? 2 : 1) + (elEscrito(todos, sin) || x).obra.puesto });
      else if (suya) l.push({ c: c, puesto: suya.obra.puesto + (x ? 0 : todos.length * 9) });
    });
    /* (y si solo es un libro, puede ser también lo que se llama como la saga: «Juego de tronos 2» es más bien la temporada) */
    if (l.length && l.every(function (y) { return y.puesto >= SOLO_DICHO * 2; })) Object.keys(FUENTES).forEach(function (c) {
      var x = c !== "libros" && elEscrito(MR.famosas(c), sin);
      if (x) l.push({ c: c, puesto: SOLO_DICHO * 2 + x.obra.puesto });
    });
    return l.sort(function (u, v) { return u.puesto - v.puesto; });
  });
  /* La saga que se llama así (js/sagas.js), con artículo o sin él */
  function laSaga(categoria, k) {
    var todos = MR.famosas(categoria), por = todos.sagas;
    if (!por) { por = todos.sagas = new Map(); MR.sagas(categoria).forEach(function (z) { z.nombres.forEach(function (w) { var kw = MR.claveTitulo(w); por.set(kw, z); if (!por.has(kw.replace(ARTICULO, ""))) por.set(kw.replace(ARTICULO, ""), z); }); }); }
    return por.get(k) || por.get(k.replace(ARTICULO, ""));
  }
  /* Los títulos de la saga que se llama así («harry potter»), para elegir: los que aún no tienes, por orden (los juegos y las que van por su
     número, del más conocido al que menos: quien escribe «gta» no busca el primero), y detrás los que ya tienes. (medias: a medio escribir) */
  function losSuyos(categoria, a, medias) {
    var s = laSaga(categoria, a), todos = MR.famosas(categoria);
    if (!s && medias) s = todos.sagas.get(Array.from(todos.sagas.keys()).filter(function (k) { return empieza(a, k); })[0]);
    return !s ? [] : s.titulos.map(function (t, i) {
      var x = t[0] && elEscrito(todos, MR.claveTitulo(t[0]));
      return x && { x: x, orden: s.numero || categoria === "videojuegos" ? x.obra.puesto : i, tienes: MR.yaTienes(categoria, x.obra.map(function (o) { return o.n; })) ? 1 : 0 };
    }).filter(Boolean).sort(function (u, v) { return u.tienes - v.tienes || u.orden - v.orden; }).map(function (u) { return u.x; });
  }
  /* ¿El título conocido «ya» lo es de verdad, o solo es el nombre de la saga? Lo es si es uno de los suyos («dune», «gta»), o si se sabe cómo
     se llama en otro idioma: «El señor de los anillos», el libro entero. «Harry Potter», no. */
  function esTitulo(ya, las) {
    return !!ya && (!las.length || ya.corto || las.some(function (x) { return x.obra === ya.obra; }) || ya.obra.filter(function (o) { return !o.corto; }).length > 1);
  }
  function comoOtra(x) { return { n: x.n, k: x.k, pide: x.pide, corto: false, obra: x.obra, otra: true }; }
  /* «la segunda de Dune»: el título que hace el número n (0: la última) de una saga, o de un título conocido con el número detrás; "" si no se
     sabe. porNumero: es «el episodio 5», que solo se dice de las que van por su número. (x: categoría|clave del nombre|n|porNumero) */
  var enSuSitio = yaDicho(function (x) {
    var ps = x.split("|"), c = ps[0], k = ps[1], n = +ps[2], todos = MR.famosas(c), s = laSaga(c, k), y;
    if (!!ps[3] !== !!(s && s.numero)) return "";
    if (!n) return s && s.todos ? s.titulos[s.titulos.length - 1][0] : "";
    if (s && (s.titulos[n - 1] || [])[0]) return s.titulos[n - 1][0];
    if (!elEscrito(todos, k) && !deSaga(c, k)) return "";
    y = elEscrito(todos, k + " " + n) || todos.find(function (z) { return !z.corto && (cifras(z) + " ").indexOf(k + " " + n + " ") === 0; }) || (n === 1 && enSuSitio(c + "|" + k + "|2|") && elEscrito(todos, k));   /* (hay «primera» si hay segunda: «El primero de Nosotros» es otro título) */
    return y ? y.corto ? y.pide : y.n : "";
  });
  function completar(categoria, texto) {
    var a = MR.claveTitulo(texto), una = [], otra = [], puestas = new Map();
    if (!a) return [];
    /* (a medias, el número con letras de la última palabra no cuenta: «the set» puede ser «The Settlers») */
    var ac = conCifras(a.split(" "), true).join(" "), ay = sinY(a.split(" "), true).join(" ");
    /* (si es el nombre de una saga, sus títulos: «dune» y, detrás, «Dune: Parte Dos»; «harry potter» no es ninguno, y salen los suyos) */
    var todos = MR.famosas(categoria), ya = elEscrito(todos, a), las = losSuyos(categoria, a);
    if (ya || las.length) {
      var es = esTitulo(ya, las), escrito = es && MR.claveTitulo(ya.pide) === a && MR.normalizar(texto).trim() === MR.normalizar(ya.pide);
      return (!es || (escrito && !las.length && !ya.obra.some(function (o) { return o !== ya && !o.corto; })) ? [] : [{ n: ya.n, k: ya.k, pide: ya.pide, corto: ya.corto, obra: ya.obra, escrito: escrito }])
        .concat(las.filter(function (x) { return !es || x.obra !== ya.obra; }).map(comoOtra));
    }
    if (a.length < MIN) return [];
    var sola = a.indexOf(" ") < 0;   /* (una sola palabra: puede ser un título escrito todo junto, «onepiece») */
    todos.forEach(function (x) {
      if (x.corto && x.saga) return;   /* («dune 2», solo entero) */
      /* (una abreviatura, solo con su primera palabra entera: «gta» es «GTA V», pero «bot» no es «botw») */
      var suya = x.k.split(" ")[0], tal = (empieza(a, x.k) || (!!x.k2 && empieza(a, x.k2))) && (!x.corto || suya.length > 5 || (a + " ").indexOf(suya + " ") === 0);
      /* (o empieza así de otra manera: con la cifra, sin la «y» o todo junto) */
      var esta = tal || (!x.corto && (empieza(ac, cifras(x)) || empieza(ay, sinLaY(x)) || (sola && pegado(a, x.k.split(" ")) < 3)));
      var dentro = !esta && !x.corto && (x.k.indexOf(" " + a) > 0 || (!!x.k2 && x.k2.indexOf(" " + a) > 0));
      /* (de cada obra, uno solo de sus nombres: el primero que empieza así tal cual; si ninguno, el primero que empieza así de otra
         manera, y si tampoco, el primero que lo lleva dentro) */
      var antes = puestas.get(x.obra), rango = tal ? 0 : esta ? 1 : 2;
      if ((!esta && !dentro) || (antes && antes.rango <= rango)) return;
      var suyo = { n: x.n, k: x.k, pide: x.pide, corto: x.corto, obra: x.obra, dentro: dentro, rango: rango };
      if (antes && !antes.dentro) una[una.indexOf(antes)] = suyo;   /* (en el sitio del otro nombre) */
      else { if (antes) otra.splice(otra.indexOf(antes), 1); (esta ? una : otra).push(suyo); }
      puestas.set(x.obra, suyo);
    });
    /* (y en vez del que solo es el nombre de una saga, sus títulos: «canción de hi»; y si ninguno empieza así, los de la saga que sí: «nacidos de la br».
       A medio escribir, tres: que quepa lo demás que empieza así) */
    function losTres(k, medias) { return losSuyos(categoria, k, medias).slice(0, 3).map(comoOtra); }
    una = !una.length ? losTres(a, true) : una.reduce(function (l, x) { return l.concat(esTitulo(x, losSuyos(categoria, x.k)) ? x : losTres(x.k)); }, []);
    var todas = una.concat(otra), obras = new Set();
    todas = todas.filter(function (x) { return !obras.has(x.obra) && obras.add(x.obra); });
    return todas.length ? todas : erratas(todos, a);
  }
  /* ¿Es «a» el principio de «k» con una letra de más, de menos o dos giradas (→ 1), o con una cambiada (→ 2, que pasa menos)? Si no, 0.
     («one peice», «naruot», «atack on titan».) La primera letra ha de ser la buena, y una cifra no es una errata: «persona 4» no es
     «Persona 5». Una letra cambiada o de más al final de lo escrito tampoco cuenta todavía: puede ser cualquier cosa a medio escribir.
     Y si lo escrito no es largo ha de ser la palabra entera: «poter» es «Potter», pero no el principio de «Powerless». */
  var ERRATA_MIN = 5, ERRATA_LARGA = 7, ERRATAS = 2;
  function casiEmpieza(a, k, larga) {
    var i = 0;
    while (i < a.length && a[i] === k[i]) i++;
    if (!i || i === a.length) return 0;
    function letra(c) { return !!c && !/\d/.test(c); }
    /* (lo que queda de lo escrito, saltando «da» letras, es como sigue el título, saltando «dk»; y llega al final de una palabra) */
    function sigue(da, dk) {
      var fin = a.length + dk - da;
      return k.slice(i + dk).indexOf(a.slice(i + da)) === 0 && (larga || fin >= k.length || k[fin] === " ");
    }
    if ((letra(a[i]) && i < a.length - 1 && sigue(1, 0)) || (letra(k[i]) && sigue(0, 1)) || (letra(a[i]) && letra(a[i + 1]) && a[i] === k[i + 1] && a[i + 1] === k[i] && sigue(2, 2))) return 1;
    return letra(a[i]) && letra(k[i]) && i < a.length - 1 && sigue(1, 1) ? 2 : 0;
  }
  /* Si ningún título conocido empieza como lo escrito, puede que haya una letra mal: los dos que más probablemente son. Hay fuentes que
     con una errata no encuentran nada (AniList, Wikipedia), y por su nombre sí. Con menos de cinco letras no se adivina, y es largo
     desde siete; sin contar el artículo, que no dice nada: «the set» son tres letras, y no «The Sting» con una de más. Van primero
     los que empezarían así y las erratas más corrientes; detrás, los que llevan dentro una palabra que empezaría así («zelad») y las
     letras cambiadas; a igualdad, el más conocido. (errata: 1, de las primeras; 2, de las otras, que solo se enseñan si con lo
     escrito tal cual no sale nada: «clown» no trae «The Crown» si hay series que se llaman así.) */
  function erratas(todos, a) {
    var l = [], sola = a.indexOf(" ") < 0, letras = a.replace(ARTICULO, "").length, larga = letras >= ERRATA_LARGA;
    if (letras < ERRATA_MIN) return l;
    function casi(k) { return casiEmpieza(a, k, larga); }
    function mejor(x, y) { return !x ? y : !y ? x : Math.min(x, y); }
    todos.forEach(function (x, orden) {
      if (x.corto) return;
      var ps = x.k.split(" "), suya = mejor(mejor(casi(x.k), casi(x.k.replace(ARTICULO, ""))), sola ? casi(ps.join("")) : 0), dentro = 0;
      if (!suya) ps.forEach(function (w, i) { if (i) dentro = mejor(dentro, casi(ps.slice(i).join(" "))); });
      if (suya || dentro) l.push({ x: x, coste: suya ? suya - 1 : dentro, orden: orden });
    });
    var obras = [];
    return l.sort(function (u, v) { return u.coste - v.coste || u.orden - v.orden; }).filter(function (c) { var nueva = obras.indexOf(c.x.obra) < 0; if (nueva) obras.push(c.x.obra); return nueva; })
      .slice(0, ERRATAS).map(function (c) { return { n: c.x.n, k: c.x.k, pide: c.x.pide, corto: false, obra: c.x.obra, dentro: true, errata: 1 + c.coste, rango: 3 }; });
  }
  /* Lo escrito puede ser un título muy conocido… de otra categoría: la ficha nueva se abre en la última que se usó, y quien viene de
     apuntar una serie y escribe «elden ring» no busca una serie. → [{ categoria, x, entero }], dos como mucho, del más al menos
     conocido: en cada una, el que se llama justo así o, con cinco letras o más, el primero que empieza así. Si también es un título de
     aquí, nada; si alguno de aquí (conocidos) empieza así, uno solo, y que sea el título entero. Entre manga y manhwa no, que eso ya
     lo dice AniList; ni apuntando un sitio o un viaje, que se llaman de cualquier manera. */
  var OTRA_MIN = 5, OTRA_ESPERA = 800, COMICS = ["manga", "manhwa"];
  function enOtras(categoria, texto, conocidos) {
    var a = MR.claveTitulo(texto), deAqui = MR.famosas(categoria), l = [], empieza = conocidos.some(function (x) { return !x.dentro; });
    if (!a || !deAqui.length || elEscrito(deAqui, a)) return l;
    Object.keys(FUENTES).forEach(function (c) {
      var todos = MR.famosas(c);
      if (c === categoria || !todos.length || (COMICS.indexOf(c) >= 0 && COMICS.indexOf(categoria) >= 0)) return;
      var suyo = elEscrito(todos, a), las = losSuyos(c, a), ya = esTitulo(suyo, las) ? suyo : las[0];   /* («harry potter», apuntando un juego: la primera que te falta) */
      var x = ya || (a.length >= OTRA_MIN && !empieza && completar(c, texto).filter(function (y) { return !y.dentro && !y.corto; })[0]);
      if (x) l.push({ categoria: c, x: x, entero: !!ya, puesto: Math.min(x.obra.puesto, (suyo || x).obra.puesto) });
    });
    return l.sort(function (u, v) { return (v.entero ? 1 : 0) - (u.entero ? 1 : 0) || u.puesto - v.puesto; }).slice(0, empieza ? 1 : 2);
  }
  /* Esa obra, como sugerencia de la otra categoría: dice lo que es («Videojuego · 2022») y, al elegirla, la ficha pasa a serlo. */
  function deOtra(s, h) {
    var nombre = MR.t(MR.cat(h.categoria).singular);
    return Object.assign({}, s, { categoria: h.categoria, deOtra: true, entero: h.entero, linea: MR.normalizar(s.linea).indexOf(MR.normalizar(nombre)) === 0 ? s.linea : unir([nombre, s.linea]) });
  }
  /* Dónde van en la lista: delante si aquí nada empieza como lo escrito; si algo empieza así, una sola y al final, y solo si es el
     título entero («naruto» apuntando un juego: hay juegos de Naruto, y también es un manga). tarde: la lista ya se está viendo; van
     detrás de todo, para que no se mueva nada bajo el dedo. */
  function conOtras(lista, otras, texto, tarde) {
    var ps = otras.filter(function (p) { return !lista.some(function (s) { return s.clave === p.clave; }); });
    var empieza = lista.some(function (s) { return !s.errata && (s.deSaga || notaDe(texto, s) < 2); });
    if (empieza) ps = ps.filter(function (p) { return p.entero; }).slice(0, 1);
    if (!ps.length) return lista;
    return tarde ? lista.concat(ps) : empieza ? lista.slice(0, TOPE - 1).concat(ps) : ps.concat(lista).slice(0, TOPE);
  }
  /* ¿Hay bastante escrito para buscar? Tres letras, o menos si es el título entero de una obra conocida: «It», «Up», «24». */
  function basta(categoria, texto) {
    var t = String(texto || "").trim(), a = MR.claveTitulo(t);
    return t.length >= MIN || (!!a && MR.famosas(categoria).some(function (x) { return !x.corto && x.k === a; }));
  }
  /* Un título conocido que ya lleva la web: solo el nombre, sin datos ni portada. (Por una abreviatura, «gta», va con su nombre entero.) */
  function soloNombre(x) {
    var n = x.corto ? x.pide : x.n;
    return { clave: "propia:" + n, fuente: MR.t("la propia web"), deRepuesto: true, propia: true, titulo: n, linea: "", fama: 0, otroNombre: x.corto || x.otra ? 2 : 0, deSaga: !!x.otra, mini: "", portada: "", det: {}, completar: null };
  }
  /* El que ya está escrito entero no se propone, si solo se sabe el nombre: no hay nada que poner. Menos con los demás de su saga detrás: «Dune»,
     «Dune: Parte Dos»… (Con «final fantasy 7» sí, que se escribe «Final Fantasy VII».) */
  function yaEscrito(texto, s, conocidos) { return MR.claveTitulo(texto) === MR.claveTitulo(s.titulo) && !conocidos.some(function (x) { return x.otra; }); }
  /* Si no contesta nadie, al menos esos */
  function sinNadie(categoria, texto) {
    var l = completar(categoria, texto);
    return l.map(soloNombre).filter(function (s) { return !yaEscrito(texto, s, l); }).slice(0, TOPE);
  }
  /* Por varios títulos enteros: uno a uno o, si la fuente sabe («juntos»), todos en una sola petición. → una promesa por título */
  function enteros(fuente, piden) {
    if (!fuente.juntos || piden.length < 2) return piden.map(function (q) { return entera(fuente, q); });
    var p = entera({ nombre: fuente.nombre, maximo: fuente.maximo, buscar: function (q, senal) { return fuente.juntos(piden, senal); } }, piden.join(" | "));
    return piden.map(function () { return p; });
  }
  function entera(fuente, q) {
    var k = fuente.nombre + "|" + MR.idioma + "|" + q, p = enteras.get(k);
    if (!p) {
      var control = new AbortController(), reloj = setTimeout(function () { control.abort(); }, fuente.maximo || ESPERA_MAX);
      p = fuente.buscar(q, control.signal, true).finally(function () { clearTimeout(reloj); });
      enteras.set(k, p);
      p.catch(function () { enteras.delete(k); });
    }
    return p;
  }
  /* Pone delante de lo que ha contestado una fuente los títulos conocidos que pueden ser lo escrito. r: lo que ha contestado por lo
     escrito y por cada uno de «conocidos» (una lista, o { fallo }). Los que empiezan como lo escrito van delante, en su orden; los demás,
     donde les toque por lo conocidos que son. Si la fuente no tiene alguno, va solo su nombre.
     sinPreguntar: más títulos conocidos, por los que no se ha preguntado: valen si salen con lo escrito y, si no, solo con su nombre. */
  function ordenar(r, texto, conocidos, sinPreguntar, categoria) {
    var todos = conocidos.concat(sinPreguntar || []), lista = [], vistas = {}, fama = 1, suyo = r[0].fallo ? [] : r[0];
    /* el nombre de ese título conocido con el que la fuente llama a lo que ha contestado: su título u otro de los que le sabe
       («nombres»: Open Library da el de la obra, «The Way of Kings», y el de la edición de aquí) */
    function suNombre(x, y) {
      return [y.titulo].concat(y.nombres || []).filter(function (n) { var k = MR.claveTitulo(n); return x.obra.some(function (o) { return !o.corto && o.k === k; }); })[0] || "";
    }
    /* cuánto se parece a ese título conocido lo que ha contestado la fuente: es esa obra si se llama como cualquiera de sus nombres.
       (Si lleva ese nombre sin empezar por él, solo con poco más: «Tom Clancy's Rainbow Six Siege» sí, «Lessons Inspired by Mistborn: The Final Empire» no.) */
    function nota(x, y) {
      var n = parecido(x.pide, y.titulo);
      if (suNombre(x, y)) return 0;
      return Math.min(n === 2 && palabras(y.titulo).length > palabras(x.pide).length + 2 ? 3 : n, y.otroNombre || 3);
    }
    r.forEach(function (l) { if (!l.fallo) l.forEach(function (s) { fama = Math.max(fama, s.fama || 0); }); });
    todos.forEach(function (x, i) {
      /* (si por ese título no ha contestado, se mira como los demás: en lo que ha salido con lo escrito) */
      var propia = i < conocidos.length && !r[i + 1].fallo, l = propia ? r[i + 1] : suyo;
      /* de lo que ha contestado, la obra que se llama así (o, si no hay ninguna, la que lleva ese nombre en el suyo); si hay varias, la más probable */
      var s = l.map(function (y) { return { y: y, n: nota(x, y) }; }).filter(function (c) { return c.n < (propia ? 3 : 1); })
        .sort(function (a, b) { return a.n - b.n || peso(x.pide, b.y, categoria) - peso(x.pide, a.y, categoria); }).map(function (c) { return c.y; })[0];
      var suya = s ? Object.assign({}, s) : soloNombre(x), k = s ? MR.claveTitulo(s.titulo) : "";
      if (vistas[suya.clave] || (!s && yaEscrito(texto, suya, todos))) return;
      vistas[suya.clave] = true;
      /* allí se llama de otra manera: si es otro de sus nombres, se enseña con el que se está escribiendo y el de allí debajo; si no
         («lol», o «The Witcher 3: Wild Hunt»), con el suyo */
      if (s && k !== x.k) {
        var otro = x.corto ? "" : suNombre(x, s);
        if (otro) { suya.titulo = x.n; if (MR.claveTitulo(otro) !== x.k) suya.linea = unir([otro, s.linea]); suya.otroNombre = 0; }
        else suya.otroNombre = 2;
      }
      if (x.otra) { suya.deSaga = true; suya.otroNombre = suya.otroNombre || 2; }   /* (es de la saga que se ha escrito, se llame como se llame: «En busca del arca perdida») */
      if (x.errata) suya.errata = x.errata;   /* (no se llama como lo escrito, pero casi: se queda en la lista) */
      if (!x.dentro) { suya.fama = fama * 10 * (todos.length - i) / PESO[notaDe(texto, suya)]; suya.conocida = true; }
      lista.push(suya);
    });
    lista = lista.concat(suyo.filter(function (s) { return !vistas[s.clave]; }));
    lista.coja = r.some(function (l) { return !!l.fallo; });   /* (algo no ha contestado: no es para recordarla) */
    return lista;
  }
  /* Pregunta a una fuente por lo escrito y, a la vez, por los títulos conocidos que pueden ser. */
  function preguntar(fuente, texto, conocidos, senal, categoria, sinPreguntar) {
    var piden = conocidos.map(function (x) { return x.pide; });
    if (!piden.length && !(sinPreguntar || []).length) return fuente.buscar(texto, senal);
    return (fuente.varias ? fuente.varias([texto].concat(piden), senal) : Promise.all([fuente.buscar(texto, senal)].concat(enteros(fuente, piden))
      .map(function (p) { return p.catch(function (e) { return { fallo: e }; }); }))).then(function (r) {
      if (r.every(function (x) { return x.fallo; })) throw r[0].fallo;
      return ordenar(r, texto, conocidos, sinPreguntar, categoria);
    });
  }

  /* En cuánto se puede volver a preguntar a alguna de estas fuentes, en ms. */
  function espera(fuentes) { return Math.max(3000, Math.min.apply(null, fuentes.map(function (f) { return pausas[f.nombre] || 0; })) - Date.now() + 200); }

  /* Busca y va avisando: alLlegar({ lista, cargando, fallo, aMedias, falta, espera }). fallo: no ha contestado ninguna fuente; aMedias: alguna no;
     falta: el nombre de la principal, si no ha contestado (o no a todo) y nadie lo ha hecho por ella: a la lista puede faltarle algo;
     «espera», en cuánto se les puede volver a preguntar. sinOtras: solo en esa categoría, sin mirar si lo escrito es de otra.
     Devuelve una función para dejarlo. */
  function buscar(categoria, texto, alLlegar, sinOtras) {
    var fuentes = FUENTES[categoria] || [];
    var limpio = String(texto || "").replace(/\s+/g, " ").replace(/^ /, "");
    function nada() {}
    if (!fuentes.length || !basta(categoria, limpio)) { alLlegar({ lista: [], cargando: false, fallo: false }); return nada; }
    var conocidos = completar(categoria, limpio), escrito = [];
    var clave = [categoria, MR.idioma, MR.normalizar(limpio)].concat(conocidos.filter(function (x) { return x.otra; }).map(function (x) { return x.k; })).join("|");   /* (al guardar una de la saga, cambia el orden) */
    if (conocidos[0] && conocidos[0].escrito) { escrito = conocidos; conocidos = []; }
    /* por cuáles se pregunta a esa fuente (de la saga, solo por el primero, si no lleva lo escrito) y, si no, los que solo se mira si salen: las otras de
       la saga y, sin la fuente principal, los tres primeros (n) */
    function pedidos(f) { return conocidos.slice(0, f.enteros || 0).filter(function (x, i) { return !x.otra || f.juntos || (!i && !empieza(MR.claveTitulo(limpio), x.k)); }); }
    function mirados(sin, n) { return escrito.concat(conocidos.filter(function (x, i) { return sin.indexOf(x) < 0 && (x.otra || (i < n && (!i || !x.dentro))); })); }
    /* (lo de las otras categorías se recuerda aparte, memoriaOtras: lo de esta vale igual cuando se pregunta solo por ella) */
    var hay = sinOtras ? [] : enOtras(categoria, limpio, conocidos);
    if (memoria.has(clave) && (!hay.length || memoriaOtras.has(clave))) {
      alLlegar({ lista: conOtras(memoria.get(clave), hay.length ? memoriaOtras.get(clave) : [], limpio), cargando: false, fallo: false });
      return nada;
    }
    var control = new AbortController(), vivo = true, faltan = fuentes.length, mudas = [], sinRepuesto = false;
    var partes = fuentes.map(function () { return null; });
    var reloj = setTimeout(function () { control.abort(); }, fuentes[0].maximo || ESPERA_MAX);
    /* Si es un título conocido de otra categoría (enOtras), se le pregunta por él a la fuente de allí, con el nombre que se está
       escribiendo (siempre el mismo, letra a letra). otras: null mientras no contestan. La lista de
       aquí las espera un momento (OTRA_ESPERA), para que salgan ya en su sitio; si tardan más, se enseña sin ellas y se añaden detrás
       cuando llegan. flojas: alguna no ha contestado del todo, y no se recuerda. */
    var otras = hay.length ? null : [], dejar = [], ultimo = null, gracia = 0, tarde = false, flojas = false;
    hay.forEach(function (h, i) {
      dejar.push(buscar(h.categoria, h.x.n, function (r) {
        if (r.cargando) return;
        var s = r.lista.filter(function (y) { var k = MR.claveTitulo(y.titulo); return h.x.obra.some(function (o) { return !o.corto && o.k === k; }); })[0];
        if (!s || s.propia || r.fallo || r.aMedias || r.falta) flojas = true;
        hay[i] = deOtra(s || soloNombre(h.x), h);
        if (hay.every(function (y) { return y.deOtra; })) { otras = hay; clearTimeout(gracia); if (vivo && ultimo) ultimo(); }
      }, true));
    });
    function acabar() {
      clearTimeout(reloj);
      /* Sin la fuente principal (ni su repuesto), los títulos conocidos que pueden ser van delante igualmente: con lo que sepa de
         ellos la primera que haya contestado o, si nada, con solo su nombre. */
      var otra = partes.findIndex(function (l, i) { return i > 0 && l.length > 0; });
      if (mudas.indexOf(fuentes[0]) >= 0 && !partes[0].length && otra > 0) {
        partes[otra] = ordenar([partes[otra]], limpio, [], mirados([], 3), categoria);
      }
      var lista = mezclar(partes, limpio, categoria), muda = mudas.indexOf(fuentes[0]) >= 0, nadie = !lista.length && muda;
      var falta = !nadie && ((muda && (!fuentes[0].repuesto || sinRepuesto)) || !!partes[0].coja) ? fuentes[0].nombre : "";
      var entera = !mudas.length && !partes.some(function (l) { return l.coja; });
      ultimo = function () {
        var l = conOtras(nadie ? sinNadie(categoria, limpio) : lista, otras || [], limpio, tarde);
        if (entera) { memoria.set(clave, lista); if (memoria.size > 80) memoria.delete(memoria.keys().next().value); }
        if (entera && hay.length && otras && !flojas) { memoriaOtras.set(clave, otras); if (memoriaOtras.size > 80) memoriaOtras.delete(memoriaOtras.keys().next().value); }
        alLlegar({ lista: l, cargando: false, fallo: nadie, aMedias: mudas.length > 0 && !nadie, falta: falta,
          espera: mudas.length || falta ? espera(mudas.length ? mudas : [fuentes[0]]) : 0 });
      };
      if (otras) ultimo();
      else gracia = setTimeout(function () { tarde = true; ultimo(); }, OTRA_ESPERA);
    }
    fuentes.forEach(function (f, i) {
      Promise.resolve().then(function () { var l = pedidos(f); return preguntar(f, limpio, l, control.signal, categoria, f.enteros ? mirados(l, 0) : []); })
        .then(function (lista) { partes[i] = lista || []; }, function () { partes[i] = []; mudas.push(f); })
        .then(function () {
          faltan--;
          if (!vivo) return;
          var repuesto = fuentes[0].repuesto;
          if (faltan) { alLlegar({ lista: mezclar(partes, limpio, categoria), cargando: true, fallo: false }); return; }
          if (!repuesto || mudas.indexOf(fuentes[0]) < 0) { acabar(); return; }
          /* No ha contestado la principal: se pregunta a su repuesto. Delante, los títulos conocidos que pueden ser, aunque no los tenga
             (por el primero se le pregunta; de otros dos, solo se mira si salen). */
          clearTimeout(reloj); control = new AbortController();
          reloj = setTimeout(function () { control.abort(); }, ESPERA_MAX);
          var l = conocidos.slice(0, 1);
          preguntar(repuesto, limpio, l, control.signal, categoria, mirados(l, 3))
            .catch(function () { sinRepuesto = true; return []; }).then(function (otra) { if (vivo) { partes[0] = otra; acabar(); } });
        });
    });
    return function () { vivo = false; clearTimeout(reloj); clearTimeout(gracia); control.abort(); dejar.forEach(function (d) { d(); }); };
  }

  /* Botón «Buscar una portada»: todas las imágenes verticales que salen con ese título, de todas las fuentes. Además
     de las de cada sugerencia, a las tres primeras se les piden las de más. Va avisando según se comprueban:
     alLlegar({ lista, cargando }), con lista de { clave, titulo, linea, imagen }. Devuelve una función para dejarlo. */
  function portadas(categoria, texto, alLlegar) {
    var vivo = true, buscando = true, enMarcha = 0, vistas = {}, pedidas = {}, lista = [];
    function avisar() { if (vivo) alLlegar({ lista: lista.slice(), cargando: buscando || enMarcha > 0 }); }
    function probar(s, orden) {
      var antes = Promise.resolve(null);
      imagenes(s).forEach(function (im, j) {
        var u = muestra(im);
        if (!u || vistas[u]) return;
        vistas[u] = true; enMarcha++;
        /* (una imagen «siFalla» es el repuesto de la anterior: si aquella ha servido, esta sobra) */
        var previa = antes;
        antes = im.siFalla ? previa.then(function (v) { return v === true ? null : comprobar(im); }) : comprobar(im);
        antes.then(function (v) {
          enMarcha--;
          if (v === true) {
            lista.push({ clave: s.clave + " " + u, titulo: s.titulo, linea: s.linea || "", imagen: im, orden: orden * 100 + j });
            lista.sort(function (a, b) { return a.orden - b.orden; });
          }
          avisar();
        });
      });
    }
    var dejar = buscar(categoria, texto, function (r) {
      buscando = r.cargando;
      r.lista.forEach(function (s, i) {
        probar(s, i);
        /* (a las fuentes de más se les pregunta cuando ya han contestado todas: antes no se sabe cuáles son las tres primeras) */
        if (r.cargando || !s.masImagenes || i > 2 || pedidas[s.clave]) return;
        pedidas[s.clave] = true; enMarcha++;
        extras(s).then(function () { enMarcha--; probar(s, i); avisar(); });
      });
      avisar();
    });
    return function () { vivo = false; dejar(); };
  }

  /* ---------- pasar una sugerencia a la ficha ---------- */
  function vacio(v) { return v === null || v === undefined || v === "" || (Array.isArray(v) && !v.length); }
  function igual(a, b) { return JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b); }
  /* Lo que una sugerencia pone en la ficha queda apuntado en ficha.sug = { clave, fuente, portada, det }, y se guarda
     con ella. Así, al elegir otra obra (ahora o dentro de un mes) se sabe qué era de la anterior y se puede quitar. */
  function apuntado(sug) {
    if (!sug || typeof sug !== "object" || typeof sug.clave !== "string") return null;
    return {
      clave: sug.clave, fuente: typeof sug.fuente === "string" ? sug.fuente : "",
      portada: typeof sug.portada === "string" ? sug.portada : null,
      det: sug.det && typeof sug.det === "object" && !Array.isArray(sug.det) ? MR.clonar(sug.det) : {}
    };
  }
  function campoDe(x, k) { return MR.cat(x.categoria).campos.find(function (c) { return c.id === k; }); }
  /* Elegir una sugerencia deja la ficha como esa obra: su título, su portada (si la trae y es vertical) y los datos
     que da la fuente, en lugar de los que hubiera. Lo que puso la sugerencia anterior y esta no trae, se quita. La
     nota, la opinión, las fechas, las etiquetas y los campos que la fuente no conoce no se tocan.
     Devuelve { ficha, campos, categoria, portada, imagen }: la ficha nueva, las etiquetas de lo rellenado, la
     categoría si ha cambiado y qué ha pasado con la portada: "puesta" (con «imagen»); "pendiente" (hay imagen, pero
     falta verla cargar para saber su forma: se busca con elegirImagen y se pone con ponerPortada); "falta" (las que
     hay no son verticales o no cargan) o "no" (la fuente no trae ninguna). */
  function aplicar(f, s) {
    var x = MR.clonar(f), previa = apuntado(f.sug), campos = [], cambio = null;
    var sug = { clave: s.clave, fuente: s.fuente, portada: null, det: {} };
    x.det = x.det || {};
    if (previa) {
      if (previa.portada && x.portada === previa.portada) x.portada = null;
      Object.keys(previa.det).forEach(function (k) { if (igual(x.det[k], previa.det[k])) delete x.det[k]; });
    }
    x.titulo = s.titulo;
    /* (si ya estaba marcada como expansión, lo sigue siendo aunque la fuente no lo diga) */
    var expansion = MR.esExpansion(f) && !(previa && MR.listaDe(previa.det.genero).indexOf("Expansión") >= 0);
    /* Un manhwa apuntado como manga (o al revés) se cambia de categoría; entre las demás no se toca, si no es una que se ha
       propuesto diciendo que es de otra (deOtra). */
    if (s.categoria && s.categoria !== x.categoria && (s.deOtra || (COMICS.indexOf(s.categoria) >= 0 && COMICS.indexOf(x.categoria) >= 0))) {
      var c = MR.cat(s.categoria);
      x.categoria = c.id;
      x = MR.alCambiarEstado(x, MR.estadoCompatible(c, x.estado));
      x.det = x.det || {};
      cambio = c.id;
    }
    var m = mejor(s), enlace = m && m.vista ? (m.imagen.ligera || m.imagen.portada) : "";
    /* (si ninguna de las suyas sirve pero aún no se ha preguntado a las fuentes de más, sigue pendiente) */
    var portada = enlace ? "puesta" : m || (s.masImagenes && !s.extra) ? "pendiente"
      : imagenes(s).length || s.sinVertical || s.masImagenes ? "falta" : "no";
    if (enlace) { x.portada = enlace; sug.portada = enlace; campos.push("Portada"); }
    Object.keys(s.det || {}).forEach(function (k) {
      var campo = campoDe(x, k);
      if (!campo || vacio(s.det[k])) return;
      x.det[k] = MR.clonar(s.det[k]);
      if (k === "genero" && expansion && x.det[k].indexOf("Expansión") < 0) x.det[k].unshift("Expansión");
      sug.det[k] = MR.clonar(x.det[k]);
      if (campos.indexOf(campo.etiqueta) < 0) campos.push(campo.etiqueta);
    });
    x.sug = sug;
    return { ficha: x, campos: campos, categoria: cambio, portada: portada, imagen: enlace ? m.imagen : null };
  }
  /* ¿Es el mismo título con alguna letra mal? («Breking bat»). Los números han de ser los mismos: «Rocky 2» no es «Rocky 3». */
  function esErrata(uno, otro) {
    var a = MR.claveTitulo(uno).replace(/ /g, ""), b = MR.claveTitulo(otro).replace(/ /g, ""), tope = Math.min(3, Math.floor(b.length / 4)), fila = [], anterior = null, i, j;
    if (a.replace(/\D/g, "") !== b.replace(/\D/g, "") || Math.abs(a.length - b.length) > tope) return false;
    for (j = 0; j <= b.length; j++) fila[j] = j;
    for (i = 1; i <= a.length; i++) {
      var nueva = [i];
      for (j = 1; j <= b.length; j++) {
        nueva[j] = Math.min(fila[j] + 1, nueva[j - 1] + 1, fila[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        /* (dos letras giradas, «naruot», son una errata y no dos) */
        if (anterior && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) nueva[j] = Math.min(nueva[j], anterior[j - 2] + 1);
      }
      anterior = fila; fila = nueva;
    }
    return fila[b.length] <= tope;
  }
  /* Tu título, escrito como en la fuente, si solo cambian las mayúsculas, los acentos o los signos y no llevaba más
     mayúscula que la primera («breaking bad», «Spider man»). No se pierde ningún acento, ni pasa a ir todo en mayúsculas.
     elegida: es esa porque lo has dicho tú; entonces también se corrige una errata (un título en otro idioma, no). */
  function bienEscrito(mio, suyo, elegida) {
    function tildes(x) { return x.normalize("NFD").replace(/[^\u0300-\u036f]/g, "").length; }
    var resto = mio.replace(/^[^\p{L}]*\p{L}/u, "");
    if (elegida && MR.claveTitulo(mio) !== MR.claveTitulo(suyo) && esErrata(mio, suyo)) return suyo;
    return MR.claveTitulo(mio) === MR.claveTitulo(suyo) && resto === resto.toLowerCase() && suyo !== suyo.toUpperCase() && tildes(suyo) >= tildes(mio) ? suyo : mio;
  }
  /* Al revés que «aplicar»: a una ficha que ya está, solo lo que le falta. Se ponen la portada y los campos vacíos; lo
     que ya tiene se queda, aunque la fuente diga otra cosa. El título, si estaba escrito de cualquier manera, pasa a
     escribirse como allí. Queda apuntado en ficha.sug, igual que al elegirla a mano. imagen: la que ya se ha visto que vale, o null;
     mas: lo que haya dado s.completar(); elegida: la ha elegido el usuario entre varias. Devuelve { ficha, campos }, con las
     etiquetas de lo que se ha puesto. */
  function rellenar(f, s, imagen, mas, elegida) {
    var x = MR.clonar(f), campos = [], sug = apuntado(f.sug) || { portada: null, det: {} }, datos = Object.assign({}, s.det, mas);
    var enlace = imagen ? imagen.ligera || imagen.portada : "", deVoy = MR.campoProgreso(x.categoria);
    sug.clave = s.clave; sug.fuente = s.fuente; x.det = x.det || {};
    if (enlace && !x.portada) { x.portada = sug.portada = enlace; campos.push("Portada"); }
    MR.cat(x.categoria).campos.forEach(function (campo) {
      var v = datos[campo.id], voy = deVoy && x.det[deVoy.id];
      if (vacio(v) || !vacio(x.det[campo.id])) return;
      if (voy && deVoy.totales && deVoy.totales[voy.u] === campo.id && parseFloat(v) < voy.n) return;   /* (no puede tener menos páginas de las que llevas) */
      x.det[campo.id] = MR.clonar(v); sug.det[campo.id] = MR.clonar(v);
      campos.push(campo.etiqueta);
    });
    x.titulo = bienEscrito(f.titulo, s.titulo, elegida);
    if (x.titulo !== f.titulo) campos.push("Título");
    if (campos.length) x.sug = sug;
    return { ficha: x, campos: campos };
  }
  /* La imagen que estaba pendiente ya se ha visto cargar y es vertical: entra si la ficha sigue siendo de esa
     sugerencia y su portada está como se dejó al elegirla. Devuelve { ficha, despues } o null si ya no toca. */
  function ponerPortada(f, s, imagen, despues) {
    var enlace = imagen.ligera || imagen.portada, sug = apuntado(f.sug);
    if (!enlace || !sug || sug.clave !== s.clave || !igual(f.portada, despues.portada)) return null;
    var x = MR.clonar(f), d2 = MR.clonar(despues);
    sug.portada = enlace;
    x.portada = enlace; x.sug = sug;
    d2.portada = enlace; d2.sug = Object.assign(apuntado(d2.sug) || { clave: s.clave, fuente: s.fuente, det: {} }, { portada: enlace });
    return { ficha: x, despues: d2 };
  }
  /* Deshace una sugerencia: «antes» es la ficha como estaba al elegirla y «despues» como la dejó. Vuelve a lo de
     antes solo lo que sigue como lo dejó la sugerencia; lo que hayas cambiado después a mano se queda. */
  function deshacer(f, antes, despues) {
    var x = MR.clonar(f), da = antes.det || {}, dd = despues.det || {};
    x.det = x.det || {};
    if (x.titulo === despues.titulo) x.titulo = antes.titulo;
    if (igual(x.portada, despues.portada)) x.portada = antes.portada || null;
    if (despues.categoria !== antes.categoria && x.categoria === despues.categoria) {
      x.categoria = antes.categoria; x.estado = antes.estado; x.inicio = antes.inicio; x.fin = antes.fin;
    }
    ["estado", "inicio", "fin", "nota", "veredicto", "veredictoManual", "con", "recomendado", "opinion", "favorito"].forEach(function (k) {
      if (!igual(antes[k], despues[k]) && igual(x[k], despues[k])) x[k] = MR.clonar(antes[k]);
    });
    Object.keys(da).concat(Object.keys(dd)).forEach(function (k) {
      if (igual(da[k], dd[k]) || !igual(x.det[k], dd[k])) return;
      if (vacio(da[k])) delete x.det[k]; else x.det[k] = MR.clonar(da[k]);
    });
    if (antes.sug) x.sug = MR.clonar(antes.sug); else delete x.sug;
    return x;
  }
  /* Lo que llega un momento después de elegir (los géneros de Wikipedia). Solo entra donde la ficha sigue como la
     dejó la sugerencia: si entretanto has tocado ese campo, se queda lo tuyo. Devuelve { ficha, campos, despues }. */
  function anadir(f, det, despues) {
    var x = MR.clonar(f), d2 = MR.clonar(despues), campos = [];
    var sug = apuntado(x.sug) || { clave: "", fuente: "", portada: null, det: {} };
    x.det = x.det || {}; d2.det = d2.det || {};
    if (det && det.titulo && x.titulo === d2.titulo) { x.titulo = det.titulo; d2.titulo = det.titulo; }   /* (una ciudad, con su nombre en el idioma de la web) */
    Object.keys(det || {}).forEach(function (k) {
      var campo = campoDe(x, k);
      if (!campo || vacio(det[k]) || !igual(x.det[k], d2.det[k])) return;
      x.det[k] = MR.clonar(det[k]); d2.det[k] = MR.clonar(det[k]); sug.det[k] = MR.clonar(det[k]);
      if (campos.indexOf(campo.etiqueta) < 0) campos.push(campo.etiqueta);
    });
    if (campos.length) { x.sug = sug; d2.sug = MR.clonar(sug); }
    return { ficha: x, campos: campos, despues: d2 };
  }
  /* La portada de la sugerencia ya está copiada con las tuyas: en la ficha (y en lo apuntado) pasa a ser esa copia. */
  function portadaCopiada(f, puesta, id) {
    if (!f || f.portada !== puesta) return f;
    var x = Object.assign({}, f, { portada: id });
    if (f.sug && f.sug.portada === puesta) x.sug = Object.assign({}, f.sug, { portada: id });
    return x;
  }

  /* De dónde se copia una imagen: sus direcciones para copiar o, si no dice nada, la grande (o la que se enlaza). */
  function paraCopiar(imagen) {
    if (!imagen) return [];
    return imagen.copia && imagen.copia.length ? imagen.copia.slice() : [imagen.portada || imagen.ligera].filter(Boolean);
  }
  /* Trae una imagen de fuera para guardarla reducida con las tuyas. Falla si su servidor no deja leerla desde otra
     web. url: una dirección o varias; se prueban por orden hasta que una sirve. */
  function traerImagen(url, senal) {
    var lista = [].concat(url).filter(Boolean), i = 0;
    function paso() {
      return fetch(lista[i], { mode: "cors", credentials: "omit", referrerPolicy: "no-referrer", signal: senal }).then(function (r) {
        if (!r.ok) throw new Error("imagen " + r.status);
        if (/404_boxart/.test(r.url)) throw new Error("imagen de relleno");   /* (la que da Twitch cuando no tiene la del juego) */
        return r.blob();
      }).then(function (b) {
        if (!/^image\//.test(b.type)) throw new Error("no es una imagen");
        return b;
      }).catch(function (e) {
        if ((e && e.name === "AbortError") || ++i >= lista.length) throw e;
        return paso();
      });
    }
    return lista.length ? paso() : Promise.reject(new Error("sin imagen"));
  }

  MR.sugerencias = {
    basta: basta,
    hay: function (categoria) { return !!FUENTES[categoria]; },
    sitio: sitio,
    aMano: function (categoria) { return (FUENTES[categoria] && FUENTES[categoria][0].aMano) || null; },
    hayPortadas: function (categoria) { return !!FUENTES[categoria] && !FUENTES[categoria][0].sinImagen; },
    caratulaDeSteam: function (numero) { return deSteam(numero).ligera; },
    generosDeSteam: generosDeSteam,
    generosSabidos: generosSabidos,
    activas: function () { var a = MR.store && MR.store.estado.ajustes; return !(a && a.sugerencias === false); },
    /* de dónde sale lo que se enseña en una categoría (incluidas las que solo dan imágenes); con «deMas», también
       las fuentes a las que solo se pregunta cuando hace falta otra portada */
    nombres: function (categoria, deMas) {
      var n = [], detras = [];
      function apuntar(x) { if (n.indexOf(x) < 0) n.push(x); }
      (FUENTES[categoria] || []).forEach(function (f) {
        [f.nombre].concat(f.imagenes || []).forEach(apuntar);
        if (deMas) detras = detras.concat(f.extra || []);
      });
      detras.forEach(apuntar);
      return n;
    },
    /* de qué es ese título, si es uno muy conocido: sus categorías, de donde lo es más a donde menos, y detrás aquellas en las que es
       el nombre de una saga («Halo»). [] si no se sabe. seguro: solo donde es de los más conocidos («Dune», la película o el libro; no la serie) */
    deQueEs: function (titulo, seguro) {
      var l = susCategorias(String(titulo || ""));
      return l.filter(function (y) { return !seguro || y.puesto <= l[0].puesto * 8 + 60; }).map(function (y) { return y.c; });
    },
    /* cómo se escribe un título muy conocido («ELDEN RING» es «Elden Ring»), o "" si no se sabe */
    seLlama: function (titulo) {
      var a = MR.claveTitulo(titulo), x = a && Object.keys(FUENTES).map(function (c) { return elEscrito(MR.famosas(c), a); }).find(function (y) { return y && !y.corto; });
      return x ? x.n : "";
    },
    /* el título de verdad de una segunda parte dicha por su número («Dune 2», «Dune parte 2»: «Dune: Parte Dos»), o "" si ya es ese o no se sabe */
    conSuTitulo: function (categoria, titulo) {
      var a = MR.claveTitulo(titulo), x = a && /\d/.test(maneras(a)[1]) && elEscrito(MR.famosas(categoria), a);
      return !x || (x.corto ? !x.saga : x.k === a) ? "" : x.corto ? x.pide : x.n;
    },
    /* …y la que se dice por su sitio («la segunda de Dune»: "peliculas", "Dune", 2; 0, la última) */
    deLaSaga: function (categoria, nombre, n, porNumero) { return MR.famosas(categoria).length ? enSuSitio(categoria + "|" + MR.claveTitulo(nombre) + "|" + n + "|" + (porNumero ? 1 : "")) : ""; },
    /* …y varias, de la primera a la n («las tres de Matrix»; 0, todas): [títulos], o [] si falta alguna */
    lasDe: function (categoria, nombre, n) {
      for (var l = [], ultima = n ? "" : MR.sugerencias.deLaSaga(categoria, nombre, 0), i = 1, x; (n ? i <= n : ultima && l[l.length - 1] !== ultima) && i < 30; i++) { if (!(x = MR.sugerencias.deLaSaga(categoria, nombre, i))) return []; l.push(x); }
      return l;
    },
    /* lo que se dice al pie de una lista de sugerencias (si falta alguna fuente, solo las que han puesto algo) */
    deDonde: function (lista, categoria, falta) {
      /* (las de la categoría y, si hay alguna propuesta que es de otra, la fuente de esa) */
      var todas = !lista.length || (!falta && !lista.every(function (s) { return s.deRepuesto; })), n = todas ? MR.sugerencias.nombres(categoria).slice() : [];
      lista.forEach(function (s) { if ((s.deOtra || !todas) && !s.propia && n.indexOf(s.fuente) < 0) n.push(s.fuente); });
      return n.join(", ") || lista[0].fuente;
    },
    /* a quién más se le envía el título de una obra cuando hace falta buscarle otra portada */
    deMas: function () {
      var n = [];
      Object.keys(FUENTES).forEach(function (k) { FUENTES[k].forEach(function (f) { (f.extra || []).forEach(function (x) { if (n.indexOf(x) < 0) n.push(x); }); }); });
      return n;
    },
    /* a quién se le envía lo que se escribe en el título */
    todas: function () {
      var n = [];
      Object.keys(FUENTES).forEach(function (k) { FUENTES[k].forEach(function (f) { if (n.indexOf(f.nombre) < 0) n.push(f.nombre); }); });
      return n;
    },
    buscar: buscar, aplicar: aplicar, rellenar: rellenar, anadir: anadir, deshacer: deshacer, portadaCopiada: portadaCopiada, apuntado: apuntado,
    ponerPortada: ponerPortada, imagenes: imagenes, muestra: muestra, mejor: mejor, medida: medida, rota: rota, elegirImagen: elegirImagen,
    comprobar: comprobar, portadas: portadas, datosDeAnilist: datosDeAnilist, CAMPOS_ANILIST: CAMPOS_ANILIST,
    traerImagen: traerImagen, paraCopiar: paraCopiar
  };
})();
