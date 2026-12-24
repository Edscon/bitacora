/* Compartir cap a la web des d'una altra app (share_target): el que arriba a l'adreça es converteix en una fitxa nova
   a mig omplir. Adreces i dades inventades. A mida de mòbil i d'ordinador, i en fosc i castellà. */
const fs = require("fs"), path = require("path");
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";
const filtreErrors = (e) => !/Failed to load resource/.test(e);
const CURT = "https://maps.app.goo.gl/AbCdEf123";
const LLARG = "https://www.google.com/maps/place/Can+Prova/@41.40,2.17,17z/data=!3d41.4036!4d2.1743";
const NOVELLA = "https://wtr-lab.com/en/novel/1234/the-test-novel/chapter-12";
const amb = (o) => c.WEB + (c.WEB.endsWith("/") ? "" : "/") + "?" + new URLSearchParams(o);

async function lectura(navegador) {
  console.log("\n== compartir · què s'entén");
  const m = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "manifest.webmanifest"), "utf8")).share_target;
  ok("el manifest rep títol, text i enllaç dins de la web", m && m.method === "GET" && m.action === "./" && JSON.stringify(m.params) === JSON.stringify({ title: "titulo", text: "texto", url: "enlace" }));
  const D = await c.dispositiu(navegador, c.MOBIL), p = D.pagina;
  await p.goto(c.WEB); await p.waitForFunction(() => window.MR && MR.fichaCompartida);
  const llegir = (o) => p.evaluate((x) => { const f = MR.fichaCompartida(x, "peliculas"); return f && [f.categoria, f.titulo, f.estado, f.det, f.opinion]; }, o);
  const casos = [
    ["Google Maps des del mòbil (nom i enllaç al text)", { texto: "Can Prova\n" + CURT }, ["comer", "Can Prova", "pendiente", { mapa: CURT }, ""]],
    ["amb el nom al títol", { titulo: "Can Prova", texto: CURT }, ["comer", "Can Prova", "pendiente", { mapa: CURT }, ""]],
    ["un enllaç de mapa que diu on és posa el punt", { titulo: "Can Prova", enlace: LLARG }, ["comer", "Can Prova", "pendiente", { mapa: LLARG, punto: { lat: 41.4036, lng: 2.1743 } }, ""]],
    ["una pàgina de lectura coneguda: títol, capítol i «Llegint»", { titulo: "The Test Novel - Chapter 12 | web", enlace: NOVELLA }, ["libros", "The test novel", "en_curso", { enlace: NOVELLA, formato: "online", voy: { n: 12, u: "capitulo" } }, ""]],
    ["una altra pàgina: el títol, i l'enllaç no es perd", { titulo: "Una pel·lícula", texto: "https://exemple.cat/peli." }, ["peliculas", "Una pel·lícula", "pendiente", {}, "https://exemple.cat/peli"]],
    ["l'enllaç d'un article que acaba en parèntesi es queda sencer", { titulo: "Dune", texto: "https://es.wikipedia.org/wiki/Dune_(novela)" }, ["peliculas", "Dune", "pendiente", {}, "https://es.wikipedia.org/wiki/Dune_(novela)"]],
    ["i d'un enllaç entre parèntesis, se'n treuen", { titulo: "Una pel·lícula", texto: "(https://exemple.cat/peli)" }, ["peliculas", "Una pel·lícula", "pendiente", {}, "https://exemple.cat/peli"]],
    ["només text", { texto: "Una altra pel·lícula" }, ["peliculas", "Una altra pel·lícula", "pendiente", {}, ""]],
    ["un domini que s'assembla a un mapa no ho és", { titulo: "X", enlace: "https://maps.google.com.exemple.cat/a" }, ["peliculas", "X", "pendiente", {}, "https://maps.google.com.exemple.cat/a"]],
    ["una adreça javascript: no es desa com a enllaç", { enlace: "javascript:alert(1)", titulo: "Y" }, ["peliculas", "Y", "pendiente", {}, ""]],
    ["res d'aprofitable", { texto: "  \n " }, null]
  ];
  for (const [nom, entra, surt] of casos) { const r = await llegir(entra); const ord = (x) => JSON.stringify(x, (k, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v); ok(nom, ord(r) === ord(surt), ord(r)); }
  await D.ctx.close();
}

