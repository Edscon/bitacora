/* Lectures (llibres, manga i manhwa): l'enllaç d'on es llegeix, per on vas (capítols, pàgines o toms)
   i el veredicte en present mentre encara ho estàs llegint. A mida de mòbil i d'ordinador, amb dades inventades. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";
const BASE = c.FIRESTORE + "/v1/projects/" + c.PROJECTE + "/databases/(default)/documents/";
const ADMIN = { Authorization: "Bearer owner" };
const ENLLAC = "https://exemple.cat/novela/capitol-245";
const anar = async (p, h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(250); };
const fitxa = (p, titol) => p.evaluate((t) => MR.store.activas().find((f) => f.titulo === t) || null, titol);
const tancat = (p) => p.waitForFunction(() => !document.querySelector("#f-titulo"), null, { timeout: 20000 });
const quiet = (p) => p.waitForFunction(() => MR.store.estado.sinSubir === 0 && MR.store.estado.guardando === 0, null, { timeout: 25000 });
const posaNota = (p, n) => p.evaluate((v) => { const el = document.querySelector("#f-nota"); el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); }, String(n));
const filtreErrors = (e) => !/Failed to load resource/.test(e);
const veredictes = (p) => p.evaluate(() => Array.from(document.querySelectorAll("[data-veredicto]")).map((b) => b.textContent.trim()));
const premut = (p, selector) => p.evaluate((s) => { const b = document.querySelector(s); return !!b && b.getAttribute("aria-pressed") === "true"; }, selector);

async function recorregut(navegador, nom, mida) {
  console.log("\n== lectura · " + nom + " " + mida.width + "x" + mida.height);
  const mobil = mida.width < 900;
  await c.netejar();
  const usuari = await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida);
  const p = D.pagina;
  const afegir = async () => { if (mobil) await p.click(".nav-mas"); else await p.click(".lateral .boton"); await p.waitForSelector("#f-titulo"); };
  const obrirDetalls = async () => { if (!(await p.evaluate(() => document.querySelector("details.plegable").open))) await p.click("details.plegable > summary"); };
  const obrir = async (ruta, titol) => { await anar(p, ruta); await p.click(".tarjeta[aria-label^=\"" + titol + "\"]"); await p.waitForSelector(".hoja .ficha-cabeza"); };
  const tancar = async () => { await p.click(".hoja-cab button[aria-label='Tanca']"); await p.waitForFunction(() => !document.querySelector(".hoja")); };
  const voy = async (titol) => { const f = await fitxa(p, titol); return f && f.det.voy ? f.det.voy : null; };
  const esperaVoy = (titol, n) => p.waitForFunction(([t, x]) => { const f = MR.store.activas().find((y) => y.titulo === t); const v = f && f.det.voy; return x === null ? !v : !!v && v.n === x; }, [titol, n], { timeout: 10000 });
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(() => { MR.faltan = new Set(); });

  /* --- una novel·la que es llegeix en una web, per capítols --- */
  await afegir();
  await p.fill("#f-titulo", "Novel·la de prova");
  const unitats = await p.evaluate(() => { const u = (det) => MR.progreso(Object.assign(MR.fichaNueva("libros"), { det })).u, abans = MR.local.leer("unidad-libros", null); MR.local.quitar("unidad-libros");
    const r = [u({}), u({ paginas: 320 }), u({ paginas: 320, capitulos: 12 })]; MR.local.guardar("unidad-libros", "porcentaje"); r.push(u({ paginas: 320 }));
    if (abans) MR.local.guardar("unidad-libros", abans); else MR.local.quitar("unidad-libros"); return r.join(); });
  ok("la unitat: la que has fet servir abans i, si no, la que té el total apuntat", unitats === "capitulo,pagina,capitulo,porcentaje", unitats);
  await p.click(".cat-opcion.c4");
  ok("acabat (per defecte): el veredicte va en passat", (await veredictes(p)).join(" | ") === "M'ha encantat | M'ha agradat | Ni fu ni fa | No m'ha agradat" && (await p.locator("[data-campo='voy']").count()) === 0, (await veredictes(p)).join(" | "));
  await p.click("[data-estado='en_curso']");
  ok("en curs: el veredicte passa a present", (await veredictes(p)).join(" | ") === "M'està encantant | M'està agradant | Ni fu ni fa | No m'està agradant", (await veredictes(p)).join(" | "));
  ok("i surt «Per on vaig», a la vista sense obrir «Més detalls», amb capítol, pàgina o percentatge per triar", (await p.textContent("[data-campo='voy'] > legend")) === "Per on vaig"
    && (await p.evaluate(() => Array.from(document.querySelectorAll("[data-unidad]")).map((b) => b.textContent.trim()).join(" | "))) === "Capítol | Pàgina | Percentatge"
    && (await premut(p, "[data-unidad='capitulo']")) && (await p.evaluate(() => !document.querySelector("[data-campo='voy']").closest("details"))));
  await p.fill("#campo-voy", "245");
  await posaNota(p, 8);
  ok("amb un 8, proposa «M'està agradant»", await premut(p, "[data-veredicto='gusto']"));
  await obrirDetalls();
  ok("l'opinió també es demana en present", (await p.getAttribute("#f-opinion", "placeholder")) === "Què t'està semblant, amb les teves paraules");
  ok("hi ha el camp de l'enllaç per llegir-lo, amb la seva ajuda", (await p.textContent("label[for='campo-enlace']")) === "Enllaç per llegir-lo" && (await p.textContent(".hoja")).includes("la fitxa tindrà un botó per obrir-la i seguir llegint"));
  await p.fill("#campo-enlace", "exemple.cat/novela");
  ok("un enllaç sense https: avís al moment", (await p.textContent(".hoja")).includes("L'enllaç ha de començar per https://"));
  await p.click("[data-guardar]");
  await p.waitForSelector(".hoja-pie .error-campo");
  ok("i no es desa: diu quin enllaç és", (await p.textContent(".hoja-pie .error-campo")).includes("L'enllaç per llegir-lo ha de començar per https://"));
  await p.fill("#campo-enlace", ENLLAC);
  await p.waitForTimeout(250);
  ok("en corregir-lo, l'avís desapareix", (await p.locator(".hoja-pie .error-campo").count()) === 0);
  ok("el format té l'opció «A la web»", (await p.locator("fieldset:has(legend:text-is('Format')) .opcion:text-is('A la web')").count()) === 1);
  await p.click("fieldset:has(legend:text-is('Format')) .opcion:text-is('A la web')");
  await p.fill("#campo-capitulos", "1200");
  ok("amb els capítols totals, al costat del número surt «de 1200»", (await p.textContent("[data-campo='voy']")).includes("de 1200"));
  await p.evaluate(() => document.querySelector("[data-campo='voy']").scrollIntoView({ block: "center" })); await p.waitForTimeout(200);
  await c.captura(p, "lectura-" + nom + "-01-formulari");
  ok("sense desbordaments al formulari", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.click("[data-guardar]"); await tancat(p);
  let f = await fitxa(p, "Novel·la de prova");
  ok("es desa: capítol 245, l'enllaç, el format i els capítols totals", f && JSON.stringify(f.det.voy) === JSON.stringify({ n: 245, u: "capitulo" }) && f.det.enlace === ENLLAC && f.det.formato === "online" && f.det.capitulos === 1200 && f.veredicto === "gusto", JSON.stringify(f && f.det));
  await quiet(p);
  const alServidor = (await c.peticio(BASE + "usuarios/" + usuari.uid + "/fichas/" + f.id, { headers: ADMIN })).fields.det.mapValue.fields;
  ok("i arriba al servidor", alServidor.voy.mapValue.fields.u.stringValue === "capitulo" && Number(alServidor.voy.mapValue.fields.n.integerValue || alServidor.voy.mapValue.fields.n.doubleValue) === 245 && alServidor.enlace.stringValue === ENLLAC);

  /* --- a l'inici i a la llista: la targeta diu per on vas --- */
  await anar(p, "");
  await p.waitForSelector(".carril .tarjeta");
  ok("a «En curs» de l'inici, la targeta diu «Cap. 245»", (await p.textContent(".carril .tarjeta [data-voy]")) === "Cap. 245" && (await p.getAttribute(".carril .tarjeta", "aria-label")).includes("capítol 245 de 1200"), await p.getAttribute(".carril .tarjeta", "aria-label"));
  await p.waitForTimeout(250);
  await c.captura(p, "lectura-" + nom + "-02-inici");
  ok("sense desbordaments a l'inici", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));

  /* --- la fitxa: «Segueix llegint» i el comptador --- */
  await obrir("libros", "Novel·la de prova");
  const boto = await p.evaluate(() => { const a = document.querySelector("[data-accion='leer']"); return a ? { href: a.getAttribute("href"), target: a.target, rel: a.rel, text: a.textContent.trim(), secundari: a.classList.contains("secundario"), primer: a.parentElement.firstElementChild === a } : null; });
  ok("la fitxa té el botó «Segueix llegint», el primer, que obre l'enllaç en una altra pestanya", boto && boto.href === ENLLAC && boto.target === "_blank" && boto.rel.includes("noopener") && boto.text === "Segueix llegint" && !boto.secundari && boto.primer, JSON.stringify(boto));
  ok("el veredicte de la fitxa, en present", (await p.textContent(".ficha-nota .veredicto")).trim() === "M'està agradant");
  const barra = () => p.evaluate(() => { const i = document.querySelector("[data-bloque='progreso'] .pista i"); return i ? parseFloat(i.style.width) : null; });
  ok("«Per on vaig»: capítol 245 de 1200, amb la barra al seu punt", (await p.textContent("[data-bloque='progreso'] h4")) === "Per on vaig" && (await p.inputValue("#progreso-n")) === "245"
    && (await p.textContent("[data-bloque='progreso']")).includes("Capítol") && (await p.textContent(".progreso-de")) === "de 1200" && Math.abs((await barra()) - 20.4) < 0.1);
  ok("l'enllaç i el progrés no es repeteixen a «Dades»; el total, tampoc; el format sí que hi és", (await p.locator("[data-dato='voy']").count()) === 0 && (await p.locator("[data-dato='enlace']").count()) === 0
    && (await p.textContent("[data-dato='formato']")) === "A la web" && (await p.locator("[data-dato='capitulos']").count()) === 0 && !(await p.textContent("#ficha-cuerpo")).includes("exemple.cat"));
  await p.click("[data-accion='mas']");
  await esperaVoy("Novel·la de prova", 246);
  ok("«+» suma un capítol i el desa sense obrir el formulari", (await p.inputValue("#progreso-n")) === "246" && (await p.locator("#f-titulo").count()) === 0);
  await p.click("[data-accion='mas']"); await p.click("[data-accion='mas']"); await p.click("[data-accion='mas']");
  await esperaVoy("Novel·la de prova", 249);
  ok("tres tocs seguits en sumen tres", (await p.inputValue("#progreso-n")) === "249");
  await p.click("[data-accion='menos']");
  await esperaVoy("Novel·la de prova", 248);
  ok("«−» en resta un", (await p.inputValue("#progreso-n")) === "248");
  await p.fill("#progreso-n", "300");
  ok("mentre s'escriu el número encara no es desa", (await voy("Novel·la de prova")).n === 248);
  await p.press("#progreso-n", "Enter");
  await esperaVoy("Novel·la de prova", 300);
  ok("en acabar d'escriure (Intro) es desa el número nou i la barra es mou", (await p.inputValue("#progreso-n")) === "300" && Math.abs((await barra()) - 25) < 0.1);
  await p.fill("#progreso-n", "");
  await p.click("[data-bloque='progreso'] h4");
  await esperaVoy("Novel·la de prova", null);
  ok("si es buida, es treu (i «−» queda apagat)", (await p.inputValue("#progreso-n")) === "" && (await p.isDisabled("[data-accion='menos']")) && (await barra()) === null);
  await p.click("[data-accion='mas']");
  await esperaVoy("Novel·la de prova", 1);
  await p.fill("#progreso-n", "300"); await p.press("#progreso-n", "Enter");
  await esperaVoy("Novel·la de prova", 300);
  ok("i des de buit, «+» comença per l'1", true);
  await quiet(p);
  await p.waitForTimeout(250);
  await c.captura(p, "lectura-" + nom + "-03-fitxa");
  ok("sense desbordaments a la fitxa", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  ok("els botons del comptador fan prou per tocar-los amb el dit", await p.evaluate(() => Array.from(document.querySelectorAll(".progreso .paso")).every((b) => { const r = b.getBoundingClientRect(); return r.width >= 40 && r.height >= 40; })));

  /* --- acabar-lo: tot passa a passat --- */
  ok("a mitges, «Marca com a acabat» és amb els altres botons", (await p.locator(".acciones [data-accion='terminar']").count()) === 1 && (await p.locator(".progreso-fin").count()) === 0);
  await p.fill("#progreso-n", "1200"); await p.press("#progreso-n", "Enter"); await esperaVoy("Novel·la de prova", 1200); await p.waitForSelector(".progreso-fin");
  ok("en arribar al final, puja al costat del compte, destacat i una sola vegada", (await p.textContent(".progreso-fin")).startsWith("Has arribat al final.") && (await p.getAttribute("[data-bloque='progreso'] [data-accion='terminar']", "class")) === "boton pequeno" && (await p.locator("[data-accion='terminar']").count()) === 1);
  ok("sense desbordaments al final del compte", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.fill("#progreso-n", "300"); await p.press("#progreso-n", "Enter"); await esperaVoy("Novel·la de prova", 300); await p.waitForSelector(".acciones [data-accion='terminar']");
  await p.click("[data-accion='terminar']");
  await p.waitForSelector("#f-nota");
  ok("en marcar-lo com a acabat: veredicte en passat i sense «Per on vaig»", (await veredictes(p)).join(" | ") === "M'ha encantat | M'ha agradat | Ni fu ni fa | No m'ha agradat" && (await p.locator("[data-campo='voy']").count()) === 0);
  ok("la data d'inici, que ja se sap, no es torna a demanar", (await p.locator("#f-inicio").count()) === 0 && (await p.locator("#f-fin").count()) === 1);
  ok("i l'opinió es demana en passat", (await p.getAttribute("#f-opinion", "placeholder")) === "Què t'ha semblat, amb les teves paraules");
  await p.click("[data-guardar]"); await tancat(p);
  await p.waitForSelector(".hoja .ficha-cabeza");
  const acabat = await p.evaluate(() => { const a = document.querySelector("[data-accion='leer']"); return { text: a.textContent.trim(), secundari: a.classList.contains("secundario"), veredicte: document.querySelector(".ficha-nota .veredicto").textContent.trim(), progres: document.querySelectorAll("[data-bloque='progreso']").length }; });
  ok("fitxa acabada: «M'ha agradat», sense comptador, i l'enllaç queda com a «Obre on el vaig llegir»", acabat.veredicte === "M'ha agradat" && acabat.progres === 0 && acabat.text === "Obre on el vaig llegir" && acabat.secundari, JSON.stringify(acabat));
  await tancar();
  ok("i la targeta ja no diu per on anaves", (await p.locator(".tarjeta[aria-label^='Novel·la de prova'] [data-voy]").count()) === 0);

  /* --- deixar-lo a mitges: fins on vaig arribar --- */
  await obrir("libros", "Novel·la de prova");
  await p.click("[data-accion='editar']");
  await p.waitForSelector("#f-titulo");
  await p.click("[data-estado='abandonado']");
  ok("abandonat: el camp es diu «Fins on vaig arribar» i conserva el número", (await p.textContent("[data-campo='voy'] > legend")) === "Fins on vaig arribar" && (await p.inputValue("#campo-voy")) === "300");
  await p.click("[data-guardar]"); await tancat(p);
  await p.waitForSelector(".hoja .ficha-cabeza");
  ok("a la fitxa: «Fins on vaig arribar: Capítol 300 de 1200», sense botons de sumar", (await p.textContent("[data-bloque='progreso']")).replace(/\s+/g, " ").includes("Fins on vaig arribar") && (await p.textContent("[data-bloque='progreso'] .opinion")) === "Capítol 300 de 1200" && (await p.locator(".progreso .paso").count()) === 0);
  await p.click("[data-accion='editar']");
  await p.waitForSelector("#f-titulo");
  await p.click("[data-estado='pendiente']");
  ok("pendent: sense «Per on vaig»", (await p.locator("[data-campo='voy']").count()) === 0);
  await p.click("[data-guardar]"); await tancat(p);
  await p.waitForSelector(".hoja .ficha-cabeza");
  ok("fitxa pendent: l'enllaç queda com a «Obre'l per llegir-lo»", (await p.textContent("[data-accion='leer']")).trim() === "Obre'l per llegir-lo");
  await tancar();

  /* --- un llibre de paper, per pàgines; la unitat triada es recorda --- */
  await afegir();
  await p.fill("#f-titulo", "Llibre de paper");
  await p.click(".cat-opcion.c4");
  await p.click("[data-estado='en_curso']");
  await p.click("[data-unidad='pagina']");
  await p.fill("#campo-voy", "120");
  await obrirDetalls();
  await p.fill("#campo-paginas", "350");
  ok("per pàgines: el total surt de «Pàgines»", (await premut(p, "[data-unidad='pagina']")) && (await p.textContent("[data-campo='voy']")).includes("de 350"));
  await p.click("[data-unidad='capitulo']");
  ok("canviar d'unitat conserva el número i canvia el total", (await p.inputValue("#campo-voy")) === "120" && !(await p.textContent("[data-campo='voy']")).includes("de 350"));
  await p.click("[data-unidad='pagina']");
  await p.click("[data-guardar]"); await tancat(p);
  f = await fitxa(p, "Llibre de paper");
  ok("es desa per pàgines", f && JSON.stringify(f.det.voy) === JSON.stringify({ n: 120, u: "pagina" }) && f.det.paginas === 350 && f.det.enlace === undefined);
  await anar(p, "libros");
  ok("la targeta diu «Pàg. 120»", (await p.textContent(".tarjeta[aria-label^='Llibre de paper'] [data-voy]")) === "Pàg. 120");
  await p.click(".tarjeta[aria-label^='Llibre de paper']");
  await p.waitForSelector(".hoja .ficha-cabeza");
  ok("fitxa sense enllaç: no hi ha botó de llegir; el comptador va per pàgines", (await p.locator("[data-accion='leer']").count()) === 0 && (await p.textContent("[data-bloque='progreso']")).includes("Pàgina") && (await p.textContent(".progreso-de")) === "de 350"
    && (await p.getAttribute("[data-accion='mas']", "aria-label")) === "Una pàgina més");
  ok("el total ja és al comptador i no es repeteix a «Dades»", (await p.textContent(".progreso-de")) === "de 350" && (await p.locator("[data-dato='paginas']").count()) === 0);
  await tancar();
  await afegir();
  await p.click(".cat-opcion.c4");
  await p.click("[data-estado='en_curso']");
  ok("en un llibre nou, la unitat que surt triada és l'última que vas fer servir", await premut(p, "[data-unidad='pagina']"));
  await p.click("[data-unidad='capitulo']");
  await p.click(".hoja-cab button[aria-label='Tanca']");
  await p.click(".dialogo .boton.peligro");
  await p.waitForFunction(() => !document.querySelector("#f-titulo"));

  /* --- manga (capítols o toms) i manhwa (capítols) --- */
  await afegir();
  await p.fill("#f-titulo", "Manga de prova");
  await p.click(".cat-opcion.c5");
  await p.click("[data-estado='en_curso']");
  ok("manga: es pot comptar per capítols o per toms", (await p.evaluate(() => Array.from(document.querySelectorAll("[data-unidad]")).map((b) => b.textContent.trim()).join(" | "))) === "Capítol | Tom");
  await p.click("[data-unidad='tomo']");
  await p.fill("#campo-voy", "12");
  await obrirDetalls();
  await p.fill("#campo-enlace", "https://exemple.cat/manga");
  await p.click("[data-guardar]"); await tancat(p);
  await anar(p, "manga");
  ok("manga: la targeta diu «Tom 12»", (await p.textContent(".tarjeta[aria-label^='Manga de prova'] [data-voy]")) === "Tom 12");
  await p.click(".tarjeta[aria-label^='Manga de prova']");
  await p.waitForSelector(".hoja .ficha-cabeza");
  ok("manga: «Segueix llegint» i comptador per toms, sense total", (await p.getAttribute("[data-accion='leer']", "href")) === "https://exemple.cat/manga" && (await p.textContent("[data-bloque='progreso']")).includes("Tom") && (await p.locator(".progreso-de").count()) === 0 && (await p.locator("[data-bloque='progreso'] .pista").count()) === 0);
  await tancar();
  await afegir();
  await p.fill("#f-titulo", "Manhwa de prova");
  await p.click(".cat-opcion.c6");
  await p.click("[data-estado='al_dia']");
  ok("manhwa al dia: veredicte en present i una sola unitat, sense res per triar", (await veredictes(p))[0] === "M'està encantant" && (await p.locator("[data-unidad]").count()) === 0 && (await p.textContent("[data-campo='voy']")).includes("Capítol"));
  await p.fill("#campo-voy", "150.5");
  await posaNota(p, 9.5);
  await obrirDetalls();
  await p.fill("#campo-total", "179 capítols");
  ok("manhwa: el total es llegeix de «179 capítols»", (await p.textContent("[data-campo='voy']")).includes("de 179"));
  await p.click("[data-guardar]"); await tancat(p);
  f = await fitxa(p, "Manhwa de prova");
  ok("manhwa: es desa el mig capítol", f && JSON.stringify(f.det.voy) === JSON.stringify({ n: 150.5, u: "capitulo" }) && f.veredicto === "encanto");
  await anar(p, "manhwa");
  ok("manhwa: amb nota, la targeta ensenya la nota i «Cap. 150,5»", (await p.textContent(".tarjeta[aria-label^='Manhwa de prova'] [data-voy]")) === "Cap. 150,5" && (await p.locator(".tarjeta[aria-label^='Manhwa de prova'] .nota").count()) === 1
    && (await p.getAttribute(".tarjeta[aria-label^='Manhwa de prova'] .nota", "title")) === "M'està encantant");
  await p.click(".tarjeta[aria-label^='Manhwa de prova']");
  await p.waitForSelector(".hoja .ficha-cabeza");
  await p.click("[data-accion='mas']");
  await esperaVoy("Manhwa de prova", 151.5);
  ok("manhwa: «+» suma un capítol sencer al mig capítol", (await p.inputValue("#progreso-n")) === "151.5" && (await p.textContent(".progreso-de")) === "de 179");
  await tancar();
  await p.waitForTimeout(250);
  await c.captura(p, "lectura-" + nom + "-04-llista");
  ok("sense desbordaments a la llista amb «Cap.» a les targetes", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));

  /* --- les altres categories: present mentre duren, i sense comptador --- */
  await afegir();
  await p.fill("#f-titulo", "Joc de prova");
  await p.click(".cat-opcion.c1");
  await p.click("[data-estado='en_curso']");
  ok("un videojoc en curs: veredicte en present i sense «Per on vaig»", (await veredictes(p))[1] === "M'està agradant" && (await p.locator("[data-campo='voy']").count()) === 0);
  await p.click("[data-estado='abandonado']");
  ok("abandonat: en passat", (await veredictes(p))[1] === "M'ha agradat");
  await p.click(".cat-opcion.c2");
  ok("una pel·lícula (no té «en curs»): en passat", (await veredictes(p))[3] === "No m'ha agradat");
  await p.click(".hoja-cab button[aria-label='Tanca']");
  await p.click(".dialogo .boton.peligro");
  await p.waitForFunction(() => !document.querySelector("#f-titulo"));

  /* --- còpia de seguretat, importació i un altre dispositiu --- */
  const copia = await p.evaluate(() => MR.store.exportar());
  ok("la còpia de seguretat porta el progrés i l'enllaç", copia.fichas.filter((x) => x.det && x.det.voy).length === 4 && copia.fichas.some((x) => x.det.enlace === ENLLAC));
  const importat = await p.evaluate(async () => {
    const r = await MR.store.importar({ app: "bitacola", formato: 1, fichas: [
      { id: "lectura000001", categoria: "libros", titulo: "Importat bo", estado: "en_curso", det: { voy: { n: 12.345, u: "pagina", altre: 1 }, enlace: "https://exemple.cat/a" }, creado: 5, modificado: 5 },
      { id: "lectura000002", categoria: "libros", titulo: "Importat amb unitat rara", estado: "en_curso", det: { voy: { n: 7, u: "volum" } }, creado: 5, modificado: 5 },
      { id: "lectura000003", categoria: "libros", titulo: "Importat dolent", estado: "en_curso", det: { voy: { n: -3, u: "pagina" }, enlace: "javascript:alert(1)", autor: "Algú" }, creado: 5, modificado: 5 },
      { id: "lectura000004", categoria: "manga", titulo: "Importat de text", estado: "en_curso", det: { voy: "cap 12" }, creado: 5, modificado: 5 }] });
    const de = (t) => MR.store.activas().find((x) => x.titulo === t);
    return { r, bo: de("Importat bo").det, rara: de("Importat amb unitat rara").det.voy, dolent: de("Importat dolent"), text: de("Importat de text").det.voy };
  });
  ok("en importar: el progrés vàlid es neteja; l'invàlid es descarta sense perdre la resta", importat.r.nuevas === 4 && JSON.stringify(importat.bo.voy) === JSON.stringify({ n: 12.3, u: "pagina" })
    && JSON.stringify(importat.rara) === JSON.stringify({ n: 7, u: "capitulo" }) && importat.dolent.det.voy === undefined && importat.dolent.det.autor === "Algú" && importat.text === undefined, JSON.stringify(importat));
  ok("un enllaç importat que no és https no es fa servir mai com a botó", await p.evaluate(() => MR.enlaceLectura(MR.store.activas().find((x) => x.titulo === "Importat dolent")) === null));
  await quiet(p);
  const D2 = await c.dispositiu(navegador, mobil ? c.ORDINADOR : c.MOBIL);
  const p2 = D2.pagina;
  await p2.goto(c.WEB); await c.entrar(p2, "anna@example.com", CLAU);
  await p2.waitForFunction(() => MR.store.activas().length === 8, null, { timeout: 20000 });
  await p2.evaluate(() => { location.hash = "manga"; });
  await p2.click(".tarjeta[aria-label^='Manga de prova']");
  await p2.waitForSelector("[data-bloque='progreso']");
  ok("a l'altre dispositiu: el mateix tom i el mateix enllaç", (await p2.inputValue("#progreso-n")) === "12" && (await p2.getAttribute("[data-accion='leer']", "href")) === "https://exemple.cat/manga");
  await p2.click("[data-accion='mas']");
  await p.waitForFunction(() => { const x = MR.store.activas().find((y) => y.titulo === "Manga de prova"); return x && x.det.voy && x.det.voy.n === 13; }, null, { timeout: 20000 });
  ok("sumar un tom allà arriba aquí", true);
  await obrir("manga", "Manga de prova");
  ok("i la fitxa oberta aquí ensenya el 13", (await p.inputValue("#progreso-n")) === "13");
  await tancar();
  await D2.ctx.close();

  const falten = await p.evaluate(() => Array.from(MR.faltan));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 8).join(" | "));
  ok("sense errors a la consola", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).slice(0, 4).join(" || "));
  await D.ctx.close();
}

