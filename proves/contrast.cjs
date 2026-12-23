/* Que tots els textos es llegeixin bé: contrast de 4,5 a 1 (3 a 1 els grans), en clar i en fosc, a mida de mòbil i d'ordinador.
   No mira les portades tipogràfiques ni el que està desactivat. Fitxes d'exemple. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";

/* els textos que es veuen i no arriben al mínim: «classe contrast text» */
const fluixos = (p) => p.evaluate(() => {
  const pinzell = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const color = (s) => { pinzell.clearRect(0, 0, 1, 1); pinzell.fillStyle = s; pinzell.fillRect(0, 0, 1, 1); const d = pinzell.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const sobre = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const llum = (k) => { const a = k.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; };
  const mals = new Map(); let mirats = 0;
  document.querySelectorAll("body *").forEach((e) => {
    const mostra = e.placeholder && !e.value ? "::placeholder" : null;   /* el text d'ajuda d'un camp buit */
    if (!(mostra || Array.from(e.childNodes).some((n) => n.nodeType === 3 && n.data.trim())) || !e.getClientRects().length || e.closest(".portada, :disabled, .solo-lector, option, svg")) return;
    const estil = getComputedStyle(e), capes = [];
    if (estil.visibility === "hidden") return;
    for (let q = e; q; q = q.parentElement) { const k = color(getComputedStyle(q).backgroundColor); if (k[3] > 0) capes.push(k); if (k[3] === 1) break; }
    const fons = capes.reverse().reduce((a, k) => sobre(k, a), [255, 255, 255, 1]);
    const a = llum(sobre(color(getComputedStyle(e, mostra).color), fons)), b = llum(fons), r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const mida = parseFloat(estil.fontSize), gran = mida >= 24 || (mida >= 18.66 && Number(estil.fontWeight) >= 700);
    mirats++;
    if (r < (gran ? 3 : 4.5)) { const nom = (e.getAttribute("class") || e.tagName); if (!mals.has(nom)) mals.set(nom, nom + " " + r.toFixed(2) + " «" + (e.textContent.trim() || e.placeholder || "").slice(0, 24) + "»"); }
  });
  return { mirats, mals: Array.from(mals.values()) };
});

async function recorregut(navegador, nom, mida, opcions) {
  console.log("\n== contrast · " + nom + " " + mida.width + "x" + mida.height);
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina;
  p.setDefaultTimeout(10000);
  const mira = async (que) => { await p.waitForTimeout(350); const r = await fluixos(p); ok(que + ": tots els textos es llegeixen bé", r.mirats > 3 && r.mals.length === 0, r.mirats + " textos" + (r.mals.length ? ": " + r.mals.slice(0, 8).join(" | ") : "")); };
  await p.goto(c.WEB); await p.waitForSelector("input[type='password']"); await mira("entrada");
  await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(() => MR.store.cargarEjemplos()); await p.waitForFunction(() => MR.store.activas().length > 10);
  /* a la línia temporal, una barra i un punt de cada categoria, aquest any */
  await p.evaluate(() => Promise.all(MR.CATEGORIAS.map((k, i) => MR.store.guardar(MR.prepararFicha(Object.assign(MR.fichaNueva(k.id), { titulo: "Barra " + k.id, inicio: MR.hoy().slice(0, 4) + "-01-02", fin: MR.hoy().slice(0, 4) + "-01-25", nota: 7 }))))));
  for (const h of ["inicio", "fichas", "pendientes", "tiempo", "resumen", "ajustes", "papelera"]) {
    await p.evaluate((x) => { location.hash = x; }, h);
    if (h === "ajustes") { await p.waitForSelector("[data-panel='datos']"); await p.evaluate(() => document.querySelectorAll("details").forEach((d) => { d.open = true; })); }
    await mira(h);
    if (h === "tiempo") { await p.click("[data-vista-tiempo='lista']"); await p.waitForSelector(".lt-listado .lt-item"); await mira("línia temporal, en llista"); }
  }
  await p.evaluate(() => { location.hash = "fichas"; }); await p.waitForSelector(".tarjeta");
  await p.click("[data-vista='tabla']"); await p.click("[data-filtros]"); await mira("taula i filtres");
  await p.click("[data-vista='rejilla']"); await p.locator(".tarjeta").first().click(); await p.waitForSelector(".hoja"); await mira("fitxa oberta");
  await p.keyboard.press("Escape"); await p.waitForSelector(".hoja", { state: "detached" }); await p.waitForTimeout(300);
  await p.evaluate(() => (Array.from(document.querySelectorAll(".nav-mas, .lateral .boton")).find((x) => x.offsetParent)).click()); await p.waitForSelector("#f-titulo");
  const formulari = [];
  for (let i = 0; i < 8; i++) { await p.locator(".cat-opcion").nth(i).click(); await p.waitForTimeout(60); formulari.push(...(await fluixos(p)).mals); }
  ok("formulari, amb cada categoria triada: tots els textos es llegeixen bé", formulari.length === 0, Array.from(new Set(formulari)).slice(0, 8).join(" | "));
  await c.captura(p, "contrast-" + nom);
  ok("sense errors a la consola", D.errors.filter((e) => !/Failed to load resource/.test(e)).length === 0, D.errors.slice(0, 3).join(" || "));
  await D.ctx.close();
}
(async () => {
  const navegador = await c.chromium.launch();
  await recorregut(navegador, "mobil", c.MOBIL, { tema: "light" });
  await recorregut(navegador, "ordinador", c.ORDINADOR, { tema: "light" });
  await recorregut(navegador, "mobil-fosc", c.MOBIL, { tema: "dark", idioma: "es" });
  await recorregut(navegador, "ordinador-fosc", c.ORDINADOR, { tema: "dark" });
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