async function recorregut(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  console.log("\n== compartir · " + nom + " " + mida.width + "x" + mida.height);
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina;
  p.setDefaultTimeout(10000);
  const llest = async () => { await p.waitForFunction(() => window.MR && MR.store.estado.fase === "listo", null, { timeout: 20000 }); await p.evaluate(() => { MR.faltan = MR.faltan || new Set(); }); };
  const tancat = () => p.waitForFunction(() => !document.querySelector("#f-titulo"));
  const titol = () => p.inputValue("#f-titulo");

  await p.goto(amb({ titulo: "Can Prova", texto: "Can Prova\n" + CURT }));
  await c.entrar(p, "anna@example.com", CLAU); await llest();
  await p.waitForSelector("[data-compartida]");
  ok("si cal entrar al compte, el que s'ha compartit espera i s'obre després", (await titol()) === "Can Prova");
  ok("com a lloc per menjar on es vol anar, amb l'enllaç a la vista", (await p.getAttribute("[data-estado='pendiente']", "aria-pressed")) === "true" && (await p.inputValue("#campo-mapa")) === CURT);
  ok("l'adreça queda neta: en recarregar no torna a sortir com a nou", (await p.evaluate(() => location.search)) === "");
  ok("sense desbordaments", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await c.captura(p, "compartir-" + nom + "-01-lloc");
  await p.click("[data-guardar]"); await tancat();
  const f = await p.evaluate(() => MR.store.activas()[0]);
  ok("es desa com qualsevol altra fitxa", f && f.categoria === "comer" && f.estado === "pendiente" && f.det.mapa === CURT, JSON.stringify(f && f.det));

  /* --- amb una fitxa a mig escriure: primer es recupera i després ve el que s'ha compartit --- */
  await p.goto(c.WEB); await llest();
  if (mida.width < 900) await p.click(".nav-mas"); else await p.click(".lateral .boton");
  await p.fill("#f-titulo", "A mig escriure"); await p.waitForTimeout(500);
  await p.goto(amb({ titulo: "Una pel·lícula", enlace: "https://exemple.cat/peli" })); await llest();
  await p.waitForSelector("#f-titulo");
  ok("el que estava a mig escriure va primer", (await titol()) === "A mig escriure");
  await p.click("[data-guardar]"); await p.waitForSelector("[data-compartida]");
  ok("i en desar-lo s'obre el que s'ha compartit", (await titol()) === "Una pel·lícula" && (await p.inputValue("#f-opinion")) === "https://exemple.cat/peli");
  await p.waitForTimeout(500); await p.reload(); await llest(); await p.waitForSelector("#f-titulo");
  ok("si es recarrega sense desar, no es perd", (await titol()) === "Una pel·lícula");
  await p.click("[data-guardar]"); await tancat();
  await p.waitForTimeout(600);
  ok("en desar-lo es tanca, no torna a obrir-se i no s'ha creat res de més", (await p.locator("#f-titulo").count()) === 0 && (await p.evaluate(() => MR.store.activas().length)) === 3);
  await p.goto(amb({ altre: "1" })); await llest(); await p.waitForTimeout(400);
  ok("una adreça amb altres coses no obre res", (await p.locator("#f-titulo").count()) === 0);
  const falten = await p.evaluate(() => Array.from(MR.faltan || []));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 5).join(" | "));
  ok("sense errors a la consola", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).slice(0, 4).join(" || "));
  await D.ctx.close();
}
(async () => {
  const navegador = await c.chromium.launch();
  await lectura(navegador);
  await recorregut(navegador, "mobil", c.MOBIL);
  await recorregut(navegador, "ordinador", c.ORDINADOR);
  await recorregut(navegador, "mobil-fosc-castella", c.MOBIL, { tema: "dark", idioma: "es" });
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
