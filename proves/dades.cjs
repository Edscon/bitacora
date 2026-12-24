/* Dades: el mateix a tots els dispositius, apuntar sense connexió, no perdre res si desar falla,
   portades, paperera, còpia de seguretat i configuració compartida. */
const c = require("./comu.cjs");
const fs = require("fs");
const { ok } = c;
const CLAU = "clau-de-prova-1";
const BASE = c.FIRESTORE + "/v1/projects/" + c.PROJECTE + "/databases/(default)/documents/";
const ADMIN = { Authorization: "Bearer owner", "Content-Type": "application/json" };

function llegirValor(v) {
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("nullValue" in v) return null;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(llegirValor);
  if ("mapValue" in v) return llegirCamps(v.mapValue.fields || {});
  return undefined;
}
function llegirCamps(camps) { const o = {}; Object.keys(camps || {}).forEach((k) => { o[k] = llegirValor(camps[k]); }); return o; }
function escriureValor(x) {
  if (x === null) return { nullValue: null };
  if (typeof x === "string") return { stringValue: x };
  if (typeof x === "boolean") return { booleanValue: x };
  if (typeof x === "number") return Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x };
  if (Array.isArray(x)) return { arrayValue: { values: x.map(escriureValor) } };
  const camps = {}; Object.keys(x).forEach((k) => { camps[k] = escriureValor(x[k]); });
  return { mapValue: { fields: camps } };
}
/* El que hi ha de debò al servidor (saltant-se les regles, com a administrador de l'emulador). */
async function alServidor(uid, coleccio) {
  const r = await c.peticio(BASE + "usuarios/" + uid + "/" + coleccio + "?pageSize=300", { headers: ADMIN });
  return (r.documents || []).map((d) => Object.assign(llegirCamps(d.fields), { id: d.name.split("/").pop(), _mida: JSON.stringify(d.fields).length }));
}
async function posarAlServidor(uid, coleccio, id, dades) {
  await c.peticio(BASE + "usuarios/" + uid + "/" + coleccio + "?documentId=" + id, { method: "POST", headers: ADMIN, body: JSON.stringify(escriureValor(dades).mapValue) });
}
const obrirFormulari = async (p, mobil) => { if (mobil) await p.click(".nav-mas"); else await p.click(".lateral .boton"); await p.waitForSelector("#f-titulo"); };
/* Prem «Desa», espera que el formulari es tanqui (senyal que s'ha desat) i torna l'últim avís que surt. */
async function desa(p) {
  await p.click("[data-guardar]");
  await p.waitForFunction(() => !document.querySelector("#f-titulo"), null, { timeout: 20000 });
  return p.evaluate(() => { const a = document.querySelectorAll(".aviso"); return a.length ? a[a.length - 1].textContent : ""; });
}
const obrirDetalls = async (p) => { if (!(await p.locator("#formulario-cuerpo details[open]").count())) await p.click("#formulario-cuerpo summary"); };
const teFitxa = (p, titol) => p.evaluate((t) => MR.store.activas().some((f) => f.titulo === t), titol);
const esperaFitxa = (p, titol, ms) => p.waitForFunction((t) => MR.store.activas().some((f) => f.titulo === t), titol, { timeout: ms || 15000 });
const sincronitzat = (p) => p.waitForFunction(() => MR.store.estado.sinSubir === 0 && MR.store.estado.guardando === 0 && !MR.store.estado.provisional, null, { timeout: 25000 });
const xip = (p) => p.getAttribute("[data-sinc]", "data-sinc");

