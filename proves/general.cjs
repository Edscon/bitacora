/* Recorregut general per totes les pantalles, a mida de mòbil i d'ordinador:
   primer en castellà (llistes, filtres, formulari, pendents, paperera, configuració)
   i després en català (idioma, opcions per triar, portades, enllaç al mapa, cerca). */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";
const BASE = c.FIRESTORE + "/v1/projects/" + c.PROJECTE + "/databases/(default)/documents/";
const ADMIN = { Authorization: "Bearer owner", "Content-Type": "application/json" };
function valor(x) {
  if (x === null) return { nullValue: null };
  if (typeof x === "string") return { stringValue: x };
  if (typeof x === "boolean") return { booleanValue: x };
  if (typeof x === "number") return Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x };
  if (Array.isArray(x)) return { arrayValue: { values: x.map(valor) } };
  const camps = {}; Object.keys(x).forEach((k) => { camps[k] = valor(x[k]); });
  return { mapValue: { fields: camps } };
}
const crear = (uid, cami, id, dades) => c.peticio(BASE + "usuarios/" + uid + "/" + cami + "?documentId=" + id, { method: "POST", headers: ADMIN, body: JSON.stringify(valor(dades).mapValue) });
const canviar = (uid, cami, dades) => c.peticio(BASE + "usuarios/" + uid + "/" + cami + "?" + Object.keys(dades).map((k) => "updateMask.fieldPaths=" + k).join("&"), { method: "PATCH", headers: ADMIN, body: JSON.stringify(valor(dades).mapValue) });
const llistar = async (uid, cami) => ((await c.peticio(BASE + "usuarios/" + uid + "/" + cami + "?pageSize=300", { headers: ADMIN })).documents || []);
const anar = async (p, h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(250); };
const fitxa = (p, titol) => p.evaluate((t) => MR.store.activas().find((f) => f.titulo === t) || null, titol);
const tancat = (p) => p.waitForFunction(() => !document.querySelector("#f-titulo"), null, { timeout: 20000 });
const quiet = (p) => p.waitForFunction(() => MR.store.estado.sinSubir === 0 && MR.store.estado.guardando === 0, null, { timeout: 25000 });
const posaNota = (p, n) => p.evaluate((v) => { const el = document.querySelector("#f-nota"); el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); }, String(n));
const filtreErrors = (e) => !/Failed to load resource|PERMISSION_DENIED|permission-denied|Missing or insufficient permissions|400 \(Bad Request\)/.test(e);

