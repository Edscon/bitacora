/* Dibuixa les icones de l'app (carpeta icones/) amb un navegador sense finestra.
   Només cal tornar-lo a executar si es canvia el dibuix:  node eines/icones.cjs
   Necessita Playwright instal·lat (npm i -D playwright, o el que ja tingui l'ordinador). */
const path = require("path");
const { chromium } = require("playwright");

const VERD = "#0a9a88";
const FONS = "#f1f2f4"; /* el color de fons de la web, per a les icones que no poden ser transparents */
/* El llibre obert és la icona «book-open» de Lucide (llicència ISC), amb el traç una mica més gruixut. */
const LLIBRE = ["M12 7v14", "M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"];
/* Tot es dibuixa sobre un quadrat de 512 i s'escala. Només el llibre és verd; el fons és transparent,
   o del color de fons de la web («ple») on el sistema obliga a tenir-ne i hi retalla la forma.
   «amplada» és la part del quadrat que ocupa el llibre d'una banda a l'altra (el dibuix fa 20 de 24 unitats). */
function dibuix(opcions) {
  const e = (512 * opcions.amplada) / 20;
  const fons = opcions.ple ? `<rect width="512" height="512" fill="${FONS}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${fons}
    <g transform="translate(${256 - 12 * e} ${256 - 12 * e}) scale(${e})" fill="none" stroke="${VERD}" stroke-width="${opcions.gruix || 2.2}" stroke-linecap="round" stroke-linejoin="round">${LLIBRE.map((d) => `<path d="${d}"/>`).join("")}</g></svg>`;
}
function mes() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" rx="48" fill="${FONS}"/>
    <path d="M48 26v44M26 48h44" stroke="${VERD}" stroke-width="9" stroke-linecap="round"/></svg>`;
}
/* Mides del llibre dins de cada icona:
   - «maskable» (Android): el sistema en retalla les vores i hi dona forma de cercle o de quadrat arrodonit,
     així que el llibre ha de quedar ben endins.
   - iPhone: es veu el quadrat sencer amb les cantonades arrodonides. Es desa a 512 perquè es vegi nítida
     també quan el telèfon ensenya les icones grans.
   - transparents: per a l'escriptori i la pantalla d'arrencada; el favicon omple més perquè es veu molt petit. */
const MASCARA = { ple: true, amplada: 0.42 };
const POMA = { ple: true, amplada: 0.46 };
const LLIURE = { amplada: 0.6 };
const PESTANYA = { amplada: 0.82, gruix: 2.4 };
const ICONES = [
  { nom: "icona-192.png", mida: 192, svg: dibuix(LLIURE) },
  { nom: "icona-512.png", mida: 512, svg: dibuix(LLIURE) },
  { nom: "icona-maskable-192.png", mida: 192, svg: dibuix(MASCARA) },
  { nom: "icona-maskable-512.png", mida: 512, svg: dibuix(MASCARA) },
  { nom: "apple-touch-icon.png", mida: 512, svg: dibuix(POMA) },
  { nom: "favicon.png", mida: 48, svg: dibuix(PESTANYA) },
  { nom: "favicon-32.png", mida: 32, svg: dibuix(PESTANYA) },
  { nom: "drecera-afegir.png", mida: 96, svg: mes() }
];
/* El favicon també es desa com a dibuix vectorial, que es veu nítid a qualsevol mida. */
require("fs").writeFileSync(path.join(__dirname, "..", "icones", "favicon.svg"), dibuix(PESTANYA).replace(/\n\s+/g, "") + "\n");

(async () => {
  const navegador = await chromium.launch();
  const pagina = await navegador.newPage({ deviceScaleFactor: 1 });
  for (const i of ICONES) {
    await pagina.setViewportSize({ width: i.mida, height: i.mida });
    await pagina.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${i.mida}px;height:${i.mida}px}</style>${i.svg}`);
    await pagina.screenshot({ path: path.join(__dirname, "..", "icones", i.nom), omitBackground: true });
    console.log(i.nom);
  }
  await navegador.close();
})();
