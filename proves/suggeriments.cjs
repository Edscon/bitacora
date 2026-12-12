/* Suggeriments en escriure el títol: la llista, el que s'omple en triar-ne un, «Desfés», la portada
   (enllaçada i copiada), el botó «Cerca una portada» i l'interruptor de Configuració.
   Les fonts (Open Library, AniList, TVmaze i Wikipedia) estan simulades amb dades inventades que tenen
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

/* ---- respostes inventades ---- */
const persona = (rol, nom) => ({ role: rol, node: { name: { full: nom } } });
const AL_COMICS = { data: { Page: { media: [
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
] } } };
const AL_NOVELES = { data: { Page: { media: [
  { id: 9101, title: { romaji: "Kiri no Toudai", english: "El far de la boira: Crònica" }, synonyms: [], format: "NOVEL", countryOfOrigin: "JP",
    status: "FINISHED", chapters: 88, volumes: 6, startDate: { year: 2016 }, genres: ["Fantasy", "Romance"], tags: [],
    coverImage: { large: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/bx9101.jpg", extraLarge: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx9101.jpg" },
    staff: { edges: [persona("Story", "Novel·lista Inventada")] } }
] } } };
const OL_LLIBRES = { numFound: 2, docs: [
  { key: "/works/OL1W", title: "The Fog Lighthouse", author_name: ["Autora Inventada"], first_publish_year: 2019, cover_i: 111, number_of_pages_median: 412,
    subject: ["Fantasy fiction", "Fiction, fantasy, general", "Young adult fiction", "Lighthouses"],
    editions: { numFound: 3, docs: [{ title: "El far de la boira / The Fog Lighthouse", language: ["spa"], cover_i: 222 }] } },
  { key: "/works/OL2W", title: "El far del nord", author_name: ["Un Altre Autor", "Coautora", "Tercer"], first_publish_year: 1998, subject: ["Biography"], editions: { numFound: 0, docs: [] } }
] };
const TV_SERIES = [
  { score: 0.9, show: { id: 501, name: "Boira baixa", type: "Scripted", genres: ["Drama", "Thriller", "Mystery"], status: "Ended", premiered: "2021-03-04",
    network: null, webChannel: { name: "Netflix" },
    image: { medium: "https://static.tvmaze.com/uploads/images/medium_portrait/1/501.jpg", original: "https://static.tvmaze.com/uploads/images/original_untouched/1/501.jpg" } } },
  { score: 0.6, show: { id: 502, name: "Boira", type: "Animation", genres: ["Anime"], status: "Running", premiered: "2024-01-08", network: { name: "Cadena Inventada" }, webChannel: null, image: null } }
];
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
    { pageid: 32, title: "Hollow Prophet", index: 2, description: "2021 platform-adventure video game", pageprops: { wikibase_item: "Q9102" } },
    { pageid: 31, title: "Hollow Proof (video game)", index: 1, description: "2017 video game", pageprops: { wikibase_item: "Q9101" },
      thumbnail: { source: "https://upload.wikimedia.org/wikipedia/en/3/33/Hollow_proof.jpg", width: 273, height: 365 } }
  ],
  categories: {
    "Inception Test (film)": ["2010 science fiction action films", "American heist films", "Films about dreams", "2010s English-language films", "Films directed by Cristina Inventada"],
    "Hollow Proof (video game)": ["Metroidvania games", "Indie games", "Platformers", "Video games developed in Australia", "Video games about survival", "2017 video games", "Windows games"]
  }
};

