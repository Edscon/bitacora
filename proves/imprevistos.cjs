/* Imprevistos: una fitxa amb valors que aquesta versió de la web no coneix (un estat o una categoria nous, un format de
   dades més nou, camps amb una altra forma) no bloqueja res, es pot veure i no es reescriu; i si una pantalla o un full
   falla en pintar-se, surt un missatge amb un botó per recarregar i la resta de la web segueix viva.
   A mida de mòbil i d'ordinador (i el que es veu, també en fosc), amb dades inventades. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";
const BASE = c.FIRESTORE + "/v1/projects/" + c.PROJECTE + "/databases/(default)/documents/";
const ADMIN = { Authorization: "Bearer owner", "Content-Type": "application/json" };
/* (els errors que provoquen les proves mateixes surten a la consola: no compten) */
const filtreErrors = (e) => !/Failed to load resource|400 \(Bad Request\)|al pintar|prova:/.test(e);

function valor(x) {
  if (x === null) return { nullValue: null };
  if (typeof x === "string") return { stringValue: x };
  if (typeof x === "boolean") return { booleanValue: x };
  if (typeof x === "number") return Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x };
  if (Array.isArray(x)) return { arrayValue: { values: x.map(valor) } };
  const camps = {}; Object.keys(x).forEach((k) => { camps[k] = valor(x[k]); });
  return { mapValue: { fields: camps } };
}
const posar = (uid, id, dades) => c.peticio(BASE + "usuarios/" + uid + "/fichas?documentId=" + id, { method: "POST", headers: ADMIN, body: JSON.stringify(valor(dades).mapValue) });
/* El que hi ha de debò al servidor: de cada fitxa, quan es va escriure per última vegada. */
async function escritures(uid) {
  const r = await c.peticio(BASE + "usuarios/" + uid + "/fichas?pageSize=300", { headers: ADMIN });
  const o = {}; (r.documents || []).forEach((d) => { o[d.name.split("/").pop()] = d.updateTime; });
  return o;
}

const ARA = Date.now();
const FITXES = {
  normal0001: { titulo: "Fitxa normal", categoria: "libros", estado: "terminado", inicio: null, fin: "2024-05-01", nota: 8, veredicto: "gusto", veredictoManual: false, subnotas: {}, opinion: "",
    etiquetas: [], con: [], favorito: false, det: {}, prioridad: null, recomendado: "", motivo: "", portada: null,
    veces: [{ id: "vegada0001", fecha: "2025-03-03", nota: 9, comentario: "Segona lectura" }], v: 1, creado: ARA - 5000, modificado: ARA - 5000 },
  /* un estat que aquesta versió no té */
  estatnou001: { titulo: "Estat nou", categoria: "series", estado: "en_pausa", inicio: "2025-01-10", fin: null, nota: 7, veredicto: "gusto", veredictoManual: false, subnotas: {},
    opinion: "Opinió que no s'ha de perdre", etiquetas: ["etiqueta"], con: [], favorito: false, det: { plataforma: ["Netflix"] }, prioridad: null, recomendado: "", motivo: "", portada: null,
    v: 1, creado: ARA - 4000, modificado: ARA - 4000 },
  /* una categoria que aquesta versió no té, amb camps seus */
  categnova01: { titulo: "Categoria nova", categoria: "podcasts", estado: "terminado", inicio: null, fin: "2025-02-02", nota: 6, veredicto: "regular", veredictoManual: false, subnotas: {},
    opinion: "", etiquetas: [], con: [], favorito: false, det: { episodis: 12 }, prioridad: null, recomendado: "", motivo: "", portada: null, v: 1, creado: ARA - 3000, modificado: ARA - 3000 },
  /* desada per un format de dades més nou */
  formatnou01: { titulo: "Format més nou", categoria: "libros", estado: "terminado", inicio: null, fin: "2025-04-04", nota: 9, novetat: { a: 1 }, v: 99, creado: ARA - 2000, modificado: ARA - 2000 },
  /* camps amb una forma que no toca (algú ha remenat la base de dades a mà) */
  formesrares: { titulo: 42, categoria: "peliculas", estado: "terminado", inicio: 7, fin: 20240101, nota: "nou", subnotas: [1, 2], opinion: null, etiquetas: "no és una llista", con: 7,
    det: "tampoc", veces: "res", portada: 5, borrado: true, favorito: "sí", creado: ARA - 1000, modificado: ARA - 1000 }
};
const NO_ENTESES = [["Estat nou", "estatnou001"], ["Categoria nova", "categnova01"], ["Format més nou", "formatnou01"]];

