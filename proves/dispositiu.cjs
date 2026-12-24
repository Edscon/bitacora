/* El que és de cada dispositiu: l'aparença (clara, fosca o la del sistema), que es tria a Configuració, es desa al
   dispositiu i es posa abans de pintar res; i la protecció de la còpia local, que es demana al navegador en entrar
   i es diu a Configuració → Les teves dades. A mida de mòbil i d'ordinador, amb dades inventades. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";
const filtreErrors = (e) => !/Failed to load resource|400 \(Bad Request\)/.test(e);
const CLAR = "rgb(241, 242, 244)", FOSC = "rgb(13, 14, 16)";

/* Com es veu ara mateix: l'atribut de la pàgina, el color de fons de debò i el color de la barra del navegador. */
const aspecte = (p) => p.evaluate(() => ({
  atribut: document.documentElement.getAttribute("data-theme"),
  fons: getComputedStyle(document.body).backgroundColor,
  barra: Array.from(document.querySelectorAll("meta[name='theme-color']")).map((m) => m.content).join(" "),
  desat: localStorage.getItem("bitacora:tema")
}));
const triat = (p) => p.evaluate(() => Array.from(document.querySelectorAll("[data-panel='apariencia'] [data-tema]")).filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.dataset.tema).join());

async function aparenca(navegador, nom, mida) {
  console.log("\n== dispositiu · aparença · " + nom + " " + mida.width + "x" + mida.height);
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida);
  const p = D.pagina;
  const anar = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(250); };
  const tria = async (tema) => { await p.click("[data-panel='apariencia'] [data-tema='" + tema + "']"); await p.waitForTimeout(150); };

  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(() => { MR.faltan = new Set(); });
  await p.evaluate(async () => { const f = MR.fichaNueva("libros"); f.titulo = "Un llibre"; f.nota = 8; await MR.store.guardar(MR.prepararFicha(f)); });
  await anar("ajustes");
  await p.waitForSelector("[data-panel='apariencia']");

  const cols = await p.evaluate(() => { const x = (n) => document.querySelector("[data-panel='" + n + "']").getBoundingClientRect(); return { un: Math.round(x("datos").left), dos: Math.round(x("apariencia").left), dalt: Math.round(x("apariencia").top - x("datos").top), dreta: Math.round(x("apariencia").right), ordre: Array.from(document.querySelectorAll("[data-panel]")).map((e) => e.dataset.panel).join(), primer: document.querySelector("[data-panel]").getAttribute("data-panel"), ample: innerWidth }; });
  ok(cols.ample >= 1100 ? "a l'ordinador, dues columnes, amb la còpia de seguretat primer" : "al mòbil, una columna, amb la còpia de seguretat primer", cols.primer === "datos" && (cols.ample >= 1100 ? cols.dos > cols.un + 300 && cols.dalt === 0 && cols.dreta <= cols.ample : cols.dos === cols.un && cols.dalt > 0), JSON.stringify(cols));
  ok("primer, el que es fa servir més d'un cop: la còpia, portar coses i l'aparença", cols.ordre.startsWith("datos,steam,apariencia,"), cols.ordre);
  ok("sense opcions pròpies no hi ha tauler buit", (await p.locator("[data-panel='opciones']").count()) === 0);
  let a = await aspecte(p);
  ok("per defecte, l'aparença és la del sistema (aquí, clara)", a.atribut === null && a.fons === CLAR && a.barra === "#ffffff #191919" && (await triat(p)) === "sistema", JSON.stringify(a));
  ok("el tauler és en català", (await p.textContent("[data-panel='apariencia'] h3")) === "Aparença"
    && (await p.locator("[data-panel='apariencia'] [data-tema]").allTextContents()).join("|") === "Sistema|Clara|Fosca", (await p.locator("[data-panel='apariencia'] [data-tema]").allTextContents()).join("|"));

  /* --- fosca, amb el sistema en clar --- */
  await tria("oscuro");
  a = await aspecte(p);
  ok("«Fosca» posa la web en fosc encara que el sistema sigui clar", a.atribut === "dark" && a.fons === FOSC && (await triat(p)) === "oscuro", JSON.stringify(a));
  ok("el color de la barra del navegador segueix el tema triat", a.barra === "#191919 #191919", a.barra);
  ok("i es desa en aquest dispositiu", a.desat === "\"oscuro\"", a.desat);
  await c.captura(p, "dispositiu-" + nom + "-01-fosca");
  ok("sense desbordaments amb el tema fosc", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await anar("fichas"); await p.waitForSelector(".tarjeta");
  await c.captura(p, "dispositiu-" + nom + "-02-fosca-llista");

  /* --- en tornar a obrir la web, ja és fosca abans de pintar res --- */
  let deixar; const porta = new Promise((fet) => { deixar = fet; });
  await D.ctx.route("**/vendor/firebase.js", async (ruta) => { await porta; await ruta.continue(); });
  const carrega = p.reload();
  await p.waitForSelector(".arranque", { timeout: 15000 });
  const d = await p.evaluate(() => ({ atribut: document.documentElement.getAttribute("data-theme"), fons: getComputedStyle(document.body).backgroundColor,
    app: !!(window.MR && MR.store), barra: Array.from(document.querySelectorAll("meta[name='theme-color']")).map((m) => m.content).join(" ") }));
  ok("en obrir la web, la pantalla d'arrencada ja és fosca, abans que carregui la resta", d.atribut === "dark" && d.fons === FOSC && d.app === false && d.barra === "#191919 #191919", JSON.stringify(d));
  await c.captura(p, "dispositiu-" + nom + "-03-arrencada-fosca");
  deixar(); await carrega;
  await D.ctx.unroute("**/vendor/firebase.js");
  await p.waitForFunction(() => window.MR && MR.store.estado.fase === "listo", null, { timeout: 20000 });
  await p.evaluate(() => { MR.faltan = new Set(); });
  await anar("ajustes"); await p.waitForSelector("[data-panel='apariencia']");
  ok("i Configuració recorda què s'havia triat", (await triat(p)) === "oscuro" && (await aspecte(p)).fons === FOSC);

  /* --- clara, amb el sistema en fosc --- */
  await p.emulateMedia({ colorScheme: "dark" });
  await tria("claro");
  a = await aspecte(p);
  ok("«Clara» posa la web en clar encara que el sistema sigui fosc", a.atribut === "light" && a.fons === CLAR && a.barra === "#ffffff #ffffff" && a.desat === "\"claro\"" && (await triat(p)) === "claro", JSON.stringify(a));
  await c.captura(p, "dispositiu-" + nom + "-04-clara-amb-sistema-fosc");

  /* --- la del sistema --- */
  await tria("sistema");
  a = await aspecte(p);
  ok("«Sistema» torna a seguir el dispositiu (ara, fosc)", a.atribut === null && a.fons === FOSC && a.barra === "#ffffff #191919" && a.desat === "\"sistema\"" && (await triat(p)) === "sistema", JSON.stringify(a));
  await p.emulateMedia({ colorScheme: "light" });
  ok("i canvia amb ell (ara, clar)", (await aspecte(p)).fons === CLAR);

  const falten = await p.evaluate(() => Array.from(MR.faltan));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 5).join(" | "));

  /* --- no depèn del compte: tancar la sessió no la canvia --- */
  await tria("oscuro");
  await c.finsARecarregar(p, () => p.evaluate(() => { MR.nube.salir(true); }));
  a = await aspecte(p);
  ok("tancar la sessió no canvia l'aparença triada: la pantalla d'entrada també és fosca", a.atribut === "dark" && a.fons === FOSC, JSON.stringify(a));
  await c.captura(p, "dispositiu-" + nom + "-05-entrada-fosca");

  ok("sense errors a la consola", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).slice(0, 4).join(" || "));
  await D.ctx.close();
}