/* Simula les fonts en un context i apunta què s'hi demana. mode: be | res | falla | limit. imatges: be | lenta */
async function simular(ctx, imatge) {
  const vist = { peticions: [], altres: [], mode: "be", imatges: "be" };
  const json = (ruta, cos, estat, mes) => ruta.fulfill({ status: estat || 200, contentType: "application/json",
    headers: Object.assign({ "access-control-allow-origin": "*", "access-control-expose-headers": "Retry-After" }, mes || {}), body: JSON.stringify(cos) });
  await ctx.route(/^https?:\/\//, async (ruta) => {
    const r = ruta.request(), u = new URL(r.url());
    if (u.hostname === "127.0.0.1" || u.hostname === "localhost") return ruta.continue();
    const imatgeHost = ["s4.anilist.co", "covers.openlibrary.org", "static.tvmaze.com", "upload.wikimedia.org"].includes(u.hostname);
    if (imatgeHost) {
      vist.peticions.push({ host: u.hostname, url: u.href, imatge: true });
      if (vist.imatges === "lenta") await new Promise((s) => setTimeout(s, 1200));
      /* Les d'Open Library fan de servidor que no deixa llegir la imatge des d'una altra web: es veu, però no es pot copiar. */
      if (u.hostname === "covers.openlibrary.org" && r.resourceType() === "fetch") return ruta.abort("failed");
      return ruta.fulfill({ status: 200, contentType: "image/jpeg", headers: { "cache-control": "no-store", "access-control-allow-origin": "*" }, body: imatge });
    }
    const fonts = ["graphql.anilist.co", "openlibrary.org", "api.tvmaze.com", "en.wikipedia.org", "es.wikipedia.org", "ca.wikipedia.org"];
    /* (www.google.com: la comprovació de xarxa que fa Firebase quan es queda sense connexió) */
    if (!fonts.includes(u.hostname)) { if (u.hostname !== "www.google.com") vist.altres.push(u.hostname); return ruta.abort("blockedbyclient"); }
    if (r.method() === "OPTIONS") return ruta.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type,accept", "access-control-allow-methods": "GET, POST, OPTIONS" } });
    const cos = r.postData();
    vist.peticions.push({ host: u.hostname, url: u.href, params: Object.fromEntries(u.searchParams), cos: cos ? JSON.parse(cos) : null, capcaleres: r.headers() });
    if (vist.mode === "falla") return ruta.abort("internetdisconnected");
    if (vist.mode === "limit") return ruta.fulfill({ status: 429, contentType: "text/plain", headers: { "access-control-allow-origin": "*", "access-control-expose-headers": "Retry-After", "retry-after": "60" }, body: "massa peticions" });
    const res = vist.mode === "res";
    if (u.hostname === "graphql.anilist.co") {
      const novela = JSON.parse(cos).variables.f.includes("NOVEL");
      return json(ruta, res ? { data: { Page: { media: [] } } } : novela ? AL_NOVELES : AL_COMICS);
    }
    if (u.hostname === "openlibrary.org") return json(ruta, res ? { numFound: 0, docs: [] } : OL_LLIBRES);
    if (u.hostname === "api.tvmaze.com") return json(ruta, res || /\s/.test(u.searchParams.get("q").trim()) ? [] : TV_SERIES);
    /* Wikipedia */
    const wiki = u.hostname.split(".")[0], q = u.searchParams;
    if (q.get("generator") === "search") {
      const joc = /Infobox video game/.test(q.get("gsrsearch"));
      return json(ruta, { batchcomplete: true, query: { pages: res ? [] : joc ? WP.jocs : WP[wiki] } });
    }
    if (q.get("prop") === "categories") {
      const cats = (WP.categories[q.get("titles")] || []).map((x) => ({ ns: 14, title: "Category:" + x }));
      return json(ruta, { batchcomplete: true, query: { pages: [{ pageid: 1, title: q.get("titles"), categories: cats }] } });
    }
    return json(ruta, { batchcomplete: true, query: WP.cartells });
  });
  return vist;
}
const llista = (p) => p.evaluate(() => Array.from(document.querySelectorAll("[data-sugerencias] .sug")).map((el) => ({
  titol: el.querySelector("b").textContent, linia: (el.querySelector(".sug-texto span") || {}).textContent || "", img: (el.querySelector("img") || {}).src || "" })));
