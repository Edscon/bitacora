/* Les portades que falten i, amb elles, les dades que la fitxa té buides: es busquen soles, de fons. Què es posa sol, què es
   pregunta, triar-ne una, desfer-ho i què passa si una web no contesta. TVmaze, Viquipèdia i Open Library simulades, amb obres
   inventades. A mida de mòbil, i d'ordinador en fosc i castellà. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1", CORS = { "access-control-allow-origin": "*", "access-control-expose-headers": "Retry-After" };
const show = (id, name, any, mes) => ({ show: Object.assign({ id, name, weight: 50, premiered: any + "-01-01", genres: ["Drama"], status: "Ended", image: { medium: "https://static.tvmaze.com/" + id + ".jpg", original: "https://static.tvmaze.com/" + id + "g.jpg" } }, mes) });
const TV = { "far clar": [show(1, "Far Clar", 2020)], "dues vegades": [show(2, "Dues vegades", 1990), show(3, "Dues vegades", 2015)], "gairebe igual": [show(4, "Gairebé iguals", 2001)], "tornara": [show(5, "Tornarà", 2011)],
  "squid game": [show(11, "Squid Game: The Challenge", 2023, { weight: 90 }), show(12, "Squid Game", 2021, { weight: 100 })], "24": [show(13, "24: Legacy", 2017, { weight: 60 }), show(14, "24", 2001, { weight: 95 })],
  "molt coneguda": [show(6, "Molt coneguda", 2005, { weight: 98 }), show(7, "Molt coneguda", 1971, { weight: 40 })], "amb genere": [show(8, "Amb gènere", 2012, { status: "Running" })], "sense imatge": [show(10, "Sense imatge", 1999, { image: null })] };
/* dues pel·lícules que es diuen igual, d'anys diferents: cada una amb la seva direcció i les seves categories */
const PELIS = [["Duna provada", 2021, "Dina Nova"], ["Duna provada", 1984, "David Vell"]].map(([title, any, qui], i) => ({ pageid: 50 + i, title: title + " (" + any + " film)", index: i + 1, description: any + " film by " + qui, pageprops: { wikibase_item: "Q90" + any },
  thumbnail: { source: "https://upload.wikimedia.org/wikipedia/en/thumb/a/a1/" + any + ".jpg/500px-" + any + ".jpg", width: 500, height: 740 }, categories: [{ title: "Category:" + any + " science fiction films" }] }));
