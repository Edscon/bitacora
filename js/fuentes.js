/* Sugerencias al escribir un título: dónde se busca según la categoría y cómo se pasa lo encontrado
   a los campos de la ficha. Ninguna fuente pide clave ni cuenta. Lo único que sale de la web es el
   texto del título (y, al elegir una sugerencia, la petición de su imagen).

     libros        Open Library + AniList (novelas ligeras)
     manga, manhwa AniList
     series        TVmaze
     películas     Wikipedia (en tu idioma y en inglés, de donde sale el cartel)
     videojuegos   Wikipedia en inglés (la carátula, primero la de Steam) */
(function () {
  var MR = window.MR, t = MR.t;

  var MIN = 3;              /* letras a partir de las que se busca */
  var ESPERA_MAX = 9000;    /* lo que se espera a las fuentes, en ms */
  var TOPE = 5;             /* sugerencias que se enseñan */
  var pausas = {};          /* fuente → hasta cuándo no se le pregunta (si pide ir más despacio) */
  var memoria = new Map();  /* búsquedas ya hechas en esta visita */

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
      if (r.status === 429 || r.status === 503) {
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
  function palabras(s) {
    return MR.normalizar(s).replace(/[\s!-\/:-@\[-`{-~¡¿«»“”‘’·…–—]+/g, " ").trim().split(" ").filter(Boolean);
  }
  /* Cuánto se parece un título a lo escrito: 0 es igual, 1 empieza igual, 2 tiene todas las palabras, 3 nada de eso. */
  function parecido(texto, titulo) {
    var pa = palabras(texto), pb = palabras(titulo);
    if (!pa.length || !pb.length) return 3;
    var a = pa.join(" "), b = pb.join(" ");
    if (a === b) return 0;
    if (b.indexOf(a) === 0) return 1;
    var todas = pa.every(function (w, i) {
      return pb.some(function (x) { return i === pa.length - 1 ? x.indexOf(w) === 0 : x === w; });
    });
    return todas ? 2 : 3;
  }
  /* De los nombres de una obra, el que más se parece a lo que se ha escrito; si empatan, el primero. */
  /* Para ordenar: delante lo que se llama igual o empieza igual; lo demás, en el orden en que lo da la fuente,
     que sabe mejor que nosotros qué es más conocido. */
  function grupo(nota) { return nota < 2 ? nota : 2; }
  function mejorTitulo(texto, candidatos) {
    var mejor = "", nota = 9;
    candidatos.forEach(function (c) {
      c = limpiarTitulo(c);
      if (!c) return;
      var n = parecido(texto, c);
      if (n < nota) { nota = n; mejor = c; }
    });
    return mejor;
  }
  function limpiarTitulo(x) { return String(x || "").replace(/\s+/g, " ").trim(); }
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
    if (s.imagenes) return s.imagenes;
    return s.portada || s.ligera ? [{ mini: s.mini || "", ligera: s.ligera || "", portada: s.portada || "" }] : [];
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
      var reloj = setTimeout(function () { fin(null); }, 8000);
      function fin(v) { if (hecho) return; hecho = true; clearTimeout(reloj); img.onload = img.onerror = null; ok(v); }
      img.referrerPolicy = "no-referrer";
      img.onload = function () { fin(medida(url, img.naturalWidth, img.naturalHeight)); };
      img.onerror = function () { rota(url); fin(false); };
      img.src = url;
    });
  }
  /* Busca, por orden, la primera imagen de la sugerencia que carga y es vertical. Resuelve con ella o con null. */
  function elegirImagen(s) {
    var l = imagenes(s), i = 0;
    function paso() {
      if (i >= l.length) return Promise.resolve(null);
      var im = l[i++], u = muestra(im), f = formaDe(u);
      if (f === true) return Promise.resolve(im);
      if (f === false) return paso();
      return cargar(u).then(function (v) { return v === true ? im : paso(); });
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
    [/historical fiction|fiction, historical|novela hist[oó]rica/i, "Histórica"],
    [/horror|terror/i, "Terror"],
    [/biograph|biograf|memoirs/i, "Biografía"],
    [/\bessays?\b|ensayo/i, "Ensayo"],
    [/popular science|popular works|divulgaci[oó]n/i, "Divulgación"],
    [/self-help|self help|autoayuda|personal development|desarrollo personal/i, "Desarrollo personal"],
    [/poetry|poes[ií]a/i, "Poesía"],
    [/comics|graphic novels|c[oó]mic/i, "Cómic"],
    [/young adult|juvenile|juvenil/i, "Juvenil"],
    [/classics?\b|cl[aá]sic/i, "Clásico"],
    [/short stories|relatos|cuentos/i, "Relatos"],
    [/^fiction$|^novela?s?$|fiction, general|general fiction|literary fiction/i, "Novela"]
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
  function openLibrary(texto, senal) {
    var q = consultaOpenLibrary(texto);
    if (!q) return Promise.resolve([]);
    var url = "https://openlibrary.org/search.json?" + consulta({
      q: q, lang: MR.idioma, limit: 8,
      fields: "key,title,author_name,first_publish_year,cover_i,number_of_pages_median,subject,editions,editions.title,editions.language,editions.cover_i"
    });
    return pedir("Open Library", url, null, senal).then(function (d) {
      return ((d && d.docs) || []).map(function (x) {
        var ed = (x.editions && x.editions.docs && x.editions.docs[0]) || {};
        /* La edición que devuelve es la que mejor casa con lo escrito y con tu idioma. */
        var titulo = mejorTitulo(texto, [String(ed.title || "").split(" / ")[0], x.title]);
        if (!titulo) return null;
        var autores = (x.author_name || []).slice(0, 2).join(", ");
        var imagen = ed.cover_i || x.cover_i;
        var det = {};
        if (autores) det.autor = autores;
        if (x.number_of_pages_median > 0) det.paginas = x.number_of_pages_median;
        var g = generos(x.subject, GEN_LIBRO, "generos_libro", 3);
        if (g.length) det.genero = g;
        return {
          clave: "ol:" + x.key, fuente: "Open Library", titulo: titulo,
          linea: unir([autores, x.first_publish_year]),
          mini: imagen ? "https://covers.openlibrary.org/b/id/" + imagen + "-M.jpg" : "",
          portada: imagen ? "https://covers.openlibrary.org/b/id/" + imagen + "-L.jpg" : "",
          det: det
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
  var PREGUNTA_ANILIST = "query($q:String,$f:[MediaFormat]){Page(perPage:8){media(search:$q,type:MANGA,format_in:$f,isAdult:false," +
    "sort:[SEARCH_MATCH,POPULARITY_DESC]){id title{romaji english} synonyms format countryOfOrigin status chapters volumes " +
    "startDate{year} genres tags{name rank} coverImage{large extraLarge} staff(perPage:6,sort:RELEVANCE){edges{role node{name{full}}}}}}}";
  function anilist(formatos) {
    return function (texto, senal) {
      return pedir("AniList", "https://graphql.anilist.co", {
        method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({ query: PREGUNTA_ANILIST, variables: { q: texto.trim(), f: formatos } })
      }, senal).then(function (d) {
        var lista = (d && d.data && d.data.Page && d.data.Page.media) || [];
        return lista.map(function (m) {
          var ti = m.title || {};
          var titulo = mejorTitulo(texto, [ti.english, ti.romaji].concat(m.synonyms || []));
          if (!titulo) return null;
          var destino = m.countryOfOrigin === "JP" ? "manga" : "manhwa";
          var tipo = m.countryOfOrigin === "JP" ? t("Manga") : m.countryOfOrigin === "KR" ? t("Manhwa") : t("Manhua");
          var nombres = [];
          ((m.staff && m.staff.edges) || []).forEach(function (e) {
            var n = e.node && e.node.name && e.node.name.full;
            if (n && /^(story|art|original)/i.test(e.role || "") && nombres.indexOf(n) < 0) nombres.push(n);
          });
          var autores = nombres.slice(0, 3).join(", ");
          var etiquetas = (m.tags || []).filter(function (x) { return x.rank >= 50; }).map(function (x) { return x.name; });
          var det = {};
          if (autores) det.autor = autores;
          var g = generos((m.genres || []).concat(etiquetas), GEN_COMIC, "generos_comic", 5);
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
          var img = m.coverImage || {};
          return {
            clave: "al:" + m.id, fuente: "AniList", titulo: titulo, categoria: destino,
            linea: unir([tipo, m.startDate && m.startDate.year, autores]),
            mini: img.large || img.extraLarge || "", portada: img.extraLarge || img.large || "", det: det
          };
        }).filter(Boolean);
      });
    };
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
        if (!titulo) return null;
        var autores = (Array.isArray(x.authors) ? x.authors : []).filter(function (a) { return typeof a === "string" && a.trim(); }).slice(0, 2).join(", ");
        var capitulos = Math.round(Number(x.total_chapters));
        if (!(capitulos > 0 && capitulos < 100000)) capitulos = 0;
        var det = {};
        if (autores) det.autor = autores;
        if (capitulos) det.capitulos = capitulos;
        det.genero = ["Novela"];
        var s = {
          clave: "mb:" + x.id, fuente: "MangaBaka", titulo: titulo, categoria: "libros", det: det,
          linea: unir([t("Novela"), anioDe([x.published && x.published.start_date]), autores, capitulos ? t("{c} capítulos", { c: capitulos }) : ""])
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

  /* ---------- TVmaze: series ---------- */
  var GEN_SERIE = [
    [/^action$/i, "Acción"], [/^adventure$/i, "Aventura"], [/^anime$/i, "Anime"], [/^animation$/i, "Animación"],
    [/^comedy$/i, "Comedia"], [/^crime$/i, "Crimen"], [/^documentary$/i, "Documental"], [/^drama$/i, "Drama"],
    [/^fantasy$/i, "Fantasía"], [/^history$/i, "Histórico"], [/^horror$/i, "Terror"], [/^mystery$/i, "Misterio"],
    [/^music$/i, "Musical"], [/^romance$/i, "Romance"], [/^science-fiction$/i, "Ciencia ficción"],
    [/^thriller$/i, "Suspense"], [/^war$/i, "Bélico"], [/^(family|children)$/i, "Familiar"]
  ];
  var CADENAS = [
    [/^netflix/i, "Netflix"], [/prime video|^amazon/i, "Prime Video"], [/^disney\+/i, "Disney+"], [/^(hbo|max$)/i, "HBO Max"],
    [/^apple tv/i, "Apple TV+"], [/^movistar/i, "Movistar Plus+"], [/^filmin/i, "Filmin"], [/^skyshowtime/i, "SkyShowtime"],
    [/^crunchyroll/i, "Crunchyroll"], [/^(tv3|3cat)/i, "3Cat"], [/^youtube/i, "YouTube"]
  ];
  function tvmaze(texto, senal) {
    function preguntar(q) {
      return pedir("TVmaze", "https://api.tvmaze.com/search/shows?" + consulta({ q: q }), null, senal);
    }
    var q = texto.trim(), ps = q.split(/\s+/);
    return preguntar(q).then(function (d) {
      /* Busca por el nombre entero: si no sale nada, se prueba sin la última palabra, que puede estar a medias. */
      if ((!d || !d.length) && ps.length > 1 && !/\s$/.test(texto)) return preguntar(ps.slice(0, -1).join(" "));
      return d;
    }).then(function (d) {
      return (d || []).map(function (r) {
        var s = r.show || {};
        if (!s.name) return null;
        var cadena = ((s.webChannel || s.network || {}).name) || "";
        var det = {};
        var g = generos((s.genres || []).concat([s.type || ""]), GEN_SERIE, "generos_video", 4);
        if (g.length) det.genero = g;
        if (s.status === "Ended") det.emision = "finalizada";
        else if (s.status === "Running") det.emision = "en_emision";
        var par = CADENAS.find(function (c) { return c[0].test(cadena); });
        if (par) det.plataforma = par[1];
        var img = s.image || {};
        return {
          clave: "tv:" + s.id, fuente: "TVmaze", titulo: limpiarTitulo(s.name),
          linea: unir([String(s.premiered || "").slice(0, 4), cadena]),
          /* La imagen original pesa demasiado para enlazarla: se copia reducida; si no se puede, queda la pequeña. */
          mini: img.medium || "", portada: img.original || img.medium || "", ligera: img.medium || "", det: det
        };
      }).filter(Boolean);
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
    [/role-playing|\brpgs?\b/i, "Rol"], [/\baction\b/i, "Acción"], [/adventure/i, "Aventura"], [/platform/i, "Plataformas"],
    [/metroidvania/i, "Metroidvania"], [/soulslike/i, "Soulslike"], [/roguelike|roguelite/i, "Roguelike"], [/shooter/i, "Shooter"],
    [/strategy|tactic/i, "Estrategia"], [/puzzle/i, "Puzles"], [/simulat/i, "Simulación"], [/\bsports\b/i, "Deportes"],
    [/racing/i, "Carreras"], [/fighting games|beat 'em up/i, "Lucha"], [/horror/i, "Terror"], [/survival/i, "Supervivencia"],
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
  /* La carátula de un juego sale primero de Steam: la de su biblioteca (600×900), que siempre es vertical. El número
     del juego en Steam lo tiene Wikidata, y la Wikipedia inglesa sabe leerlo: una sola petición para todos. */
  var STEAM = "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/";
  var enSteam = {};   /* elemento de Wikidata → número en Steam ("" si no está) */
  function caratulasDeSteam(obras, senal) {
    var faltan = obras.filter(function (o) { return /^Q\d+$/.test(o.clave) && !(o.clave in enSteam); });
    var listo = !faltan.length ? Promise.resolve() : pedir("Wikipedia", api("en") + consulta({
      action: "expandtemplates", format: "json", formatversion: 2, origin: "*", prop: "wikitext",
      text: faltan.map(function (o) { return o.clave + "={{#property:P1733|from=" + o.clave + "}}"; }).join(";")
    }), null, senal).then(function (d) {
      var texto = String((d && d.expandtemplates && d.expandtemplates.wikitext) || "");
      faltan.forEach(function (o) { enSteam[o.clave] = ""; });
      texto.split(";").forEach(function (par) {
        var m = /^\s*(Q\d+)=\s*(\d{1,9})\b/.exec(par);
        if (m && enSteam[m[1]] === "") enSteam[m[1]] = m[2];
      });
    }, function () {});
    return listo.then(function () {
      obras.forEach(function (o) { if (enSteam[o.clave]) o.steam = enSteam[o.clave]; });
      return obras;
    });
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
          gsrsearch: q + " hastemplate:\"" + conf.plantillas[w] + "\"", gsrlimit: 8,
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
           «origen» y el artículo se llama «Inception»). El resto de los que no casan es ruido. */
        if (obras.some(function (o) { return o.nota < 3; })) obras = obras.filter(function (o) { return o.nota < 3 || o.cerca <= 2; });
        obras.sort(function (a, b) { return grupo(a.nota) - grupo(b.nota) || a.indice - b.indice; });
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
        return categoria === "videojuegos" ? caratulasDeSteam(obras, senal) : obras;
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
          var img = o.minis.en || o.minis.ca || "";
          var s = {
            clave: "wp:" + o.clave, fuente: "Wikipedia", titulo: o.titulo,
            linea: unir([anio, director]) || descs[0] || "", mini: img, portada: img, det: det
          };
          if (o.steam) {
            /* Primero la de Steam (se enlaza la de 300×450 y se copia la de 600×900). Algún juego reciente no la
               tiene con este nombre: si no carga, se pasa a la de Wikipedia, cuando la hay y es vertical. */
            var deSteam = { mini: STEAM + o.steam + "/library_600x900.jpg", ligera: STEAM + o.steam + "/library_600x900.jpg",
              portada: STEAM + o.steam + "/library_600x900_2x.jpg" };
            s.imagenes = img ? [deSteam, { mini: img, ligera: "", portada: img }] : [deSteam];
          }
          /* Había imagen, pero no vertical, y no hay otra: se dice al elegirla. */
          if (!img && !o.steam && o.descartada) s.sinVertical = true;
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
                return g.length ? { genero: g } : {};
              });
            };
          }
          return s;
        });
      });
    };
  }

  var FUENTES = {
    libros: [{ nombre: "Open Library", buscar: openLibrary }, { nombre: "MangaBaka", buscar: mangabaka }],
    manga: [{ nombre: "AniList", buscar: anilist(["MANGA", "ONE_SHOT"]) }],
    manhwa: [{ nombre: "AniList", buscar: anilist(["MANGA", "ONE_SHOT"]) }],
    series: [{ nombre: "TVmaze", buscar: tvmaze }],
    peliculas: [{ nombre: "Wikipedia", buscar: wikipedia("peliculas") }],
    videojuegos: [{ nombre: "Wikipedia", buscar: wikipedia("videojuegos"), imagenes: ["Steam"] }]
  };

  /* Junta lo de varias fuentes alternándolas, quita repetidos y sube lo que más se parece a lo escrito. */
  function mezclar(partes, texto, categoria) {
    var listas = partes.filter(Boolean), todas = [], vistos = {};
    var largo = listas.reduce(function (m, l) { return Math.max(m, l.length); }, 0);
    for (var i = 0; i < largo; i++) listas.forEach(function (l) { if (l[i]) todas.push(l[i]); });
    var unicas = todas.filter(function (s) {
      var k = palabras(s.titulo).join(" ") + "|" + MR.normalizar(s.linea);
      if (vistos[k]) return false;
      vistos[k] = true;
      return true;
    });
    return unicas.map(function (s, i) {
      return { s: s, i: i, n: grupo(parecido(texto, s.titulo)), c: s.categoria && s.categoria !== categoria ? 1 : 0 };
    }).sort(function (a, b) { return a.n - b.n || a.c - b.c || a.i - b.i; })
      .slice(0, TOPE).map(function (x) { return x.s; });
  }

  /* Busca y va avisando: alLlegar({ lista, cargando, fallo }). Devuelve una función para dejarlo. */
  function buscar(categoria, texto, alLlegar) {
    var fuentes = FUENTES[categoria] || [];
    var limpio = String(texto || "").replace(/\s+/g, " ").replace(/^ /, "");
    function nada() {}
    if (!fuentes.length || limpio.trim().length < MIN) { alLlegar({ lista: [], cargando: false, fallo: false }); return nada; }
    var clave = categoria + "|" + MR.idioma + "|" + MR.normalizar(limpio);
    if (memoria.has(clave)) { alLlegar({ lista: memoria.get(clave), cargando: false, fallo: false }); return nada; }
    var control = new AbortController(), vivo = true, faltan = fuentes.length, fallos = 0;
    var partes = fuentes.map(function () { return null; });
    var reloj = setTimeout(function () { control.abort(); }, ESPERA_MAX);
    fuentes.forEach(function (f, i) {
      Promise.resolve().then(function () { return f.buscar(limpio, control.signal); })
        .then(function (lista) { partes[i] = lista || []; }, function () { partes[i] = []; fallos++; })
        .then(function () {
          faltan--;
          if (!vivo) return;
          var lista = mezclar(partes, limpio, categoria);
          if (!faltan) {
            clearTimeout(reloj);
            if (!fallos) { memoria.set(clave, lista); if (memoria.size > 80) memoria.delete(memoria.keys().next().value); }
          }
          alLlegar({ lista: lista, cargando: faltan > 0, fallo: !faltan && fallos === fuentes.length });
        });
    });
    return function () { vivo = false; clearTimeout(reloj); control.abort(); };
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
    /* Un manhwa apuntado como manga (o al revés) se cambia de categoría; entre las demás no se toca. */
    var comics = ["manga", "manhwa"];
    if (s.categoria && s.categoria !== x.categoria && comics.indexOf(s.categoria) >= 0 && comics.indexOf(x.categoria) >= 0) {
      var c = MR.cat(s.categoria);
      x.categoria = c.id;
      x = MR.alCambiarEstado(x, MR.estadoCompatible(c, x.estado));
      x.det = x.det || {};
      cambio = c.id;
    }
    var m = mejor(s), enlace = m && m.vista ? (m.imagen.ligera || m.imagen.portada) : "";
    var portada = enlace ? "puesta" : m ? "pendiente" : imagenes(s).length || s.sinVertical ? "falta" : "no";
    if (enlace) { x.portada = enlace; sug.portada = enlace; campos.push("Portada"); }
    Object.keys(s.det || {}).forEach(function (k) {
      var campo = campoDe(x, k);
      if (!campo || vacio(s.det[k])) return;
      x.det[k] = MR.clonar(s.det[k]);
      sug.det[k] = MR.clonar(s.det[k]);
      if (campos.indexOf(campo.etiqueta) < 0) campos.push(campo.etiqueta);
    });
    x.sug = sug;
    return { ficha: x, campos: campos, categoria: cambio, portada: portada, imagen: enlace ? m.imagen : null };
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
    MIN: MIN,
    hay: function (categoria) { return !!FUENTES[categoria]; },
    activas: function () { var a = MR.store && MR.store.estado.ajustes; return !(a && a.sugerencias === false); },
    /* de dónde sale lo que se enseña en una categoría (incluidas las que solo dan imágenes) */
    nombres: function (categoria) {
      var n = [];
      (FUENTES[categoria] || []).forEach(function (f) { [f.nombre].concat(f.imagenes || []).forEach(function (x) { if (n.indexOf(x) < 0) n.push(x); }); });
      return n;
    },
    /* a quién se le envía lo que se escribe en el título */
    todas: function () {
      var n = [];
      Object.keys(FUENTES).forEach(function (k) { FUENTES[k].forEach(function (f) { if (n.indexOf(f.nombre) < 0) n.push(f.nombre); }); });
      return n;
    },
    buscar: buscar, aplicar: aplicar, anadir: anadir, deshacer: deshacer, portadaCopiada: portadaCopiada, apuntado: apuntado,
    ponerPortada: ponerPortada, imagenes: imagenes, muestra: muestra, mejor: mejor, medida: medida, rota: rota, elegirImagen: elegirImagen,
    traerImagen: traerImagen, paraCopiar: paraCopiar,
    parecido: parecido
  };
})();
