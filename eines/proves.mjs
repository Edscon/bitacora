/* Executa les proves automàtiques (proves/*.cjs), unes quantes alhora:
       cd eines && npm test                  (totes)
       cd eines && npm test -- sessio pwa    (només aquestes)
       cd eines && npm test -- --carrils=1   (una darrere l'altra)
   Cada carril té els seus emuladors de Firebase, en uns ports propis: les proves buiden la base de dades i no
   es poden trepitjar (ni tocar els que tinguis engegats). El servidor de la web, que només llegeix, és per a tots:
   si ja n'hi ha un d'engegat, es fa servir. En acabar s'atura tot. Surt amb error si alguna prova falla. */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, copyFileSync, writeFileSync, rmSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir, cpus } from "node:os";
import { fileURLToPath } from "node:url";

const eines = dirname(fileURLToPath(import.meta.url));
const arrel = join(eines, "..");
/* De la més llarga a la més curta: així els carrils acaben gairebé alhora. Un fitxer de proves/ que no hi sigui també s'executa, al final. */
const SUITES = ["suggeriments", "mapa", "general", "fase2", "dades", "fulls", "lectura", "imprevistos", "temps", "resum", "llocs", "compartir", "viatges", "steam", "portades", "escrita", "frase", "aldia", "anilist", "arxius", "repetides", "copia", "etiquetes", "llistes", "diverses", "contrast", "pwa", "dispositiu", "sessio"];
SUITES.push(...readdirSync(join(arrel, "proves")).filter((f) => f.endsWith(".cjs") && f !== "comu.cjs").map((f) => f.slice(0, -4)).filter((s) => !SUITES.includes(s)));
/* Les més llargues van en dues parts (mòbil i ordinador), que es poden fer alhora: a la prova, «c.part(1)» i «c.part(2)». */
const EN_PARTS = ["suggeriments", "mapa", "general", "fase2", "fulls"];
const WEB = process.env.BITACOLA_WEB || "http://127.0.0.1:8765/";

const args = process.argv.slice(2);
const triades = args.filter((a) => !a.startsWith("--"));
const desconegudes = triades.filter((s) => !SUITES.includes(s));
if (desconegudes.length) {
  console.error("No conec aquesta prova: " + desconegudes.join(", ") + ". Les que hi ha: " + SUITES.join(", ") + ".");
  process.exit(2);
}
const suites = triades.length ? SUITES.filter((s) => triades.includes(s)) : SUITES;
const feines = suites.flatMap((s) => EN_PARTS.includes(s) ? [{ suite: s, part: "1" }, { suite: s, part: "2" }] : [{ suite: s, part: "" }]);
const demanats = Number((args.find((a) => a.startsWith("--carrils=")) || "").slice(10));
const CARRILS = Math.min(feines.length, demanats > 0 ? demanats : Math.max(1, Math.min(4, cpus().length)));

/* El temps màxim d'una prova: la més llarga tarda uns tres minuts. */
const LIMIT = Number(process.env.BITACOLA_LIMIT) || 8 * 60000;

async function respon(url) {
  try { await fetch(url, { signal: AbortSignal.timeout(1500) }); return true; } catch (e) { return false; }
}
async function espera(urls, limit, viu) {
  const fi = Date.now() + limit;
  for (const u of urls) while (!(await respon(u))) {
    if (Date.now() > fi || !viu()) return false;
    await new Promise((ok) => setTimeout(ok, 250));
  }
  return true;
}
function acabat(proces) { return new Promise((ok) => proces.on("close", (codi) => ok(codi === null ? 1 : codi))); }
function durada(ms) {
  const s = Math.round(ms / 1000);
  return s < 60 ? s + " s" : Math.floor(s / 60) + " min " + (s % 60) + " s";
}

/* El que s'ha engegat aquí, per aturar-ho sempre en acabar. */
const engegats = [], carpetes = [];
async function aturar() {
  await Promise.all(engegats.splice(0).map(async (p) => {
    if (p.exitCode !== null || p.signalCode !== null) return;
    const fi = acabat(p);
    p.kill("SIGINT");   /* (amb SIGINT, firebase atura també els seus emuladors) */
    await fi;
  }));
  carpetes.splice(0).forEach((c) => rmSync(c, { recursive: true, force: true }));
}
async function sortir(codi) { await aturar(); process.exit(codi); }
process.on("SIGINT", () => sortir(130));
process.on("SIGTERM", () => sortir(143));

const firebase = join(eines, "node_modules", "firebase-tools", "lib", "bin", "firebase.js");
if (!existsSync(firebase)) { console.error("Falten les eines: executa «npm install» dins d'eines/."); process.exit(2); }

