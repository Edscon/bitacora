/* App instal·lable: manifest i icones, obrir i apuntar sense connexió, i avís de versió nova. */
const c = require("./comu.cjs");
const fs = require("fs"), path = require("path"), os = require("os");
const { spawn, execFileSync } = require("child_process");
const { ok } = c;
const ARREL = path.join(__dirname, "..");
const CLAU = "clau-de-prova-1";

function midaPng(fitxer) { const b = fs.readFileSync(fitxer); return b.readUInt32BE(16) + "x" + b.readUInt32BE(20); }
const ambSW = (p) => p.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 30000 });
const llesta = (p) => p.waitForFunction(() => window.MR && MR.store && MR.store.estado.fase === "listo", null, { timeout: 20000 });

async function fitxers() {
  console.log("\n== app · manifest, icones i llista de fitxers");
  let alDia = true;
  try { execFileSync("node", [path.join(ARREL, "eines", "preparar.mjs"), "--comprova"], { stdio: "pipe" }); } catch (e) { alDia = false; }
  ok("sw.js està al dia amb els fitxers de la web", alDia);
  const m = JSON.parse(fs.readFileSync(path.join(ARREL, "manifest.webmanifest"), "utf8"));
  ok("manifest: nom, inici, abast i pantalla completa", m.name === "Bitàcola" && m.start_url === "./" && m.scope === "./" && m.display === "standalone");
  const mides = m.icons.map((i) => i.sizes + "=" + midaPng(path.join(ARREL, i.src)) + "/" + i.purpose).join(" ");
  ok("manifest: icones de 192 i 512 i una d'adaptable, amb la mida que diuen", m.icons.every((i) => midaPng(path.join(ARREL, i.src)) === i.sizes) && m.icons.some((i) => i.sizes === "192x192") && m.icons.some((i) => i.sizes === "512x512" && i.purpose === "any") && m.icons.some((i) => i.purpose === "maskable"), mides);
  ok("icona per a iPhone prou gran per veure's nítida (512)", midaPng(path.join(ARREL, "icones", "apple-touch-icon.png")) === "512x512");
  ok("icones adaptables de 192 i de 512", ["192x192", "512x512"].every((mida) => m.icons.some((i) => i.purpose === "maskable" && i.sizes === mida)));
  const sw = fs.readFileSync(path.join(ARREL, "sw.js"), "utf8");
  const llista = JSON.parse(sw.match(/const FITXERS = (\[[\s\S]*?\]);/)[1]);
  const estats = await Promise.all(llista.map((f) => fetch(c.WEB + (f === "./" ? "" : f)).then((r) => r.status)));
  ok("tots els fitxers que es desen al dispositiu existeixen (" + llista.length + ")", estats.every((s) => s === 200), llista.filter((f, i) => estats[i] !== 200).join(", "));
  const html = fs.readFileSync(path.join(ARREL, "index.html"), "utf8");
  const refs = Array.from(html.matchAll(/(?:src|href)="([^"#]+)"/g)).map((x) => x[1]).filter((u) => !/^https?:/.test(u));
  ok("tot el que carrega la pàgina és a la llista", refs.every((u) => llista.includes(u)), refs.filter((u) => !llista.includes(u)).join(", "));
  ok("la pàgina no carrega res de fora (tipografies incloses)", !/https?:\/\//.test(html.replace(/<!--[\s\S]*?-->/g, "")) && !/url\(\s*["']?https?:/.test(fs.readFileSync(path.join(ARREL, "css", "fuentes.css"), "utf8") + fs.readFileSync(path.join(ARREL, "css", "app.css"), "utf8")));
  ok("demana als cercadors que no la indexin", /<meta name="robots" content="noindex/.test(html));
}

async function senseConnexio(navegador, nom, mida) {
  console.log("\n== app · sense connexió · " + nom);
  await c.netejar();
  const anna = await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, { ambSW: true });
  const p = D.pagina;
  await p.goto(c.WEB);
  await ambSW(p);
  ok("el service worker s'instal·la i controla la pàgina", true);
  await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(() => { const f = MR.fichaNueva("peliculas"); f.titulo = "Vista amb connexió"; return MR.store.guardar(MR.prepararFicha(f)); });
  await p.waitForFunction(() => MR.store.estado.sinSubir === 0 && MR.store.estado.guardando === 0);

  await D.ctx.setOffline(true);
  await p.reload();
  await llesta(p);
  ok("sense connexió la web s'obre igualment, amb la sessió i les fitxes", await p.evaluate(() => MR.store.activas().some((f) => f.titulo === "Vista amb connexió") && MR.store.estado.usuario.correo === "anna@example.com"));
  await p.waitForFunction(() => document.querySelector("[data-sinc]").getAttribute("data-sinc") === "sin_conexion", null, { timeout: 15000 });
  ok("i avisa que és la còpia del dispositiu", (await p.getAttribute("[data-sinc]", "title")).includes("còpia d'aquest dispositiu"));
  await p.evaluate(() => document.fonts.ready);
  ok("les tipografies també es veuen sense connexió", await p.evaluate(() => document.fonts.check("700 16px 'Schibsted Grotesk'") && document.fonts.check("900 26px 'Big Shoulders Display'")));
  /* apuntar sense connexió, tancar i tornar a obrir sense connexió */
  if (mida.width < 900) await p.click(".nav-mas"); else await p.click(".lateral .boton");
  await p.waitForSelector("#f-titulo");
  await p.fill("#f-titulo", "Apuntada en mode avió");
  /* amb un punt al mapa: la biblioteca del mapa ve del dispositiu; el dibuix, que és d'internet, no hi és */
  await p.click(".cat-opcion.c7");
  if (!(await p.evaluate(() => document.querySelector("details.plegable").open))) await p.click("details.plegable > summary");
  await p.click("[data-accion='abrir-mapa']");
  await p.waitForSelector(".hoja .mapa[data-mapa='listo']", { timeout: 15000 });
  await p.click(".hoja .mapa-lienzo", { position: { x: 150, y: 120 } });
  await p.waitForSelector(".hoja .mapa-pin");
  ok("sense connexió el mapa s'obre igualment i s'hi pot posar el punt", (await p.textContent(".hoja .mapa")).includes("Sense connexió no es veu el dibuix del mapa"));
  await p.click("[data-guardar]");
  await p.waitForFunction(() => !document.querySelector("#f-titulo"), null, { timeout: 15000 });
  await p.waitForTimeout(400);
  await c.captura(p, "app-" + nom + "-01-sense-connexio");
  await p.reload();
  await llesta(p);
  ok("el que s'apunta sense connexió continua allà en tornar a obrir la web", await p.evaluate(() => MR.store.activas().some((f) => f.titulo === "Apuntada en mode avió")));
  ok("i consta com a pendent de pujar", (await p.getAttribute("[data-sinc]", "data-sinc")) === "sin_subir", await p.getAttribute("[data-sinc]", "data-sinc"));
  await p.evaluate(() => { location.hash = "ajustes"; });
  await p.waitForSelector("[data-resumen]");
  ok("la configuració diu quants canvis falten per pujar", (await p.textContent("[data-resumen]")).includes("1 canvi sense pujar"), await p.textContent("[data-resumen]"));
  await D.ctx.setOffline(false);
  await p.waitForFunction(() => MR.store.estado.sinSubir === 0 && !MR.store.estado.provisional, null, { timeout: 30000 });
  const servidor = await c.peticio(c.FIRESTORE + "/v1/projects/" + c.PROJECTE + "/databases/(default)/documents/usuarios/" + anna.uid + "/fichas", { headers: { Authorization: "Bearer owner" } });
  ok("en tornar la connexió es puja sense fer res", (servidor.documents || []).some((x) => x.fields.titulo.stringValue === "Apuntada en mode avió" && !!x.fields.det.mapValue.fields.punto.mapValue.fields.lat));
  ok("sense errors propis a la consola", D.errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource|Could not reach Cloud Firestore|network-request-failed/.test(e)).length === 0, D.errors.slice(0, 3).join(" || "));
  await D.ctx.close();
}

/* Versió nova: es publica un canvi i la web oberta ho detecta i ofereix actualitzar. */
async function versioNova(navegador) {
  console.log("\n== app · versió nova");
  const copia = fs.mkdtempSync(path.join(os.tmpdir(), "bitacola-prova-"));
  for (const x of ["index.html", "manifest.webmanifest", "sw.js", "css", "js", "vendor", "fonts", "icones"]) fs.cpSync(path.join(ARREL, x), path.join(copia, x), { recursive: true });
  fs.mkdirSync(path.join(copia, "eines"));
  for (const x of ["servidor.mjs", "preparar.mjs"]) fs.copyFileSync(path.join(ARREL, "eines", x), path.join(copia, "eines", x));
  const servidor = spawn("node", [path.join(copia, "eines", "servidor.mjs"), "8766"], { stdio: "ignore" });
  try {
    await new Promise((r) => setTimeout(r, 800));
    await c.netejar();
    await c.nouUsuari("anna@example.com", CLAU);
    const D = await c.dispositiu(navegador, c.MOBIL, { ambSW: true });
    const p = D.pagina;
    await p.goto("http://127.0.0.1:8766/");
    await ambSW(p);
    await c.entrar(p, "anna@example.com", CLAU);
    const abans = await p.evaluate(() => caches.keys());
    /* es «publica» un canvi: un fitxer de la web canvia i es torna a preparar sw.js */
    fs.appendFileSync(path.join(copia, "css", "app.css"), "\n:root { --marca-de-prova: 1; }\n");
    execFileSync("node", [path.join(copia, "eines", "preparar.mjs")], { stdio: "pipe" });
    await p.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
    await p.waitForSelector(".aviso:has-text('Hi ha una versió nova')", { timeout: 30000 });
    ok("la web oberta avisa que hi ha una versió nova", true);
    ok("mentrestant la sessió i les dades continuen com estaven", await p.evaluate(() => MR.store.estado.fase === "listo"));
    await Promise.all([p.waitForEvent("load"), p.click(".aviso button")]);
    await llesta(p);
    const despres = await p.evaluate(() => caches.keys());
    ok("en actualitzar es carrega la versió nova", (await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--marca-de-prova").trim())) === "1");
    ok("i no queda la còpia de la versió vella ocupant espai", despres.length === 1 && despres[0] !== abans[0], abans.join(",") + " → " + despres.join(","));
    await D.ctx.close();
  } finally {
    servidor.kill();
    fs.rmSync(copia, { recursive: true, force: true });
  }
}

/* El panell «Instal·la-la com a app» segons el dispositiu. */
async function instalacio(navegador) {
  console.log("\n== app · panell d'instal·lació");
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, c.MOBIL);
  const p = D.pagina;
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(() => { location.hash = "ajustes"; });
  await p.waitForSelector("[data-panel='instalar']");
  ok("si el navegador no ofereix instal·lar, s'explica com fer-ho a mà", (await p.textContent("[data-panel='instalar']")).includes("Afegeix a la pantalla d'inici"));
  await p.evaluate(() => {
    const e = new Event("beforeinstallprompt", { cancelable: true });
    e.prompt = () => { window.__demanat = true; }; e.userChoice = Promise.resolve({ outcome: "accepted" });
    window.dispatchEvent(e);
  });
  await p.waitForSelector("[data-accion='instalar']");
  ok("quan el navegador ho permet, surt el botó d'instal·lar", true);
  await p.click("[data-accion='instalar']");
  await p.waitForFunction(() => /Ja la fas servir/.test(document.querySelector("[data-panel='instalar']").textContent));
  ok("el botó obre la instal·lació del navegador i després diu que ja està instal·lada", await p.evaluate(() => window.__demanat === true));
  await D.ctx.close();
  const I = await navegador.newContext({ viewport: c.MOBIL, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1", serviceWorkers: "block" });
  await I.addInitScript(() => { window.__BITACOLA_EMULADOR = { auth: "http://127.0.0.1:9099", firestore: ["127.0.0.1", 8080] }; window.__BITACOLA_SIN_SW = true; });
  const pi = await I.newPage();
  await pi.goto(c.WEB); await c.entrar(pi, "anna@example.com", CLAU);
  await pi.evaluate(() => { location.hash = "ajustes"; });
  await pi.waitForSelector("[data-panel='instalar']");
  ok("a l'iPhone s'expliquen els passos de Safari", (await pi.textContent("[data-panel='instalar']")).includes("Safari"));
  await I.close();
}

(async () => {
  await fitxers();
  const navegador = await c.chromium.launch();
  await senseConnexio(navegador, "mobil", c.MOBIL);
  await senseConnexio(navegador, "ordinador", c.ORDINADOR);
  await versioNova(navegador);
  await instalacio(navegador);
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