/* La còpia local protegida: què respon el navegador quan se li demana que no l'esborri (se simula: de debò depèn
   de cada navegador i de si la web està instal·lada). */
async function copiaProtegida(navegador, nom, mida, resposta, opcions) {
  console.log("\n== dispositiu · còpia local · " + nom + " · el navegador respon " + resposta);
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions);
  const p = D.pagina;
  await D.ctx.addInitScript((r) => {
    window.__demanades = 0;
    if (r === "sense") { try { Object.defineProperty(navigator, "storage", { value: undefined, configurable: true }); } catch (e) {} return; }
    const ja = r === "ja";
    navigator.storage.persisted = () => Promise.resolve(ja || window.__concedida === true);
    navigator.storage.persist = () => { window.__demanades++; window.__concedida = r === "si"; return Promise.resolve(r === "si"); };
  }, resposta);
  await p.goto(c.WEB);
  await p.waitForSelector("#e-correo");
  ok("abans d'entrar no es demana res al navegador", (await p.evaluate(() => window.__demanades)) === 0);
  await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(() => { MR.faltan = new Set(); });
  await p.evaluate((x) => { location.hash = x; }, "ajustes");
  await p.waitForSelector("[data-panel='datos']");
  await p.waitForTimeout(400);
  const demanades = await p.evaluate(() => window.__demanades);
  const linia = await p.evaluate(() => { const el = document.querySelector("[data-copia-protegida]"); return el ? { estat: el.getAttribute("data-copia-protegida"), text: el.textContent.replace(/\s+/g, " ").trim() } : null; });
  if (resposta === "si") {
    ok("un cop dins, es demana al navegador que no esborri la còpia (una vegada)", demanades === 1, String(demanades));
    ok("i «Les teves dades» diu que està protegida", !!linia && linia.estat === "si" && linia.text.indexOf("La còpia d'aquest dispositiu està protegida") === 0, JSON.stringify(linia));
  } else if (resposta === "no") {
    ok("un cop dins, es demana al navegador que no esborri la còpia (una vegada)", demanades === 1, String(demanades));
    ok("si el navegador no ho concedeix, «Les teves dades» ho explica", !!linia && linia.estat === "no" && linia.text.indexOf("El navegador podria esborrar la còpia d'aquest dispositiu") === 0, JSON.stringify(linia));
  } else if (resposta === "ja") {
    ok("si ja estava protegida, no es torna a demanar", demanades === 0, String(demanades));
    ok("i «Les teves dades» diu que està protegida", !!linia && linia.estat === "si", JSON.stringify(linia));
  } else {
    ok("en un navegador que no ho sap fer, no es diu res i res no falla", linia === null && (await p.locator("[data-panel='datos'] [data-resumen]").count()) === 1, JSON.stringify(linia));
  }
  await p.locator("[data-panel='datos']").scrollIntoViewIfNeeded();
  await c.captura(p, "dispositiu-" + nom + "-copia-" + resposta);
  ok("sense desbordaments", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  const falten = await p.evaluate(() => Array.from(MR.faltan));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 5).join(" | "));
  ok("sense errors a la consola", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).slice(0, 4).join(" || "));
  await D.ctx.close();
}

(async () => {
  const navegador = await c.chromium.launch();
  await aparenca(navegador, "mobil", c.MOBIL);
  await aparenca(navegador, "ordinador", c.ORDINADOR);
  await copiaProtegida(navegador, "mobil", c.MOBIL, "si");
  await copiaProtegida(navegador, "ordinador", c.ORDINADOR, "no");
  await copiaProtegida(navegador, "mobil-fosc", c.MOBIL, "ja", { tema: "dark" });
  await copiaProtegida(navegador, "ordinador", c.ORDINADOR, "sense");
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
