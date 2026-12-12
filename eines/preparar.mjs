/* Posa al dia el service worker (sw.js): la llista de fitxers que es desen al dispositiu
   i una empremta del seu contingut. S'ha d'executar abans de publicar qualsevol canvi:
       node eines/preparar.mjs
   Amb --comprova no escriu res i surt amb error si sw.js no està al dia. */
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const arrel = join(dirname(fileURLToPath(import.meta.url)), "..");
const carpetes = ["css", "js", "vendor", "fonts", "icones"];
const fitxers = ["index.html", "manifest.webmanifest"];
for (const c of carpetes) {
  for (const f of readdirSync(join(arrel, c)).sort()) {
    if (f.startsWith(".")) continue;
    if (statSync(join(arrel, c, f)).isFile()) fitxers.push(c + "/" + f);
  }
}
const empremta = createHash("sha256");
for (const f of fitxers) { empremta.update(f + "\n"); empremta.update(readFileSync(join(arrel, f))); }
const versio = empremta.digest("hex").slice(0, 12);
/* index.html es desa com «./» (l'adreça de la web); la resta, amb el seu camí. */
const llista = ["./"].concat(fitxers.filter((f) => f !== "index.html"));

const cami = join(arrel, "sw.js");
const abans = readFileSync(cami, "utf8");
const despres = abans
  .replace(/^const VERSIO = .*$/m, "const VERSIO = " + JSON.stringify(versio) + ";")
  .replace(/^const FITXERS = \[[\s\S]*?\];$/m, "const FITXERS = [\n" + llista.map((f) => "  " + JSON.stringify(f)).join(",\n") + "\n];");

if (process.argv.includes("--comprova")) {
  if (abans !== despres) { console.error("sw.js no està al dia: executa «node eines/preparar.mjs»."); process.exit(1); }
  console.log("sw.js al dia (" + versio + ", " + llista.length + " fitxers)");
} else {
  if (abans !== despres) writeFileSync(cami, despres);
  console.log("sw.js " + (abans !== despres ? "actualitzat" : "ja estava al dia") + " (" + versio + ", " + llista.length + " fitxers)");
}