async function preparar(navegador, mida, opcions) {
  await c.netejar();
  const usuari = await c.nouUsuari("anna@example.com", CLAU);
  for (const id of Object.keys(FITXES)) await posar(usuari.uid, id, FITXES[id]);
  const D = await c.dispositiu(navegador, mida, opcions);
  const p = D.pagina;
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(() => { MR.faltan = new Set(); });
  const anar = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(300); };
  const obrir = async (titol) => { await p.click(".tarjeta[aria-label^=\"" + titol + ",\"]"); await p.waitForSelector(".hoja"); await p.waitForTimeout(150); };
  const tancar = async () => { await p.click(".hoja-cab button[aria-label='Tanca']"); await p.waitForFunction(() => !document.querySelector(".hoja")); await p.waitForTimeout(200); };
  return { usuari, D, p, anar, obrir, tancar };
}

async function recorregut(navegador, nom, mida) {
  console.log("\n== imprevistos · " + nom + " " + mida.width + "x" + mida.height);
  const mobil = mida.width < 900;
  const { usuari, D, p, anar, obrir, tancar } = await preparar(navegador, mida);
  const abans = await escritures(usuari.uid);
  const fallades = () => p.locator("[data-fallo]").count();
  const viva = async () => { await anar("fichas"); return (await p.locator(".tarjeta").count()) === 5 && (await fallades()) === 0; };

  /* ================= fitxes que aquesta versió no entén ================= */
  ok("la web s'obre amb totes les fitxes, també les que no entén", await p.evaluate(() => MR.store.estado.fase === "listo" && MR.store.activas().length === 5 && MR.store.papelera().length === 0));
  for (const ruta of ["inicio", "fichas", "series", "peliculas", "pendientes", "tiempo", "ajustes", "papelera"]) {
    await anar(ruta);
    ok("«" + ruta + "» es pinta sense fallar", (await fallades()) === 0 && (await p.locator(".principal .pagina, .principal .lt-pagina, .principal > *").count()) > 0);
  }
  await anar("fichas");
  ok("la llista les ensenya totes", (await p.locator(".tarjeta").count()) === 5);
  await p.click("[data-vista='tabla']"); await p.waitForSelector("table.tabla");
  ok("i la taula també", (await p.locator("table.tabla tbody tr").count()) === 5);
  await p.click("[data-vista='rejilla']"); await p.waitForSelector(".tarjeta");
  await p.fill(mobil ? ".principal input[type='search']" : "#buscar-global", "opinió que no");
  await p.waitForFunction(() => document.querySelectorAll(".tarjeta").length === 1);
  ok("la cerca hi troba el que tenen escrit", (await p.getAttribute(".tarjeta", "aria-label")).indexOf("Estat nou,") === 0);
  await p.fill(mobil ? ".principal input[type='search']" : "#buscar-global", "");
  await p.waitForFunction(() => document.querySelectorAll(".tarjeta").length === 5);

  for (const [titol] of NO_ENTESES) {
    await obrir(titol);
    const full = await p.evaluate(() => ({
      titol: document.querySelector(".hoja h3") ? document.querySelector(".hoja h3").textContent : "",
      avis: document.querySelector("[data-no-entendida]") ? document.querySelector("[data-no-entendida]").textContent.replace(/\s+/g, " ").trim() : "",
      botons: document.querySelectorAll(".hoja [data-accion]").length, text: document.querySelector(".hoja").textContent
    }));
    ok("«" + titol + "» s'obre i diu que aquesta versió no l'entén", full.titol === titol && full.avis.indexOf("Aquesta fitxa té alguna cosa que aquesta versió de la web no entén") === 0, full.avis || full.titol);
    ok("«" + titol + "»: només es pot veure (cap botó per canviar-la)", full.botons === 0, String(full.botons));
    if (titol === "Estat nou") {
      ok("s'hi veu el que té escrit i l'estat tal com ve", full.text.includes("Opinió que no s'ha de perdre") && full.text.includes("en_pausa"));
      await c.captura(p, "imprevistos-" + nom + "-01-fitxa-no-entesa");
    }
    await tancar();
  }
  /* ni tan sols des de fora de la fitxa es poden canviar */
  const intents = await p.evaluate(async () => {
    const r = [];
    try { await MR.store.aPapelera("estatnou001"); r.push("desada"); } catch (e) { r.push(e.mensaje || "error"); }
    try { const f = MR.clonar(MR.store.ficha("categnova01")); f.favorito = true; await MR.store.guardar(f); r.push("desada"); } catch (e) { r.push(e.mensaje || "error"); }
    try { const f = MR.clonar(MR.store.ficha("formatnou01")); f.titulo = "Canviada"; await MR.store.guardar(f); r.push("desada"); } catch (e) { r.push(e.mensaje || "error"); }
    return r;
  });
  ok("desar-ne una es rebutja amb un missatge clar", intents.length === 3 && intents.every((m) => m === "Aquesta fitxa té alguna cosa que aquesta versió de la web no entén i aquí no es pot canviar."), intents.join(" | "));

  /* camps amb una altra forma: es veu i es pot fer servir com qualsevol altra */
  await obrir("42");
  ok("una fitxa amb camps d'una altra forma s'obre com qualsevol altra", (await p.textContent(".hoja h3")) === "42" && (await p.locator("[data-no-entendida]").count()) === 0 && (await p.locator("[data-accion='editar']").count()) === 1);
  await tancar();

  /* la resta funciona com sempre */
  await obrir("Fitxa normal");
  await p.click("[data-accion='favorito']");
  await p.waitForFunction(() => MR.store.ficha("normal0001").favorito === true && MR.store.estado.guardando === 0);
  ok("les altres fitxes es poden canviar com sempre", true);
  await tancar();
  await p.waitForFunction(() => MR.store.estado.sinSubir === 0 && MR.store.estado.guardando === 0, null, { timeout: 20000 });
  await p.waitForTimeout(500);
  const despres = await escritures(usuari.uid);
  const tocades = Object.keys(abans).filter((id) => abans[id] !== despres[id]);
  ok("al servidor no s'ha reescrit cap fitxa que no s'hagi canviat a mà", Object.keys(despres).length === 5 && tocades.join() === "normal0001", tocades.join());

  /* ================= alguna cosa no es pot desar i no se'n sap el motiu ================= */
  await anar("libros"); await p.click(".tarjeta[aria-label^='Fitxa normal']"); await p.waitForSelector(".hoja [data-accion='favorito']");
  await p.evaluate(() => { window.__guardar = MR.store.guardar; MR.store.guardar = () => Promise.reject(new Error("prova")); });
  await p.click(".hoja [data-accion='favorito']"); await p.waitForSelector(".aviso.error");
  ok("si no se sap per què ha fallat, almenys diu què fer", (await p.textContent(".aviso.error")).trim() === "No s'ha pogut completar. Torna-ho a provar.", await p.textContent(".aviso.error"));
  await p.evaluate(() => { MR.store.guardar = window.__guardar; });
  await tancar();

  /* un avís d'abans no tapa els camps del formulari */
  await p.evaluate(() => MR.avisar("Ja està", { accion: { texto: "Desfés", hacer: function () {} } })); await p.waitForSelector(".aviso:has-text('Ja està')");
  await p.click(mobil ? ".nav-mas" : ".lateral .boton"); await p.waitForSelector("#f-titulo");
  ok("en obrir el formulari, l'avís d'abans se'n va", (await p.locator(".aviso:has-text('Ja està')").count()) === 0);
  await p.click(".hoja-cab button[aria-label='Tanca']"); await p.waitForFunction(() => !document.querySelector(".hoja")); await p.waitForTimeout(200);

  /* ================= una pantalla que falla en pintar-se ================= */
  await p.evaluate(() => { window.__bona = MR.vistas.Pendientes; MR.vistas.Pendientes = function () { throw new Error("prova: pantalla"); }; });
  await anar("pendientes");
  ok("si una pantalla falla, al seu lloc surt un missatge amb un botó per recarregar", (await p.locator(".principal [data-fallo]").count()) === 1
    && (await p.textContent(".principal [data-fallo] h3")) === "Alguna cosa ha fallat" && (await p.textContent(".principal [data-fallo] [data-accion='recargar']")).trim() === "Recarrega");
  ok("i la navegació segueix al seu lloc", (await p.locator(mobil ? ".navinf button" : ".lateral .nav-item").count()) > 3);
  await c.captura(p, "imprevistos-" + nom + "-02-pantalla-fallada");
  ok("la resta de la web segueix viva: la llista de fitxes s'obre", await viva());
  await obrir("Fitxa normal");
  ok("i les fitxes també", (await p.textContent(".hoja h3")) === "Fitxa normal");
  await tancar();
  await anar("pendientes");
  ok("la pantalla que falla ho continua dient en tornar-hi", (await fallades()) === 1);
  await p.evaluate(() => { MR.vistas.Pendientes = window.__bona; });
  await anar("fichas"); await anar("pendientes");
  ok("quan deixa de fallar, es torna a veure bé", (await fallades()) === 0 && (await p.locator(".principal .pagina").count()) === 1);

  /* ================= un full que falla: la fitxa oberta i el formulari ================= */
  await anar("fichas");
  await p.evaluate(() => { window.__bona = MR.vistas.FichaAbierta; MR.vistas.FichaAbierta = function () { throw new Error("prova: fitxa"); }; });
  await p.click(".tarjeta[aria-label^='Fitxa normal,']");
  await p.waitForSelector(".hoja [data-fallo]");
  ok("si una fitxa falla en obrir-se, el full ho diu i la llista de darrere segueix sencera", (await p.locator(".hoja [data-fallo] [data-accion='recargar']").count()) === 1 && (await p.locator(".tarjeta").count()) === 5);
  await c.captura(p, "imprevistos-" + nom + "-03-fitxa-fallada");
  await tancar();
  ok("i es pot tancar", (await p.locator(".hoja").count()) === 0);
  await p.click(".tarjeta[aria-label^='Fitxa normal,']"); await p.waitForSelector(".hoja [data-fallo]");
  await p.waitForFunction(() => !!(history.state && history.state.capa));
  await p.goBack(); await p.waitForFunction(() => !document.querySelector(".hoja"));
  ok("també amb el botó enrere", (await p.evaluate(() => location.hash)) === "#fichas");
  await p.evaluate(() => { MR.vistas.FichaAbierta = window.__bona; });
  await obrir("Fitxa normal");
  ok("quan deixa de fallar, la fitxa s'obre bé", (await p.textContent(".hoja h3")) === "Fitxa normal" && (await fallades()) === 0);
  await tancar();

  await p.evaluate(() => { window.__bona = MR.ui.Formulario; MR.ui.Formulario = function () { throw new Error("prova: formulari"); }; });
  if (mobil) await p.click(".nav-mas"); else await p.click(".lateral .boton");
  await p.waitForSelector(".hoja [data-fallo]");
  ok("si el formulari falla, el full ho diu i es pot tancar", (await p.locator("#f-titulo").count()) === 0);
  await tancar();
  await p.evaluate(() => { MR.ui.Formulario = window.__bona; });
  if (mobil) await p.click(".nav-mas"); else await p.click(".lateral .boton");
  await p.waitForSelector("#f-titulo");
  ok("i després el formulari torna a obrir-se", (await fallades()) === 0);
  await tancar();

  const falten = await p.evaluate(() => Array.from(MR.faltan));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 5).join(" | "));

  /* el botó «Recarrega» */
  await p.evaluate(() => { MR.vistas.Pendientes = function () { throw new Error("prova: pantalla"); }; });
  await anar("pendientes");
  const carregada = p.waitForEvent("load", { timeout: 20000 });
  await p.click("[data-fallo] [data-accion='recargar']");
  await carregada;
  await p.waitForFunction(() => window.MR && MR.store.estado.fase === "listo", null, { timeout: 20000 });
  await p.waitForSelector(".principal .pagina");
  ok("«Recarrega» torna a carregar la web i la pantalla es veu bé", (await fallades()) === 0 && (await p.evaluate(() => location.hash)) === "#pendientes");

  ok("sense errors a la consola (tret dels provocats)", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).slice(0, 4).join(" || "));
  await D.ctx.close();
}