async function principal(navegador) {
  console.log("\n== dades · mòbil i ordinador alhora");
  await c.netejar();
  const anna = await c.nouUsuari("anna@example.com", CLAU);
  const M = await c.dispositiu(navegador, c.MOBIL);
  const D = await c.dispositiu(navegador, c.ORDINADOR);
  const m = M.pagina, d = D.pagina;
  await m.goto(c.WEB); await c.entrar(m, "anna@example.com", CLAU);
  await d.goto(c.WEB); await c.entrar(d, "anna@example.com", CLAU);
  await m.evaluate(() => { MR.faltan = new Set(); });
  await d.evaluate(() => { MR.faltan = new Set(); });
  ok("el mòbil desa còpia al dispositiu", await m.evaluate(() => MR.nube.persistente === true));

  /* --- afegir de pressa al mòbil i veure-ho a l'ordinador --- */
  const t0 = Date.now();
  await obrirFormulari(m, true);
  await m.fill("#f-titulo", "Hades");
  let avisDesat = await desa(m);
  const ms = Date.now() - t0;
  ok("afegir amb títol i categoria n'hi ha prou (mòbil)", (await teFitxa(m, "Hades")) && avisDesat === "Fitxa desada", ms + " ms de robot · «" + avisDesat + "»");
  let servidor = await alServidor(anna.uid, "fichas");
  const hades = servidor.find((f) => f.titulo === "Hades");
  ok("la fitxa és al servidor, amb la data d'avui", !!hades && hades.categoria === "videojuegos" && hades.fin === await m.evaluate(() => MR.hoy()) && hades.estado === "terminado", JSON.stringify(hades && { c: hades.categoria, fin: hades.fin }));
  await esperaFitxa(d, "Hades");
  await d.evaluate(() => { location.hash = "fichas"; });
  await d.waitForSelector(".tarjeta[aria-label^='Hades']");
  ok("surt a l'ordinador sense recarregar", true);
  ok("el xip d'estat diu «desat»", (await xip(m)) === "bien" && (await xip(d)) === "bien");

  /* --- editar a l'ordinador i veure-ho al mòbil --- */
  await d.click(".tarjeta[aria-label^='Hades']");
  await d.waitForSelector(".hoja .ficha-cabeza");
  await d.click("[data-accion='editar']");
  await d.waitForSelector("#f-nota");
  await d.evaluate(() => { const el = document.querySelector("#f-nota"); el.value = "9"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  avisDesat = await desa(d);
  await m.waitForFunction(() => MR.store.activas().some((f) => f.titulo === "Hades" && f.nota === 9), null, { timeout: 15000 });
  ok("el canvi fet a l'ordinador arriba al mòbil", avisDesat === "Canvis desats", avisDesat);
  await d.keyboard.press("Escape");

  /* --- sense connexió al mòbil --- */
  await M.ctx.setOffline(true);
  await m.waitForFunction(() => MR.store.estado.enLinea === false);
  await obrirFormulari(m, true);
  await m.fill("#f-titulo", "Apuntada al metro");
  const t1 = Date.now();
  avisDesat = await desa(m);
  ok("sense connexió: es desa al dispositiu i ho diu", (await teFitxa(m, "Apuntada al metro")) && avisDesat.startsWith("Desada en aquest dispositiu"), (Date.now() - t1) + " ms · «" + avisDesat + "»");
  ok("el xip avisa que hi ha canvis sense pujar", (await xip(m)) === "sin_subir", await xip(m));
  await m.click("[data-sinc] button");
  ok("i, en tocar-lo, explica què passa", await m.waitForFunction(() => [...document.querySelectorAll(".avisos .aviso")].some((e) => e.textContent.includes("es pujaran quan torni la connexió")), null, { timeout: 5000 }).then(() => true, () => false));
  await m.waitForTimeout(400);
  await c.captura(m, "dades-mobil-01-sense-connexio");
  servidor = await alServidor(anna.uid, "fichas");
  ok("encara no és al servidor", !servidor.some((f) => f.titulo === "Apuntada al metro"));
  /* també es pot editar i enviar a la paperera sense connexió */
  await m.evaluate(() => { const f = MR.store.activas().find((x) => x.titulo === "Hades"); return MR.store.aPapelera(f.id); });
  ok("sense connexió també es pot enviar a la paperera", await m.evaluate(() => MR.store.papelera().some((f) => f.titulo === "Hades")));
  await M.ctx.setOffline(false);
  await sincronitzat(m);
  servidor = await alServidor(anna.uid, "fichas");
  ok("en tornar la connexió es puja sol", servidor.some((f) => f.titulo === "Apuntada al metro") && !!servidor.find((f) => f.titulo === "Hades").borrado);
  await esperaFitxa(d, "Apuntada al metro");
  ok("i arriba a l'ordinador", await d.waitForFunction(() => MR.store.papelera().some((f) => f.titulo === "Hades"), null, { timeout: 10000 }).then(() => true, () => false));   /* cada fitxa arriba pel seu compte */
  ok("el xip torna a «desat»", (await xip(m)) === "bien", await xip(m));
  await m.evaluate(() => { const f = MR.store.papelera().find((x) => x.titulo === "Hades"); return MR.store.restaurar(f.id); });
  await sincronitzat(m);

  /* --- el servidor rebutja el canvi amb connexió: avisa i conserva el text --- */
  await c.posarRegles(c.REGLES_TANCADES);
  await obrirFormulari(m, true);
  await m.fill("#f-titulo", "No hauria d'entrar");
  await m.click("[data-guardar]");
  await m.waitForSelector(".hoja-pie .error-campo", { timeout: 15000 });
  await c.captura(m, "dades-mobil-02-rebutjada");
  const avis = await m.textContent(".hoja-pie .error-campo");
  ok("si desar falla: avisa i el text continua al formulari", (await m.inputValue("#f-titulo")) === "No hauria d'entrar" && avis.includes("continua aquí"), avis);
  ok("no queda res a mitges", !(await teFitxa(m, "No hauria d'entrar")) && !(await alServidor(anna.uid, "fichas")).some((f) => f.titulo === "No hauria d'entrar"));
  await m.reload();
  await m.waitForSelector("#f-titulo", { timeout: 15000 });
  ok("en recarregar es recupera el que s'estava escrivint", (await m.inputValue("#f-titulo")) === "No hauria d'entrar" && (await m.textContent(".hoja")).includes("He recuperat"));
  await m.evaluate(() => { MR.faltan = new Set(); });
  await c.posarRegles(c.REGLES);
  avisDesat = await desa(m);
  await sincronitzat(m);
  ok("quan torna a funcionar, es desa", avisDesat === "Fitxa desada" && (await alServidor(anna.uid, "fichas")).some((f) => f.titulo === "No hauria d'entrar"), avisDesat);

  /* --- apuntada sense connexió i rebutjada després pel servidor: torna al formulari --- */
  await M.ctx.setOffline(true);
  await m.waitForFunction(() => MR.store.estado.enLinea === false);
  await obrirFormulari(m, true);
  await m.fill("#f-titulo", "Rebutjada més tard");
  avisDesat = await desa(m);
  ok("(apuntada sense connexió)", avisDesat.startsWith("Desada en aquest dispositiu") && await teFitxa(m, "Rebutjada més tard"), avisDesat);
  await obrirFormulari(m, true);
  await m.fill("#f-titulo", "Segona rebutjada");
  await desa(m);
  /* i mentre torna la connexió hi ha un altre formulari obert, a mig escriure */
  await obrirFormulari(m, true);
  await m.fill("#f-titulo", "A mig escriure");
  await c.posarRegles(c.REGLES_TANCADES);
  await M.ctx.setOffline(false);
  await m.waitForFunction(() => { try { return JSON.parse(localStorage.getItem("bitacora:rechazadas") || "[]").length === 2; } catch (e) { return false; } }, null, { timeout: 30000 });
  ok("rebutjades mentre escrius una altra cosa: no et trepitgen el formulari obert", (await m.inputValue("#f-titulo")) === "A mig escriure");
  ok("i un avís explica què ha passat", (await m.textContent(".principal .banda.aviso")).includes("No s'ha pogut pujar"));
  ok("mentrestant no consten com a desades", !(await teFitxa(m, "Rebutjada més tard")) && !(await alServidor(anna.uid, "fichas")).some((f) => /ebutjada/.test(f.titulo)));
  await c.posarRegles(c.REGLES);
  const desaIEspera = async (seguent) => { await m.click("[data-guardar]"); await m.waitForFunction((t) => { const i = document.querySelector("#f-titulo"); return i && i.value === t; }, seguent, { timeout: 20000 }); };
  await desaIEspera("Rebutjada més tard");
  await m.waitForSelector("[data-rechazada]");
  await m.waitForTimeout(300);
  await c.captura(m, "dades-mobil-03-rebutjada-tard");
  ok("en tancar el formulari s'obre la primera rebutjada, amb el que havies escrit", (await m.inputValue("#f-titulo")) === "Rebutjada més tard" && (await m.textContent("[data-rechazada]")).includes("la base de dades no ho ha acceptat"));
  await m.reload();
  await m.waitForSelector("#f-titulo", { timeout: 15000 });
  ok("si es recarrega la pàgina, continua allà", (await m.inputValue("#f-titulo")) === "Rebutjada més tard" && (await m.locator("[data-rechazada]").count()) === 1);
  await m.evaluate(() => { MR.faltan = new Set(); });
  await desaIEspera("Segona rebutjada");
  ok("i després la segona", (await m.locator("[data-rechazada]").count()) === 1);
  await desa(m);
  await sincronitzat(m);
  servidor = await alServidor(anna.uid, "fichas");
  ok("després es poden desar i arriben totes al servidor", ["Rebutjada més tard", "Segona rebutjada", "A mig escriure"].every((t) => servidor.filter((f) => f.titulo === t).length === 1), servidor.map((f) => f.titulo).join(", "));
  ok("l'avís desapareix i no queda res pendent", (await m.locator(".principal .banda.aviso").count()) === 0 && (await m.locator("#f-titulo").count()) === 0 && await m.evaluate(() => JSON.parse(localStorage.getItem("bitacora:rechazadas") || "[]").length === 0 && !localStorage.getItem("bitacora:borrador")));

  /* --- portades --- */
  const imatge = await c.imatgeDeProva(m, 800, 1200);
  await obrirFormulari(m, true);
  await m.fill("#f-titulo", "Amb portada");
  await obrirDetalls(m);
  await m.setInputFiles("#f-portada", { name: "portada.jpg", mimeType: "image/jpeg", buffer: imatge });
  await m.waitForSelector(".portada-campo img", { timeout: 20000 });
  await m.locator(".portada-campo").scrollIntoViewIfNeeded();
  await m.waitForTimeout(300);
  await c.captura(m, "dades-mobil-04-portada");
  await desa(m);
  await sincronitzat(m);
  let portades = await alServidor(anna.uid, "portadas");
  const amb = (await alServidor(anna.uid, "fichas")).find((f) => f.titulo === "Amb portada");
  ok("la portada es puja reduïda i la fitxa hi apunta", portades.length === 1 && portades[0].id === amb.portada && /^data:image\/jpeg;base64,/.test(portades[0].datos), portades.length + " · " + Math.round(portades[0].datos.length / 1024) + " KB");
  await esperaFitxa(d, "Amb portada");
  await d.waitForSelector(".tarjeta[aria-label^='Amb portada'] img[src^='data:image/jpeg']", { timeout: 15000 });
  ok("l'altre dispositiu veu la mateixa portada", true);
  await d.waitForTimeout(300);
  await c.captura(d, "dades-ordinador-01-llista");
  /* canviar la portada esborra l'antiga */
  await d.click(".tarjeta[aria-label^='Amb portada']");
  await d.waitForSelector(".hoja .ficha-cabeza");
  await d.click("[data-accion='editar']");
  await d.waitForSelector("#f-titulo");
  await obrirDetalls(d);
  const srcVell = await d.getAttribute(".portada-campo img", "src");
  await d.setInputFiles("#f-portada", { name: "altra.jpg", mimeType: "image/jpeg", buffer: await c.imatgeDeProva(d, 500, 500) });
  await d.waitForFunction((vell) => { const i = document.querySelector(".portada-campo img"); return i && i.getAttribute("src") !== vell && !document.querySelector("[data-guardar]").disabled; }, srcVell, { timeout: 20000 });
  await desa(d);
  await sincronitzat(d);
  await d.waitForTimeout(800);
  portades = await alServidor(anna.uid, "portadas");
  const amb2 = (await alServidor(anna.uid, "fichas")).find((f) => f.titulo === "Amb portada");
  ok("en canviar la portada no queda l'antiga ocupant espai", portades.length === 1 && portades[0].id === amb2.portada && amb2.portada !== amb.portada, portades.length + " portades");
  await d.keyboard.press("Escape");
  /* pujar una imatge i descartar el formulari no deixa res */
  await obrirFormulari(d, false);
  await d.fill("#f-titulo", "Descartada");
  await obrirDetalls(d);
  await d.setInputFiles("#f-portada", { name: "x.jpg", mimeType: "image/jpeg", buffer: imatge });
  await d.waitForSelector(".portada-campo img", { timeout: 20000 });
  await d.waitForFunction(() => !document.querySelector("[data-guardar]").disabled);
  await d.click(".hoja-pie .boton.secundario");
  await d.waitForSelector(".dialogo");
  await d.click(".dialogo .boton.peligro");
  await sincronitzat(d);
  await d.waitForTimeout(800);
  ok("descartar un formulari amb imatge pujada no deixa la imatge", (await alServidor(anna.uid, "portadas")).length === 1, String((await alServidor(anna.uid, "portadas")).length));
  /* una imatge enorme i molt difícil de comprimir: o entra reduïda o s'explica, però no es trenca res */
  const soroll = await d.evaluate(() => {
    const cv = document.createElement("canvas"); cv.width = 2400; cv.height = 3200;
    const x = cv.getContext("2d"); const im = x.createImageData(2400, 3200);
    for (let i = 0; i < im.data.length; i += 4) { im.data[i] = Math.random() * 255; im.data[i + 1] = Math.random() * 255; im.data[i + 2] = Math.random() * 255; im.data[i + 3] = 255; }
    x.putImageData(im, 0, 0);
    return cv.toDataURL("image/jpeg", 0.95).split(",")[1];
  });
  await obrirFormulari(d, false);
  await d.fill("#f-titulo", "Imatge enorme");
  await obrirDetalls(d);
  await d.setInputFiles("#f-portada", { name: "soroll.jpg", mimeType: "image/jpeg", buffer: Buffer.from(soroll, "base64") });
  await d.waitForFunction(() => document.querySelector(".portada-campo img") || document.querySelector(".portada-campo .error-campo"), null, { timeout: 40000 });
  const haEntrat = await d.locator(".portada-campo img").count();
  const errorFoto = haEntrat ? "" : await d.textContent(".portada-campo .error-campo");
  await d.waitForFunction(() => !document.querySelector("[data-guardar]").disabled, null, { timeout: 20000 });
  await desa(d);
  await sincronitzat(d);
  portades = await alServidor(anna.uid, "portadas");
  ok("una imatge enorme (" + Math.round(soroll.length * 0.75 / 1024 / 1024 * 10) / 10 + " MB) no trenca res", haEntrat ? portades.length === 2 : /pesa massa/.test(errorFoto), haEntrat ? "ha entrat reduïda" : errorFoto);
  ok("cap portada passa del límit d'un document", portades.every((x) => x._mida < 1000000), portades.map((x) => Math.round(x._mida / 1024) + " KB").join(", "));

  /* --- configuració compartida --- */
  await d.evaluate(() => { location.hash = "ajustes"; });
  await d.waitForSelector("[data-panel='apariencia']");
  await d.click("[data-panel='apariencia'] [data-idioma='es']");
  await m.waitForFunction(() => MR.idioma === "es", null, { timeout: 15000 });
  ok("l'idioma triat a l'ordinador canvia també al mòbil", (await m.textContent(".navinf")).includes("Inicio"));
  await d.click("[data-panel='apariencia'] [data-idioma='ca']");
  await m.waitForFunction(() => MR.idioma === "ca", null, { timeout: 15000 });
  await m.evaluate(() => MR.store.anadirOpcion("plataforma", "Consola inventada"));
  await d.waitForFunction(() => MR.store.opcionesPropias("plataforma").includes("Consola inventada"), null, { timeout: 15000 });
  ok("les opcions afegides es comparteixen", true);

  /* --- configuració: panells nous --- */
  await m.evaluate(() => { location.hash = "ajustes"; });
  await m.waitForSelector("[data-panel='datos']");
  for (const [p, nom] of [[m, "mobil"], [d, "ordinador"]]) {
    await p.locator("[data-panel='instalar']").scrollIntoViewIfNeeded();
    await p.waitForTimeout(250);
    await c.captura(p, "dades-" + nom + "-05-configuracio-dades");
    await p.locator("[data-panel='cuenta']").scrollIntoViewIfNeeded();
    await p.waitForTimeout(250);
    await c.captura(p, "dades-" + nom + "-06-configuracio-compte");
    ok("configuració sense desbordaments (" + nom + ")", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  }
  ok("el resum de dades compta les fitxes", (await m.textContent("[data-resumen]")).includes(String(await m.evaluate(() => MR.store.activas().length)) + " fitxes desades"), await m.textContent("[data-resumen]"));

  /* --- còpia de seguretat --- */
  const [baixada] = await Promise.all([d.waitForEvent("download"), d.click("[data-accion='descargar-copia']")]);
  const copia = JSON.parse(fs.readFileSync(await baixada.path(), "utf8"));
  const nFitxes = (await alServidor(anna.uid, "fichas")).length;
  ok("la còpia baixada porta totes les fitxes, la configuració i les portades", copia.app === "bitacola" && copia.fichas.length === nFitxes && Object.keys(copia.portadas).length === 2 && copia.ajustes && copia.ajustes.idioma === "ca" && /^bitacola-\d{4}-\d{2}-\d{2}\.json$/.test(baixada.suggestedFilename()), copia.fichas.length + " fitxes, " + Object.keys(copia.portadas).length + " portades, " + baixada.suggestedFilename());
  ok("la configuració recorda quan es va baixar", (await d.textContent("[data-ultima-copia]")).includes("Última còpia baixada"));

  ok("cap text sense traduir (mòbil)", (await m.evaluate(() => Array.from(MR.faltan).filter((k) => !/^[A-Z0-9][\w .:'’&+-]*$/.test(k) || /[áéíóúñ¿¡]/.test(k)))).length === 0, (await m.evaluate(() => Array.from(MR.faltan).slice(0, 6).join(" | "))));
  ok("cap text sense traduir (ordinador)", (await d.evaluate(() => Array.from(MR.faltan).filter((k) => /[áéíóúñ¿¡]/.test(k) || / (el|la|los|las|de|que|no|se|con|una?) /.test(" " + k + " ")))).length === 0, (await d.evaluate(() => Array.from(MR.faltan).slice(0, 6).join(" | "))));
  const filtre = (e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource|Could not reach Cloud Firestore|permission-denied|PERMISSION_DENIED|Missing or insufficient permissions|400 \(Bad Request\)/.test(e);
  ok("sense errors a la consola (mòbil)", M.errors.filter(filtre).length === 0, M.errors.filter(filtre).slice(0, 3).join(" || "));
  ok("sense errors a la consola (ordinador)", D.errors.filter(filtre).length === 0, D.errors.filter(filtre).slice(0, 3).join(" || "));
  await M.ctx.close(); await D.ctx.close();
  return copia;
}

/* Importar la còpia en un compte nou: ho recupera tot i no duplica res. */
async function importacio(navegador, copia) {
  console.log("\n== dades · importar la còpia en un altre compte");
  const bernat = await c.nouUsuari("bernat@example.com", CLAU);
  const B = await c.dispositiu(navegador, c.MOBIL);
  const b = B.pagina;
  await b.goto(c.WEB); await c.entrar(b, "bernat@example.com", CLAU);
  await b.evaluate(() => { location.hash = "ajustes"; });
  await b.waitForSelector("[data-archivo-copia]");
  const fitxer = (nom, text) => ({ name: nom, mimeType: "application/json", buffer: Buffer.from(text) });
  await b.setInputFiles("[data-archivo-copia]", fitxer("dolent.json", "això no és cap còpia"));
  await b.waitForSelector(".aviso.error:has-text('no és una còpia de Bitàcola')");
  ok("un fitxer que no és una còpia: ho diu i no toca res", await b.evaluate(() => MR.store.estado.fichas.size === 0));
  await b.setInputFiles("[data-archivo-copia]", fitxer("copia.json", JSON.stringify(copia)));
  await b.waitForSelector(".aviso:has-text('Còpia importada: " + copia.fichas.length + " de noves')", { timeout: 30000 });
  await sincronitzat(b);
  const fitxes = await alServidor(bernat.uid, "fichas"), portades = await alServidor(bernat.uid, "portadas");
  const igual = copia.fichas.every((f) => { const s = fitxes.find((x) => x.id === f.id); return s && s.titulo === f.titulo && s.modificado === f.modificado && (s.portada || null) === (f.portada || null); });
  ok("importar ho recupera tot: fitxes, dates i portades", fitxes.length === copia.fichas.length && igual && portades.length === 2, fitxes.length + " fitxes, " + portades.length + " portades");
  ok("i la configuració (opcions afegides)", await b.evaluate(() => MR.store.opcionesPropias("plataforma").includes("Consola inventada")));
  await b.evaluate(() => { location.hash = "fichas"; });
  await b.waitForSelector(".tarjeta[aria-label^='Amb portada'] img[src^='data:image/jpeg']", { timeout: 15000 });
  ok("les portades importades es veuen", true);
  /* una segona vegada no duplica; una fitxa canviada aquí després no es trepitja amb la versió antiga */
  await b.evaluate(() => { const f = MR.clonar(MR.store.activas().find((x) => x.titulo === "Hades")); f.opinion = "Canviada després de la còpia"; return MR.store.guardar(f); });
  await b.evaluate(() => { location.hash = "ajustes"; });
  await b.waitForSelector("[data-archivo-copia]");
  await b.waitForTimeout(3400);
  await b.setInputFiles("[data-archivo-copia]", fitxer("copia.json", JSON.stringify(copia)));
  await b.waitForSelector(".aviso:has-text('Còpia importada: 0 de noves, 0 d')", { timeout: 30000 });
  await sincronitzat(b);
  const despres = await alServidor(bernat.uid, "fichas");
  ok("tornar a importar no duplica ni trepitja el que és més nou", despres.length === copia.fichas.length && despres.find((x) => x.titulo === "Hades").opinion === "Canviada després de la còpia");
  /* una còpia amb una fitxa mal formada: s'importen les bones */
  await b.waitForTimeout(3400);
  const mixta = { app: "bitacola", formato: 1, fichas: [{ id: "bona0001", titulo: "Bona", categoria: "libros", estado: "terminado", modificado: 5, creado: 5 }, { titulo: "", categoria: "no-existeix" }, "brossa"], portadas: {} };
  await b.setInputFiles("[data-archivo-copia]", fitxer("mixta.json", JSON.stringify(mixta)));
  await b.waitForSelector(".aviso:has-text('Còpia importada: 1 de noves')", { timeout: 30000 });
  ok("una còpia amb fitxes malmeses: entren les bones i diu quantes no", (await b.textContent(".aviso:has-text('Còpia importada: 1 de noves')")).includes("2 no s'han pogut llegir"), await b.textContent(".aviso:has-text('Còpia importada: 1 de noves')"));
  ok("sense errors a la consola (importació)", B.errors.filter((e) => !/Failed to load resource/.test(e)).length === 0, B.errors.slice(0, 3).join(" || "));
  await B.ctx.close();
}

/* La paperera es buida sola al cap de 30 dies. */
async function paperera(navegador) {
  console.log("\n== dades · paperera de 30 dies");
  const carla = await c.nouUsuari("carla@example.com", CLAU);
  const dia = 86400000, ara = Date.now();
  await posarAlServidor(carla.uid, "fichas", "caducada1", { id: "caducada1", titulo: "Esborrada fa 31 dies", categoria: "libros", estado: "terminado", creado: ara - 90 * dia, modificado: ara - 31 * dia, borrado: ara - 31 * dia, v: 1 });
  await posarAlServidor(carla.uid, "fichas", "recent001", { id: "recent001", titulo: "Esborrada fa 5 dies", categoria: "libros", estado: "terminado", creado: ara - 90 * dia, modificado: ara - 5 * dia, borrado: ara - 5 * dia, v: 1 });
  await posarAlServidor(carla.uid, "fichas", "viva00001", { id: "viva00001", titulo: "Sense esborrar", categoria: "libros", estado: "terminado", creado: ara - 400 * dia, modificado: ara - 400 * dia, v: 1 });
  const C = await c.dispositiu(navegador, c.ORDINADOR);
  await C.pagina.goto(c.WEB); await c.entrar(C.pagina, "carla@example.com", CLAU);
  await C.pagina.waitForFunction(() => MR.store.estado.fichas.size === 2, null, { timeout: 20000 });
  await sincronitzat(C.pagina);
  const queden = (await alServidor(carla.uid, "fichas")).map((f) => f.id).sort().join(",");
  ok("el que fa més de 30 dies que és a la paperera s'esborra; la resta no es toca", queden === "recent001,viva00001", queden);
  await C.pagina.evaluate(() => { location.hash = "papelera"; });
  await C.pagina.waitForSelector(".lista .fila");
  ok("amb 25 dies per endavant, la fitxa no porta cap avís: ja ho diu a dalt", (await C.pagina.textContent(".cabecera-pagina")).includes("30 dies") && (await C.pagina.locator(".borrada .pronto").count()) === 0, (await C.pagina.textContent(".lista")).slice(0, 120));
  await C.ctx.close();
}

/* Un navegador que no deixa desar còpia (mode privat): sense connexió no es fa veure que s'ha desat. */
async function senseCopia(navegador) {
  console.log("\n== dades · navegador sense còpia al dispositiu");
  await c.nouUsuari("dolors@example.com", CLAU);
  const X = await c.dispositiu(navegador, c.MOBIL);
  const x = X.pagina;
  await x.goto(c.WEB + "?sincache=1"); await c.entrar(x, "dolors@example.com", CLAU);
  ok("es detecta que no hi ha còpia al dispositiu", await x.evaluate(() => MR.nube.persistente === false));
  await x.evaluate(() => { location.hash = "ajustes"; });
  await x.waitForSelector("[data-panel='datos'] .banda.aviso");
  ok("la configuració ho avisa", (await x.textContent("[data-panel='datos'] .banda.aviso")).includes("no deixa desar una còpia"));
  await X.ctx.setOffline(true);
  await x.waitForFunction(() => MR.store.estado.enLinea === false);
  await obrirFormulari(x, true);
  await x.fill("#f-titulo", "Sense xarxa i sense còpia");
  await x.click("[data-guardar]");
  await x.waitForSelector(".hoja-pie .error-campo", { timeout: 30000 });
  ok("sense connexió ni còpia: diu que no s'ha desat i conserva el text", (await x.inputValue("#f-titulo")) === "Sense xarxa i sense còpia" && (await x.textContent(".hoja-pie .error-campo")).includes("No hi ha resposta"), await x.textContent(".hoja-pie .error-campo"));
  await X.ctx.setOffline(false);
  await x.waitForFunction(() => MR.store.estado.enLinea === true);
  await desa(x);
  await sincronitzat(x);
  ok("en tornar la connexió es desa, i una sola vegada", await x.evaluate(() => MR.store.activas().filter((f) => f.titulo === "Sense xarxa i sense còpia").length === 1));
  await X.ctx.close();
}

/* La drecera «Afegeix una fitxa» de la icona de l'app. */
async function drecera(navegador) {
  console.log("\n== dades · drecera per afegir");
  await c.nouUsuari("ernest@example.com", CLAU);
  const E = await c.dispositiu(navegador, c.MOBIL);
  await E.pagina.goto(c.WEB); await c.entrar(E.pagina, "ernest@example.com", CLAU);
  await E.pagina.goto(c.WEB + "#nueva");
  await E.pagina.reload();
  await E.pagina.waitForSelector("#f-titulo", { timeout: 15000 });
  ok("la drecera obre directament el formulari d'afegir", (await E.pagina.evaluate(() => location.hash)) === "");
  await E.ctx.close();
}

/* A l'inici, el recordatori de baixar la còpia: quan toca, i com es fa callar. */
async function recordatori(navegador, mida, opcions) {
  const es = (opcions || {}).idioma === "es";
  console.log("\n== dades · recordatori de la còpia · " + mida.width + "x" + mida.height + (es ? " · fosc i castellà" : ""));
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions || {}), p = D.pagina;
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(() => { MR.faltan = new Set(); });
  const toca = await p.evaluate(() => {
    const D = 86400000, ara = 1000 * D, f = (n, dies, o) => Array.from({ length: n }, () => Object.assign({ creado: ara - dies * D }, o));
    return { poques: MR.tocaCopia(f(19, 60), 0, 0, ara), exemples: MR.tocaCopia(f(30, 60, { ejemplo: true }), 0, 0, ara), noves: MR.tocaCopia(f(20, 10), 0, 0, ara), mai: MR.tocaCopia(f(20, 31), 0, 0, ara),
      recent: MR.tocaCopia(f(20, 200), ara - 89 * D, 0, ara), vella: MR.tocaCopia(f(20, 200), ara - 91 * D, 0, ara), callada: MR.tocaCopia(f(20, 200), 0, ara - 29 * D, ara), tornada: MR.tocaCopia(f(20, 200), 0, ara - 31 * D, ara) };
  });
  ok("no toca amb poques fitxes, amb exemples, amb tot nou, amb una còpia recent ni si s'ha fet callar", ["poques", "exemples", "noves", "recent", "callada"].every((k) => !toca[k]), JSON.stringify(toca));
  ok("sí que toca si no se n'ha fet mai cap en un mes, si és de fa més de 90 dies o si ja fa un mes que es va fer callar", toca.mai && toca.vella && toca.tornada, JSON.stringify(toca));
  await p.evaluate(async () => { const vell = Date.now() - 40 * 86400000;
    await Promise.all(Array.from({ length: 20 }, (_, i) => MR.store.guardar(MR.prepararFicha(Object.assign(MR.fichaNueva("peliculas"), { titulo: "Peli " + i, creado: vell }))))); });
  await p.waitForSelector("[data-banda-copia]");
  ok("a l'inici surt el recordatori", (await p.textContent("[data-banda-copia]")).includes(es ? "Todavía no has descargado ninguna copia" : "Encara no has baixat cap còpia"), await p.textContent("[data-banda-copia]"));
  ok("sense desbordaments", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await c.captura(p, "dades-recordatori-" + mida.width + (es ? "-fosc" : ""));
  await p.click("[data-accion='copia-luego']"); await p.waitForSelector("[data-banda-copia]", { state: "detached" });
  await p.reload(); await p.waitForSelector("[data-seccion='recientes']");
  ok("«Més endavant» el fa callar, també en tornar a obrir la web", (await p.locator("[data-banda-copia]").count()) === 0);
  await p.evaluate(() => { MR.local.quitar("copia-callada"); MR.local.guardar("ultima-copia", Date.now() - 100 * 86400000); location.hash = "ajustes"; });
  await p.waitForSelector("[data-ultima-copia]"); await p.evaluate(() => { location.hash = "inicio"; }); await p.waitForSelector("[data-banda-copia]");
  ok("amb una còpia vella, diu de quan és", (await p.textContent("[data-banda-copia]")).includes(es ? "Última copia descargada en este dispositivo: " : "Última còpia baixada"), await p.textContent("[data-banda-copia]"));
  const [baixada] = await Promise.all([p.waitForEvent("download"), p.click("[data-accion='copia-ahora']")]);
  await p.waitForSelector("[data-banda-copia]", { state: "detached" });
  ok("el botó baixa la còpia i el recordatori se'n va", /^bitacola-.*\.json$/.test(baixada.suggestedFilename()) && JSON.parse(fs.readFileSync(await baixada.path(), "utf8")).fichas.length === 20);
  const falten = await p.evaluate(() => Array.from(MR.faltan || []));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 5).join(" | "));
  const errors = D.errors.filter((e) => !/Failed to load resource/.test(e));
  ok("sense errors a la consola", errors.length === 0, errors.slice(0, 4).join(" || "));
  await D.ctx.close();
}

(async () => {
  const navegador = await c.chromium.launch();
  const copia = await principal(navegador);
  await importacio(navegador, copia);
  await paperera(navegador);
  await senseCopia(navegador);
  await drecera(navegador);
  await recordatori(navegador, c.MOBIL);
  await recordatori(navegador, c.ORDINADOR);
  await recordatori(navegador, c.MOBIL, { tema: "dark", idioma: "es" });
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
