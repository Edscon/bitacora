/* Les etiquetes i les persones d'una fitxa porten a la llista amb totes les seves. Dades inventades.
   A mida de mòbil i d'ordinador, i en fosc i castellà. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";

async function recorregut(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  const es = opcions.idioma === "es";
  console.log("\n== etiquetes · " + nom + " " + mida.width + "x" + mida.height);
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina;
  p.setDefaultTimeout(10000);
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(async () => {
    MR.faltan = new Set();
    const posa = (o) => MR.store.guardar(MR.prepararFicha(Object.assign(MR.fichaNueva(o.categoria), { fin: "2024-05-01" }, o)));
    await Promise.all([
      posa({ categoria: "peliculas", titulo: "Peli amb la Laura", con: ["Laura", "Pol"], etiquetas: ["clàssic"], nota: 9 }),
      posa({ categoria: "comer", titulo: "Sopar amb la Laura", con: ["laura"], nota: 6 }),
      posa({ categoria: "libros", titulo: "Llibre clàssic", etiquetas: ["Clàssic"] }),
      posa({ categoria: "libros", titulo: "Llibre sol" })
    ]);
    location.hash = "peliculas";
  });
  const obre = async (t) => { await p.click(".tarjeta[aria-label^='" + t + "']"); await p.waitForSelector(".hoja .ficha-cabeza"); };
  const titols = () => p.evaluate(() => Array.from(document.querySelectorAll(".tarjeta")).map((x) => MR.store.activas().filter((f) => x.getAttribute("aria-label").startsWith(f.titulo))[0].titulo).sort().join("|"));
  const espera = (n) => p.waitForFunction((x) => !document.querySelector(".hoja") && location.hash === "#fichas" && document.querySelectorAll(".tarjeta").length === x, n);
  await obre("Peli amb la Laura");
  ok("les persones i les etiquetes són botons amb nom", (await p.getAttribute(".hoja [data-persona='Laura']", "aria-label")) === (es ? "Ver las fichas con Laura" : "Mostra les fitxes amb Laura") && (await p.locator(".hoja [data-etiqueta]").count()) === 1);
  await p.locator(".hoja [data-etiqueta]").scrollIntoViewIfNeeded();
  ok("sense desbordaments a la fitxa", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.click(".hoja [data-persona='Laura']"); await espera(2);
  ok("prémer una persona ensenya totes les seves, de qualsevol categoria", (await titols()) === "Peli amb la Laura|Sopar amb la Laura", await titols());
  const banda = () => p.textContent("[data-filtro-puesto] [data-quitar-filtro]");
  ok("i diu què s'està veient", (await banda()) === (es ? "Con quién: Laura" : "Amb qui: Laura"), await banda());
  ok("sense desbordaments a la llista", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await c.captura(p, "etiquetes-" + nom + "-01-persona");
  /* ja a la llista de totes: canvia de filtre sense sortir-ne */
  await obre("Peli amb la Laura"); await p.click(".hoja [data-etiqueta]");
  await p.waitForFunction(() => /: clàssic$/.test((document.querySelector("[data-filtro-puesto] [data-quitar-filtro]") || {}).textContent || "")); await espera(2);
  ok("una etiqueta, també des de la mateixa llista, i substitueix el filtre d'abans", (await titols()) === "Llibre clàssic|Peli amb la Laura", await titols());
  await p.click("[data-quitar-filtro='etiqueta']"); await espera(4);
  ok("tocar el filtre posat el treu", (await p.locator("[data-filtro-puesto]").count()) === 0);
  /* des d'una categoria, enrere hi torna */
  await p.evaluate(() => { location.hash = "sitios-de-comer"; }); await p.waitForFunction(() => document.querySelectorAll(".tarjeta").length === 1);
  await obre("Sopar"); await p.click(".hoja [data-persona]"); await espera(2);
  await p.waitForTimeout(400); await p.goBack();
  await p.waitForFunction(() => location.hash === "#sitios-de-comer").then(() => ok("el botó d'enrere torna on era", true), () => ok("el botó d'enrere torna on era", false));
  await p.evaluate(() => { location.hash = "fichas"; });
  /* amb una repetició a mig escriure, ho pregunta */
  await p.waitForFunction(() => document.querySelector(".tarjeta[aria-label^='Peli']")); await obre("Peli amb la Laura");
  await p.click("[data-accion='repetir']"); await p.fill("[data-bloque='vez'] textarea", "a mitges");
  await p.click(".hoja [data-persona='Pol']"); await p.waitForSelector("[role='alertdialog'], .dialogo");
  await p.getByRole("button", { name: es ? "Seguir editando" : "Continua editant" }).click();
  ok("si hi ha una repetició a mig escriure, no es perd sense preguntar", (await p.inputValue("[data-bloque='vez'] textarea")) === "a mitges");
  /* al formulari, les que més es fan servir són a un toc, i en escriure només queden les que casen */
  await p.keyboard.press("Escape"); await p.getByRole("button", { name: es ? "Descartar" : "Descarta", exact: true }).click(); await p.waitForFunction(() => !document.querySelector(".hoja"));
  await p.evaluate(async () => { const posa = (t, e) => MR.store.guardar(MR.prepararFicha(Object.assign(MR.fichaNueva("libros"), { titulo: t, etiquetas: e, fin: "2020-01-01" })));
    for (let i = 0; i < 9; i++) await posa("Usada " + i, i < 1 ? ["zeta", "abans"] : ["zeta", "fantasía", "fantasia"]); });
  await p.evaluate(() => { location.hash = "fichas"; }); await p.waitForSelector(".tarjeta"); await p.evaluate(() => document.activeElement.blur()); await p.keyboard.press("n"); await p.waitForSelector("#f-titulo"); await p.click("[data-cat='libros']");
  if (!(await p.locator("details.plegable[open]").count())) await p.click("details.plegable > summary");
  const aMa = () => p.evaluate(() => Array.from(document.querySelector("#f-etiquetas").closest(".campo").querySelectorAll("[data-usada]")).map((e) => e.dataset.usada));
  const primeres = await aMa();
  ok("les etiquetes que més es fan servir, primer i no més de cinc", primeres[0] === "zeta" && primeres.length <= 5, primeres.join());
  ok("les que repeteixen un gènere no s'ofereixen: ja es tria més amunt", !primeres.some((x) => /^fantas/.test(x)), primeres.join());
  const ordre = () => p.evaluate(() => document.querySelector("#f-nota").getBoundingClientRect().top - (document.querySelector("#f-inicio") || document.querySelector("#f-fin")).getBoundingClientRect().top);
  await p.setViewportSize({ width: 320, height: 640 }); await p.click("[data-estado='en_curso']");
  const surten = await p.evaluate(() => Array.from(document.querySelectorAll("[data-veredicto]")).filter((b) => { const r = document.createRange(); r.selectNodeContents(b); const t = r.getBoundingClientRect(), q = b.getBoundingClientRect(); return t.left < q.left || t.right > q.right; }).length);
  ok("a 320 punts, els veredictes caben dins del seu botó", surten === 0, String(surten)); await p.setViewportSize(mida);
  await p.click("[data-estado='en_curso']"); const encetat = await ordre(); await p.click("[data-estado='terminado']"); const acabat = await ordre();
  ok("d'una cosa en curs, primer la data i després la nota; d'una acabada, al revés", encetat > 0 && acabat < 0, encetat + " / " + acabat);
  await p.click("[data-cat='comer']"); const alBar = await aMa(); await p.click("[data-cat='libros']");
  ok("i només les d'aquella categoria: en un lloc per menjar, les dels llibres no hi surten", !alBar.includes("zeta"), alBar.join());
  await p.click("[data-favorito]"); ok("la preferida es marca a dalt, com a la fitxa", (await p.getAttribute(".hoja-cab [data-favorito]", "aria-pressed")) === "true"); await p.click("[data-favorito]");
  await p.fill("#f-etiquetas", "fantas"); ok("però si les escrius, hi són", (await aMa()).join() === "fantasía" || (await aMa()).length === 2, (await aMa()).join());
  await p.fill("#f-etiquetas", "aba"); const casen = await aMa();
  ok("en escriure, només les que casen", casen.length >= 1 && casen.every((x) => x.includes("aba")), casen.join());
  await p.click("[data-usada='abans']");
  const posades = await p.evaluate(() => Array.from(document.querySelector("#f-etiquetas").closest(".chips").querySelectorAll(".chip")).map((e) => e.textContent));
  ok("un toc la posa, i no deixa el que hi havia a mig escriure", posades.join() === "abans" && (await p.inputValue("#f-etiquetas")) === "" && !(await aMa()).includes("abans"), posades.join());
  await c.captura(p, "etiquetes-" + nom + "-a-un-toc");
  const falten = await p.evaluate(() => Array.from(MR.faltan));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 5).join(" | "));
  const errors = D.errors.filter((e) => !/Failed to load resource/.test(e));
  ok("sense errors a la consola", errors.length === 0, errors.slice(0, 4).join(" || "));
  await D.ctx.close();
}
(async () => {
  const navegador = await c.chromium.launch();
  await recorregut(navegador, "mobil", c.MOBIL);
  await recorregut(navegador, "ordinador", c.ORDINADOR);
  await recorregut(navegador, "mobil-fosc-castella", c.MOBIL, { tema: "dark", idioma: "es" });
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
