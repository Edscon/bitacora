/* Recuperar una còpia gran i buidar una paperera gran.
   Una còpia de centenars de fitxes: de l'una en una, les últimes es donaven per fallides i no es podia desar res més. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";
/* Els identificadors del que hi ha de debò al servidor, pàgina a pàgina. */
async function alServidor(uid, coleccio) {
  let ids = [], seguent = "";
  do {
    const r = await c.peticio(c.FIRESTORE + "/v1/projects/" + c.PROJECTE + "/databases/(default)/documents/usuarios/" + uid + "/" + coleccio + "?pageSize=300&pageToken=" + seguent, { headers: { Authorization: "Bearer owner" } });
    ids = ids.concat((r.documents || []).map((d) => d.name.split("/").pop())); seguent = r.nextPageToken || "";
  } while (seguent);
  return ids;
}

async function copiaGran(navegador, mida, opcions) {
  const es = opcions && opcions.idioma === "es";
  console.log("\n== còpia gran · " + mida.width + "x" + mida.height);
  await c.netejar();
  const { uid } = await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina;
  p.setDefaultTimeout(60000);
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  const N = 520;
  const copia = await p.evaluate((n) => {
    const fichas = [], ara = Date.now() - 1000, img = "data:image/png;base64," + "A".repeat(400);
    for (let i = 0; i < n; i++) fichas.push(Object.assign(MR.prepararFicha(Object.assign(MR.fichaNueva("libros"), { titulo: "Llibre " + i, fin: "2024-01-01" })),
      { id: "gran" + i, v: MR.VERSION_ESQUEMA, creado: ara, modificado: ara, portada: i < 2 ? "p_compartida" : i === 2 ? "p_sola" : null }, i >= 1 ? { borrado: ara } : {}));
    return JSON.stringify({ app: "bitacola", formato: 1, fichas, portadas: { p_compartida: img, p_sola: img } });
  }, N);
  await p.evaluate(() => { location.hash = "ajustes"; }); await p.waitForSelector("[data-archivo-copia]", { state: "attached" });
  await p.setInputFiles("[data-archivo-copia]", { name: "copia.json", mimeType: "application/json", buffer: Buffer.from(copia) });
  await p.waitForFunction(() => /\d+ de 5\d\d/.test(document.querySelector("[data-accion='importar-copia']").textContent));
  ok("mentre puja, el botó diu per on va", new RegExp((es ? "Importando… " : "S'està important… ") + "\\d+ de " + N).test(await p.textContent("[data-accion='importar-copia']")), await p.textContent("[data-accion='importar-copia']"));
  await p.locator("[data-accion='importar-copia']").scrollIntoViewIfNeeded();
  ok("sense desbordaments mentre puja", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await c.captura(p, "copia-gran-" + mida.width);
  const avis = await p.waitForFunction((n) => { const x = document.body.innerText.match(new RegExp("(Copia importada|Còpia importada)[^\\n]*")); return x && x[0].includes(String(n)) && x[0]; }, N).then((x) => x.jsonValue(), (e) => String(e.message).slice(0, 80));
  ok("una còpia de " + N + " fitxes entra sencera", /importada/.test(avis), avis);
  await p.waitForFunction(() => MR.store.estado.sinSubir === 0);
  ok("i totes són al servidor, amb les portades", (await alServidor(uid, "fichas")).length === N && (await alServidor(uid, "portadas")).length === 2, (await alServidor(uid, "fichas")).length + " fitxes");
  ok("tornar-la a importar no canvia res", (await p.evaluate(async (x) => JSON.stringify(await MR.store.importar(JSON.parse(x))), copia)) === JSON.stringify({ nuevas: 0, actualizadas: 0, iguales: N, descartadas: 0 }));
  await p.evaluate(() => MR.store.eliminarVarias(Array.from(MR.store.estado.fichas.values()).filter((f) => f.borrado).map((f) => f.id)));
  await p.waitForFunction(() => MR.store.estado.sinSubir === 0);
  const queden = await alServidor(uid, "fichas"), fotos = await alServidor(uid, "portadas");
  ok("buidar una paperera de centenars la buida del tot", queden.length === 1 && (await p.evaluate(() => MR.store.estado.fichas.size)) === 1, queden.length + " fitxes");
  ok("la portada que encara fa servir una fitxa es queda; l'altra marxa", fotos.length === 1, fotos.length + " portades");
  await c.posarRegles(c.REGLES_TANCADES);
  const fall = await p.evaluate(async (x) => { const q = JSON.parse(x); q.fichas = q.fichas.slice(100, 220).map((f) => Object.assign(f, { id: "no" + f.id })); try { await MR.store.importar(q); return "cap error"; } catch (e) { return e.mensaje; } }, copia);
  await c.posarRegles(c.REGLES);
  await p.waitForFunction(() => MR.store.estado.sinSubir === 0);
  ok("si el servidor no ho accepta, ho diu i no en deixa a mitges", /no se duplicará|no es duplicarà/.test(fall) && (await p.evaluate(() => MR.store.estado.fichas.size)) === 1, fall + " · " + (await p.evaluate(() => MR.store.estado.fichas.size)));
  /* una llista llarga surt de seguida: primer la primera pantalla i, en baixar, la resta */
  await p.evaluate(async (x) => { const q = JSON.parse(x); q.portadas = {}; q.fichas = q.fichas.slice(300, 390).map((f) => Object.assign(f, { id: "ll" + f.id, borrado: null, portada: null })); await MR.store.importar(q); location.hash = "fichas"; }, copia);
  await p.waitForSelector(".rejilla .tarjeta"); await p.waitForTimeout(300);
  const targetes = () => p.locator(".rejilla .tarjeta").count(), omple = await p.evaluate(() => document.querySelector(".rejilla").getBoundingClientRect().bottom > innerHeight);
  const primer = await targetes();
  ok("d'una llista de 91 fitxes, primer se'n pinten poques, però omplen la pantalla", primer < 91 && omple, primer + " targetes");
  await p.waitForFunction(() => { const e = document.getElementById("principal"); e.scrollTop = e.scrollHeight; return document.querySelectorAll(".rejilla .tarjeta").length === 91; }, null, { polling: 100, timeout: 8000 }).catch(() => {});
  ok("i en baixar hi surten totes", (await targetes()) === 91, (await targetes()) + " targetes");
  const falten = await p.evaluate(() => Array.from(MR.faltan || []));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 5).join(" | "));
  await D.ctx.close();
}

(async () => {
  const navegador = await c.chromium.launch();
  await copiaGran(navegador, c.MOBIL, { tema: "dark", idioma: "es" });
  await copiaGran(navegador, c.ORDINADOR);
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