/* dues parts d'una saga (js/sagas.js): la Viquipèdia en castellà en té les dades i l'anglesa, els cartells */
const PARTS = [1, 2].map((n) => ({ pageid: 80 + n, index: n, title: "Kill Bill: Volumen " + n, description: "película de " + (2002 + n) + " dirigida por Quentin Tarantino", pageprops: { wikibase_item: "Q80" + n }, langlinks: [{ lang: "en", title: "Kill Bill: Volume " + n }] }));
const CARTELLS = [1, 2].map((n) => ({ pageid: 90 + n, title: "Kill Bill: Volume " + n, thumbnail: { source: "https://upload.wikimedia.org/wikipedia/en/thumb/a/a1/part" + n + ".jpg/500px-part" + n + ".jpg", width: 500, height: 740 } }));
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
    r.fulfill({ status: 200, contentType: "application/json", headers: CORS, body: JSON.stringify({ query: { pages: PELIS.concat(CARTELLS).filter((x) => q.get("generator") ? PELIS.includes(x) && /duna/i.test(q.get("gsrsearch")) : titols.includes(x.title)) } }) });
  });
  await p.route("https://es.wikipedia.org/w/api.php**", (r) => /kill bill/i.test(new URL(r.request().url()).searchParams.get("gsrsearch") || "") ? r.fulfill({ status: 200, contentType: "application/json", headers: CORS, body: JSON.stringify({ query: { pages: PARTS } }) }) : r.fallback());
  const quieta = () => p.waitForFunction(() => MR.store.estado.guardando === 0 && MR.store.estado.sinSubir === 0);
  const acabada = async () => { await p.waitForFunction(() => !document.querySelector("[data-buscando]") && document.querySelector("[data-aviso-accion]"), null, { timeout: 20000 }); await p.waitForTimeout(150); };
  const avis = () => p.locator(".aviso").last().textContent();
  const nets = async () => { await p.evaluate(() => MR.quitarAvisos()); await p.waitForFunction(() => !document.querySelector(".aviso")); };
  const desb = async (n) => { const d = await c.desbordaments(p); ok("sense desbordaments: " + n, d.length === 0, d.join(" | ")); };
  const es = opcions.idioma === "es";
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(async () => {
    const f = (titulo, mes) => MR.prepararFicha(Object.assign(MR.fichaNueva("series"), { titulo, estado: "terminado", fin: "2024-05-01", nota: 8, opinion: "la meva" }, mes || {}));
    await MR.store.guardarVarias([f("far clar"), f("Dues vegades"), f("Gairebé igual"), f("No hi és"), f("Molt coneguda"), f("Sense imatge"),
      f("Amb gènere", { estado: "en_curso", fin: null, det: { genero: ["Comedia"], plataforma: "Filmin" } }), f("Ja en té", { portada: "https://static.tvmaze.com/9.jpg" })]);
    await new Promise((fet) => setTimeout(fet, 1100));
    await MR.store.guardarVarias([f("L'última tocada", { estado: "en_curso", fin: null, portada: "https://static.tvmaze.com/9.jpg" })]);
    location.hash = "series";
  });

  /* les que estan clares es posen soles, a la mateixa llista */
  await p.waitForSelector("[data-accion='portadas']");
  ok("el botó diu quantes en falten, sense comptar les que ja en tenen", /\(7\)/.test(await p.textContent("[data-accion='portadas']")));
  await desb("llista");
  demanat.length = 0;
  await p.click("[data-accion='portadas']"); await p.waitForSelector("[data-buscando]");
  ok("mentre busca, es diu com va i es pot continuar mirant la llista", /7/.test(await p.textContent("[data-buscando]")) && (await p.locator(".hoja").count()) === 0, await p.textContent("[data-buscando]"));
  await desb("buscant");
  await acabada();
  const estat = (tots) => p.evaluate((tots) => MR.store.activas().filter((f) => (tots || f.portada || f.det.emision) && !["Ja en té", "L'última tocada"].includes(f.titulo)).map((f) => [f.titulo, /tvmaze\.com\/\d+g?\.jpg$/.test(f.portada || ""), f.nota, f.opinion, f.det.genero, f.det.emision, f.det.plataforma || ""].join(":")).sort().join("|"), tots);
  const teu = ":8:la meva:", desat = ["Amb gènere:true" + teu + "Comedia:en_emision:Filmin", "Far Clar:true" + teu + "Drama:finalizada:", "Molt coneguda:true" + teu + "Drama:finalizada:", "Sense imatge:false" + teu + "Drama:finalizada:"].join("|");
  ok("a les clares se'ls posa la portada i el que era buit; el que ja hi havia no canvia, i el títol en minúscules s'escriu bé", (await estat()) === desat, await estat());
  ok("queda apuntat què hi ha posat, com en triar-la a mà", await p.evaluate(() => { const f = MR.store.activas().find((x) => x.titulo === "Amb gènere"); return f.sug.clave === "tv:8" && f.sug.portada === f.portada && JSON.stringify(f.sug.det) === '{"emision":"en_emision"}'; }));
  ok("no s'ha preguntat per la que ja en tenia", !demanat.some((q) => q.startsWith("ja en")), demanat.join());
  ok("en acabar diu què ha fet, quantes n'hi ha per triar i quantes no surten", es ? (await avis()) === "4 fichas completadas · 2 por elegir · 2 sin encontrarVer" : (await avis()) === "4 fitxes completades · 2 per triar · 2 sense trobarMostra", await avis());
  await desb("acabat"); await c.captura(p, "portades-llista-" + nom);

  /* les dubtoses: es toca la bona i ja està desada */
  await p.locator("[data-aviso-accion]").last().click(); await p.waitForSelector("[data-portadas='hoja']"); await p.waitForTimeout(300);
  const dubtes = await p.evaluate(() => [...document.querySelectorAll("[data-duda]")].map((d) => d.dataset.duda + ":" + [...d.querySelectorAll(".cual")].map((x) => x.textContent.trim() + (x.getAttribute("aria-pressed") === "true" ? "*" : "")).join(",")).join("|"));
  ok("de cada dubtosa surten les que poden ser, cap de triada", dubtes === "Dues vegades:1990,2015|Gairebé igual:Gairebé iguals2001" || dubtes === "Gairebé igual:Gairebé iguals2001|Dues vegades:1990,2015", dubtes);
  await desb("full"); await c.captura(p, "portades-" + nom);
  const una = (t) => p.evaluate((x) => { const f = MR.store.activas().find((y) => y.titulo === x); return f && [(/\/(\d+)g?\./.exec(f.portada || "") || ["", ""])[1], f.det.genero, f.nota].join(":"); }, t);
  const cual = (t, i) => p.locator("[data-duda='" + t + "'] .cual").nth(i);
  await cual("Dues vegades", 1).click(); await p.waitForFunction(() => (MR.store.activas().find((f) => f.titulo === "Dues vegades") || {}).portada);
  ok("tocar-ne una la posa, amb les seves dades", (await una("Dues vegades")) === "3:Drama:8" && (await cual("Dues vegades", 1).getAttribute("aria-pressed")) === "true", await una("Dues vegades"));
  await cual("Dues vegades", 0).click(); await p.waitForFunction(() => /\/2g?\./.test(MR.store.activas().find((f) => f.titulo === "Dues vegades").portada));
  ok("tocar l'altra la canvia", (await una("Dues vegades")) === "2:Drama:8" && (await p.locator("[data-duda='Dues vegades'] .cual[aria-pressed='true']").count()) === 1);
  await cual("Dues vegades", 0).click(); await p.waitForFunction(() => !MR.store.activas().find((f) => f.titulo === "Dues vegades").portada);
  ok("i tornar-la a tocar la treu, amb tot el que havia posat", (await una("Dues vegades")) === "::8", await una("Dues vegades"));
  await cual("Gairebé igual", 0).click(); await p.waitForFunction(() => MR.store.activas().some((f) => f.titulo === "Gairebé iguals" && f.portada));
  ok("si el títol tenia una errada, en triar-la s'escriu bé", (await p.textContent("[data-duda='Gairebé igual'] .duda-cab b")) === "Gairebé iguals");

  /* les que no surten: a corregir el títol, i de tornada al full */
  ok("les que no surten es diuen, i també la que hi és però no té imatge", (await p.evaluate(() => [...document.querySelectorAll("[data-corregir]")].map((x) => x.dataset.corregir).sort().join())) === "No hi és,Sense imatge");
  await p.locator("[data-duda='Dues vegades'] [data-accion='ninguna']").click();
  ok("«Cap» la passa amb les que no surten", (await p.locator("[data-corregir='Dues vegades']").count()) === 1 && (await p.locator("[data-duda='Dues vegades']").count()) === 0);
  await p.click("[data-corregir='No hi és']"); await p.waitForSelector("#f-titulo"); await p.fill("#f-titulo", "Tornarà"); await p.waitForSelector("#sug-0, [data-sug='0'], [role='option']");
  await p.locator("[role='option']").first().click(); await p.waitForTimeout(500); await p.click("[data-guardar]"); await p.waitForSelector("[data-portadas='hoja']"); await quieta();
  ok("amb el títol corregit surt, i en desar es torna al full sense ella", (await una("Tornarà")) === ":Drama:8" && await p.evaluate(() => !!MR.store.activas().find((f) => f.titulo === "Tornarà").portada) && (await p.locator("[data-corregir='No hi és'], [data-corregir='Tornarà'], .ficha-cabeza").count()) === 0, await una("Tornarà"));
  await p.waitForTimeout(400); await p.click("[data-accion='portadas-deshacer']"); await p.waitForFunction(() => !MR.store.activas().some((f) => f.titulo === "Amb gènere" && f.portada));
  ok("«Desfés» treu tot el que s'havia posat sol, i no el que has triat tu", (await estat()) === ["Gairebé iguals:true" + teu + "Drama:finalizada:", "Tornarà:false" + teu + "Drama:finalizada:"].join("|") && await p.evaluate(() => MR.store.activas().some((f) => f.titulo === "far clar" && !f.sug)), await estat());
  await p.click("[data-accion='portadas-listo']"); await p.waitForSelector("[data-portadas]", { state: "detached" }); await p.waitForTimeout(400);
  await p.evaluate(() => { location.hash = "inicio"; }); await p.waitForSelector(".carril .tarjeta");
  const enCurs = await p.evaluate(() => [...document.querySelector(".carril").querySelectorAll(".tarjeta")].map((x) => x.textContent));
  ok("a l'inici, el que està en curs segueix en l'ordre en què ho has tocat tu", enCurs.length === 2 && /tocada/.test(enCurs[0]), enCurs.join(" | "));

  /* una que falla no atura les altres */
  await quieta(); caiguda = "far clar"; await p.evaluate(() => { location.hash = "series"; }); await c.recarregar(p); await p.waitForSelector("[data-accion='portadas']");
  await p.click("[data-accion='portadas']"); await acabada();
  ok("si una no contesta, es continua amb les altres i es diu", (await estat()).startsWith("Amb gènere:true") && !(await estat()).includes("Far Clar"), await estat());
  await p.locator("[data-aviso-accion]").last().click(); await p.waitForSelector("[data-quedan='1']");
  caiguda = ""; await p.waitForTimeout(300); await p.click("[data-accion='portadas-seguir']"); await p.waitForSelector("[data-portadas]", { state: "detached" }); await p.waitForFunction(() => MR.store.activas().some((f) => f.titulo === "Far Clar" && f.portada), null, { timeout: 15000 });
  ok("i «Continua cercant» només demana la que faltava", demanat[demanat.length - 1] === "far clar"); await acabada();

  /* mentre hi ha un formulari obert, s'espera; i si la fitxa ha canviat, no s'hi posa res */
  await p.evaluate(async () => { const f = (titulo) => MR.prepararFicha(Object.assign(MR.fichaNueva("series"), { titulo, estado: "terminado", fin: "2020-01-01", nota: null })); const l = await MR.store.guardarVarias([f("Quieta u"), f("Quieta dos")]); MR.completar.quieto = true; MR.completar.buscar(l.map((x) => x.id)); });
  demanat.length = 0; await p.waitForTimeout(900);
  ok("amb un formulari obert no es pregunta res", demanat.length === 0, demanat.join());
  await nets(); await p.evaluate(() => { MR.completar.quieto = false; }); await acabada();
  ok("i en tancar-lo es continua", demanat[0] === "quieta u" && demanat.includes("quieta dos"), demanat.join());
  await p.evaluate(() => MR.store.guardarAjustes({ sugerencias: false })); await quieta();
  ok("amb els suggeriments desactivats, en portar una llista no es pregunta res fora", await p.evaluate(() => MR.traer.faltan(MR.store.activas()).length === 0));
  await p.evaluate(() => MR.store.guardarAjustes({ sugerencias: true })); await quieta();
  ok("i tornant-los a activar, sí", await p.evaluate(() => MR.traer.faltan(MR.store.activas()).length > 0));

  /* el títol: com l'escriu la font, si només el vas picar de pressa; una errada, només si l'has triat tu */
  const titols = [["breaking bad", "Breaking Bad", "Breaking Bad"], ["Spider man", "Spider-Man", "Spider-Man"], ["Parasitos", "Parásitos", "Parásitos"], ["Élite", "Elite", "Élite"], ["La Casa de Papel", "La casa de papel", "La Casa de Papel"], ["nana", "NANA", "nana"], ["Dune", "Dune: Part Two", "Dune"], ["Breking bat", "Breaking Bad", "Breking bat"],
    ["Breking bat", "Breaking Bad", "Breaking Bad", true], ["Rocky 2", "Rocky 3", "Rocky 2", true], ["El padrino", "The Godfather", "El padrino", true], ["Shogun", "Shōgun", "Shōgun", true]];
  const escrits = await p.evaluate((l) => l.map(([meu, seu, , triat]) => MR.sugerencias.rellenar(MR.prepararFicha(Object.assign(MR.fichaNueva("series"), { titulo: meu })), { clave: "x:1", fuente: "x", titulo: seu, det: {} }, null, {}, triat).ficha.titulo), titols);
  ok("el títol s'escriu com a la font només si el teu anava de qualsevol manera", titols.every((x, i) => x[2] === escrits[i]), escrits.join(" | "));

  /* dues pel·lícules que es diuen igual: cadascuna amb la seva, per l'any */
  await nets(); await p.evaluate(async () => { const f = (estreno) => MR.prepararFicha(Object.assign(MR.fichaNueva("peliculas"), { titulo: "Duna provada", det: { estreno } })); await MR.store.guardarVarias([f(1984), f(2021)]); location.hash = "peliculas"; });
  await p.waitForSelector("[data-accion='portadas']"); await p.click("[data-accion='portadas']"); await acabada();
  const pelis = await p.evaluate(() => MR.store.activas().filter((f) => f.categoria === "peliculas").map((f) => [f.det.estreno, f.det.director, f.det.genero, (/\d{4}/.exec(f.portada) || [""])[0]].join(":")).sort().join("|"));
  ok("amb l'any a la fitxa se sap quina és: cadascuna rep el seu cartell, la direcció i el gènere", pelis === "1984:David Vell:Ciencia ficción:1984|2021:Dina Nova:Ciencia ficción:2021", pelis);
  await quieta(); await p.locator("[data-aviso-accion]").last().click(); await p.waitForFunction(() => !MR.store.activas().some((f) => f.categoria === "peliculas" && f.portada));
  ok("si tot era clar, l'avís mateix ho desfà", true); await nets();

  /* un llibre: si no contesta una de les dues fonts, no es dona per no trobat */
  let muda = true;
  await p.route("https://openlibrary.org/**", (r) => r.fulfill(muda ? { status: 500, headers: CORS, body: "" } : { status: 200, contentType: "application/json", headers: CORS, body: JSON.stringify({ docs: [LLIBRE] }) }));
  await p.evaluate(async () => { await MR.store.guardarVarias([MR.prepararFicha(Object.assign(MR.fichaNueva("libros"), { titulo: "Llibre provat", estado: "en_curso", fin: null, det: { voy: { n: 400, u: "pagina" } } }))]); location.hash = "libros"; });
  await p.waitForSelector("[data-accion='portadas']"); await p.click("[data-accion='portadas']"); await acabada();
  ok("si una de les fonts no contesta, no diu que no hi és", /Han de/.test(await avis()) && /1/.test(await avis()), await avis());
  muda = false; await p.locator("[data-aviso-accion]").last().click(); await p.waitForFunction(() => MR.store.activas().some((x) => x.categoria === "libros" && x.portada), null, { timeout: 15000 });
  const llibre = await p.evaluate(() => { const f = MR.store.activas().find((x) => x.categoria === "libros"); return JSON.stringify([f.det.autor, f.det.genero, f.det.voy.n, f.det.paginas || null, !!f.portada]); });
  ok("i quan contesta arriba amb l'autor; les pàgines no, si ja en portes més", llibre === '["Anna Autora",["Fantasía"],400,null,true]', llibre);
  await acabada(); await nets();

  /* una sèrie apuntada amb el nom que té aquí: la font només la coneix pel de fora (js/famosas.js) */
  await p.evaluate(async () => { const l = await MR.store.guardarVarias([MR.prepararFicha(Object.assign(MR.fichaNueva("series"), { titulo: "El juego del calamar", estado: "terminado", fin: "2022-01-01" }))]); MR.completar.buscar(l.map((x) => x.id)); });
  await p.waitForFunction(() => MR.store.activas().some((f) => f.titulo === "El juego del calamar" && f.portada), null, { timeout: 15000 }).catch(() => {});
  const calamar = await p.evaluate(() => { const f = MR.store.activas().find((x) => /calamar/i.test(x.titulo)); return [f.titulo, /tvmaze\.com\/12g?\.jpg$/.test(f.portada || ""), f.det.emision].join(":"); });
  ok("una sèrie apuntada amb el nom d'aquí rep la portada de la que allà es diu d'una altra manera, i conserva el nom", calamar === "El juego del calamar:true:finalizada", calamar);
  await acabada(); await nets();

  /* una segona part apuntada com es diu (js/sagas.js): la portada és la seva, i no la de la primera */
  await p.evaluate(async () => { const l = await MR.store.guardarVarias([MR.prepararFicha(Object.assign(MR.fichaNueva("peliculas"), { titulo: "Kill Bill 2", estado: "terminado", fin: "2022-01-01" }))]); MR.completar.buscar(l.map((x) => x.id)); });
  await p.waitForFunction(() => MR.store.activas().some((f) => f.titulo === "Kill Bill 2" && f.portada), null, { timeout: 15000 }).catch(() => {});
  const segona = await p.evaluate(() => { const f = MR.store.activas().find((x) => /^Kill Bill/.test(x.titulo)); return [f.titulo, f.det.estreno, f.det.director, (/part\d/.exec(f.portada) || [])[0]].join(":"); });
  ok("una segona part apuntada com es diu («Kill Bill 2») rep la portada i les dades de «Kill Bill: Volumen 2», i conserva el nom", segona === "Kill Bill 2:2004:Quentin Tarantino:part2", segona);
  await acabada(); await nets();

  /* un títol de dues lletres, si és el d'una sèrie coneguda («24»), també es busca; dues lletres qualssevol, no */
  await p.evaluate(async () => { const f = (titulo) => MR.prepararFicha(Object.assign(MR.fichaNueva("series"), { titulo, estado: "terminado", fin: "2022-01-01" })); const l = await MR.store.guardarVarias([f("24"), f("Zq")]); MR.completar.buscar(l.map((x) => x.id)); });
  await p.waitForFunction(() => MR.store.activas().some((f) => f.titulo === "24" && f.portada), null, { timeout: 15000 }).catch(() => {});
  const curta = await p.evaluate(() => MR.store.activas().filter((f) => /^(24|Zq)$/.test(f.titulo)).map((f) => f.titulo + ":" + /tvmaze\.com\/14g?\.jpg$/.test(f.portada || "")).sort().join());
  ok("una sèrie coneguda de títol molt curt («24») també rep la portada sola; dues lletres qualssevol, no", curta === "24:true,Zq:false", curta);
  await acabada(); await nets();

  /* la font deixa de contestar a mitges */
  await p.evaluate(async () => { const f = (titulo) => MR.prepararFicha(Object.assign(MR.fichaNueva("series"), { titulo, estado: "terminado", fin: "2020-01-01" })); await MR.store.guardarVarias([f("Nova u"), f("Nova dos"), f("Nova tres"), f("Nova quatre")]); location.hash = "series"; });
  falla = true; await p.waitForSelector("[data-accion='portadas']"); await p.waitForTimeout(300);
  await p.click("[data-accion='portadas']"); await acabada();
  ok("si deixen de contestar, es para, es diu i es pot continuar després", (await p.locator("[data-buscando]").count()) === 0 && /Mostra|Ver|cercant|buscando/.test(await avis()), await avis());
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
