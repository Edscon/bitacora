/* Peces comunes de les proves. Les proves fan servir els emuladors locals de Firebase
   (mai el projecte de debò) i dades inventades. Abans d'executar-les:
       cd eines && npm run emuladors        (en una terminal)
       node eines/servidor.mjs              (en una altra)
   O tot de cop, sense engegar res a mà:  cd eines && npm test
   Necessiten Playwright: el que ja tingui l'ordinador o, si no, el d'eines/ (cd eines && npm install). */
const fs = require("fs"), path = require("path");
let playwright;
try { playwright = require("playwright"); } catch (e) { playwright = require(path.join(__dirname, "..", "eines", "node_modules", "playwright")); }
const { chromium } = playwright;

const WEB = process.env.BITACOLA_WEB || "http://127.0.0.1:8765/";
/* Els ports dels emuladors: els de sempre o els que digui «npm test», que n'engega uns quants jocs per anar més de pressa. */
const PORTS = { auth: Number(process.env.BITACOLA_AUTH) || 9099, firestore: Number(process.env.BITACOLA_FIRESTORE) || 8080 };
const AUTH = "http://127.0.0.1:" + PORTS.auth;
const FIRESTORE = "http://127.0.0.1:" + PORTS.firestore;
/* El que la web llegeix per connectar-s'hi (window.__BITACOLA_EMULADOR). */
const EMULADOR = { auth: AUTH, firestore: ["127.0.0.1", PORTS.firestore] };
const PROJECTE = "demo-bitacola";
const CAPTURES = path.join(__dirname, "captures");
const REGLES = fs.readFileSync(path.join(__dirname, "..", "firestore.rules"), "utf8");
const MOBIL = { width: 390, height: 844 }, ORDINADOR = { width: 1366, height: 860 };

const resultats = [];
function ok(nom, condicio, extra) {
  resultats.push({ nom, ok: !!condicio });
  console.log((condicio ? "  ok    " : "  FALLA ") + nom + (extra ? "  → " + extra : ""));
}
function resum() {
  const fallades = resultats.filter((r) => !r.ok);
  console.log("\n" + resultats.length + " comprovacions, " + fallades.length + " fallades");
  fallades.forEach((f) => console.log("   · " + f.nom));
  return fallades.length;
}

async function peticio(url, opcions) {
  const r = await fetch(url, opcions);
  const text = await r.text();
  if (!r.ok) throw new Error(url + " → " + r.status + " " + text.slice(0, 200));
  return text ? JSON.parse(text) : null;
}
/* Buida els emuladors: comptes i dades. */
async function netejar() {
  await peticio(AUTH + "/emulator/v1/projects/" + PROJECTE + "/accounts", { method: "DELETE" });
  await peticio(FIRESTORE + "/emulator/v1/projects/" + PROJECTE + "/databases/(default)/documents", { method: "DELETE" });
  await posarRegles(REGLES);
}
async function nouUsuari(correu, clau) {
  const r = await peticio(AUTH + "/identitytoolkit.googleapis.com/v1/accounts:signUp?key=prova", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: correu, password: clau, returnSecureToken: true })
  });
  return { uid: r.localId, token: r.idToken };
}
async function posarRegles(text) {
  await peticio(FIRESTORE + "/emulator/v1/projects/" + PROJECTE + ":securityRules", {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rules: { files: [{ content: text }] } })
  });
}
const REGLES_TANCADES = "rules_version = '2';\nservice cloud.firestore { match /databases/{d}/documents { match /{document=**} { allow read: if request.auth != null; allow write: if false; } } }";

const FONTS_BUIDES = {
  "graphql.anilist.co": { data: { p0: { media: [] }, fama: { media: [] } } },
  "openlibrary.org": { numFound: 0, docs: [] },
  "api.mangabaka.org": { status: 200, pagination: { count: 0 }, data: [] },
  "api.tvmaze.com": [],
  "en.wikipedia.org": { batchcomplete: true },
  "es.wikipedia.org": { batchcomplete: true },
  "ca.wikipedia.org": { batchcomplete: true },
  "www.wikidata.org": { expandtemplates: { wikitext: "" } },
  "nominatim.openstreetmap.org": [],
  "photon.komoot.io": { features: [] },
  /* les fonts de més portades, que només es pregunten quan cal */
  "www.cheapshark.com": [],
  "displaycatalog.mp.microsoft.com": { Products: [] },
  "itunes.apple.com": { resultCount: 0, results: [] }
};
/* Servidors d'imatges d'on surten portades: per defecte no en tenen cap. */
const IMATGES_BUIDES = ["shared.akamai.steamstatic.com", "static-cdn.jtvnw.net", "store-images.s-microsoft.com", "is1-ssl.mzstatic.com"];

