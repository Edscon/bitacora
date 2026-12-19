/* El que és de cada dispositiu: l'aparença (clara, fosca o la del sistema), que es tria a Configuració, es desa al
   dispositiu i es posa abans de pintar res. A mida de mòbil i d'ordinador, amb dades inventades. */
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

(async () => {
  const navegador = await c.chromium.launch();
  await aparenca(navegador, "mobil", c.MOBIL);
  await aparenca(navegador, "ordinador", c.ORDINADOR);
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
