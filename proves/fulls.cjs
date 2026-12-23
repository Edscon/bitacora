/* Fulls i diàlegs (el que s'obre a sobre de la pàgina: una fitxa, el formulari, una pregunta de confirmació):
   el botó enrere tanca el de més amunt en lloc de canviar de secció, Escape fa el mateix,
   i en tancar no queda cap entrada de més a l'historial.
   I el focus del teclat: mentre n'hi ha un d'obert, el de darrere no es pot enfocar (els avisos, sí).
   A mida de mòbil i d'ordinador, amb dades inventades. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";
const filtreErrors = (e) => !/Failed to load resource|400 \(Bad Request\)/.test(e);

async function recorregut(navegador, nom, mida) {
  console.log("\n== fulls · " + nom + " " + mida.width + "x" + mida.height);
  const mobil = mida.width < 900;
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida);
  const p = D.pagina;

  const seccio = () => p.evaluate(() => location.hash.replace(/^#/, ""));
  const fulls = () => p.locator(".hoja").count();
  const dialegs = () => p.locator(".dialogo").count();
  /* L'historial ja és al seu lloc: hi ha l'entrada de més només si hi ha alguna cosa oberta. */
  const assentat = async () => {
    await p.waitForFunction(() => !!(history.state && history.state.capa) === !!document.querySelector(".hoja, .dialogo"), null, { timeout: 5000 });
    await p.waitForTimeout(150);
  };
  /* El botó enrere del navegador (o del mòbil). */
  const enrere = async () => { await p.goBack(); await p.waitForTimeout(250); await assentat(); };
  const anar = async (ruta) => {
    if (mobil) await p.click(ruta === "inicio" ? ".navinf button:nth-child(1)" : ruta === "fichas" ? ".navinf button:nth-child(2)" : "[data-nav='" + ruta + "']");
    else await p.click(".lateral .nav-item:has-text('" + { inicio: "Inici", fichas: "Totes les fitxes", tiempo: "Línia temporal", papelera: "Paperera" }[ruta] + "')");
    await p.waitForFunction((r) => location.hash === "#" + r, ruta);
    await p.waitForTimeout(150);
  };
  const afegir = async () => { if (mobil) await p.click(".nav-mas"); else await p.click(".lateral .boton"); await p.waitForSelector("#f-titulo"); await assentat(); };
  const obrir = async (titol) => { await p.click(".tarjeta[aria-label^=\"" + titol + ",\"]"); await p.waitForSelector(".hoja .ficha-cabeza"); await assentat(); };
  const tancarAmbX = async () => { await p.click(".hoja-cab button[aria-label='Tanca']"); await p.waitForFunction(() => !document.querySelector(".hoja")); await assentat(); };
  const esborrany = () => p.evaluate(() => !!localStorage.getItem("bitacora:borrador"));

  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(() => { MR.faltan = new Set(); });
  /* prou fitxes perquè la llista es desplaci: 40 llibres i un joc */
  await p.evaluate(async () => {
    for (let i = 1; i <= 40; i++) {
      const f = MR.fichaNueva("libros"); f.titulo = "Llibre " + (i < 10 ? "0" : "") + i; f.nota = 5 + (i % 5);
      await MR.store.guardar(MR.prepararFicha(f));
    }
    const j = MR.fichaNueva("videojuegos"); j.titulo = "Joc de prova"; j.favorito = true;
    await MR.store.guardar(MR.prepararFicha(j));
  });

  /* ================= una fitxa oberta ================= */
  await anar("fichas");
  /* un filtre posat i la llista desplaçada: han de continuar igual en tancar */
  await p.locator(".fichas-cats button:visible, .lateral button:visible").filter({ hasText: "Llibres" }).first().click();
  await p.waitForTimeout(200);
  const rutaLlista = await seccio();
  await obrir("Llibre 20");   /* (per tocar-la, la llista baixa fins on és) */
  const abans = await p.evaluate(() => ({ baixat: document.getElementById("principal").scrollTop, targetes: document.querySelectorAll(".tarjeta").length }));
  ok("en obrir una fitxa la secció no canvia", (await seccio()) === rutaLlista && (await fulls()) === 1);
  await enrere();
  ok("enrere tanca la fitxa", (await fulls()) === 0);
  ok("i no canvia de secció", (await seccio()) === rutaLlista, await seccio());
  const despres = await p.evaluate(() => ({ baixat: document.getElementById("principal").scrollTop, targetes: document.querySelectorAll(".tarjeta").length }));
  ok("la llista continua on era, amb el mateix filtre", abans.baixat > 0 && despres.baixat === abans.baixat && despres.targetes === abans.targetes, JSON.stringify([abans, despres]));
  await enrere();
  ok("un altre enrere porta a la secció d'abans i no torna a obrir res", (await seccio()) === "fichas" && (await fulls()) === 0, await seccio());
  await p.goForward(); await p.waitForTimeout(250); await assentat();
  ok("endavant torna a la llista sense obrir cap fitxa", (await seccio()) === rutaLlista && (await fulls()) === 0, await seccio());

  await obrir("Llibre 20");
  await tancarAmbX();
  await enrere();
  ok("tancada amb la X no deixa cap entrada de més: enrere porta a la secció d'abans", (await seccio()) === "fichas" && (await fulls()) === 0, await seccio());
  await p.goForward(); await p.waitForTimeout(250); await assentat();

  await obrir("Llibre 21");
  await p.keyboard.press("Escape");
  await p.waitForFunction(() => !document.querySelector(".hoja")); await assentat();
  ok("Escape tanca la fitxa", (await fulls()) === 0 && (await seccio()) === rutaLlista);
  await enrere();
  ok("i tampoc deixa cap entrada de més", (await seccio()) === "fichas" && (await fulls()) === 0, await seccio());

  /* tancar i canviar de secció de seguida: es va on s'ha demanat */
  await obrir("Llibre 22");
  await p.evaluate(() => { document.querySelector(".hoja-cab button[aria-label='Tanca']").click(); });
  await anar("tiempo");
  await assentat();
  ok("tancar i canviar de secció tot seguit porta a la secció demanada", (await seccio()) === "tiempo" && (await fulls()) === 0, await seccio());
  await enrere();
  ok("i des d'allà, enrere torna a la llista", (await seccio()) === "fichas" && (await fulls()) === 0, await seccio());

  /* ...i també si la secció es canvia escrivint l'adreça, just quan l'historial s'està posant al seu lloc */
  await obrir("Llibre 23");
  await p.evaluate(() => {
    document.querySelector(".hoja-cab button[aria-label='Tanca']").click();
    setTimeout(() => setTimeout(() => { location.hash = "tiempo"; }, 0), 0);
  });
  await p.waitForTimeout(600); await assentat();
  ok("canviar l'adreça a mà just després de tancar també porta on s'ha demanat", (await seccio()) === "tiempo" && (await fulls()) === 0, await seccio());
  await enrere();
  ok("i enrere torna a la llista, d'un sol cop", (await seccio()) === "fichas" && (await fulls()) === 0, await seccio());

  /* ================= el formulari ================= */
  await afegir();
  await enrere();
  ok("formulari sense res escrit: enrere el tanca sense preguntar", (await fulls()) === 0 && (await dialegs()) === 0 && (await seccio()) === "fichas");

  await afegir();
  await p.locator(".cat-opcion").nth(2).click(); await enrere();
  ok("i si només s'ha triat la categoria, tampoc: no hi ha res a perdre", (await fulls()) === 0 && (await dialegs()) === 0);

  await afegir();
  await p.fill("#f-titulo", "Una cosa a mig escriure");
  await p.waitForFunction(() => !!localStorage.getItem("bitacora:borrador"));
  await enrere();
  ok("formulari amb canvis: enrere pregunta el mateix que la X", (await dialegs()) === 1 && (await p.textContent(".dialogo h2")) === "Vols descartar el que has escrit?" && (await fulls()) === 1);
  await c.captura(p, "fulls-" + nom + "-01-enrere-pregunta");
  await enrere();
  ok("enrere a sobre de la pregunta la tanca i el formulari segueix allà, amb el que hi havia", (await dialegs()) === 0 && (await p.inputValue("#f-titulo")) === "Una cosa a mig escriure" && (await seccio()) === "fichas");
  await enrere();
  ok("un segon enrere torna a preguntar", (await dialegs()) === 1 && (await fulls()) === 1);
  await p.click(".dialogo button:has-text('Continua editant')"); await assentat();
  ok("«Continua editant» deixa el formulari obert", (await dialegs()) === 0 && (await p.inputValue("#f-titulo")) === "Una cosa a mig escriure" && (await esborrany()));

  await p.focus("#f-titulo");
  await p.keyboard.press("Escape"); await p.waitForTimeout(200);   /* (el primer tanca la llista de suggeriments, si n'hi ha) */
  if (!(await dialegs())) { await p.keyboard.press("Escape"); await p.waitForTimeout(200); }
  ok("Escape amb canvis també pregunta, i no es perd res", (await dialegs()) === 1 && (await fulls()) === 1 && (await esborrany()));
  await p.keyboard.press("Escape"); await assentat();
  ok("Escape a sobre de la pregunta la tanca i el formulari segueix allà", (await dialegs()) === 0 && (await p.inputValue("#f-titulo")) === "Una cosa a mig escriure");

  await enrere();
  await p.click(".dialogo button:has-text('Descarta')");
  await p.waitForFunction(() => !document.querySelector(".hoja")); await assentat();
  ok("«Descarta» tanca el formulari i no canvia de secció", (await fulls()) === 0 && (await dialegs()) === 0 && (await seccio()) === "fichas" && !(await esborrany()));
  await enrere();
  ok("i després enrere porta a la secció d'abans", (await seccio()) !== "fichas" && (await fulls()) === 0, await seccio());
  await anar("fichas");

  /* en desar */
  await afegir();
  await p.fill("#f-titulo", "Desada des del formulari");
  await p.click("[data-guardar]");
  await p.waitForFunction(() => !document.querySelector(".hoja")); await assentat();
  await enrere();
  ok("en desar tampoc queda cap entrada de més, i la fitxa no es torna a obrir", (await seccio()) !== "fichas" && (await fulls()) === 0
    && (await p.evaluate(() => MR.store.activas().filter((f) => f.titulo === "Desada des del formulari").length)) === 1, await seccio());
  await anar("fichas");

  /* ================= editar des de la fitxa ================= */
  await obrir("Joc de prova");
  await p.click("[data-accion='editar']"); await p.waitForSelector("#f-titulo"); await assentat();
  await enrere();
  ok("enrere al formulari d'editar torna a la fitxa", (await p.locator(".hoja .ficha-cabeza").count()) === 1 && (await p.locator("#f-titulo").count()) === 0);
  await enrere();
  ok("i un altre enrere tanca la fitxa, a la mateixa secció", (await fulls()) === 0 && (await seccio()) === "fichas");

  /* ================= títol repetit: saltar a l'altra fitxa ================= */
  await afegir();
  await p.click(".cat-opcion.c1").catch(() => {});
  await p.fill("#f-titulo", "Joc de prova");
  await p.waitForSelector("[data-accion='duplicado-abrir']");
  await p.click("[data-accion='duplicado-abrir']");
  await p.waitForSelector(".hoja .ficha-cabeza"); await assentat();
  ok("de l'avís de títol repetit s'obre l'altra fitxa", (await p.textContent(".hoja h3")) === "Joc de prova");
  await enrere();
  ok("i enrere la tanca sense canviar de secció", (await fulls()) === 0 && (await seccio()) === "fichas");

  /* ================= el focus del teclat ================= */
  /* On és el focus: "full", "dialeg", "avis" o "fora" (qualsevol cosa de darrere). */
  const onEsElFocus = () => p.evaluate(() => {
    const a = document.activeElement;
    if (!a || a === document.body) return "enlloc";
    return a.closest(".dialogo-fondo") ? "dialeg" : a.closest(".hoja-fondo") ? "full" : a.closest(".avisos") ? "avis" : "fora";
  });
  /* (en acabar la volta el focus passa un moment per la barra del navegador: «enlloc» de la pàgina, i no es compta) */
  const tabuladors = async (n) => { const llocs = new Set(); for (let i = 0; i < n; i++) { await p.keyboard.press("Tab"); llocs.add(await onEsElFocus()); } llocs.delete("enlloc"); return Array.from(llocs).sort().join(","); };
  /* Què hi ha de darrere que no es pot enfocar: totes les peces de la pàgina, i mai els avisos. */
  const aillat = () => p.evaluate(() => {
    const peces = Array.from(document.querySelectorAll(".app > .lateral, .app > .barra, .app > .principal, .app > .navinf"));
    return { darrere: peces.length > 0 && peces.every((el) => el.inert), algun: peces.some((el) => el.inert), avisos: document.querySelector(".avisos").inert,
      full: document.querySelector(".hoja-fondo") ? document.querySelector(".hoja-fondo").inert : null };
  });

  await p.evaluate(async () => {
    const f = MR.store.activas().find((x) => x.titulo === "Joc de prova");
    await MR.store.guardar(MR.conVez(f, { id: MR.nuevoId(), fecha: MR.hoy(), nota: 8, comentario: "Segona vegada" }));
  });
  ok("sense res obert, tot es pot enfocar", !(await aillat()).algun);

  /* dreceres i salt al contingut */
  await p.evaluate(() => { location.hash = "fichas"; }); await p.waitForSelector(".tarjeta");
  await p.evaluate(() => { const b = document.querySelector(".saltar"); b.focus(); b.blur(); });
  const saltAmagat = await p.evaluate(() => document.querySelector(".saltar").getBoundingClientRect().bottom <= 0);
  await p.focus(".saltar"); await p.waitForTimeout(250);
  ok("«Salta al contingut» és el primer de la pàgina i només es veu amb el focus", saltAmagat && await p.evaluate(() => {
    const b = document.querySelector(".saltar"), r = b.getBoundingClientRect();
    return document.querySelector(".app button") === b && r.top >= 0 && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === b;
  }));
  await p.keyboard.press("Enter"); await p.keyboard.press("Tab");
  ok("i porta al contingut: el tabulador següent ja hi és", await p.evaluate(() => document.activeElement.closest("#principal") !== null && document.activeElement.id !== "principal"));
  await p.evaluate(() => document.activeElement.blur());
  await p.keyboard.press("/");
  const caixaCerca = () => p.evaluate(() => { const a = document.activeElement; return /^buscar-/.test(a.id) && a.offsetParent ? a.value : null; });
  ok("«/» porta al camp de cerca, sense escriure-hi res", (await caixaCerca()) === "", String(await caixaCerca()));
  await p.keyboard.type("n/n");
  ok("mentre s'escriu, les dreceres són lletres", (await caixaCerca()) === "n/n" && (await p.locator(".hoja").count()) === 0, String(await caixaCerca()));
  await p.keyboard.press("Control+A"); await p.keyboard.press("Delete"); await p.evaluate(() => document.activeElement.blur());
  await p.keyboard.press("Control+n"); await p.keyboard.press("Alt+n"); await p.waitForTimeout(150);
  ok("amb Ctrl o Alt no fan res", (await p.locator(".hoja").count()) === 0);
  /* (primer es deixa posat qui mira i després es prem: si no, el formulari podria sortir abans) */
  await p.evaluate(() => { window.aPunt = null; new MutationObserver((_, o) => { const i = document.querySelector("#f-titulo"); if (i) { o.disconnect(); window.aPunt = document.activeElement === i; } }).observe(document.body, { childList: true, subtree: true }); });
  await p.keyboard.press("n"); await p.waitForSelector("#f-titulo");
  ok("i el focus hi és tan bon punt surt", await p.evaluate(() => window.aPunt === true));
  ok("«n» obre una fitxa nova, amb el títol buit i a punt per escriure", await p.evaluate(() => document.activeElement.id === "f-titulo" && document.activeElement.value === ""));
  await p.focus(".hoja-cab button"); await p.keyboard.press("n"); await p.keyboard.press("/"); await p.waitForTimeout(150);
  ok("amb un full obert, tampoc fan res", (await p.locator(".hoja").count()) === 1 && (await onEsElFocus()) === "full");
  await p.keyboard.press("Escape"); await p.waitForSelector(".hoja", { state: "detached" });
  await p.waitForSelector(".tarjeta"); await p.evaluate(() => document.activeElement.blur());
  await obrir("Joc de prova");
  ok("en obrir una fitxa el focus hi entra", (await onEsElFocus()) === "full");
  let a = await aillat();
  ok("amb la fitxa oberta, el de darrere no es pot enfocar; els avisos, sí", a.darrere && a.avisos === false && a.full === false, JSON.stringify(a));
  const llocs = await tabuladors(40);
  ok("40 tabuladors: el focus no surt de la fitxa", llocs === "full", llocs);
  ok("i el de darrere no rep tocs", await p.evaluate(() => {
    const el = document.querySelector(".principal"), r = el.getBoundingClientRect();
    const tocat = document.elementFromPoint(r.left + 8, r.top + 8);
    return !tocat || !el.contains(tocat);
  }));

  /* un avís amb botó, amb la fitxa oberta: s'ha de poder prémer */
  await p.click("[data-accion='quitar-vez']");
  await p.waitForSelector(".aviso [data-aviso-accion]");
  ok("treta del historial: surt l'avís amb «Desfés» i la fitxa segueix oberta", (await fulls()) === 1 && (await p.evaluate(() => (MR.store.activas().find((x) => x.titulo === "Joc de prova").veces || []).length)) === 0);
  await p.click(".aviso [data-aviso-accion]");
  await p.waitForFunction(() => (MR.store.activas().find((x) => x.titulo === "Joc de prova").veces || []).length === 1);
  ok("el botó «Desfés» de l'avís es pot prémer amb la fitxa oberta", true);
  await p.evaluate(() => MR.avisar("Avís de prova", { fijo: true, clave: "prova", accion: { texto: "Fes-ho", hacer: function () { window.__fet = true; } } }));
  await p.waitForSelector("[data-aviso='prova']");
  ok("amb el teclat també s'hi arriba: el focus passa per la fitxa i per l'avís, i per res més", (await tabuladors(40)) === "avis,full");
  await p.click("[data-aviso='prova'] [data-aviso-accion]");
  ok("i fa el que diu", await p.evaluate(() => window.__fet === true));

  /* la pregunta mana sobre el full */
  await p.click("[data-accion='editar']"); await p.waitForSelector("#f-titulo"); await assentat();
  await p.fill("#f-titulo", "Joc de prova canviat");
  await p.click(".hoja-cab button[aria-label='Tanca']");
  await p.waitForSelector(".dialogo"); await assentat();
  a = await aillat();
  ok("amb la pregunta oberta, el formulari de sota tampoc es pot enfocar", a.darrere && a.full === true && a.avisos === false && (await p.evaluate(() => !document.querySelector(".dialogo-fondo").inert)), JSON.stringify(a));
  ok("i el focus és a la pregunta", (await onEsElFocus()) === "dialeg");
  const llocs2 = await tabuladors(12);
  ok("12 tabuladors: el focus no surt de la pregunta", llocs2 === "dialeg", llocs2);
  await p.click(".dialogo button:has-text('Continua editant')"); await assentat();
  a = await aillat();
  ok("tancada la pregunta, el formulari torna a ser el de dalt i recupera el focus", a.darrere && a.full === false && (await onEsElFocus()) === "full", JSON.stringify(a));
  await p.click(".hoja-cab button[aria-label='Tanca']"); await p.waitForSelector(".dialogo");
  await p.click(".dialogo button:has-text('Descarta')");
  await p.waitForSelector(".hoja .ficha-cabeza"); await assentat();
  await tancarAmbX();
  ok("tancat tot, es torna a poder enfocar tot", !(await aillat()).algun);
  ok("i el focus torna a la targeta que havia obert la fitxa", await p.evaluate(() => { const e = document.activeElement; return !!e && e.classList.contains("tarjeta") && e.getAttribute("aria-label").indexOf("Joc de prova,") === 0; }),
    await p.evaluate(() => document.activeElement && (document.activeElement.className + " " + document.activeElement.getAttribute("aria-label"))));

  /* ================= una pregunta sense cap full a sota ================= */
  await p.evaluate(async () => { const f = MR.store.activas().find((x) => x.titulo === "Llibre 01"); await MR.store.aPapelera(f.id); });
  await anar(mobil ? "mas" : "papelera");
  if (mobil) { await p.click(".principal button:has-text('Paperera')"); await p.waitForFunction(() => location.hash === "#papelera"); }
  await p.click(".principal button:has-text('Buida la paperera')");
  await p.waitForSelector(".dialogo"); await assentat();
  ok("la pregunta sola també deixa el de darrere sense focus", (await aillat()).darrere && (await onEsElFocus()) === "dialeg");
  await enrere();
  ok("enrere tanca la pregunta de buidar la paperera sense buidar-la ni canviar de secció", (await dialegs()) === 0 && (await seccio()) === "papelera"
    && (await p.evaluate(() => MR.store.papelera().length)) === 1);

  /* ================= recuperar un esborrany després de recarregar ================= */
  await afegir();
  await p.fill("#f-titulo", "Esborrany que sobreviu");
  await p.waitForFunction(() => /Esborrany que sobreviu/.test(localStorage.getItem("bitacora:borrador") || ""));
  const falten = await p.evaluate(() => Array.from(MR.faltan));
  await p.reload();
  await p.waitForSelector("#f-titulo", { timeout: 20000 }); await assentat();
  ok("després de recarregar es recupera el que s'estava escrivint", (await p.inputValue("#f-titulo")) === "Esborrany que sobreviu" && (await p.textContent(".hoja")).includes("He recuperat el que estaves escrivint"));
  await enrere();
  ok("i enrere pregunta abans de descartar-ho", (await dialegs()) === 1 && (await fulls()) === 1);
  await p.click(".dialogo button:has-text('Descarta')");
  await p.waitForFunction(() => !document.querySelector(".hoja")); await assentat();
  ok("descartat: la web segueix oberta a la mateixa secció", (await seccio()) === "papelera" && (await p.locator(".app").count()) === 1);

  /* ================= la drecera «Afegeix una fitxa» de la icona ================= */
  const p2 = await D.ctx.newPage();
  await p2.goto(c.WEB + "#nueva");
  await p2.waitForSelector("#f-titulo", { timeout: 20000 });
  await p2.waitForFunction(() => !!(history.state && history.state.capa));
  await p2.goBack(); await p2.waitForTimeout(400);
  ok("drecera #nueva: enrere tanca el formulari i la web segueix oberta", (await p2.locator(".hoja").count()) === 0 && (await p2.locator(".app").count()) === 1 && p2.url().indexOf(c.WEB) === 0, p2.url());
  await p2.close();

  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 5).join(" | "));
  ok("sense errors a la consola", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).slice(0, 4).join(" || "));
  await D.ctx.close();
}

(async () => {
  const navegador = await c.chromium.launch();
  if (c.part(1)) await recorregut(navegador, "mobil", c.MOBIL);
  if (c.part(2)) await recorregut(navegador, "ordinador", c.ORDINADOR);
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
