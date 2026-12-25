/* Suggeriments en escriure el títol: la llista, el que s'omple en triar-ne un (i en triar-ne un altre
   després), «Desfés», la portada (enllaçada i copiada, i només si és vertical), el botó «Cerca una portada»
   i l'interruptor de Configuració.
   Les fonts (Open Library, MangaBaka, AniList, TVmaze, Wikipedia, Wikidata, les caràtules de Steam i de Twitch, i les fonts
   de més portades: CheapShark, la botiga de Microsoft i Apple Books) estan simulades amb dades inventades que tenen
   la mateixa forma que les respostes de debò. A mida de mòbil i d'ordinador. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";
const BASE = c.FIRESTORE + "/v1/projects/" + c.PROJECTE + "/databases/(default)/documents/";
const ADMIN = { Authorization: "Bearer owner" };
const anar = async (p, h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(250); };
const fitxa = (p, titol) => p.evaluate((t) => MR.store.activas().find((f) => f.titulo === t) || null, titol);
const tancat = (p) => p.waitForFunction(() => !document.querySelector("#f-titulo"), null, { timeout: 20000 });
const quiet = (p) => p.waitForFunction(() => MR.store.estado.sinSubir === 0 && MR.store.estado.guardando === 0, null, { timeout: 25000 });
const filtreErrors = (e) => !/Failed to load resource|ERR_INTERNET_DISCONNECTED|ERR_BLOCKED_BY_CLIENT|ERR_FAILED|CORS policy/.test(e);
const esId = (x) => typeof x === "string" && /^[A-Za-z0-9_-]{6,80}$/.test(x);
const STEAM = "shared.akamai.steamstatic.com", TWITCH = "static-cdn.jtvnw.net", XBOX = "store-images.s-microsoft.com", APPLE = "is1-ssl.mzstatic.com";

/* ---- respostes inventades ---- */
const persona = (rol, nom) => ({ role: rol, node: { name: { full: nom } } });
/* AniList contesta totes les preguntes d'una petició alhora: p0 (el que s'ha escrit), p1… (els títols coneguts que poden ser) i «fama» */
const alResposta = (cos, obres) => { const d = { fama: { media: [] } }; Object.keys((cos && cos.variables) || {}).forEach((k) => { if (/^q\d+$/.test(k)) d["p" + k.slice(1)] = { media: k === "q0" ? obres : [] }; }); return { data: d }; };
const AL_COMICS = [
  { id: 9001, title: { romaji: "Sihomui Tap", english: "Torre de prova" }, synonyms: ["Trial Tower"], format: "MANGA", countryOfOrigin: "KR",
    status: "FINISHED", chapters: 179, volumes: null, startDate: { year: 2019 }, genres: ["Action", "Adventure", "Fantasy"],
    tags: [{ name: "Isekai", rank: 80 }, { name: "Seinen", rank: 70 }, { name: "Martial Arts", rank: 30 }],
    coverImage: { large: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/bx9001.jpg", extraLarge: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx9001.jpg" },
    staff: { edges: [persona("Story", "Guionista Inventat"), persona("Art", "Dibuixant Inventada"), persona("Translator (English)", "Algú Altre")] } },
  { id: 9002, title: { romaji: "Tou no Tabi", english: null }, synonyms: ["El viatge a la torre"], format: "MANGA", countryOfOrigin: "JP",
    status: "RELEASING", chapters: null, volumes: 12, startDate: { year: 2015 }, genres: ["Drama", "Sci-Fi"], tags: [{ name: "Shounen", rank: 90 }],
    coverImage: { large: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/bx9002.jpg", extraLarge: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx9002.jpg" },
    staff: { edges: [persona("Story & Art", "Mangaka Inventat")] } },
  { id: 9003, title: { romaji: "Sihomui Tap 2", english: "Torre de prova: el retorn" }, synonyms: [], format: "MANGA", countryOfOrigin: "KR",
    status: "RELEASING", chapters: null, volumes: null, startDate: { year: 2024 }, genres: ["Action"], tags: [],
    coverImage: { large: null, extraLarge: null }, staff: { edges: [] } }
];
/* MangaBaka: novel·les. La portada es demana a la mida que es vol (cdn.mangabaka.org, que no deixa copiar-la) i la
   còpia surt d'un altre servidor seu (cdn.mangabaka.dev). */
const mbPortada = (codi, ample, alt) => ({ url_template: "https://cdn.mangabaka.org/plain/w{width}/" + codi + ".{format}", raw: "https://images.mangabaka.dev/" + codi,
  x150: "https://cdn.mangabaka.dev/imgproxy/plain/x150@1/" + codi, x250: "https://cdn.mangabaka.dev/imgproxy/plain/x250@1/" + codi, x350: "https://cdn.mangabaka.dev/imgproxy/plain/x350@1/" + codi, width: ample, height: alt });
const MB_NOVELES = { status: 200, pagination: { count: 2, page: 1, limit: 8 }, data: [
  { id: 9101, state: "active", merged_with: null, type: "novel", authors: ["Novel·lista Inventada"], artists: [], status: "completed", total_chapters: 1432, content_rating: "safe",
    original_language: "zh-Hans-CN", published: { start_date: "2016-03-01", end_date: "2021-08-01" },
    titles: [{ language: "zh-Latn", traits: ["native"], title: "Wu Zhi Dengta", is_primary: true }, { language: "en", traits: ["official"], title: "The Fog Lighthouse Chronicle", is_primary: true },
      { language: "es", traits: [], title: "El far de la boira: Crònica", is_primary: true }],
    cover: mbPortada("bm92ZWxsYTkxMDE", 1000, 1500) },
  { id: 9102, state: "merged", merged_with: 9101, type: "novel", authors: [], total_chapters: null, titles: [{ language: "en", traits: [], title: "El far de la boira (duplicat)" }], cover: mbPortada("ZHVwbGljYXQ", 1000, 1500) }
] };
const MB_PAGODA = { status: 200, pagination: { count: 3, page: 1, limit: 8 }, data: [
  { id: 9111, state: "active", merged_with: null, type: "novel", authors: ["Autor de la Pagoda", "Un Altre", "I un Tercer"], status: "releasing", total_chapters: "2341", content_rating: "safe",
    published: { start_date: "2012-11-01" }, titles: [{ language: "en", traits: ["official"], title: "La pagoda dels mil graons" }], cover: mbPortada("cGFnb2RhLW5vLTI", 800, 1200) },
  { id: 9112, state: "active", merged_with: null, type: "novel", authors: [], status: "completed", total_chapters: null, content_rating: "safe",
    published: null, titles: [{ language: "ko", traits: ["native"], title: "천 계단의 탑" }, { language: "ko-Latn", traits: [], title: "La pagoda apaisada" }], cover: mbPortada("cGFnb2RhLWFwYWlzYWRh", 1500, 1000) },
  { id: 9113, state: "active", merged_with: null, type: "novel", authors: null, status: "unknown", total_chapters: 0, content_rating: "safe",
    published: { start_date: null }, titles: [{ language: "en", traits: [], title: "La pagoda sense res" }], cover: { url_template: null, raw: null, x150: null, x250: null, x350: null, width: null, height: null } }
] };
const OL_LLIBRES = { numFound: 2, docs: [
  { key: "/works/OL1W", title: "The Fog Lighthouse", author_name: ["Autora Inventada"], first_publish_year: 2019, cover_i: 111, number_of_pages_median: 412,
    subject: ["Fantasy fiction", "Fiction, fantasy, general", "Young adult fiction", "Lighthouses"],
    editions: { numFound: 3, docs: [{ title: "El far de la boira / The Fog Lighthouse", language: ["spa"], cover_i: 222 }] } },
  { key: "/works/OL2W", title: "El far del nord", author_name: ["Un Altre Autor", "Coautora", "Tercer"], first_publish_year: 1998, subject: ["Biography"], editions: { numFound: 0, docs: [] } },
  /* la imatge 333 és apaïsada: no ha de fer de portada */
  { key: "/works/OL3W", title: "El far de la boira il·lustrat", author_name: ["Il·lustradora Inventada"], first_publish_year: 2021, cover_i: 333, editions: { numFound: 0, docs: [] } }
] };
const TV_SERIES = [
  { score: 0.9, show: { id: 501, name: "Boira baixa", type: "Scripted", genres: ["Drama", "Thriller", "Mystery"], status: "Ended", premiered: "2021-03-04",
    network: null, webChannel: { name: "Netflix" },
    image: { medium: "https://static.tvmaze.com/uploads/images/medium_portrait/1/501.jpg", original: "https://static.tvmaze.com/uploads/images/original_untouched/1/501.jpg" } } },
  { score: 0.6, show: { id: 502, name: "Boira", type: "Animation", genres: ["Anime"], status: "Running", premiered: "2024-01-08", network: { name: "Cadena Inventada" }, webChannel: null, image: null } }
];
const TV_TARDANA = [
  { score: 1, show: { id: 503, name: "Tardana", type: "Scripted", genres: ["Comedy"], status: "Running", premiered: "2023-05-01", network: { name: "Cadena Inventada" }, webChannel: null,
    image: { medium: "https://static.tvmaze.com/uploads/images/medium_portrait/1/503.jpg", original: "https://static.tvmaze.com/uploads/images/original_untouched/1/503.jpg" } } }
];
/* la que TVmaze només coneix pel nom de fora */
const TV_CALAMAR = [
  { score: 1, show: { id: 504, name: "Squid Game", type: "Scripted", genres: ["Drama", "Thriller"], status: "Ended", premiered: "2021-09-17", weight: 100, network: null, webChannel: { name: "Netflix" },
    image: { medium: "https://static.tvmaze.com/uploads/images/medium_portrait/1/504.jpg", original: "https://static.tvmaze.com/uploads/images/original_untouched/1/504.jpg" } } },
  { score: 0.7, show: { id: 505, name: "Squid Game: The Challenge", type: "Reality", genres: [], status: "Running", premiered: "2023-11-22", weight: 90, network: null, webChannel: { name: "Netflix" }, image: null } }
];
/* la que té un títol de dues lletres */
const TV_24 = [{ score: 1, show: { id: 506, name: "24", type: "Scripted", genres: ["Action"], status: "Ended", premiered: "2001-11-06", weight: 95, network: { name: "FOX" }, webChannel: null, image: null } }];
const WP = {
  ca: [
    { pageid: 12, title: "Segon origen de prova", index: 1, description: "pel·lícula de 2015", pageprops: { wikibase_item: "Q9002" }, langlinks: [{ lang: "en", title: "Second Origin Test" }] },
    { pageid: 11, title: "Origen (pel·lícula)", index: 2, description: "pel·lícula de 2010 dirigida per Cristina Inventada", pageprops: { wikibase_item: "Q9001" },
      langlinks: [{ lang: "en", title: "Inception Test (film)" }], thumbnail: { source: "https://upload.wikimedia.org/wikipedia/ca/thumb/a/ab/Origen.jpg/250px-Origen.jpg", width: 250, height: 370 } },
    /* soroll: la Viquipèdia busca a tot l'article i torna coses que no s'assemblen gens al que has escrit */
    { pageid: 13, title: "Una altra cosa (pel·lícula)", index: 4, description: "pel·lícula de 1969", pageprops: { wikibase_item: "Q9009" }, langlinks: [{ lang: "en", title: "Something Else (film)" }] }
  ],
  es: [
    { pageid: 21, title: "Inception Test", index: 1, description: "película de 2010 dirigida por Cristina Inventada", pageprops: { wikibase_item: "Q9001" }, langlinks: [{ lang: "en", title: "Inception Test (film)" }] },
    { pageid: 22, title: "El origen perdido (película)", index: 2, description: "película de 1999", pageprops: { wikibase_item: "Q9003" }, langlinks: [{ lang: "en", title: "The Lost Origin" }],
      thumbnail: { source: "https://upload.wikimedia.org/wikipedia/commons/x/xx/Una_foto_qualsevol.jpg", width: 500, height: 300 } },
    { pageid: 23, title: "Otra cosa (película de 2007)", index: 5, description: "película de 2007", pageprops: { wikibase_item: "Q9010" }, langlinks: [{ lang: "en", title: "Another Thing (2007 film)" }] }
  ],
  en: [],
  cartells: { redirects: [{ from: "The Lost Origin", to: "The Lost Origin (1999 film)" }], pages: [
    { pageid: 41, title: "Second Origin Test", thumbnail: { source: "https://upload.wikimedia.org/wikipedia/en/1/11/Second_origin.jpg", width: 260, height: 380 } },
    { pageid: 42, title: "The Lost Origin (1999 film)", thumbnail: { source: "https://upload.wikimedia.org/wikipedia/en/2/22/Lost_origin.jpg", width: 255, height: 390 } },
    { pageid: 43, title: "Inception Test (film)", thumbnail: { source: "https://upload.wikimedia.org/wikipedia/en/4/44/Inception_test.jpg", width: 258, height: 387 } }
  ] },
  jocs: [
    /* a la Viquipèdia té caràtula vertical, però Steam no té la seva amb el nom de sempre: es fa servir la de la Viquipèdia */
    { pageid: 32, title: "Hollow Prophet", index: 2, description: "2021 platform-adventure video game", pageprops: { wikibase_item: "Q9102" },
      thumbnail: { source: "https://upload.wikimedia.org/wikipedia/en/4/48/Hollow_prophet.jpg", width: 270, height: 360 } },
    /* té caràtula vertical a la Viquipèdia i també a Steam: va primer la de Steam */
    { pageid: 31, title: "Hollow Proof (video game)", index: 1, description: "2017 video game", pageprops: { wikibase_item: "Q9101" },
      thumbnail: { source: "https://upload.wikimedia.org/wikipedia/en/3/33/Hollow_proof.jpg", width: 273, height: 365 } },
    /* a la Viquipèdia la caràtula és apaïsada (la capçalera de la botiga), però el joc és a Steam */
    { pageid: 33, title: "Hollow Problem", index: 3, description: "2024 video game", pageprops: { wikibase_item: "Q9103" },
      thumbnail: { source: "https://upload.wikimedia.org/wikipedia/en/5/55/Hollow_problem_apaisada.jpg", width: 460, height: 215 } },
    /* apaïsada, i Steam no té la vertical amb el nom de sempre */
    { pageid: 34, title: "Hollow Promise", index: 4, description: "2025 video game", pageprops: { wikibase_item: "Q9104" },
      thumbnail: { source: "https://upload.wikimedia.org/wikipedia/en/6/66/Hollow_promise_apaisada.jpg", width: 460, height: 215 } },
    /* quadrada, i el joc no és a Steam */
    { pageid: 35, title: "Hollow Proverb", index: 5, description: "2019 video game", pageprops: { wikibase_item: "Q9105" },
      thumbnail: { source: "https://upload.wikimedia.org/wikipedia/en/7/77/Hollow_proverb_quadrada.jpg", width: 316, height: 316 } }
  ],
  /* una altra cerca («mossy»): jocs que no tenen caràtula vertical ni a Steam ni a la Viquipèdia */
  jocs2: [
    /* apaïsada a la Viquipèdia, però Twitch té la seva caràtula (amb el títol; amb el nom que diu Wikidata, no) */
    { pageid: 51, title: "Mossy Vale", index: 1, description: "2020 video game", pageprops: { wikibase_item: "Q9201" },
      thumbnail: { source: "https://upload.wikimedia.org/wikipedia/en/8/81/Mossy_vale_apaisada.jpg", width: 460, height: 215 } },
    /* sense imatge, i a Twitch el seu nom porta a la imatge de farciment: CheapShark diu quin joc és a Steam */
    { pageid: 52, title: "Mossy Keep (video game)", index: 2, description: "2018 video game", pageprops: { wikibase_item: "Q9202" } },
    /* és a Steam però sense la caràtula de sempre: la botiga de Microsoft en té el pòster */
    { pageid: 53, title: "Mossy Crown", index: 3, description: "2022 video game", pageprops: { wikibase_item: "Q9203" } }
  ],
  /* el número de cada joc a Steam i com es diu a Twitch, com ho dona Wikidata */
  numeros: { Q9101: ["555003", ""], Q9102: ["555004", ""], Q9103: ["555001", "Hollow Problem: The Game"], Q9104: ["555002", ""],
    Q9201: ["", "Mossy Vale (2020)"], Q9202: ["", ""], Q9203: ["555022", ""] },
  /* els que Steam té amb la caràtula vertical de sempre */
  caratules: ["555001", "555003", "555020"],
  /* i els jocs dels quals Twitch té caràtula, pel nom (dels altres, en torna una de farciment) */
  twitch: ["Hollow Prophet", "Mossy Vale"],
  categories: {
    "Inception Test (film)": ["2010 science fiction action films", "American heist films", "Films about dreams", "2010s English-language films", "Films directed by Cristina Inventada"],
    "Hollow Proof (video game)": ["Metroidvania games", "Indie games", "Platformers", "Video games developed in Australia", "Video games about survival", "2017 video games", "Windows games"],
    "Hollow Problem": ["Roguelike deck-building games", "Indie games", "2024 video games", "Video games developed in Canada"]
  }
};

/* CheapShark: quin joc és a Steam, pel nom. Davant hi ha la segona part, que no s'ha de confondre amb el joc. */
const CS = { "Mossy Keep": [
  { gameID: "901", steamAppID: "555021", cheapest: "19.99", external: "Mossy Keep 2", thumb: "https://example.com/a.jpg" },
  { gameID: "902", steamAppID: null, cheapest: "4.99", external: "Mossy Keep", thumb: "https://example.com/b.jpg" },
  { gameID: "900", steamAppID: "555020", cheapest: "9.99", external: "Mossy Keep", thumb: "https://example.com/c.jpg" }
] };
/* La botiga de Microsoft: de cada producte, les imatges amb la seva mida i per a què són. */
const cartell = (codi) => ({ ImagePurpose: "Poster", Width: 720, Height: 1080, Uri: "//" + XBOX + "/image/apps." + codi });
const producte = (titol, imatges, tipus) => ({ ProductId: "9TEST" + titol.length, ProductKind: tipus || "Game", LocalizedProperties: [{ ProductTitle: titol, Images: imatges }] });
const XB = { "Mossy Crown": { Products: [
  producte("Mossy Crown 2", [cartell("segona-part")]),
  producte("Mossy Crown Deluxe Edition", [{ ImagePurpose: "BoxArt", Width: 1080, Height: 1080, Uri: "//" + XBOX + "/image/apps.quadrada" }, cartell("crown-deluxe")]),
  producte("Mossy Crown", [cartell("crown-aplicacio")], "Application"),
  producte("Mossy Crown®", [{ ImagePurpose: "SuperHeroArt", Width: 1920, Height: 1080, Uri: "//" + XBOX + "/image/apps.apaisada" }, cartell("crown")])
] } };
/* Apple Books: el llibre que es busca, un homònim d'un altre autor i un altre llibre del mateix autor. */
const mz = (nom) => "https://" + APPLE + "/image/thumb/Publication116/v4/aa/bb/cc/" + nom + ".jpg/100x100bb.jpg";
const APPLE_LLIBRES = { resultCount: 3, results: [
  { trackName: "Un altre llibre del nord", artistName: "Un Altre Autor", artworkUrl100: mz("altre-llibre") },
  { trackName: "El far del nord", artistName: "Algú Que No És", artworkUrl100: mz("homonim") },
  { trackName: "El far del nord (Edició en català)", artistName: "Un Altre Autor & Coautora", artworkUrl100: mz("far-nord") }
] };

/* Simula les fonts en un context i apunta què s'hi demana. mode: be | res | falla | limit. imatges: be | lenta.
   imatge: { vertical, apaisada, steam, steam2, twitch, cartell } (les de Steam, Twitch i la botiga de Microsoft són
   diferents de les altres, per poder-les distingir). */
const imatgesDeProva = async (p) => ({ vertical: await c.imatgeDeProva(p, 300, 420), apaisada: await c.imatgeDeProva(p, 460, 215),
  steam: await c.imatgeDeProva(p, 300, 450), steam2: await c.imatgeDeProva(p, 320, 480), twitch: await c.imatgeDeProva(p, 285, 380), cartell: await c.imatgeDeProva(p, 400, 600) });
