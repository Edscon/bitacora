/* Triar diverses fitxes d'una llista i canviar-les alhora (favorites, etiqueta, paperera), i desfer-ho.
   A mida de mòbil i d'ordinador, i en fosc i castellà. Dades inventades. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";

async function recorregut(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  const es = opcions.idioma === "es";
  console.log("\n== diverses · " + nom + " " + mida.width + "x" + mida.height);
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina;
  p.setDefaultTimeout(10000);
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(async () => {
    MR.faltan = new Set();
    await Promise.all(["Un", "Dos", "Tres", "Quatre", "Cinc", "Sis"].map((n, i) => MR.store.guardar(MR.prepararFicha(Object.assign(MR.fichaNueva("libros"),
      { titulo: n, fin: "2024-05-0" + (9 - i), etiquetas: i === 1 ? ["Clàssic"] : [], nota: i < 3 ? 8 : 4, opinion: "opinió " + n })))));
    location.hash = "libros";
  });
  await p.waitForFunction(() => document.querySelectorAll(".tarjeta").length === 6);
  const tria = (t) => p.click(".tarjeta[aria-label^='" + t + ",']");
  const comptador = () => p.textContent(".varias-cab b");
  const estat = (camp) => p.evaluate((k) => MR.store.activas().filter((f) => k === "favorito" ? f.favorito : f.etiquetas.length).map((f) => f.titulo + (k === "favorito" ? "" : ":" + f.etiquetas.join("+"))).sort().join("|"), camp);
  const tancada = () => p.waitForSelector("[data-varias]", { state: "detached" });
  const desfer = async () => { await p.locator("[data-aviso-accion]").last().click(); };
  const quiet = () => p.waitForFunction(() => MR.store.estado.guardando === 0 && MR.store.estado.sinSubir === 0);

  const dalt = () => p.evaluate(() => Math.round(document.querySelector("#principal .tarjeta").getBoundingClientRect().top)), dAbans = await dalt();
  await p.click("[data-accion='elegir']"); await p.waitForSelector("[data-varias]");
  ok("en començar a triar, la llista no es mou de lloc", await dalt() === dAbans, dAbans + " | " + await dalt());
  ok("sense cap de triada no es pot fer res", await p.isDisabled("[data-accion='varias-papelera']") && await p.isDisabled("[data-accion='varias-etiqueta']"));
  await tria("Un"); await tria("Dos"); await tria("Tres"); await tria("Tres");
  ok("tocar una fitxa la tria o la deixa, i no l'obre", (await comptador()) === (es ? "2 elegidas" : "2 triades") && (await p.locator(".hoja").count()) === 0
    && (await p.locator(".tarjeta[aria-pressed='true']").count()) === 2, await comptador());
  const barra = await p.evaluate(() => { const r = document.querySelector("[data-varias]").getBoundingClientRect(), n = document.querySelector(".nav-mas"), t = n && n.offsetParent !== null ? n.closest("nav").getBoundingClientRect().top : innerHeight; return r.bottom <= t + 1 && r.top > 0; });
  ok("la barra es veu sencera, per sobre de la de sota", barra);
  ok("sense desbordaments", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  const dins = () => p.evaluate(() => { const b = document.querySelector("[data-varias]").getBoundingClientRect(); return Array.from(document.querySelectorAll("[data-varias] button, [data-varias] input")).every((e) => { const r = e.getBoundingClientRect(); return r.left >= b.left + 8 && r.right <= b.right - 4 && e.scrollWidth <= e.clientWidth + 1; }); });
  ok("els botons caben dins de la barra, amb marge", await dins());
  ok("el cercle de triar no tapa l'any de la portada", await p.evaluate(() => Array.from(document.querySelectorAll(".tarjeta")).every((t) => { const y = t.querySelector(".portada .anio-portada"); return !y || getComputedStyle(y).visibility === "hidden"; })));
  await c.captura(p, "diverses-" + nom + "-01-triades");

  await p.click("[data-accion='varias-favorito']"); await tancada();
  ok("favorites totes dues", (await estat("favorito")) === "Dos|Un", await estat("favorito"));
  await desfer(); await p.waitForFunction(() => !MR.store.activas().some((f) => f.favorito)); await quiet();
  ok("«Desfés» ho torna com estava, i la resta de la fitxa és igual", await p.evaluate(() => { const f = MR.store.activas().filter((x) => x.titulo === "Un")[0]; return f.opinion === "opinió Un" && f.nota === 8 && f.fin === "2024-05-09"; }));

  /* l'estat */
  const estats = () => p.evaluate(() => MR.store.activas().filter((f) => f.estado !== "terminado").map((f) => f.titulo + ":" + f.estado + ":" + f.fin + ":" + f.nota).sort().join("|"));
  await p.click("[data-accion='elegir']"); await tria("Un"); await tria("Dos"); await p.click("[data-accion='varias-estado']");
  ok("no ofereix els estats que esborrarien dates o notes, ni el que ja tenen", (await p.locator("[data-poner-estado]").evaluateAll((l) => l.map((e) => e.dataset.ponerEstado).join())) === "abandonado");
  ok("els estats caben a la barra", await dins() && (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await c.captura(p, "diverses-" + nom + "-05-estat");
  await p.click("[data-poner-estado='abandonado']"); await tancada();
  ok("canvia l'estat de les triades i no en toca la data ni la nota", (await estats()) === "Dos:abandonado:2024-05-08:8|Un:abandonado:2024-05-09:8", await estats());
  await desfer(); await p.waitForFunction(() => !MR.store.activas().some((f) => f.estado === "abandonado")); await quiet();
  ok("«Desfés» també torna l'estat", (await estats()) === "", await estats());

  await p.click("[data-accion='elegir']"); await tria("Un"); await tria("Dos");
  const deSeguida = await p.evaluate(() => new Promise((ok) => {
    new MutationObserver((_, o) => { const i = document.querySelector("[data-varias] input"); if (i) { o.disconnect(); ok(document.activeElement === i); } }).observe(document.body, { childList: true, subtree: true });
    document.querySelector("[data-accion='varias-etiqueta']").click();
  }));
  ok("el camp té el focus tan bon punt surt: no es perd cap lletra", deSeguida);
  ok("el camp de l'etiqueta queda a punt per escriure, sense desbordaments", (await p.evaluate(() => document.activeElement.getAttribute("list"))) === "varias-etiquetas" && (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  const ample = await p.evaluate(() => document.querySelector("[data-varias] input").getBoundingClientRect().width);
  ok("i hi cap el que s'escriu", ample >= 180 && await dins(), Math.round(ample) + " px");
  await p.keyboard.type("classic"); await p.keyboard.press("Enter"); await tancada();
  ok("l'etiqueta no es repeteix ni es duplica amb una altra grafia", (await estat("etiquetas")) === "Dos:Clàssic|Un:Clàssic", await estat("etiquetas"));

  /* treure una etiqueta a les triades */
  await quiet(); await p.evaluate(() => { const f = MR.store.activas().find((x) => x.titulo === "Un"); return MR.store.guardar(Object.assign(MR.clonar(f), { etiquetas: ["CLASSIC", "Estiu"] })); });
  await p.waitForTimeout(400); await p.click("[data-accion='elegir']"); await p.click("[data-accion='elegir-todas']"); await p.click("[data-accion='varias-etiqueta']");
  const xips = await p.locator("[data-quitar]").allTextContents();
  ok("surten les etiquetes de les triades, sense repetir-ne cap", xips.length === 2 && /cl[aà]ssic/i.test(xips[0]) && xips[1] === "Estiu", xips.join("|"));
  ok("i caben a la barra", await dins() && (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await c.captura(p, "diverses-" + nom + "-03-treure");
  await p.locator("[data-quitar]").first().click(); await tancada();
  ok("es treu de totes les triades, i les altres etiquetes es queden", (await estat("etiquetas")) === "Un:Estiu", await estat("etiquetas"));
  await desfer(); await p.waitForFunction(() => MR.store.activas().filter((f) => f.etiquetas.length).length === 2);
  ok("«Desfés» la torna tal com estava escrita", (await estat("etiquetas")) === "Dos:Clàssic|Un:CLASSIC+Estiu", await estat("etiquetas"));

  /* amb un filtre, «Totes» són les que es veuen */
  await quiet(); await p.evaluate(() => { MR.local.guardar("vista", "tabla"); });
  await p.click("[data-vista='tabla']"); await p.click("[data-filtros]"); await p.selectOption("#fl-nota", "5");
  await p.waitForFunction(() => document.querySelectorAll(".tabla tbody tr").length === 3);
  await p.click("[data-accion='elegir']"); await p.click("[data-accion='elegir-todas']");
  ok("«Totes» són només les que deixa veure el filtre, també a la taula", (await comptador()).startsWith("3 ") && (await p.locator(".tabla tr.elegida").count()) === 3, await comptador());
  ok("la taula, sense desbordaments", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await c.captura(p, "diverses-" + nom + "-02-taula");
  await p.click("[data-accion='varias-papelera']"); await tancada(); await p.waitForFunction(() => MR.store.activas().length === 3);
  ok("a la paperera d'una vegada, i les altres es queden", (await p.evaluate(() => MR.store.activas().map((f) => f.titulo).sort().join("|"))) === "Cinc|Quatre|Sis");
  /* una que es torna a canviar abans de desfer: no es trepitja */
  await p.evaluate(async () => { const f = Array.from(MR.store.estado.fichas.values()).filter((x) => x.titulo === "Tres")[0], x = MR.clonar(f); x.opinion = "nova"; await MR.store.guardar(x); });
  await desfer(); await p.waitForFunction(() => MR.store.activas().length === 5);
  ok("«Desfés» no trepitja la que s'ha tornat a canviar després", await p.evaluate(() => { const f = Array.from(MR.store.estado.fichas.values()).filter((x) => x.titulo === "Tres")[0]; return f.opinion === "nova" && !!f.borrado; }));
  await quiet();

  /* sortir-ne */
  await p.click("[data-accion='elegir']"); await p.waitForSelector("[data-varias]"); await p.waitForTimeout(200); await p.keyboard.press("Escape"); await tancada();
  ok("Escape deixa de triar", true);
  await p.waitForTimeout(300); await p.click("[data-accion='elegir']"); await p.waitForSelector("[data-varias]"); await p.waitForTimeout(200); await p.goBack(); await tancada();
  ok("i el botó d'enrere també, sense sortir de la llista", (await p.evaluate(() => location.hash)) === "#libros");

  /* a «Pendents» també */
  await p.evaluate(async () => { await Promise.all(["P1", "P2", "P3"].map((n, i) => MR.store.guardar(MR.prepararFicha(Object.assign(MR.fichaNueva(i ? "libros" : "peliculas"), { titulo: n, estado: "pendiente", fin: null }))))); location.hash = "pendientes"; });
  await p.waitForFunction(() => document.querySelectorAll(".lista .fila").length === 3); await quiet();
  /* començar-ne una treu la prioritat: s'ha de poder desfer */
  await p.evaluate(() => MR.store.guardar(Object.assign(MR.clonar(MR.store.activas().find((f) => f.titulo === "P2")), { prioridad: "alta" })));
  const p2 = () => p.evaluate(() => { const f = MR.store.activas().find((x) => x.titulo === "P2"); return [f.estado, f.prioridad, f.inicio].join(); });
  await p.click(".fila-cuerpo:has-text('P2')"); await p.click("[data-accion='empezar']"); await p.waitForFunction(() => MR.store.activas().find((x) => x.titulo === "P2").estado === "en_curso"); await quiet();
  await desfer(); await p.waitForFunction(() => MR.store.activas().find((x) => x.titulo === "P2").estado === "pendiente"); await quiet();
  ok("«Comença» es pot desfer, i torna la prioritat", (await p2()) === "pendiente,alta,", await p2());
  await p.keyboard.press("Escape"); await p.waitForSelector(".hoja", { state: "detached" }); await p.waitForTimeout(300);
  /* el pas següent, des de la mateixa llista */
  ok("a cada pendent, el que toca: un llibre es comença i una pel·lícula es marca com a vista", (await p.locator("[data-accion='fila-empezar']").count()) === 2 && /^Marca(r como| com a) vista: P1$/.test(await p.getAttribute("[data-accion='fila-terminar']", "aria-label")), await p.getAttribute("[data-accion='fila-terminar']", "aria-label"));
  await p.click("[data-accion='fila-empezar'][aria-label$='P2']"); await p.waitForFunction(() => document.querySelectorAll(".lista .fila").length === 2); await quiet();
  ok("començar-ne un no obre res, i es pot desfer", (await p.locator(".hoja").count()) === 0 && (await p2()).startsWith("en_curso"), await p2());
  await desfer(); await p.waitForFunction(() => document.querySelectorAll(".lista .fila").length === 3); await quiet();
  await p.evaluate(() => MR.store.guardar(MR.prepararFicha(Object.assign(MR.fichaNueva("peliculas"), { titulo: "P4", estado: "pendiente", fin: null })))); await p.waitForFunction(() => document.querySelectorAll(".lista .fila").length === 4);
  await p.click("[data-accion='fila-terminar'][aria-label$='P4']"); await p.waitForSelector("#f-nota"); await p.click("[data-veredicto='gusto']"); await p.click("[data-guardar]"); await p.waitForSelector(".hoja", { state: "detached" }); await quiet();
  const p4 = await p.evaluate(() => { const f = MR.store.activas().find((x) => x.titulo === "P4"); return [f.estado, f.veredicto, f.fin === MR.hoy()].join(); });
  ok("tres tocs per apuntar una pel·lícula vista, i es torna a la llista", p4 === "terminado,gusto,true" && (await p.evaluate(() => location.hash)) === "#pendientes" && (await p.locator(".lista .fila").count()) === 3, p4);
  await p.evaluate(() => MR.store.aPapelera(MR.store.activas().find((x) => x.titulo === "P4").id)); await quiet(); await p.waitForTimeout(300);
  await p.click("[data-accion='elegir']"); await p.waitForSelector("[data-varias]");
  ok("mentre se'n trien diversos, aquests botons no hi són", (await p.locator(".paso-siguiente").count()) === 0);
  await p.click(".fila-cuerpo:has-text('P2')");
  ok("als pendents, tocar-ne un el tria i no l'obre", (await comptador()).startsWith("1 ") && (await p.locator(".hoja").count()) === 0 && (await p.locator(".fila.elegida").count()) === 1);
  await p.locator(".ficha-cat").nth(1).click(); await p.waitForTimeout(150);
  ok("si un filtre l'amaga, ja no compta", (await comptador()).startsWith("0 ") && await p.isDisabled("[data-accion='varias-papelera']"), await comptador());
  await p.locator(".ficha-cat").first().click(); await p.click(".fila:has-text('P3') .marca-elegir");
  ok("tocar el cercle també el tria", (await comptador()).startsWith("2 "), await comptador());
  ok("els pendents, sense desbordaments i amb la barra sencera", (await c.desbordaments(p)).length === 0 && await dins(), (await c.desbordaments(p)).join(" | "));
  await c.captura(p, "diverses-" + nom + "-04-pendents");
  const quins = () => p.locator("[data-poner-estado]").evaluateAll((l) => l.map((e) => e.dataset.ponerEstado).join());
  await p.click("[data-accion='varias-estado']");
  ok("uns llibres pendents també es poden posar en curs", (await quins()) === "en_curso,terminado,abandonado", await quins());
  await p.click(".fila:has-text('P1') .marca-elegir");
  ok("amb una pel·lícula entre els llibres, només els estats que valen per a tots", (await quins()) === "terminado,abandonado", await quins());
  await p.click(".fila:has-text('P1') .marca-elegir");
  await p.click(".varias-estados .boton-icono");
  await p.click("[data-accion='varias-papelera']"); await tancada(); await p.waitForFunction(() => document.querySelectorAll(".lista .fila").length === 1);
  ok("i van a la paperera només els triats", (await p.textContent(".lista .fila-titulo")) === "P1");
  await quiet(); await p.evaluate(async () => { const f = MR.store.activas().find((x) => x.titulo === "P1"); await MR.store.aPapelera(f.id); location.hash = "libros"; });
  await p.waitForSelector(".tabla tbody tr"); await quiet();

  /* si el servidor no ho accepta */
  await p.waitForTimeout(300); await p.click("[data-accion='elegir']"); await p.click("[data-accion='elegir-todas']");
  const abans = await p.evaluate(() => MR.store.activas().length);
  await c.posarRegles(c.REGLES_TANCADES); await p.click("[data-accion='varias-papelera']");
  await p.waitForSelector(".aviso.error"); await c.posarRegles(c.REGLES);
  ok("si no es pot desar, ho diu, tot queda com estava i segueixen triades", (await p.evaluate(() => MR.store.activas().length)) === abans && (await p.locator("[data-varias]").count()) === 1 && (await p.locator(".tabla tr.elegida").count()) === 2, String(abans));
  const falten = await p.evaluate(() => Array.from(MR.faltan));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 5).join(" | "));
  const errors = D.errors.filter((e) => !/Failed to load resource|permission|PERMISSION/.test(e));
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
