/* Buscar de cop les portades que falten i, amb elles, les dades que la fitxa té buides: què es demana, què surt marcat, què es
   desa i desfer-ho. TVmaze, Viquipèdia i Open Library simulades, amb obres inventades. A mida de mòbil, i d'ordinador en fosc i castellà. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1", CORS = { "access-control-allow-origin": "*", "access-control-expose-headers": "Retry-After" };
const show = (id, name, any, mes) => ({ show: Object.assign({ id, name, weight: 50, premiered: any + "-01-01", genres: ["Drama"], status: "Ended", image: { medium: "https://static.tvmaze.com/" + id + ".jpg", original: "https://static.tvmaze.com/" + id + "g.jpg" } }, mes) });
const TV = { "far clar": [show(1, "Far Clar", 2020)], "dues vegades": [show(2, "Dues vegades", 1990), show(3, "Dues vegades", 2015)], "gairebe igual": [show(4, "Gairebé iguals", 2001)], "tornara": [show(5, "Tornarà", 2011)],
  "molt coneguda": [show(6, "Molt coneguda", 2005, { weight: 98 }), show(7, "Molt coneguda", 1971, { weight: 40 })], "amb genere": [show(8, "Amb gènere", 2012, { status: "Running" })], "sense imatge": [show(10, "Sense imatge", 1999, { image: null })] };
/* dues pel·lícules que es diuen igual, d'anys diferents: cada una amb la seva direcció i les seves categories */
const PELIS = [["Duna provada", 2021, "Dina Nova"], ["Duna provada", 1984, "David Vell"]].map(([title, any, qui], i) => ({ pageid: 50 + i, title: title + " (" + any + " film)", index: i + 1, description: any + " film by " + qui, pageprops: { wikibase_item: "Q90" + any },
  thumbnail: { source: "https://upload.wikimedia.org/wikipedia/en/thumb/a/a1/" + any + ".jpg/500px-" + any + ".jpg", width: 500, height: 740 }, categories: [{ title: "Category:" + any + " science fiction films" }] }));
const LLIBRE = { key: "/works/OL1W", title: "Llibre provat", author_name: ["Anna Autora"], first_publish_year: 2003, cover_i: 77, number_of_pages_median: 320, readinglog_count: 9, subject: ["Fantasy fiction"] };

