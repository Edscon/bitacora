/* Executa les proves automàtiques (proves/*.cjs), una darrere l'altra:
       cd eines && npm test                  (totes)
       cd eines && npm test -- sessio pwa    (només aquestes)
   Engega el que falti i ho atura en acabar: els emuladors de Firebase i el servidor local.
   Si ja els tens engegats, fa servir els teus i no els toca. Surt amb error si alguna prova falla. */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const eines = dirname(fileURLToPath(import.meta.url));
const arrel = join(eines, "..");
const SUITES = ["sessio", "dades", "pwa", "general", "fulls", "imprevistos", "dispositiu", "mapa", "lectura", "suggeriments", "fase2", "temps"];
const WEB = process.env.BITACOLA_WEB || "http://127.0.0.1:8765/";
const EMULADORS = ["http://127.0.0.1:9099/", "http://127.0.0.1:8080/"];

const args = process.argv.slice(2);
const dins = args.includes("--dins");   /* ja som dins de «firebase emulators:exec» */
const triades = args.filter((a) => !a.startsWith("--"));
const desconegudes = triades.filter((s) => !SUITES.includes(s));
if (desconegudes.length) {
  console.error("No conec aquesta prova: " + desconegudes.join(", ") + ". Les que hi ha: " + SUITES.join(", ") + ".");
  process.exit(2);
}
const suites = triades.length ? SUITES.filter((s) => triades.includes(s)) : SUITES;

async function respon(url) {
  try { await fetch(url, { signal: AbortSignal.timeout(1500) }); return true; } catch (e) { return false; }
}
async function totsResponen(urls) {
  for (const u of urls) if (!(await respon(u))) return false;
  return true;
}
function acabat(proces) { return new Promise((ok) => proces.on("close", (codi) => ok(codi === null ? 1 : codi))); }
function durada(ms) {
  const s = Math.round(ms / 1000);
  return s < 60 ? s + " s" : Math.floor(s / 60) + " min " + (s % 60) + " s";
}

if (!dins && !(await totsResponen(EMULADORS))) {
  /* Sense emuladors: «firebase emulators:exec» els engega, torna a cridar aquest fitxer i els atura. */
  const firebase = join(eines, "node_modules", "firebase-tools", "lib", "bin", "firebase.js");
  if (!existsSync(firebase)) { console.error("Falten les eines: executa «npm install» dins d'eines/."); process.exit(2); }
  const ordre = ["node", "proves.mjs", "--dins"].concat(suites).join(" ");
  const fb = spawn(process.execPath, [firebase, "emulators:exec", "--project", "demo-bitacola", "--only", "auth,firestore", ordre],
    { cwd: eines, stdio: "inherit" });
  process.exit(await acabat(fb));
}

/* El servidor de la web, si no n'hi ha cap d'engegat. */
let servidor = null;
function aturar() { if (servidor) { servidor.kill(); servidor = null; } }
process.on("exit", aturar);
process.on("SIGINT", () => { aturar(); process.exit(130); });
if (!(await respon(WEB))) {
  servidor = spawn(process.execPath, [join(eines, "servidor.mjs"), new URL(WEB).port || "80"], { stdio: "ignore" });
  const limit = Date.now() + 10000;
  while (!(await respon(WEB))) {
    if (Date.now() > limit) { console.error("El servidor local no respon a " + WEB); process.exit(2); }
    await new Promise((ok) => setTimeout(ok, 200));
  }
}

/* Cada prova escriu el seu resum («57 comprovacions, 0 fallades»): es deixa passar tot i se'n pren nota. */
async function executa(suite) {
  const proces = spawn(process.execPath, [join(arrel, "proves", suite + ".cjs")], { cwd: arrel, stdio: ["ignore", "pipe", "inherit"] });
  let text = "";
  proces.stdout.on("data", (tros) => { process.stdout.write(tros); text = (text + tros).slice(-4000); });
  const codi = await acabat(proces);
  const resums = [...text.matchAll(/(\d+) comprovacions, (\d+) fallades/g)].pop();
  return { codi, comprovacions: resums ? Number(resums[1]) : 0, fallades: resums ? Number(resums[2]) : 0 };
}

const resultats = [];
const inici = Date.now();
for (const suite of suites) {
  console.log("\n════ " + suite + " ════");
  const t0 = Date.now();
  const r = await executa(suite);
  resultats.push({ suite, ms: Date.now() - t0, ...r });
}
aturar();

console.log("\n════ Resum ════");
for (const r of resultats) {
  const be = r.codi === 0 && r.comprovacions > 0;
  console.log((be ? "  ok     " : "  FALLA  ") + r.suite.padEnd(14) + String(r.comprovacions).padStart(5) + " comprovacions"
    + (r.fallades ? ", " + r.fallades + " fallades" : "") + (!be && !r.fallades ? " (la prova s'ha interromput)" : "") + "  ·  " + durada(r.ms));
}
const malament = resultats.filter((r) => r.codi !== 0 || !r.comprovacions);
const total = resultats.reduce((n, r) => n + r.comprovacions, 0), fallades = resultats.reduce((n, r) => n + r.fallades, 0);
console.log("\n" + resultats.length + (resultats.length === 1 ? " prova, " : " proves, ") + total + " comprovacions, " + fallades + " fallades"
  + (malament.length ? " · amb problemes: " + malament.map((r) => r.suite).join(", ") : "") + "  (" + durada(Date.now() - inici) + ")");
process.exit(malament.length ? 1 : 0);
