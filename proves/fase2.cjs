/* Fase 2: per on vas de les sèries (temporada i capítol), dels llibres (també en percentatge) i dels jocs (hores),
   les targetes d'«En curs» de l'inici, les repeticions (tornar a jugar, veure, llegir o anar-hi) amb el seu historial, i
   l'avís quan el títol ja existeix. A mida de mòbil i d'ordinador, amb dades inventades. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";
const BASE = c.FIRESTORE + "/v1/projects/" + c.PROJECTE + "/databases/(default)/documents/";
const ADMIN = { Authorization: "Bearer owner" };
const anar = async (p, h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(250); };
const fitxa = (p, titol) => p.evaluate((t) => MR.store.activas().find((f) => f.titulo === t) || null, titol);
const tancat = (p) => p.waitForFunction(() => !document.querySelector("#f-titulo"), null, { timeout: 20000 });
const quiet = (p) => p.waitForFunction(() => MR.store.estado.sinSubir === 0 && MR.store.estado.guardando === 0, null, { timeout: 25000 });
const posaRang = (p, selector, n) => p.evaluate(([s, v]) => { const el = document.querySelector(s); el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); }, [selector, String(n)]);
const filtreErrors = (e) => !/Failed to load resource|permission-denied|PERMISSION_DENIED|Missing or insufficient permissions|400 \(Bad Request\)/.test(e);
const net = (s) => String(s || "").replace(/\s+/g, " ").trim();
const avui = () => { const d = new Date(); const dos = (n) => (n < 10 ? "0" : "") + n; return d.getFullYear() + "-" + dos(d.getMonth() + 1) + "-" + dos(d.getDate()); };

async function recorregut(navegador, nom, mida) {
  console.log("\n== fase 2 · " + nom + " " + mida.width + "x" + mida.height);
  const mobil = mida.width < 900;
  await c.netejar();
  const usuari = await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida);
  const p = D.pagina;
  const afegir = async () => { if (mobil) await p.click(".nav-mas"); else await p.click(".lateral .boton"); await p.waitForSelector("#f-titulo"); };
  const obrirDetalls = async () => { if (!(await p.evaluate(() => document.querySelector("details.plegable").open))) await p.click("details.plegable > summary"); };
  const obrir = async (ruta, titol) => { await anar(p, ruta); await p.click(".tarjeta[aria-label^=\"" + titol + "\"]"); await p.waitForSelector(".hoja .ficha-cabeza"); };
  const tancar = async () => { await p.click(".hoja-cab button[aria-label='Tanca']"); await p.waitForFunction(() => !document.querySelector(".hoja")); };
  const alServidor = async (id) => (await c.peticio(BASE + "usuarios/" + usuari.uid + "/fichas/" + id, { headers: ADMIN })).fields;
  const det = async (titol) => { const f = await fitxa(p, titol); return f ? f.det : null; };
  const esperaDet = (titol, camp, valor) => p.waitForFunction(([t, k, v]) => { const f = MR.store.activas().find((y) => y.titulo === t); return !!f && JSON.stringify(f.det[k]) === v; }, [titol, camp, JSON.stringify(valor)], { timeout: 10000 });
  const crear = (dades) => p.evaluate((d) => MR.store.guardar(MR.prepararFicha(Object.assign(MR.fichaNueva(d.categoria), d))).then((f) => f.id), dades);
  /* la targeta d'«En curs» de l'inici d'una fitxa: el que diu */
  const enCurs = (titol) => p.evaluate((t) => {
    const una = Array.from(document.querySelectorAll(".carril .tarjeta")).find((x) => x.getAttribute("aria-label").indexOf(t + ",") === 0);
    if (!una) return null;
    const v = una.querySelector("[data-voy]");
    return { vaig: v ? v.textContent : "", etiqueta: una.getAttribute("aria-label"), estat: !!una.querySelector(".pildora") };
  }, titol);
  const historial = () => p.evaluate(() => Array.from(document.querySelectorAll("[data-bloque='historial'] li[data-vez]")).map((li) => ({
    id: li.getAttribute("data-vez"), data: li.querySelector(".vez-cab b").textContent, primera: !!li.querySelector(".pildora"), nota: li.querySelector(".nota") ? li.querySelector(".nota").textContent.trim() : "",
    comentari: li.querySelector(".opinion") ? li.querySelector(".opinion").textContent : "", botons: li.querySelectorAll("button").length })));
  const xifra = async () => net(await p.textContent(".ficha-nota .cifra"));
  const esperaVegades = (titol, n) => p.waitForFunction(([t, x]) => { const f = MR.store.activas().find((y) => y.titulo === t); return !!f && (f.veces || []).length === x; }, [titol, n], { timeout: 10000 });

  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(() => { MR.faltan = new Set(); });

  /* ================= per on vaig ================= */
  /* --- una sèrie: temporada i capítol --- */
  await afegir();
  await p.fill("#f-titulo", "Sèrie de prova");
  await p.click(".cat-opcion.c3");
  ok("sèrie acabada (per defecte): no demana per on vas", (await p.locator("[data-campo='voy']").count()) === 0);
  await p.click("[data-estado='en_curso']");
  ok("sèrie en curs: surt «Per on vaig» amb temporada i capítol, a la vista sense obrir «Més detalls»", (await p.textContent("[data-campo='voy'] > legend")) === "Per on vaig"
    && (await p.locator("#campo-voy-t").count()) === 1 && (await p.locator("#campo-voy").count()) === 1 && (await p.locator("[data-unidad]").count()) === 0
    && net(await p.textContent("[data-campo='voy']")).includes("Temporada") && net(await p.textContent("[data-campo='voy']")).includes("Capítol")
    && (await p.evaluate(() => !document.querySelector("[data-campo='voy']").closest("details"))), net(await p.textContent("[data-campo='voy']")));
  const filaForm = await p.evaluate(() => ["#campo-voy-t", "#campo-voy"].map((q) => { const r = document.querySelector(q).getBoundingClientRect(); return [Math.round(r.top), Math.round(r.width)]; }));
  ok("al formulari, temporada i capítol també a la mateixa fila", filaForm[0][0] === filaForm[1][0] && filaForm.every((x) => x[1] >= 60), JSON.stringify(filaForm));
  ok("primer, per on vas; després, des de quan", await p.evaluate(() => document.querySelector("#campo-voy").getBoundingClientRect().top < document.querySelector("#f-inicio").getBoundingClientRect().top));
  ok("mentre es mira no es pregunten també les temporades vistes", (await p.locator("#campo-temporadas").count()) === 0);
  const acaba = await p.evaluate(() => { const T = (det, cat, e) => { const x = MR.alCambiarEstado({ categoria: cat || "series", estado: "en_curso", det }, e || "terminado"); return x.det.temporadas === undefined ? "-" : x.det.temporadas; };
    return [T({ voy: { n: 4, u: "capitulo", t: 3 } }), T({ voy: { t: "3" }, temporadas: 1 }), T({ voy: { t: 3 }, temporadas: 5 }), T({}), T({ voy: { t: 3 } }, "series", "abandonado"), T({ voy: { t: 3 } }, "manga")].join(); });
  ok("en acabar-la, les temporades vistes surten de per on anaves, sense rebaixar les que ja hi hagi", acaba === "3,3,5,-,-,-", acaba);
  await p.fill("#campo-voy-t", "2");
  await p.fill("#campo-voy", "5");
  await p.evaluate(() => document.querySelector("[data-campo='voy']").scrollIntoView({ block: "center" })); await p.waitForTimeout(200);
  await c.captura(p, "fase2-" + nom + "-01-formulari-serie");
  ok("sense desbordaments al formulari de la sèrie", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.click("[data-guardar]"); await tancat(p);
  let f = await fitxa(p, "Sèrie de prova");
  ok("es desa la temporada 2, capítol 5", f && JSON.stringify(f.det.voy) === JSON.stringify({ n: 5, u: "capitulo", t: 2 }), JSON.stringify(f && f.det));
  await quiet(p);
  let s = (await alServidor(f.id)).det.mapValue.fields.voy.mapValue.fields;
  ok("i arriba al servidor", Number(s.n.integerValue) === 5 && Number(s.t.integerValue) === 2 && s.u.stringValue === "capitulo", JSON.stringify(s));

  /* només la temporada: comença pel primer capítol */
  await afegir();
  await p.fill("#f-titulo", "Sèrie nova");
  await p.click(".cat-opcion.c3");
  await p.click("[data-estado='en_curso']");
  await p.fill("#campo-voy-t", "3");
  await p.click("[data-guardar]"); await tancat(p);
  ok("si només es diu la temporada, es desa amb el capítol 1", JSON.stringify((await det("Sèrie nova")).voy) === JSON.stringify({ n: 1, u: "capitulo", t: 3 }), JSON.stringify(await det("Sèrie nova")));

  /* --- un llibre per percentatge, un joc per hores i un manga per toms --- */
  await afegir();
  await p.fill("#f-titulo", "Llibre en percentatge");
  await p.click(".cat-opcion.c4");
  await p.click("[data-estado='en_curso']");
  ok("llibre: es pot triar capítol, pàgina o percentatge", (await p.evaluate(() => Array.from(document.querySelectorAll("[data-unidad]")).map((b) => b.textContent.trim()).join(" | "))) === "Capítol | Pàgina | Percentatge");
  await p.click("[data-unidad='porcentaje']");
  await p.fill("#campo-voy", "98");
  await p.click("[data-guardar]"); await tancat(p);
  ok("es desa el 98 %", JSON.stringify((await det("Llibre en percentatge")).voy) === JSON.stringify({ n: 98, u: "porcentaje" }), JSON.stringify(await det("Llibre en percentatge")));

  await afegir();
  await p.fill("#f-titulo", "Joc de prova");
  await p.click(".cat-opcion.c1");
  ok("joc acabat: les hores són a «Més detalls»", await p.evaluate(() => { const h = document.querySelector("#campo-horas"); return !!h && !!h.closest("details"); }));
  await p.click("[data-estado='en_curso']");
  ok("joc en curs: no es pregunta si l'has completat fins que l'acabes", await p.evaluate(() => { const l = MR.t("Completado al 100 %"); return !Array.from(document.querySelectorAll(".hoja legend")).some((x) => x.textContent.trim() === l); }));
  ok("joc en curs: «Hores jugades» puja a dalt, a la vista, i no es repeteix a «Més detalls»", await p.evaluate(() => { const h = document.querySelectorAll("#campo-horas"); return h.length === 1 && !h[0].closest("details") && document.querySelector("label[for='campo-horas']").textContent === "Hores jugades"; }));
  await p.fill("#campo-horas", "12");
  await p.click("[data-guardar]"); await tancat(p);
  f = await fitxa(p, "Joc de prova");
  ok("les hores es desen com un número", f && f.det.horas === 12, JSON.stringify(f && f.det));

  await afegir();
  await p.fill("#f-titulo", "Manga de prova");
  await p.click(".cat-opcion.c5");
  await p.click("[data-estado='en_curso']");
  await p.click("[data-unidad='tomo']");
  await p.fill("#campo-voy", "3");
  await p.click("[data-guardar]"); await tancat(p);
  /* (una pel·lícula no porta el compte de res: per comprovar que la seva targeta no té botó) */
  await crear({ categoria: "viajes", titulo: "Viatge de prova", estado: "en_curso", inicio: avui(), fin: null });
  await quiet(p);

  /* --- l'inici: el que tinc en curs, amb el progrés (sense cap botó: per avançar s'obre la fitxa) --- */
  await anar(p, "");
  await p.waitForSelector(".carril .tarjeta");
  await p.waitForTimeout(300);
  const serie = await enCurs("Sèrie de prova"), llibre = await enCurs("Llibre en percentatge"), joc = await enCurs("Joc de prova"), manga = await enCurs("Manga de prova"), viatge = await enCurs("Viatge de prova");
  ok("inici: la sèrie diu «T2 · Cap. 5»", serie && serie.vaig === "T2 · Cap. 5" && serie.etiqueta.includes("temporada 2, capítol 5"), JSON.stringify(serie));
  ok("el llibre diu «98 %», el joc «12 h» i el manga «Tom 3»", llibre && llibre.vaig === "98 %" && joc && joc.vaig === "12 h" && manga && manga.vaig === "Tom 3", JSON.stringify([llibre, joc, manga]));
  ok("el viatge, que no porta el compte de res, només diu l'estat", viatge && viatge.vaig === "" && viatge.estat, JSON.stringify(viatge));
  ok("les targetes amb progrés no repeteixen l'estat (ja són a «En curs»)", !serie.estat && !joc.estat);
  ok("a l'inici no hi ha cap botó per avançar: les targetes només obren la fitxa", (await p.locator(".carril button:not(.tarjeta)").count()) === 0 && (await p.locator("[data-accion='mas-uno']").count()) === 0 && !net(await p.textContent(".carril")).includes("+1"));
  await c.captura(p, "fase2-" + nom + "-02-inici");
  ok("sense desbordaments a l'inici", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.click(".carril .tarjeta[aria-label^='Manga de prova']");
  await p.waitForSelector(".hoja .ficha-cabeza");
  ok("tocar la targeta obre la fitxa, on hi ha els botons de sumar i restar", (await p.inputValue("#progreso-n")) === "3" && (await p.locator("[data-accion='mas']").count()) === 1 && (await p.locator("#f-titulo").count()) === 0);
  /* molts tocs seguits a «+»: compten tots i el número no torna mai enrere */
  const tocs = await p.evaluate(async () => {
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    const id = MR.store.activas().find((x) => x.titulo === "Manga de prova").id, vistos = [];
    const baixa = MR.store.suscribir(() => { const n = MR.store.ficha(id).det.voy.n; if (vistos[vistos.length - 1] !== n) vistos.push(n); });
    const boto = () => document.querySelector("[data-bloque='progreso'] [data-accion='mas']");
    boto().click(); boto().click(); boto().click();
    for (let i = 0; i < 9; i++) { await espera(15 + (i % 4) * 40); boto().click(); }
    await espera(300);
    await new Promise((r) => { const mira = () => (MR.store.estado.guardando === 0 ? r() : setTimeout(mira, 50)); mira(); });
    await espera(800); baixa();
    return { vistos, final: MR.store.ficha(id).det.voy.n };
  });
  ok("dotze tocs molt seguits a «+» sumen dotze, sense que el número torni enrere en cap moment", tocs.final === 15 && tocs.vistos.every((n, i) => i === 0 || n > tocs.vistos[i - 1]), tocs.final + " · " + tocs.vistos.join(" "));
  await p.waitForFunction(() => document.querySelector("#progreso-n").value === "15");
  await quiet(p);
  f = await fitxa(p, "Manga de prova");
  s = (await alServidor(f.id)).det.mapValue.fields.voy.mapValue.fields;
  ok("i arriben al servidor", Number(s.n.integerValue) === 15 && s.u.stringValue === "tomo", JSON.stringify(s));
  /* si no es pot desar: avisa i el número torna on era */
  await c.posarRegles(c.REGLES_TANCADES);
  await p.click("[data-bloque='progreso'] [data-accion='mas']");
  await p.waitForSelector(".aviso.error", { timeout: 15000 });
  await p.waitForFunction(() => { const x = MR.store.activas().find((y) => y.titulo === "Manga de prova"); return x.det.voy.n === 15 && MR.store.estado.guardando === 0 && document.querySelector("#progreso-n").value === "15"; }, null, { timeout: 15000 });
  ok("si un «+» no es pot desar, avisa i el número torna on era", (await p.inputValue("#progreso-n")) === "15" && net(await p.textContent(".aviso.error")).length > 10, net(await p.textContent(".aviso.error")));
  await c.posarRegles(c.REGLES);
  await p.waitForFunction(() => !document.querySelector(".aviso.error"), null, { timeout: 15000 });
  await tancar();
  await anar(p, "");
  await p.waitForSelector(".carril .tarjeta");
  ok("en tornar a l'inici, la targeta del manga diu «Tom 15»", (await enCurs("Manga de prova")).vaig === "Tom 15");

  /* --- la fitxa de la sèrie: temporada i capítol amb els seus botons --- */
  await obrir("series", "Sèrie de prova");
  ok("la targeta de la llista també diu «T2 · Cap. 5»", (await p.textContent(".rejilla .tarjeta[aria-label^='Sèrie de prova'] [data-voy]")) === "T2 · Cap. 5");
  ok("fitxa de la sèrie: «Per on vaig» amb la temporada 2 i el capítol 5", (await p.textContent("[data-bloque='progreso'] h4")) === "Per on vaig" && (await p.inputValue("#progreso-t")) === "2" && (await p.inputValue("#progreso-n")) === "5"
    && net(await p.textContent("[data-bloque='progreso']")).includes("Temporada") && net(await p.textContent("[data-bloque='progreso']")).includes("Capítol") && (await p.locator("[data-dato='voy']").count()) === 0);
  const mides = await p.evaluate(() => { const r = [...document.querySelectorAll("[data-bloque='progreso'] .progreso-grupo")].map((e) => e.getBoundingClientRect()); return { dalt: r.map((x) => Math.round(x.top)), camps: [...document.querySelectorAll("[data-bloque='progreso'] .entrada")].map((e) => Math.round(e.getBoundingClientRect().width)) }; });
  ok("temporada i capítol, a la mateixa fila i amb lloc per escriure-hi", mides.dalt[0] === mides.dalt[1] && mides.camps.every((x) => x >= 50), JSON.stringify(mides));
  await p.click("[data-accion='mas']");
  await esperaDet("Sèrie de prova", "voy", { n: 6, u: "capitulo", t: 2 });
  ok("«+» del capítol en suma un i deixa la temporada", (await p.inputValue("#progreso-n")) === "6" && (await p.inputValue("#progreso-t")) === "2");
  await p.click("[data-accion='mas-temporada']");
  await esperaDet("Sèrie de prova", "voy", { n: 1, u: "capitulo", t: 3 });
  ok("«+» de la temporada passa a la següent i torna al capítol 1", (await p.inputValue("#progreso-t")) === "3" && (await p.inputValue("#progreso-n")) === "1");
  await p.click("[data-accion='mas']"); await p.click("[data-accion='mas']");
  await esperaDet("Sèrie de prova", "voy", { n: 3, u: "capitulo", t: 3 });
  await p.click("[data-accion='menos-temporada']");
  await esperaDet("Sèrie de prova", "voy", { n: 3, u: "capitulo", t: 2 });
  ok("«−» de la temporada (una correcció) no toca el capítol", (await p.inputValue("#progreso-t")) === "2" && (await p.inputValue("#progreso-n")) === "3");
  await p.fill("#progreso-t", "4");
  ok("mentre s'escriu la temporada encara no es desa", (await det("Sèrie de prova")).voy.t === 2);
  await p.press("#progreso-t", "Enter");
  await esperaDet("Sèrie de prova", "voy", { n: 3, u: "capitulo", t: 4 });
  ok("en acabar d'escriure-la (Intro) es desa", (await p.inputValue("#progreso-t")) === "4");
  await p.waitForTimeout(250);
  await c.captura(p, "fase2-" + nom + "-03-fitxa-serie");
  ok("sense desbordaments a la fitxa de la sèrie", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  ok("els botons del comptador fan prou per tocar-los amb el dit", await p.evaluate(() => Array.from(document.querySelectorAll(".progreso .paso")).every((b) => { const r = b.getBoundingClientRect(); return r.width >= 40 && r.height >= 40; })));
  await p.fill("#progreso-t", ""); await p.click("[data-bloque='progreso'] h4");
  await esperaDet("Sèrie de prova", "voy", { n: 3, u: "capitulo" });
  ok("si es buida la temporada, queda només el capítol (i «−» de la temporada, apagat)", (await p.inputValue("#progreso-t")) === "" && (await p.inputValue("#progreso-n")) === "3" && (await p.isDisabled("[data-accion='menos-temporada']")));
  await p.click("[data-accion='mas-temporada']");
  await esperaDet("Sèrie de prova", "voy", { n: 3, u: "capitulo", t: 1 });
  ok("des de buida, «+» de la temporada posa la 1 sense tocar el capítol", (await p.inputValue("#progreso-t")) === "1" && (await p.inputValue("#progreso-n")) === "3");
  await p.fill("#progreso-n", ""); await p.click("[data-bloque='progreso'] h4");
  await p.waitForFunction(() => MR.store.activas().find((y) => y.titulo === "Sèrie de prova").det.voy === undefined);
  ok("si es buida el capítol, es treu tot", (await p.inputValue("#progreso-n")) === "" && (await p.inputValue("#progreso-t")) === "" && (await p.isDisabled("[data-accion='menos']")));
  await p.fill("#progreso-t", "2"); await p.press("#progreso-t", "Enter");
  await esperaDet("Sèrie de prova", "voy", { n: 1, u: "capitulo", t: 2 });
  await p.fill("#progreso-n", "8"); await p.press("#progreso-n", "Enter");
  await esperaDet("Sèrie de prova", "voy", { n: 8, u: "capitulo", t: 2 });
  ok("escriure només la temporada comença pel capítol 1, i després es pot posar el capítol", (await p.inputValue("#progreso-n")) === "8");
  /* deixar-la a mitges: fins on vaig arribar */
  await p.click("[data-accion='abandonar']");
  await p.waitForSelector("[data-campo='voy']"); await p.fill("#f-motivo", "Se'm feia llarga");
  ok("abandonada: el formulari diu «Fins on vaig arribar» i conserva temporada i capítol", (await p.textContent("[data-campo='voy'] > legend")) === "Fins on vaig arribar" && (await p.inputValue("#campo-voy-t")) === "2" && (await p.inputValue("#campo-voy")) === "8");
  await p.click("[data-guardar]"); await tancat(p);
  await p.waitForSelector(".hoja .ficha-cabeza");
  ok("a la fitxa: «Temporada 2, capítol 8», sense botons", (await p.textContent("[data-bloque='progreso'] .opinion")) === "Temporada 2, capítol 8" && (await p.locator(".progreso .paso").count()) === 0, await p.textContent("[data-bloque='progreso']"));
  const deixada = () => p.evaluate(() => { const f = MR.store.activas().find((y) => y.titulo === "Sèrie de prova"); return [f.estado, !!f.fin, f.motivo, f.opinion.includes("Per què ho vaig deixar: Se'm feia llarga"), f.det.voy.n].join(); });
  ok("el que has deixat es pot reprendre, i és el botó destacat", net(await p.textContent("[data-accion='empezar']")) === "Reprèn" && (await p.getAttribute("[data-accion='empezar']", "class")) === "boton pequeno");
  await p.click("[data-accion='empezar']"); await p.waitForSelector("[data-bloque='progreso'] [data-accion='mas']"); await quiet(p);
  ok("en reprendre-ho: en curs, pel mateix capítol, i el perquè passa a l'opinió", (await deixada()) === "en_curso,false,,true,8", await deixada());
  await p.locator("[data-aviso-accion]").last().click(); await p.waitForFunction(() => MR.store.activas().find((y) => y.titulo === "Sèrie de prova").estado === "abandonado"); await quiet(p);
  ok("i es pot desfer, tal com estava", (await deixada()) === "abandonado,true,Se'm feia llarga,false,8", await deixada());
  await tancar();

  /* --- una sèrie de la qual ja has vist temporades: el comptador comença per la que toca --- */
  await crear({ categoria: "series", titulo: "Sèrie represa", estado: "en_curso", inicio: avui(), fin: null, det: { temporadas: 2 } }); await quiet(p);
  await anar(p, "series"); await p.click(".tarjeta[aria-label^='Sèrie represa']"); await p.waitForSelector("#progreso-t");
  ok("amb dues temporades vistes, es proposa la tercera, sense apuntar-la encara", (await p.getAttribute("#progreso-t", "placeholder")) === "3" && (await p.inputValue("#progreso-t")) === "" && (await det("Sèrie represa")).voy === undefined);
  await p.click("[data-accion='mas']"); await quiet(p);
  ok("i el primer capítol és el de la tercera", JSON.stringify((await det("Sèrie represa")).voy) === JSON.stringify({ n: 1, u: "capitulo", t: 3 }), JSON.stringify(await det("Sèrie represa")));
  await p.fill("#progreso-n", ""); await p.click("[data-bloque='progreso'] h4"); await p.waitForFunction(() => MR.store.activas().find((y) => y.titulo === "Sèrie represa").det.voy === undefined); await quiet(p);
  await p.fill("#progreso-n", "4"); await p.press("#progreso-n", "Enter"); await quiet(p);
  ok("i si s'escriu el capítol, també", JSON.stringify((await det("Sèrie represa")).voy) === JSON.stringify({ n: 4, u: "capitulo", t: 3 }), JSON.stringify(await det("Sèrie represa")));
  await p.fill("#progreso-n", ""); await p.click("[data-bloque='progreso'] h4"); await p.waitForFunction(() => MR.store.activas().find((y) => y.titulo === "Sèrie represa").det.voy === undefined); await quiet(p);
  await p.click("[data-accion='mas-temporada']"); await quiet(p);
  ok("també amb el botó de temporada", (await det("Sèrie represa")).voy.t === 3, JSON.stringify(await det("Sèrie represa")));
  await tancar(); await p.evaluate(() => MR.store.aPapelera(MR.store.activas().find((y) => y.titulo === "Sèrie represa").id)); await quiet(p);

  /* --- la fitxa del llibre: el percentatge i la seva barra --- */
  await obrir("libros", "Llibre en percentatge");
  const barra = () => p.evaluate(() => { const i = document.querySelector("[data-bloque='progreso'] .pista i"); return i ? parseFloat(i.style.width) : null; });
  ok("fitxa del llibre: 98 %, amb la barra al seu punt", (await p.inputValue("#progreso-n")) === "98" && (await barra()) === 98 && !(await p.isDisabled("[data-accion='mas']")));
  await p.click("[data-accion='mas']"); await p.click("[data-accion='mas']");
  await esperaDet("Llibre en percentatge", "voy", { n: 100, u: "porcentaje" });
  await p.waitForFunction(() => document.querySelector("[data-accion='mas']").disabled);
  ok("en arribar al 100 %: la barra plena, «+» apagat i sense «de 100»", (await p.inputValue("#progreso-n")) === "100" && (await barra()) === 100 && (await p.isDisabled("[data-accion='mas']")) && (await p.locator(".progreso-de").count()) === 0
    && net(await p.textContent("[data-bloque='progreso']")).includes("Percentatge"));
  await p.click("[data-accion='menos']");
  await esperaDet("Llibre en percentatge", "voy", { n: 99, u: "porcentaje" });
  await p.fill("#progreso-n", "250"); await p.press("#progreso-n", "Enter");
  await esperaDet("Llibre en percentatge", "voy", { n: 100, u: "porcentaje" });
  ok("un percentatge de més de 100 es queda en 100", (await p.inputValue("#progreso-n")) === "100");
  await p.fill("#progreso-n", "40"); await p.press("#progreso-n", "Enter");
  await esperaDet("Llibre en percentatge", "voy", { n: 40, u: "porcentaje" });
  ok("i la barra segueix el número", (await barra()) === 40);
  await tancar();

  /* --- la fitxa del joc: les hores --- */
  await obrir("videojuegos", "Joc de prova");
  ok("fitxa del joc en curs: «Hores jugades» amb el comptador, i no es repeteix a «Dades»", (await p.textContent("[data-bloque='progreso'] h4")) === "Hores jugades" && (await p.inputValue("#progreso-n")) === "12"
    && (await p.locator("[data-bloque='progreso'] .progreso-numero > span").getAttribute("class")) === "solo-lector" && (await p.locator("[data-dato='horas']").count()) === 0 && (await p.locator("#progreso-t").count()) === 0);
  await p.click("[data-accion='mas']");
  await esperaDet("Joc de prova", "horas", 13);
  await p.fill("#progreso-n", "14.5"); await p.press("#progreso-n", "Enter");
  await esperaDet("Joc de prova", "horas", 14.5);
  ok("«+» suma una hora i es pot escriure mitja hora", (await p.inputValue("#progreso-n")) === "14.5");
  await p.waitForTimeout(200);
  await c.captura(p, "fase2-" + nom + "-04-fitxa-joc");
  await p.click("[data-accion='terminar']");
  await p.waitForSelector("#f-nota");
  await obrirDetalls();
  ok("en acabar-lo, les hores tornen a «Més detalls» amb el seu número", await p.evaluate(() => { const h = document.querySelectorAll("#campo-horas"); return h.length === 1 && !!h[0].closest("details") && h[0].value === "14.5"; }));
  await p.click("[data-guardar]"); await tancat(p);
  await p.waitForSelector(".hoja .ficha-cabeza");
  ok("i a la fitxa acabada surten a «Dades», sense comptador", (await p.textContent("[data-dato='horas']")) === "14,5 h" && (await p.locator("[data-bloque='progreso']").count()) === 0, await p.textContent("[data-dato='horas']"));
  ok("un joc acabat es pot tornar a jugar: «L'he tornat a jugar»", net(await p.textContent("[data-accion='repetir']")) === "L'he tornat a jugar");
  await tancar();

  /* ================= repeticions ================= */
  const idPeli = await crear({ categoria: "peliculas", titulo: "Pel·lícula de prova", estado: "terminado", fin: "2020-05-10", nota: 7, opinion: "La primera opinió" });
  await crear({ categoria: "peliculas", titulo: "Una altra pel·lícula", estado: "terminado", fin: "2022-01-15", nota: 8 });
  await crear({ categoria: "peliculas", titulo: "Pel·lícula pendent", estado: "pendiente" });
  await crear({ categoria: "comer", titulo: "Restaurant de prova", estado: "terminado", fin: "2024-02-03", nota: 8 });
  await crear({ categoria: "libros", titulo: "Llibre acabat", estado: "terminado", fin: "2021", nota: 6 });
  await quiet(p);
  await obrir("sitios-de-comer", "Restaurant de prova");
  ok("un lloc on ja he anat: «Hi he tornat»", net(await p.textContent("[data-accion='repetir']")) === "Hi he tornat");
  await tancar();
  await obrir("libros", "Llibre acabat");
  ok("un llibre acabat: «L'he tornat a llegir»", net(await p.textContent("[data-accion='repetir']")) === "L'he tornat a llegir");
  await tancar();
  await obrir("peliculas", "Pel·lícula pendent");
  ok("el que encara no està acabat no es pot repetir", (await p.locator("[data-accion='repetir']").count()) === 0);
  await tancar();

  await obrir("peliculas", "Pel·lícula de prova");
  ok("pel·lícula vista una vegada: botó «L'he tornat a veure» i encara sense historial", net(await p.textContent("[data-accion='repetir']")) === "L'he tornat a veure" && (await p.locator("[data-bloque='historial']").count()) === 0 && (await xifra()) === "7 /10");
  /* tocar la nota la corregeix */
  const enDada = () => p.evaluate(() => { const a = document.activeElement, r = a.getBoundingClientRect(), c = document.getElementById("formulario-cuerpo"), d = c && c.getBoundingClientRect(); const x = a.closest("[id^='campo-']") || a; return x.id + (d && r.top >= d.top && r.bottom <= d.bottom ? "" : " (no es veu)"); });
  await p.click(".hoja button.ficha-nota"); await p.waitForSelector("#f-titulo");
  ok("en tocar la nota, el formulari s'obre a la nota", (await enDada()) === "f-nota", await enDada());
  ok("en corregir una fitxa, la categoria és una línia i no la graella", (await p.locator(".cat-opcion").count()) === 0 && net(await p.textContent(".cat-puesta span")) === "Pel·lícules");
  ok("sense desbordaments en corregir", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await c.captura(p, "fase2-" + nom + "-04-corregir-nota");
  await p.click("[data-accion='cambiar-categoria']");
  ok("i es pot canviar igualment", (await p.locator(".cat-opcion").count()) === 8 && (await p.getAttribute(".cat-opcion.c2", "aria-pressed")) === "true");
  await p.click(".hoja .boton.secundario:text-is('Cancel·la')"); await p.waitForSelector(".hoja .ficha-cabeza");

  await p.click("[data-accion='repetir']");
  await p.waitForSelector("[data-vez-form]");
  ok("s'obre a la mateixa fitxa, amb la data d'avui i sense nota", (await p.textContent("[data-bloque='vez'] h4")) === "L'he tornat a veure" && (await p.inputValue("#vez-fecha")) === avui() && (await p.inputValue("#vez-comentario")) === ""
    && net(await p.textContent("[data-vez-form] .nota-texto")) === "Encara sense nota" && (await p.locator("[data-accion='repetir']").count()) === 0 && (await p.locator("#f-titulo").count()) === 0);
  await p.fill("#vez-fecha", "");
  await p.click("[data-accion='guardar-vez']");
  await p.waitForSelector("[data-vez-form] .error-campo");
  ok("sense data no es desa: la demana", (await p.textContent("[data-vez-form] .error-campo")) === "Posa-hi la data; pot ser només l'any." && (await fitxa(p, "Pel·lícula de prova")).veces === undefined);
  await p.click("[data-vez-form] .precision button:has-text(\"Any\")");
  await p.fill("#vez-fecha", "2023");
  ok("la data pot ser només l'any", net(await p.textContent("[data-vez-form] .fecha-entrada")).includes("2023") && (await p.locator("[data-vez-form] .error-campo").count()) === 0);
  await posaRang(p, "#vez-nota", 9);
  await p.fill("#vez-comentario", "Millor que la primera vegada");
  await p.evaluate(() => document.querySelector("[data-bloque='vez']").scrollIntoView({ block: "start" })); await p.waitForTimeout(200);
  await c.captura(p, "fase2-" + nom + "-05-repeticio");
  ok("sense desbordaments mentre s'apunta la repetició", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  /* si no es pot desar, el que s'ha escrit es queda */
  await c.posarRegles(c.REGLES_TANCADES);
  await p.click("[data-accion='guardar-vez']");
  await p.waitForSelector(".aviso.error", { timeout: 15000 });
  await p.waitForFunction(() => !document.querySelector("[data-accion='guardar-vez']").disabled);
  ok("si no es pot desar: avisa i el que has escrit continua allà", (await p.textContent(".aviso.error")).includes("El que has escrit continua aquí") && (await p.inputValue("#vez-comentario")) === "Millor que la primera vegada"
    && net(await p.textContent("[data-vez-form] .nota-cifra")) === "9" && (await fitxa(p, "Pel·lícula de prova")).veces === undefined, await p.textContent(".aviso.error"));
  await c.posarRegles(c.REGLES);
  await p.click("[data-accion='guardar-vez']");
  await esperaVegades("Pel·lícula de prova", 1);
  await p.waitForFunction(() => !document.querySelector("[data-vez-form]"));
  f = await fitxa(p, "Pel·lícula de prova");
  ok("es desa a la mateixa fitxa: data, nota i comentari; la nota i l'opinió de la primera vegada no es toquen", f.id === idPeli && f.veces.length === 1 && f.veces[0].fecha === "2023" && f.veces[0].nota === 9 && f.veces[0].comentario === "Millor que la primera vegada"
    && f.nota === 7 && f.opinion === "La primera opinió" && f.fin === "2020-05-10", JSON.stringify(f.veces));
  ok("no s'ha creat cap fitxa nova", (await p.evaluate(() => MR.store.activas().filter((x) => x.categoria === "peliculas").length)) === 3);
  ok("la fitxa ensenya l'última nota, i diu que és la de l'última vegada", (await xifra()) === "9 /10" && (await p.textContent("[data-nota-de='ultima']")) === "És la nota de l'última vegada." && net(await p.textContent(".ficha-nota .veredicto")) === "M'ha encantat", (await xifra()) + " · " + (await p.textContent("[data-nota-de='ultima']")));
  let h = await historial();
  ok("historial complet, de la més recent a la primera", (await p.textContent("[data-bloque='historial'] h4")) === "Historial · 2 vegades" && h.length === 2 && h[0].data === "2023" && h[0].nota === "9" && h[0].comentari === "Millor que la primera vegada" && !h[0].primera && h[0].botons === 2
    && h[1].id === "ficha" && h[1].data === "10 maig 2020" && h[1].nota === "7" && h[1].primera && h[1].botons === 0, JSON.stringify(h));
  ok("l'opinió de la primera vegada segueix al seu lloc", net(await p.textContent("#ficha-cuerpo")).includes("La primera opinió") && net(await p.textContent("[data-vez='ficha']")).includes("La seva opinió és la de la fitxa, més amunt."));
  await quiet(p);
  s = (await alServidor(idPeli)).veces.arrayValue.values;
  ok("i arriba al servidor", s.length === 1 && s[0].mapValue.fields.fecha.stringValue === "2023" && Number(s[0].mapValue.fields.nota.integerValue) === 9);

  /* una altra, sense nota, entre les dues: l'ordre és per data i la nota que val segueix sent la del 2023 */
  await p.click("[data-accion='repetir']");
  await p.waitForSelector("[data-vez-form]");
  await p.fill("#vez-fecha", "2021-03-08");
  await p.fill("#vez-comentario", "A casa, sense nota");
  await p.click("[data-accion='guardar-vez']");
  await esperaVegades("Pel·lícula de prova", 2);
  await p.waitForFunction(() => !document.querySelector("[data-vez-form]"));
  h = await historial();
  ok("una repetició sense nota i amb data del mig: l'historial s'ordena per data", h.map((x) => x.data).join(" | ") === "2023 | 8 març 2021 | 10 maig 2020" && h[1].nota === "" && h[2].primera && (await xifra()) === "9 /10", JSON.stringify(h));
  /* i una d'avui amb un 6: ara l'última nota és el 6 */
  await p.click("[data-accion='repetir']");
  await p.waitForSelector("[data-vez-form]");
  await posaRang(p, "#vez-nota", 6);
  await p.click("[data-accion='guardar-vez']");
  await esperaVegades("Pel·lícula de prova", 3);
  await p.waitForFunction(() => !document.querySelector("[data-vez-form]"));
  ok("la capçalera diu quan va ser l'última vegada, a més de la primera", (await p.textContent("[data-ultima-vez]")) === "Última vegada: " + (await p.evaluate(() => MR.fmtFecha(MR.hoy()))) && net(await p.textContent(".ficha-cabeza")).includes("10 de maig de 2020"), net(await p.textContent(".ficha-cabeza")));
  ok("una d'avui amb un 6: la fitxa passa a ensenyar el 6", (await xifra()) === "6 /10" && (await p.textContent("[data-bloque='historial'] h4")) === "Historial · 4 vegades" && (await historial())[0].nota === "6");
  await p.evaluate(() => document.querySelector("[data-bloque='historial']").scrollIntoView({ block: "center" })); await p.waitForTimeout(250);
  await c.captura(p, "fase2-" + nom + "-06-historial");
  ok("sense desbordaments a l'historial", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  ok("els botons de corregir i treure fan prou per tocar-los", await p.evaluate(() => Array.from(document.querySelectorAll(".vez-acciones button")).every((b) => { const r = b.getBoundingClientRect(); return r.width >= 36 && r.height >= 36; })));

  /* la nota gran és la de l'última vegada: en tocar-la es corregeix aquella; i en tocar-ne una de l'historial, també */
  const esVeu = () => p.evaluate(() => { const r = document.querySelector("[data-vez-form] #vez-nota").getBoundingClientRect(), d = document.querySelector("#ficha-cuerpo").getBoundingClientRect(); return r.top >= d.top && r.bottom <= d.bottom; });
  const deixa = async () => { await p.click("[data-accion='cancelar-vez']"); await p.waitForFunction(() => !document.querySelector("[data-vez-form]")); };
  await p.click(".hoja button.ficha-nota"); await p.waitForSelector("[data-vez-form]");
  ok("tocar la nota de l'última vegada la corregeix allà mateix", (await p.textContent("[data-bloque='vez'] h4")) === "Corregeix aquesta vegada" && net(await p.textContent("[data-vez-form] .nota-cifra")) === "6" && await esVeu() && (await p.locator("button.ficha-nota").count()) === 0);
  await p.waitForTimeout(200); await c.captura(p, "fase2-" + nom + "-06-corregir-ultima"); await deixa();
  await p.click("[data-ultima-vez]"); await p.waitForSelector("[data-vez-form]");
  ok("i tocar «Última vegada», també", net(await p.textContent("[data-vez-form] .nota-cifra")) === "6"); await deixa();
  await p.locator("[data-bloque='historial'] .opinion", { hasText: "A casa, sense nota" }).click(); await p.waitForSelector("[data-vez-form]"); await p.waitForTimeout(100);
  ok("tocar una vegada de l'historial la corregeix, i el formulari es veu encara que siguis avall", (await p.inputValue("#vez-comentario")) === "A casa, sense nota" && await esVeu()); await deixa();
  await p.locator("[data-vez='ficha'] b").click(); await p.waitForSelector("#f-titulo");
  ok("la primera vegada és la fitxa: s'obre el formulari a la nota", (await enDada()) === "f-nota", await enDada());
  await p.click(".hoja .boton.secundario:text-is('Cancel·la')"); await p.waitForSelector(".hoja .ficha-cabeza");

  /* corregir-ne una */
  const idDel2023 = (await fitxa(p, "Pel·lícula de prova")).veces.find((v) => v.fecha === "2023").id;
  await p.click("[data-vez='" + idDel2023 + "'] [data-accion='editar-vez']");
  await p.waitForSelector("[data-vez-form]");
  ok("corregir una vegada: s'obre amb el que tenia, i mentrestant no surt repetida a la llista", (await p.textContent("[data-bloque='vez'] h4")) === "Corregeix aquesta vegada" && (await p.inputValue("#vez-comentario")) === "Millor que la primera vegada"
    && net(await p.textContent("[data-vez-form] .nota-cifra")) === "9" && (await p.inputValue("#vez-fecha")) === "2023" && (await p.locator("[data-vez='" + idDel2023 + "']").count()) === 0);
  await p.fill("#vez-comentario", "Millor que la primera vegada, al cinema");
  await posaRang(p, "#vez-nota", 9.5);
  await p.click("[data-accion='guardar-vez']");
  await p.waitForFunction(() => !document.querySelector("[data-vez-form]"));
  f = await fitxa(p, "Pel·lícula de prova");
  ok("es corregeix la mateixa, sense afegir-ne cap", f.veces.length === 3 && f.veces.find((v) => v.id === idDel2023).comentario === "Millor que la primera vegada, al cinema" && f.veces.find((v) => v.id === idDel2023).nota === 9.5, JSON.stringify(f.veces));

  /* desfer la correcció, i desfer-ne una d'acabada d'apuntar */
  const comentari = (id) => p.evaluate((x) => { const v = MR.store.activas().find((y) => y.titulo === "Pel·lícula de prova").veces.find((y) => y.id === x); return v && v.comentario; }, id);
  await p.click(".aviso:has-text(\"Apuntat a l'historial\") button:has-text('Desfés')"); await quiet(p);
  ok("una correcció es pot desfer", (await comentari(idDel2023)) === "Millor que la primera vegada", await comentari(idDel2023));
  await p.waitForFunction(() => !document.querySelector(".aviso"));
  await p.click("[data-accion='repetir']"); await p.waitForSelector("[data-vez-form]");
  ok("com en acabar qualsevol cosa: la nota, quan i el comentari, i amb la data d'avui posada", await p.evaluate(() => { const y = (q) => document.querySelector(q).getBoundingClientRect().top; return y("#vez-nota") < y("#vez-fecha") && y("#vez-fecha") < y("#vez-comentario") && document.querySelector("#vez-fecha").value === MR.hoy(); }));
  await p.click("[data-accion='guardar-vez']"); await esperaVegades("Pel·lícula de prova", 4); await quiet(p);
  await p.click(".aviso button:has-text('Desfés')"); await esperaVegades("Pel·lícula de prova", 3); await quiet(p);
  ok("i una d'acabada d'apuntar també", (await fitxa(p, "Pel·lícula de prova")).veces.length === 3);
  f = await p.evaluate((id) => { const x = MR.store.activas().find((y) => y.titulo === "Pel·lícula de prova"); return MR.store.guardar(MR.conVez(x, Object.assign({}, x.veces.find((v) => v.id === id), { nota: 9.5, comentario: "Millor que la primera vegada, al cinema" }))); }, idDel2023); await quiet(p);
  f = await fitxa(p, "Pel·lícula de prova");

  /* treure'n una, i desfer-ho */
  const idAvui = f.veces.find((v) => v.fecha === avui()).id;
  await p.click("[data-vez='" + idAvui + "'] [data-accion='quitar-vez']");
  await esperaVegades("Pel·lícula de prova", 2);
  await p.waitForSelector(".aviso:has-text(\"Treta de l'historial\")");
  await p.waitForFunction(() => document.querySelector(".ficha-nota .cifra").textContent.indexOf("9,5") === 0);
  ok("treure la d'avui: la fitxa torna a ensenyar la nota anterior (9,5)", (await xifra()) === "9,5 /10" && (await historial()).length === 3);
  await p.click(".aviso button:has-text('Desfés')");
  await esperaVegades("Pel·lícula de prova", 3);
  await p.waitForFunction(() => document.querySelector(".ficha-nota .cifra").textContent.indexOf("6") === 0);
  f = await fitxa(p, "Pel·lícula de prova");
  ok("«Desfés» la torna a posar tal com era", f.veces.some((v) => v.id === idAvui && v.nota === 6 && v.fecha === avui()) && (await historial()).length === 4);

  /* tancar amb una repetició a mig escriure: pregunta abans */
  await p.click("[data-accion='repetir']");
  await p.waitForSelector("[data-vez-form]");
  await p.fill("#vez-comentario", "A mig escriure");
  await p.click(".hoja-cab button[aria-label='Tanca']");
  await p.waitForSelector(".dialogo");
  ok("tancar la fitxa amb una repetició a mig escriure: pregunta abans de perdre-la", (await p.textContent(".dialogo")).includes("Vols descartar el que has escrit?"));
  await p.click(".dialogo .boton.secundario");
  await p.waitForFunction(() => !document.querySelector(".dialogo"));
  ok("«Continua editant»: tot segueix allà", (await p.inputValue("#vez-comentario")) === "A mig escriure");
  await p.keyboard.press("Escape");
  await p.waitForSelector(".dialogo");
  ok("la tecla Esc també pregunta", (await p.textContent(".dialogo")).includes("Vols descartar el que has escrit?"));
  await p.click(".dialogo .boton.secundario");
  await p.waitForFunction(() => !document.querySelector(".dialogo"));
  await p.click("[data-accion='cancelar-vez']");
  await p.waitForFunction(() => !document.querySelector("[data-vez-form]"));
  ok("«Cancel·la» tanca el formulari sense afegir res", (await fitxa(p, "Pel·lícula de prova")).veces.length === 3 && (await p.locator(".hoja .ficha-cabeza").count()) === 1);

  /* tocar una dada de la fitxa obre el formulari en aquella dada */
  const tocables = await p.evaluate(() => Array.from(document.querySelectorAll(".hoja [data-corrige]")).map((e) => e.dataset.corrige).filter((x) => !x.startsWith("vez")));
  ok("el títol, la data i l'opinió es corregeixen tocant-los; la nota, no, que aquí és la de l'última vegada", ["f-titulo", "f-fin", "f-opinion"].every((x) => tocables.includes(x)) && !tocables.includes("f-nota"), tocables.join());
  for (const x of tocables) {
    await p.locator(".hoja [data-corrige='" + x + "']").click({ position: { x: 5, y: 5 } }); await p.waitForSelector("#f-titulo");
    ok("en tocar-la s'obre allà: " + x, (await enDada()) === x, await enDada());
    await p.click(".hoja .boton.secundario:text-is('Cancel·la')"); await p.waitForSelector(".hoja .ficha-cabeza");
  }

  /* editar la fitxa no toca l'historial */
  await p.click("[data-accion='editar']");
  await p.waitForSelector("#f-titulo");
  await obrirDetalls();
  await p.fill("#f-opinion", "La primera opinió, retocada");
  await p.click("[data-guardar]"); await tancat(p);
  await p.waitForSelector(".hoja .ficha-cabeza");
  f = await fitxa(p, "Pel·lícula de prova");
  ok("editar la fitxa conserva les repeticions", f.opinion === "La primera opinió, retocada" && f.veces.length === 3 && f.nota === 7, JSON.stringify(f.veces));
  ok("i una còpia de seguretat les porta (importar-la les recupera)", await p.evaluate(() => {
    const x = MR.store.activas().find((y) => y.titulo === "Pel·lícula de prova");
    const tornada = MR.sanearFicha(JSON.parse(JSON.stringify(x)));
    return JSON.stringify(tornada.veces) === JSON.stringify(x.veces) && MR.sanearFicha(Object.assign(JSON.parse(JSON.stringify(x)), { veces: [{ fecha: "no és una data", nota: 99, comentario: 7 }, "res"] })).veces.length === 1;
  }));
  await tancar();

  /* a les llistes: la targeta porta l'última nota, i ordenar i filtrar per nota la fan servir */
  await anar(p, "peliculas");
  await p.waitForSelector(".rejilla .tarjeta");
  ok("la targeta ensenya l'última nota (6), no la de la primera vegada", net(await p.textContent(".rejilla .tarjeta[aria-label^='Pel·lícula de prova'] .nota")) === "6" && (await p.getAttribute(".rejilla .tarjeta[aria-label^='Pel·lícula de prova']", "aria-label")).includes("nota 6"));
  if (!(await p.locator("#fl-nota").count())) await p.click("[data-filtros]");
  await p.selectOption("#fl-nota", "7"); await p.waitForTimeout(200);
  ok("el filtre «nota ≥ 7» ja no la troba (ara té un 6)", (await p.locator(".rejilla .tarjeta[aria-label^='Pel·lícula de prova']").count()) === 0 && (await p.locator(".rejilla .tarjeta[aria-label^='Una altra pel·lícula']").count()) === 1);
  await p.selectOption("#fl-nota", "");
  /* les dates: compta l'última vegada, i l'any de cada vegada serveix per filtrar */
  const avuiEscrit = await p.evaluate(() => MR.fmtFecha(MR.hoy()));
  const ordre = await p.evaluate(() => Array.from(document.querySelectorAll(".rejilla .tarjeta")).map((x) => x.getAttribute("aria-label").split(",")[0]));
  ok("la targeta porta la data de l'última vegada, i en ordenar per data passa al davant de la del 2022", (await p.textContent(".rejilla .tarjeta[aria-label^='Pel·lícula de prova'] .fecha")) === avuiEscrit
    && ordre.indexOf("Pel·lícula de prova") < ordre.indexOf("Una altra pel·lícula"), ordre.join(" | "));
  const anys = await p.evaluate(() => Array.from(document.querySelectorAll("#fl-anio option")).map((o) => o.value).filter(Boolean));
  ok("el filtre d'any ofereix també els anys de les repeticions", ["2020", "2021", "2022", "2023", avui().slice(0, 4)].every((a) => anys.indexOf(a) >= 0), anys.join(" "));
  await p.selectOption("#fl-anio", "2023"); await p.waitForTimeout(200);
  ok("filtrar pel 2023 troba la pel·lícula que es va tornar a veure aquell any", (await p.locator(".rejilla .tarjeta").count()) === 1 && (await p.locator(".rejilla .tarjeta[aria-label^='Pel·lícula de prova']").count()) === 1);
  await p.selectOption("#fl-anio", "2020"); await p.waitForTimeout(200);
  ok("i pel 2020, l'any de la primera vegada, també", (await p.locator(".rejilla .tarjeta[aria-label^='Pel·lícula de prova']").count()) === 1);
  await p.selectOption("#fl-anio", ""); await p.waitForTimeout(150);
  const cercador = mobil ? "#buscar-lista" : "#buscar-global";
  await p.fill(cercador, "al cinema"); await p.waitForTimeout(250);
  ok("la cerca també troba el comentari d'una repetició", (await p.locator(".rejilla .tarjeta").count()) === 1 && (await p.locator(".rejilla .tarjeta[aria-label^='Pel·lícula de prova']").count()) === 1);
  await p.fill(cercador, ""); await p.waitForTimeout(150);

  /* ================= el títol ja existeix ================= */
  const quantes = () => p.evaluate(() => MR.store.activas().length);
  const total = await quantes();
  await afegir();
  await p.click(".cat-opcion.c2");
  await p.fill("#f-titulo", "pel·licula  DE prova");
  await p.waitForSelector("[data-duplicado]");
  let avis = net(await p.textContent("[data-duplicado]"));
  ok("en escriure un títol que ja hi és (encara que canviïn majúscules o accents): avís amb la fitxa que ja tinc", (await p.getAttribute("[data-duplicado]", "data-duplicado")) === idPeli && avis.includes("Ja tens «Pel·lícula de prova» (") && avis.includes("nota 6")
    && avis.includes("És una altra cosa? Continua") && await p.evaluate(() => document.querySelector("[data-duplicado]").getBoundingClientRect().height < 190), avis);
  ok("ofereix afegir una repetició o obrir la fitxa", net(await p.textContent("[data-accion='duplicado-repetir']")) === "Afegeix una repetició" && net(await p.textContent("[data-accion='duplicado-abrir']")) === "Obre la seva fitxa");
  await p.fill("#f-titulo", "pel·liculadeprova"); await p.waitForTimeout(250);
  ok("també si l'escric tot junt: és el mateix títol escrit d'una altra manera", (await p.locator("[data-duplicado]").count()) === 1 && (await p.getAttribute("[data-duplicado]", "data-duplicado")) === idPeli);
  await p.fill("#f-titulo", "pel·licula de prov"); await p.waitForTimeout(250);
  ok("i a mig escriure encara no avisa", (await p.locator("[data-duplicado]").count()) === 0);
  await p.fill("#f-titulo", "pel·licula  DE prova"); await p.waitForSelector("[data-duplicado]");
  await p.click(".cat-opcion.c3");
  ok("en una altra categoria no és cap repetició: l'avís desapareix", (await p.locator("[data-duplicado]").count()) === 0);
  await p.click(".cat-opcion.c2");
  await p.waitForSelector("[data-duplicado]");
  await posaRang(p, "#f-nota", 8);
  await obrirDetalls();
  await p.fill("#f-opinion", "Tercera vegada, amb la família");
  await p.evaluate(() => document.querySelector("[data-duplicado]").scrollIntoView({ block: "center" })); await p.waitForTimeout(200);
  await c.captura(p, "fase2-" + nom + "-07-titol-repetit");
  ok("sense desbordaments amb l'avís", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.click("[data-accion='duplicado-repetir']");
  await p.waitForSelector(".hoja .ficha-cabeza");
  await p.waitForSelector("[data-vez-form]");
  ok("«Afegeix una repetició»: obre la fitxa que ja tenia amb la repetició començada (data, nota i opinió escrites)", (await p.textContent(".hoja .ficha-cabeza h3, .hoja .ficha-cabeza h2, .hoja .ficha-cabeza")).includes("Pel·lícula de prova") && (await p.locator("#f-titulo").count()) === 0
    && (await p.inputValue("#vez-comentario")) === "Tercera vegada, amb la família" && net(await p.textContent("[data-vez-form] .nota-cifra")) === "8" && (await p.inputValue("#vez-fecha")) === avui());
  ok("no s'ha creat cap fitxa ni queda cap esborrany", (await quantes()) === total && (await p.evaluate(() => localStorage.getItem("bitacora:borrador"))) === null);
  await p.click(".hoja-cab button[aria-label='Tanca']");
  await p.waitForSelector(".dialogo");
  ok("tancar ara també pregunta: el que venia del formulari no es perd sense voler", (await p.textContent(".dialogo")).includes("Vols descartar el que has escrit?"));
  await p.click(".dialogo .boton.secundario");
  await p.waitForFunction(() => !document.querySelector(".dialogo"));
  await p.click("[data-accion='guardar-vez']");
  await esperaVegades("Pel·lícula de prova", 4);
  await p.waitForFunction(() => !document.querySelector("[data-vez-form]"));
  f = await fitxa(p, "Pel·lícula de prova");
  ok("en desar-la queda a l'historial de la fitxa de sempre", f.veces.some((v) => v.comentario === "Tercera vegada, amb la família" && v.nota === 8 && v.fecha === avui()) && (await quantes()) === total && (await p.textContent("[data-bloque='historial'] h4")) === "Historial · 5 vegades");
  await tancar();

  /* obrir la fitxa en lloc d'afegir-hi res */
  await afegir();
  await p.click(".cat-opcion.c2");
  await p.fill("#f-titulo", "Pel·lícula de prova");
  await p.waitForSelector("[data-duplicado]");
  await p.click("[data-accion='duplicado-abrir']");
  await p.waitForSelector(".hoja .ficha-cabeza");
  ok("«Obre la seva fitxa» (sense haver escrit res més): l'obre directament, sense repetició començada", (await p.locator("[data-vez-form]").count()) === 0 && (await p.locator("#f-titulo").count()) === 0 && (await p.locator(".dialogo").count()) === 0 && (await quantes()) === total);
  await tancar();
  await afegir();
  await p.click(".cat-opcion.c2");
  await p.fill("#f-titulo", "Pel·lícula de prova");
  await obrirDetalls();
  await p.fill("#f-opinion", "Una opinió que no vull perdre");
  await p.click("[data-accion='duplicado-abrir']");
  await p.waitForSelector(".dialogo");
  ok("si ja hi havia una opinió escrita, abans d'obrir l'altra fitxa pregunta", (await p.textContent(".dialogo")).includes("Vols descartar el que has escrit?"));
  await p.click(".dialogo .boton.secundario");
  await p.waitForFunction(() => !document.querySelector(".dialogo"));
  ok("i si dic que no, tot segueix al formulari", (await p.inputValue("#f-opinion")) === "Una opinió que no vull perdre" && (await p.inputValue("#f-titulo")) === "Pel·lícula de prova");
  /* és una altra cosa que es diu igual: es pot desar com a fitxa nova */
  await p.click("[data-guardar]"); await tancat(p);
  ok("si és una altra cosa que es diu igual, es desa com una fitxa nova", (await quantes()) === total + 1 && (await p.evaluate(() => MR.store.activas().filter((x) => x.titulo === "Pel·lícula de prova").length)) === 2);
  await p.waitForFunction(() => !document.querySelector(".hoja"), null, { timeout: 5000 }).catch(() => {});
  if (await p.locator(".hoja").count()) await tancar();
  /* la fitxa que ja hi és no està acabada: només es pot obrir */
  await afegir();
  await p.click(".cat-opcion.c2");
  await p.fill("#f-titulo", "Pel·lícula pendent");
  await p.waitForSelector("[data-duplicado]");
  avis = net(await p.textContent("[data-duplicado]"));
  ok("si la que ja tinc encara no està acabada, ofereix marcar-la com a vista o obrir-la, però no una repetició", (await p.locator("[data-accion='duplicado-repetir']").count()) === 0 && (await p.locator("[data-accion='duplicado-abrir']").count()) === 1 && net(await p.textContent("[data-accion='duplicado-completar']")) === "Marca com a vista" && avis.includes("pendent"), avis);
  await obrirDetalls(); await p.fill("#f-opinion", "M'ha sorprès"); await p.click("[data-accion='duplicado-completar']"); await p.waitForSelector(".hoja-cab h2:text('Pel·lícula pendent')");
  ok("es passa a la que ja hi era, amb el que s'havia escrit", (await p.inputValue("#f-opinion")) === "M'ha sorprès" && (await p.locator("#f-titulo").count()) === 0 && (await p.inputValue("#f-fin")) === avui());
  const abansDe = await quantes(); await p.click("[data-guardar]"); await p.waitForFunction(() => !document.querySelector("[data-guardar]")); await quiet(p);
  const feta = await p.evaluate(() => MR.store.activas().filter((y) => y.titulo === "Pel·lícula pendent").map((y) => y.estado + "/" + y.opinion).join());
  ok("i en desar no se'n crea cap altra", feta === "terminado/M'ha sorprès" && (await quantes()) === abansDe, feta);
  ok("…i es torna on s'era, sense obrir-ne la fitxa", (await p.locator(".hoja").count()) === 0 && /Estat canviat: vista/.test(await p.textContent(".avisos")), net(await p.textContent(".avisos")));
  await p.evaluate(() => { const f = MR.store.activas().find((y) => y.titulo === "Pel·lícula pendent"); return MR.store.guardar(MR.prepararFicha(Object.assign(MR.clonar(f), { estado: "pendiente", opinion: "" }))); }); await quiet(p);
  await afegir(); await p.click(".cat-opcion.c2"); await p.fill("#f-titulo", "Pel·lícula pendent"); await p.waitForSelector("[data-duplicado]");
  await p.fill("#f-titulo", "Pel·lícula pendent 2");
  ok("i en canviar el títol l'avís se'n va", (await p.locator("[data-duplicado]").count()) === 0);
  await p.click(".hoja-cab button[aria-label='Tanca']");
  await p.waitForSelector(".dialogo"); await p.click(".dialogo .boton.peligro");
  await tancat(p);
  /* en editar una fitxa que ja existeix no hi ha avís (encara que n'hi hagi una altra amb el mateix títol) */
  await obrir("peliculas", "Una altra pel·lícula");
  await p.click("[data-accion='editar']");
  await p.waitForSelector("#f-titulo");
  await p.fill("#f-titulo", "Pel·lícula de prova");
  await p.waitForTimeout(200);
  ok("en editar una fitxa no surt l'avís", (await p.locator("[data-duplicado]").count()) === 0);
  await p.click(".hoja-cab button[aria-label='Tanca']");
  await p.waitForSelector(".dialogo"); await p.click(".dialogo .boton.peligro");
  await tancat(p);
  if (await p.locator(".hoja").count()) await tancar();

  await quiet(p);
  ok("cap text sense traduir", (await p.evaluate(() => Array.from(MR.faltan))).length === 0, (await p.evaluate(() => Array.from(MR.faltan).slice(0, 6).join(" | "))));
  ok("sense errors a la consola", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).slice(0, 3).join(" || "));
  await D.ctx.close();
}

/* En castellà (l'idioma d'origen dels textos), amb les mateixes dades: només els textos nous. */
async function enCastella(navegador) {
  console.log("\n== fase 2 · en castellà (mòbil)");
  const D = await c.dispositiu(navegador, c.MOBIL, { idioma: "es" });
  const p = D.pagina;
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.waitForSelector(".carril .tarjeta");
  const textos = await p.evaluate(() => Array.from(document.querySelectorAll(".carril .tarjeta [data-voy]")).map((x) => x.textContent).sort().join(" | "));
  ok("inici en castellà: «Tomo 15», «40 %» i «T3 · Cap. 1», sense cap botó «+1»", textos.includes("Tomo 15") && textos.includes("40 %") && textos.includes("T3 · Cap. 1") && (await p.locator(".carril button:not(.tarjeta)").count()) === 0, textos);
  await p.evaluate(() => { location.hash = "peliculas"; });
  await p.waitForSelector(".rejilla .tarjeta");
  await p.click(".rejilla .tarjeta[aria-label*='nota 8, ']:has-text('Pel·lícula de prova')");
  await p.waitForSelector(".hoja .ficha-cabeza");
  ok("fitxa en castellà: «La he vuelto a ver», «Historial · 5 veces» i «Primera vez»", net(await p.textContent("[data-accion='repetir']")) === "La he vuelto a ver" && (await p.textContent("[data-bloque='historial'] h4")) === "Historial · 5 veces"
    && net(await p.textContent("[data-vez='ficha']")).includes("Primera vez") && net(await p.textContent("[data-nota-de='ultima']")) === "Es la nota de la última vez.", net(await p.textContent("[data-bloque='historial']")).slice(0, 200));
  await c.captura(p, "fase2-mobil-08-castella");
  ok("sense errors a la consola (castellà)", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).slice(0, 3).join(" || "));
  await D.ctx.close();
}

(async () => {
  const navegador = await c.chromium.launch();
  if (c.part(1)) await recorregut(navegador, "ordinador", c.ORDINADOR);
  if (c.part(2)) { await recorregut(navegador, "mobil", c.MOBIL); await enCastella(navegador); }
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