async function simular(ctx, imatge) {
  const vist = { peticions: [], altres: [], llocs: [], mode: "be", imatges: "be" };
  const json = (ruta, cos, estat, mes) => ruta.fulfill({ status: estat || 200, contentType: "application/json",
    headers: Object.assign({ "access-control-allow-origin": "*", "access-control-expose-headers": "Retry-After" }, mes || {}), body: JSON.stringify(cos) });
  await ctx.route(/^https?:\/\//, async (ruta) => {
    const r = ruta.request(), u = new URL(r.url());
    if (u.hostname === "127.0.0.1" || u.hostname === "localhost") return ruta.continue();
    const imatgeHost = ["s4.anilist.co", "covers.openlibrary.org", "static.tvmaze.com", "upload.wikimedia.org", "cdn.mangabaka.org", "cdn.mangabaka.dev", STEAM, TWITCH, XBOX, APPLE].includes(u.hostname);
    if (imatgeHost) {
      vist.peticions.push({ host: u.hostname, url: u.href, imatge: true, copia: r.resourceType() === "fetch" });
      if (vist.imatges === "lenta") await new Promise((s) => setTimeout(s, 1200));
      /* Les d'Open Library fan de servidor que no deixa llegir la imatge des d'una altra web: es veu, però no es pot copiar. */
      if (u.hostname === "covers.openlibrary.org" && r.resourceType() === "fetch") return ruta.abort("failed");
      /* Les de MangaBaka: el servidor de les mides tampoc no deixa copiar; l'altre sí, però no té la gran (@2) de totes. */
      if (u.hostname === "cdn.mangabaka.org" && r.resourceType() === "fetch") return ruta.abort("failed");
      if (u.hostname === "cdn.mangabaka.dev" && /@2\/cGFnb2RhLW5vLTI$/.test(u.pathname)) return ruta.fulfill({ status: 404, contentType: "text/plain", headers: { "access-control-allow-origin": "*" }, body: "no hi es" });
      const de = { status: 200, contentType: "image/jpeg", headers: { "cache-control": "no-store", "access-control-allow-origin": "*" } };
      if (u.hostname === STEAM) {
        const joc = (/\/apps\/(\d+)\/library_600x900(_2x)?\.jpg$/.exec(u.pathname) || [])[1];
        if (!WP.caratules.includes(joc)) return ruta.fulfill({ status: 404, contentType: "text/html", body: "no hi es" });
        return ruta.fulfill(Object.assign(de, { body: joc === "555003" ? imatge.steam2 : imatge.steam }));
      }
      if (u.hostname === TWITCH) {
        /* Twitch no diu «no hi és»: porta a una imatge de farciment, que no ha de fer mai de portada */
        if (/\/ttv-static\/404_boxart/.test(u.pathname)) return ruta.fulfill(Object.assign(de, { body: imatge.vertical }));
        const clau = (/\/ttv-boxart\/(.+)-\d+x\d+\.jpg$/.exec(decodeURIComponent(u.pathname)) || [])[1];
        if (!WP.twitch.includes(clau)) return ruta.fulfill({ status: 302, headers: { location: "https://" + TWITCH + "/ttv-static/404_boxart-285x380.jpg", "access-control-allow-origin": "*" }, body: "" });
        return ruta.fulfill(Object.assign(de, { body: imatge.twitch }));
      }
      if (u.hostname === XBOX) return ruta.fulfill(Object.assign(de, { body: imatge.cartell }));
      return ruta.fulfill(Object.assign(de, { body: /apaisada|quadrada|\/id\/333-/.test(u.href) ? imatge.apaisada : imatge.vertical }));
    }
    const fonts = ["graphql.anilist.co", "openlibrary.org", "api.mangabaka.org", "api.tvmaze.com", "en.wikipedia.org", "es.wikipedia.org", "ca.wikipedia.org",
      "www.wikidata.org", "www.cheapshark.com", "displaycatalog.mp.microsoft.com", "itunes.apple.com"];
    /* (www.google.com: la comprovació de xarxa que fa Firebase quan es queda sense connexió) */
    if (u.hostname === "photon.komoot.io") { vist.llocs.push(u.searchParams.get("q")); return ruta.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: '{"features":[]}' }); }
    if (!fonts.includes(u.hostname)) { if (u.hostname !== "www.google.com") vist.altres.push(u.hostname); return ruta.abort("blockedbyclient"); }
    if (r.method() === "OPTIONS") return ruta.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type,accept", "access-control-allow-methods": "GET, POST, OPTIONS" } });
    const cos = r.postData();
    vist.peticions.push({ host: u.hostname, url: u.href, params: Object.fromEntries(u.searchParams), cos: cos ? JSON.parse(cos) : null, capcaleres: r.headers() });
    if (vist.mode === "falla") return ruta.abort("internetdisconnected");
    if (vist.mode === "limit") return ruta.fulfill({ status: 429, contentType: "text/plain", headers: { "access-control-allow-origin": "*", "access-control-expose-headers": "Retry-After", "retry-after": String(vist.espera || 60) }, body: "massa peticions" });
    const res = vist.mode === "res";
    if (u.hostname === "graphql.anilist.co") return json(ruta, alResposta(JSON.parse(cos), res ? [] : AL_COMICS));
    if (u.hostname === "api.mangabaka.org") return json(ruta, res ? { status: 200, pagination: { count: 0 }, data: [] } : /pagoda/i.test(u.searchParams.get("q")) ? MB_PAGODA : MB_NOVELES);
    if (u.hostname === "openlibrary.org") return json(ruta, res ? { numFound: 0, docs: [] } : OL_LLIBRES);
    if (u.hostname === "api.tvmaze.com") { const qtv = u.searchParams.get("q").trim(); return json(ruta, res ? [] : /^squid game$/i.test(qtv) ? TV_CALAMAR : qtv === "24" ? TV_24 : /\s/.test(qtv) ? [] : qtv === "tardana" ? TV_TARDANA : TV_SERIES); }
    /* les fonts de més portades: només se'ls pregunta quan les altres no en tenen cap que serveixi */
    if (u.hostname === "www.cheapshark.com") return json(ruta, res ? [] : CS[u.searchParams.get("title")] || []);
    if (u.hostname === "displaycatalog.mp.microsoft.com") return json(ruta, res ? { Products: [] } : XB[u.searchParams.get("query")] || { Products: [] });
    if (u.hostname === "itunes.apple.com") return json(ruta, res || !/far del nord/i.test(u.searchParams.get("term")) ? { resultCount: 0, results: [] } : APPLE_LLIBRES);
    /* Wikipedia */
    const wiki = u.hostname.split(".")[0], q = u.searchParams;
    if (q.get("action") === "expandtemplates") {
      /* Wikidata: una línia per joc, «Q1={{#property:P1733|from=Q1}}|{{#property:P4467|from=Q1}}», torna «Q1=número a Steam|nom a
         Twitch» (cada un, buit si Wikidata no el té) */
      const text = (q.get("text").match(/Q\d+(?==)/g) || []).map((k) => k + "=" + (WP.numeros[k] || ["", ""]).join("|")).join("\n");
      return json(ruta, { expandtemplates: { wikitext: text } });
    }
    if (q.get("generator") === "search") {
      const joc = /Infobox video game/.test(q.get("gsrsearch"));
      return json(ruta, { batchcomplete: true, query: { pages: res ? [] : joc ? (/^mossy/i.test(q.get("gsrsearch")) ? WP.jocs2 : WP.jocs) : WP[wiki] } });
    }
    if (q.get("prop") === "categories") {
      const cats = (WP.categories[q.get("titles")] || []).map((x) => ({ ns: 14, title: "Category:" + x }));
      return json(ruta, { batchcomplete: true, query: { pages: [{ pageid: 1, title: q.get("titles"), categories: cats }] } });
    }
    return json(ruta, { batchcomplete: true, query: WP.cartells });
  });
  return vist;
}
/* (img: la miniatura que es veu; si la imatge no ha carregat o no és vertical, s'amaga i queda la icona) */
const llista = (p) => p.evaluate(() => Array.from(document.querySelectorAll("[data-sugerencias] .sug")).map((el) => {
  const i = el.querySelector("img");
  return { titol: el.querySelector("b").textContent, linia: (el.querySelector(".sug-texto span") || {}).textContent || "", img: i && i.style.display !== "none" ? i.src : "" };
}));
/* (el que es pregunta a la Wikipedia, sense accents ni signes ni la plantilla) */
const MRnet = (x) => x.replace(/hastemplate:.*$/, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const escriu = async (p, text) => { await p.click("#f-titulo"); await p.fill("#f-titulo", ""); await p.type("#f-titulo", text, { delay: 25 }); };
const surt = (p) => p.waitForSelector("[data-sugerencias] .sug", { timeout: 8000 });
/* La llista, amb les miniatures ja carregades (o fallades): és com la veu qui tria. */
const oberta = async (p) => {
  await surt(p);
  /* (dues passades: si una imatge no hi és, se'n prova una altra, que també ha de carregar) */
  for (let i = 0; i < 2; i++) {
    await p.waitForFunction(() => Array.from(document.querySelectorAll("[data-sugerencias] .sug img")).every((i) => i.complete), null, { timeout: 8000 });
    await p.waitForTimeout(80);
  }
};
const galeriaDe = (p, n) => p.waitForFunction((n) => document.querySelectorAll(".galeria .galeria-una").length === n, n, { timeout: 8000 }).then(() => true, () => false);
const deFont = (vist, host) => vist.peticions.filter((x) => x.host === host && !x.imatge);
const omplert = (p) => p.evaluate(() => { const el = document.querySelector("[data-relleno] p"), quina = el && el.querySelector("b"); return el ? el.textContent.slice(quina ? quina.textContent.length : 0).trim() : ""; });
const valors = (p) => p.evaluate(() => { const o = {}; document.querySelectorAll(".hoja input[id^='campo-']").forEach((i) => { o[i.id.slice(6)] = i.value; }); return o; });
const copiada = (p, altra) => p.waitForFunction((a) => { const i = document.querySelector(".portada-muestra img"), s = i ? i.getAttribute("src") : ""; return /^data:image\//.test(s) && s !== a; }, altra || "", { timeout: 8000 });
const fins = async (fn) => { for (let i = 0; i < 30; i++) { if (await fn()) return true; await new Promise((s) => setTimeout(s, 200)); } return false; };
const premuts = (p, llegenda) => p.evaluate((l) => {
  const fs = Array.from(document.querySelectorAll(".hoja fieldset")).find((x) => x.querySelector("legend") && x.querySelector("legend").textContent.trim().startsWith(l));
  return fs ? Array.from(fs.querySelectorAll(".opcion[aria-pressed='true']")).map((b) => b.textContent.trim()) : null;
}, llegenda);

async function recorregut(navegador, nom, mida) {
  console.log("\n== suggeriments · " + nom + " " + mida.width + "x" + mida.height);
  const mobil = mida.width < 900;
  await c.netejar();
  const usuari = await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida);
  const p = D.pagina;
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  const imatge = await imatgesDeProva(p);
  const vist = await simular(D.ctx, imatge);
  await p.evaluate(() => { MR.faltan = new Set(); });
  const portades = async () => ((await c.peticio(BASE + "usuarios/" + usuari.uid + "/portadas", { headers: ADMIN })).documents || []).length;
  const titol = () => p.inputValue("#f-titulo");
  const tria = (clau) => p.click("[data-sug='" + clau + "']");
  const ambGenere = () => p.waitForFunction(() => { const el = document.querySelector("[data-relleno] p"); return el && el.textContent.includes("gènere"); }, null, { timeout: 8000 });
  const aDalt = async () => { await p.evaluate(() => document.querySelector("#f-titulo").scrollIntoView({ block: "start" })); await p.waitForTimeout(120); };
  const afegir = async () => { if (mobil) await p.click(".nav-mas"); else await p.click(".lateral .boton"); await p.waitForSelector("#f-titulo"); };
  const obrirDetalls = async () => { if (!(await p.evaluate(() => document.querySelector("details.plegable").open))) await p.click("details.plegable > summary"); };
  const estat = () => p.evaluate(() => { const b = document.querySelector(".cat-opcion[aria-pressed='true']"); return b ? b.dataset.cat : ""; });
  const portadaForm = () => p.evaluate(() => { const i = document.querySelector(".portada-muestra img"); return i ? i.getAttribute("src") : ""; });
  const descartar = async () => { await p.click(".hoja-cab button[aria-label='Tanca']"); if (await p.locator(".dialogo").count()) await p.click(".dialogo .boton.peligro"); await tancat(p); };

  /* --- manga i manhwa (AniList) --- */
  await afegir();
  await p.click("[data-cat='manga']");
  await p.type("#f-titulo", "To", { delay: 25 });
  await p.waitForTimeout(900);
  ok("amb dues lletres encara no es busca res", vist.peticions.length === 0 && (await p.locator("[data-sugerencias]").count()) === 0);
  await p.type("#f-titulo", "rre de", { delay: 25 });
  await oberta(p);
  let l = await llista(p);
  ok("en escriure «Torre de» surten els suggeriments d'AniList que s'hi assemblen; el que torna per un altre nom i no s'hi assembla, no", l.length === 2 && l[0].titol === "Torre de prova" && l[1].titol === "Torre de prova: el retorn", JSON.stringify(l.map((x) => x.titol)));
  ok("cada un diu què és, de quin any i de qui", l[0].linia === "Manhwa · 2019 · Guionista Inventat, Dibuixant Inventada" && l[1].linia === "Manhwa · 2024", l[0].linia + " | " + l[1].linia);
  ok("amb la miniatura de la portada (i una icona si no en té)", /bx9001\.jpg$/.test(l[0].img) && l[1].img === "" && (await p.locator("[data-sugerencias] .sug:nth-child(2) .sug-mini svg").count()) === 1);
  ok("al peu diu d'on surten", (await p.textContent(".sug-pie span")) === "Font: AniList");
  const al = deFont(vist, "graphql.anilist.co");
  ok("s'ha fet una sola petició, no una per lletra", al.length === 1, String(al.length));
  ok("a AniList només hi va el text del títol (i quin tipus d'obra es busca)", al[0] && JSON.stringify(al[0].cos.variables) === JSON.stringify({ f: ["MANGA", "ONE_SHOT"], q0: "Torre de" }) && !al[0].capcaleres.referer && !al[0].capcaleres.cookie && !al[0].capcaleres.authorization,
    al[0] && JSON.stringify(al[0].cos.variables));
  ok("el camp fa de llista desplegable per als lectors de pantalla", (await p.getAttribute("#f-titulo", "role")) === "combobox" && (await p.getAttribute("#f-titulo", "aria-expanded")) === "true"
    && (await p.locator("#f-sugerencias [role='listbox'] [role='option']").count()) === 2);
  await c.captura(p, "suggeriments-" + nom + "-01-llista");
  ok("la llista no desborda la pantalla", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));

  await p.click("[data-sug='al:9001']");
  await p.waitForSelector("[data-relleno]");
  ok("en triar-ne un, posa el títol i tanca la llista", (await p.inputValue("#f-titulo")) === "Torre de prova" && (await p.locator("[data-sugerencias]").count()) === 0);
  ok("era un manhwa apuntat com a manga: el passa a Manhwa", (await estat()) === "manhwa");
  ok("i diu què ha omplert", (await omplert(p)) === "Omplert amb AniList: portada, autor, gènere, capítols totals, publicació. L'he passada a Manhwa.", await omplert(p));
  await p.waitForFunction(() => { const f = document.querySelector(".portada-muestra img"); return f && /^data:image\//.test(f.getAttribute("src")); }, null, { timeout: 8000 });
  ok("la portada s'ha copiat reduïda amb les teves (ja no és un enllaç de fora)", /^data:image\/jpeg/.test(await portadaForm()));
  await obrirDetalls();
  let v = await valors(p);
  ok("autor i capítols totals omplerts", v.autor === "Guionista Inventat, Dibuixant Inventada" && v.total === "179", JSON.stringify(v));
  ok("gèneres de la llista de la web (i no els poc rellevants) i publicació", JSON.stringify(await premuts(p, "Gènere")) === JSON.stringify(["Acció", "Aventura", "Fantasia", "Isekai"]) && JSON.stringify(await premuts(p, "Publicació")) === JSON.stringify(["Finalitzat"]),
    JSON.stringify(await premuts(p, "Gènere")) + " " + JSON.stringify(await premuts(p, "Publicació")));
  await p.evaluate(() => document.querySelector("#f-titulo").scrollIntoView({ block: "start" })); await p.waitForTimeout(150);
  await c.captura(p, "suggeriments-" + nom + "-02-omplert");
  ok("sense desbordaments amb la fitxa omplerta", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.click("[data-guardar]"); await tancat(p);
  let f = await fitxa(p, "Torre de prova");
  ok("es desa com a manhwa amb tot el que ha omplert", f && f.categoria === "manhwa" && f.det.autor === "Guionista Inventat, Dibuixant Inventada" && f.det.total === "179" && f.det.publicacion === "finalizado"
    && JSON.stringify(f.det.genero) === JSON.stringify(["Acción", "Aventura", "Fantasía", "Isekai"]), JSON.stringify(f && f.det));
  await quiet(p);
  ok("la portada és una imatge teva, desada al servidor", f && esId(f.portada) && !!(await c.peticio(BASE + "usuarios/" + usuari.uid + "/portadas/" + f.portada, { headers: ADMIN })).fields.datos.stringValue.startsWith("data:image/jpeg"));
  const imatges = (await c.peticio(BASE + "usuarios/" + usuari.uid + "/portadas", { headers: ADMIN })).documents || [];
  ok("i no en queda cap de sobrera", imatges.length === 1, String(imatges.length));

  /* --- un títol conegut d'una altra categoria: es proposa dient què és i, en triar-lo, la fitxa hi passa --- */
  await afegir();
  await p.click("[data-cat='manga']");
  await escriu(p, "squid game");
  await oberta(p);
  const altra = await p.evaluate(() => { const o = document.querySelector("[data-sugerencias] .sug:first-child [data-otra]"), s = o && o.querySelector(".sello"), x = document.querySelector("[data-cat='series']");
    return { l: Array.from(document.querySelectorAll("[data-sugerencias] .sug b:first-child")).map((b) => b.textContent), linia: o && o.textContent, segell: !!s && s.className.split(" ").pop() === Array.from(x.classList).find((k) => /^c\d/.test(k)) }; });
  ok("apuntant un manga, «squid game» proposa la primera la sèrie, amb el segell i el nom de la seva categoria", altra.l[0] === "Squid Game" && altra.linia === "Sèrie · 2021 · Netflix" && altra.segell, JSON.stringify(altra));
  ok("i al peu hi surt també la seva font", (await p.textContent(".sug-pie span")) === "Font: AniList, TVmaze", await p.textContent(".sug-pie span"));
  await c.captura(p, "suggeriments-" + nom + "-01b-altra-categoria");
  ok("la llista tampoc no desborda la pantalla", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.click("[data-otra]");
  await p.waitForSelector("[data-relleno]");
  ok("en triar-la, la fitxa passa a Sèries i ho diu", (await estat()) === "series" && (await titol()) === "Squid Game" && (await omplert(p)) === "Omplert amb TVmaze: portada, gènere, emissió, plataforma. L'he passada a Sèries.", (await estat()) + " / " + (await titol()) + " / " + (await omplert(p)));
  await copiada(p);
  await p.click("[data-accion='deshacer-sugerencia']");
  ok("«Desfés» la torna a Manga, amb el que s'havia escrit", (await estat()) === "manga" && (await titol()) === "squid game" && (await portadaForm()) === "", (await estat()) + " / " + (await titol()) + " / " + (await portadaForm()));
  await descartar();

  /* --- un manga: toms, demografia i res de canviar de categoria --- */
  await afegir();
  await p.click("[data-cat='manga']");
  await escriu(p, "tou no");
  await oberta(p);
  l = await llista(p);
  ok("en una categoria de manga, a igual semblança va primer el que és manga", l[0].titol === "Tou no Tabi" && l[0].linia === "Manga · 2015 · Mangaka Inventat", JSON.stringify(l.map((x) => x.titol + " / " + x.linia)));
  await p.click("[data-sug='al:9002']");
  await p.waitForSelector("[data-relleno]");
  await obrirDetalls();
  v = await valors(p);
  ok("manga: es queda a Manga, amb «12 toms», demografia i «En publicació»", (await estat()) === "manga" && v.total === "12 toms" && JSON.stringify(await premuts(p, "Demografia")) === JSON.stringify(["Shonen"])
    && JSON.stringify(await premuts(p, "Publicació")) === JSON.stringify(["En publicació"]) && !(await omplert(p)).includes("passada"), JSON.stringify(v) + " " + (await omplert(p)));

  /* --- triar-ne un altre: la fitxa passa a ser aquella obra; «Desfés» torna a la d'abans --- */
  await copiada(p);
  await p.fill("#campo-autor", "L'autor que jo sé");
  await p.fill("#f-opinion", "Una opinió meva.");
  const copies9001 = () => vist.peticions.filter((x) => x.imatge && /cover\/large\/bx9001\.jpg$/.test(x.url)).length;
  const abans9001 = copies9001();
  await escriu(p, "torre de p");
  await oberta(p);
  await tria("al:9001");
  await p.waitForFunction(() => document.querySelector("[data-relleno] p").textContent.includes("passada"));
  v = await valors(p);
  ok("en triar-ne un altre, la fitxa passa a ser aquella obra: el títol, la categoria i les dades de la font en lloc de les que hi havia",
    (await titol()) === "Torre de prova" && (await estat()) === "manhwa" && v.autor === "Guionista Inventat, Dibuixant Inventada" && v.total === "179"
    && JSON.stringify(await premuts(p, "Gènere")) === JSON.stringify(["Acció", "Aventura", "Fantasia", "Isekai"]) && JSON.stringify(await premuts(p, "Publicació")) === JSON.stringify(["Finalitzat"]),
    (await titol()) + " " + (await estat()) + " " + JSON.stringify(v) + JSON.stringify(await premuts(p, "Gènere")));
  ok("la portada també: es torna a demanar la de l'obra nova", await fins(() => copies9001() > abans9001));
  ok("la nota, l'opinió i el que la font no sap no es toquen", (await p.inputValue("#f-opinion")) === "Una opinió meva.");
  await copiada(p);
  await p.fill("#f-opinion", "Això ho he escrit després de triar.");
  await p.click("[data-accion='deshacer-sugerencia']");
  await p.waitForFunction(() => !document.querySelector("[data-relleno]"));
  v = await valors(p);
  ok("«Desfés»: torna el títol que escrivies, la categoria, la portada i les dades que hi havia abans de triar", (await titol()) === "torre de p" && (await estat()) === "manga" && v.total === "12 toms" && v.autor === "L'autor que jo sé"
    && /^data:image\//.test(await portadaForm()) && JSON.stringify(await premuts(p, "Gènere")) === JSON.stringify(["Drama", "Ciència-ficció"]) && JSON.stringify(await premuts(p, "Demografia")) === JSON.stringify(["Shonen"]),
    (await titol()) + " " + (await estat()) + " " + JSON.stringify(v) + JSON.stringify(await premuts(p, "Gènere")) + (await portadaForm()).slice(0, 30));
  ok("i no toca el que has escrit després", (await p.inputValue("#f-opinion")) === "Això ho he escrit després de triar.");
  await p.waitForTimeout(900);
  ok("després de desfer no torna a obrir la llista tota sola", (await p.locator("[data-sugerencias]").count()) === 0);
  await descartar();
  ok("en descartar el formulari, les portades que s'hi havien copiat s'esborren", await fins(async () => (await portades()) === 1), String(await portades()));

  /* --- canviar de categoria amb el títol ja escrit --- */
  await afegir();
  await p.click("[data-cat='viajes']");
  let abans = vist.peticions.length;
  await escriu(p, "Torre de prova");
  await p.waitForTimeout(900);
  ok("en un viatge només es pregunta per llocs, a qui sap on són", vist.peticions.length === abans && vist.llocs.join() === "Torre de prova" && (await p.locator("[data-sugerencias]").count()) === 0);
  await obrirDetalls();
  ok("ni hi ha el botó de buscar portada", (await p.locator("[data-accion='buscar-portada']").count()) === 0);
  await p.evaluate(() => document.querySelector("#f-titulo").scrollIntoView({ block: "start" }));
  await p.click("[data-cat='manhwa']");
  await oberta(p);
  ok("en passar-lo a Manhwa, busca amb el que ja hi ha escrit i ensenya la llista", (await llista(p)).length === 2);
  await p.click(".hoja-cab h2");
  await p.waitForFunction(() => !document.querySelector("[data-sugerencias]"));
  ok("tocant fora es tanca, i la fitxa segueix oberta amb el que havies escrit", (await p.inputValue("#f-titulo")) === "Torre de prova" && (await p.locator(".hoja").count()) === 1);
  await p.click("#f-titulo");
  await p.keyboard.type(":");
  await oberta(p);
  if (!mobil) {
    /* --- teclat --- */
    await p.keyboard.press("ArrowDown"); await p.keyboard.press("ArrowDown");
    ok("amb les fletxes es recorre la llista", (await p.getAttribute("#f-titulo", "aria-activedescendant")) === "f-sug-1" && (await p.getAttribute("#f-sug-1", "aria-selected")) === "true");
    await p.keyboard.press("Escape");
    ok("Escape tanca la llista i no la fitxa", (await p.locator("[data-sugerencias]").count()) === 0 && (await p.locator(".hoja #f-titulo").count()) === 1);
    await p.keyboard.type(" ");
    await oberta(p);
    await p.keyboard.press("ArrowDown"); await p.keyboard.press("Enter");
    await p.waitForSelector("[data-relleno]");
    ok("Retorn tria el que està marcat", (await p.inputValue("#f-titulo")) === "Torre de prova" && (await omplert(p)).startsWith("Omplert amb AniList"));
  }
  await descartar();

  /* --- llibres: Open Library i MangaBaka alhora --- */
  await afegir();
  await p.click("[data-cat='libros']");
  await escriu(p, "El far de la boir");
  await oberta(p);
  await p.waitForFunction(() => document.querySelectorAll("[data-sugerencias] .sug").length === 3);
  await oberta(p);
  l = await llista(p);
  ok("llibres: barreja Open Library i MangaBaka i ordena per semblança (el registre fusionat amb un altre no surt, ni el llibre que no s'assembla al que escrius)", l.length === 3 && l[0].titol === "El far de la boira" && l[1].titol === "El far de la boira: Crònica" && l[2].titol === "El far de la boira il·lustrat"
    && (await p.textContent(".sug-pie span")) === "Font: Open Library, MangaBaka", JSON.stringify(l.map((x) => x.titol)));
  ok("una coberta apaïsada no surt de miniatura: queda la icona", l[2].img === "" && (await p.locator("[data-sugerencias] .sug:nth-child(3) .sug-mini svg").count()) === 1, l[2].img);
  ok("el títol és el de l'edició en la teva llengua, amb autor i any", l[0].linia === "Autora Inventada · 2019" && /\/b\/id\/222-M\.jpg$/.test(l[0].img) && l[1].linia === "Novel·la · 2016 · Novel·lista Inventada · 1432 capítols" && l[1].img === "https://cdn.mangabaka.org/plain/w120/bm92ZWxsYTkxMDE.jpg", l[0].linia + " | " + l[0].img + " | " + l[1].linia + " | " + l[1].img);
  const mbp = deFont(vist, "api.mangabaka.org").pop();
  ok("a MangaBaka hi va el títol i que es busquen novel·les (res més, ni galetes ni d'on vens)", mbp && mbp.params.q === "El far de la boir" && mbp.params.type === "novel" && mbp.params.limit === "8"
    && JSON.stringify(new URL(mbp.url).searchParams.getAll("content_rating")) === JSON.stringify(["safe", "suggestive"]) && Object.keys(mbp.params).sort().join() === "content_rating,limit,q,type"
    && !mbp.capcaleres.referer && !mbp.capcaleres.cookie && !mbp.capcaleres.authorization, mbp && mbp.url);
  ok("de cada novel·la tria el títol que s'assembla al que escrius, encara que no sigui l'anglès", l[1].titol === "El far de la boira: Crònica");
  const olp = deFont(vist, "openlibrary.org").pop();
  ok("a Open Library hi va el títol (l'última paraula pot estar a mitges) i la llengua", olp && olp.params.q === "title:(El far de la (boir OR boir*))" && olp.params.lang === "ca", olp && JSON.stringify(olp.params));
  ok("mentre només es mira la llista de llibres no es pregunta res a Apple Books", deFont(vist, "itunes.apple.com").length === 0);
  await tria("ol:/works/OL3W");
  await p.waitForFunction(() => { const el = document.querySelector("[data-relleno] p"); return el && el.textContent.includes("portada vertical"); }, null, { timeout: 12000 }).catch(() => {});
  ok("un llibre amb la coberta apaïsada: omple les dades, no posa la portada i ho diu", (await portadaForm()) === ""
    && (await omplert(p)) === "Omplert amb Open Library: autor. No he trobat cap portada vertical: en pots posar una de teva a «Més detalls».", (await portadaForm()) + " | " + (await omplert(p)));
  let ab = deFont(vist, "itunes.apple.com");
  ok("abans de dir-ho ha buscat la coberta a Apple Books, amb el títol i l'autor (i res més)", ab.length === 1 && ab[0].params.term === "El far de la boira il·lustrat Il·lustradora Inventada" && ab[0].params.media === "ebook" && ab[0].params.country === "es"
    && Object.keys(ab[0].params).sort().join() === "country,entity,limit,media,term" && !ab[0].capcaleres.referer && !ab[0].capcaleres.cookie, JSON.stringify(ab.map((x) => x.params)));
  await escriu(p, "El far del");
  await oberta(p);
  ok("amb «El far del» només queda el llibre que es diu així", (await llista(p)).map((x) => x.titol).join() === "El far del nord", JSON.stringify(await llista(p)));
  abans = vist.peticions.length;
  await tria("ol:/works/OL2W");
  await copiada(p).catch(() => {});
  ok("un llibre sense coberta a Open Library: la d'Apple Books, del mateix títol i autor (ni l'homònim d'un altre autor ni un altre llibre seu)", (await titol()) === "El far del nord"
    && (await omplert(p)).startsWith("Omplert amb Open Library: portada, autor") && vist.peticions.slice(abans).some((x) => x.copia && /\/far-nord\.jpg\/600x900bb\.jpg$/.test(x.url))
    && !vist.peticions.some((x) => /homonim|altre-llibre/.test(x.url)), (await titol()) + " | " + (await omplert(p)) + " | " + JSON.stringify(vist.peticions.slice(abans).filter((x) => x.imatge).map((x) => x.url)));
  ab = deFont(vist, "itunes.apple.com");
  ok("a Apple Books hi ha anat el títol amb el primer autor", ab.length === 2 && ab[1].params.term === "El far del nord Un Altre Autor", JSON.stringify(ab.map((x) => x.params.term)));
  await escriu(p, "El far de la boir");
  await oberta(p);
  await tria("ol:/works/OL1W");
  await p.waitForFunction(() => document.querySelector("[data-relleno] p").textContent.includes("pàgines"));
  await obrirDetalls();
  v = await valors(p);
  ok("llibre: autor, pàgines i gèneres", v.autor === "Autora Inventada" && v.paginas === "412" && JSON.stringify(await premuts(p, "Gènere")) === JSON.stringify(["Fantasia", "Juvenil"])
    && (await omplert(p)) === "Omplert amb Open Library: portada, autor, pàgines, gènere.", JSON.stringify(v) + " " + JSON.stringify(await premuts(p, "Gènere")) + " " + (await omplert(p)));
  await p.waitForTimeout(700);
  ok("si la imatge no es deixa copiar, la portada queda enllaçada", (await portadaForm()) === "https://covers.openlibrary.org/b/id/222-L.jpg", await portadaForm());
  await p.click("[data-guardar]"); await tancat(p);
  f = await fitxa(p, "El far de la boira");
  ok("i es desa igualment, amb l'enllaç de la portada", f && f.portada === "https://covers.openlibrary.org/b/id/222-L.jpg" && f.det.paginas === 412, JSON.stringify(f && [f.portada, f.det]));

  /* --- una novel·la web (MangaBaka): capítols totals i portada copiada d'on es deixa --- */
  await afegir();
  await p.click("[data-cat='libros']");
  await escriu(p, "El far de la boir");
  await oberta(p);
  abans = vist.peticions.length;
  await tria("mb:9101");
  await p.waitForSelector("[data-relleno]");
  await copiada(p);
  await obrirDetalls();
  v = await valors(p);
  ok("novel·la: títol, autor, capítols totals i gènere", (await titol()) === "El far de la boira: Crònica" && v.autor === "Novel·lista Inventada" && v.capitulos === "1432" && JSON.stringify(await premuts(p, "Gènere")) === JSON.stringify(["Novel·la"])
    && (await omplert(p)) === "Omplert amb MangaBaka: portada, autor, capítols totals, gènere.", (await titol()) + " " + JSON.stringify(v) + " " + (await omplert(p)));
  let copies = vist.peticions.slice(abans).filter((x) => x.copia).map((x) => x.url);
  ok("la portada es copia de la versió gran del servidor que ho permet, d'un sol intent", JSON.stringify(copies) === JSON.stringify(["https://cdn.mangabaka.dev/imgproxy/plain/x350@2/bm92ZWxsYTkxMDE"]), JSON.stringify(copies));
  /* (amb un altre títol, perquè no es confongui amb la fitxa «El far de la boira» que es fa servir més avall) */
  await p.fill("#f-titulo", "Crònica de la boira");
  await p.click("[data-guardar]"); await tancat(p);
  f = await fitxa(p, "Crònica de la boira");
  ok("i es desa amb la portada copiada (no enllaçada) i d'on ve apuntat", f && f.portada && !/^https:/.test(f.portada) && f.det.capitulos === 1432 && f.sug && f.sug.clave === "mb:9101" && f.sug.fuente === "MangaBaka", JSON.stringify(f && [f.portada, f.det, f.sug]));
  await afegir();
  await p.click("[data-cat='libros']");
  await escriu(p, "La pagoda");
  await oberta(p);
  l = await llista(p);
  const pag = (t) => l.find((x) => x.titol === t) || {};
  ok("novel·les: fins a dos autors, capítols encara que arribin com a text, i la transcripció si no hi ha títol en anglès", pag("La pagoda dels mil graons").linia === "Novel·la · 2012 · Autor de la Pagoda, Un Altre · 2341 capítols"
    && pag("La pagoda apaisada").linia === "Novel·la" && pag("La pagoda sense res").linia === "Novel·la", JSON.stringify(l.map((x) => x.titol + " | " + x.linia)));
  ok("una coberta que la font diu que és apaïsada no es demana ni s'ensenya; sense coberta, la icona", pag("La pagoda apaisada").img === "" && pag("La pagoda sense res").img === ""
    && !vist.peticions.some((x) => x.imatge && /cGFnb2RhLWFwYWlzYWRh/.test(x.url)), JSON.stringify(vist.peticions.filter((x) => x.imatge && /pagoda|cGFnb2Rh/.test(x.url)).map((x) => x.url)));
  abans = vist.peticions.length;
  await tria("mb:9111");
  await p.waitForSelector("[data-relleno]");
  await copiada(p);
  copies = vist.peticions.slice(abans).filter((x) => x.copia).map((x) => x.url.split("/plain/")[1].split("/")[0]);
  ok("si la versió gran no hi és, es copia la normal", JSON.stringify(copies) === JSON.stringify(["x350@2", "x350@1"]), JSON.stringify(copies));
  await escriu(p, "La pagoda");
  await oberta(p);
  await tria("mb:9112");
  await p.waitForSelector("[data-relleno]");
  await p.waitForTimeout(400);
  ok("triar després la de coberta apaïsada treu la portada de l'anterior i avisa que no n'hi ha de vertical", (await portadaForm()) === "" && (await titol()) === "La pagoda apaisada"
    && (await omplert(p)) === "Omplert amb MangaBaka: gènere. No he trobat cap portada vertical: en pots posar una de teva a «Més detalls».", (await portadaForm()) + " | " + (await omplert(p)));
  await descartar();

  /* --- l'enllaç de wtr-lab: el títol i el capítol surten de l'adreça --- */
  await afegir();
  await p.click("[data-cat='libros']");
  await p.click("[data-estado='en_curso']");
  await obrirDetalls();
  const WTR = "https://wtr-lab.com/en/novel/8683/my-girlfriend-is-a-cello-player/chapter-245";
  abans = vist.peticions.length;
  await p.fill("#campo-enlace", WTR);
  await p.waitForSelector("[data-nota-enlace]");
  v = await valors(p);
  ok("enganxar l'enllaç d'un capítol de wtr-lab posa el títol, el capítol i «A la web» (que eren buits)", (await titol()) === "My girlfriend is a cello player" && v.voy === "245" && v.enlace === WTR
    && (await p.evaluate(() => { const b = Array.from(document.querySelectorAll(".hoja .opcion[aria-pressed='true']")).map((x) => x.textContent.trim()); return b.includes("A la web") && b.includes("Capítol"); })),
    (await titol()) + " " + JSON.stringify(v));
  ok("i ho diu sota l'enllaç", (await p.textContent("[data-nota-enlace]")) === "He llegit de l'enllaç el títol i per on vas (capítol 245). El títol surt de l'adreça: revisa'l.", await p.textContent("[data-nota-enlace]"));
  ok("sense demanar res a wtr-lab", !vist.altres.includes("wtr-lab.com") && vist.peticions.slice(abans).every((x) => x.host !== "wtr-lab.com"));
  await p.fill("#f-titulo", "La meva nòvia toca el violoncel");
  await p.fill("#campo-voy", "250");
  await p.fill("#campo-enlace", "");
  await p.fill("#campo-enlace", "https://wtr-lab.com/es/serie-8683/my-girlfriend-is-a-cello-player/chapter-251?service=google");
  await p.waitForTimeout(200);
  ok("el que ja has escrit (títol, capítol) no es trepitja en enganxar un altre enllaç", (await titol()) === "La meva nòvia toca el violoncel" && (await valors(p)).voy === "250" && (await p.locator("[data-nota-enlace]").count()) === 0, (await titol()) + " " + (await valors(p)).voy);
  ok("es llegeixen les adreces de wtr-lab i només aquestes", await p.evaluate(() => {
    const l = MR.leerEnlaceLectura;
    return JSON.stringify(l("https://wtr-lab.com/en/novel/60709/i-logged-in-ten-thousand-years-early")) === JSON.stringify({ titulo: "I logged in ten thousand years early", capitulo: null })
      && l("https://wtr-lab.com/en/novel/8683/abc/chapter-12?x=1").capitulo === 12 && l("https://www.wtr-lab.com/serie-12/a-b/old/chapter-3").capitulo === 3
      && l("https://wtr-lab.com/en/novel-finder?text=x") === null && l("https://wtr-lab.com.example.org/en/novel/1/a-b") === null && l("https://example.org/en/novel/1/a-b/chapter-2") === null
      && l("http://wtr-lab.com/en/novel/1/a-b") === null && l("wtr-lab.com/en/novel/1/a-b") === null && l(null) === null;
  }));
  await p.locator("#campo-enlace").scrollIntoViewIfNeeded();
  await c.captura(p, "suggeriments-" + nom + "-05-wtr-lab");
  await p.click("[data-guardar]"); await tancat(p);
  f = await fitxa(p, "La meva nòvia toca el violoncel");
  ok("es desa amb l'enllaç, el capítol i el format", f && /chapter-251/.test(f.det.enlace) && f.det.voy.n === 250 && f.det.voy.u === "capitulo" && f.det.formato === "online", JSON.stringify(f && f.det));

  /* --- sèries (TVmaze): desar de seguida mentre la portada encara es copia --- */
  await afegir();
  await p.click("[data-cat='series']");
  await escriu(p, "boira");
  await oberta(p);
  l = await llista(p);
  ok("sèries: primer la que es diu just així, i cada una amb l'any i on es fa", l.length === 2 && l[0].titol === "Boira" && l[0].linia === "2024 · Cadena Inventada" && l[1].titol === "Boira baixa" && l[1].linia === "2021 · Netflix", JSON.stringify(l));
  await escriu(p, "boira ba");
  await p.waitForFunction(() => document.querySelectorAll("[data-sugerencias] .sug").length === 1);
  l = await llista(p);
  const tv = deFont(vist, "api.tvmaze.com").slice(-2).map((x) => x.params.q);
  ok("sèries: si amb tot el text no surt res, prova sense l'última paraula, i es queda amb la que s'hi assembla", JSON.stringify(tv) === JSON.stringify(["boira ba", "boira"]) && l.length === 1 && l[0].titol === "Boira baixa" && l[0].linia === "2021 · Netflix", JSON.stringify(tv) + JSON.stringify(l));
  vist.imatges = "lenta";
  await p.click("[data-sug='tv:501']");
  await p.waitForSelector("[data-relleno]");
  ok("sèrie: gèneres, emissió i plataforma (només si és de la llista)", (await omplert(p)) === "Omplert amb TVmaze: portada, gènere, emissió, plataforma.", await omplert(p));
  ok("de moment la portada és la imatge petita enllaçada", /medium_portrait\/1\/501\.jpg$/.test(await portadaForm()), await portadaForm());
  await p.click("[data-guardar]"); await tancat(p);
  vist.imatges = "be";
  f = await fitxa(p, "Boira baixa");
  ok("en desar de seguida, espera que s'acabi de copiar i la desa com a imatge teva", f && esId(f.portada) && JSON.stringify(f.det.genero) === JSON.stringify(["Drama", "Suspense", "Misterio"]) && f.det.emision === "finalizada" && f.det.plataforma === "Netflix",
    JSON.stringify(f && [f.portada, f.det]));
  ok("la còpia surt de la imatge gran", vist.peticions.some((x) => x.imatge && /original_untouched\/1\/501\.jpg$/.test(x.url)));

  /* --- triar abans que la miniatura hagi carregat: la portada espera a saber quina forma té --- */
  await afegir();
  await p.click("[data-cat='series']");
  vist.imatges = "lenta";
  await escriu(p, "tardana");
  await surt(p);
  await tria("tv:503");
  await p.waitForSelector("[data-relleno]");
  ok("si tries abans que la miniatura hagi carregat, de moment no posa cap portada", (await portadaForm()) === "" && (await omplert(p)) === "Omplert amb TVmaze: gènere, emissió.", (await portadaForm()) + " | " + (await omplert(p)));
  await p.click("[data-guardar]"); await tancat(p);
  vist.imatges = "be";
  f = await fitxa(p, "Tardana");
  ok("i en desar de seguida, espera a veure que és vertical, la copia i la desa amb la portada", f && esId(f.portada) && !!f.sug && f.sug.clave === "tv:503" && f.sug.portada === f.portada, JSON.stringify(f && [f.portada, f.sug]));

  /* --- pel nom que té aquí: TVmaze només sap que es diu «Squid Game» (js/famosas.js) --- */
  await afegir();
  await p.click("[data-cat='series']");
  abans = vist.peticions.length;
  await escriu(p, "el juego del cal");
  await oberta(p);
  l = await llista(p);
  ok("una sèrie pel nom que té aquí: surt la primera, amb el nom d'allà a sota", l.length === 1 && l[0].titol === "El juego del calamar" && l[0].linia === "Squid Game · 2021 · Netflix" && /504\.jpg$/.test(l[0].img), JSON.stringify(l));
  const tvNom = vist.peticions.slice(abans).filter((x) => x.host === "api.tvmaze.com").map((x) => x.params.q).sort();
  ok("a TVmaze se li pregunta pel que s'ha escrit i pel nom amb què la coneix, i res més", tvNom.join("|") === "Squid Game|el juego del|el juego del cal", tvNom.join("|"));
  await aDalt();
  ok("sense desbordaments amb el nom d'allà a sota", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await c.captura(p, "suggeriments-" + nom + "-09-nom-daqui");
  await tria("tv:504");
  await p.waitForSelector("[data-relleno]");
  ok("en triar-la, el títol queda com l'has escrit tu i s'omple amb el que en sap TVmaze", (await titol()) === "El juego del calamar" && (await omplert(p)).startsWith("Omplert amb TVmaze: portada, gènere, emissió, plataforma"), (await titol()) + " | " + (await omplert(p)));
  await descartar();

  /* --- un títol de dues lletres: només es busca si és el d'una obra coneguda («24») --- */
  await afegir();
  await p.click("[data-cat='series']");
  abans = vist.peticions.length;
  await escriu(p, "zq"); await p.waitForTimeout(700);
  ok("amb dues lletres qualssevol no es pregunta res", !vist.peticions.slice(abans).some((x) => x.host === "api.tvmaze.com") && (await p.locator("[data-sugerencias]").count()) === 0);
  await escriu(p, "24");
  await oberta(p);
  l = await llista(p);
  ok("però si són el títol sencer d'una sèrie coneguda («24»), surt", l.length === 1 && l[0].titol === "24" && l[0].linia === "2001 · FOX", JSON.stringify(l));
  await descartar();

  /* --- pel·lícules (Wikipedia en català, castellà i anglès) --- */
  await afegir();
  await p.click("[data-cat='peliculas']");
  abans = vist.peticions.length;
  await escriu(p, "origen");
  await oberta(p);
  l = await llista(p);
  const wp = vist.peticions.slice(abans).filter((x) => !x.imatge);
  ok("pel·lícules: es busca a la Viquipèdia en català, castellà i anglès, i al final el cartell que falta", wp.length === 4 && wp.slice(0, 3).map((x) => x.host.slice(0, 2)).sort().join() === "ca,en,es" && wp[3].host === "en.wikipedia.org"
    && wp[3].params.titles === "The Lost Origin|Second Origin Test", JSON.stringify(wp.map((x) => x.host + " " + (x.params.titles || x.params.gsrsearch))));
  ok("amb la plantilla de pel·lícula de cada una i l'última paraula oberta", wp.some((x) => x.params.gsrsearch === "origen* hastemplate:\"Infotaula pel·lícula\"") && wp.some((x) => x.params.gsrsearch === "origen* hastemplate:\"Ficha de película\"")
    && wp.some((x) => x.params.gsrsearch === "origen* hastemplate:\"Infobox film\"" && x.params.lllang === "ca"));
  ok("la mateixa pel·lícula trobada en dues llengües surt un sol cop, amb el títol en la teva; després, la que comença així sense comptar l'article", l.length === 3 && l[0].titol === "Origen" && l[0].linia === "2010 · Cristina Inventada" && l[1].titol === "El origen perdido" && l[2].titol === "Segon origen de prova",
    JSON.stringify(l));
  ok("i el que la Viquipèdia torna sense que el títol s'hi assembli gens (soroll) no surt", !l.some((x) => /altra cosa|Otra cosa|Something|Another/i.test(x.titol)), JSON.stringify(l.map((x) => x.titol)));
  ok("el cartell surt de la catalana o de l'anglesa, mai una foto qualsevol de la castellana", /wikipedia\/ca\/thumb\/a\/ab\/Origen\.jpg/.test(l[0].img) && /wikipedia\/en\/2\/22\/Lost_origin\.jpg$/.test(l[1].img) && /wikipedia\/en\/1\/11\/Second_origin\.jpg$/.test(l[2].img), JSON.stringify(l.map((x) => x.img)));
  await p.click("[data-sug='wp:Q9001']");
  await p.waitForFunction(() => { const el = document.querySelector("[data-relleno] p"); return el && el.textContent.includes("gènere"); }, null, { timeout: 8000 });
  await obrirDetalls();
  v = await valors(p);
  ok("pel·lícula: director i any, i un moment després els gèneres", v.director === "Cristina Inventada" && v.estreno === "2010" && JSON.stringify(await premuts(p, "Gènere")) === JSON.stringify(["Acció", "Ciència-ficció", "Crim"])
    && (await omplert(p)) === "Omplert amb Wikipedia: portada, director, any d'estrena, gènere.", JSON.stringify(v) + JSON.stringify(await premuts(p, "Gènere")) + (await omplert(p)));
  ok("els gèneres surten de les categories de la pàgina anglesa", vist.peticions.some((x) => x.params && x.params.prop === "categories" && x.params.titles === "Inception Test (film)"));
  await descartar();

  /* --- videojocs (Wikipedia en anglès) --- */
  await afegir();
  await p.click("[data-cat='videojuegos']");
  abans = vist.peticions.length;
  await escriu(p, "hollow pro");
  await oberta(p);
  l = await llista(p);
  const wj = vist.peticions.slice(abans).filter((x) => !x.imatge);
  ok("videojocs: una petició a la Viquipèdia en anglès", wj[0] && wj[0].host === "en.wikipedia.org" && wj[0].params.gsrsearch === "hollow pro* hastemplate:\"Infobox video game\"" && !/langlinks/.test(wj[0].params.prop), JSON.stringify(wj.map((x) => x.params)));
  ok("i una altra a Wikidata, per a tots alhora, per saber quin número té cada joc a Steam i com es diu a Twitch (només hi van els identificadors dels jocs)", wj.length === 2 && wj[1].host === "www.wikidata.org" && wj[1].params.action === "expandtemplates"
    && wj[1].params.text === ["Q9101", "Q9102", "Q9103", "Q9104", "Q9105"].map((k) => k + "=" + ["P1733", "P4467"].map((pr) => "{{#property:" + pr + "|from=" + k + "}}").join("|")).join("\n")
    && !wj[1].capcaleres.referer && !wj[1].capcaleres.cookie && !/hollow/i.test(wj[1].url), JSON.stringify(wj.map((x) => x.params.text || x.params.action)));
  ok("amb el nom sense el parèntesi i l'any", l.length === 5 && l[0].titol === "Hollow Proof" && l[0].linia === "2017" && l[1].titol === "Hollow Prophet" && l[1].linia === "2021", JSON.stringify(l));
  ok("la caràtula surt primer de Steam, encara que la Viquipèdia en tingui una; si Steam no la té, la de la Viquipèdia", /apps\/555003\/library_600x900\.jpg$/.test(l[0].img) && /Hollow_prophet\.jpg$/.test(l[1].img)
    && /apps\/555001\/library_600x900\.jpg$/.test(l[2].img), JSON.stringify(l.map((x) => x.img)));
  ok("i la de la Viquipèdia només si és vertical: amb una d'apaïsada o quadrada queda la icona", l[3].img === "" && l[4].img === "" && (await p.locator("[data-sugerencias] .sug:nth-child(4) .sug-mini svg").count()) === 1, JSON.stringify(l.map((x) => x.img)));
  ok("les imatges que no farien de portada ni tan sols es demanen", !vist.peticions.some((x) => x.imatge && /apaisada|quadrada/.test(x.url)));
  ok("al peu diu que surten de Wikipedia, de Steam i de Twitch", (await p.textContent(".sug-pie span")) === "Font: Wikipedia, Steam, Twitch", await p.textContent(".sug-pie span"));
  ok("mentre només es mira la llista no es pregunta res a les fonts de més (CheapShark, Microsoft)", !vist.peticions.some((x) => /cheapshark|microsoft/.test(x.host)));
  const aTwitch = () => vist.peticions.filter((x) => x.host === TWITCH).map((x) => decodeURIComponent(x.url.split("/ttv-boxart/")[1] || x.url));
  ok("la de Twitch només es demana dels jocs que no en tenen ni a Steam ni a la Viquipèdia, pel nom", JSON.stringify(aTwitch().filter((x) => !/404_boxart/.test(x)).sort()) === JSON.stringify(["Hollow Promise-285x380.jpg", "Hollow Proverb-285x380.jpg"]), JSON.stringify(aTwitch()));
  await p.click("[data-accion='cerrar-sugerencias']");
  await obrirDetalls();
  await p.evaluate(() => document.querySelector("[data-accion='buscar-portada']").scrollIntoView({ block: "center" }));
  await p.click("[data-accion='buscar-portada']");
  ok("«Cerca una portada» d'un joc només ensenya les verticals que carreguen, de totes les fonts: dues de Steam, dues de la Viquipèdia i una de Twitch", (await galeriaDe(p, 5))
    && (await p.textContent(".portada-acciones")).includes("Font: Wikipedia, Steam, Twitch, CheapShark, Microsoft Store"), String(await p.locator(".galeria .galeria-una").count()));
  const galJocs = await p.evaluate(() => Array.from(document.querySelectorAll(".galeria .galeria-una img")).map((i) => i.src));
  ok("per ordre: primer les del joc que més s'assembla al títol, i de cada joc Steam, la Viquipèdia i Twitch", /apps\/555003\//.test(galJocs[0]) && /Hollow_proof\.jpg$/.test(galJocs[1])
    && /Hollow_prophet\.jpg$/.test(galJocs[2]) && /ttv-boxart\/Hollow%20Prophet-285x380\.jpg$/.test(galJocs[3]) && /apps\/555001\//.test(galJocs[4]), JSON.stringify(galJocs));
  ok("i en prémer el botó sí que es pregunta a la botiga de Microsoft pels tres primers jocs (a CheapShark no: ja se sap quins són a Steam)",
    await fins(async () => deFont(vist, "displaycatalog.mp.microsoft.com").map((x) => x.params.query).sort().join() === "Hollow Problem,Hollow Proof,Hollow Prophet") && deFont(vist, "www.cheapshark.com").length === 0,
    JSON.stringify(deFont(vist, "displaycatalog.mp.microsoft.com").map((x) => x.params.query)));
  await aDalt();
  await escriu(p, "hollow pro");
  await oberta(p);
  await p.click("[data-sug='wp:Q9101']");
  await p.waitForFunction(() => { const el = document.querySelector("[data-relleno] p"); return el && el.textContent.includes("gènere"); }, null, { timeout: 8000 });
  await obrirDetalls();
  ok("videojoc: caràtula i gèneres (sense confondre «jocs sobre…» amb un gènere)", JSON.stringify(await premuts(p, "Gènere")) === JSON.stringify(["Plataformes", "Metroidvania", "Indie"]) && (await omplert(p)) === "Omplert amb Wikipedia: portada, gènere.",
    JSON.stringify(await premuts(p, "Gènere")) + (await omplert(p)));
  await p.click("[data-guardar]"); await tancat(p);
  f = await fitxa(p, "Hollow Proof");
  ok("es desa amb la caràtula copiada", f && esId(f.portada) && JSON.stringify(f.det.genero) === JSON.stringify(["Metroidvania", "Indie", "Plataformas"]), JSON.stringify(f && [f.portada, f.det]));
  ok("i la que s'ha copiat és la gran de Steam, no la de la Viquipèdia", vist.peticions.some((x) => x.copia && /apps\/555003\/library_600x900_2x\.jpg$/.test(x.url)) && !vist.peticions.some((x) => x.copia && /Hollow_proof\.jpg$/.test(x.url)));

  /* --- un joc i després un altre al mateix formulari: ha de canviar tot, la caràtula també --- */
  await quiet(p);
  const desades = await portades();
  await afegir();
  await p.click("[data-cat='videojuegos']");
  await escriu(p, "hollow pro");
  await oberta(p);
  await tria("wp:Q9101");
  await ambGenere();
  await copiada(p);
  const caratulaA = await portadaForm();
  await obrirDetalls();
  await p.fill("#f-opinion", "M'està agradant molt.");
  await aDalt();
  abans = vist.peticions.length;
  await escriu(p, "hollow prob");
  await oberta(p);
  await tria("wp:Q9103");
  await ambGenere();
  await copiada(p, caratulaA);
  ok("en triar un altre joc canvia tot: el títol, els gèneres i la caràtula", (await titol()) === "Hollow Problem" && JSON.stringify((await premuts(p, "Gènere")).sort()) === JSON.stringify(["Estratègia", "Indie", "Roguelike"])
    && (await omplert(p)) === "Omplert amb Wikipedia: portada, gènere." && (await portadaForm()) !== caratulaA, (await titol()) + " " + JSON.stringify(await premuts(p, "Gènere")) + " " + (await omplert(p)));
  ok("la caràtula nova és la vertical de Steam: enllaçada la petita i copiada la gran", vist.peticions.some((x) => x.copia && /apps\/555001\/library_600x900_2x\.jpg$/.test(x.url)));
  ok("el número de Steam ja se sabia: no es torna a demanar", !vist.peticions.slice(abans).some((x) => x.params && x.params.action === "expandtemplates"));
  ok("l'opinió segueix sent la teva", (await p.inputValue("#f-opinion")) === "M'està agradant molt.");
  await p.click("[data-accion='deshacer-sugerencia']");
  await p.waitForFunction(() => !document.querySelector("[data-relleno]"));
  ok("«Desfés» torna al joc d'abans, amb la seva caràtula i els seus gèneres", (await portadaForm()) === caratulaA && JSON.stringify(await premuts(p, "Gènere")) === JSON.stringify(["Plataformes", "Metroidvania", "Indie"]) && (await titol()) === "hollow prob",
    (await titol()) + " " + JSON.stringify(await premuts(p, "Gènere")));
  await escriu(p, "hollow prom");
  await oberta(p);
  await tria("wp:Q9104");
  await p.waitForFunction(() => { const el = document.querySelector("[data-relleno] p"); return el && el.textContent.includes("portada vertical"); }, null, { timeout: 12000 }).catch(() => {});
  ok("un joc que no té caràtula vertical enlloc es queda sense portada (la de l'anterior es treu, i els seus gèneres) i ho diu", (await titol()) === "Hollow Promise" && (await portadaForm()) === "" && JSON.stringify(await premuts(p, "Gènere")) === "[]"
    && (await omplert(p)) === "Títol posat amb Wikipedia. No he trobat cap portada vertical: en pots posar una de teva a «Més detalls».", (await titol()) + " | " + (await portadaForm()).slice(0, 60) + " | " + (await omplert(p)));
  const xb = deFont(vist, "displaycatalog.mp.microsoft.com").filter((x) => x.params.query === "Hollow Promise");
  ok("abans de dir-ho ha preguntat a la botiga de Microsoft pel títol (i res més: ni galetes ni d'on vens)", xb.length === 1 && Object.keys(xb[0].params).sort().join() === "$top,languages,market,query"
    && !xb[0].capcaleres.referer && !xb[0].capcaleres.cookie && !xb[0].capcaleres.authorization, JSON.stringify(xb.map((x) => x.params)));
  await escriu(p, "hollow prov");
  await oberta(p);
  await tria("wp:Q9105");
  await p.waitForFunction(() => { const el = document.querySelector("[data-relleno] p"); return document.querySelector("#f-titulo").value === "Hollow Proverb" && el && el.textContent.includes("portada vertical"); }, null, { timeout: 12000 }).catch(() => {});
  ok("ni amb una de quadrada: no la posa, i ho diu", (await portadaForm()) === "" && (await omplert(p)).includes("No he trobat cap portada vertical"), await omplert(p));
  const cs = deFont(vist, "www.cheapshark.com");
  ok("d'aquest, que Wikidata no sap si és a Steam, també s'ha preguntat a CheapShark pel nom (només el títol)", cs.length === 1 && cs[0].params.title === "Hollow Proverb" && Object.keys(cs[0].params).sort().join() === "limit,title"
    && !cs[0].capcaleres.referer && !cs[0].capcaleres.cookie, JSON.stringify(cs.map((x) => x.params)));
  await escriu(p, "hollow proph");
  await oberta(p);
  await tria("wp:Q9102");
  await copiada(p);
  ok("si Steam no té la caràtula d'un joc, es posa i es copia la de la Viquipèdia", (await titol()) === "Hollow Prophet" && (await omplert(p)) === "Omplert amb Wikipedia: portada."
    && vist.peticions.some((x) => x.copia && /Hollow_prophet\.jpg$/.test(x.url)), (await titol()) + " | " + (await omplert(p)));
  await aDalt();
  await c.captura(p, "suggeriments-" + nom + "-05-sense-vertical");
  await descartar();
  ok("en descartar, de les caràtules copiades pel camí no en queda cap", await fins(async () => (await portades()) === desades), (await portades()) + " / " + desades);

  /* --- jocs sense caràtula vertical ni a Steam ni a la Viquipèdia: Twitch i les fonts de més --- */
  await afegir();
  await p.click("[data-cat='videojuegos']");
  await escriu(p, "mossy");
  await oberta(p);
  l = await llista(p);
  ok("un joc amb la caràtula apaïsada a la Viquipèdia i que no és a Steam surt amb la de Twitch: amb el títol, perquè amb el nom que diu Wikidata porta a la de farciment", l.length === 3 && l[0].titol === "Mossy Vale"
    && /ttv-boxart\/Mossy%20Vale-285x380\.jpg$/.test(l[0].img) && aTwitch().includes("Mossy Vale (2020)-285x380.jpg"), JSON.stringify(l) + JSON.stringify(aTwitch()));
  ok("si Twitch no té el joc (porta a la imatge de farciment), no s'ensenya res: queda la icona", l[1].titol === "Mossy Keep" && l[1].img === "" && l[2].titol === "Mossy Crown" && l[2].img === ""
    && aTwitch().includes("Mossy Keep-285x380.jpg") && aTwitch().includes("Mossy Crown-285x380.jpg") && (await p.locator("[data-sugerencias] .sug:nth-child(2) .sug-mini svg").count()) === 1, JSON.stringify(l));
  ok("i encara no s'ha preguntat res a CheapShark ni a la botiga de Microsoft per aquests jocs", !vist.peticions.some((x) => !x.imatge && /cheapshark|microsoft/.test(x.host) && /Mossy/.test(x.url)));
  await c.captura(p, "suggeriments-" + nom + "-07-twitch");
  abans = vist.peticions.length;
  await tria("wp:Q9201");
  await copiada(p).catch(() => {});
  ok("en triar-lo es posa la de Twitch (enllaçada la petita, copiada la gran) sense preguntar a ningú més", (await titol()) === "Mossy Vale" && (await omplert(p)) === "Omplert amb Wikipedia: portada."
    && vist.peticions.slice(abans).some((x) => x.copia && /ttv-boxart\/Mossy%20Vale-600x800\.jpg$/.test(x.url)) && !vist.peticions.slice(abans).some((x) => /cheapshark|microsoft/.test(x.host)),
    (await titol()) + " | " + (await omplert(p)) + " | " + JSON.stringify(vist.peticions.slice(abans).map((x) => x.url)));
  const deTwitch = await portadaForm();
  await escriu(p, "mossy");
  await oberta(p);
  abans = vist.peticions.length;
  await tria("wp:Q9202");
  await copiada(p, deTwitch).catch(() => {});
  ok("un joc que Wikidata no sap si és a Steam: CheapShark diu quin és pel nom (la segona part no compta) i es posa la caràtula de Steam", (await titol()) === "Mossy Keep" && (await omplert(p)) === "Omplert amb Wikipedia: portada."
    && (await portadaForm()) !== deTwitch && vist.peticions.slice(abans).some((x) => x.copia && /apps\/555020\/library_600x900_2x\.jpg$/.test(x.url)) && !vist.peticions.some((x) => /apps\/555021\//.test(x.url)),
    (await titol()) + " | " + (await omplert(p)) + " | " + JSON.stringify(vist.peticions.slice(abans).map((x) => x.url)));
  ok("a CheapShark i a la botiga de Microsoft hi ha anat el nom del joc en anglès, sense el parèntesi", deFont(vist, "www.cheapshark.com").pop().params.title === "Mossy Keep" && deFont(vist, "displaycatalog.mp.microsoft.com").pop().params.query === "Mossy Keep",
    deFont(vist, "www.cheapshark.com").pop().url);
  const deSteam = await portadaForm();
  await escriu(p, "mossy");
  await oberta(p);
  abans = vist.peticions.length;
  await tria("wp:Q9203");
  await copiada(p, deSteam).catch(() => {});
  ok("un joc que és a Steam sense la caràtula de sempre: el pòster de la botiga de Microsoft, el del joc que es diu igual (ni la segona part ni una aplicació)", (await titol()) === "Mossy Crown" && (await omplert(p)) === "Omplert amb Wikipedia: portada."
    && (await portadaForm()) !== deSteam && vist.peticions.slice(abans).some((x) => x.copia && /\/image\/apps\.crown\?w=600&h=900$/.test(x.url)) && !vist.peticions.some((x) => /segona-part|crown-aplicacio|quadrada|apps\.apaisada/.test(x.url)),
    (await titol()) + " | " + (await omplert(p)) + " | " + JSON.stringify(vist.peticions.slice(abans).map((x) => x.url)));
  ok("i a CheapShark no se li ha preguntat, perquè el número de Steam ja se sabia", !deFont(vist, "www.cheapshark.com").some((x) => x.params.title === "Mossy Crown"));
  await obrirDetalls();
  await p.evaluate(() => document.querySelector("[data-accion='buscar-portada']").scrollIntoView({ block: "center" }));
  await p.click("[data-accion='buscar-portada']");
  ok("«Cerca una portada» hi ensenya primer els dos pòsters de la botiga (el del joc i el de l'edició de luxe) i després les dels jocs que s'hi assemblen", (await galeriaDe(p, 4))
    && JSON.stringify(await p.evaluate(() => Array.from(document.querySelectorAll(".galeria .galeria-una img")).map((i) => i.src.split("/").pop()))) === JSON.stringify(["apps.crown?w=300&h=450", "apps.crown-deluxe?w=300&h=450", "Mossy%20Vale-285x380.jpg", "library_600x900.jpg"]),
    JSON.stringify(await p.evaluate(() => Array.from(document.querySelectorAll(".galeria .galeria-una img")).map((i) => i.src))));
  await p.waitForTimeout(200);
  await c.captura(p, "suggeriments-" + nom + "-08-mes-fonts");
  ok("sense desbordaments amb les portades de les fonts de més", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await descartar();
  ok("en descartar, tampoc no queda cap d'aquestes caràtules copiades", await fins(async () => (await portades()) === desades), (await portades()) + " / " + desades);

  /* --- una fitxa feta a mà, amb una imatge teva apaïsada: editar-la i triar-hi un suggeriment --- */
  await afegir();
  await p.click("[data-cat='videojuegos']");
  vist.mode = "res";
  await p.fill("#f-titulo", "El meu joc");
  await obrirDetalls();
  await p.setInputFiles("#f-portada", { name: "meva.jpg", mimeType: "image/jpeg", buffer: imatge.apaisada });
  await copiada(p);
  await p.evaluate(() => {
    const fs = Array.from(document.querySelectorAll(".hoja fieldset")).find((x) => x.querySelector("legend") && x.querySelector("legend").textContent.trim().startsWith("Gènere"));
    Array.from(fs.querySelectorAll(".opcion")).find((b) => b.textContent.trim() === "Plataformes").click();
  });
  await p.fill("#f-opinion", "El vaig trobar per casualitat.");
  await p.click("[data-guardar]"); await tancat(p);
  await quiet(p);
  vist.mode = "be";
  const abansEdicio = await portades();
  await anar(p, "videojuegos");
  await p.click(".tarjeta[aria-label^=\"El meu joc\"]"); await p.waitForSelector(".hoja .ficha-cabeza");
  await p.click("[data-accion='editar']"); await p.waitForSelector("#f-titulo");
  const meva = await portadaForm();
  await escriu(p, "hollow prom");
  await oberta(p);
  await tria("wp:Q9104");
  await p.waitForFunction(() => document.querySelector("#f-titulo").value === "Hollow Promise");
  await p.waitForTimeout(700);
  ok("en una fitxa amb una imatge teva, un joc sense caràtula vertical no te la treu (ni diu que en falti)", /^data:image\//.test(meva) && (await portadaForm()) === meva && !(await omplert(p)).includes("portada vertical"), await omplert(p));
  await escriu(p, "hollow prob");
  await oberta(p);
  await tria("wp:Q9103");
  await ambGenere();
  await copiada(p, meva);
  ok("i un joc que sí que en té: el títol, la caràtula i els gèneres passen a ser els seus, en lloc dels que hi havia posat a mà", (await titol()) === "Hollow Problem" && (await portadaForm()) !== meva
    && JSON.stringify((await premuts(p, "Gènere")).sort()) === JSON.stringify(["Estratègia", "Indie", "Roguelike"]) && (await omplert(p)) === "Omplert amb Wikipedia: portada, gènere.", (await titol()) + " " + JSON.stringify(await premuts(p, "Gènere")) + " " + (await omplert(p)));
  ok("l'opinió que hi tenies no es toca", (await p.inputValue("#f-opinion")) === "El vaig trobar per casualitat.");
  await aDalt();
  await c.captura(p, "suggeriments-" + nom + "-06-segon-joc");
  await p.click("[data-guardar]"); await tancat(p);
  f = await fitxa(p, "Hollow Problem");
  ok("es desa així, apuntant de quin suggeriment ve cada cosa", f && esId(f.portada) && !!f.sug && f.sug.clave === "wp:Q9103" && f.sug.portada === f.portada && JSON.stringify(f.sug.det) === JSON.stringify({ genero: ["Roguelike", "Estrategia", "Indie"] })
    && JSON.stringify(f.det.genero) === JSON.stringify(["Roguelike", "Estrategia", "Indie"]) && f.opinion === "El vaig trobar per casualitat.", JSON.stringify(f && [f.portada, f.sug, f.det, f.opinion]));
  await quiet(p);
  ok("i la imatge d'abans s'esborra: no en queda cap de sobrera", await fins(async () => (await portades()) === abansEdicio), (await portades()) + " / " + abansEdicio);
  await p.click(".hoja-cab button[aria-label='Tanca']"); await p.waitForFunction(() => !document.querySelector(".hoja"));

  /* --- editar una fitxa que ja existeix: res fins que no toques el títol; «Cerca una portada» --- */
  await quiet(p);
  await anar(p, "libros");
  await p.click(".tarjeta[aria-label^=\"El far de la boira\"]"); await p.waitForSelector(".hoja .ficha-cabeza");
  abans = vist.peticions.length;
  await p.click("[data-accion='editar']"); await p.waitForSelector("#f-titulo");
  await p.waitForTimeout(900);
  ok("en obrir una fitxa per editar-la no es busca res", vist.peticions.filter((x) => !x.imatge).length === vist.peticions.slice(0, abans).filter((x) => !x.imatge).length && (await p.locator("[data-sugerencias]").count()) === 0);
  await obrirDetalls();
  await p.evaluate(() => document.querySelector("[data-accion='buscar-portada']").scrollIntoView({ block: "center" }));
  await p.click("[data-accion='buscar-portada']");
  await p.waitForSelector(".galeria .galeria-una");
  ok("«Cerca una portada» ensenya les imatges verticals trobades amb el títol que hi ha (l'apaïsada, no)", (await galeriaDe(p, 2)) && (await p.textContent(".portada-acciones")).includes("Font: Open Library, MangaBaka, Apple Books"),
    JSON.stringify(await p.evaluate(() => Array.from(document.querySelectorAll(".galeria .galeria-una img")).map((i) => i.src))));
  await p.waitForTimeout(200);
  await c.captura(p, "suggeriments-" + nom + "-03-portades");
  ok("sense desbordaments amb les portades trobades", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  /* (surten a mesura que arriben: es toca una de concreta, la que es deixa copiar) */
  await p.click(".galeria .galeria-una:has(img[src*='cdn.mangabaka.org'])");
  await p.waitForFunction(() => { const i = document.querySelector(".portada-muestra img"); return i && /^data:image\//.test(i.getAttribute("src")); }, null, { timeout: 8000 });
  ok("en tocar-ne una, es posa de portada (copiada) i la resta de la fitxa no canvia", (await p.inputValue("#f-titulo")) === "El far de la boira" && (await p.locator(".galeria").count()) === 0 && (await valors(p)).autor === "Autora Inventada");
  await p.click("[data-guardar]"); await tancat(p);
  f = await fitxa(p, "El far de la boira");
  ok("i es desa", f && esId(f.portada));
  await p.click(".hoja-cab button[aria-label='Tanca']"); await p.waitForFunction(() => !document.querySelector(".hoja"));

  /* --- sense resultats, amb la font caiguda i quan demana anar més a poc a poc --- */
  await afegir();
  await p.click("[data-cat='series']");
  vist.mode = "res";
  await escriu(p, "una cosa que no existeix");
  await p.waitForTimeout(1200);
  ok("si no hi ha res que s'hi assembli, no surt cap llista i es pot seguir escrivint", (await p.locator("[data-sugerencias]").count()) === 0 && (await p.inputValue("#f-titulo")) === "una cosa que no existeix");
  vist.mode = "falla";
  await escriu(p, "boira sense xarxa");
  await p.waitForTimeout(1200);
  ok("si la font no respon, tampoc: ni llista ni cap avís que molesti", (await p.locator("[data-sugerencias]").count()) === 0 && (await p.locator(".hoja .error-campo").count()) === 0 && (await p.locator(".sug-ancla.cargando").count()) === 0);
  abans = vist.peticions.length;
  vist.mode = "be";
  await escriu(p, "Boirassa");
  await p.waitForTimeout(1200);
  ok("i a una font que no ha respost se la deixa tranquil·la uns segons, en comptes d'insistir a cada lletra", vist.peticions.length === abans, String(vist.peticions.length - abans));
  await p.click("[data-cat='peliculas']");
  vist.mode = "limit"; vist.espera = 6;
  await escriu(p, "origen limitat");
  await p.waitForTimeout(1200);
  abans = vist.peticions.length;
  vist.mode = "be";
  await escriu(p, "origen altre cop");
  await p.waitForTimeout(1200);
  ok("si la Viquipèdia diu que hi ha massa peticions, se la deixa tranquil·la una estona", vist.peticions.length === abans && (await p.locator("[data-sugerencias]").count()) === 0, String(vist.peticions.length - abans));
  ok("i es diu sota el títol, perquè no sembli que l'obra no existeix", /Wikipedia/.test(await p.textContent("[data-sin-sugerencias]")));
  await c.captura(p, "sense-suggeriments-" + nom);
  await p.waitForSelector("[data-sin-sugerencias]", { state: "detached", timeout: 9000 });
  ok("i, quan es pot, es torna a provar sol, sense tornar a escriure", vist.peticions.length > abans);
  await obrirDetalls();
  ok("es pot desar igualment amb el que has escrit", true);
  await p.click("[data-guardar]"); await tancat(p);
  ok("la fitxa escrita a mà es desa com sempre", !!(await fitxa(p, "origen altre cop")));

  /* --- Configuració: desactivar-los --- */
  await quiet(p);
  await anar(p, "ajustes");
  await p.waitForSelector("[data-panel='sugerencias']");
  ok("a Configuració s'explica què s'envia i a qui", (await p.textContent("[data-panel='sugerencias']")).includes("el que escrius al títol s'envia a Open Library, MangaBaka, AniList, TVmaze, Wikipedia")
    && (await p.getAttribute("[data-ajuste-sug='si']", "aria-pressed")) === "true");
  ok("i que només es posen portades verticals, d'on surten les dels jocs i a qui més s'envia el títol quan cal buscar-ne una altra", (await p.textContent("[data-panel='sugerencias']"))
    .includes("Només es posen portades verticals. La caràtula dels videojocs es demana a Steam, a Wikipedia i a Twitch, per aquest ordre: Steam rep el número del joc (que es pregunta a Wikidata) i Twitch, el seu nom. Si cap no serveix, o quan prems «Cerca una portada», el títol d'aquella obra s'envia també a Apple Books, CheapShark, Microsoft Store."),
    await p.textContent("[data-panel='sugerencias']"));
  await p.evaluate(() => document.querySelector("[data-panel='sugerencias']").scrollIntoView({ block: "center" })); await p.waitForTimeout(150);
  await c.captura(p, "suggeriments-" + nom + "-04-configuracio");
  await p.click("[data-ajuste-sug='no']");
  await quiet(p);
  const ajustos = (await c.peticio(BASE + "usuarios/" + usuari.uid + "/config/ajustes", { headers: ADMIN })).fields;
  ok("desactivar-los es desa per a tots els teus dispositius", ajustos.sugerencias && ajustos.sugerencias.booleanValue === false && (await p.getAttribute("[data-ajuste-sug='no']", "aria-pressed")) === "true");
  const faltenAbans = await p.evaluate(() => Array.from(MR.faltan));
  await p.reload(); await p.waitForFunction(() => window.MR && MR.store.estado.fase === "listo" && MR.store.estado.ajustes);
  await p.evaluate(() => { MR.faltan = new Set(); });
  await afegir();
  await p.click("[data-cat='manhwa']");
  abans = vist.peticions.length;
  await escriu(p, "Torre de prova");
  await p.waitForTimeout(1000);
  ok("desactivats: en escriure no s'envia res enlloc", vist.peticions.length === abans && (await p.locator("[data-sugerencias]").count()) === 0);
  await obrirDetalls();
  await p.click("[data-accion='buscar-portada']");
  await p.waitForSelector(".galeria .galeria-una");
  ok("però el botó «Cerca una portada» segueix funcionant, perquè el prems tu: la portada de l'obra que es diu així", await galeriaDe(p, 1));
  await descartar();
  await anar(p, "ajustes");
  await p.click("[data-ajuste-sug='si']");
  await quiet(p);

  /* --- sense connexió --- */
  await afegir();
  await p.click("[data-cat='manhwa']");
  await D.ctx.setOffline(true);
  await p.waitForFunction(() => !MR.store.estado.enLinea);
  abans = vist.peticions.length;
  await escriu(p, "Torre de prova");
  await p.waitForTimeout(900);
  await obrirDetalls();
  ok("sense connexió no es busca res ni s'ofereix buscar portada; el formulari funciona igual", vist.peticions.length === abans && (await p.locator("[data-sugerencias]").count()) === 0 && (await p.locator("[data-accion='buscar-portada']").count()) === 0
    && (await p.inputValue("#f-titulo")) === "Torre de prova");
  await D.ctx.setOffline(false);
  await p.waitForFunction(() => MR.store.estado.enLinea);
  await descartar();

  const falten = faltenAbans.concat(await p.evaluate(() => Array.from(MR.faltan)));
  ok("no s'ha demanat res a cap altre lloc, ni queden textos sense traduir ni errors", vist.altres.length === 0 && falten.length === 0 && D.errors.filter(filtreErrors).length === 0,
    vist.altres.concat(falten, D.errors.filter(filtreErrors)).slice(0, 4).join(" || "));
  await D.ctx.close();
}

/* En castellà i en fosc: els textos, les dues Wikipedies (sense la catalana) i una captura. */
async function foscICastella(navegador) {
  console.log("\n== suggeriments · mòbil, mode fosc, castellà");
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, c.MOBIL, { tema: "dark", idioma: "es" });
  const p = D.pagina;
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  const vist = await simular(D.ctx, await imatgesDeProva(p));
  await p.evaluate(() => { MR.faltan = new Set(); });
  await p.click(".nav-mas"); await p.waitForSelector("#f-titulo");
  await p.click("[data-cat='peliculas']");
  await escriu(p, "origen");
  await oberta(p);
  const wp = vist.peticions.filter((x) => !x.imatge && x.params.generator === "search");
  ok("en castellà: es busca a la Wikipedia en castellà i en anglès", wp.map((x) => x.host.slice(0, 2)).sort().join() === "en,es" && wp.some((x) => x.params.lllang === "es"), wp.map((x) => x.host).join());
  ok("«Fuente: Wikipedia» y «Cerrar»", (await p.textContent(".sug-pie span")) === "Fuente: Wikipedia" && (await p.textContent("[data-accion='cerrar-sugerencias']")) === "Cerrar");
  const lc = await llista(p);
  ok("una pel·lícula que la Wikipedia en castellà coneix per un altre nom surt igualment si la posa al davant; el soroll, no",
    lc.length === 2 && lc[0].titol === "Inception Test" && lc[1].titol === "El origen perdido", JSON.stringify(lc.map((x) => x.titol)));
  await c.captura(p, "suggeriments-mobil-fosc-01-llista");
  await p.click("[data-sug='wp:Q9001']");
  await p.waitForFunction(() => { const el = document.querySelector("[data-relleno] p"); return el && el.textContent.includes("género"); }, null, { timeout: 8000 });
  ok("«Rellenado con Wikipedia: portada, director, año de estreno, género.» y «Deshacer»", (await omplert(p)) === "Rellenado con Wikipedia: portada, director, año de estreno, género." && (await p.textContent("[data-accion='deshacer-sugerencia']")) === "Deshacer", await omplert(p));
  ok("el título, como lo conoce la Wikipedia en castellano", (await p.inputValue("#f-titulo")) === "Inception Test", await p.inputValue("#f-titulo"));
  await p.click(".hoja-cab button[aria-label='Cerrar']"); await p.click(".dialogo .boton.peligro"); await tancat(p);
  await p.click(".nav-mas"); await p.waitForSelector("#f-titulo");
  await p.click("[data-cat='manga']");
  await p.evaluate(() => MR.store.guardar(Object.assign(MR.fichaNueva("manga"), { titulo: "TOU NO: TABI" })));
  await escriu(p, "tou no");
  await oberta(p);
  const tinc = await p.$$eval("[data-sug]", (l) => l.filter((x) => x.querySelector("[data-ya]")).map((x) => x.dataset.sug + "/" + x.querySelector("[data-ya]").textContent.trim()));
  ok("a la llista es veu quina ja tens, encara que l'hagis escrita amb majúscules o altres signes", tinc.join() === "al:9002/Ya está en tus fichas", tinc.join());
  await p.click("[data-sug='al:9002']");
  await p.waitForSelector("[data-relleno]");
  await p.click("details.plegable > summary");
  ok("manga en castellano: «12 tomos»", (await p.inputValue("#campo-total")) === "12 tomos" && (await omplert(p)).startsWith("Rellenado con AniList: portada, autor, género, capítulos o tomos totales, publicación, demografía"), await omplert(p));
  await p.evaluate(() => document.querySelector("#f-titulo").scrollIntoView({ block: "start" })); await p.waitForTimeout(200);
  await c.captura(p, "suggeriments-mobil-fosc-02-omplert");
  await p.click("[data-guardar]"); await tancat(p);
  await p.click(".nav-mas"); await p.waitForSelector("#f-titulo");
  await p.click("[data-cat='manga']");
  await escriu(p, "el juego del calamar");
  await oberta(p);
  const lo = await p.evaluate(() => Array.from(document.querySelectorAll("[data-sugerencias] .sug-texto")).map((x) => x.querySelector("b").textContent + " / " + x.querySelector("b + span").textContent).join(" | "));
  ok("en fosc i en castellà, la sèrie escrita apuntant un manga diu que és una «Serie»", lo.startsWith("El juego del calamar / Serie · Squid Game · 2021 · Netflix | "), lo);
  await c.captura(p, "suggeriments-mobil-fosc-04-altra-categoria");
  await p.click("[data-accion='cerrar-sugerencias']");   /* (la llista tapa les categories) */
  await p.click("[data-cat='series']");
  await escriu(p, "el juego del cal");
  await oberta(p);
  const ln = await llista(p);
  ok("en fosc, la sèrie pel nom d'aquí amb el d'allà a sota", ln.length === 1 && ln[0].titol === "El juego del calamar" && ln[0].linia === "Squid Game · 2021 · Netflix", JSON.stringify(ln));
  await p.evaluate(() => document.querySelector("#f-titulo").scrollIntoView({ block: "start" })); await p.waitForTimeout(200);
  await c.captura(p, "suggeriments-mobil-fosc-03-nom-daqui");
  const falten = await p.evaluate(() => Array.from(MR.faltan));
  ok("mode fosc i castellà: sense desbordaments, textos pendents ni errors", (await c.desbordaments(p)).length === 0 && falten.length === 0 && D.errors.filter(filtreErrors).length === 0, falten.concat(D.errors.filter(filtreErrors)).slice(0, 3).join(" || "));
  await D.ctx.close();
}

/* Quan la font principal no contesta (ni el seu recanvi) i la llista surt sense ella: se li torna a preguntar sola, una vegada, i
   mentrestant continua «buscant». Si tampoc contesta, es diu al peu. */
async function coixa(navegador) {
  console.log("\n== suggeriments · la font principal no contesta");
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  for (const [nom, mida, opcions] of [["mobil", c.MOBIL, {}], ["ordinador-fosc", c.ORDINADOR, { tema: "dark", idioma: "es" }]]) {
    const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina;
    const json = (r, d) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: JSON.stringify(d) });
    const no = (r) => r.fulfill({ status: 500, headers: { "access-control-allow-origin": "*" }, body: "no" });
    /* Open Library: per «solaris» falla la primera vegada i després contesta; per «cold», no contesta mai. Apple Books, el seu recanvi, tampoc. */
    let ol = 0;
    await p.route("https://openlibrary.org/**", (r) => { ol++;
      if (/cold/i.test(new URL(r.request().url()).searchParams.get("q")) || ol === 1) return no(r);
      json(r, { docs: [{ key: "/works/D1", title: "Solaris", author_name: ["Stanislaw Lem"], first_publish_year: 1961, readinglog_count: 5000 }] }); });
    await p.route("https://itunes.apple.com/**", no);
    const novela = (id, titol) => ({ id: id, merged_with: null, titles: [{ language: "en", traits: ["official"], title: titol }], authors: [], cover: {}, popularity: { global: { current: 50 } } });
    await p.route("https://api.mangabaka.org/**", (r) => json(r, { status: 200, data: [/cold/i.test(new URL(r.request().url()).searchParams.get("q")) ? novela(1, "Cold Sands") : novela(2, "Solaris no Hanashi")] }));
    await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
    await p.evaluate(() => { MR.faltan = new Set(); });
    await p.click(mida === c.MOBIL ? ".nav-mas" : ".lateral .boton"); await p.waitForSelector("#f-titulo");
    await p.click("[data-cat='libros']");
    await escriu(p, "solaris");
    await surt(p);
    const abans = (await llista(p)).map((x) => x.titol).join(" | ") + " / " + (await p.locator(".sug-ancla.cargando").count()) + (await p.locator("[data-falta]").count());
    ok(nom + ": si la font principal no ha contestat, surt el que hi ha i continua buscant, sense dir res encara", abans === "Solaris no Hanashi / 10", abans);
    await p.waitForFunction(() => document.querySelectorAll("[data-sugerencias] .sug").length === 2 && !document.querySelector(".sug-ancla.cargando"), null, { timeout: 9000 }).catch(() => {});
    const despres = (await llista(p)).map((x) => x.titol).join(" | ") + " / " + (await p.locator(".sug-ancla.cargando").count()) + (await p.locator("[data-falta]").count()) + " / " + ol;
    ok(nom + ": al cap de poc se li torna a preguntar sola, i la llista queda sencera", despres === "Solaris | Solaris no Hanashi / 00 / 2", despres);
    await escriu(p, "cold s");
    await surt(p);
    await p.waitForSelector("[data-falta]", { timeout: 9000 }).catch(() => {});
    const nota = (await llista(p)).map((x) => x.titol).join(" | ") + " / " + (await p.locator(".sug-ancla.cargando").count()) + " / " + (await p.evaluate(() => Array.from(document.querySelector(".sug-pie > span").childNodes).map((n) => n.textContent).join(" | ")));
    ok(nom + ": si tampoc contesta la segona vegada, es diu al peu que hi pot faltar alguna cosa (i com a font, només la que ha contestat), i ja no busca més",
      nota === (opcions.idioma === "es" ? "Cold Sands / 0 / Fuente: MangaBaka | Puede faltar algo: Open Library no ha contestado del todo." : "Cold Sands / 0 / Font: MangaBaka | Hi pot faltar alguna cosa: Open Library no ha contestat del tot."), nota);
    await p.evaluate(() => document.querySelector("#f-titulo").scrollIntoView({ block: "start" })); await p.waitForTimeout(200);
    await c.captura(p, "suggeriments-" + nom + "-font-callada");
    const peu = await p.evaluate(() => { const e = document.querySelector(".sug-pie"), s = e.querySelector("span").getBoundingClientRect(), b = e.querySelector("button").getBoundingClientRect(), r = e.getBoundingClientRect();
      return s.top >= r.top && s.bottom <= r.bottom + 0.5 && s.right <= b.left + 0.5; });
    const falten = await p.evaluate(() => Array.from(MR.faltan));
    ok(nom + ": l'avís cap al peu sense trepitjar «Tanca», i no queden desbordaments, textos sense traduir ni errors", peu && (await c.desbordaments(p)).length === 0 && falten.length === 0 && D.errors.filter(filtreErrors).length === 0,
      peu + " " + falten.concat(D.errors.filter(filtreErrors)).slice(0, 3).join(" || "));
    await D.ctx.close();
  }
}

/* Les sagues, a la fitxa: s'escriu com se'n diu («harry potter», «dune 2») i se'n tria una. La que la font no ha donat surt només amb el nom, i en
   triar-la es demana pel seu nom i s'omple sola. */
async function sagues(navegador) {
  console.log("\n== suggeriments · les sagues");
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  const PEL = [["Harry Potter y la piedra filosofal", 2001, "Chris Columbus"], ["Harry Potter y la cámara secreta", 2002, "Chris Columbus"], ["Harry Potter y el prisionero de Azkaban", 2004, "Alfonso Cuarón"], ["Harry Potter y el cáliz de fuego", 2005, "Mike Newell"],
    ["Dune", 2021, "Denis Villeneuve"], ["Dune: Parte dos", 2024, "Denis Villeneuve"]];
  for (const [nom, mida, opcions] of [["mobil", c.MOBIL, {}], ["ordinador-fosc", c.ORDINADOR, { tema: "dark", idioma: "es" }]]) {
    const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina, mobil = mida === c.MOBIL, es = opcions.idioma === "es";
    await p.route((u) => !/^(127\.0\.0\.1|localhost)$/.test(u.hostname), (r) => r.fulfill({ status: 404, headers: { "access-control-allow-origin": "*" }, body: "{}" }));
    /* (la Wikipedia: com a molt tres resultats, i l'última paraula pot ser a mitges) */
    await p.route("https://es.wikipedia.org/**", (r) => { const q = MRnet(new URL(r.request().url()).searchParams.get("gsrsearch") || ""), ps = q.split(" ").filter(Boolean);
      const l = ps.length ? PEL.map((x, i) => [x, i]).filter(([x]) => { const t = MRnet(x[0]).split(" "); return ps.every((w) => t.some((v) => v.startsWith(w))); }).slice(0, 3) : [];
      r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ query: { pages: l.map(([x, i], n) => ({ pageid: 100 + i, index: n + 1, title: x[0], description: "película de " + x[1] + " dirigida por " + x[2] })) } }) }); });
    await p.route(/https:\/\/(ca|en)\.wikipedia\.org\//, (r) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: "{}" }));
    await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
    await p.evaluate(() => { MR.faltan = new Set(); });
    const obre = async (cat) => { await p.click(mobil ? ".nav-mas" : ".lateral .boton"); await p.waitForSelector("#f-titulo"); await p.click("[data-cat='" + cat + "']"); };
    const quieta = async () => { await surt(p); await p.waitForFunction(() => !document.querySelector(".sug-ancla.cargando"), null, { timeout: 9000 }).catch(() => {}); return (await llista(p)).map((x) => x.titol + (/ · /.test(x.linia) ? " " + x.linia.replace(/^\D*(\d{4}).*$/, "$1") : "")); };
    await obre("peliculas"); await escriu(p, "harry potter");
    const l1 = await quieta();
    ok(nom + ": «harry potter»: els títols de la saga per ordre, amb les dades dels que la font ha donat", l1.join(" | ") === "Harry Potter y la piedra filosofal 2001 | Harry Potter y la cámara secreta 2002 | Harry Potter y el prisionero de Azkaban 2004 | Harry Potter y el cáliz de fuego | Harry Potter y la Orden del Fénix", l1.join(" | "));
    await p.evaluate(() => document.querySelector("#f-titulo").scrollIntoView({ block: "start" })); await p.waitForTimeout(200);
    await c.captura(p, "suggeriments-" + nom + "-saga");
    await p.click("[data-sug='propia:Harry Potter y el cáliz de fuego']");
    await p.waitForFunction(() => /Wikipedia/.test((document.querySelector("[data-relleno]") || {}).textContent || ""), null, { timeout: 9000 }).catch(() => {});
    const posat = await p.evaluate(() => ({ titol: document.querySelector("#f-titulo").value, relleno: (document.querySelector("[data-relleno] p") || {}).textContent, oberta: document.querySelectorAll("[data-sugerencias] .sug").length }));
    ok(nom + ": en triar la que només tenia el nom, es demana per ell i la fitxa s'omple sola, sense tornar a triar", posat.titol === "Harry Potter y el cáliz de fuego" && /^2005 · Mike Newell/.test(posat.relleno || "") && posat.oberta === 0, JSON.stringify(posat));
    await p.click("[data-accion='deshacer-sugerencia']");
    const desfet = await p.evaluate(() => document.querySelector("#f-titulo").value);
    ok(nom + ": i «Desfés» torna al que s'havia escrit", desfet === "harry potter", desfet);
    await escriu(p, "harry potter"); await quieta(); await p.click("[data-sug='propia:Harry Potter y el cáliz de fuego']");
    await p.waitForFunction(() => /2005/.test((document.querySelector("[data-relleno]") || {}).textContent || ""), null, { timeout: 9000 }).catch(() => {});
    await p.click("[data-guardar]"); await p.waitForSelector("#f-titulo", { state: "detached" });
    await obre("peliculas"); await escriu(p, "harry potter");
    const l3 = await quieta();
    ok(nom + ": la que ja tens deixa el lloc a la següent", l3.length === 5 && !l3.some((x) => /cáliz/.test(x)) && /misterio del príncipe/.test(l3[4]), l3.join(" | "));
    await escriu(p, "dune 2");
    const l4 = await quieta();
    ok(nom + ": «dune 2»: «Dune: Parte dos», la primera", /^Dune: Parte dos 2024/i.test(l4[0]), l4.join(" | "));
    await c.captura(p, "suggeriments-" + nom + "-segona-part");
    const falten = await p.evaluate(() => Array.from(MR.faltan));
    ok(nom + ": sense desbordaments, textos sense traduir ni errors", (await c.desbordaments(p)).length === 0 && falten.length === 0 && D.errors.filter(filtreErrors).length === 0, falten.concat(D.errors.filter(filtreErrors)).slice(0, 3).join(" || "));
    await D.ctx.close();
    await c.netejar(); await c.nouUsuari("anna@example.com", CLAU);
  }
}

/* L'ordre: primer el que és més probable que s'estigui escrivint. Les fonts, simulades, contesten com les de debò:
   només per paraules senceres i dient com és de coneguda cada obra. */
async function ordre(navegador) {
  console.log("\n== suggeriments · ordre");
  const D = await c.dispositiu(navegador, c.ORDINADOR), p = D.pagina;
  let peticions = 0; const demanat = [], json = (r, d) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: JSON.stringify(d) });
  const MANGA = [["One", 209], ["One Piece", 239000], ["One Take", 1570], ["One-Punch Man", 180000], ["Fai One", 10098], ["Naruto", 190000], ["Naru al bosc", 12], ["Kiichi!!", 10098],
    ["Prova Seriosa", 5000, ["Mil torres: a prova do herói", "Tysiąc wież", "Mil torres: la prueba del héroe"]], ["Attack on Titan", 200000], ["Attack on Titan: Before the Fall", 9000], ["Attack no Mori", 40], ["Boy's Abyss", 60000],
    ["Omniscient Reader's Viewpoint", 150000, [], "KR"], ["Pokémon Adventures", 17000], ["Mestre d'aixada", 300], ["The Office Lady", 40], ["Squid Nou", 30]];   /* (un manhwa: [nom, fama, altres noms, país]) */
  /* (com l'AniList de veritat: troba «Pokémon» si se li pregunta «pokemon», i no torna res si la pregunta porta l'accent, ni amb l'apòstrof corbat) */
  const pla = (x) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  await p.route("https://graphql.anilist.co/**", (r) => {
    if (r.request().method() === "OPTIONS") return json(r, {});
    const v = JSON.parse(r.request().postData()).variables, d = {};
    const casen = (q) => pla(q) !== q || /’/.test(q) ? [] : MANGA.filter((m) => q.split(" ").every((w) => pla(m[0]).split(/[ :-]+/).includes(w)) || m[0].toLowerCase() === q || (/^(one|severance)$/.test(q) && m[0] === "Kiichi!!") || (m[2] || []).some((s) => s.toLowerCase().includes(q)))
      .map((m) => ({ id: MANGA.indexOf(m) + 1, popularity: m[1], title: { english: m[0] }, synonyms: m[2] || [], countryOfOrigin: m[3] || "JP", startDate: { year: 2000 } }));
    /* (una sola petició: el que s'ha escrit, pel que més hi casa i pel més conegut, i els títols coneguts que poden ser) */
    Object.keys(v).filter((k) => /^q\d+$/.test(k)).forEach((k) => { const q = v[k].toLowerCase(); demanat.push(q); d["p" + k.slice(1)] = { media: casen(q).slice(0, k === "q0" ? 2 : 3) }; });
    d.fama = { media: casen(v.q0.toLowerCase()) };
    peticions++; json(r, { data: d });
  });
  const TV = { "break": [["Break Point", 70], ["Day Break", 90]], "breaking bad": [["Breaking Bad", 98]], "prison break": [["Prison Break", 96]], "squid game": [["Squid Game: The Challenge", 90], ["Squid Game", 100]],
    "the simpsons": [["The Simpsons", 100]], "the wir": [["The Wirral", 90], ["The Wire", 10]], "calam": [["Calamity Jane", 60]],
    "the sopranos": [["Talking About The Sopranos Tonight", 80]], "sherlock": [["BBC Sherlock", 90]], "24": [["24: Legacy", 60], ["24", 95]], "spy": [["Spy", 50], ["SPY×FAMILY", 97]], "spy x family": [["SPY×FAMILY", 97]], "the handmaid's tale": [["The Handmaid's Tale", 99]],
    /* (dues que es diuen igual: [nom, lloc, idioma, any]) */
    "crims": [["Crims", 76, "English", "2015", "TV3", "IE"], ["Crims", 57, "Catalan", "2020", "TV3", "ES"]], "victoria": [["Victoria", 95, "English", "2016"], ["Victoria", 3, "Spanish", "2007"]],
    /* (escrit tot junt: la font hi posa primer la que porta la paraula tal qual) */
    "jocdetrons": [["Italian Jocdetrons", 60, "English", "2008"], ["Joc de Trons", 90, "English", "1994"], ["Joc de Trons: El principi", 80, "English", "2022"]], "jocd": [["Joc de Trons", 90, "English", "1994"], ["Jocdebò", 5, "English", "2001"]],
    /* (la «i» amb lletres o amb «&»: és el mateix títol) */
    "llei i ordre": [["Llei i ordre", 30, "English", "1978"], ["Llei & ordre", 98, "English", "1990"], ["Llei & ordre: Unitat especial", 97, "English", "1999"], ["Llei & ordre: Crim organitzat", 95, "English", "2021"],
      ["Llei & ordre: Intenció criminal", 93, "English", "2001"], ["Llei & ordre: Toronto", 90, "English", "2024"]], "rick & morty": [["Rick and Morty", 99, "English", "2013"]], "la casa de papel": [["La Casa de Papel", 99, "Spanish", "2017"]],
    /* (amb una lletra malament: la font no hi troba res, o hi troba una altra cosa que es diu just així) */
    "prisom break": [["Prisom Break: la paròdia", 10, "English", "2010"]], "the office": [["The Office", 98, "English", "2005"]],
    /* (el número amb lletres o amb xifres: és el mateix títol) */
    "vuit germanes provades": [["Vuit dies", 60, "English", "2015"], ["8 germanes provades", 50, "English", "2012"]], "two and a half men": [["Two and a Half Men", 99, "English", "2003"]],
    /* (un manga escrit apuntant una sèrie: la font hi troba una sèrie que porta el nom a dins, i una que no hi té res a veure) */
    "boy's abyss": [["Boys Abroad", 40], ["Així es va fer Boy's Abyss", 60]], "severance": [["Severance", 95, "English", "2022"]] };
  const series = [], vistes = [];
  await p.route("https://api.tvmaze.com/**", (r) => {
    const q = new URL(r.request().url()).searchParams.get("q").toLowerCase(); vistes.push(q);
    if (q === "the wire") return r.fulfill({ status: 500, headers: { "access-control-allow-origin": "*" }, body: "no" });
    /* (i una que contesta tard) */
    setTimeout(json, q === "severance" ? 1600 : 0, r, (TV[q] || []).map((x) => { const k = x[0] + (x[3] || ""); if (!series.includes(k)) series.push(k); return { show: { id: series.indexOf(k) + 1, name: x[0], weight: x[1], language: x[2] || "English", premiered: (x[3] || "2021") + "-09-17", network: x[4] ? { name: x[4], country: { code: x[5] } } : null } }; }));
  });
  await p.route("https://en.wikipedia.org/**", (r) => { const q = new URL(r.request().url()).searchParams.get("gsrsearch") || "";
    json(r, { query: { pages: /^(gta|grand theft|the last of us|nacidos)/i.test(q) ? [] : /^lol/i.test(q) ? [{ pageid: 8, index: 1, title: "Lolo's Adventure", description: "1990 video game" }]
      : /^League of Legends/i.test(q) ? [{ pageid: 10, index: 1, title: "League of Legends: Wild Rift", description: "2020 video game" }, { pageid: 9, index: 2, title: "League of Legends", description: "2009 video game" }]
      /* (amb xifres: la Wikipedia hi posa primer la continuació, i el joc conegut es demana amb el seu nom, que porta xifres romanes) */
      : /^final fantasy 7/i.test(q) ? [{ pageid: 31, index: 1, title: "Final Fantasy VII Remake", description: "2020 video game" }, { pageid: 30, index: 2, title: "Final Fantasy VII", description: "1997 video game" }, { pageid: 32, index: 3, title: "Final Fantasy", description: "1987 video game" }]
      : /^one piec/i.test(q) ? [{ pageid: 60, index: 1, title: "One Piece Odyssey", description: "2023 video game" }]
      : /^Final Fantasy VII/.test(q) ? [{ pageid: 30, index: 1, title: "Final Fantasy VII", description: "1997 video game" }]
      : /^joc provat 3/i.test(q) ? [{ pageid: 5, index: 1, title: "Joc Provat III: El retorn", description: "2027 video game" }, { pageid: 4, index: 2, title: "Joc Provat III", description: "2026 video game" }, { pageid: 2, index: 3, title: "Joc Provat", description: "2022 video game" }]
        : [{ pageid: 1, index: 1, title: "Joc Provat: La gran ombra", description: "2024 video game expansion pack" }, { pageid: 2, index: 3, title: "Joc Provat", description: "2022 video game" },
          { pageid: 3, index: 2, title: "Joc Provat 2", description: "2025 video game" }] } }); });
  /* la Wikipedia en castellà té «Origen» amb el nom de fora, i la posa la primera */
  const wes = [];
  await p.route("https://es.wikipedia.org/**", (r) => { const q = new URL(r.request().url()).searchParams.get("gsrsearch") || ""; wes.push(q.replace(/ hastemplate.*$/, ""));
    json(r, { query: { pages: /^orig.*película/i.test(q) ? [{ pageid: 50, index: 1, title: "Inception", description: "película de 2010 dirigida por Christopher Nolan" },
      { pageid: 51, index: 2, title: "Origen secreto", description: "película de 2020" }, { pageid: 52, index: 3, title: "El origen del mal", description: "película de 2022" }] : [] } }); });
  /* (amb un document antic de títol inacabable, que porta la paraula a dins) */
  const BAN = "Solemne proclamacion y cabalgata real que el dia cinco de octubre hizo la muy noble y leal ciudad levantando pendones por el rey sobre los solaris del puerto y sus arenas";
  /* (i un llibre conegut que Open Library té amb el títol de fora i, de l'edició d'aquí, un de cridaner amb la col·lecció) */
  const REIS = [{ key: "/works/W1", title: "The Way of Kings", author_name: ["Brandon Sanderson"], first_publish_year: 2010, readinglog_count: 1236, editions: { docs: [{ title: "CAMINO DE LOS REYES (EL ARCHIVO DE LAS TORMENTAS 1)", language: ["spa"] }] } },
    { key: "/works/W2", title: "El camino de los Reyes Magos", author_name: ["Stefania Lepera"], first_publish_year: 2020 }];
  /* (i un amb l'accent en un caràcter a part, com els dona Open Library) */
  const PARAMO = [{ key: "/works/W3", title: "Pedro Pa\u0301ramo", author_name: ["Juan Rulfo"], first_publish_year: 1955, readinglog_count: 900 }];
  /* (i tres llibres que comencen per «it»: dos amb la paraula sencera i un que només hi comença) */
  const IT = [{ key: "/works/W5", title: "It", author_name: ["Stephen King"], first_publish_year: 1986, readinglog_count: 9000 }, { key: "/works/W6", title: "It Ends With Us", author_name: ["Colleen Hoover"], first_publish_year: 2016, readinglog_count: 8000 },
    { key: "/works/W7", title: "Italian Folktales", author_name: ["Italo Calvino"], first_publish_year: 1956, readinglog_count: 300 }];
  /* (i el que contesta quan se li demanen tres títols coneguts alhora: en té dos, un amb el nom de fora i un any que no ho és) */
  const TRES = [{ key: "/works/T1", title: "The Lord of the Rings", author_name: ["J. R. R. Tolkien"], first_publish_year: 1954, readinglog_count: 9000, editions: { docs: [{ title: "El Señor De Los Anillos" }] } },
    { key: "/works/T2", title: "Le Deuxième Sexe", author_name: ["Simone de Beauvoir"], first_publish_year: 0, readinglog_count: 987, editions: { docs: [{ title: "El segundo sexo" }] } },
    { key: "/works/T3", title: "El Señor de los Anillos 2003", author_name: ["Un altre"], first_publish_year: 2003, readinglog_count: 1 }];
  const olq = [];
  await p.route("https://openlibrary.org/**", (r) => { const q = new URL(r.request().url()).searchParams.get("q"); olq.push(q);
    json(r, { docs: /\) OR title:/.test(q) ? TRES : /\(it\)/i.test(q) ? IT : /camino/i.test(q) ? REIS : /pedro/i.test(q) ? PARAMO : /sic/i.test(q) ? [{ key: "/works/W4", title: "(Sic)", author_name: ["Autora"] }] : /solaris/i.test(q) ? [{ key: "/works/D1", title: "Solaris", author_name: ["Stanislaw Lem"], readinglog_count: 5000 }, { key: "/works/D2", title: BAN, author_name: ["Virreinato"], readinglog_count: 0 }, { key: "/works/D3", title: "Solaris", readinglog_count: 3 },
      /* (i tres registres més del mateix títol: un altre del mateix autor, un sense autor i un d'una altra autora, que és un altre llibre) */
      { key: "/works/D4", title: "Solaris", author_name: ["Lem, Stanislaw"], first_publish_year: 1984, readinglog_count: 40 }, { key: "/works/D5", title: "Solaris", first_publish_year: 2009, readinglog_count: 2 },
      { key: "/works/D6", title: "Solaris", author_name: ["Una Altra Autora"], first_publish_year: 2001, readinglog_count: 1 }] : [] }); });
  /* (a MangaBaka, per «it»: una novel·la que només hi comença, la més coneguda, i una altra que el porta sencer) */
  const novela = (id, titol, lloc) => ({ id: id, merged_with: null, titles: [{ language: "en", traits: ["official"], title: titol }], authors: [], cover: {}, popularity: { global: { current: lloc } } });
  await p.route("https://api.mangabaka.org/**", (r) => { const q = new URL(r.request().url()).searchParams.get("q");
    json(r, { status: 200, data: q === "it" ? [novela(78, "Itai no wa Iya nano de", 40), novela(79, "It's Not Easy to Be a Man", 900)] : [novela(77, /pride/i.test(q) ? "Assassins Pride" : "Cold Sands", 0)] }); });
  await p.goto(c.WEB); await p.waitForFunction(() => window.MR && MR.sugerencias && MR.famosas);
  const cerca = (cat, q) => p.evaluate(([k, x]) => new Promise((fet) => MR.sugerencias.buscar(k, x, (r) => { if (!r.cargando) fet(r.lista.map((s) => s.titulo + (/Expansi/.test(s.linea) ? "*" : ""))); })), [cat, q]);
  /* (amb la línia de sota i, al final, d'on diu que surten) */
  const cercaL = (cat, q) => p.evaluate(([k, x]) => new Promise((fet) => MR.sugerencias.buscar(k, x, (r) => { if (!r.cargando) fet(r.lista.map((s) => s.titulo + " [" + s.linea + "]").concat("← " + MR.sugerencias.deDonde(r.lista, k)).join(" | ")); })), [cat, q]);
  const un = await cerca("manga", "one");
  ok("«one»: One Piece va davant de l'obra que es diu «One» i no coneix gairebé ningú", un.slice(0, 2).join() === "One Piece,One-Punch Man" && un.indexOf("One") > 0 && un.indexOf("One") < un.indexOf("Fai One"), un.join(" | "));
  ok("el que no s'hi assembla no pren lloc a cap altra, per conegut que sigui", un.length === 5 && !un.includes("Kiichi!!"), un.join(" | "));
  const na = await cerca("manga", "naru");
  ok("amb la paraula a mitges («naru») surt Naruto", na[0] === "Naruto" && na.includes("Naru al bosc"), na.join(" | "));
  demanat.length = 0; await cerca("manga", "naruto");
  ok("si ja és escrit sencer, es pregunta una sola vegada", demanat.join() === "naruto", demanat.join());
  demanat.length = 0; peticions = 0;
  const at = await cercaL("manga", "ataque a los");
  ok("pel nom que té aquí («ataque a los»): surt amb aquest nom i el d'AniList a sota, i no una altra de la saga", at.startsWith("Ataque a los titanes [Attack on Titan · Manga · 2000] | ← AniList"), at);
  ok("a AniList, tot en una sola petició: el que s'ha escrit i el nom amb què la coneix", peticions === 1 && demanat.join() === "ataque a los,attack on titan", peticions + " / " + demanat.join());
  const tj = [await cercaL("manga", "onepiece"), await cercaL("manga", "onepi"), await cercaL("series", "jocdetrons"), await cercaL("series", "jocd")];
  ok("escrit tot junt («onepiece») surt el títol conegut, demanat a la font pel seu nom; i d'una sèrie que no ho és («jocdetrons»), va primer la que es diu així i no la que només porta la paraula. Amb poques lletres i a mitja paraula («onepi», «jocd») no compta",
    tj.join(" || ") === "One Piece [Manga · 2000] | ← AniList || ← AniList || Joc de Trons [1994] | Joc de Trons: El principi [2022] | Italian Jocdetrons [2008] | ← TVmaze || Jocdebò [2001] | ← TVmaze", tj.join(" || "));
  const amb = [await cercaL("series", "llei i ordre"), await cercaL("series", "rick & morty"), await p.evaluate(() => MR.sugerencias.nombres && new Promise((fet) => MR.sugerencias.buscar("series", "rick y mor", (r) => { if (!r.cargando) fet(r.lista.map((s) => s.titulo).join()); })))];
  ok("la «i» entre dues paraules val escrita o amb «&»: amb «llei i ordre» surten també les «Llei & ordre», les més vistes primer, i la que es diu just així no en queda fora encara que sigui la menys vista; «rick & morty» és «Rick and Morty», i pel nom d'aquí («rick y mor») surt amb aquest",
    amb.join(" || ") === "Llei & ordre [1990] | Llei & ordre: Unitat especial [1999] | Llei & ordre: Crim organitzat [2021] | Llei & ordre: Intenció criminal [2001] | Llei i ordre [1978] | ← TVmaze || Rick and Morty [2013] | ← TVmaze || Rick y Morty", amb.join(" || "));
  const abr = [await cercaL("series", "lcdp"), await cercaL("series", "lcd")];
  ok("una sèrie per com s'abreuja («lcdp»): es demana pel seu nom i surt amb les seves dades; a mitges («lcd»), no", abr.join(" || ") === "La Casa de Papel [2017] | ← TVmaze || ← TVmaze" && vistes.includes("la casa de papel"), abr.join(" || ") + " / " + vistes.slice(-3).join());
  const err = [await cercaL("manga", "one peice"), await cercaL("manga", "onepeice"), await cercaL("manga", "naruot"), await cercaL("manga", "narot"), await cercaL("manga", "narut0")];
  ok("amb una lletra malament («one peice», «naruot») surt el títol conegut, demanat a la font pel seu nom; amb poques lletres i a mitja paraula («narot») no s'endevina, i una xifra no és una errada («narut0»)",
    err.join(" || ") === "One Piece [Manga · 2000] | ← AniList || One Piece [Manga · 2000] | ← AniList || Naruto [Manga · 2000] | ← AniList || ← AniList || ← AniList", err.join(" || "));
  const err2 = [await cercaL("series", "braking bad"), await cercaL("series", "prisom break"), await cercaL("series", "prisom brea")];
  ok("i en una sèrie: «braking bad» és «Breaking Bad»; una lletra canviada («prisom break») només s'endevina si amb el que s'ha escrit no surt res que es digui així",
    err2.join(" || ") === "Breaking Bad [2021] | ← TVmaze || Prisom Break: la paròdia [2010] | ← TVmaze || Prison Break [2021] | ← TVmaze", err2.join(" || "));
  const err3 = [await cercaL("series", "the offce"), await cercaL("series", "the set"), await cercaL("series", "los cie")];
  ok("l'article no compta per saber si hi ha prou escrit: «the offce» és «The Office», però amb «the set» o «los cie» (tres lletres) no s'endevina res",
    err3.join(" || ") === "The Office [2005] | ← TVmaze || ← TVmaze || ← TVmaze", err3.join(" || "));
  const num = [await cercaL("series", "vuit germanes provades"), await cercaL("series", "2 hombres y medio")];
  ok("el número amb lletres o amb xifres: «vuit germanes provades» és «8 germanes provades», que va primer i sola; i «2 hombres y medio» és el títol conegut «Dos hombres y medio», demanat pel seu nom",
    num.join(" || ") === "8 germanes provades [2012] | ← TVmaze || Dos hombres y medio [Two and a Half Men · 2003] | ← TVmaze", num.join(" || "));
  const altra = [await cercaL("manga", "prison break"), await cercaL("manga", "prison br"), await cercaL("series", "boy's abyss"), await cercaL("series", "omnis"), await cercaL("series", "omni")];
  ok("un títol molt conegut d'una altra categoria («prison break» apuntant un manga) surt dient què és, davant del que només ho porta a dins («Així es va fer Boy's Abyss»), també a mig escriure («prison br») i des de cinc lletres («omnis», un manhwa, apuntant una sèrie); amb quatre («omni»), encara no",
    altra.join(" || ") === "Prison Break [Sèrie · 2021] | ← AniList, TVmaze || Prison Break [Sèrie · 2021] | ← AniList, TVmaze || Boy's Abyss [Manga · 2000] | Així es va fer Boy's Abyss [2021] | ← TVmaze, AniList || Omniscient Reader's Viewpoint [Manhwa · 2000] | ← TVmaze, AniList || ← TVmaze", altra.join(" || "));
  const altra2 = [await cercaL("manga", "the office"), await cercaL("manga", "squid"), await cercaL("videojuegos", "one piece"), await cercaL("videojuegos", "one piec")];
  ok("si aquí n'hi ha que comencen així, la de l'altra categoria va l'última, i només quan és el títol sencer («the office», «one piece»; amb «squid» o «one piec», que no ho són, no surt)",
    altra2.join(" || ") === "The Office Lady [Manga · 2000] | The Office [Sèrie · 2005] | ← AniList, TVmaze || Squid Nou [Manga · 2000] | ← AniList || One Piece Odyssey [2023] | One Piece [Manga · 2000] | ← Wikipedia, Steam, Twitch, AniList || One Piece Odyssey [2023] | ← Wikipedia, Steam, Twitch", altra2.join(" || "));
  const jaVistes = vistes.length; demanat.length = 0;
  const seu = [await cercaL("manga", "naruto"), await cercaL("series", "one piece")];
  ok("un títol que ja es coneix aquí («naruto» a manga) surt com sempre, i no es demana enlloc més, encara que també hi sigui", /^Naruto \[Manga · 2000\]/.test(seu[0]) && !vistes.slice(jaVistes).includes("naruto") && !demanat.includes("one piece"), seu.join(" || ") + " / " + vistes.slice(jaVistes).join() + " / " + demanat.join());
  const totes = await p.evaluate(() => new Promise((fet) => MR.sugerencias.buscar("manga", "prison break", (r) => { if (!r.cargando) fet(r.lista.map((s) => s.titulo + (s.deOtra ? " → " + s.categoria : "")).join()); })));
  ok("la proposta diu de quina categoria és, perquè en triar-la la fitxa hi passi", totes === "Prison Break → series", totes);
  const tard = await p.evaluate(() => new Promise((fet) => { const l = []; setTimeout(() => fet(l.join(" → ")), 3000);
    MR.sugerencias.buscar("manga", "severance", (r) => { if (!r.cargando) l.push(r.lista.map((s) => s.titulo + (s.deOtra ? "*" : "")).join(" | ")); }); }));
  ok("si l'altra font triga, la llista d'aquí surt sense esperar-la, i quan arriba s'hi afegeix al final: el que ja es veia no es mou", tard === "Kiichi!! → Kiichi!! | Severance*", tard);
  const nomes = await p.evaluate(() => new Promise((fet) => MR.sugerencias.buscar("manga", "prison break", (r) => { if (!r.cargando) fet(r.lista.length); }, true)));
  ok("en completar una fitxa desada no es mira a les altres categories: la fitxa ja diu què és", nomes === 0, String(nomes));
  const ac = await cercaL("manga", "pokémon");
  ok("amb accent («pokémon»), a AniList se li pregunta sense, que si no no troba res: surt l'obra amb les seves dades", ac.startsWith("Pokémon Adventures [Manga · 2000] | ") && demanat.includes("pokemon") && !demanat.some((q) => /é/.test(q)), ac + " / " + demanat.slice(-3).join());
  const apo = await cercaL("manga", "mestre d’aixada");
  ok("i amb l'apòstrof corbat dels mòbils («d’aixada»), amb el recte", apo === "Mestre d'aixada [Manga · 2000] | ← AniList" && demanat.includes("mestre d'aixada"), apo + " / " + demanat.slice(-2).join());
  const le = await cercaL("manhwa", "el lector");
  ok("un manhwa pel nom en castellà («el lector»), que AniList no sap: surt amb aquest nom i el d'allà a sota", le.startsWith("El lector omnisciente [Omniscient Reader's Viewpoint · Manhwa · 2000] | "), le);
  demanat.length = 0;
  const ba = await cerca("manga", "boys abyss");
  ok("un títol conegut escrit sense l'apòstrof («boys abyss»), que AniList així no troba, es demana també ben escrit", ba.join() === "Boy's Abyss" && demanat.join() === "boys abyss,boy's abyss", ba.join(" | ") + " / " + demanat.join());
  const mt = await cerca("manga", "mil torres");
  ok("dels noms que AniList dona barrejats de tots els idiomes, el que sembla d'aquí", mt.join() === "Mil torres: la prueba del héroe", mt.join(" | "));
  const br = await cerca("series", "break");
  ok("a les sèries, igual: «break» porta Breaking Bad i, després, per fama, també les que el porten a dins («Prison Break»)", br.join() === "Breaking Bad,Break Point,Prison Break,Day Break", br.join(" | "));
  await cerca("series", "breaki");
  ok("pel títol sencer d'una coneguda es pregunta una vegada, no amb cada lletra", vistes.filter((q) => q === "breaking bad").length === 1 && vistes.includes("breaki"), vistes.join());
  const wi = await cerca("series", "the wir");
  ok("si la font falla just quan se li pregunta pel títol conegut, val el que ha sortit amb el text escrit: la coneguda, davant", wi.join() === "The Wire,The Wirral", wi.join(" | "));
  const falta = await p.evaluate(() => Promise.all([["series", "the wir"], ["series", "break"]].map(([k, q]) => new Promise((fet) => MR.sugerencias.buscar(k, q, (r) => { if (!r.cargando) fet((r.falta || "") + "/" + (r.espera >= 3000)); })))));
  ok("i s'avisa que a la llista hi pot faltar alguna cosa, i quan es pot tornar a preguntar; si tot ha contestat, no", falta.join(" | ") === "TVmaze/true | /false", falta.join(" | "));
  const igual = [await cercaL("series", "crims"), await cercaL("series", "victoria")];
  ok("entre dues sèries que es diuen igual, primer la que és en castellà o en català («Crims», la de TV3), si no és molt menys vista («Victoria»)",
    igual.join(" || ") === "Crims [2020 · TV3] | Crims [2015 · TV3] | ← TVmaze || Victoria [2016] | Victoria [2007] | ← TVmaze", igual.join(" || "));
  const onEsMira = await p.evaluate(() => new Promise((fet) => MR.sugerencias.buscar("series", "crims", (r) => { if (!r.cargando) fet(r.lista.map((s) => s.det.plataforma || "-").join()); })));
  ok("la TV3 d'aquí és 3Cat; la d'Irlanda, no", onEsMira === "3Cat,-", onEsMira);
  const so = [await cercaL("series", "the sopr"), await cercaL("series", "sherl")];
  ok("el que porta el nom d'una coneguda enmig de moltes altres paraules no és ella (surt només el nom); amb poca cosa més, sí", /^The Sopranos \[\] \| ← la (propia|mateixa) web$/.test(so[0]) && so[1] === "BBC Sherlock [2021] | ← TVmaze", so.join(" || "));
  const curt = await p.evaluate(() => [MR.sugerencias.basta("peliculas", "up"), MR.sugerencias.basta("peliculas", "zq"), MR.sugerencias.basta("libros", " It "), MR.sugerencias.basta("comer", "zq"), MR.sugerencias.basta("series", "zqx")].join());
  ok("amb menys de tres lletres només es busca si són el títol sencer d'una obra coneguda («Up», «It»)", curt === "true,false,true,false,true", curt);
  vistes.length = 0;
  const vq = [await cerca("series", "24"), await cerca("series", "zq")];
  ok("«24» porta la sèrie, la primera; amb dues lletres qualssevol ni es pregunta", vq[0].join() === "24,24: Legacy" && vq[1].length === 0 && vistes.join() === "24", vq.map((x) => x.join()).join(" | ") + " / " + vistes.join());
  const ca = await cercaL("series", "el juego del cal");
  ok("una sèrie pel nom d'aquí («el juego del cal»): la que es diu així allà, no la que només hi comença", ca === "El juego del calamar [Squid Game · 2021] | ← TVmaze", ca);
  const cm = await cerca("series", "calam");
  ok("per una paraula de dins («calam») surt on li toca per coneguda", cm.join() === "El juego del calamar,Calamity Jane", cm.join(" | "));
  const si = [await cercaL("series", "simpson"), await cercaL("series", "los simps")];
  ok("sense l'article («simpson») o amb el d'aquí («los simps»)", si[0] === "The Simpsons [2021] | ← TVmaze" && si[1] === "Los Simpson [The Simpsons · 2021] | ← TVmaze", si.join(" || "));
  const ho = await cercaL("series", "hospital c");
  ok("si la font no té una de coneguda, surt igualment, només amb el nom", ho === "Hospital Central [] | ← la propia web" || ho === "Hospital Central [] | ← la mateixa web", ho);
  const sp = [await cerca("series", "spy x fam"), await cerca("series", "the handmaids t"), await cerca("series", "the handmaid t")];
  ok("«SPY×FAMILY» és «spy x fam» (i surt escrit com aquí, no a crits), i «The Handmaid's Tale» s'escriu també sense l'apòstrof o sense la «s»", sp.map((x) => x.join()).join(" | ") === "Spy x Family | The Handmaid's Tale | The Handmaid's Tale", sp.map((x) => x.join()).join(" | "));
  const lol = await cercaL("videojuegos", "lol");
  ok("una abreviatura («lol») porta el joc amb el seu nom, davant del que només hi comença", lol === "League of Legends [2009] | Lolo's Adventure [1990] | ← Wikipedia, Steam, Twitch", lol);
  const xi = [await cercaL("videojuegos", "final fantasy 7"), await cercaL("videojuegos", "joc provat 3")];
  ok("amb xifres («final fantasy 7») surt el que s'escriu amb xifres romanes («Final Fantasy VII»), el primer, i no el que només s'hi assembla; també si no és cap joc conegut («joc provat 3»)",
    xi.join(" || ") === "Final Fantasy VII [1997] | Final Fantasy VII Remake [2020] | ← Wikipedia, Steam, Twitch || Joc Provat III [2026] | Joc Provat III: El retorn [2027] | ← Wikipedia, Steam, Twitch", xi.join(" || "));
  const og = await cercaL("peliculas", "orig");
  ok("una pel·lícula pel nom d'aquí («orig»), que la Wikipedia té amb el de fora: surt la primera, amb el nom d'aquí i el de fora a sota", og === "Origen [Inception · 2010 · Christopher Nolan] | Origen secreto [2020] | El origen del mal [2022] | ← Wikipedia", og);
  wes.length = 0;
  const og2 = await cercaL("peliculas", "origen");
  ok("i amb el títol ja sencer («origen»), igual, sense preguntar-ho dues vegades", og2 === og && wes.join() === "origen*", og2 + " / " + wes.join());
  const du = await cercaL("libros", "solaris");
  ok("el que una font proposa a ull i no s'hi assembla («Cold Sands» per «solaris») no surt, ni un títol inacabable que només porta la paraula a dins, ni el mateix llibre repetit (un altre registre del mateix autor, o sense autor); el d'una altra autora, sí",
    du === "Solaris [Stanislaw Lem] | Solaris [Una Altra Autora · 2001] | ← Open Library, MangaBaka", du);
  /* les sagues (js/sagas.js) */
  olq.length = 0; wes.length = 0;
  const sag = [await cercaL("libros", "canción de hielo y fuego"), await cercaL("libros", "canción de hi"), await cercaL("libros", "nacidos de la br")];
  ok("pel nom d'una saga, els seus títols, per ordre, i no el nom sol, que no és cap llibre; a mig escriure («canción de hi», «nacidos de la br»), només els tres primers",
    sag.join(" || ") === ["Juego de tronos [] | Choque de reyes [] | Tormenta de espadas [] | Festín de cuervos [] | Danza de dragones []", "Juego de tronos [] | Choque de reyes [] | Tormenta de espadas []", "El imperio final [] | El pozo de la ascensión [] | El héroe de las eras []"].map((x) => x + " | ← la mateixa web").join(" || "), sag.join(" || "));
  ok("i a Open Library se li demanen els tres primers en una sola petició, a més del que s'ha escrit (i no es repeteix)", olq.length === 5 && olq[1] === "title:(Juego de tronos) OR title:(Choque de reyes) OR title:(Tormenta de espadas)", JSON.stringify(olq));
  const sag2 = [await cerca("peliculas", "indiana jones"), await cerca("peliculas", "star wars"), await cerca("peliculas", "avatar"), await cerca("videojuegos", "gta"), await cerca("libros", "el señor de los anillos")];
  ok("una pel·lícula que no porta el nom de la saga hi surt igual («En busca del arca perdida»); la que sí que se'n diu va primer («Avatar», el llibre sencer d'«El señor de los anillos»), i els jocs, del més conegut al que menys", sag2.map((x) => x.slice(0, 3).join()).join(" | ")
    === "En busca del arca perdida,Indiana Jones y el templo maldito,Indiana Jones y la última cruzada | Star Wars,El Imperio contraataca,El retorno del Jedi | Avatar,Avatar: El sentido del agua,Avatar: Fuego y ceniza | Grand Theft Auto V,Grand Theft Auto VI,Grand Theft Auto IV | El señor de los anillos,La comunidad del anillo,Las dos torres", sag2.map((x) => x.join()).join(" | "));
  ok("a la Wikipedia només es pregunta de més per la primera, i si no porta el que s'ha escrit", wes.join() === "indiana jones*,En busca del arca perdida*,star wars*,avatar*", wes.join());
  const seg = [await cerca("peliculas", "dune 2"), await cerca("peliculas", "kill bill 2"), await cerca("peliculas", "star wars 5"), await cerca("libros", "harry potter 3"), await cerca("videojuegos", "the last of us 2")];
  ok("una segona part, pel número: surt amb el seu títol", seg.map((x) => x[0]).join(" | ") === "Dune: Parte Dos | Kill Bill: Volumen 2 | El Imperio contraataca | Harry Potter y el prisionero de Azkaban | The Last of Us Part II", seg.map((x) => x.join()).join(" | "));
  const alt = [await cercaL("videojuegos", "nacidos de la bruma"), await cercaL("libros", "outlander")];
  ok("i d'una altra categoria, la primera de la saga dient què és; el que aquí es diu així va davant del d'una altra («outlander» són uns llibres i una sèrie)",
    alt[0].startsWith("El imperio final [Llibre] | ←") && /^Forastera \[\] \| .* \| Outlander \[Sèrie\] \| ←/.test(alt[1]), alt.join(" || "));
  await p.evaluate(() => { MR.deDebo = MR.store.activas; const l = ["En busca del arca perdida", "Indiana Jones and the Temple of Doom"].map((t) => MR.prepararFicha(Object.assign(MR.fichaNueva("peliculas"), { titulo: t }))); MR.store.activas = () => l; });
  const mies = await cerca("peliculas", "indiana jones");
  await p.evaluate(() => { MR.store.activas = MR.deDebo; });
  ok("les que ja tens, encara que siguin amb el nom de fora, van al final: la primera és la que et toca", mies.join(" | ") === "Indiana Jones y la última cruzada | Indiana Jones y el reino de la calavera de cristal | Indiana Jones y el dial del destino | En busca del arca perdida | Indiana Jones y el templo maldito", mies.join(" | "));
  const re = await cercaL("libros", "el camino de los");
  ok("un llibre conegut que la font té amb el títol de fora i una edició cridanera: surt el primer, amb el nom que s'escriu, i no un que només hi comença", re.startsWith("El camino de los reyes [The Way of Kings · Brandon Sanderson · 2010] | El camino de los Reyes Magos [Stefania Lepera · 2020] | ←"), re);
  olq.length = 0;
  const se = await cercaL("libros", "el se");
  ok("als llibres, els tres coneguts que poden ser surten amb les seves dades (o només amb el nom, si la font no el té), escrits com aquí («De Los» no), i un any 0 no s'ensenya",
    se === "El señor de los anillos [J. R. R. Tolkien · 1954] | El segundo sexo [Simone de Beauvoir] | El secreto de la asistenta [] | ← Open Library, MangaBaka", se);
  ok("i a Open Library se li demanen tots tres en una sola petició, a més del que s'ha escrit", olq.length === 2 && olq.includes("title:(el se)") && olq.some((q) => q === "title:(El señor de los anillos) OR title:(El segundo sexo) OR title:(El secreto de la asistenta)"), JSON.stringify(olq));
  const it = await cerca("libros", "it");
  ok("de dues fonts, no s'alternen a cegues: amb «it», «It Ends With Us» (la paraula sencera) va davant de la novel·la de l'altra font que només hi comença; entre iguals, una de cada", it.join(" | ") === "It | It Ends with Us | Itai no wa Iya nano de | It's Not Easy to Be a Man | Italian Folktales", it.join(" | "));
  const pp = await cerca("libros", "pedro p");
  ok("un títol que arriba amb l'accent en un caràcter a part queda amb la lletra accentuada de sempre", pp[0] === "Pedro P\u00e1ramo", JSON.stringify(pp));
  const sic = await cerca("libros", "(sic)");
  ok("i un que va tot entre parèntesis no es queda sense nom en treure-li la col·lecció", sic[0] === "(Sic)", JSON.stringify(sic));
  const noms = await p.evaluate(() => [MR.otrosNombres({ categoria: "series", titulo: "squid game" }).join(), MR.otrosNombres({ categoria: "series", titulo: "El Juego del Calamar" }).join(),
    MR.otrosNombres({ categoria: "videojuegos", titulo: "League of Legends" }).join(), MR.cercania({ categoria: "series", titulo: "Squid Game", det: {} }, "calamar"), MR.cercania({ categoria: "videojuegos", titulo: "Assassin's Creed", det: {} }, "assassins"),
    MR.mismoTitulo([{ id: "a", categoria: "manga", titulo: "SPY×FAMILY" }, { id: "b", categoria: "manga", titulo: "Don't Starve" }], "Spy x Family", "manga").length + MR.mismoTitulo([{ id: "b", categoria: "manga", titulo: "Don't Starve" }], "dont starve", "manga").length,
    ((mias) => ["Ataque a los titanes", "attack on titan", "Shingeki no Kyojin", "SNK", "aot", "Naruto"].map((n) => mias("manga", n).length).join(""))(MR.porNombre([Object.assign(MR.fichaNueva("manga"), { titulo: "Ataque a los titanes" })]))].join(" / "));
  ok("els dos noms d'una obra coneguda valen per trobar-la, per no apuntar-la dues vegades i per portar-la d'una altra web",
    noms === "El juego del calamar / Squid Game / lol / 1 / 0 / 2 / 111110", noms);
  const jo = await cerca("videojuegos", "joc prov");
  ok("una expansió va darrere del seu joc i diu que ho és", jo.join() === "Joc Provat 2,Joc Provat,Joc Provat: La gran ombra*", jo.join(" | "));
  const ge = await p.evaluate(() => new Promise((fet) => MR.sugerencias.buscar("videojuegos", "joc prov", (r) => { if (!r.cargando) fet(r.lista.map((s) => (s.det.genero || []).join()).join("|")); })));
  ok("i en triar-la queda marcada amb el gènere «Expansión»", ge === "||Expansión", ge);
  /* si la Viquipèdia no contesta, els jocs surten de la botiga de Microsoft, on hi ha de tot barrejat */
  const venut = (id, nom, tipus, vots, any) => ({ ProductId: id, ProductKind: tipus, LocalizedProperties: [{ ProductTitle: nom, Images: [{ ImagePurpose: "Poster", Uri: "//store-images.s-microsoft.com/image/apps." + id, Width: 720, Height: 1080 }] }],
    MarketProperties: [{ OriginalReleaseDate: any + "-01-01T00:00:00Z", UsageData: [{ RatingCount: 1 }, { RatingCount: vots }] }] });
  let botiga = 0; const preguntes = [];
  await p.route("https://displaycatalog.mp.microsoft.com/**", (r) => { const u = new URL(r.request().url()), q = u.searchParams.get("query");
    if (u.searchParams.get("bigIds")) return json(r, { Products: [{ Properties: { Category: "Action & adventure", Categories: ["Action & adventure", "Role playing"] } }] });
    botiga++; preguntes.push(q);
    if (/^r[oö]ki/i.test(q)) return json(r, { Products: q === "roki" ? [venut("C1", "Röki", "Game", 900, 2021)] : [] });   /* (la botiga tampoc no troba res amb la dièresi) */
    if (/^no.t juguis/i.test(q)) return json(r, { Products: q === "no't juguis" ? [venut("C2", "No't juguis", "Game", 900, 2019)] : [] });   /* (ni amb l'apòstrof corbat) */
    if (/^elden/i.test(q)) return json(r, { Products: q === "elden" ? [venut("B2", "Elden Bling", "Game", 9000, 2020), venut("B1", "ELDEN RING NIGHTREIGN", "Game", 5000, 2025)] : [] });
    json(r, { Products: /\bpro$/.test(q) ? [] : [venut("A1", "Una altra cosa", "Game", 90000, 2020), venut("A2", "Joc Provat: La gran ombra", "Durable", 5000, 2024), venut("A3", "JOC PROVAT™", "Game", 800, 2022),
    venut("A4", "Joc Provat Deluxe Edition", "Game", 90, 2022), venut("A5", "Joc Provat: barret de festa", "Durable", 40, 2023), venut("A6", "Joc Provat 2: Gold Edition for PC", "Game", 700, 2025), venut("A7", "Joc Provat i Joc Provat 2 Bundle", "Game", 600, 2025)] }); });
  await cerca("videojuegos", "joc prova");
  ok("si la Viquipèdia contesta, a la botiga no se li pregunta res", botiga === 0, botiga);
  await p.route(/^https:\/\/(en|es|ca)\.wikipedia\.org/, (r) => r.fulfill({ status: 429, headers: { "access-control-allow-origin": "*", "access-control-expose-headers": "Retry-After", "retry-after": "60" }, body: "massa" }));
  const bo = await cerca("videojuegos", "joc");
  ok("si no contesta, els jocs surten de la botiga: el joc, els altres i l'expansió, sense edicions ni complements", bo.join() === "Joc Provat,Joc Provat 2,Joc Provat: La gran ombra*" && botiga === 1, bo.join(" | "));
  const gb = await p.evaluate(() => new Promise((fet) => MR.sugerencias.buscar("videojuegos", "joc", (r) => { if (!r.cargando) Promise.all(r.lista.map((s) => s.completar())).then((d) => fet(d.map((x) => x.genero.join()).join(" | "))); })));
  ok("en triar-ne un, la botiga en diu els gèneres", gb === "Rol,Acción,Aventura | Rol,Acción,Aventura | Expansión,Rol,Acción,Aventura" || gb === "Acción,Aventura,Rol | Acción,Aventura,Rol | Expansión,Acción,Aventura,Rol", gb);
  preguntes.length = 0;
  const mig = await cerca("videojuegos", "joc pro");
  ok("amb l'última paraula a mitges, que la botiga no entén, es prova sense", mig[0] === "Joc Provat" && preguntes.join() === "joc pro,joc", mig.join(" | ") + " / " + preguntes.join());
  const peu = await p.evaluate(() => new Promise((fet) => MR.sugerencias.buscar("videojuegos", "joc", (r) => { if (!r.cargando) fet(MR.sugerencias.deDonde(r.lista, "videojuegos") + " / " + MR.sugerencias.deDonde([{}], "videojuegos")); })));
  ok("i al peu de la llista es diu d'on surten de debò", peu === "Microsoft Store / Wikipedia, Steam, Twitch", peu);
  preguntes.length = 0;
  const el = await cercaL("videojuegos", "elden");
  ok("i davant de tot, els jocs coneguts que poden ser, encara que la botiga no els tingui: el primer, només amb el nom", el === "Elden Ring [] | Elden Ring Nightreign [2025] | Elden Bling [2020] | ← Microsoft Store" && preguntes.join() === "elden,Elden Ring", el + " / " + preguntes.join());
  const ro = await cercaL("videojuegos", "röki");
  ok("i a la botiga, igual: «röki» es pregunta sense la dièresi, i surt el joc", ro === "Röki [2021] | ← Microsoft Store" && preguntes.includes("roki") && !preguntes.includes("röki"), ro + " / " + preguntes.slice(-2).join());
  const nj = await cercaL("videojuegos", "no’t juguis");
  ok("i amb l'apòstrof corbat, amb el recte", nj === "No't juguis [2019] | ← Microsoft Store" && preguntes.includes("no't juguis"), nj + " / " + preguntes.slice(-2).join());
  const ww = await cercaL("videojuegos", "wow");
  ok("i per com s'abreuja («wow»), el joc amb el seu nom, encara que la botiga no el tingui", /^World of Warcraft \[\] \| ← la (propia|mateixa) web$/.test(ww), ww);
  /* si Open Library no contesta, els llibres surten d'Apple Books: de cada un, l'edició més valorada, amb l'autor i no el traductor */
  const poma = [], llibre = (id, nom, de, vots, generes) => ({ trackId: id, trackName: nom, artistName: de, userRatingCount: vots, genres: generes || [], artworkUrl100: "https://is1-ssl.mzstatic.com/image/thumb/Publication/v4/" + id + "/100x100bb.jpg" });
  await p.route("https://itunes.apple.com/**", (r) => { const u = new URL(r.request().url()), q = u.searchParams.get("term"); poma.push(q + "/" + u.searchParams.get("media") + "/" + u.searchParams.get("country"));
    json(r, { results: /^el llibre$/i.test(q) ? [llibre(1, "El llibre provat (Saga Provada 1)", "Autora Provada, Traductor Qualsevol", 40, ["Fantasía", "Libros", "Ciencia ficción y fantasía"]), llibre(2, "El llibre provat", "Traductora Altra & Autora Provada", 900, ["Fantasía épica", "Libros"]),
      llibre(3, "Resumen de El llibre provat", "Algú", 5000), llibre(4, "El llibre provat 2 [Edició especial]", "Autora Provada", 300), llibre(5, "Una altra cosa", "Autora Provada", 9000)] : [] }); });
  const ab = await cercaL("libros", "el llibre prov");
  ok("si Open Library contesta, a Apple Books no se li pregunta res", poma.length === 0 && ab.endsWith("← Open Library, MangaBaka"), poma.join() + " / " + ab);
  await p.route("https://openlibrary.org/**", (r) => r.fulfill({ status: 503, headers: { "access-control-allow-origin": "*" }, body: "no" }));
  const ap = await cercaL("libros", "el llibre prova");
  ok("si no contesta, els llibres surten d'Apple Books: un per títol, el més valorat, sense resums ni col·leccions", ap === "El llibre provat [Autora Provada] | El llibre provat 2 [Autora Provada] | ← Apple Books", ap);
  ok("a Apple Books només hi va el text escrit; amb l'última paraula a mitges, que no entén, es prova sense", poma.join() === "el llibre prova/ebook/es,el llibre/ebook/es" || poma.join() === "el llibre prova/ebook/us,el llibre/ebook/us", poma.join());
  const ga = await p.evaluate(() => new Promise((fet) => MR.sugerencias.buscar("libros", "el llibre prova", (r) => { if (!r.cargando) fet(r.lista.map((s) => (s.det.genero || []).join() + "/" + s.det.autor + "/" + /\/2\/200x300bb\.jpg$/.test(s.mini)).join(" | ") + " " + r.fallo + r.aMedias); })));
  ok("amb l'autor, el gènere i la portada, i es torna a provar la font de sempre", ga === "Fantasía/Autora Provada/true | /Autora Provada/false falsetrue", ga);
  /* i si tampoc no contesta Apple Books però sí una altra font, davant del que digui hi van els llibres coneguts que poden ser, només amb el nom */
  await p.route("https://itunes.apple.com/**", (r) => r.fulfill({ status: 500, headers: { "access-control-allow-origin": "*" }, body: "no" }));
  const pr = await p.evaluate(() => new Promise((fet) => MR.sugerencias.buscar("libros", "pride", (r) => { if (!r.cargando) fet(r.lista.map((s) => s.titulo + (s.propia ? "*" : "")).join(" | ") + " " + r.fallo + r.aMedias); })));
  ok("si no contesta la font dels llibres ni la de recanvi, però sí una altra, el llibre conegut hi va davant amb només el nom", pr === "Pride and Prejudice* | Assassins Pride falsetrue", pr);
  await p.route("https://displaycatalog.mp.microsoft.com/**", (r) => r.abort());
  const cap = await p.evaluate(() => new Promise((fet) => MR.sugerencias.buscar("videojuegos", "joc p", (r) => { if (!r.cargando) fet(r.fallo + "/" + r.lista.length + "/" + (r.espera > 0)); })));
  ok("i si tampoc no contesta la botiga, es diu i es torna a provar", cap === "true/0/true", cap);
  const sols = await p.evaluate(() => new Promise((fet) => MR.sugerencias.buscar("peliculas", "el viaj", (r) => { if (!r.cargando) fet(r.fallo + "/" + r.lista.map((s) => s.titulo + s.mini).join() + "/" + MR.sugerencias.deDonde(r.lista, "peliculas")); })));
  ok("si no contesta ningú, surten els títols coneguts que ja porta la web, i ho diu", sols === "true/El viaje de Chihiro/la propia web" || sols === "true/El viaje de Chihiro/la mateixa web", sols);
  const unNom = await p.evaluate(() => Promise.all(["matri", "interes"].map((q) => new Promise((fet) => MR.sugerencias.buscar("peliculas", q, (r) => { if (!r.cargando) fet(r.lista.map((s) => s.titulo).join("|")); })))));
  ok("i de cada obra, un sol dels seus noms: «The Matrix» i no també «Matrix»", unNom[0].split("|").filter((x) => /^(the )?matrix$/i.test(x)).join() === "The Matrix" && /^(La zona de interés|The Zone of Interest)$/.test(unNom[1]), unNom.join(" / "));
  const rep = await p.evaluate(() => ["manga", "manhwa", "series", "peliculas", "videojuegos", "libros"].map((k) => { const l = MR.famosas(k), claus = l.map((x) => x.k), vistes = new Set();
    /* (els noms de cada obra, seguits: un nom que s'ha sabut després no queda al final de la llista) */
    const seguits = l.every((x, i) => (i && l[i - 1].obra === x.obra) || (!vistes.has(x.obra) && !!vistes.add(x.obra)));
    return l.length > 150 && seguits && new Set(claus).size === claus.length && l.every((x) => x.n.trim() === x.n && x.k.length > 0 && x.pide && !/[=~|]/.test(x.n) && x.obra.indexOf(x) >= 0) ? "" : k; }).join(""));
  ok("la llista de títols coneguts es llegeix bé a totes les categories: cap nom buit ni repetit, i els de cada obra junts", rep === "", rep);
  const lloc = await p.evaluate(() => { const l = MR.famosas("libros").map((x) => x.n); return l.indexOf("Brave New World") - l.indexOf("Un mundo feliz"); });
  ok("el nom de fora d'un llibre conegut («Brave New World») va amb el seu, tan amunt com ell", Math.abs(lloc) === 1, lloc);
  await D.ctx.close();
}

(async () => {
  const navegador = await c.chromium.launch();
  if (c.part(1)) { await ordre(navegador); await recorregut(navegador, "mobil", c.MOBIL); }
  if (c.part(2)) { await recorregut(navegador, "ordinador", c.ORDINADOR); await foscICastella(navegador); await coixa(navegador); await sagues(navegador); }
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