/* En castellà i en mode fosc, amb les fitxes d'exemple. */
async function foscICastella(navegador) {
  console.log("\n== lectura · castellà i mode fosc");
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, c.MOBIL, { tema: "dark", idioma: "es" });
  const p = D.pagina;
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(() => { MR.faltan = new Set(); });
  await p.click("[data-ejemplos]");
  await p.waitForFunction(() => MR.store.activas().length === 23, null, { timeout: 20000 });
  await quiet(p);
  const targetes = await p.evaluate(() => Array.from(document.querySelectorAll(".carril .tarjeta")).map((t) => { const v = t.querySelector("[data-voy]"); return v ? v.textContent : ""; }).filter(Boolean).sort().join(" | "));
  ok("els exemples en curs diuen per on van: hores, capítol, pàgina i tom", targetes === "30 h | Cap. 245 | Pág. 212 | Tomo 28", targetes);
  await p.waitForTimeout(300);
  await c.captura(p, "lectura-mobil-fosc-01-inici");
  await p.evaluate(() => { location.hash = "manhwa"; });
  await p.click(".tarjeta[aria-label^='Omniscient Reader']");
  await p.waitForSelector("[data-bloque='progreso']");
  ok("en castellà: «Me está gustando», «Por dónde voy» i «Capítulo»", (await p.textContent(".ficha-nota .veredicto")).trim() === "Me está gustando" && (await p.textContent("[data-bloque='progreso'] h4")) === "Por dónde voy" && (await p.textContent(".progreso-numero span")) === "Capítulo"
    && (await p.getAttribute("[data-accion='mas']", "aria-label")) === "Un capítulo más");
  await p.click("[data-accion='editar']");
  await p.waitForSelector("#f-titulo");
  if (!(await p.evaluate(() => document.querySelector("details.plegable").open))) await p.click("details.plegable > summary");
  await p.fill("#campo-enlace", "https://ejemplo.es/manhwa");
  ok("en castellà: «Enlace para leerlo»", (await p.textContent("label[for='campo-enlace']")) === "Enlace para leerlo" && (await veredictes(p))[3] === "No me está gustando");
  await p.click("[data-guardar]"); await tancat(p);
  await p.waitForSelector("[data-accion='leer']");
  ok("i «Seguir leyendo» a la fitxa", (await p.textContent("[data-accion='leer']")).trim() === "Seguir leyendo");
  await p.waitForTimeout(300);
  await c.captura(p, "lectura-mobil-fosc-02-fitxa");
  const falten = await p.evaluate(() => Array.from(MR.faltan));
  ok("mode fosc i castellà: sense desbordaments, textos pendents ni errors", (await c.desbordaments(p)).length === 0 && falten.length === 0 && D.errors.filter(filtreErrors).length === 0, falten.concat(D.errors).slice(0, 3).join(" || "));
  await D.ctx.close();
}

(async () => {
  const navegador = await c.chromium.launch();
  await recorregut(navegador, "mobil", c.MOBIL);
  await recorregut(navegador, "ordinador", c.ORDINADOR);
  await foscICastella(navegador);
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