/* Un «dispositiu»: un context de navegador amb la seva pròpia memòria. */
async function dispositiu(navegador, mida, opcions) {
  opcions = opcions || {};
  const ctx = await navegador.newContext({
    viewport: mida, deviceScaleFactor: 1, colorScheme: opcions.tema || "light",
    hasTouch: mida.width < 600, isMobile: mida.width < 600, serviceWorkers: opcions.ambSW ? "allow" : "block"
  });
  await ctx.addInitScript((o) => {
    window.__BITACOLA_EMULADOR = o.emulador;
    if (!o.ambSW) window.__BITACOLA_SIN_SW = true;
    if (o.idioma) { try { if (!localStorage.getItem("bitacora:idioma")) localStorage.setItem("bitacora:idioma", JSON.stringify(o.idioma)); } catch (e) {} }
  }, { ambSW: !!opcions.ambSW, idioma: opcions.idioma || "", emulador: EMULADOR });
  /* Cap prova no pregunta res als serveis de suggeriments de debò: per defecte responen «cap resultat».
     (proves/suggeriments.cjs hi posa després les seves respostes inventades, que passen al davant.) */
  await ctx.route((url) => Object.prototype.hasOwnProperty.call(FONTS_BUIDES, url.hostname), (ruta) => {
    const cap = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type,accept", "access-control-allow-methods": "GET, POST, OPTIONS" };
    if (ruta.request().method() === "OPTIONS") return ruta.fulfill({ status: 204, headers: cap });
    return ruta.fulfill({ status: 200, contentType: "application/json", headers: cap, body: JSON.stringify(FONTS_BUIDES[new URL(ruta.request().url()).hostname]) });
  });
  /* (ni tampoc cap imatge a Steam, Twitch, la botiga de Microsoft o Apple, d'on surten algunes portades) */
  await ctx.route((url) => IMATGES_BUIDES.indexOf(url.hostname) >= 0, (ruta) => ruta.fulfill({ status: 404, contentType: "text/plain", headers: { "access-control-allow-origin": "*" }, body: "" }));
  const pagina = await ctx.newPage();
  const errors = [];
  pagina.on("console", (m) => { if (m.type() === "error") errors.push("consola: " + m.text().slice(0, 300)); });
  pagina.on("pageerror", (e) => errors.push("error: " + e.message.slice(0, 300)));
  return { ctx, pagina, errors };
}
async function entrar(pagina, correu, clau) {
  await pagina.waitForSelector("#e-correo", { timeout: 15000 });
  await pagina.fill("#e-correo", correu);
  await pagina.fill("#e-clave", clau);
  await pagina.click("[data-entrar='correo']");
  await pagina.waitForFunction(() => window.MR && MR.store.estado.fase === "listo", null, { timeout: 20000 });
}
/* Recarregar just després de tancar un full: el «enrere» que en retira l'entrada de l'historial ha d'haver acabat, o la talla. */
async function recarregar(pagina) {
  await pagina.evaluate(() => new Promise((fet) => MR.capas.despues(fet)));
  await pagina.reload();
}
/* Tancar la sessió esborra la còpia del dispositiu i recarrega la pàgina: s'espera que hagi acabat. */
async function finsARecarregar(pagina, accio) {
  const carregada = pagina.waitForEvent("load", { timeout: 20000 });
  await accio();
  await carregada;
  await pagina.waitForFunction(() => window.MR && MR.store && MR.store.estado.fase === "sin_sesion", null, { timeout: 15000 });
  await pagina.waitForSelector("#e-correo");
}
const captura = (pagina, nom) => pagina.screenshot({ path: path.join(CAPTURES, nom + ".png") });
/* Elements que surten de l'amplada de la pantalla. */
async function desbordaments(pagina) {
  return pagina.evaluate(() => {
    const rars = [];
    const amplada = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > amplada + 1) rars.push("pàgina " + document.documentElement.scrollWidth);
    /* Dins de l'app només es desplaça el contingut: si la pàgina sencera es pot moure, la barra de baix i la
       columna de l'esquerra pugen amb ella. */
    if (document.querySelector(".app") && document.documentElement.scrollHeight > window.innerHeight + 1) rars.push("la pàgina sencera es desplaça: " + document.documentElement.scrollHeight + " > " + window.innerHeight);
    document.querySelectorAll(".principal *, .hoja *, .entrada-pagina *").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width && r.right > amplada + 1 && !el.closest(".carril, .fichas-cats, .faceta-ops, .tabla-caja, .solo-lector, .mapa-lienzo, .lt-vista")) rars.push(el.className + " " + Math.round(r.right));
    });
    return rars.slice(0, 5);
  });
}
/* Una imatge inventada (un degradat), per provar les portades sense fer servir cap imatge de ningú. */
async function imatgeDeProva(pagina, amplada, alcada) {
  const dades = await pagina.evaluate(([w, h]) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#257de0"); g.addColorStop(1, "#f2a600");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = "#fff"; x.font = "bold " + Math.round(w / 6) + "px sans-serif"; x.fillText("PROVA", w / 8, h / 2);
    return c.toDataURL("image/jpeg", 0.9).split(",")[1];
  }, [amplada || 600, alcada || 900]);
  return Buffer.from(dades, "base64");
}

/* Una prova llarga es pot fer per parts (BITACOLA_PART, que posa eines/proves.mjs). Sense dir-ne cap, es fan totes. */
const part = (n) => !process.env.BITACOLA_PART || process.env.BITACOLA_PART === String(n);

module.exports = { part, chromium, WEB, AUTH, FIRESTORE, EMULADOR, PROJECTE, CAPTURES, REGLES, REGLES_TANCADES, MOBIL, ORDINADOR,
  ok, resum, netejar, nouUsuari, posarRegles, dispositiu, entrar, recarregar, finsARecarregar, captura, desbordaments, imatgeDeProva, peticio };
