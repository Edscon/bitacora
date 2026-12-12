/* Sugerencias al escribir un título: dónde se busca según la categoría y cómo se pasa lo encontrado
   a los campos de la ficha. Ninguna fuente pide clave ni cuenta. Lo único que sale de la web es el
   texto del título (y, al elegir una sugerencia, la petición de su imagen).

     libros        Open Library + AniList (novelas ligeras)
     manga, manhwa AniList
     series        TVmaze
     películas     Wikipedia (en tu idioma y en inglés, de donde sale el cartel)
     videojuegos   Wikipedia en inglés */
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

  /* ---------- AniList: manga, manhwa y novelas ligeras ---------- */
  var GEN_COMIC = [
    [/^action$/i, "Acción"], [/^adventure$/i, "Aventura"], [/^comedy$/i, "Comedia"], [/^drama$/i, "Drama"],
    [/^fantasy$/i, "Fantasía"], [/^romance$/i, "Romance"], [/^sci-fi$/i, "Ciencia ficción"], [/^horror$/i, "Terror"],
    [/^mystery$/i, "Misterio"], [/^sports$/i, "Deportes"], [/^supernatural$/i, "Sobrenatural"],
    [/^psychological$/i, "Psicológico"], [/^slice of life$/i, "Vida cotidiana"],
    [/^isekai$/i, "Isekai"], [/^martial arts$/i, "Artes marciales"], [/^historical$/i, "Histórico"]
  ];
  var GEN_NOVELA = [
    [/^fantasy$/i, "Fantasía"], [/^sci-fi$/i, "Ciencia ficción"], [/^mystery$/i, "Misterio"], [/^thriller$/i, "Suspense"],
    [/^romance$/i, "Romántica"], [/^horror$/i, "Terror"], [/^historical$/i, "Histórica"]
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
          var novela = m.format === "NOVEL";
          var destino = novela ? "libros" : m.countryOfOrigin === "JP" ? "manga" : "manhwa";
          var tipo = novela ? t("Novela") : m.countryOfOrigin === "JP" ? t("Manga") : m.countryOfOrigin === "KR" ? t("Manhwa") : t("Manhua");
          var nombres = [];
          ((m.staff && m.staff.edges) || []).forEach(function (e) {
            var n = e.node && e.node.name && e.node.name.full;
            if (n && /^(story|art|original)/i.test(e.role || "") && nombres.indexOf(n) < 0) nombres.push(n);
          });
          var autores = nombres.slice(0, 3).join(", ");
          var etiquetas = (m.tags || []).filter(function (x) { return x.rank >= 50; }).map(function (x) { return x.name; });
          var det = {};
          if (autores) det.autor = autores;
          var g = novela ? ["Novela"].concat(generos((m.genres || []).concat(etiquetas), GEN_NOVELA, "generos_libro", 3))
            : generos((m.genres || []).concat(etiquetas), GEN_COMIC, "generos_comic", 5);
          if (g.length) det.genero = g;
          if (novela) { if (m.chapters > 0) det.capitulos = m.chapters; }
          else {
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
            if (p.thumbnail && p.thumbnail.source && esCartel(parte.w, p.thumbnail.source)) o.minis[parte.w] = p.thumbnail.source;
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
            if (p && p.thumbnail && p.thumbnail.source) o.minis.en = p.thumbnail.source;
          });
          return obras;
        }, function () { return obras; });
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
    libros: [{ nombre: "Open Library", buscar: openLibrary }, { nombre: "AniList", buscar: anilist(["NOVEL"]) }],
    manga: [{ nombre: "AniList", buscar: anilist(["MANGA", "ONE_SHOT"]) }],
    manhwa: [{ nombre: "AniList", buscar: anilist(["MANGA", "ONE_SHOT"]) }],
    series: [{ nombre: "TVmaze", buscar: tvmaze }],
    peliculas: [{ nombre: "Wikipedia", buscar: wikipedia("peliculas") }],
    videojuegos: [{ nombre: "Wikipedia", buscar: wikipedia("videojuegos") }]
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
  function igual(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  /* Pone en x.det lo de «det» que cabe en la categoría, sin pisar nada escrito a mano: solo donde está vacío.
     Apunta lo puesto en «puestos» y en «campos». */
  function ponerDet(x, det, puestos, campos) {
    var cat = MR.cat(x.categoria);
    Object.keys(det || {}).forEach(function (k) {
      var campo = cat.campos.find(function (c) { return c.id === k; });
      if (!campo || vacio(det[k]) || !vacio(x.det[k])) return;
      x.det[k] = MR.clonar(det[k]);
      puestos.det[k] = MR.clonar(det[k]);
      if (campos.indexOf(campo.etiqueta) < 0) campos.push(campo.etiqueta);
    });
  }
  /* Devuelve { ficha, puestos, campos }: la ficha con la sugerencia aplicada, lo que se ha puesto (para poder
     deshacerlo) y las etiquetas de los campos rellenados. */
  function aplicar(f, s) {
    var x = MR.clonar(f), puestos = { titulo: s.titulo, portada: null, det: {} }, campos = [];
    x.det = x.det || {};
    x.titulo = s.titulo;
    /* Un manhwa apuntado como manga (o al revés) se cambia de categoría; entre las demás no se toca. */
    var comics = ["manga", "manhwa"];
    if (s.categoria && s.categoria !== x.categoria && comics.indexOf(s.categoria) >= 0 && comics.indexOf(x.categoria) >= 0) {
      var c = MR.cat(s.categoria);
      x.categoria = c.id;
      x = MR.alCambiarEstado(x, MR.estadoCompatible(c, x.estado));
      puestos.categoria = c.id;
    }
    var enlace = s.ligera || s.portada;
    if (enlace && !x.portada) {
      x.portada = enlace;
      puestos.portada = enlace;
      campos.push("Portada");
    }
    ponerDet(x, s.det, puestos, campos);
    return { ficha: x, puestos: puestos, campos: campos };
  }
  /* Quita lo que puso una sugerencia y deja lo que había antes, sin tocar nada de lo escrito después. */
  function deshacer(f, antes, puestos) {
    var x = MR.clonar(f);
    x.det = x.det || {};
    if (x.titulo === puestos.titulo) x.titulo = antes.titulo;
    if (puestos.portada && x.portada === puestos.portada) x.portada = antes.portada || null;
    Object.keys(puestos.det || {}).forEach(function (k) {
      if (!igual(x.det[k], puestos.det[k])) return;
      var viejo = antes.det ? antes.det[k] : undefined;
      if (vacio(viejo)) delete x.det[k]; else x.det[k] = MR.clonar(viejo);
    });
    if (puestos.categoria && x.categoria === puestos.categoria) {
      x.categoria = antes.categoria; x.estado = antes.estado; x.inicio = antes.inicio; x.fin = antes.fin;
    }
    return x;
  }
  /* Lo que llega un momento después de elegir (los géneros de Wikipedia). */
  function anadir(f, det, puestos) {
    var x = MR.clonar(f), nuevos = { titulo: puestos.titulo, portada: puestos.portada, categoria: puestos.categoria, det: MR.clonar(puestos.det) }, campos = [];
    x.det = x.det || {};
    ponerDet(x, det, nuevos, campos);
    return { ficha: x, puestos: nuevos, campos: campos };
  }

  /* Trae una imagen de fuera para guardarla reducida con las tuyas. Falla si su servidor no deja leerla desde otra web. */
  function traerImagen(url, senal) {
    return fetch(url, { mode: "cors", credentials: "omit", referrerPolicy: "no-referrer", signal: senal }).then(function (r) {
      if (!r.ok) throw new Error("imagen " + r.status);
      return r.blob();
    }).then(function (b) {
      if (!/^image\//.test(b.type)) throw new Error("no es una imagen");
      return b;
    });
  }

  MR.sugerencias = {
    MIN: MIN,
    hay: function (categoria) { return !!FUENTES[categoria]; },
    activas: function () { var a = MR.store && MR.store.estado.ajustes; return !(a && a.sugerencias === false); },
    nombres: function (categoria) { return (FUENTES[categoria] || []).map(function (f) { return f.nombre; }); },
    todas: function () {
      var n = [];
      Object.keys(FUENTES).forEach(function (k) { FUENTES[k].forEach(function (f) { if (n.indexOf(f.nombre) < 0) n.push(f.nombre); }); });
      return n;
    },
    buscar: buscar, aplicar: aplicar, anadir: anadir, deshacer: deshacer, traerImagen: traerImagen,
    parecido: parecido
  };
})();
