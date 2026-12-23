/* Buscar de cop les portades que falten: què es demana, què surt marcat, què es desa i desfer-ho. TVmaze simulat, amb
   sèries inventades. A mida de mòbil, i d'ordinador en fosc i castellà. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1", CORS = { "access-control-allow-origin": "*", "access-control-expose-headers": "Retry-After" };
const show = (id, name, any) => ({ show: { id, name, weight: 50, premiered: any + "-01-01", image: { medium: "https://static.tvmaze.com/" + id + ".jpg", original: "https://static.tvmaze.com/" + id + "g.jpg" } } });
const TV = { "far clar": [show(1, "Far clar", 2020)], "dues vegades": [show(2, "Dues vegades", 1990), show(3, "Dues vegades", 2015)], "gairebe igual": [show(4, "Gairebé iguals", 2001)], "tornara": [show(5, "Tornarà", 2011)] };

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
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(async () => {
    const f = (titulo, mes) => MR.prepararFicha(Object.assign(MR.fichaNueva("series"), { titulo, estado: "terminado", fin: "2024-05-01", nota: 8, opinion: "la meva" }, mes || {}));
    await MR.store.guardarVarias([f("Far clar"), f("Dues vegades"), f("Gairebé igual"), f("No hi és"), f("Ja en té", { portada: "https://static.tvmaze.com/9.jpg" })]);
    location.hash = "series";
  });
  await p.waitForSelector("[data-accion='portadas']");
  ok("el botó diu quantes en falten, sense comptar les que ja en tenen", /\(4\)/.test(await p.textContent("[data-accion='portadas']")));
  ok("sense desbordaments a la llista", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  demanat.length = 0;
  await p.click("[data-accion='portadas']"); await p.waitForSelector("[data-portadas='hecha']", { timeout: 15000 });
  const surt = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll("[data-de]")].map((x) => [x.dataset.de, x.querySelector(".elegir-marca").getAttribute("aria-pressed") + "|" + x.querySelector(".fila-sub").textContent])));
  ok("surten marcades només les que es diuen igual i són úniques", /^true/.test(surt["Far clar"]) && /^false/.test(surt["Dues vegades"]) && /^false\|Gairebé iguals/.test(surt["Gairebé igual"]) && Object.keys(surt).length === 3, JSON.stringify(surt));
  ok("la que no es troba es diu, i no s'ha preguntat per la que ja en tenia", (await p.textContent("[data-nada]")).includes("No hi és") && !demanat.some((q) => q.startsWith("ja en")), demanat.join());
  const d = await c.desbordaments(p); ok("sense desbordaments al full", d.length === 0, d.join(" | "));
  await c.captura(p, "portades-" + nom);
  await p.click("[data-de='Gairebé igual'] .elegir-marca");
  await p.click("[data-accion='portadas-guardar']"); await p.waitForSelector("[data-portadas]", { state: "detached" });
  const estat = () => p.evaluate(() => MR.store.activas().filter((f) => f.portada && f.titulo !== "Ja en té").map((f) => f.titulo + ":" + (/tvmaze\.com\/\d+g?\.jpg$/.test(f.portada)) + ":" + f.nota + ":" + f.opinion).sort().join("|"));
  ok("es desen només les marcades, i la resta de la fitxa no canvia", (await estat()) === "Far clar:true:8:la meva|Gairebé igual:true:8:la meva", await estat());
  await p.waitForFunction(() => MR.store.estado.guardando === 0 && MR.store.estado.sinSubir === 0);
  await p.locator("[data-aviso-accion]").last().click(); await p.waitForFunction(() => MR.store.activas().filter((f) => f.portada).length === 1);
  ok("«Desfés» les treu", (await estat()) === "");

  /* una que falla no atura les altres */
  await p.waitForFunction(() => MR.store.estado.guardando === 0 && MR.store.estado.sinSubir === 0);
  caiguda = "far clar"; await p.reload(); await p.waitForSelector("[data-accion='portadas']");
  await p.click("[data-accion='portadas']"); await p.waitForSelector("[data-portadas='parada']", { timeout: 15000 });
  ok("si en falla una, es continua amb les altres", (await p.locator("[data-de]").count()) === 2 && (await p.locator("[data-nada]").count()) === 1, await p.locator("[data-de]").count());
  caiguda = ""; await p.click("[data-accion='portadas-seguir']"); await p.waitForSelector("[data-portadas='hecha']", { timeout: 15000 });
  ok("i «Continua cercant» només demana la que faltava", (await p.locator("[data-de]").count()) === 3);
  ok("la marca de triada es veu", (await p.locator("[data-de='Far clar'] .marca-elegir svg").count()) === 1);
  await p.keyboard.press("Escape"); await p.waitForSelector("[data-portadas]", { state: "detached" }); await p.waitForTimeout(500);

  /* la font deixa de contestar a mitges */
  await p.evaluate(() => MR.store.guardar(MR.prepararFicha(Object.assign(MR.fichaNueva("series"), { titulo: "Tornarà", estado: "terminado", fin: "2020-01-01" }))));
  await p.waitForFunction(() => /\(5\)/.test(document.querySelector("[data-accion='portadas']").textContent));
  falla = true; await p.waitForTimeout(400);
  await p.click("[data-accion='portadas']"); await p.waitForSelector("[data-portadas='parada']", { timeout: 15000 });
  ok("si deixen de contestar, es para i el que s'ha trobat es pot desar", (await p.locator("[data-de='Far clar']").count()) === 1 && await p.isEnabled("[data-accion='portadas-guardar']") && (await p.locator("[data-de='Tornarà']").count()) === 0);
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
