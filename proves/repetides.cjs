/* Fitxes repetides: es troben soles, s'ajunten sense perdre res, es pot desfer i es pot dir que són diferents. A mida de
   mòbil, i d'ordinador en fosc i castellà. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";
async function recorregut(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  console.log("\n== repetides · " + nom);
  await c.netejar(); await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina;
  const mirar = async (n) => { const x = await c.desbordaments(p); ok("sense desbordaments: " + n, x.length === 0, x.join(" | ")); await c.captura(p, "repetides-" + n + "-" + nom); };
  const quieta = async () => { await p.waitForFunction(() => MR.store.estado.guardando === 0 && MR.store.estado.sinSubir === 0); await p.waitForTimeout(300); };
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU); await p.waitForSelector("[data-accion='traer-de']");
  await p.evaluate(async () => {
    const f = (categoria, titulo, estado, mes) => MR.prepararFicha(Object.assign(MR.fichaNueva(categoria), { titulo, estado, inicio: null, fin: null }, mes));
    await MR.store.guardarVarias([
      f("peliculas", "El viaje de Chihiro", "terminado", { fin: "2020-05-01", nota: 9, opinion: "La primera", etiquetas: ["anime"], portada: "https://covers.example/a.jpg" }),
      f("peliculas", "Spirited Away", "terminado", { fin: "2024-06-02", nota: 10, opinion: "Encara millor", etiquetas: ["ghibli"], favorito: true, det: { estreno: 2001 } }),
      f("peliculas", "Dune", "terminado", { fin: "2021-10-01", det: { estreno: 2021 } }), f("peliculas", "Dune", "terminado", { fin: "2021-11-01", det: { estreno: 1984 } }),
      f("videojuegos", "Hades", "pendiente", {}), f("videojuegos", "HADES™", "en_curso", { det: { horas: 12, plataforma: "PC" } }),
      f("libros", "Poemes", "terminado", { det: { autor: "Anna Provada" } }), f("libros", "Poemes", "terminado", { det: { autor: "Joan Altre" } }),
      f("comer", "La Taverna", "terminado", { fin: "2023-01-01", nota: 7, opinion: "Bé" }), f("comer", "La taverna", "terminado", { fin: "2023-01-01", nota: 8, opinion: "Molt bé" }),
      f("viajes", "París", "terminado", { fin: "2019-01-01" }), f("viajes", "París", "terminado", { fin: "2022-01-01" })
    ].filter((x) => MR.entendida(x)));
  });
  await quieta(); await p.waitForSelector("[data-banda-repetidas]");
  ok("troba les repetides, també amb l'altre nom; ni un altre any, ni un altre autor, ni els viatges", (await p.getAttribute("[data-banda-repetidas]", "data-banda-repetidas")) === "3", await p.evaluate(() => MR.repetidas(MR.store.activas()).map((g) => g[0].titulo).join()));
  const altres = await p.evaluate(() => {
    const f = (categoria, titulo, det) => MR.prepararFicha(Object.assign(MR.fichaNueva(categoria), { titulo, estado: "terminado", det: det || {} }));
    const r = (...l) => MR.repetidas(l).map((g) => g.map((x) => x.titulo).join("=")).join(";") || "cap";
    return [r(f("videojuegos", "Tarda Provada VII"), f("videojuegos", "Tarda Provada 7")), r(f("peliculas", "Home-Aranya"), f("peliculas", "Homearanya")), r(f("series", "Pau & Treva"), f("series", "Pau i Treva")),
      r(f("videojuegos", "Tarda Provada VII"), f("videojuegos", "Tarda Provada VIII")), r(f("peliculas", "Prova X", { estreno: 1993 }), f("peliculas", "Prova 10", { estreno: 2010 })), r(f("series", "Pau & Treva"), f("peliculas", "Pau i Treva")),
      r(f("peliculas", "Vuit cognoms provats"), f("peliculas", "8 cognoms provats")), r(f("peliculas", "Set"), f("peliculas", "7"))].join(" | ");
  });
  ok("també les que s'escriuen d'una altra manera: el número en xifres, en romanes o amb lletres, tot junt o separat, amb «i» o amb «&»; no les d'un altre número, any o categoria, ni un títol d'una sola paraula («Set» no és «7»)",
    altres === "Tarda Provada VII=Tarda Provada 7 | Home-Aranya=Homearanya | Pau & Treva=Pau i Treva | cap | cap | cap | Vuit cognoms provats=8 cognoms provats | cap", altres);
  await mirar("avis");
  await p.click("[data-accion='ver-repetidas']"); await p.waitForSelector("[data-repetida]"); await mirar("full");
  const bloc = (t) => p.locator("[data-repetida]").filter({ hasText: t });
  await bloc("Chihiro").locator("[data-accion='juntar']").click(); await p.waitForFunction(() => document.querySelectorAll("[data-repetida]").length === 2); await quieta();
  const una = (re) => p.evaluate((x) => MR.store.activas().filter((f) => new RegExp(x, "i").test(f.titulo)).map((f) => ({ t: f.titulo, e: f.estado, fi: f.fin, n: f.nota, o: f.opinion, et: f.etiquetas.join(), fav: f.favorito, d: f.det, v: (f.veces || []).map((v) => [v.fecha, v.nota, v.comentario].join()).join("|"), p: !!f.portada })), re);
  let f = await una("chihiro|spirited");
  ok("queda una fitxa: la primera vegada, i l'altra com a repetició, amb les seves notes i opinions", f.length === 1 && f[0].t === "El viaje de Chihiro" && f[0].fi === "2020-05-01" && f[0].n === 9 && f[0].o === "La primera" && f[0].v === "2024-06-02,10,Encara millor" && f[0].et === "anime,ghibli" && f[0].fav && f[0].d.estreno === 2001 && f[0].p, JSON.stringify(f));
  ok("l'altra és a la paperera", await p.evaluate(() => { let n = 0; MR.store.estado.fichas.forEach((x) => { if (x.borrado && x.titulo === "Spirited Away") n++; }); return n; }) === 1);
  await bloc("Hades").locator("[data-accion='distintas']").click(); await p.waitForFunction(() => document.querySelectorAll("[data-repetida]").length === 1);
  await bloc("averna").locator("[data-accion='juntar']").click(); await p.waitForSelector("#repetidas-cuerpo", { state: "detached" }); await quieta();
  f = await una("taverna");
  ok("dues fitxes del mateix dia: no es perd ni la nota ni l'opinió de cap", f.length === 1 && f[0].n + f[0].o.length > 0 && /Bé/.test(f[0].o) && /Molt bé/.test(f[0].o) && /★ [78]/.test(f[0].o) && !f[0].v, JSON.stringify(f));
  ok("revisades totes, l'avís se'n va, i les diferents no hi tornen", (await p.locator("[data-banda-repetidas]").count()) === 0 && (await una("hades")).length === 2);
  await p.locator("[data-aviso-accion]").last().click(); await p.waitForFunction(() => MR.store.activas().filter((x) => /taverna/i.test(x.titulo)).length === 2);
  ok("i es pot desfer", true); await quieta();
  await p.evaluate(() => document.querySelectorAll("[data-aviso-accion]").forEach((b) => b.remove()));
  /* totes de cop */
  await p.evaluate(() => MR.local.guardar("repetidas-no", [])); await p.reload(); await p.waitForSelector("[data-banda-repetidas='2']");
  await p.click("[data-accion='ver-repetidas']"); await p.click("[data-accion='juntar-todas']"); await p.waitForSelector("#repetidas-cuerpo", { state: "detached" }); await quieta();
  f = await una("hades");
  ok("totes d'un cop: del que tens pendent i en curs queda el que està en curs", f.length === 1 && f[0].e === "en_curso" && f[0].d.horas === 12 && (await una("taverna")).length === 1, JSON.stringify(f));
  await p.evaluate(async () => { const f = MR.clonar(MR.store.activas().find((x) => /hades/i.test(x.titulo))); f.nota = 9; await MR.store.guardar(MR.prepararFicha(f)); });
  await p.locator("[data-aviso-accion]").last().click(); await quieta();
  ok("«Desfés» no trepitja la que has tornat a canviar", (await una("hades")).length === 1 && (await una("hades"))[0].n === 9 && (await una("taverna")).length === 2);
  /* un avís cada cop: la còpia, les repetides i els exemples, en aquest ordre */
  const avisos = () => p.evaluate(() => [...document.querySelectorAll("#principal .banda")].map((b) => b.dataset.bandaCopia ? "copia" : b.dataset.bandaRepetidas ? "repetides" : b.querySelector("[data-borrar-ejemplos]") ? "exemples" : "?").join());
  await p.evaluate(async () => {
    const vell = Date.now() - 60 * 86400000, l = Array.from({ length: 22 }, (_, i) => Object.assign(MR.fichaNueva("series"), { titulo: "Sèrie " + i, creado: vell }));
    await MR.store.guardarVarias(l.map(MR.prepararFicha)); await MR.store.cargarEjemplos();
  });
  await p.waitForSelector("[data-banda-copia]"); const ordre = [await avisos()]; await mirar("un-avis");
  await p.click("[data-accion='copia-luego']"); await p.waitForSelector("[data-banda-repetidas]"); ordre.push(await avisos());
  await p.click("[data-accion='ver-repetidas']"); await p.locator("[data-accion='distintas']").first().click(); await p.waitForSelector("#repetidas-cuerpo", { state: "detached" });
  await p.waitForSelector("[data-borrar-ejemplos]"); ordre.push(await avisos());
  ok("a l'inici surt un sol avís, i en resoldre'l ve el següent", ordre.join("|") === "copia|repetides|exemples", ordre.join("|"));
  const falten = await p.evaluate(() => Array.from(MR.faltan || [])), errors = D.errors.filter((e) => !/Failed to load resource|ERR_|Access to fetch|CORS/.test(e));
  ok("cap text sense traduir ni errors", falten.length === 0 && errors.length === 0, falten.join(" | ") + errors.join(" | "));
  await D.ctx.close();
}

(async () => {
  const navegador = await c.chromium.launch();
  await recorregut(navegador, "mobil", c.MOBIL);
  await recorregut(navegador, "ordinador-fosc-castella", c.ORDINADOR, { tema: "dark", idioma: "es" });
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