const escriu = async (p, text) => { await p.click("#f-titulo"); await p.fill("#f-titulo", ""); await p.type("#f-titulo", text, { delay: 25 }); };
const oberta = (p) => p.waitForSelector("[data-sugerencias] .sug", { timeout: 8000 });
const deFont = (vist, host) => vist.peticions.filter((x) => x.host === host && !x.imatge);
const omplert = (p) => p.evaluate(() => { const el = document.querySelector("[data-relleno] span"); return el ? el.textContent.trim() : ""; });
const valors = (p) => p.evaluate(() => { const o = {}; document.querySelectorAll(".hoja input[id^='campo-']").forEach((i) => { o[i.id.slice(6)] = i.value; }); return o; });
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
  const vist = await simular(D.ctx, await c.imatgeDeProva(p, 300, 420));
  await p.evaluate(() => { MR.faltan = new Set(); });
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
  ok("en escriure «Torre de» surten els suggeriments d'AniList, primer els que més s'hi assemblen", l.length === 3 && l[0].titol === "Torre de prova" && l[1].titol === "Torre de prova: el retorn" && l[2].titol === "Tou no Tabi", JSON.stringify(l.map((x) => x.titol)));
  ok("cada un diu què és, de quin any i de qui", l[0].linia === "Manhwa · 2019 · Guionista Inventat, Dibuixant Inventada" && l[2].linia === "Manga · 2015 · Mangaka Inventat", l[0].linia + " | " + l[2].linia);
  ok("amb la miniatura de la portada (i una icona si no en té)", /bx9001\.jpg$/.test(l[0].img) && l[1].img === "" && (await p.locator("[data-sugerencias] .sug:nth-child(2) .sug-mini svg").count()) === 1);
  ok("al peu diu d'on surten", (await p.textContent(".sug-pie span")) === "Font: AniList");
  const al = deFont(vist, "graphql.anilist.co");
  ok("s'ha fet una sola petició, no una per lletra", al.length === 1, String(al.length));
  ok("a AniList només hi va el text del títol (i quin tipus d'obra es busca)", al[0] && JSON.stringify(al[0].cos.variables) === JSON.stringify({ q: "Torre de", f: ["MANGA", "ONE_SHOT"] }) && !al[0].capcaleres.referer && !al[0].capcaleres.cookie && !al[0].capcaleres.authorization,
    al[0] && JSON.stringify(al[0].cos.variables));
  ok("el camp fa de llista desplegable per als lectors de pantalla", (await p.getAttribute("#f-titulo", "role")) === "combobox" && (await p.getAttribute("#f-titulo", "aria-expanded")) === "true"
    && (await p.locator("#f-sugerencias [role='listbox'] [role='option']").count()) === 3);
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

  /* --- un manga: toms, demografia i res de canviar de categoria --- */
  await afegir();
  await p.click("[data-cat='manga']");
  await escriu(p, "tou no");
  await oberta(p);
  l = await llista(p);
  ok("en una categoria de manga, a igual semblança va primer el que és manga", l[0].titol === "Tou no Tabi", JSON.stringify(l.map((x) => x.titol)));
  await p.click("[data-sug='al:9002']");
  await p.waitForSelector("[data-relleno]");
  await obrirDetalls();
  v = await valors(p);
  ok("manga: es queda a Manga, amb «12 toms», demografia i «En publicació»", (await estat()) === "manga" && v.total === "12 toms" && JSON.stringify(await premuts(p, "Demografia")) === JSON.stringify(["Shonen"])
    && JSON.stringify(await premuts(p, "Publicació")) === JSON.stringify(["En publicació"]) && !(await omplert(p)).includes("passada"), JSON.stringify(v) + " " + (await omplert(p)));

  /* --- no trepitja el que has escrit, i «Desfés» només treu el que ha posat --- */
  await p.fill("#campo-autor", "L'autor que jo sé");
  await escriu(p, "torre de p");
  await oberta(p);
  await p.click("[data-sug='al:9001']");
  await p.waitForFunction(() => document.querySelector("[data-relleno] span").textContent.includes("passada"));
  v = await valors(p);
  ok("en triar-ne un altre, treu el que havia posat l'anterior i deixa el que has escrit tu", v.autor === "L'autor que jo sé" && v.total === "179" && (await estat()) === "manhwa" && !(await omplert(p)).includes("autor"), JSON.stringify(v) + " " + (await omplert(p)));
  await p.fill("#f-opinion", "Això ho he escrit després de triar.");
  await p.click("[data-accion='deshacer-sugerencia']");
  await p.waitForFunction(() => !document.querySelector("[data-relleno]"));
  v = await valors(p);
  ok("«Desfés»: torna el títol que escrivies, la categoria i els camps d'abans", (await p.inputValue("#f-titulo")) === "torre de p" && (await estat()) === "manga" && v.total === "" && (await portadaForm()) === "" && JSON.stringify(await premuts(p, "Gènere")) === "[]",
    (await p.inputValue("#f-titulo")) + " " + (await estat()) + " " + JSON.stringify(v));
  ok("i no toca res del que has escrit tu", v.autor === "L'autor que jo sé" && (await p.inputValue("#f-opinion")) === "Això ho he escrit després de triar.");
  await p.waitForTimeout(900);
  ok("després de desfer no torna a obrir la llista tota sola", (await p.locator("[data-sugerencias]").count()) === 0);
  await descartar();

  /* --- canviar de categoria amb el títol ja escrit --- */
  await afegir();
  await p.click("[data-cat='comer']");
  let abans = vist.peticions.length;
  await escriu(p, "Torre de prova");
  await p.waitForTimeout(900);
  ok("en un lloc per menjar no es busca res ni surt cap llista", vist.peticions.length === abans && (await p.locator("[data-sugerencias]").count()) === 0);
  await obrirDetalls();
  ok("ni hi ha el botó de buscar portada", (await p.locator("[data-accion='buscar-portada']").count()) === 0);
  await p.evaluate(() => document.querySelector("#f-titulo").scrollIntoView({ block: "start" }));
  await p.click("[data-cat='manhwa']");
  await oberta(p);
  ok("en passar-lo a Manhwa, busca amb el que ja hi ha escrit i ensenya la llista", (await llista(p)).length === 3);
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

  /* --- llibres: Open Library i AniList alhora --- */
  await afegir();
  await p.click("[data-cat='libros']");
  await escriu(p, "El far de la boir");
  await oberta(p);
  await p.waitForFunction(() => document.querySelectorAll("[data-sugerencias] .sug").length === 3);
  l = await llista(p);
  ok("llibres: barreja Open Library i AniList i ordena per semblança", l[0].titol === "El far de la boira" && l[1].titol === "El far de la boira: Crònica" && l[2].titol === "El far del nord"
    && (await p.textContent(".sug-pie span")) === "Font: Open Library, AniList", JSON.stringify(l.map((x) => x.titol)));
  ok("el títol és el de l'edició en la teva llengua, amb autor i any", l[0].linia === "Autora Inventada · 2019" && /\/b\/id\/222-M\.jpg$/.test(l[0].img) && l[1].linia === "Novel·la · 2016 · Novel·lista Inventada", l[0].linia + " | " + l[0].img + " | " + l[1].linia);
  const olp = deFont(vist, "openlibrary.org").pop();
  ok("a Open Library hi va el títol (l'última paraula pot estar a mitges) i la llengua", olp && olp.params.q === "title:(El far de la (boir OR boir*))" && olp.params.lang === "ca", olp && JSON.stringify(olp.params));
  await p.click("[data-sug='ol:/works/OL1W']");
  await p.waitForSelector("[data-relleno]");
  await obrirDetalls();
  v = await valors(p);
  ok("llibre: autor, pàgines i gèneres", v.autor === "Autora Inventada" && v.paginas === "412" && JSON.stringify(await premuts(p, "Gènere")) === JSON.stringify(["Fantasia", "Juvenil"])
    && (await omplert(p)) === "Omplert amb Open Library: portada, autor, pàgines, gènere.", JSON.stringify(v) + " " + JSON.stringify(await premuts(p, "Gènere")) + " " + (await omplert(p)));
  await p.waitForTimeout(700);
  ok("si la imatge no es deixa copiar, la portada queda enllaçada", (await portadaForm()) === "https://covers.openlibrary.org/b/id/222-L.jpg", await portadaForm());
  await p.click("[data-guardar]"); await tancat(p);
  f = await fitxa(p, "El far de la boira");
  ok("i es desa igualment, amb l'enllaç de la portada", f && f.portada === "https://covers.openlibrary.org/b/id/222-L.jpg" && f.det.paginas === 412, JSON.stringify(f && [f.portada, f.det]));

  /* --- sèries (TVmaze): desar de seguida mentre la portada encara es copia --- */
  await afegir();
  await p.click("[data-cat='series']");
  await escriu(p, "boira ba");
  await oberta(p);
  l = await llista(p);
  const tv = deFont(vist, "api.tvmaze.com").slice(-2).map((x) => x.params.q);
  ok("sèries: si amb tot el text no surt res, prova sense l'última paraula", JSON.stringify(tv) === JSON.stringify(["boira ba", "boira"]) && l[0].titol === "Boira baixa" && l[0].linia === "2021 · Netflix" && l[1].linia === "2024 · Cadena Inventada", JSON.stringify(tv) + JSON.stringify(l));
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

  /* --- pel·lícules (Wikipedia en català, castellà i anglès) --- */
  await afegir();
  await p.click("[data-cat='peliculas']");
  abans = vist.peticions.length;
  await escriu(p, "origen");
  await oberta(p);
  l = await llista(p);
  const wp = vist.peticions.slice(abans).filter((x) => !x.imatge);
  ok("pel·lícules: es busca a la Viquipèdia en català, castellà i anglès, i al final el cartell que falta", wp.length === 4 && wp.slice(0, 3).map((x) => x.host.slice(0, 2)).sort().join() === "ca,en,es" && wp[3].host === "en.wikipedia.org"
    && wp[3].params.titles === "Second Origin Test|The Lost Origin", JSON.stringify(wp.map((x) => x.host + " " + (x.params.titles || x.params.gsrsearch))));
  ok("amb la plantilla de pel·lícula de cada una i l'última paraula oberta", wp.some((x) => x.params.gsrsearch === "origen* hastemplate:\"Infotaula pel·lícula\"") && wp.some((x) => x.params.gsrsearch === "origen* hastemplate:\"Ficha de película\"")
    && wp.some((x) => x.params.gsrsearch === "origen* hastemplate:\"Infobox film\"" && x.params.lllang === "ca"));
  ok("la mateixa pel·lícula trobada en dues llengües surt un sol cop, amb el títol en la teva", l.length === 3 && l[0].titol === "Origen" && l[0].linia === "2010 · Cristina Inventada" && l[1].titol === "Segon origen de prova" && l[2].titol === "El origen perdido",
    JSON.stringify(l));
  ok("i el que la Viquipèdia torna sense que el títol s'hi assembli gens (soroll) no surt", !l.some((x) => /altra cosa|Otra cosa|Something|Another/i.test(x.titol)), JSON.stringify(l.map((x) => x.titol)));
  ok("el cartell surt de la catalana o de l'anglesa, mai una foto qualsevol de la castellana", /wikipedia\/ca\/thumb\/a\/ab\/Origen\.jpg/.test(l[0].img) && /wikipedia\/en\/1\/11\/Second_origin\.jpg$/.test(l[1].img) && /wikipedia\/en\/2\/22\/Lost_origin\.jpg$/.test(l[2].img), JSON.stringify(l.map((x) => x.img)));
  await p.click("[data-sug='wp:Q9001']");
  await p.waitForFunction(() => { const el = document.querySelector("[data-relleno] span"); return el && el.textContent.includes("gènere"); }, null, { timeout: 8000 });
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
  ok("videojocs: una sola petició, a la Viquipèdia en anglès", wj.length === 1 && wj[0].host === "en.wikipedia.org" && wj[0].params.gsrsearch === "hollow pro* hastemplate:\"Infobox video game\"" && !/langlinks/.test(wj[0].params.prop), JSON.stringify(wj.map((x) => x.params)));
  ok("amb el nom sense el parèntesi i l'any", l[0].titol === "Hollow Proof" && l[0].linia === "2017" && l[1].titol === "Hollow Prophet" && l[1].linia === "2021", JSON.stringify(l));
  await p.click("[data-sug='wp:Q9101']");
  await p.waitForFunction(() => { const el = document.querySelector("[data-relleno] span"); return el && el.textContent.includes("gènere"); }, null, { timeout: 8000 });
  await obrirDetalls();
  ok("videojoc: caràtula i gèneres (sense confondre «jocs sobre…» amb un gènere)", JSON.stringify(await premuts(p, "Gènere")) === JSON.stringify(["Plataformes", "Metroidvania", "Indie"]) && (await omplert(p)) === "Omplert amb Wikipedia: portada, gènere.",
    JSON.stringify(await premuts(p, "Gènere")) + (await omplert(p)));
  await p.click("[data-guardar]"); await tancat(p);
  f = await fitxa(p, "Hollow Proof");
  ok("es desa amb la caràtula copiada", f && esId(f.portada) && JSON.stringify(f.det.genero) === JSON.stringify(["Metroidvania", "Indie", "Plataformas"]), JSON.stringify(f && [f.portada, f.det]));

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
  ok("«Cerca una portada» ensenya les imatges trobades amb el títol que hi ha", (await p.locator(".galeria .galeria-una").count()) === 2 && (await p.textContent(".portada-acciones")).includes("Toca la que vulguis. Font: Open Library, AniList"),
    String(await p.locator(".galeria .galeria-una").count()));
  await p.waitForTimeout(200);
  await c.captura(p, "suggeriments-" + nom + "-03-portades");
  ok("sense desbordaments amb les portades trobades", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.click(".galeria .galeria-una:nth-child(2)");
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
  await escriu(p, "Boira");
  await p.waitForTimeout(1200);
  ok("i a una font que no ha respost se la deixa tranquil·la uns segons, en comptes d'insistir a cada lletra", vist.peticions.length === abans, String(vist.peticions.length - abans));
  await p.click("[data-cat='peliculas']");
  vist.mode = "limit";
  await escriu(p, "origen limitat");
  await p.waitForTimeout(1200);
  abans = vist.peticions.length;
  vist.mode = "be";
  await escriu(p, "origen altre cop");
  await p.waitForTimeout(1200);
  ok("si la Viquipèdia diu que hi ha massa peticions, se la deixa tranquil·la una estona", vist.peticions.length === abans && (await p.locator("[data-sugerencias]").count()) === 0, String(vist.peticions.length - abans));
  await obrirDetalls();
  ok("es pot desar igualment amb el que has escrit", true);
  await p.click("[data-guardar]"); await tancat(p);
  ok("la fitxa escrita a mà es desa com sempre", !!(await fitxa(p, "origen altre cop")));

  /* --- Configuració: desactivar-los --- */
  await quiet(p);
  await anar(p, "ajustes");
  await p.waitForSelector("[data-panel='sugerencias']");
  ok("a Configuració s'explica què s'envia i a qui", (await p.textContent("[data-panel='sugerencias']")).includes("el que escrius al títol s'envia a Open Library, AniList, TVmaze, Wikipedia")
    && (await p.getAttribute("[data-ajuste-sug='si']", "aria-pressed")) === "true");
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
  ok("però el botó «Cerca una portada» segueix funcionant, perquè el prems tu", (await p.locator(".galeria .galeria-una").count()) === 2);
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
  const vist = await simular(D.ctx, await c.imatgeDeProva(p, 300, 420));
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
  await p.waitForFunction(() => { const el = document.querySelector("[data-relleno] span"); return el && el.textContent.includes("género"); }, null, { timeout: 8000 });
  ok("«Rellenado con Wikipedia: portada, director, año de estreno, género.» y «Deshacer»", (await omplert(p)) === "Rellenado con Wikipedia: portada, director, año de estreno, género." && (await p.textContent("[data-accion='deshacer-sugerencia']")) === "Deshacer", await omplert(p));
  ok("el título, como lo conoce la Wikipedia en castellano", (await p.inputValue("#f-titulo")) === "Inception Test", await p.inputValue("#f-titulo"));
  await p.click(".hoja-cab button[aria-label='Cerrar']"); await p.click(".dialogo .boton.peligro"); await tancat(p);
  await p.click(".nav-mas"); await p.waitForSelector("#f-titulo");
  await p.click("[data-cat='manga']");
  await escriu(p, "tou no");
  await oberta(p);
  await p.click("[data-sug='al:9002']");
  await p.waitForSelector("[data-relleno]");
  await p.click("details.plegable > summary");
  ok("manga en castellano: «12 tomos»", (await p.inputValue("#campo-total")) === "12 tomos" && (await omplert(p)).startsWith("Rellenado con AniList: portada, autor, género, capítulos o tomos totales, publicación, demografía"), await omplert(p));
  await p.evaluate(() => document.querySelector("#f-titulo").scrollIntoView({ block: "start" })); await p.waitForTimeout(200);
  await c.captura(p, "suggeriments-mobil-fosc-02-omplert");
  const falten = await p.evaluate(() => Array.from(MR.faltan));
  ok("mode fosc i castellà: sense desbordaments, textos pendents ni errors", (await c.desbordaments(p)).length === 0 && falten.length === 0 && D.errors.filter(filtreErrors).length === 0, falten.concat(D.errors.filter(filtreErrors)).slice(0, 3).join(" || "));
  await D.ctx.close();
}

(async () => {
  const navegador = await c.chromium.launch();
  await recorregut(navegador, "mobil", c.MOBIL);
  await recorregut(navegador, "ordinador", c.ORDINADOR);
  await foscICastella(navegador);
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