/* Els emuladors d'un carril. Torna els ports quan ja responen. */
async function emuladors(n) {
  const base = 9200 + n * 10, ports = { auth: base, firestore: base + 1 };
  const urls = Object.values(ports).map((p) => "http://127.0.0.1:" + p + "/");
  for (const u of urls) if (await respon(u)) throw new Error("El port de " + u + " ja està ocupat.");
  const carpeta = mkdtempSync(join(tmpdir(), "bitacola-proves-"));
  carpetes.push(carpeta);
  copyFileSync(join(arrel, "firestore.rules"), join(carpeta, "firestore.rules"));
  writeFileSync(join(carpeta, "firebase.json"), JSON.stringify({ firestore: { rules: "firestore.rules" }, emulators: {
    auth: { host: "127.0.0.1", port: ports.auth }, firestore: { host: "127.0.0.1", port: ports.firestore, websocketPort: base + 2 },
    hub: { host: "127.0.0.1", port: base + 3 }, logging: { host: "127.0.0.1", port: base + 4 }, ui: { enabled: false }, singleProjectMode: true } }));
  const proces = spawn(process.execPath, [firebase, "emulators:start", "--project", "demo-bitacola", "--only", "auth,firestore"],
    { cwd: carpeta, stdio: ["ignore", "pipe", "pipe"], detached: true });   /* (detached: un Ctrl+C el gestiona aquest fitxer) */
  engegats.push(proces);
  let text = "";
  for (const s of [proces.stdout, proces.stderr]) s.on("data", (t) => { text = (text + t).slice(-3000); });
  if (!(await espera(urls, 120000, () => proces.exitCode === null))) throw new Error("Els emuladors no s'han engegat:\n" + text);
  return ports;
}

/* Cada prova escriu el seu resum («57 comprovacions, 0 fallades»). El que diu surt de cop quan acaba, per no barrejar-ho. */
async function executa({ suite, part }, ports) {
  const t0 = Date.now();
  const proces = spawn(process.execPath, [join(arrel, "proves", suite + ".cjs")], { cwd: arrel, stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, BITACOLA_WEB: WEB, BITACOLA_PART: part, BITACOLA_AUTH: String(ports.auth), BITACOLA_FIRESTORE: String(ports.firestore) } });
  engegats.push(proces);
  let text = "";
  for (const s of [proces.stdout, proces.stderr]) s.on("data", (t) => { text += t; });
  /* Una prova encallada no pot fer esperar per sempre: s'atura i s'ensenya el que portava escrit. */
  const rellotge = setTimeout(() => { text += "\nERROR DE PROVA: encallada; aturada al cap de " + durada(LIMIT) + ".\n"; proces.kill("SIGKILL"); }, LIMIT);
  const codi = await acabat(proces);
  clearTimeout(rellotge);
  console.log("\n════ " + suite + (part ? " (" + part + " de 2)" : "") + " ════\n" + text.trimEnd());
  const resums = [...text.matchAll(/(\d+) comprovacions, (\d+) fallades/g)].pop();
  return { suite, part, ms: Date.now() - t0, codi, comprovacions: resums ? Number(resums[1]) : 0, fallades: resums ? Number(resums[2]) : 0 };
}

const inici = Date.now(), resultats = [], cua = feines.slice();
try {
  if (!(await respon(WEB))) {
    const servidor = spawn(process.execPath, [join(eines, "servidor.mjs"), new URL(WEB).port || "80"], { stdio: "ignore" });
    engegats.push(servidor);
    if (!(await espera([WEB], 10000, () => servidor.exitCode === null))) throw new Error("El servidor local no respon a " + WEB);
  }
  await Promise.all(Array.from({ length: CARRILS }, async (_, n) => {
    const ports = await emuladors(n);
    while (cua.length) resultats.push(await executa(cua.shift(), ports));
  }));
} catch (e) {
  console.error(e.message);
  await sortir(2);
}
await aturar();

console.log("\n════ Resum ════");
resultats.sort((a, b) => SUITES.indexOf(a.suite) - SUITES.indexOf(b.suite) || a.part.localeCompare(b.part));
for (const r of resultats) {
  const be = r.codi === 0 && r.comprovacions > 0;
  console.log((be ? "  ok     " : "  FALLA  ") + (r.suite + (r.part && " " + r.part)).padEnd(14) + String(r.comprovacions).padStart(5) + " comprovacions"
    + (r.fallades ? ", " + r.fallades + " fallades" : "") + (!be && !r.fallades ? " (la prova s'ha interromput)" : "") + "  ·  " + durada(r.ms));
}
const malament = resultats.filter((r) => r.codi !== 0 || !r.comprovacions);
const total = resultats.reduce((n, r) => n + r.comprovacions, 0), fallades = resultats.reduce((n, r) => n + r.fallades, 0);
console.log("\n" + suites.length + (suites.length === 1 ? " prova, " : " proves, ") + total + " comprovacions, " + fallades + " fallades"
  + (malament.length ? " · amb problemes: " + [...new Set(malament.map((r) => r.suite))].join(", ") : "")
  + "  (" + durada(Date.now() - inici) + (CARRILS > 1 ? ", " + CARRILS + " alhora" : "") + ")");
process.exit(malament.length ? 1 : 0);
