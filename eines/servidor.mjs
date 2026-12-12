/* Servidor local per veure la web a l'ordinador o per a les proves:
       node eines/servidor.mjs [port]        (per defecte, 8765)
   Serveix la carpeta del projecte tal com ho farà GitHub Pages. */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, normalize, extname, dirname, sep } from "node:path";
import { fileURLToPath } from "node:url";

const arrel = join(dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.argv[2]) || 8765;
const TIPUS = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2"
};
const AMAGATS = ["eines", "proves", "node_modules", ".git"];

createServer(async (peticio, resposta) => {
  try {
    let cami = decodeURIComponent(new URL(peticio.url, "http://x").pathname);
    if (cami.endsWith("/")) cami += "index.html";
    const relatiu = normalize(cami).replace(/^[/\\]+/, "");
    if (relatiu.startsWith("..") || AMAGATS.includes(relatiu.split(sep)[0])) throw new Error("fora");
    const fitxer = join(arrel, relatiu);
    if (!(await stat(fitxer)).isFile()) throw new Error("no és un fitxer");
    resposta.writeHead(200, { "Content-Type": TIPUS[extname(fitxer)] || "application/octet-stream", "Cache-Control": "no-cache" });
    resposta.end(await readFile(fitxer));
  } catch (e) {
    resposta.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    resposta.end("No trobat");
  }
}).listen(port, "127.0.0.1", () => console.log("Bitàcola a http://127.0.0.1:" + port + "/"));