async function enCastella(navegador, nom, mida) {
  console.log("\n== general · castellà · " + nom + " " + mida.width + "x" + mida.height);
  const mobil = mida.width < 900;
  await c.netejar();
  const usuari = await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, { idioma: "es" });
  const p = D.pagina;
  const afegir = async () => { if (mobil) await p.click(".nav-mas"); else await p.click(".lateral .boton"); await p.waitForSelector("#f-titulo"); };
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.waitForSelector(".vacio", { timeout: 8000 });
  await p.waitForTimeout(300);
  await c.captura(p, "general-" + nom + "-01-buit");
  ok("l'estat buit explica què hi va", (await p.textContent(".vacio")).includes("Con el título y la categoría basta"));
  ok("l'estat buit, sense desbordaments", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  ok("portar coses d'un altre lloc, plegat", !(await p.isVisible("[data-traer='steam']")));
  await p.click("[data-accion='traer-de']"); await p.click("[data-traer='steam']"); await p.waitForSelector(".hoja"); await p.waitForTimeout(300);
  ok("d'entrada es poden portar els jocs de Steam", /Steam/.test(await p.textContent(".hoja-cab")), await p.textContent(".hoja-cab"));
  await p.keyboard.press("Escape"); await p.waitForFunction(() => !document.querySelector(".hoja")); await p.waitForTimeout(300);
  await p.click("[data-traer='copia']"); await p.waitForSelector("[data-accion='importar-copia']");
  ok("i una còpia, que és a Ajustos", (await p.evaluate(() => location.hash)) === "#ajustes");
  await anar(p, "inicio"); await p.waitForSelector(".vacio");

  if (!mobil) ok("sense cap fitxa, el menú no va ple de zeros", (await p.locator(".lateral .cuenta").count()) === 0);
  await anar(p, "fichas"); await p.waitForSelector(".vacio");
  ok("sense cap fitxa, la llista no ensenya ni cercador ni filtres", (await p.locator(".herramientas, .cuenta-lista, .fichas-cats").count()) === 0 && (await p.locator(".vacio .boton").count()) === 2);
  await anar(p, "resumen"); await p.waitForSelector(".vacio");
  ok("sense cap fitxa, el resum també ofereix veure-ho amb exemples", (await p.locator(".vacio [data-ejemplos]").count()) === 1);
  await anar(p, "inicio"); await p.waitForSelector("[data-ejemplos]");
  await p.click("[data-ejemplos]");
  await p.waitForFunction(() => MR.store.activas().length === 23, null, { timeout: 20000 });
  await p.waitForSelector("text=Lo último apuntado");
  await quiet(p);
  await p.waitForTimeout(400);
  await c.captura(p, "general-" + nom + "-02-inici");
  ok("23 fitxes d'exemple creades", await p.evaluate(() => MR.store.activas().length === 23));
  ok("secció «En curso» amb 6", (await p.locator(".carril").first().locator(".tarjeta").count()) === 6);
  const inici = await p.evaluate(() => { const s = Array.from(document.querySelectorAll(".seccion")).filter((e) => e.offsetWidth), t = (e) => Array.from(e.querySelectorAll(".tarjeta")).map((x) => x.getAttribute("aria-label")); const a = t(s[0]); return { ordre: s.map((e) => e.querySelector("h2").textContent).join("|"), repe: t(s[1]).filter((x) => a.includes(x)).length, altura: document.querySelector(".pagina").offsetHeight }; });
  ok("l'inici va per ordre d'ús, sense repetir a «Lo último» el que ja surt a «En curso»", inici.ordre === "En curso|Lo último apuntado|Tal día como hoy" + (mobil ? "|Categorías" : "") && inici.repe === 0, JSON.stringify(inici));
  ok("i és curt: com a molt, dues pantalles", inici.altura < 2 * mida.height, inici.altura + " px");
  /* la fitxa: primer el que més es fa servir */
  const obre = async (t) => { await p.evaluate((x) => Array.from(document.querySelectorAll(".carril .tarjeta")).find((e) => e.getAttribute("aria-label").startsWith(x)).click(), t); await p.waitForSelector(".hoja .ficha-cabeza"); await p.waitForTimeout(250); };
  await obre("Berserk");
  const fitxaOberta = await p.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(), a = r(".ficha-cabeza"), b = r(".ficha-resto"); return { costat: b.left >= a.right && Math.abs(a.top - b.top) < 4, sota: b.top >= a.bottom && Math.abs(a.left - b.left) < 4 }; });
  ok(mobil ? "la fitxa oberta, al mòbil, va en una columna" : "la fitxa oberta, a l'ordinador, té la portada a un costat i la resta a l'altre", mobil ? fitxaOberta.sota : fitxaOberta.costat, JSON.stringify(fitxaOberta));
  await p.keyboard.press("Escape"); await p.waitForFunction(() => !document.querySelector(".hoja")); await p.waitForTimeout(250);
  const tanca = async () => { await p.keyboard.press("Escape"); await p.waitForSelector(".hoja", { state: "detached" }); };
  const dalt = (q) => p.evaluate((x) => Math.round(document.querySelector(".hoja " + x).getBoundingClientRect().top), q);
  await obre("Berserk");
  ok("fitxa en curs: el comptador de per on vas, abans dels botons, i els botons en una sola fila", (await dalt("[data-bloque='progreso']")) < (await dalt("[data-accion='terminar']")) && (await dalt("[data-accion='terminar']")) === (await dalt("[data-accion='abandonar']")));
  await tanca(); await obre("Japón");
  ok("fitxa acabada: la nota, abans dels botons; i preferit no es repeteix en una píndola", (await dalt(".ficha-nota")) < (await dalt("[data-accion='repetir']")) && !/Favorito/.test(await p.textContent(".ficha-meta")) && (await p.getAttribute("[data-accion='favorito']", "aria-pressed")) === "true");
  await tanca(); await obre("Asador");
  ok("fitxa pendent: el pas següent és el botó destacat", (await p.getAttribute("[data-accion='terminar']", "class")) === "boton pequeno");
  await tanca();
  ok("«Tal día como hoy» en mostra 2", (await p.locator("[data-seccion='tal-dia'] .fila").count()) === 2);
  ok("cada una amb la portada i la icona de la categoria, i en dues línies", (await p.locator("[data-seccion='tal-dia'] .fila .portada").count()) === 2 && (await p.locator("[data-seccion='tal-dia'] .fila .lt-cat").count()) === 2
    && await p.evaluate(() => Array.from(document.querySelectorAll("[data-seccion='tal-dia'] .fila-sub")).every((e) => e.offsetHeight < 30)));
  await p.click(".inicio-cuentas [data-ir='pendientes']"); await p.waitForSelector("h1:text('Pendientes')");
  ok("des de l'inici s'arriba als pendents amb un toc, i són els que deia", (await p.locator(".lista .fila").count()) === 4);
  await p.goBack(); await p.waitForSelector("[data-seccion='tal-dia']");
  if (mobil) {   /* i en un mòbil dels petits, tot hi cap */
    await p.setViewportSize({ width: 320, height: 640 });
    const surt = () => p.evaluate(() => Array.from(document.querySelectorAll(".rejilla *, .cifras-resumen *, .hoja-cab *")).filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline" && !e.closest(".portada")).map((e) => e.className || e.tagName).join(" "));
    await p.evaluate(() => { location.hash = "fichas"; }); await p.waitForSelector(".rejilla .tarjeta");
    const cols = await p.evaluate(() => getComputedStyle(document.querySelector(".rejilla")).gridTemplateColumns.split(" ").length), f = await surt();
    await p.setViewportSize({ width: 844, height: 390 });
    const ajagut = await p.evaluate(() => { const r = document.querySelector("#principal").getBoundingClientRect(); return { alt: Math.round(r.height), barra: getComputedStyle(document.querySelector(".app > .barra")).display }; });
    ok("amb el mòbil tombat, la llista té més de tres quartes parts de l'alçada", ajagut.alt > 390 * 0.75 && ajagut.barra === "none", JSON.stringify(ajagut));
    await p.setViewportSize({ width: 820, height: 1180 }); await p.evaluate(() => { location.hash = "resumen"; }); await p.waitForSelector(".resumen-cols > .seccion");
    ok("a la tauleta, el resum va en dues columnes", await p.evaluate(() => new Set(Array.from(document.querySelectorAll(".resumen-cols > .seccion")).map((e) => Math.round(e.getBoundingClientRect().left))).size === 2));
    await p.evaluate(() => { location.hash = "ajustes"; }); await p.waitForSelector(".ajustes-cols");
    ok("a la tauleta, la configuració va en dues columnes i no surt res del seu lloc", await p.evaluate(() => { const [a, b] = Array.from(document.querySelectorAll(".ajustes-cols > div")).map((e) => e.getBoundingClientRect()); return Math.abs(a.top - b.top) < 2 && b.left >= a.right && document.documentElement.scrollWidth <= innerWidth; }));
    /* un avís llarg dura el que es triga a llegir-lo; un de curt, tres segons */
    await p.evaluate(() => { MR.avisar("Curt"); MR.avisar("Llarg ".repeat(10)); }); await p.waitForTimeout(4200);
    ok("un avís llarg s'està més estona a la pantalla", (await p.locator(".aviso").allTextContents()).map((x) => x.trim().slice(0, 5)).join() === "Llarg", (await p.locator(".aviso").allTextContents()).join("|"));
    await p.setViewportSize({ width: 320, height: 640 });
    await p.evaluate(() => { location.hash = "resumen"; }); await p.waitForSelector(".cifras-resumen");
    const r = await surt(); await c.captura(p, "general-petit-resum");
    ok("a 320 punts: dues portades per fila i cap text fora del seu lloc", cols === 2 && !f && !r && (await c.desbordaments(p)).length === 0, cols + " | " + f + " | " + r);
    /* i amb la lletra del navegador un 50 % més gran, creix i no surt de la pantalla */
    await p.setViewportSize(mida);
    const lletra = () => p.evaluate(() => parseFloat(getComputedStyle(document.querySelector("#principal .cifra-resumen span")).fontSize));
    const abans = await lletra(), estil = await p.addStyleTag({ content: "html { font-size: 150%; }" }), ara = await lletra(), fora = [];
    for (const h of ["resumen", "pendientes", "fichas", "ajustes", ""]) { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(250); fora.push(...await c.desbordaments(p)); }
    await p.evaluate(() => { location.hash = "tiempo"; }); await p.waitForSelector("#lt-anio");
    const anyGran = await p.evaluate(() => [document.querySelector("#lt-anio").getBoundingClientRect().right, document.querySelector(".lt-cuadro").getBoundingClientRect().right]);
    ok("amb la lletra gran, el selector d'any no passa de la vora del gràfic", anyGran[0] <= anyGran[1] + 1, anyGran.join(" | "));
    await p.evaluate(() => { location.hash = "pendientes"; }); await p.waitForTimeout(250); await c.captura(p, "general-lletra-gran");
    ok("amb la lletra del navegador més gran, tot creix i no surt de la pantalla", Math.abs(ara / abans - 1.5) < 0.01 && !fora.length, ara / abans + " " + fora.join(" | "));
    await estil.evaluate((e) => e.remove());
    await p.evaluate(() => { location.hash = ""; }); await p.waitForSelector("[data-seccion='tal-dia']");
  }
  ok("sense desbordaments a l'inici", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));

  await anar(p, "fichas");
  await p.waitForSelector(".titulo-pagina:text('Todas las fichas')");
  await p.waitForTimeout(300);
  await c.captura(p, "general-" + nom + "-03-fitxes");
  ok("llista amb 23 targetes", (await p.locator(".rejilla .tarjeta").count()) === 23);
  await p.click("[data-filtros]");
  const caixaFiltres = await p.evaluate(() => ({ alt: document.querySelector(".filtros").offsetHeight, noms: Array.from(document.querySelectorAll(".filtros select")).map((e) => e.selectedOptions[0].textContent).join("|") }));
  ok("els filtres són baixos i cadascun porta el seu nom dins", caixaFiltres.alt < (mobil ? 125 : 80) && caixaFiltres.noms === "Estado|Nota|Año|Etiqueta|Con quién", JSON.stringify(caixaFiltres));
  const tallats = await p.evaluate(() => Array.from(document.querySelectorAll(".filtros select")).filter((e) => { const s = getComputedStyle(e), x = document.createElement("canvas").getContext("2d"); x.font = s.fontWeight + " " + s.fontSize + " " + s.fontFamily; return x.measureText(e.selectedOptions[0].textContent).width > e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) - 18; }).map((e) => e.id));
  ok("i cap nom de filtre surt tallat", tallats.length === 0, tallats.join(" | "));
  await p.selectOption("#fl-estado", "pendiente"); await p.waitForTimeout(150);
  ok("i el que està posat es marca", (await p.locator(".filtros .puesto").count()) === 1);
  ok("filtre estat = pendent en deixa 4", (await p.locator(".rejilla .tarjeta").count()) === 4);
  /* amb el tauler plegat es veu quins filtres hi ha, i es treuen d'un toc */
  await p.selectOption("#fl-nota", "sin"); await p.click("[data-filtros]"); await p.waitForSelector("[data-filtro-puesto]");
  const posats = () => p.evaluate(() => Array.from(document.querySelectorAll("[data-quitar-filtro]")).map((e) => e.textContent.trim()).join("|"));
  ok("amb el tauler plegat, es diu quins filtres hi ha posats", (await posats()) === "Pendiente|Sin nota", await posats());
  ok("i no es desborda res", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await c.captura(p, "general-" + nom + "-03-filtres-posats");
  await p.click("[data-quitar-filtro='notaMin']"); await p.waitForTimeout(150);
  ok("tocar-ne un el treu, i els altres es queden", (await posats()) === "Pendiente" && (await p.locator(".rejilla .tarjeta").count()) === 4, await posats());
  await p.click("[data-quitar-filtro='estado']"); await p.waitForTimeout(150);
  ok("i sense cap, no queda cap rastre", (await p.locator("[data-filtro-puesto]").count()) === 0 && (await p.locator(".rejilla .tarjeta").count()) === 23);
  /* d'una fitxa a la següent de la llista, sense tornar-hi */
  const alaLlista = await p.evaluate(() => Array.from(document.querySelectorAll(".rejilla .tarjeta")).slice(0, 3).map((e) => MR.store.activas().find((f) => e.getAttribute("aria-label").startsWith(f.titulo + ",")).titulo));
  const oberta = () => p.evaluate(() => (document.querySelector(".hoja .ficha-cabeza h3") || {}).textContent || "");
  const hiEs = (tit) => p.waitForFunction((x) => (document.querySelector(".hoja .ficha-cabeza h3") || {}).textContent === x, tit, { timeout: 5000 });
  const llisca = (de, a) => p.evaluate(([de, a]) => { const c = document.getElementById("ficha-cuerpo"), t = (x) => new Touch({ identifier: 1, target: c, clientX: x, clientY: 300 });
    c.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, touches: [t(de)], changedTouches: [t(de)] })); c.dispatchEvent(new TouchEvent("touchend", { bubbles: true, touches: [], changedTouches: [t(a)] })); }, [de, a]);
  await p.locator(".rejilla .tarjeta").first().click(); await hiEs(alaLlista[0]);
  ok("a la primera de la llista, només hi ha la següent, i diu quina és", (await p.locator("[data-pasar='antes']").isVisible()) === false && (await p.textContent("[data-pasar='despues']")).trim() === alaLlista[1] && (await p.textContent(".ficha-pasar .ayuda")) === "1 de 23", await p.textContent(".ficha-pasar"));
  await p.locator("[data-pasar='despues']").scrollIntoViewIfNeeded(); await c.captura(p, "general-" + nom + "-03-seguent");
  ok("sense desbordaments amb l'anterior i la següent", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.click("[data-pasar='despues']"); await hiEs(alaLlista[1]);
  await p.keyboard.press("ArrowRight"); await hiEs(alaLlista[2]);
  ok("amb el botó i amb les fletxes del teclat es passa a la següent", (await oberta()) === alaLlista[2]);
  await llisca(100, 300); await hiEs(alaLlista[1]);
  ok("i lliscant el dit, a l'anterior", (await oberta()) === alaLlista[1]);
  await llisca(100, 130); await llisca(5, 300); await p.waitForTimeout(200);
  ok("un moviment curt, o des de la vora (que és l'enrere del mòbil), no fa res", (await oberta()) === alaLlista[1]);
  await p.click("[data-accion='editar']"); await p.waitForSelector("#f-titulo"); await p.locator("#f-titulo").press("ArrowRight");
  ok("en editar, les fletxes són del text", (await p.locator("#f-titulo").count()) === 1);
  await p.click(".hoja .boton.secundario:text-is('Cancelar')"); await hiEs(alaLlista[1]);
  await p.keyboard.press("Escape"); await p.waitForSelector(".hoja", { state: "detached" });
  await anar(p, "inicio"); await p.locator(".carril .tarjeta").first().click(); await p.waitForSelector(".hoja .ficha-cabeza");
  ok("des de l'inici, que no és una llista, no hi surt", (await p.locator(".ficha-pasar").count()) === 0);
  await p.keyboard.press("Escape"); await p.waitForSelector(".hoja", { state: "detached" }); await anar(p, "fichas"); await p.waitForSelector(".rejilla .tarjeta");
  /* a cada categoria, el filtre que li toca */
  await anar(p, "peliculas"); await p.click("[data-filtros]"); await p.waitForSelector("#fl-donde");
  const on = await p.evaluate(() => Array.from(document.querySelectorAll("#fl-donde option")).map((e) => e.textContent).join("|"));
  ok("a Pel·lícules es filtra per on es van veure, amb quantes n'hi ha", on === "Dónde la vi|Cine (1)|Filmin (1)", on);
  await p.selectOption("#fl-donde", "Cine"); await p.waitForTimeout(150);
  ok("i en deixa només aquelles", (await p.locator(".rejilla .tarjeta").count()) === 1 && (await p.locator(".rejilla .tarjeta[aria-label^='Dune']").count()) === 1);
  const generes = () => p.evaluate(() => Array.from(document.querySelectorAll("#fl-genero option")).map((e) => e.textContent).join("|"));
  ok("i també pel gènere, amb els de les que queden", (await generes()) === "Género|Ciencia ficción (1)", await generes());
  await p.selectOption("#fl-donde", ""); await p.selectOption("#fl-genero", "Fantasía"); await p.waitForTimeout(150);
  const onFantasia = await p.evaluate(() => Array.from(document.querySelectorAll("#fl-donde option")).map((e) => e.textContent).join("|"));
  ok("en triar un gènere, l'altre filtre diu on són aquelles", onFantasia === "Dónde la vi|Filmin (1)" && (await p.locator(".rejilla .tarjeta[aria-label^='El viaje de Chihiro']").count()) === 1, onFantasia);
  await p.selectOption("#fl-donde", "Filmin"); await p.click("[data-filtros]"); await p.waitForSelector("[data-filtro-puesto]");
  ok("se'n poden posar tots dos alhora, i treure'n un", (await posats()) === "Filmin|Fantasía" && (await p.textContent("[data-filtros]")).includes("(2)"), await posats());
  await p.click("[data-quitar-filtro='genero']"); await p.waitForTimeout(150);
  ok("i l'altre es queda", (await posats()) === "Filmin" && (await p.locator(".rejilla .tarjeta").count()) === 1, await posats());
  await p.click("[data-filtros]"); await p.waitForSelector("#fl-donde");
  /* (Pel·lícules és la que en té més: vuit) */
  for (const ample of mobil ? [390, 375, 360] : [1366, 1100, 900]) {
    await p.setViewportSize({ width: ample, height: mida.height }); await p.waitForTimeout(150);
    const x = await p.evaluate(() => { const l = document.createElement("canvas").getContext("2d"), files = {}; document.querySelectorAll(".filtros > :not(.enlace)").forEach((e) => { const y = Math.round(e.getBoundingClientRect().top); files[y] = (files[y] || 0) + 1; });
      return { quants: document.querySelector(".filtros").dataset.cuantos, files: Object.values(files), tallats: Array.from(document.querySelectorAll(".filtros select")).filter((e) => { const s = getComputedStyle(e); l.font = "400 " + s.fontSize + " " + s.fontFamily; return l.measureText(e.options[0].text).width > e.clientWidth - 24; }).map((e) => e.options[0].text) }; });
    ok("amb tots els filtres, a " + ample + " px es llegeixen sencers i no en queda cap de sol en una fila", x.quants === "8" && !x.tallats.length && Math.min(...x.files) >= 2 && (await c.desbordaments(p)).length === 0, JSON.stringify(x));
  }
  await p.setViewportSize(mida); await c.captura(p, "general-" + nom + "-03-filtres-pelis");
  await anar(p, "series"); await p.waitForTimeout(150);
  ok("en passar a una altra categoria, aquell filtre no hi compta", (await p.locator(".rejilla .tarjeta").count()) === 3 && !(await p.textContent("[data-filtros]")).includes("("));
  await anar(p, "fichas"); await p.waitForSelector(".filtros"); if (await p.locator(".filtros .enlace").count()) await p.click(".filtros .enlace");
  await p.selectOption("#fl-estado", ""); await p.selectOption("#fl-nota", "9"); await p.waitForTimeout(150);
  ok("filtre nota ≥ 9", (await p.locator(".rejilla .tarjeta").count()) === await p.evaluate(() => MR.store.activas().filter((f) => f.nota >= 9).length));
  await p.selectOption("#fl-nota", ""); await p.selectOption("#fl-orden", "titulo"); await p.waitForTimeout(150);
  ok("ordre per títol", (await p.locator(".rejilla .tarjeta").first().getAttribute("aria-label")).startsWith("Asador"));
  /* cada llista recorda el seu ordre, també en tornar un altre dia; en buscar, davant va el que més encaixa */
  const primera = async () => (await p.locator(".rejilla .tarjeta").first().getAttribute("aria-label")).split(",")[0], enOrdre = () => p.inputValue("#fl-orden");
  await p.click("[data-filtros]"); await anar(p, "sitios-de-comer"); await p.waitForSelector(".orden");
  ok("l'ordre d'una llista no canvia el de les altres", (await enOrdre()) === "fecha_desc" && (await primera()) === "La Tasca del Puerto", (await enOrdre()) + " " + (await primera()));
  const alCostat = await p.evaluate(() => { const o = document.querySelector(".orden").getBoundingClientRect(), n = document.querySelector(".cuenta-lista").getBoundingClientRect(), s = document.querySelector("#fl-orden").getBoundingClientRect(); return { dins: o.top >= n.top && o.bottom <= n.bottom, alt: o.height, tapat: Math.round(s.width) === Math.round(o.width) && Math.round(s.height) === Math.round(o.height), text: document.querySelector(".orden span[aria-hidden]").textContent }; });
  ok("és al costat de quantes n'hi ha, sense obrir els filtres, i es pot tocar tot sencer", alCostat.dins && alCostat.alt >= 32 && alCostat.tapat && alCostat.text === "Más recientes", JSON.stringify(alCostat));
  await p.selectOption("#fl-orden", "nota_desc"); await p.waitForTimeout(150);
  ok("la millor nota primer, i ho diu", (await primera()) === "Ramen Kumo" && (await p.textContent(".orden span[aria-hidden]")) === "Mejor nota", await primera());
  await c.captura(p, "general-" + nom + "-04-ordre");
  await p.reload(); await p.waitForFunction(() => window.MR && MR.store && MR.store.activas().length > 10 && document.querySelector(".rejilla .tarjeta"));
  ok("en tornar a obrir la web, aquella llista segueix igual", (await enOrdre()) === "nota_desc" && (await primera()) === "Ramen Kumo", (await enOrdre()) + " " + (await primera()));
  await anar(p, "fichas"); await p.waitForSelector(".orden");
  ok("i la de totes, amb el seu", (await enOrdre()) === "titulo" && (await primera()).startsWith("Asador"), (await enOrdre()) + " " + (await primera()));
  await p.selectOption("#fl-orden", "fecha_desc");
  await c.captura(p, "general-" + nom + "-04-filtres");
  const cercador = mobil ? "#buscar-lista" : "#buscar-global";
  await p.fill(cercador, "ciencia ficcion"); await p.waitForTimeout(200);
  ok("la cerca sense accents troba etiquetes", (await p.locator(".rejilla .tarjeta").count()) === 3);
  const troba = async (q) => { await p.fill(cercador, q); await p.waitForTimeout(200); return p.locator(".rejilla .tarjeta").evaluateAll((l) => l.map((e) => e.getAttribute("aria-label").split(",")[0]).join("|")); };
  const compta = (cond) => p.evaluate((x) => MR.store.activas().filter(eval(x)).length, cond);
  ok("la categoria es troba pel nom, en els dos idiomes i en singular", (await troba("manga")).split("|").length === await compta("(f) => f.categoria === 'manga'") && (await troba("libro")).split("|").length >= 3);
  /* el que es diu així va davant, encara que sigui antic; el que només ho té a dins d'una altra paraula, si no hi ha res millor */
  const posades = await p.evaluate(async () => {
    const v = [["Quall al sostre", "2001-01-01", ""], ["El gran quall", "2002-01-01", ""], ["Sense relació", "2003-01-01", "Hi surt un quall."], ["Tampoc", "2004-01-01", "Un esquallat de res."]]
      .map((x) => MR.prepararFicha(Object.assign(MR.fichaNueva("libros"), { titulo: x[0], estado: "terminado", fin: x[1], opinion: x[2] })));
    for (const f of v) await MR.store.guardar(f);
    return v.map((f) => f.id);
  });
  ok("en buscar, primer el que es diu així, encara que sigui més antic", (await troba("quall")) === "Quall al sostre|El gran quall|Sense relació", await troba("quall"));
  ok("un tros de paraula també es troba, si no hi ha res millor", (await troba("squalla")) === "Tampoc" && (await troba("uall")).split("|").slice(0, 2).join("|") === "El gran quall|Quall al sostre", await troba("uall"));
  await p.fill(cercador, ""); await p.selectOption("#fl-orden", "nota_asc");
  ok("també si la llista té un altre ordre, i ho diu", (await troba("quall")).startsWith("Quall al sostre|El gran quall|") && (await enOrdre()) === "encaje" && (await p.textContent(".orden span[aria-hidden]")) === "Más relevantes", (await enOrdre()) + " " + (await troba("quall")));
  await p.selectOption("#fl-orden", "fecha_desc"); await p.waitForTimeout(150);
  ok("en una cerca es pot triar un altre ordre", (await troba("quall")) === "Sense relació|El gran quall|Quall al sostre", await troba("quall"));
  await p.fill(cercador, ""); await p.waitForTimeout(150);
  ok("que en acabar de buscar s'oblida, i la llista torna al seu", (await enOrdre()) === "nota_asc" && (await troba("quall")).startsWith("Quall al sostre|") && (await enOrdre()) === "encaje", await enOrdre());
  await p.fill(cercador, ""); await p.selectOption("#fl-orden", "fecha_desc"); await p.click("[data-filtros]"); await p.waitForSelector(".filtros");
  await p.evaluate(async (ids) => { for (const id of ids) await MR.store.aPapelera(id); await MR.store.eliminarVarias(ids); }, posades);
  /* el títol escrit d'una altra manera, com a les propostes: tot junt, amb el número en xifres i amb la «i» escrita o amb «&» */
  const altres = await p.evaluate(async () => {
    const v = [["Home-Aranya: Lluny de casa", "peliculas", "2001"], ["Tarda Provada VII", "videojuegos", "2002"], ["Tarda Provada VIII", "videojuegos", "2017"], ["Pau & Treva", "series", "2003"], ["Bleda and Nap", "series", "2004"]]
      .map((x) => MR.prepararFicha(Object.assign(MR.fichaNueva(x[1]), { titulo: x[0], estado: "terminado", fin: x[2] + "-01-01" })));
    for (const f of v) await MR.store.guardar(f);
    return v.map((f) => f.id);
  });
  const justes = async (...qs) => { const r = []; for (const q of qs) r.push((await troba(q)) + ((await p.locator("[data-parecidas]").count()) ? " (semblants)" : "")); return r.join(" || "); };
  const junt = await justes("homearanya", "homear", "llunyde", "home-aranya lluny");
  ok("el títol escrit tot junt també es troba («homearanya» és «Home-Aranya»), sencer, a mitges i des d'una altra paraula", junt === Array(4).fill("Home-Aranya: Lluny de casa").join(" || "), junt);
  const xifres = await justes("tarda provada 7", "tarda provada viii", "tarda provada 8", "tarda provada set", "tarda provada eight", "eight");
  ok("i amb el número en xifres o amb lletres («7» i «set» són «VII»), encara que una altra el porti a l'any; un número amb lletres tot sol («eight») és només aquesta paraula, i no totes les vuitenes parts",
    xifres === "Tarda Provada VII || Tarda Provada VIII || Tarda Provada VIII || Tarda Provada VII || Tarda Provada VIII || ", xifres);
  const amb = await justes("pau and treva", "pau i treva", "bleda & nap", "bleda y nap");
  ok("i amb la «i» escrita o amb «&» («pau and treva» és «Pau & Treva»)", amb === "Pau & Treva || Pau & Treva || Bleda and Nap || Bleda and Nap", amb);
  const curt = await justes("pautr", "pautre");
  ok("amb menys de sis lletres i a mitja paraula no s'ajunta res («pautr»), perquè «theo» no sigui «The Office»", curt === " || Pau & Treva", curt);
  await p.evaluate(async (ids) => { for (const id of ids) await MR.store.aPapelera(id); await MR.store.eliminarVarias(ids); }, altres);
  const any = await p.evaluate(() => MR.anioDe(MR.store.activas().map((f) => f.fin).filter(Boolean).sort()[0]));
  ok("l'any també es troba", (await troba(any)).split("|").length >= await compta("(f) => (f.fin || '').startsWith('" + any + "')"), any);
  ok("quan alguna cosa coincideix, no s'hi barreja el que s'assembla", (await troba("elden")) === "Elden Ring" && (await p.locator("[data-parecidas]").count()) === 0);
  for (const q of ["eldne", "elen", "eldden", "elten", "eldne ring"]) ok("amb una lletra malament, «" + q + "» troba el que s'hi assembla i ho diu", (await troba(q)) === "Elden Ring" && (await p.textContent("[data-parecidas]")).includes("«" + q + "»"), await troba(q));
  ok("i si no s'assembla a res, no s'inventa res", (await troba("zzzz")) === "" && (await troba("eld ngr")) === "" && (await p.locator("[data-parecidas]").count()) === 0);
  const zelda = await p.evaluate(() => MR.store.activas().find((f) => /Zelda/.test(f.titulo)).titulo);
  ok("amb una paraula de més, troba la fitxa per les altres i ho diu", (await troba("zelda remake")) === zelda && (await p.locator("[data-parecidas]").count()) === 1, await troba("zelda remake"));
  ok("i per com s'abreuja un joc conegut («zelda botw»), la troba sense dubtar", (await troba("zelda botw")) === zelda && (await p.locator("[data-parecidas]").count()) === 0 && (await troba("botw")) === zelda, await troba("botw"));
  ok("i surten les que coincideixen en més paraules", (await troba("elden ring xyzz")) === "Elden Ring", await troba("elden ring xyzz"));
  /* com ho diria algú: l'estat, el mes, qui ho recomana, si és preferida i les paraules petites */
  for (const [q, cond] of [["juegos favoritos", "f.categoria === 'videojuegos' && f.favorito"], ["aquel japonés de Madrid", "f.categoria === 'comer' && f.det.ciudad === 'Madrid'"], ["bar valencia", "f.categoria === 'comer' && f.det.ciudad === 'Valencia'"],
    ["recomendado por Laura", "f.recomendado === 'Laura'"], ["peli con Laura", "f.categoria === 'peliculas' && [].concat(f.con || [], f.recomendado || []).includes('Laura')"], ["viaje abril 2023", "f.categoria === 'viajes' && (f.fin || '').startsWith('2023-04')"],
    ["preferides", "f.favorito"], ["jocs pendents", "f.categoria === 'videojuegos' && f.estado === 'pendiente'"]]) {
    const surten = (await troba(q)).split("|").filter(Boolean).sort().join("|"), toca = await p.evaluate((x) => MR.store.activas().filter(eval("(f) => " + x)).map((f) => f.titulo).sort().join("|"), cond);
    ok("«" + q + "» troba el que diu", surten === toca && (await p.locator("[data-parecidas]").count()) === 0, surten + " / " + toca);
  }
  ok("«ramen bar», que no és cap nom, troba el lloc; i «kumo», només el que es diu així", (await troba("ramen bar")) === "Ramen Kumo" && (await troba("kumo")) === "Ramen Kumo");
  const epoca = (q) => p.evaluate((q) => { const e = MR.epocaDe(q, "2026-12-24"); return e && e.tramos.slice(0, 2).map((t) => t.join("/")).join(" ") + " " + e.resto.join(" "); }, q);
  for (const [q, vol] of [["verano 2025", "2025-06-01/2025-09-30 "], ["l'any passat", "2025-01-01/2025-12-31 "], ["fa dos anys", "2024-01-01/2024-12-31 "], ["hace tres meses", "2026-09-01/2026-09-30 "],
    ["la setmana passada", "2026-12-14/2026-12-20 "], ["ayer", "2026-12-23/2026-12-23 "], ["verano pasado", "2026-06-01/2026-09-30 "], ["viajes de agosto del año pasado", "2025-08-01/2025-08-31 viajes"],
    ["nadal 2024", "2024-12-20/2025-01-07 "], ["agosto", null], ["hace frío", null], ["one piece", null],
    /* (el 24 de desembre de 2026 és dijous) */
    ["el sábado", "2026-12-19/2026-12-19 "], ["jueves", "2026-12-17/2026-12-17 "], ["dimecres passat a la nit", "2026-12-23/2026-12-23 "], ["anteayer", "2026-12-22/2026-12-22 "], ["abans d'ahir", "2026-12-22/2026-12-22 "],
    ["anoche", "2026-12-23/2026-12-23 "], ["aquest matí", "2026-12-24/2026-12-24 "], ["el fin de semana", "2026-12-19/2026-12-20 "], ["12 de marzo", "2026-03-12/2026-03-12 "], ["el 30 de desembre", "2025-12-30/2025-12-30 "],
    ["3 de maig de 2024", "2024-05-03/2024-05-03 "], ["viajes del 3 al 7 de marzo", "2026-03-03/2026-03-07 viajes"], ["del 28 de diciembre al 4 de enero", "2025-12-28/2026-01-04 "], ["sabado noche en paris", "2026-12-19/2026-12-19 noche paris"]])
    ok("de quina època parla «" + q + "»", (await epoca(q)) === vol, await epoca(q));
  ok("una data sense dia o sense mes només compta si hi cap sencera", await p.evaluate(() => { const e = MR.epocaDe("verano 2025"), f = (fin) => MR.esDeEpoca(MR.prepararFicha(Object.assign(MR.fichaNueva("libros"), { titulo: "X", fin, estado: "terminado" })), e); return f("2025-08") && f("2025-06-30") && !f("2025") && !f("2024-08"); }));
  const anys = await p.evaluate(() => MR.store.activas().filter((f) => f.categoria === "viajes" && MR.fechasDe(f).length).map((f) => [f.titulo, MR.fechasDe(f)[0]])[0]);
  const quan = "viajes de hace " + (new Date().getFullYear() - +anys[1].slice(0, 4)) + " años";
  ok("«viajes de hace N años» troba el viatge, i no el que es diu «El viaje…»", (await troba(quan)).split("|").includes(anys[0]) && !(await troba(quan)).includes("Chihiro"), quan + " → " + await troba(quan));
  ok("si no va ser llavors, ensenya la fitxa i diu que no és exacte", (await troba("chihiro mañana")).includes("Chihiro") && (await troba("kumo ayer")) === "Ramen Kumo" && (await p.locator("[data-parecidas]").count()) === 1, await troba("kumo ayer"));
  ok("a mig escriure «favoritos», encara no surten totes les preferides", !(await troba("favo")).includes("Chihiro"), await troba("favo"));
  /* el que es busca i no hi és es pot apuntar allà mateix */
  await troba("Obra que no tinc");
  ok("si no hi és, ofereix apuntar-ho", (await p.textContent("[data-accion='anadir-buscada']")).includes("Añadir «Obra que no tinc»") && (await c.desbordaments(p)).length === 0);
  await c.captura(p, "general-" + nom + "-04-apuntar-cercada");
  await p.click("[data-accion='anadir-buscada']"); await p.waitForSelector("#f-titulo"); await p.waitForTimeout(200);
  ok("i el formulari s'obre amb el títol posat", (await p.inputValue("#f-titulo")) === "Obra que no tinc");
  await p.click("[data-cat='libros']");
  const primerDetall = () => p.evaluate(() => { const d = document.querySelector("details.plegable"); d.open = true; return d.querySelector("input, textarea, button").id; });
  const vist = await primerDetall();
  await p.click("[data-estado='pendiente']"); await p.waitForTimeout(100);
  ok("«Més detalls» comença per l'opinió, menys en un pendent", vist === "f-opinion" && (await primerDetall()) !== "f-opinion" && (await p.locator("#f-opinion").count()) === 1);
  await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  if (await p.locator(".dialogo").count()) await p.locator(".dialogo .boton").last().click();
  await p.waitForFunction(() => !document.querySelector("#f-titulo"));
  /* el que un filtre amaga també es busca: no diu que no hi és si hi és */
  const fora = async () => (await p.locator("[data-fuera]").count()) ? (await p.innerText("[data-fuera]")).replace(/\s+/g, " ") : "";
  await p.fill(cercador, ""); await p.selectOption("#fl-estado", "pendiente");
  ok("amb un filtre posat, el que no el compleix surt a part, i ho diu", (await troba("elden")) === "Elden Ring" && /^Aquí no hay nada con «elden»\. Añadir «elden» En tus otras fichas$/.test(await fora()), await troba("elden") + " / " + await fora());
  ok("i el que no hi és enlloc es pot apuntar igualment", (await troba("Obra que no tinc")) === "" && (await p.locator(".vacio [data-accion='anadir-buscada']").count()) === 1 && (await fora()) === "");
  ok("si n'hi ha aquí i a fora, surt el d'aquí i diu quants n'hi ha més", (await troba("dune")) === "Dune" && (await fora()) === "" && (await p.innerText("[data-accion='en-otras']")) === "Ver también 1 en tus otras fichas", await troba("dune"));
  await c.captura(p, "general-" + nom + "-04-tambe-a-fora");
  await p.click("[data-accion='en-otras']"); await p.waitForTimeout(200);
  ok("un toc els ensenya tots, sense el filtre i amb la mateixa cerca", (await p.inputValue(cercador)) === "dune" && (await p.inputValue("#fl-estado")) === "" && (await p.locator(".rejilla .tarjeta").count()) === 2 && (await p.locator("[data-accion='en-otras']").count()) === 0);
  await troba("eldne");
  const camp = await p.locator(cercador).boundingBox();
  await p.mouse.click(camp.x + camp.width - 8, camp.y + camp.height / 2);
  ok("una sola creu per esborrar la cerca: dins del camp no n'hi ha cap altra", (await p.inputValue(cercador)) === "eldne");
  ok("la cerca que s'assembla, sense desbordaments", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await c.captura(p, "general-" + nom + "-04-sassembla");
  await p.fill(cercador, "");
  ok("a les portades, el nom de la categoria va en una sola línia", await p.evaluate(() => Array.from(document.querySelectorAll(".rejilla .portada-arriba")).every((e) => e.getBoundingClientRect().height < 2.2 * parseFloat(getComputedStyle(e).fontSize))));
  await p.click("[data-vista='tabla']");
  await p.waitForSelector("table.tabla");
  await c.captura(p, "general-" + nom + "-05-taula");
  const estatsTaula = await p.evaluate(() => Array.from(document.querySelectorAll(".tabla tbody tr")).map((r) => [r.dataset.de, r.querySelector(".t-estado").getBoundingClientRect().width > 5, r.querySelector(".t-estado").textContent.trim() !== ""]));
  ok(mobil ? "al mòbil, la taula només ensenya l'estat del que no està acabat (però hi és per a qui escolta)" : "a l'ordinador, la columna de l'estat hi és sencera", estatsTaula.every(([e, surt, text]) => text && surt === (!mobil || e !== "terminado")), JSON.stringify(estatsTaula.slice(0, 5)));
  ok("taula amb 23 files", (await p.locator("table.tabla tbody tr").count()) === 23);
  const taula = await p.evaluate(() => { const c = document.querySelector(".tabla-caja"), q = c.getBoundingClientRect(); return { surt: c.scrollWidth - c.clientWidth, partits: Array.from(document.querySelectorAll(".t-estado")).filter((e) => e.getBoundingClientRect().height > 34 && innerWidth < 900).length, notes: Array.from(document.querySelectorAll(".t-nota .nota, .t-fecha")).filter((e) => e.getBoundingClientRect().right > q.right).length }; });
  ok("la taula hi cap sencera: ni es desplaça de costat ni parteix l'estat en dues línies", taula.surt <= 0 && taula.partits === 0 && taula.notes === 0, JSON.stringify(taula));
  await p.click("[data-vista='rejilla']");
  ok(mobil ? "al mòbil, les categories a dalt" : "a l'ordinador, les categories no es repeteixen: només a la barra", (await p.isVisible(".fichas-cats")) === mobil);
  await p.locator(".fichas-cats button:visible, .lateral button:visible").filter({ hasText: "Manga" }).first().click();
  await p.waitForSelector(".titulo-pagina:text('Manga')");
  ok("la categoria Manga en té 3", (await p.locator(".rejilla .tarjeta").count()) === 3);
  ok("dins d'una categoria, les portades no en repeteixen el nom", !/manga/i.test(await p.textContent(".rejilla")) && (await p.locator(".rejilla .portada-arriba .icono").count()) >= 3);

  await anar(p, "videojuegos");
  await p.waitForSelector(".titulo-pagina:text('Videojuegos')");
  await p.click(".tarjeta[aria-label^='The Legend of Zelda']");
  await p.waitForSelector(".hoja .ficha-cabeza");
  await p.waitForTimeout(350);
  await c.captura(p, "general-" + nom + "-06-fitxa");
  ok("la fitxa mostra nota i subnotes", (await p.textContent(".hoja")).includes("Jugabilidad") && (await p.textContent(".ficha-nota .cifra")).startsWith("10"));
  ok("sense desbordaments a la fitxa", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.click(".hoja-cab button[aria-label='Cerrar']");

  /* afegir de pressa: títol + categoria + nota */
  const t0 = Date.now();
  await afegir();
  ok("la pista del títol hi cap sencera", await p.evaluate(() => { const e = document.getElementById("f-titulo"), k = document.createElement("canvas").getContext("2d"), s = getComputedStyle(e); k.font = s.fontWeight + " " + s.fontSize + " " + s.fontFamily; return k.measureText(e.placeholder).width < e.clientWidth - 24; }));
  ok("en afegir des de Videojocs, la categoria ja ve posada", await p.getAttribute(".cat-opcion.c1", "aria-pressed") === "true");
  const ordreCamps = await p.evaluate(() => MR.CATEGORIAS.map((c) => c.campos.map((x) => x.id).join()));
  ok("a cada categoria, el gènere (que omple el suggeriment) va l'últim; el que només saps tu, abans", ordreCamps.slice(0, 6).every((x) => x.endsWith("genero")) && ordreCamps[0] === "plataforma,horas,completo,genero" && ordreCamps[1].startsWith("donde,"), ordreCamps.join(" | "));
  ok("data per defecte: avui", await p.inputValue("#f-fin") === await p.evaluate(() => MR.hoy()));
  await p.fill("#f-titulo", "Hades");
  await posaNota(p, 9.5);
  ok("el que vol dir la nota, al costat del número", await p.evaluate(() => { const a = document.querySelector(".nota-cifra").getBoundingClientRect(), b = document.querySelector(".nota-texto").getBoundingClientRect(); return b.left - a.left < 90; }));
  const onEsElText = () => p.evaluate(() => document.querySelector(".nota-texto").getBoundingClientRect().left);
  const ambMitja = await onEsElText(); await posaNota(p, 7); await p.waitForTimeout(100);
  ok("nota i veredicte, en un sol bloc, i un sol «treure la nota»", await p.evaluate(() => { const b = document.querySelector(".valoracion"); return b.contains(document.querySelector("#f-nota")) && b.querySelectorAll("[data-veredicto]").length === 4 && document.querySelectorAll(".nota-pie").length === 1 && b.querySelectorAll("[data-accion='quitar-nota']").length === 1; }));
  ok("i no es mou en passar de mitja nota a nota sencera", Math.abs(ambMitja - await onEsElText()) < 1); await posaNota(p, 9.5);
  await p.waitForTimeout(100);
  ok("el veredicte es proposa sol amb la nota", await p.getAttribute("[data-veredicto='encanto']", "aria-pressed") === "true");
  /* triat a mà: només es diu quin tocaria si la nota en diu un altre */
  const altre = () => p.locator("[data-otro-veredicto]");
  await p.click("[data-veredicto='gusto']"); ok("si el veredicte no és el de la nota, es diu quin sol ser", (await altre().count()) === 1 && /9,5 (sol|suele) ser «(M'ha encantat|Me encantó)»/.test(await altre().textContent()), await altre().textContent().catch(() => ""));
  await p.click("[data-veredicto='encanto']"); ok("i en tornar al de la nota, la frase se'n va", (await altre().count()) === 0);
  await p.click("[data-accion='quitar-nota']"); await p.click("[data-veredicto='gusto']"); ok("sense nota, un veredicte no porta cap explicació", (await altre().count()) === 0 && (await p.getAttribute("[data-veredicto='gusto']", "aria-pressed")) === "true");
  await p.click("[data-veredicto='gusto']"); await posaNota(p, 9.5); await p.waitForTimeout(100);
  await p.waitForTimeout(300);
  await c.captura(p, "general-" + nom + "-07-formulari");
  ok("sense desbordaments al formulari", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.click("[data-guardar]"); await tancat(p);
  ok("alta ràpida desada", await p.evaluate(() => MR.store.activas().some((f) => f.titulo === "Hades" && f.nota === 9.5 && f.veredicto === "encanto" && f.fin === MR.hoy())), (Date.now() - t0) + " ms de robot");
  await p.waitForSelector(".tarjeta[aria-label^='Hades']");

  /* més detalls i dates flexibles */
  await afegir();
  await p.fill("#f-titulo", "Chrono Trigger");
  const forma = await p.evaluate(() => {
    const r = (e) => e.getBoundingClientRect(), mig = (e) => (r(e).top + r(e).bottom) / 2;
    const v = Array.from(document.querySelectorAll("[data-veredicto]")), f = document.querySelector("#f-fin").closest("fieldset"), n = document.querySelector(".nota-pie");
    return { files: new Set(v.map((e) => Math.round(r(e).top))).size, talls: v.filter((e) => e.scrollWidth > e.clientWidth + 1).length, linia: Math.abs(mig(f.querySelector("legend")) - mig(f.querySelector(".precision"))), peu: r(n).height };
  });
  ok("formulari: els quatre veredictes en una fila, i cada data amb la seva precisió a la mateixa línia", forma.files === 1 && forma.talls === 0 && forma.linia < 6 && forma.peu < 60, JSON.stringify(forma));
  await p.click("fieldset:has(legend:text('Fin')) .precision >> text=Año");
  await p.fill("#f-fin", "2009");
  if (!(await p.locator("details.plegable[open]").count())) await p.click("details.plegable > summary");
  await p.fill("#f-opinion", "Lo jugué de pequeño, no recuerdo cuándo.");
  ok("etiquetes i persones expliquen igual com s'escriuen", (await p.getAttribute("#f-etiquetas", "placeholder")) === (await p.getAttribute("#f-con", "placeholder")), await p.getAttribute("#f-con", "placeholder"));
  await p.fill("#f-etiquetas", "rol,");
  await p.fill("#f-etiquetas", "clásico");
  await p.keyboard.press("Enter");
  await p.click("[data-anadir='plataforma']");
  await p.fill(".nueva-opcion input", "SNES");
  await p.keyboard.press("Enter");
  await p.waitForTimeout(300);
  await c.captura(p, "general-" + nom + "-08-formulari-detalls");
  await p.click("[data-guardar]"); await tancat(p);
  const ct = await fitxa(p, "Chrono Trigger");
  ok("data de només any i detalls desats", ct && ct.fin === "2009" && ct.inicio === null && ct.etiquetas.join() === "rol,clásico" && ct.det.plataforma === "SNES" && ct.nota === null, JSON.stringify(ct && [ct.fin, ct.inicio, ct.etiquetas, ct.det]));
  await afegir();
  await p.fill("#f-titulo", "Solo mes");
  await p.click("fieldset:has(legend:text('Fin')) .precision >> text=Mes");
  await p.fill("#f-fin-anio", "2019");
  ok("l'any escrit no es mou mentre tries el mes", (await p.inputValue("#f-fin-anio")) === "2019" && (await p.inputValue("#f-fin")) === "12");
  await p.selectOption("#f-fin", "07");
  ok("amb un mes posat, els botons de la data caben a la mateixa fila", await p.evaluate(() => { const a = document.querySelector("#f-fin"), b = a.closest(".fecha-fila").lastElementChild; return Math.abs(a.getBoundingClientRect().top + a.offsetHeight / 2 - b.getBoundingClientRect().top - b.offsetHeight / 2) < 4; }));
  ok("les dues dates queden a la mateixa alçada quan van de costat", await p.evaluate(() => { const [a, b] = ["#f-inicio", "#f-fin"].map((x) => document.querySelector(x)), f = (e) => e.closest(".fecha-entrada").getBoundingClientRect().top; return Math.abs(f(a) - f(b)) > 2 || Math.abs(a.getBoundingClientRect().top - b.getBoundingClientRect().top) < 3; }));
  ok("la data aproximada s'explica abans de desar", (await p.textContent(".fecha-entrada:has(#f-fin) .ayuda")).includes("jul 2019"));
  await p.click("[data-guardar]"); await tancat(p);
  ok("data de mes i any", (await fitxa(p, "Solo mes")).fin === "2019-07");
  /* el camp de data, per totes les seves combinacions */
  {
    const fi = "fieldset:has(legend:text('Fin'))";
    const avui = await p.evaluate(() => MR.hoy());
    const ajuda = async () => ((await p.locator(fi + " .ayuda").count()) ? await p.textContent(fi + " .ayuda") : "");
    await afegir();
    await p.fill("#f-titulo", "Fechas");
    await p.click(fi + " .precision >> text=Año");
    ok("només any: comença amb l'any d'avui", (await p.inputValue("#f-fin")) === avui.slice(0, 4) && (await ajuda()).includes(avui.slice(0, 4)));
    await p.fill("#f-fin", "201");
    ok("any a mig escriure: es veu el que tecleges i la data no canvia encara", (await p.inputValue("#f-fin")) === "201" && (await ajuda()).includes(avui.slice(0, 4)));
    await p.fill("#f-fin", "2015");
    ok("any complet: la data passa a ser aquest any", (await ajuda()).includes("2015") && !(await ajuda()).includes(avui.slice(0, 4)));
    await p.click(fi + " .precision >> text=Mes");
    ok("d'any a mes i any: conserva l'any", (await p.inputValue("#f-fin")) === "01" && (await p.inputValue("#f-fin-anio")) === "2015" && (await ajuda()).includes("ene 2015"), await ajuda());
    await p.click(fi + " .precision >> text=Día");
    ok("de mes a dia exacte: primer dia del mes", (await p.inputValue("#f-fin")) === "2015-01-01");
    await p.fill("#f-fin", "2015-03-14");
    await p.click(fi + " .precision >> text=Mes");
    ok("de dia a mes i any: conserva mes i any", (await p.inputValue("#f-fin")) === "03" && (await p.inputValue("#f-fin-anio")) === "2015");
    await p.click(fi + " .fecha-fila button:has-text('Quitar')");
    ok("treure la data: queda buida i en la mateixa precisió", (await p.inputValue("#f-fin")) === "" && (await p.inputValue("#f-fin-anio")) === "" && (await ajuda()) === "");
    await p.selectOption("#f-fin", "05");
    ok("triar només el mes: posa l'any d'avui", (await p.inputValue("#f-fin-anio")) === avui.slice(0, 4) && (await ajuda()).includes("may " + avui.slice(0, 4)), await ajuda());
    ok("amb un mes posat, «Hoy» no hi és: només «Quitar»", (await p.locator(fi + " .fecha-fila button").allTextContents()).join() === "Quitar");
    await p.click(fi + " .fecha-fila button:has-text('Quitar')"); await p.click(fi + " .fecha-fila button:has-text('Hoy')");
    ok("«Hoy» torna al dia exacte d'avui", (await p.inputValue("#f-fin")) === avui);
    await p.click(fi + " .precision >> text=Año");
    await p.fill("#f-fin", "2011");
    await p.click("[data-guardar]"); await tancat(p);
    ok("i es desa el que es veia", (await fitxa(p, "Fechas")).fin === "2011");
    await p.click(".tarjeta[aria-label^='Fechas']").catch(() => {});
    if (await p.locator(".hoja .ficha-cabeza").count()) {
      await p.click("[data-accion='editar']");
      await p.waitForSelector("#f-titulo");
      ok("en editar, la data aproximada torna amb la seva precisió", (await p.inputValue("#f-fin")) === "2011" && (await p.getAttribute(fi + " .precision button:has-text('Año')", "aria-pressed")) === "true");
      await p.click(".hoja-pie .boton.secundario");
      await p.waitForSelector(".hoja .ficha-cabeza");
      await p.click(".hoja-cab button[aria-label='Cerrar']");
    } else ok("en editar, la data aproximada torna amb la seva precisió", false, "no s'ha obert la fitxa");
    await p.evaluate(() => MR.store.eliminar(MR.store.activas().find((f) => f.titulo === "Fechas").id));
    await p.waitForFunction(() => !MR.store.activas().some((f) => f.titulo === "Fechas"));
  }
  await quiet(p);
  const servidor = await llistar(usuari.uid, "fichas");
  ok("tot és al servidor sota el compte (26 fitxes)", servidor.length === 26 && servidor.every((d) => d.name.includes("/usuarios/" + usuari.uid + "/fichas/")), String(servidor.length));

  /* pendents: passar-ne un a acabat demana nota */
  await anar(p, "pendientes");
  await p.waitForSelector(".titulo-pagina:text('Pendientes')");
  await c.captura(p, "general-" + nom + "-09-pendents");
  ok("pendents: 4, prioritat alta primer", (await p.locator(".lista .fila").count()) === 4 && (await p.locator(".lista .fila").first().textContent()).includes("Prioridad alta"));
  const filaPend = await p.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(); return Math.abs(r("[data-accion='azar']").top + r("[data-accion='azar']").height / 2 - r(".pend-cab .fichas-cats").top - r(".pend-cab .fichas-cats").height / 2); });
  ok(mobil ? "els botons de Pendents, a sota de les categories" : "els botons de Pendents, a la fila de les categories", mobil ? filaPend > 30 : filaPend < 6, String(filaPend));
  await p.click("[data-accion='azar']");
  ok("l'atzar en tria un", (await p.textContent("[data-tocado]")).includes("Te ha tocado"));
  const tocat = await p.getAttribute("[data-tocado]", "data-tocado"); await p.click("[data-accion='azar']");
  ok("en tornar-hi, en surt un altre", (await p.getAttribute("[data-tocado]", "data-tocado")) !== tocat);
  ok("cada pendent porta la seva portada i la categoria escrita, i tot cap en una pantalla", (await p.locator(".lista .fila .portada").count()) === 4 && (await p.locator(".lista .fila .lt-cat").count()) === 4 && await p.evaluate(() => document.querySelector(".pagina .lista").getBoundingClientRect().bottom < innerHeight) && (await c.desbordaments(p)).length === 0);
  await p.click(".lista .fila-cuerpo:has-text('Los siete samuráis')");
  await p.waitForSelector(".hoja .ficha-cabeza");
  await p.click("[data-accion='terminar']");
  await p.waitForSelector("#f-nota");
  ok("en acabar s'obre el formulari amb la data d'avui", await p.inputValue("#f-fin") === await p.evaluate(() => MR.hoy()));
  ok("en acabar, primer la nota: el títol i la categoria només surten si es demanen", (await p.locator("#f-titulo, [data-cat], [data-estado]").count()) === 0 && (await p.textContent(".hoja-cab h2")) === "Los siete samuráis" && (await c.desbordaments(p)).length === 0);
  await c.captura(p, "general-" + nom + "-07-acabar");
  ok("i només el que toca: l'opinió és a la vista i la resta, plegada", await p.evaluate(() => { const o = document.querySelector("#f-opinion"); return !o.closest("details") && !document.querySelector(".hoja details.plegable").open && document.querySelectorAll("#f-opinion").length === 1; }));
  await p.click("[data-accion='ver-que']"); await p.waitForSelector("#f-titulo");
  ok("i en demanar-los hi són, amb el que tenien", (await p.inputValue("#f-titulo")) === "Los siete samuráis" && (await p.locator(".cat-puesta.c2").count()) === 1 && (await p.getAttribute("[data-estado='terminado']", "aria-pressed")) === "true");
  await posaNota(p, 8);
  await p.focus("#f-titulo"); await p.keyboard.press("Control+Enter"); await tancat(p);   /* (i amb el teclat, sense passar per tots els camps) */
  ok("pendent → vista amb nota", await p.evaluate(() => { const f = MR.store.ficha("ej06"); return f.estado === "terminado" && f.nota === 8 && f.fin === MR.hoy() && f.prioridad === null; }));
  await p.waitForSelector(".hoja .ficha-cabeza");
  await p.click("[data-accion='favorito']");
  await p.waitForFunction(() => MR.store.ficha("ej06").favorito === true);
  await p.click("[data-accion='papelera']");
  await p.waitForFunction(() => !!MR.store.ficha("ej06").borrado);
  ok("esborrar envia a la paperera", await p.evaluate(() => MR.store.papelera().length === 1));
  await p.click(".aviso button:has-text('Deshacer')");
  await p.waitForFunction(() => !MR.store.ficha("ej06").borrado);
  ok("desfer la recupera", true);
  await p.evaluate(() => MR.store.aPapelera("ej06"));
  await anar(p, "papelera");
  await p.waitForSelector("[data-accion='recuperar']");
  { const fp = await p.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(), mig = (x) => (x.top + x.bottom) / 2; return { desviat: Math.abs(mig(r("[data-accion='recuperar']")) - mig(r(".fila"))), alt: r(".fila").height, titol: r(".borrada .fila-titulo").width, sencer: r(".borrada .fila-titulo").height < 30 }; });
    ok("a la paperera, el títol i els botons van en una línia", fp.desviat < 3 && fp.alt < 76 && fp.titol > 100 && fp.sencer, JSON.stringify(fp)); }
  await p.waitForSelector(".lista .fila");
  await c.captura(p, "general-" + nom + "-10-paperera");
  ok("la paperera diu un sol cop que es guarda 30 dies", (await p.textContent(".cabecera-pagina")).includes("30 días") && (await p.locator(".borrada .pronto").count()) === 0 && (await p.textContent(".borrada .fila-sub")) === "Película");
  /* el que es perdrà aviat, ben visible */
  for (const [fa, diu] of [[27, "se borra en 3 días"], [29, "se borra en 1 día"], [30, "se borra hoy"]]) {
    await p.evaluate((d) => { const f = MR.store.papelera, v = f().map((x) => Object.assign({}, x, { borrado: Date.now() - d * 864e5 - 6e4 })); MR.store.papelera = () => v; window.__torna = () => { MR.store.papelera = f; }; location.hash = "mas"; }, fa);
    await p.waitForSelector(".titulo-pagina:text('Más')"); await anar(p, "papelera"); await p.waitForSelector(".borrada .pronto");
    const text = await p.textContent(".borrada .pronto"); await p.evaluate(() => window.__torna()); ok("i si falta poc, ho avisa: «" + diu + "»", text === diu, text);
  }
  await anar(p, "mas"); await p.waitForSelector(".titulo-pagina:text('Más')"); await anar(p, "papelera"); await p.waitForSelector("[data-accion='recuperar']");
  await p.click("[data-accion='recuperar']");
  await p.waitForFunction(() => MR.store.papelera().length === 0);
  ok("recuperar des de la paperera", true);

  /* configuració: escala de notes i exemples */
  await anar(p, "ajustes");
  await p.waitForSelector(".titulo-pagina:text('Ajustes')");
  const alt = await p.evaluate(() => document.querySelector("#principal").scrollHeight);
  ok("la configuració és curta: les explicacions, plegades", (await p.locator("details[open]").count()) === 0 && (await p.locator("details.explicacion").count()) === 3 && alt < 2600, alt + " px");
  ok("que el títol s'envia a altres serveis es veu sense desplegar res", /se envía a otros servicios|s'envia a altres serveis/.test(await p.innerText("[data-panel='sugerencias']")) && !/Open Library/.test(await p.innerText("[data-panel='sugerencias']")));
  await p.focus("[data-panel='sugerencias'] summary"); await p.keyboard.press("Enter");
  ok("amb el teclat es desplega què s'envia i a qui", /Open Library/.test(await p.innerText("[data-panel='sugerencias']")));
  await p.click("[data-panel='escala'] summary");
  await p.fill("#leyenda-10", "Inolvidable");
  await p.click("[data-accion='guardar-escala']");
  await p.waitForFunction(() => MR.store.leyenda()["10"] === "Inolvidable" && MR.store.estado.guardando === 0);
  ok("escala de notes editable i desada", await p.evaluate(() => MR.store.leyenda()["9"] === "Excelente"));
  await p.waitForTimeout(200);
  await c.captura(p, "general-" + nom + "-11-configuracio");
  ok("sense desbordaments a la configuració", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  /* mentre s'esborren, cap de les que ja han marxat no pot tornar a sortir: s'apunta cada canvi del recompte */
  await p.evaluate(() => { let menys = MR.store.activas().length; window.__tornen = 0;
    MR.store.suscribir(() => { const n = MR.store.activas().length; if (n > menys) window.__tornen++; menys = Math.min(menys, n); }); });
  /* i una es desa just abans: tampoc no ha de quedar enrere */
  await p.evaluate(() => { MR.store.guardar(MR.clonar(MR.store.activas().find((f) => f.ejemplo))); });
  /* les 3 que he afegit i els exemples que he editat pel camí, que ja són meus */
  const meves = await p.evaluate(() => MR.store.activas().filter((f) => !f.ejemplo).length);
  await p.click("[data-accion='borrar-ejemplos']");
  await p.waitForFunction((n) => MR.store.activas().length === n, meves, { timeout: 25000 });
  ok("esborrar els exemples deixa les meves i els que he editat", meves > 3 && await p.evaluate(() => MR.store.activas().every((f) => !f.ejemplo)), String(meves));
  await quiet(p);
  ok("i cap no reapareix pel camí", (await p.evaluate(() => window.__tornen)) === 0, String(await p.evaluate(() => window.__tornen)));
  ok("i al servidor també", (await llistar(usuari.uid, "fichas")).length === meves);
  ok("sense errors a la consola", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).slice(0, 4).join(" || "));
  await D.ctx.close();
}

async function enCatala(navegador, nom, mida) {
  console.log("\n== general · català · " + nom + " " + mida.width + "x" + mida.height);
  const mobil = mida.width < 900;
  await c.netejar();
  const usuari = await c.nouUsuari("anna@example.com", CLAU);
  /* una fitxa desada amb el format antic: gènere i plataforma com a text */
  await crear(usuari.uid, "fichas", "antiga0000001", { id: "antiga0000001", categoria: "videojuegos", titulo: "Joc antic", estado: "terminado", inicio: "2026-12-08", fin: "2026-12-12", nota: 9, veredicto: "encanto",
    det: { completo: true, genero: "Metroidvania", horas: 10, plataforma: "PC" }, etiquetas: ["Metroidvania"], subnotas: { graficos: 6, historia: 7, jugabilidad: 8, musica: 6 },
    opinion: "M'ha agradat molt.", creado: 1797091926553, modificado: 1797091926553, v: 1 });
  const D = await c.dispositiu(navegador, mida);
  const p = D.pagina;
  const afegir = async () => { if (mobil) await p.click(".nav-mas"); else await p.click(".lateral .boton"); await p.waitForSelector("#f-titulo"); };
  const obrirDetalls = async () => { if (!(await p.evaluate(() => document.querySelector("details.plegable").open))) await p.click("details.plegable > summary"); };
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.waitForSelector(".tarjeta", { timeout: 8000 });
  await p.evaluate(() => { MR.faltan = new Set(); });
  const imatge = await c.imatgeDeProva(p, 600, 900);
  const FOTO = { name: "portada.jpg", mimeType: "image/jpeg", buffer: imatge };

  ok("català per defecte", await p.evaluate(() => MR.idioma === "ca" && document.documentElement.lang === "ca"));
  await anar(p, "fichas");
  ok("títols i menú en català", (await p.textContent(".titulo-pagina")) === "Totes les fitxes" && (await p.textContent("body")).includes("Configuració") && (await p.textContent("body")).includes("Videojocs"));
  ok("dates en català", await p.evaluate(() => MR.fmtFechaLarga("2024-04-01") === "l'1 d'abril de 2024" && MR.fmtFechaLarga("2024-08") === "l'agost de 2024" && MR.fmtFechaLarga("2024-03-03") === "el 3 de març de 2024" && MR.fmtFecha("2026-12-12") === "12 des 2026"));

  /* fitxa antiga i portada posada des de fora (com es farà en migrar les dades) */
  ok("la fitxa antiga es llegeix", await p.evaluate(() => MR.store.activas().length === 1 && MR.store.activas()[0].titulo === "Joc antic"));
  ok("sense foto: portada generada", (await p.locator(".tarjeta .portada.con-foto").count()) === 0);
  await crear(usuari.uid, "portadas", "portadaantiga01", { datos: "data:image/jpeg;base64," + imatge.toString("base64"), creado: Date.now() });
  await canviar(usuari.uid, "fichas/antiga0000001", { portada: "portadaantiga01", modificado: Date.now() });
  await p.waitForSelector(".tarjeta .portada.con-foto img", { timeout: 15000 });
  await p.waitForFunction(() => { const i = document.querySelector(".tarjeta .portada.con-foto img"); return i && i.complete && i.naturalWidth > 0; });
  ok("portada afegida des de fora: apareix sola", (await p.getAttribute(".tarjeta .portada.con-foto img", "src")).startsWith("data:image/jpeg"));
  ok("la targeta amb foto ensenya el títol a sota", (await p.textContent(".tarjeta .tarjeta-titulo")) === "Joc antic");
  await p.waitForTimeout(300);
  await c.captura(p, "general-" + nom + "-c01-llista-foto");
  await p.click(".tarjeta");
  await p.waitForSelector(".hoja .ficha-cabeza");
  await p.waitForTimeout(350);
  await c.captura(p, "general-" + nom + "-c02-fitxa-foto");
  const text = await p.textContent(".hoja");
  ok("fitxa antiga: dades en català", ["Gènere", "Metroidvania", "Plataforma", "Hores jugades", "M'ha encantat", "Jugabilitat"].every((t) => text.includes(t)));
  ok("fitxa amb foto: imatge sencera", await p.evaluate(() => { const r = document.querySelector(".ficha-cabeza .portada.con-foto img").getBoundingClientRect(); return Math.abs(r.height / r.width - 1.5) < 0.05; }));
  ok("sense desbordaments a la fitxa amb foto", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));

  /* editar: les opcions venen marcades; afegir-ne de la llista i una de pròpia */
  await p.click("[data-accion='editar']");
  await p.waitForSelector("#f-titulo");
  await obrirDetalls();
  const marcades = () => p.evaluate(() => Array.from(document.querySelectorAll(".hoja .campo.ancho .opcion[aria-pressed='true']")).map((b) => b.textContent.trim()));
  ok("en editar, el gènere i la plataforma antics surten marcats", JSON.stringify(await marcades()) === JSON.stringify(["PC", "Metroidvania"]), JSON.stringify(await marcades()));
  const generes = () => p.evaluate(() => Array.from(document.querySelectorAll("[data-ver-mas='genero']")[0].closest(".opciones").querySelectorAll(".opcion[aria-pressed]")).map((b) => b.textContent.trim()));
  const curts = await generes();
  ok("de les llistes llargues se'n veuen vuit, i les triades", curts.length <= 9 && curts.includes("Metroidvania"), curts.join(" | "));
  ok("i el botó diu quantes en falten", (await p.textContent("[data-ver-mas='genero']")) === "Mostra'n més (" + (21 - curts.length) + ")" && (await p.getAttribute("[data-ver-mas='genero']", "aria-expanded")) === "false", await p.textContent("[data-ver-mas='genero']"));
  const plats = await p.evaluate(() => {
    const fets = {}; MR.store.activas().filter((f) => f.categoria === "videojuegos").forEach((f) => MR.listaDe(f.det && f.det.plataforma).forEach((x) => { fets[MR.tOp(x)] = 1; }));
    const f = Array.from(document.querySelectorAll(".hoja fieldset")).find((x) => (x.querySelector("legend") || {}).textContent === MR.t("Plataforma"));
    return { fets: Object.keys(fets), surten: Array.from(f.querySelectorAll(".opcion[aria-pressed]")).map((b) => b.textContent.trim()) };
  });
  ok("les plataformes que ja has fet servir sempre són a la vista", plats.fets.length > 0 && plats.fets.every((x) => plats.surten.includes(x)), JSON.stringify(plats));
  await p.click("[data-ver-mas='genero']");
  ok("en desplegar-la, les que ja es veien no es mouen", (await generes()).slice(0, 8).join("|") === curts.slice(0, 8).join("|"));
  ok("opcions habituals, totes a mà", (await p.locator("fieldset:has(legend:text('Gènere')) .opcion").count()) >= 20 && (await p.locator("fieldset:has(legend:text('Plataforma')) .opcion").count()) >= 10);
  const aires = await p.evaluate(() => Array.from(document.querySelectorAll(".hoja .campo")).filter((e) => e.offsetHeight && !e.classList.contains("fecha-entrada")).map((e) => {
    const t = e.querySelector(":scope > legend:not(.solo-lector), :scope > label, :scope > .etq"), s = t && t.nextElementSibling;
    return s ? Math.round(s.getBoundingClientRect().top - t.getBoundingClientRect().bottom) : 6; }));
  ok("tots els títols del formulari deixen el mateix espai a sota", aires.length > 6 && aires.every((x) => x >= 5 && x <= 7), aires.join(" "));
  await p.click("fieldset:has(legend:text('Gènere')) .opcion:text-is('Indie')");
  await p.click("fieldset:has(legend:text('Gènere')) .opcion:text-is('Acció')");
  await p.click("[data-anadir='genero']");
  await p.fill(".nueva-opcion input", "Cozy");
  await p.keyboard.press("Enter");
  await p.waitForSelector("fieldset:has(legend:text('Gènere')) .opcion:text-is('Cozy')[aria-pressed='true']");
  await p.click("[data-anadir='genero']");
  await p.fill(".nueva-opcion input", "aventura");
  await p.click(".nueva-opcion .boton:not(.secundario)");
  /* (una altra manera de dir-ne una que ja hi és tampoc no s'afegeix; una botiga del PC, sí, que no és el mateix) */
  const triada = () => p.locator("#campo-plataforma .opcion[aria-pressed='true']").allTextContents(), altra = async (x) => { await p.click("[data-anadir='plataforma']"); await p.fill(".nueva-opcion input", x); await p.keyboard.press("Enter"); await p.waitForTimeout(100); return (await triada()).join(); };
  const triades = [await altra("PlayStation 5"), await altra("nintendo switch"), await altra("Steam")];
  ok("«PlayStation 5» a «+ Altra» tria la PS5, i «Steam» s'afegeix", triades.join("|") === "PS5|Switch|Steam", triades.join("|"));
  await p.click("#campo-plataforma .opcion:text-is('PC')");
  await p.waitForTimeout(400);
  await c.captura(p, "general-" + nom + "-c03-formulari-opcions");
  ok("sense desbordaments al formulari amb opcions", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.click("[data-guardar]"); await tancat(p);
  let f = await fitxa(p, "Joc antic");
  ok("gènere desat com a llista, amb valors estables", JSON.stringify(f.det.genero) === JSON.stringify(["Metroidvania", "Indie", "Acción", "Cozy", "Aventura"]) && f.det.plataforma === "PC", JSON.stringify(f.det));
  ok("la resta de la fitxa no es toca", f.opinion === "M'ha agradat molt." && f.det.horas === 10 && f.det.completo === true && f.subnotas.jugabilidad === 8 && f.nota === 9 && f.portada === "portadaantiga01" && f.inicio === "2026-12-08" && f.fin === "2026-12-12" && f.etiquetas.join() === "Metroidvania", JSON.stringify(f));
  await quiet(p);
  const propies = await p.evaluate(() => JSON.stringify([MR.store.opcionesPropias("generos_juego"), MR.store.opcionesPropias("consolas")]));
  ok("l'opció pròpia queda desada i la repetida no", propies === '[["Cozy"],["Steam"]]', propies);
  await p.evaluate(() => MR.store.quitarOpcion("consolas", "Steam"));
  await p.waitForSelector(".hoja .ficha-cabeza");
  ok("la fitxa mostra els gèneres traduïts", (await p.textContent("[data-dato='genero']")).includes("Metroidvania, Indie, Acció, Cozy, Aventura"), await p.textContent("[data-dato='genero']"));
  await p.click(".hoja-cab button[aria-label='Tanca']");

  /* fitxa nova: triar de la llista i pujar una portada */
  await afegir();
  await p.fill("#f-titulo", "Prova amb foto");
  await obrirDetalls();
  const usades = await p.evaluate(() => { const n = {}; MR.store.activas().forEach((f) => { if (f.categoria === "videojuegos") MR.listaDe(f.det.genero).forEach((g) => { n[g] = (n[g] || 0) + 1; }); }); return Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 5).map((g) => MR.tOp(g)); });
  const nous = await generes();
  ok("en una fitxa nova, primer surten els gèneres que més es fan servir, i només aquests", nous.length === usades.length && usades.every((g) => nous.includes(g)), nous.join(" | ") + " / " + usades.join(" | "));
  ok("l'opció pròpia s'ofereix a les fitxes noves", (await p.locator("fieldset:has(legend:text('Gènere')) .opcion:text-is('Cozy')").count()) === 1);
  await p.click("fieldset:has(legend:text('Plataforma')) .opcion:text-is('Switch')");
  await p.click("fieldset:has(legend:text('Plataforma')) .opcion:text-is('PS5')");
  await p.setInputFiles("#f-portada", FOTO);
  await p.waitForSelector(".portada-muestra .portada.con-foto img", { timeout: 15000 });
  await p.waitForTimeout(250);
  await c.captura(p, "general-" + nom + "-c04-formulari-portada");
  await p.click("[data-guardar]"); await tancat(p);
  f = await fitxa(p, "Prova amb foto");
  ok("fitxa nova amb portada i una sola plataforma", f && await p.evaluate((id) => MR.store.esIdPortada(id), f.portada) && f.det.plataforma === "PS5", JSON.stringify(f && [f.portada, f.det]));
  await quiet(p);
  ok("la imatge pujada és un JPEG reduït al servidor", (await llistar(usuari.uid, "portadas")).some((d) => d.name.endsWith("/" + f.portada) && d.fields.datos.stringValue.startsWith("data:image/jpeg")));

  /* enganxar una imatge, error en pujar, fitxer que no és imatge i treure la imatge */
  await p.click(".tarjeta[aria-label^='Prova amb foto']");
  await p.waitForSelector(".hoja .ficha-cabeza");
  await p.click("[data-accion='editar']");
  await p.waitForSelector("#f-titulo");
  const srcAbans = await p.evaluate(() => { const i = document.querySelector(".portada-muestra img"); return i ? i.getAttribute("src") : ""; });
  await p.evaluate(async () => {
    const llenc = document.createElement("canvas"); llenc.width = 1800; llenc.height = 1200;
    llenc.getContext("2d").fillRect(0, 0, 1800, 1200);
    const blob = await new Promise((r) => llenc.toBlob(r, "image/png"));
    const dt = new DataTransfer(); dt.items.add(new File([blob], "enganxada.png", { type: "image/png" }));
    document.querySelector("#f-titulo").dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  await p.waitForFunction((abans) => { const i = document.querySelector(".portada-muestra img"); return i && i.getAttribute("src") !== abans && document.querySelector("details.plegable").open; }, srcAbans, { timeout: 15000 });
  ok("enganxar una imatge la puja i obre els detalls", true);
  const srcEnganxada = await p.getAttribute(".portada-muestra img", "src");
  await p.waitForFunction(() => !document.querySelector("[data-guardar]").disabled);
  await c.posarRegles(c.REGLES_TANCADES);
  await p.fill("#f-titulo", "Prova amb foto 2");
  await p.setInputFiles("#f-portada", FOTO);
  await p.waitForSelector(".portada-campo .error-campo", { timeout: 15000 });
  ok("error en pujar la imatge: avisa i no es perd res", (await p.textContent(".portada-campo .error-campo")).includes("No s'ha pogut pujar la imatge") && (await p.inputValue("#f-titulo")) === "Prova amb foto 2" && (await p.getAttribute(".portada-muestra img", "src")) === srcEnganxada);
  await c.posarRegles(c.REGLES);
  await p.setInputFiles("#f-portada", { name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hola") });
  await p.waitForFunction(() => { const e = document.querySelector(".portada-campo .error-campo"); return e && e.textContent.includes("no és una imatge"); }, null, { timeout: 8000 });
  ok("un fitxer que no és una imatge es rebutja amb un avís", true);
  await p.click(".portada-acciones .boton:has-text('Treu la imatge')");
  ok("treure la imatge torna a la portada de color", (await p.locator(".portada-muestra .portada.con-foto").count()) === 0);
  await p.click("[data-guardar]"); await tancat(p);
  f = await fitxa(p, "Prova amb foto 2");
  ok("desada sense portada", f && f.portada === null);
  await quiet(p); await p.waitForTimeout(800);
  ok("i no queda cap imatge sense fitxa al servidor", (await llistar(usuari.uid, "portadas")).length === 1, String((await llistar(usuari.uid, "portadas")).length));
  await p.waitForSelector(".hoja .ficha-cabeza");
  await p.click(".hoja-cab button[aria-label='Tanca']");

  /* configuració: opcions pròpies */
  await anar(p, "ajustes");
  await p.waitForSelector(".titulo-pagina:text-is('Configuració')");
  ok("l'opció pròpia surt a la configuració", (await p.textContent("[data-panel='opciones']")).includes("Gèneres de videojocs") && (await p.locator("[data-panel='opciones'] .chip").count()) === 1);
  await p.click("[data-panel='opciones'] .chip button");
  await p.waitForFunction(() => !document.querySelector("[data-panel='opciones'] .chip")); await p.locator("[data-aviso-accion]").last().click();
  await p.waitForSelector("[data-panel='opciones'] .chip"); ok("treure una opció pròpia es pot desfer", true);
  await p.click("[data-panel='opciones'] .chip button");
  await p.waitForFunction(() => MR.store.opcionesPropias("generos_juego").length === 0);
  ok("treure-la no canvia la fitxa que la fa servir", await p.evaluate(() => MR.store.activas().find((x) => x.titulo === "Joc antic").det.genero.includes("Cozy")));

  /* exemples en català i mapa */
  ok("amb fitxes pròpies i cap d'exemple, Ajustos ja no n'ofereix", (await p.locator("[data-panel='ejemplos'], [data-accion='crear-ejemplos']").count()) === 0);
  await p.evaluate(() => MR.store.cargarEjemplos());
  await p.waitForFunction(() => MR.store.activas().length === 25, null, { timeout: 25000 });
  ok("exemples creats en català", await p.evaluate(() => ["El viatge de Chihiro", "Els set samurais", "El nom del vent", "Islàndia en cotxe"].every((t) => MR.store.activas().some((x) => x.titulo === t))));
  await anar(p, "sitios-de-comer");
  await p.waitForSelector(".titulo-pagina:text-is('Llocs per menjar')");

  /* filtre per tipus de cuina, a un toc */
  const xips = () => p.evaluate(() => Array.from(document.querySelectorAll("[data-faceta='cocina'] .opcion")).map((b) => b.textContent.replace(/\s+/g, " ").trim()));
  const targetes = () => p.locator(".rejilla .tarjeta").count();
  const totsElsLlocs = await targetes();
  ok("a Llocs per menjar hi ha el filtre per tipus de cuina: els que es fan servir, amb quants n'hi ha", JSON.stringify(await xips()) === JSON.stringify(["Totes", "Braseria 1", "Japonesa 1", "Marisc 1", "Ramen 1", "Tapes 1"]), JSON.stringify(await xips()));
  const cercaLlocs = mobil ? "#buscar-lista" : "#buscar-global";
  await p.fill(cercaLlocs, "ramen kumo"); await p.waitForTimeout(200);
  ok("amb una cerca posada, només les cuines que hi porten alguna fitxa", JSON.stringify(await xips()) === JSON.stringify(["Totes", "Japonesa 1", "Ramen 1"]), JSON.stringify(await xips()));
  await anar(p, "fichas"); await p.waitForTimeout(200);
  ok("la cerca segueix en passar d'una llista a una altra", (await p.inputValue(cercaLlocs)) === "ramen kumo" && (await targetes()) === 1);
  await anar(p, "resumen"); await p.waitForTimeout(200); await anar(p, "sitios-de-comer"); await p.waitForTimeout(200);
  ok("i es treu en anar a una altra pantalla", (await p.inputValue(cercaLlocs)) === "" && (await targetes()) === 3, await p.inputValue(cercaLlocs));
  await p.click("[data-faceta-valor='Japonesa']"); await p.waitForTimeout(150);
  ok("en tocar «Japonesa» només queden els japonesos, i es veu que hi ha un filtre posat", totsElsLlocs === 3 && (await targetes()) === 1 && (await p.locator(".tarjeta[aria-label^='Ramen Kumo']").count()) === 1
    && (await p.getAttribute("[data-faceta-valor='Japonesa']", "aria-pressed")) === "true" && (await p.textContent("[data-filtros]")).includes("(1)"), totsElsLlocs + " → " + (await targetes()) + " " + (await p.textContent("[data-filtros]")));
  ok("sense desbordaments amb el filtre de cuina", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await c.captura(p, "general-" + nom + "-cuina");
  await anar(p, "fichas"); await p.waitForTimeout(200);
  ok("el filtre de cuina no surt ni filtra a les altres llistes", (await p.locator("[data-faceta]").count()) === 0 && parseInt(await p.textContent(".cuenta-lista p"), 10) === await p.evaluate(() => MR.store.activas().length), await p.textContent(".cuenta-lista p"));   /* (les targetes es pinten de mica en mica: es mira el recompte) */
  await anar(p, "sitios-de-comer"); await p.waitForTimeout(200);
  ok("en tornar a Llocs per menjar segueix posat", (await targetes()) === 1 && (await p.getAttribute("[data-faceta-valor='Japonesa']", "aria-pressed")) === "true");
  await p.click("[data-faceta-valor='Tapas']"); await p.waitForTimeout(150);
  ok("tocant-ne un altre es canvia (un lloc pot tenir més d'un tipus de cuina)", (await targetes()) === 1 && (await p.locator(".tarjeta[aria-label^='La Tasca del Port']").count()) === 1);
  await p.click("[data-faceta-valor='Tapas']"); await p.waitForTimeout(150);
  ok("i tornant-lo a tocar (o amb «Totes») es treu", (await targetes()) === 3 && (await p.getAttribute("[data-faceta-valor='']", "aria-pressed")) === "true" && !(await p.textContent("[data-filtros]")).includes("("));
  await p.click(".tarjeta[aria-label^='Ramen Kumo']");
  await p.waitForSelector("[data-dato='direccion'] a");
  let href = await p.getAttribute("[data-dato='direccion'] a", "href");
  ok("mapa sense enllaç: cerca per nom, adreça i ciutat", href.startsWith("https://www.google.com/maps/search/?api=1&query=") && decodeURIComponent(href.split("query=")[1]) === "Ramen Kumo, Calle del Pez, 12, Madrid", href);
  ok("l'enllaç del mapa s'obre a part", (await p.getAttribute("[data-dato='direccion'] a", "target")) === "_blank" && (await p.getAttribute("[data-dato='direccion'] a", "rel")).includes("noopener"));
  await p.waitForTimeout(300);
  await c.captura(p, "general-" + nom + "-c05-fitxa-mapa");
  await p.click("[data-accion='editar']");
  await p.waitForSelector("#f-titulo");
  await obrirDetalls();
  await p.click("[data-ver-mas='cocina']");
  ok("tipus de cuina amb opcions", (await p.locator("fieldset:has(legend:text('Tipus de cuina')) .opcion").count()) >= 20 && (await marcades()).includes("Ramen"));
  await p.fill("#campo-mapa", "maps.google.com/ramen");
  ok("enllaç sense https: avís al moment", (await p.textContent(".hoja")).includes("L'enllaç ha de començar per https://"));
  await p.click("[data-guardar]");
  await p.waitForSelector(".hoja-pie .error-campo");
  ok("enllaç sense https: no es desa", (await p.textContent(".hoja-pie .error-campo")).includes("L'enllaç del mapa ha de començar per https://"));
  await p.fill("#campo-mapa", "https://maps.app.goo.gl/AbC123xyz");
  await p.waitForTimeout(250);
  ok("en corregir l'enllaç, l'avís de baix desapareix sol", (await p.locator(".hoja-pie .error-campo").count()) === 0);
  await c.captura(p, "general-" + nom + "-c06-formulari-mapa");
  ok("sense desbordaments al formulari de llocs", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.click("[data-guardar]"); await tancat(p);
  await p.waitForSelector("[data-bloque='mapa'] a");
  ok("mapa amb enllaç: obre el punt exacte", (await p.getAttribute("[data-bloque='mapa'] a", "href")) === "https://maps.app.goo.gl/AbC123xyz" && !(await p.textContent(".hoja")).includes("maps.app.goo.gl"));
  await p.click(".hoja-cab button[aria-label='Tanca']");
  await anar(p, "viajes");
  await p.click(".tarjeta[aria-label^='El Japó a la primavera']");
  await p.waitForSelector("[data-dato='destino'] a");
  href = await p.getAttribute("[data-dato='destino'] a", "href");
  ok("viatges: el mapa va amb la destinació, sense apartat propi", (await p.locator("[data-bloque='mapa']").count()) === 0);
  ok("viatges: el mapa cerca la destinació i el país", decodeURIComponent(href.split("query=")[1]) === "Tòquio, Kyoto i Osaka, Japó", href);
  await p.click(".hoja-cab button[aria-label='Tanca']");

  /* cerca en tots dos idiomes */
  await anar(p, "fichas");
  const cercador = mobil ? "#buscar-lista" : "#buscar-global";
  await p.fill(cercador, "ciencia ficcio"); await p.waitForTimeout(250);
  const nCa = await p.locator(".rejilla .tarjeta").count();
  await p.fill(cercador, "accio"); await p.waitForTimeout(250);
  const nAccio = await p.locator(".rejilla .tarjeta").count();
  ok("cerca pel gènere en català", nCa === 3 && nAccio >= 2, nCa + " / " + nAccio);
  await p.fill(cercador, "");

  /* la lupa de dalt, al mòbil: un toc des de qualsevol pantalla i ja es pot escriure */
  const lupa = p.locator("[data-accion='buscar']"), focus = () => p.evaluate(() => document.activeElement.id + " " + location.hash);
  if (mobil) {
    await anar(p, "inicio"); await lupa.click(); await p.waitForFunction(() => document.activeElement.id === "buscar-lista");
    ok("la lupa porta de l'inici a la cerca de totes les fitxes", (await focus()) === "buscar-lista #fichas", await focus());
    await p.keyboard.type("elden"); await p.waitForTimeout(250);
    ok("i s'hi pot escriure tot seguit", (await p.locator(".rejilla .tarjeta").count()) === 1);
    await p.fill(cercador, ""); await anar(p, "videojuegos"); await lupa.click();
    ok("en una llista, cerca en aquella llista", (await focus()) === "buscar-lista #videojuegos", await focus());
    ok("la lupa té nom i es pot tocar bé", (await lupa.getAttribute("aria-label")) === "Cerca a totes les fitxes" && (await lupa.boundingBox()).width >= 44, await lupa.getAttribute("aria-label"));
  } else ok("a l'ordinador no cal la lupa: la cerca ja és a dalt", !(await lupa.isVisible()));

  /* passeig per totes les pantalles per caçar textos sense traduir */
  await anar(p, "inicio"); await p.waitForTimeout(200); await c.captura(p, "general-" + nom + "-c07-inici");
  ok("sense desbordaments a l'inici", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await anar(p, "fichas");
  await p.click("[data-filtros]"); await p.waitForTimeout(150);
  await p.click("[data-vista='tabla']"); await p.waitForSelector("table.tabla"); await c.captura(p, "general-" + nom + "-c08-taula");
  await p.click("[data-vista='rejilla']");
  for (const cat of ["videojuegos", "peliculas", "series", "libros", "manga", "manhwa", "sitios-de-comer", "viajes"]) {
    await anar(p, cat);
    await p.locator(".rejilla .tarjeta").first().click();
    await p.waitForSelector(".hoja .ficha-cabeza");
    await p.click("[data-accion='editar']");
    await p.waitForSelector("#f-titulo");
    await obrirDetalls();
    for (const e of await p.evaluate(() => Array.from(document.querySelectorAll("[data-estado]")).map((b) => b.dataset.estado))) await p.click("[data-estado='" + e + "']");
    if (cat === "libros") { await p.waitForTimeout(200); await c.captura(p, "general-" + nom + "-c09-formulari-llibre"); ok("sense desbordaments al formulari de llibres", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | ")); }
    await p.click(".hoja-pie .boton.secundario");
    await p.waitForTimeout(250); if (await p.locator(".dialogo").count()) await p.click(".dialogo .boton.peligro");   /* (si acaba amb el mateix estat que tenia, no hi ha res a descartar) */
    await p.waitForSelector(".hoja .ficha-cabeza");
    await p.click(".hoja-cab button[aria-label='Tanca']");
    await p.waitForTimeout(120);
  }
  await anar(p, "pendientes"); await p.click("[data-accion='azar']"); await p.waitForTimeout(150); await c.captura(p, "general-" + nom + "-c10-pendents");
  await p.evaluate(() => MR.store.aPapelera(MR.store.activas().find((x) => x.titulo === "Prova amb foto 2").id));
  await anar(p, "papelera"); await p.waitForSelector(".lista .fila"); await c.captura(p, "general-" + nom + "-c11-paperera");
  ok("paperera en català", (await p.textContent(".cabecera-pagina")).includes("30 dies"));

  /* canvi d'idioma */
  await anar(p, "ajustes");
  await p.waitForTimeout(200); await c.captura(p, "general-" + nom + "-c12-configuracio");
  ok("sense desbordaments a la configuració", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  const falten = await p.evaluate(() => Array.from(MR.faltan));
  ok("cap text sense traduir en tot el passeig", falten.length === 0, falten.slice(0, 12).join(" | "));
  await p.click("[data-panel='apariencia'] [data-idioma='es']");
  await p.waitForSelector(".titulo-pagina:text-is('Ajustes')");
  ok("canviar a castellà ho repinta tot", (await p.textContent("body")).includes("Videojuegos") && await p.evaluate(() => document.documentElement.lang === "es"));
  await p.waitForFunction(() => MR.store.estado.ajustes && MR.store.estado.ajustes.idioma === "es");
  await quiet(p);
  await p.reload();
  await p.waitForFunction(() => window.MR && MR.store.estado.fase === "listo", null, { timeout: 15000 });
  ok("l'idioma triat es recorda en recarregar", await p.evaluate(() => MR.idioma === "es"));
  await canviar(usuari.uid, "config/ajustes", { idioma: "ca", modificado: Date.now() });
  await p.waitForFunction(() => MR.idioma === "ca", null, { timeout: 15000 });
  await p.waitForTimeout(200);
  ok("si canvia en un altre dispositiu, aquí també", (await p.textContent("body")).includes("Videojocs"));
  ok("sense errors a la consola", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).slice(0, 4).join(" || "));
  await D.ctx.close();
}

/* Una captura de cada mida en mode fosc. */
async function fosc(navegador) {
  console.log("\n== general · mode fosc");
  for (const [nom, mida] of [["mobil", c.MOBIL], ["ordinador", c.ORDINADOR]]) {
    await c.netejar();
    await c.nouUsuari("anna@example.com", CLAU);
    const D = await c.dispositiu(navegador, mida, { tema: "dark" });
    const p = D.pagina;
    await p.goto(c.WEB);
    await p.waitForSelector(".entrada-caja"); await p.waitForTimeout(300);
    await c.captura(p, "general-" + nom + "-fosc-01-entrada");
    await c.entrar(p, "anna@example.com", CLAU);
    await p.click("[data-ejemplos]");
    await p.waitForFunction(() => MR.store.activas().length === 23, null, { timeout: 20000 });
    await anar(p, "fichas"); await p.waitForSelector(".rejilla .tarjeta"); await p.waitForTimeout(400);
    await c.captura(p, "general-" + nom + "-fosc-02-fitxes");
    await anar(p, "ajustes"); await p.locator("[data-panel='cuenta']").scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
    await c.captura(p, "general-" + nom + "-fosc-03-configuracio");
    ok("mode fosc (" + nom + "): pantalles pintades sense errors", D.errors.filter(filtreErrors).length === 0, D.errors.slice(0, 3).join(" || "));
    await D.ctx.close();
  }
}

(async () => {
  const navegador = await c.chromium.launch();
  if (c.part(1)) { await enCastella(navegador, "mobil", c.MOBIL); await enCatala(navegador, "mobil", c.MOBIL); }
  if (c.part(2)) { await enCastella(navegador, "ordinador", c.ORDINADOR); await enCatala(navegador, "ordinador", c.ORDINADOR); await fosc(navegador); }
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