async function recorregut(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  console.log("\n== portades · " + nom);
  await c.netejar(); await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina, demanat = [];
  let falla = false, caiguda = "";
  const foto = await c.imatgeDeProva(p, 210, 295);
  await p.route("https://static.tvmaze.com/**", (r) => r.fulfill({ status: 200, contentType: "image/jpeg", headers: CORS, body: foto }));
  await p.route("https://api.tvmaze.com/**", (r) => {
    const q = new URL(r.request().url()).searchParams.get("q").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); demanat.push(q);
    if (q === caiguda) return r.fulfill({ status: 500, headers: CORS, body: "" });
    if (falla) return r.fulfill({ status: 429, headers: Object.assign({ "retry-after": "120" }, CORS), body: "" });
    r.fulfill({ status: 200, contentType: "application/json", headers: CORS, body: JSON.stringify(TV[q] || []) });
  });
  await p.route(/^https:\/\/(upload\.wikimedia|covers\.openlibrary)\.org\//, (r) => r.fulfill({ status: 200, contentType: "image/jpeg", headers: CORS, body: foto }));
  await p.route("https://en.wikipedia.org/w/api.php**", (r) => {
    const q = new URL(r.request().url()).searchParams, titols = (q.get("titles") || "").split("|");
    r.fulfill({ status: 200, contentType: "application/json", headers: CORS, body: JSON.stringify({ query: { pages: PELIS.filter((x) => q.get("generator") || titols.includes(x.title)) } }) });
  });
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(async () => {
    const f = (titulo, mes) => MR.prepararFicha(Object.assign(MR.fichaNueva("series"), { titulo, estado: "terminado", fin: "2024-05-01", nota: 8, opinion: "la meva" }, mes || {}));
    await MR.store.guardarVarias([f("far clar"), f("Dues vegades"), f("Gairebé igual"), f("No hi és"), f("Molt coneguda"), f("Sense imatge"),
      f("Amb gènere", { det: { genero: ["Comedia"], plataforma: "Filmin" } }), f("Ja en té", { portada: "https://static.tvmaze.com/9.jpg" })]);
    location.hash = "series";
  });
  await p.waitForSelector("[data-accion='portadas']");
  ok("el botó diu quantes en falten, sense comptar les que ja en tenen", /\(7\)/.test(await p.textContent("[data-accion='portadas']")));
  ok("sense desbordaments a la llista", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  demanat.length = 0;
  await p.click("[data-accion='portadas']"); await p.waitForSelector("[data-portadas='hecha']", { timeout: 15000 });
  const surt = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll("[data-de]")].map((x) => [x.dataset.de, x.querySelector(".elegir-marca").getAttribute("aria-pressed") + "|" + x.querySelector(".fila-sub").textContent])));
  ok("surten marcades només les que es diuen igual i són úniques", /^true/.test(surt["Far Clar"]) && /^false/.test(surt["Dues vegades"]) && /^false\|Gairebé iguals/.test(surt["Gairebé igual"]) && Object.keys(surt).length === 6, JSON.stringify(surt));
  ok("si n'hi ha dues i una és molt més coneguda, no hi ha dubte", surt["Molt coneguda"] === "true|2005", surt["Molt coneguda"]);
  ok("la que hi és però no té imatge també surt, i ho diu", /^true\|1999 · Sen?se? portada|^true\|1999 · Sin portada/.test(surt["Sense imatge"]), surt["Sense imatge"]);
  ok("s'explica que també s'omple el que és buit", /(gèneres|géneros)/.test(await p.textContent("[data-portadas] .ayuda")));
  ok("la que no es troba es diu, i no s'ha preguntat per la que ja en tenia", (await p.textContent("[data-nada]")).includes("No hi és") && !demanat.some((q) => q.startsWith("ja en")), demanat.join());
  const d = await c.desbordaments(p); ok("sense desbordaments al full", d.length === 0, d.join(" | "));
  await c.captura(p, "portades-" + nom);
  await p.click("[data-de='Gairebé igual'] .elegir-marca");
  await p.click("[data-accion='portadas-guardar']"); await p.waitForSelector("[data-portadas]", { state: "detached" });
  const estat = () => p.evaluate(() => MR.store.activas().filter((f) => (f.portada || f.det.emision) && f.titulo !== "Ja en té").map((f) => [f.titulo, /tvmaze\.com\/\d+g?\.jpg$/.test(f.portada || ""), f.nota, f.opinion, f.fin, f.det.genero, f.det.emision, f.det.plataforma || ""].join(":")).sort().join("|"));
  const teu = ":8:la meva:2024-05-01:", desat = ["Amb gènere:true" + teu + "Comedia:en_emision:Filmin", "Far Clar:true" + teu + "Drama:finalizada:", "Gairebé igual:true" + teu + "Drama:finalizada:", "Molt coneguda:true" + teu + "Drama:finalizada:", "Sense imatge:false" + teu + "Drama:finalizada:"].join("|");
  ok("de les marcades es posen la portada i el que era buit; el que ja hi havia no canvia, i el títol en minúscules s'escriu bé", (await estat()) === desat, await estat());
  ok("queda apuntat què hi ha posat, com en triar-la a mà", await p.evaluate(() => { const f = MR.store.activas().find((x) => x.titulo === "Amb gènere"); return f.sug.clave === "tv:8" && f.sug.portada === f.portada && JSON.stringify(f.sug.det) === '{"emision":"en_emision"}'; }));
  await p.waitForFunction(() => MR.store.estado.guardando === 0 && MR.store.estado.sinSubir === 0);
  await p.locator("[data-aviso-accion]").last().click(); await p.waitForFunction(() => MR.store.activas().filter((f) => f.portada).length === 1);
  ok("«Desfés» ho treu tot", (await estat()) === "" && await p.evaluate(() => MR.store.activas().some((f) => f.titulo === "far clar" && !f.sug)), await estat());

  /* una que falla no atura les altres */
  await p.waitForFunction(() => MR.store.estado.guardando === 0 && MR.store.estado.sinSubir === 0);
  caiguda = "far clar"; await p.reload(); await p.waitForSelector("[data-accion='portadas']");
  await p.click("[data-accion='portadas']"); await p.waitForSelector("[data-portadas='parada']", { timeout: 15000 });
  ok("si en falla una, es continua amb les altres", (await p.locator("[data-de]").count()) === 5 && (await p.locator("[data-nada]").count()) === 1, await p.locator("[data-de]").count());
  caiguda = ""; await p.click("[data-accion='portadas-seguir']"); await p.waitForSelector("[data-portadas='hecha']", { timeout: 15000 });
  ok("i «Continua cercant» només demana la que faltava", (await p.locator("[data-de]").count()) === 6);
  ok("la marca de triada es veu", (await p.locator("[data-de='Far Clar'] .marca-elegir svg").count()) === 1);
  await p.keyboard.press("Escape"); await p.waitForSelector("[data-portadas]", { state: "detached" }); await p.waitForTimeout(500);

  /* el títol: com l'escriu la font, si només el vas picar de pressa */
  const titols = [["breaking bad", "Breaking Bad", "Breaking Bad"], ["Spider man", "Spider-Man", "Spider-Man"], ["Parasitos", "Parásitos", "Parásitos"], ["Élite", "Elite", "Élite"], ["La Casa de Papel", "La casa de papel", "La Casa de Papel"], ["nana", "NANA", "nana"], ["Dune", "Dune: Part Two", "Dune"]];
  const escrits = await p.evaluate((l) => l.map(([meu, seu]) => MR.sugerencias.rellenar(MR.prepararFicha(Object.assign(MR.fichaNueva("series"), { titulo: meu })), { clave: "x:1", fuente: "x", titulo: seu, det: {} }, null).ficha.titulo), titols);
  ok("el títol s'escriu com a la font només si el teu anava de qualsevol manera", titols.every((x, i) => x[2] === escrits[i]), escrits.join(" | "));

  /* dues pel·lícules que es diuen igual: cadascuna amb la seva, per l'any */
  await p.evaluate(async () => { const f = (estreno) => MR.prepararFicha(Object.assign(MR.fichaNueva("peliculas"), { titulo: "Duna provada", det: { estreno } })); await MR.store.guardarVarias([f(1984), f(2021)]); location.hash = "peliculas"; });
  await p.waitForSelector("[data-accion='portadas']"); await p.click("[data-accion='portadas']"); await p.waitForSelector("[data-portadas='hecha']", { timeout: 15000 });
  ok("amb l'any a la fitxa se sap quina és", (await p.locator("[data-de] [aria-pressed='true']").count()) === 2, await p.textContent("[data-portadas]"));
  await p.click("[data-accion='portadas-guardar']"); await p.waitForSelector("[data-portadas]", { state: "detached" });
  const pelis = await p.evaluate(() => MR.store.activas().filter((f) => f.categoria === "peliculas").map((f) => [f.det.estreno, f.det.director, f.det.genero, (/\d{4}/.exec(f.portada) || [""])[0]].join(":")).sort().join("|"));
  ok("i cadascuna rep el seu cartell, la direcció i el gènere", pelis === "1984:David Vell:Ciencia ficción:1984|2021:Dina Nova:Ciencia ficción:2021", pelis);
  await p.waitForTimeout(400);

  /* un llibre: si no contesta una de les dues fonts, no es dona per no trobat */
  let muda = true;
  await p.route("https://openlibrary.org/**", (r) => r.fulfill(muda ? { status: 500, headers: CORS, body: "" } : { status: 200, contentType: "application/json", headers: CORS, body: JSON.stringify({ docs: [LLIBRE] }) }));
  await p.evaluate(async () => { await MR.store.guardarVarias([MR.prepararFicha(Object.assign(MR.fichaNueva("libros"), { titulo: "Llibre provat", estado: "en_curso", fin: null, det: { voy: { n: 400, u: "pagina" } } }))]); location.hash = "libros"; });
  await p.waitForSelector("[data-accion='portadas']"); await p.click("[data-accion='portadas']"); await p.waitForSelector("[data-portadas='parada']", { timeout: 15000 });
  ok("si una de les fonts no contesta, no diu que no hi és", (await p.locator("[data-nada]").count()) === 0 && (await p.locator("[data-de]").count()) === 0);
  muda = false; await p.click("[data-accion='portadas-seguir']"); await p.waitForSelector("[data-portadas='hecha']", { timeout: 15000 });
  await p.click("[data-accion='portadas-guardar']"); await p.waitForSelector("[data-portadas]", { state: "detached" });
  const llibre = await p.evaluate(() => { const f = MR.store.activas().find((x) => x.categoria === "libros"); return JSON.stringify([f.det.autor, f.det.genero, f.det.voy.n, f.det.paginas || null, !!f.portada]); });
  ok("i quan contesta arriba amb l'autor; les pàgines no, si ja en portes més", llibre === '["Anna Autora",["Fantasía"],400,null,true]', llibre);
  await p.waitForTimeout(400); await p.evaluate(() => { location.hash = "series"; }); await p.waitForSelector("[data-accion='portadas']");

  /* la font deixa de contestar a mitges */
  await p.evaluate(() => MR.store.guardar(MR.prepararFicha(Object.assign(MR.fichaNueva("series"), { titulo: "Tornarà", estado: "terminado", fin: "2020-01-01" }))));
  await p.waitForFunction(() => /\(8\)/.test(document.querySelector("[data-accion='portadas']").textContent));
  falla = true; await p.waitForTimeout(400);
  await p.click("[data-accion='portadas']"); await p.waitForSelector("[data-portadas='parada']", { timeout: 15000 });
  ok("si deixen de contestar, es para i el que s'ha trobat es pot desar", (await p.locator("[data-de='Far Clar']").count()) === 1 && await p.isEnabled("[data-accion='portadas-guardar']") && (await p.locator("[data-de='Tornarà']").count()) === 0);
  await c.captura(p, "portades-parada-" + nom);
  const falten = await p.evaluate(() => Array.from(MR.faltan || []));
  const errors = D.errors.filter((e) => !/Failed to load resource|429|500/.test(e));
  ok("cap text sense traduir ni errors", falten.length === 0 && errors.length === 0, falten.join(" | ") + errors.join(" || "));
  await D.ctx.close();
}

(async () => {
  const navegador = await c.chromium.launch();
  await recorregut(navegador, "mobil", c.MOBIL);
  await recorregut(navegador, "ordinador-fosc-castella", c.ORDINADOR, { tema: "dark", idioma: "es" });
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