/* El que es veu de nou, en fosc. */
async function enFosc(navegador) {
  console.log("\n== imprevistos · en fosc");
  const { D, p, anar, obrir, tancar } = await preparar(navegador, c.MOBIL, { tema: "dark" });
  await anar("fichas");
  await obrir("Estat nou");
  const avis = await p.evaluate(() => { const s = getComputedStyle(document.querySelector("[data-no-entendida]")); return s.backgroundColor + " " + s.color; });
  ok("en fosc, l'avís de la fitxa no entesa fa servir els colors foscos", avis === "rgb(58, 46, 16) rgb(243, 201, 105)", avis);
  await c.captura(p, "imprevistos-fosc-01-fitxa-no-entesa");
  await tancar();
  await p.evaluate(() => { MR.vistas.Pendientes = function () { throw new Error("prova: pantalla"); }; });
  await anar("pendientes");
  await p.waitForSelector("[data-fallo]");
  const fons = await p.evaluate(() => getComputedStyle(document.querySelector("[data-fallo] p")).color);
  ok("i el missatge d'una pantalla que falla, també", fons === "rgb(166, 169, 176)", fons);
  await c.captura(p, "imprevistos-fosc-02-pantalla-fallada");
  ok("sense desbordaments", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await D.ctx.close();
}

(async () => {
  const navegador = await c.chromium.launch();
  await recorregut(navegador, "mobil", c.MOBIL);
  await recorregut(navegador, "ordinador", c.ORDINADOR);
  await enFosc(navegador);
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
