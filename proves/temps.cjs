/* Fase 3: la línia temporal. A l'ordinador, el gràfic amb un carril per categoria (barres, punts, dates aproximades,
   repeticions, grups amb comptador, la franja dels viatges, el zoom, el desplaçament, el salt a un any i la marca d'avui);
   al mòbil, la llista per mesos. Amb dades inventades i dates relatives a avui, perquè valgui qualsevol dia. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";
const anar = async (p, h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(250); };
const quiet = (p) => p.waitForFunction(() => MR.store.estado.sinSubir === 0 && MR.store.estado.guardando === 0, null, { timeout: 40000 });
const filtreErrors = (e) => !/Failed to load resource/.test(e);
const net = (s) => String(s || "").replace(/\s+/g, " ").trim();
const dos = (n) => (n < 10 ? "0" : "") + n;
const data = (d) => d.getFullYear() + "-" + dos(d.getMonth() + 1) + "-" + dos(d.getDate());
const avui = () => data(new Date());
const fa = (dies) => { const d = new Date(); d.setDate(d.getDate() - dies); return data(d); };
const Y = new Date().getFullYear();
const dia = (f) => { const x = f.split("-"); return Math.round(Date.UTC(+x[0], +(x[1] || 1) - 1, +(x[2] || 1)) / 86400000); };
const prop = (a, b, marge) => Math.abs(a - b) <= (marge === undefined ? 1.5 : marge);

/* Les fitxes de la prova. Tot el que té data concreta cau a l'any passat (o abans), menys el que és d'avui. */
function fitxes() {
  const A = Y - 1, B = Y - 2, C = Y - 3;
  const l = [
    { categoria: "videojuegos", titulo: "Joc llarg", inicio: A + "-02-10", fin: A + "-06-20", nota: 9 },
    { categoria: "videojuegos", titulo: "Joc en curs", estado: "en_curso", inicio: fa(40), det: { horas: 12 } },
    { categoria: "videojuegos", titulo: "Joc d'un any", fin: String(B), nota: 7 },
    { categoria: "videojuegos", titulo: "Joc deixat", estado: "abandonado", inicio: A + "-09-01", fin: A + "-09-20" },
    { categoria: "videojuegos", titulo: "Joc pendent", estado: "pendiente" },
    { categoria: "peliculas", titulo: "Peli u", fin: A + "-03-03", nota: 8 },
    { categoria: "peliculas", titulo: "Peli dos", fin: A + "-03-03", nota: 6 },
    { categoria: "peliculas", titulo: "Peli tres", fin: A + "-03-03" },
    { categoria: "peliculas", titulo: "Peli repetida", fin: B + "-05-10", nota: 7, veces: [{ id: "v1", fecha: A + "-11-02", nota: 9, comentario: "" }] },
    { categoria: "peliculas", titulo: "Peli de viatge", fin: A + "-07-12", nota: 7.5 },
    { categoria: "peliculas", titulo: "Peli d'un mes", fin: A + "-10" },
    { categoria: "peliculas", titulo: "Peli esborrada", fin: A + "-05-05" },
    { categoria: "series", titulo: "Sèrie acabada", inicio: A + "-01-15", fin: A + "-04-01", nota: 8 },
    { categoria: "series", titulo: "Sèrie al dia", estado: "al_dia", inicio: A + "-10-01", det: { voy: { n: 5, u: "capitulo", t: 2 } } },
    { categoria: "series", titulo: "Sèrie de fa anys", inicio: String(C), fin: String(B) },
    { categoria: "libros", titulo: "Llibre d'estiu", inicio: A + "-06-25", fin: A + "-07-20", nota: 8.5 },
    { categoria: "manga", titulo: "Manga en curs", estado: "en_curso", inicio: B + "-01", det: { voy: { n: 120, u: "capitulo" } } },
    { categoria: "comer", titulo: "Restaurant de viatge", fin: A + "-07-11", nota: 9 },
    { categoria: "comer", titulo: "Sopar d'avui", fin: avui() },
    { categoria: "viajes", titulo: "Viatge de prova", inicio: A + "-07-10", fin: A + "-07-16", nota: 9 },
    { categoria: "viajes", titulo: "Viatge d'un mes", fin: B + "-08" },
    { categoria: "viajes", titulo: "Viatge d'un any", fin: String(C) }
  ];
  /* i una colla de sessions de cine de fa tres anys, una cada cinc dies: per als grups i per a la llista llarga */
  const d = new Date(C, 0, 2);
  for (let i = 1; i <= 70; i++) { l.push({ categoria: "peliculas", titulo: "Sessió " + i, fin: data(d) }); d.setDate(d.getDate() + 5); }
  return l;
}

async function sembrar(p) {
  const ids = await p.evaluate(async (llista) => {
    const ids = {};
    for (const d of llista) {
      const base = MR.fichaNueva(d.categoria);
      if (!("fin" in d)) base.fin = null;
      const f = await MR.store.guardar(MR.prepararFicha(Object.assign(base, d)));
      ids[d.titulo] = f.id;
    }
    return ids;
  }, fitxes());
  await p.evaluate((id) => MR.store.aPapelera(id), ids["Peli esborrada"]);
  await quiet(p);
  return ids;
}

/* On és (respecte a la finestra del gràfic) i com és una marca. */
const marca = (p, selector) => p.evaluate((s) => {
  const el = document.querySelector(s), v = document.querySelector(".lt-vista");
  if (!el || !v) return null;
  const r = el.getBoundingClientRect(), R = v.getBoundingClientRect();
  return { x: r.left - R.left + v.scrollLeft, ample: r.width, dalt: r.top - R.top, alt: r.height, classe: el.className, text: el.textContent.replace(/\s+/g, " ").trim(),
    etiqueta: el.getAttribute("aria-label") || "", aLaVista: r.right > R.left && r.left < R.right };
}, selector);
const grafic = (p) => p.evaluate(() => {
  const v = document.querySelector(".lt-vista"), l = document.querySelector(".lt-lienzo");
  return v ? { ample: v.clientWidth, total: l.offsetWidth, alt: l.offsetHeight, esq: v.scrollLeft, zoom: document.querySelector(".lt").dataset.zoom,
    any: document.querySelector("#lt-anio").value } : null;
});
const quieta = async (p) => {   /* espera que el desplaçament (que pot ser suau) s'hagi aturat */
  let abans = -1;
  for (let i = 0; i < 40; i++) {
    const ara = await p.evaluate(() => document.querySelector(".lt-vista").scrollLeft);
    if (ara === abans) return ara;
    abans = ara; await p.waitForTimeout(120);
  }
  return abans;
};

async function ordinador(navegador) {
  console.log("\n== línia temporal · ordinador " + c.ORDINADOR.width + "x" + c.ORDINADOR.height);
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, c.ORDINADOR);
  const p = D.pagina;
  await p.goto(c.WEB);
  await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(() => { MR.faltan = new Set(); });
  const A = Y - 1, B = Y - 2, C = Y - 3;

  /* --- buida --- */
  await p.click(".lateral .nav-item:has-text('Línia temporal')");
  await p.waitForFunction(() => location.hash === "#tiempo" && /temporal/i.test((document.querySelector(".titulo-pagina") || {}).textContent || ""));
  ok("el menú de l'esquerra porta a la línia temporal", (await p.evaluate(() => location.hash)) === "#tiempo" && net(await p.textContent(".titulo-pagina")) === "Línia temporal");
  ok("sense fitxes: explica què s'hi veurà i deixa afegir-ne", (await p.locator(".vacio").count()) === 1 && (await p.locator(".vacio .boton").count()) >= 1 && !(await p.locator(".lt-cuadro").count()));
  await c.captura(p, "temps-ordinador-00-buida");

  const ids = await sembrar(p);
  await p.waitForSelector(".lt-cuadro .lt-marca");
  await p.waitForTimeout(300);

  /* --- carrils --- */
  const carrils = await p.evaluate(() => Array.from(document.querySelectorAll(".lt-nombre[data-carril]")).map((x) => x.dataset.carril + ":" + x.textContent.trim()));
  ok("un carril per categoria amb fitxes, en l'ordre de sempre i amb el nom escrit", carrils.join("|") === "videojuegos:Videojocs|peliculas:Pel·lícules|series:Sèries|libros:Llibres|manga:Manga|comer:Llocs per menjar|viajes:Viatges", carrils.join("|"));
  const alts = await p.evaluate(() => {
    const noms = Array.from(document.querySelectorAll(".lt-nombre[data-carril]")), fons = Array.from(document.querySelectorAll(".lt-carril[data-carril]"));
    return noms.map((n, i) => [Math.round(n.getBoundingClientRect().top), Math.round(fons[i].getBoundingClientRect().top), Math.round(n.getBoundingClientRect().height), Math.round(fons[i].getBoundingClientRect().height)]);
  });
  ok("el nom de cada carril queda a l'alçada del seu carril", alts.every((a) => Math.abs(a[0] - a[1]) <= 1 && Math.abs(a[2] - a[3]) <= 1), JSON.stringify(alts));
  const colors = await p.evaluate(() => Array.from(document.querySelectorAll(".lt-nombre[data-carril] .sello")).map((s) => getComputedStyle(s).backgroundColor));
  ok("cada carril té el seu color", new Set(colors).size === 7, colors.join(" "));

  /* --- per defecte: l'any, amb avui a la vista --- */
  let g = await grafic(p);
  ok("s'obre amb el zoom d'un any", g.zoom === "anio" && prop(g.total / g.ample, ((await p.evaluate(() => { const r = MR.tiempo.rango(MR.tiempo.sucesos(MR.store.activas(), MR.hoy()), MR.hoy()); return r.hasta - r.desde + 1; })) / 366), 0.02), JSON.stringify(g));
  const ppdAny = g.ample / 366;
  const origen = dia(C + "-01-01");
  const x = (f, ppd) => (dia(f) - origen) * ppd;
  let avuiM = await marca(p, ".lt-hoy");
  ok("hi ha una marca al dia d'avui, a la vista i amb el seu rètol", !!avuiM && avuiM.aLaVista && prop(avuiM.x, x(avui(), ppdAny), 2) && /Avui/.test(avuiM.text) && (await p.getAttribute(".lt-hoy", "data-hoy")) === avui(), JSON.stringify(avuiM));
  ok("el selector d'any diu l'any que es mira", g.any === String(Y) || g.any === String(Y - 1), g.any);
  await c.captura(p, "temps-ordinador-01-avui");

  /* el que està en curs: una barra oberta fins avui */
  const enCurs = await marca(p, ".lt-barra[data-suceso='" + ids["Joc en curs"] + "']");
  ok("el que està en curs és una barra que arriba fins avui", !!enCurs && /abierto/.test(enCurs.classe) && prop(enCurs.x, x(fa(40), ppdAny), 2) && prop(enCurs.x + enCurs.ample, x(avui(), ppdAny) + ppdAny, 2), JSON.stringify(enCurs));
  const avuiPunt = await marca(p, ".lt-punto[data-suceso='" + ids["Sopar d'avui"] + "']");
  ok("el sopar d'avui és un punt a sobre de la marca d'avui", !!avuiPunt && Math.abs(avuiPunt.x + avuiPunt.ample / 2 - (x(avui(), ppdAny) + ppdAny / 2)) <= 12, JSON.stringify(avuiPunt));
  const mangaObert = await marca(p, ".lt-barra[data-suceso='" + ids["Manga en curs"] + "']");
  ok("si només se sap el mes que va començar, la barra es veu aproximada", !!mangaObert && /aprox/.test(mangaObert.classe) && /abierto/.test(mangaObert.classe) && /data aproximada/.test(mangaObert.etiqueta), JSON.stringify(mangaObert));

  const unaFila = await p.evaluate(() => new Set(Array.from(document.querySelectorAll(".fichas-cats .ficha-cat")).map((e) => Math.round(e.getBoundingClientRect().top))).size);
  ok("les categories, en una sola fila damunt del gràfic", unaFila === 1, unaFila + " files");

  /* --- salt a un any --- */
  await p.selectOption("#lt-anio", String(A));
  await quieta(p);
  g = await grafic(p);
  ok("el salt a un any deixa l'1 de gener d'aquell any a l'esquerra", prop(g.esq, x(A + "-01-01", ppdAny), 2) && g.any === String(A), JSON.stringify(g));
  ok("a dalt hi diu l'any i, a sota, els mesos", (await p.locator(".lt-bloque-rotulo[data-bloque='" + A + "']").count()) === 1 && (await p.locator(".lt-tic[data-mes='" + A + "-03']").count()) === 1 && net(await p.textContent(".lt-tic[data-mes='" + A + "-03']")).toLowerCase() === "març");

  /* barres: d'inici a fi */
  const llarg = await marca(p, ".lt-barra[data-suceso='" + ids["Joc llarg"] + "']");
  ok("el que dura és una barra de l'inici a la fi", !!llarg && prop(llarg.x, x(A + "-02-10", ppdAny), 1.5) && prop(llarg.ample, (dia(A + "-06-20") - dia(A + "-02-10") + 1) * ppdAny, 1.5) && llarg.text === "Joc llarg", JSON.stringify(llarg));
  ok("la barra diu de quan a quan i la nota a qui no la veu", /Joc llarg, Videojoc, 10 febr\.? \d{4} – 20 juny \d{4}.*nota 9/.test(llarg.etiqueta), llarg.etiqueta);
  const colorBarra = await p.evaluate((id) => getComputedStyle(document.querySelector(".lt-barra[data-suceso='" + id + "']")).backgroundColor, ids["Joc llarg"]);
  ok("la barra té el color de la seva categoria i és al seu carril", colorBarra === colors[0] && await p.evaluate((id) => {
    const b = document.querySelector(".lt-barra[data-suceso='" + id + "']").getBoundingClientRect(), k = document.querySelector(".lt-carril[data-carril='videojuegos']").getBoundingClientRect();
    return b.top >= k.top && b.bottom <= k.bottom;
  }, ids["Joc llarg"]), colorBarra);
  const serie = await marca(p, ".lt-barra[data-suceso='" + ids["Sèrie acabada"] + "']");
  ok("la sèrie acabada també és una barra, al carril de les sèries", !!serie && prop(serie.ample, (dia(A + "-04-01") - dia(A + "-01-15") + 1) * ppdAny, 1.5));
  const deixat = await marca(p, ".lt-barra[data-suceso='" + ids["Joc deixat"] + "']");
  ok("el que s'ha deixat a mitges hi surt, i ho diu", !!deixat && /deixat a mitges|abandonat/i.test(deixat.etiqueta), deixat && deixat.etiqueta);

  /* punts i grups */
  const grup = await marca(p, ".lt-grupo[data-grupo='3']");
  ok("tres pel·lícules del mateix dia fan un sol punt amb el comptador", !!grup && grup.text === "3" && prop(grup.x + grup.ample / 2, x(A + "-03-03", ppdAny), 12) && /3 fitxes, Pel·lícules/.test(grup.etiqueta), JSON.stringify(grup));
  ok("les agrupades no surten, a més, cadascuna pel seu compte", (await p.locator(".lt-punto[data-suceso='" + ids["Peli u"] + "']").count()) === 0);
  const sola = await marca(p, ".lt-punto[data-suceso='" + ids["Peli de viatge"] + "']");
  ok("una pel·lícula d'un dia és un punt al seu dia", !!sola && prop(sola.x + sola.ample / 2, x(A + "-07-12", ppdAny) + ppdAny / 2, 9) && sola.ample >= 20, JSON.stringify(sola));
  const idVez = await p.evaluate((id) => MR.store.ficha(id).veces[0].id, ids["Peli repetida"]);
  const repe = await marca(p, ".lt-punto.repe[data-suceso='" + ids["Peli repetida"] + ":" + idVez + "']");
  ok("una repetició surt al seu dia, amb una marca diferent", !!repe && prop(repe.x + repe.ample / 2, x(A + "-11-02", ppdAny) + ppdAny / 2, 9) && /repetició/.test(repe.etiqueta) && /nota 9/.test(repe.etiqueta), JSON.stringify(repe));

  /* dates aproximades */
  const mes = await marca(p, ".lt-periodo[data-periodo='" + A + "-10']");
  ok("si només se sap el mes, ocupa tot aquell mes amb un estil diferent (vora de ratlles)", !!mes && prop(mes.x, x(A + "-10-01", ppdAny), 1.5) && prop(mes.ample, 31 * ppdAny, 1.5) && (await p.locator(".lt-fuera", { hasText: "Peli d'un mes" }).count()) === 1 && /data aproximada/.test(mes.etiqueta)
    && (await p.evaluate(() => getComputedStyle(document.querySelector(".lt-periodo")).borderTopStyle)) === "dashed", JSON.stringify(mes));

  /* la franja del viatge */
  const viatge = await marca(p, ".lt-viaje[data-viaje='" + ids["Viatge de prova"] + "']");
  const barraViatge = await marca(p, ".lt-barra[data-suceso='" + ids["Viatge de prova"] + "']");
  const zona = await p.evaluate(() => {
    const ks = Array.from(document.querySelectorAll(".lt-carril[data-carril]")), v = document.querySelector(".lt-vista").getBoundingClientRect();
    return { dalt: ks[0].getBoundingClientRect().top - v.top, baix: ks[ks.length - 1].getBoundingClientRect().bottom - v.top };
  });
  ok("el viatge és una barra al seu carril i, a més, una franja de fons que creua tots els carrils", !!viatge && !!barraViatge && prop(viatge.x, barraViatge.x, 1) && prop(viatge.ample, 7 * ppdAny, 1.5)
    && prop(viatge.dalt, zona.dalt, 1.5) && prop(viatge.dalt + viatge.alt, zona.baix, 1.5), JSON.stringify([viatge, zona]));
  const sopar = await marca(p, ".lt-punto[data-suceso='" + ids["Restaurant de viatge"] + "']");
  ok("el que vaig menjar i veure durant el viatge cau dins de la franja", !!sopar && sopar.x + sopar.ample / 2 >= viatge.x - 6 && sopar.x + sopar.ample / 2 <= viatge.x + viatge.ample + 6
    && sola.x + sola.ample / 2 >= viatge.x - 6 && sola.x + sola.ample / 2 <= viatge.x + viatge.ample + 6, JSON.stringify([sopar, sola, viatge]));
  ok("la franja no tapa res: no rep els clics", (await p.evaluate(() => getComputedStyle(document.querySelector(".lt-viaje")).pointerEvents)) === "none");

  /* el que no hi ha de sortir */
  ok("el que està pendent o esborrat no hi surt", (await p.evaluate((l) => l.every((id) => !document.querySelector("[data-suceso^='" + id + "']")), [ids["Joc pendent"], ids["Peli esborrada"]])));
  await c.captura(p, "temps-ordinador-02-any-passat");

  /* --- el resum en passar-hi el ratolí --- */
  await p.hover(".lt-barra[data-suceso='" + ids["Joc llarg"] + "']");
  await p.waitForSelector(".lt-resumen");
  let resum = net(await p.textContent(".lt-resumen"));
  ok("en passar el ratolí: portada, títol, dates i nota", /Joc llarg/.test(resum) && /10 febr\.? \d{4} – 20 juny \d{4}/.test(resum) && /9/.test(await p.textContent(".lt-resumen .nota")) && (await p.locator(".lt-resumen .portada").count()) === 1, resum);
  const caixa = await p.evaluate(() => { const r = document.querySelector(".lt-resumen").getBoundingClientRect(); return { e: r.left, d: r.right, w: innerWidth, dalt: r.top, baix: r.bottom, h: innerHeight }; });
  ok("el resum cap dins de la pantalla", caixa.e >= 0 && caixa.d <= caixa.w && caixa.dalt >= 0, JSON.stringify(caixa));
  await c.captura(p, "temps-ordinador-03-resum");
  await p.hover(".lt-punto[data-suceso='" + ids["Peli de viatge"] + "']");
  await p.waitForFunction(() => /Peli de viatge/.test((document.querySelector(".lt-resumen") || {}).textContent || ""));
  resum = net(await p.textContent(".lt-resumen"));
  ok("el resum d'una cosa feta durant un viatge diu quin viatge", /Durant el viatge: Viatge de prova/.test(resum) && /7,5/.test(resum), resum);
  await p.hover(".lt-periodo[data-periodo='" + A + "-10']");
  await p.waitForFunction(() => /Peli d'un mes/.test((document.querySelector(".lt-resumen") || {}).textContent || ""));
  resum = net(await p.textContent(".lt-resumen"));
  ok("el resum d'una data aproximada ho avisa", /Data aproximada/.test(resum) && /oct\.? \d{4}/.test(resum) && /Sense nota/.test(resum), resum);
  await p.hover(".lt-grupo[data-grupo='3']");
  await p.waitForFunction(() => /3 fitxes/.test((document.querySelector(".lt-resumen") || {}).textContent || ""));
  ok("el resum d'un grup diu quantes són i quines", /Peli (u|dos|tres)/.test(await p.textContent(".lt-resumen")));
  await p.mouse.move(5, 5);
  await p.waitForFunction(() => !document.querySelector(".lt-resumen"));
  ok("en apartar el ratolí, el resum se'n va", true);

  /* --- el grup es desplega --- */
  await p.click(".lt-grupo[data-grupo='3']");
  await p.waitForSelector(".lt-lista");
  const dins = await p.evaluate(() => Array.from(document.querySelectorAll(".lt-lista .lt-item .fila-titulo")).map((x) => x.textContent));
  ok("en prémer el grup es desplega la llista de les seves fitxes", dins.slice().sort().join("|") === "Peli dos|Peli tres|Peli u" && (await p.getAttribute(".lt-grupo[data-grupo='3']", "aria-expanded")) === "true", dins.join("|"));
  await c.captura(p, "temps-ordinador-04-grup");
  await p.keyboard.press("Escape");
  await p.waitForFunction(() => !document.querySelector(".lt-lista"));
  ok("amb Escape es tanca", true);
  await p.click(".lt-grupo[data-grupo='3']");
  await p.waitForSelector(".lt-lista");
  await p.click(".lt-lista .lt-item:has-text('Peli dos')");
  await p.waitForSelector(".hoja .ficha-cabeza");
  ok("des de la llista del grup s'obre la fitxa", /Peli dos/.test(await p.textContent(".hoja")) && !(await p.locator(".lt-lista").count()));
  await p.click(".hoja-cab button[aria-label='Tanca']");
  await p.waitForFunction(() => !document.querySelector(".hoja"));

  /* --- en prémer, la fitxa --- */
  await p.click(".lt-barra[data-suceso='" + ids["Joc llarg"] + "']");
  await p.waitForSelector(".hoja .ficha-cabeza");
  ok("en prémer una barra s'obre la seva fitxa", /Joc llarg/.test(await p.textContent(".hoja")));
  await p.click(".hoja-cab button[aria-label='Tanca']");
  await p.waitForFunction(() => !document.querySelector(".hoja"));
  g = await grafic(p);
  ok("en tancar la fitxa, la línia segueix on era", prop(g.esq, x(A + "-01-01", ppdAny), 2) && g.zoom === "anio", JSON.stringify(g));
  await p.focus(".lt-punto[data-suceso='" + ids["Restaurant de viatge"] + "']");
  await p.waitForSelector(".lt-resumen");
  ok("amb el teclat també surt el resum", /Restaurant de viatge/.test(await p.textContent(".lt-resumen")));
  await p.keyboard.press("Enter");
  await p.waitForSelector(".hoja .ficha-cabeza");
  ok("i amb Retorn s'obre la fitxa", /Restaurant de viatge/.test(await p.textContent(".hoja")));
  await p.click(".hoja-cab button[aria-label='Tanca']");
  await p.waitForFunction(() => !document.querySelector(".hoja"));

  /* --- endavant i enrere --- */
  let abans = await quieta(p);
  await p.click("[data-accion='antes']");
  let ara = await quieta(p);
  ok("la fletxa d'enrere porta a abans", ara < abans - g.ample * 0.5 && (await grafic(p)).any === String(B), abans + " → " + ara);
  await p.click("[data-accion='despues']");
  await p.click("[data-accion='despues']");
  let despres = await quieta(p);
  ok("i la d'endavant, a després", despres > ara + g.ample, ara + " → " + despres);
  /* arrossegant amb el ratolí */
  /* (s'agafa per la tira de baix, on no hi ha cap marca ni la barra de desplaçament) */
  const caixaVista = await p.evaluate(() => { const v = document.querySelector(".lt-vista"), r = v.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: v.clientHeight }; });
  await p.mouse.move(caixaVista.x + 400, caixaVista.y + caixaVista.h - 12);
  await p.mouse.down(); await p.mouse.move(caixaVista.x + 600, caixaVista.y + caixaVista.h - 12, { steps: 5 }); await p.mouse.up();
  const arrossegat = await quieta(p);
  ok("també es pot arrossegar amb el ratolí", prop(arrossegat, despres - 200, 3), despres + " → " + arrossegat);
  /* (i agafar la barra de desplaçament de sota no és arrossegar el gràfic: aniria al revés) */
  const barra = await p.evaluate(() => { const v = document.querySelector(".lt-vista"); return v.offsetHeight - v.clientHeight; });
  if (barra >= 4) {
    await p.mouse.move(caixaVista.x + 300, caixaVista.y + caixaVista.h + barra / 2);
    await p.mouse.down();
    const agafat = await p.evaluate(() => document.querySelector(".lt-vista").classList.contains("arrastrando"));
    await p.mouse.up();
    ok("la barra de desplaçament de sota es mou sola, sense el nostre arrossegament", !agafat);
  }
  await p.click("[data-accion='hoy']");
  await quieta(p);
  avuiM = await marca(p, ".lt-hoy");
  ok("«Avui» torna a deixar el dia d'avui a la vista", avuiM.aLaVista && (await grafic(p)).any === String(Y), JSON.stringify(avuiM));

  await p.focus("#lt-anio"); await p.keyboard.press("Tab"); await p.keyboard.press("Tab");
  ok("amb el teclat s'arriba a les fitxes sense passar per tots els mesos", await p.evaluate(() => !!document.activeElement.closest(".lt-carril, .lt-lienzo") && !document.activeElement.closest(".lt-tic")), await p.evaluate(() => document.activeElement.className));

  { let vist = ""; for (let i = 0; i < 12 && !vist; i++) { await p.keyboard.press("Tab"); await p.waitForTimeout(120); vist = await p.evaluate(() => { const e = document.activeElement, s = getComputedStyle(e); return e.matches(".lt-barra.abierto") ? [s.outlineStyle, s.maskImage, !!document.querySelector(".lt-resumen")].join() : ""; }); }
    ok("una barra en curs triada amb el teclat té la vora sencera i el seu resum, encara que el gràfic es mogui", vist === "solid,none,true", vist); }

  /* --- zoom: tot --- */
  await p.click("[data-zoom='todo']");
  await p.waitForFunction(() => document.querySelector(".lt").dataset.zoom === "todo");
  await p.waitForTimeout(200);
  g = await grafic(p);
  const ppdTot = g.ample / (dia(Y + "-12-31") - origen + 1);
  ok("«Tot» ensenya tota la història sense haver de desplaçar-se", prop(g.total, g.ample, 1) && (await p.evaluate(() => { const v = document.querySelector(".lt-vista"); return v.scrollWidth <= v.clientWidth + 1; })), JSON.stringify(g));
  ok("un viatge d'una setmana no hi pinta franja (seria una ratlla), però segueix al seu carril", (await p.locator(".lt-viaje[data-viaje='" + ids["Viatge de prova"] + "']").count()) === (7 * ppdTot >= 3 ? 1 : 0)
    && (await p.evaluate(() => Array.from(document.querySelectorAll(".lt-viaje")).every((e) => e.getBoundingClientRect().width >= 2.9))) && !!(await marca(p, ".lt-barra[data-suceso='" + ids["Viatge de prova"] + "']")), String(7 * ppdTot));
  const anys = await p.evaluate(() => Array.from(document.querySelectorAll(".lt-bloque-rotulo[data-anio]")).map((b) => b.dataset.anio));
  ok("amb tots els anys retolats", anys.join(",") === [C, B, A, Y].join(","), anys.join(","));
  const retolAvui = await p.evaluate(() => { const r = document.querySelector(".lt-hoy span").getBoundingClientRect(), v = document.querySelector(".lt-vista").getBoundingClientRect(); return { e: r.left - v.left, d: v.right - r.right }; });
  ok("el rètol d'«Avui» es veu sencer encara que avui sigui a tocar de la vora", retolAvui.e >= 0 && retolAvui.d >= 0, JSON.stringify(retolAvui));
  const anyAprox = await marca(p, ".lt-periodo[data-periodo='" + B + "'], .lt-punto.aprox[data-suceso='" + ids["Joc d'un any"] + "']");
  ok("el que només té l'any es posa en aquell any amb l'estil de data aproximada", !!anyAprox && anyAprox.x >= x(B + "-01-01", ppdTot) - 1 && anyAprox.x + anyAprox.ample <= x(A + "-01-01", ppdTot) + 1 && /data aproximada/.test(anyAprox.etiqueta), JSON.stringify(anyAprox));
  const anysSerie = await marca(p, ".lt-barra.aprox[data-suceso='" + ids["Sèrie de fa anys"] + "']");
  ok("una sèrie que va d'un any a un altre (sense dies) és una barra aproximada de dos anys", !!anysSerie && prop(anysSerie.x, 0, 1.5) && prop(anysSerie.ample, (dia(A + "-01-01") - origen) * ppdTot, 2), JSON.stringify(anysSerie));
  const sessions = await p.evaluate(() => Array.from(document.querySelectorAll(".lt-grupo")).reduce((n, b) => n + Number(b.dataset.grupo), 0) + document.querySelectorAll(".lt-punto").length);
  ok("amb molts punts junts, es fan grups i no se'n perd cap (70 sessions + 10 punts més)", (await p.locator(".lt-grupo").count()) >= 5 && sessions === 70 + 10, String(sessions));
  ok("la franja del viatge d'un mes aproximat es veu diferent; la d'un any sencer no es pinta", (await p.locator(".lt-viaje.aprox[data-viaje='" + ids["Viatge d'un mes"] + "']").count()) === 1 && (await p.locator(".lt-viaje[data-viaje='" + ids["Viatge d'un any"] + "']").count()) === 0);
  await c.captura(p, "temps-ordinador-05-tot");
  /* un grup gros es desplega i la llista es pot recórrer */
  await p.locator(".lt-grupo").first().click();
  await p.waitForSelector(".lt-lista");
  const gros = await p.evaluate(() => { const l = document.querySelector(".lt-lista"), r = l.getBoundingClientRect(); return { n: l.querySelectorAll(".lt-item").length, baix: r.bottom, h: innerHeight, e: r.left, d: r.right, w: innerWidth }; });
  ok("un grup gros es desplega dins de la pantalla", gros.n >= 2 && gros.baix <= gros.h && gros.e >= 0 && gros.d <= gros.w, JSON.stringify(gros));
  await p.click(".lt-lista-cab .boton-icono");
  await p.waitForFunction(() => !document.querySelector(".lt-lista"));
  /* prémer un any el deixa en primer pla */
  await p.click(".lt-bloque-rotulo[data-anio='" + A + "']");
  await p.waitForFunction(() => document.querySelector(".lt").dataset.zoom === "anio");
  await quieta(p);
  g = await grafic(p);
  ok("en prémer un any a la vista de tot, s'hi acosta", g.zoom === "anio" && prop(g.esq, x(A + "-01-01", ppdAny), 2), JSON.stringify(g));

  /* --- zoom: mes --- */
  await p.click(".lt-tic[data-mes='" + A + "-07']");
  await p.waitForFunction(() => document.querySelector(".lt").dataset.zoom === "mes");
  await quieta(p);
  g = await grafic(p);
  const ppdMes = Math.max(18, g.ample / 31);
  ok("en prémer un mes, s'hi acosta: el zoom d'un mes amb l'1 a l'esquerra", prop(g.esq, x(A + "-07-01", ppdMes), 2) && net(await p.textContent(".lt-bloque-rotulo[data-bloque='" + A + "-07']")) === "Juliol " + A, JSON.stringify(g));
  const dies = await p.evaluate(() => Array.from(document.querySelectorAll(".lt-eje span.lt-tic")).filter((s) => { const r = s.getBoundingClientRect(), v = document.querySelector(".lt-vista").getBoundingClientRect(); return r.left >= v.left - 1 && r.right <= v.right + 1; }).map((s) => s.textContent));
  ok("amb els dies del mes a l'eix", dies.slice(0, 5).join(",") === "1,2,3,4,5" && dies.length >= 28, dies.join(","));
  const viatgeMes = await marca(p, ".lt-barra[data-suceso='" + ids["Viatge de prova"] + "']");
  const peliMes = await marca(p, ".lt-punto[data-suceso='" + ids["Peli de viatge"] + "']");
  const soparMes = await marca(p, ".lt-punto[data-suceso='" + ids["Restaurant de viatge"] + "']");
  ok("al mes es veu dia per dia: el viatge del 10 al 16, el sopar el dia 11 i la peli el 12", prop(viatgeMes.x, x(A + "-07-10", ppdMes), 1.5) && prop(viatgeMes.ample, 7 * ppdMes, 1.5)
    && prop(soparMes.x + soparMes.ample / 2, x(A + "-07-11", ppdMes) + ppdMes / 2, 9) && prop(peliMes.x + peliMes.ample / 2, x(A + "-07-12", ppdMes) + ppdMes / 2, 9), JSON.stringify([viatgeMes, soparMes, peliMes]));
  const llibreMes = await marca(p, ".lt-barra[data-suceso='" + ids["Llibre d'estiu"] + "']");
  const retol = await p.evaluate((id) => { const r = document.querySelector(".lt-barra[data-suceso='" + id + "'] .lt-rotulo").getBoundingClientRect(), v = document.querySelector(".lt-vista").getBoundingClientRect(); return { e: r.left - v.left, d: r.right - v.left }; }, ids["Llibre d'estiu"]);
  ok("una barra que ve d'abans segueix ensenyant el títol, enganxat a l'esquerra de la finestra", !!llibreMes && llibreMes.text === "Llibre d'estiu" && retol.e >= 0 && retol.e < 30, JSON.stringify(retol));
  await c.captura(p, "temps-ordinador-06-mes");
  await p.click("[data-zoom='mes']");
  await p.selectOption("#lt-anio", String(B));
  await quieta(p);
  g = await grafic(p);
  ok("el salt d'any també val amb el zoom d'un mes", g.zoom === "mes" && prop(g.esq, x(B + "-01-01", ppdMes), 2), JSON.stringify(g));
  await p.click("[data-zoom='anio']");
  await p.waitForFunction(() => document.querySelector(".lt").dataset.zoom === "anio");
  await quieta(p);
  g = await grafic(p);
  ok("en canviar de zoom es queda mirant la mateixa època", g.any === String(B) && Math.abs(g.esq + g.ample / 2 - x(B + "-01-16", ppdAny)) < 12, JSON.stringify(g));

  /* si es mira avui, en acostar-se se segueix mirant avui */
  const veuAvui = () => p.evaluate(() => { const h = document.querySelector(".lt-hoy").getBoundingClientRect(), v = document.querySelector(".lt-vista").getBoundingClientRect(); return h.left >= v.left && h.left <= v.right; });
  await p.click("[data-accion='hoy']"); await quieta(p); await p.click("[data-zoom='mes']"); await quieta(p);
  ok("d'un any a un mes, si es veia avui se segueix veient avui", await veuAvui());
  await p.click("[data-zoom='todo']"); await quieta(p); await p.click("[data-zoom='mes']"); await quieta(p);
  ok("i passant per «Tot», també", await veuAvui());
  await p.click("[data-zoom='anio']"); await quieta(p);

  /* --- filtre de categories --- */
  await p.selectOption("#lt-anio", String(A));
  await quieta(p);
  const visibles = () => p.evaluate(() => Array.from(document.querySelectorAll(".lt-nombre[data-carril]")).map((e) => e.dataset.carril).join(","));
  const marcades = () => p.evaluate(() => Array.from(document.querySelectorAll(".fichas-cats [aria-pressed='true']")).map((e) => e.dataset.listaCat).join(","));
  ok("sense triar res, només «Totes» surt marcada, com a la resta de llistes", (await marcades()) === "todas", await marcades());
  await p.click("[data-lista-cat='videojuegos']");
  await p.waitForFunction(() => document.querySelectorAll(".lt-nombre[data-carril]").length === 1);
  ok("en triar una categoria es queda sola: ni carril ni marques de les altres", (await visibles()) === "videojuegos" && (await marcades()) === "videojuegos" && (await p.locator(".lt-grupo[data-grupo='3']").count()) === 0 && (await p.locator(".lt-viaje").count()) === 0, await visibles());
  ok("i segueix amb el seu color", (await p.evaluate((id) => getComputedStyle(document.querySelector(".lt-barra[data-suceso='" + id + "']")).backgroundColor, ids["Joc llarg"])) === colorBarra);
  await p.click("[data-lista-cat='viajes']");
  await p.waitForFunction(() => document.querySelectorAll(".lt-nombre[data-carril]").length === 2);
  ok("una altra s'hi suma, i amb els viatges torna la franja de fons", (await marcades()) === "videojuegos,viajes" && (await p.locator(".lt-viaje").count()) >= 1, await marcades());
  await anar(p, "inicio"); await anar(p, "tiempo");
  await p.waitForSelector(".lt-cuadro");
  await quieta(p);
  g = await grafic(p);
  ok("en anar a una altra pantalla i tornar, recorda el filtre i on era", (await marcades()) === "videojuegos,viajes" && g.any === String(A) && g.zoom === "anio", JSON.stringify(g));
  await p.click("[data-lista-cat='viajes']"); await p.click("[data-lista-cat='videojuegos']");
  await p.waitForFunction(() => document.querySelectorAll(".lt-nombre[data-carril]").length === 7);
  ok("en treure l'última es tornen a veure totes: el gràfic no queda mai buit", (await marcades()) === "todas");
  for (const k of ["videojuegos", "peliculas", "series", "libros", "manga", "comer", "viajes"]) await p.click("[data-lista-cat='" + k + "']");
  ok("si es trien totes, és «Totes»", (await marcades()) === "todas" && (await p.locator(".lt-nombre[data-carril]").count()) === 7, await marcades());
  await p.click("[data-lista-cat='series']"); await p.click("[data-lista-cat='todas']");
  ok("«Totes» les torna a ensenyar", (await marcades()) === "todas" && (await p.locator(".lt-nombre[data-carril]").count()) === 7 && (await p.locator(".lt-viaje").count()) >= 1);

  /* --- la llegenda i la llista com a alternativa --- */
  const llegenda = net(await p.textContent(".lt-leyenda"));
  ok("hi ha una llegenda que explica les marques", /de principi a fi/.test(llegenda) && /Un dia concret/.test(llegenda) && /Data aproximada/.test(llegenda) && /Durant un viatge/.test(llegenda) && /Repetició/.test(llegenda), llegenda);
  await p.click("[data-vista-tiempo='lista']");
  await p.waitForSelector(".lt-listado");
  ok("a l'ordinador també es pot veure com a llista per mesos", !(await p.locator(".lt-cuadro").count()) && (await p.locator(".lt-anio[data-anio='" + A + "']").count()) === 1);
  await c.captura(p, "temps-ordinador-07-llista");
  await p.click("[data-vista-tiempo='grafico']");
  await p.waitForSelector(".lt-cuadro");

  /* --- una fitxa nova hi apareix sola --- */
  await p.evaluate((f) => MR.store.guardar(MR.prepararFicha(Object.assign(MR.fichaNueva("libros"), { titulo: "Llibre nou", inicio: f[0], fin: f[1] }))), [A + "-08-01", A + "-08-20"]);
  await p.waitForSelector(".lt-barra[aria-label^='Llibre nou']");
  ok("una fitxa acabada de desar surt a la línia sense recarregar", true);

  ok("res no surt de l'amplada de la pantalla", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  ok("no queda cap text sense traduir", (await p.evaluate(() => Array.from(MR.faltan))).length === 0, (await p.evaluate(() => Array.from(MR.faltan).slice(0, 6).join(" | "))));
  ok("cap error a la consola", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).join(" | "));
  await D.ctx.close();

  /* --- fosc --- */
  const F = await c.dispositiu(navegador, c.ORDINADOR, { tema: "dark" });
  await F.pagina.goto(c.WEB);
  await c.entrar(F.pagina, "anna@example.com", CLAU);
  await anar(F.pagina, "tiempo");
  await F.pagina.waitForSelector(".lt-cuadro .lt-marca");
  await F.pagina.selectOption("#lt-anio", String(A));
  await quieta(F.pagina);
  const fosc = await F.pagina.evaluate(() => ({ fons: getComputedStyle(document.querySelector(".lt-cuadro")).backgroundColor, text: getComputedStyle(document.querySelector(".lt-nombre")).color }));
  ok("en mode fosc el gràfic també és fosc", /rgb\((\d+), (\d+), (\d+)\)/.test(fosc.fons) && Number(RegExp.$1) < 60, JSON.stringify(fosc));
  await F.pagina.hover(".lt-barra[aria-label^='Joc llarg']");
  await F.pagina.waitForSelector(".lt-resumen");
  await c.captura(F.pagina, "temps-ordinador-08-fosc");
  ok("cap error a la consola (fosc)", F.errors.filter(filtreErrors).length === 0, F.errors.filter(filtreErrors).join(" | "));
  await F.ctx.close();

  /* --- en castellà --- */
  const E = await c.dispositiu(navegador, c.ORDINADOR, { idioma: "es" });
  await E.pagina.goto(c.WEB);
  await c.entrar(E.pagina, "anna@example.com", CLAU);
  await anar(E.pagina, "tiempo");
  await E.pagina.waitForSelector(".lt-cuadro .lt-marca");
  const es = net(await E.pagina.textContent(".lt-pagina"));
  ok("en castellà: títol, zoom, avui i llegenda", /Línea temporal/.test(es) && /Todo/.test(es) && /Hoy/.test(es) && /Fecha aproximada/.test(es) && /Ir al año/.test(es), es.slice(0, 200));
  await E.ctx.close();
}

async function mobil(navegador) {
  console.log("\n== línia temporal · mòbil " + c.MOBIL.width + "x" + c.MOBIL.height);
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, c.MOBIL);
  const p = D.pagina;
  await p.goto(c.WEB);
  await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(() => { MR.faltan = new Set(); });
  const A = Y - 1, B = Y - 2, C = Y - 3;

  await p.click(".navinf [data-nav='tiempo']");
  await p.waitForFunction(() => location.hash === "#tiempo" && /temporal/i.test((document.querySelector(".titulo-pagina") || {}).textContent || ""));
  ok("la barra de baix porta a la línia temporal", (await p.evaluate(() => location.hash)) === "#tiempo" && (await p.getAttribute(".navinf [data-nav='tiempo']", "aria-current")) === "page");
  ok("sense fitxes: explica què s'hi veurà", (await p.locator(".vacio").count()) === 1);
  const botons = await p.evaluate(() => Array.from(document.querySelectorAll(".navinf button")).map((b) => (b.textContent || b.getAttribute("aria-label")).trim()));
  ok("la barra de baix: Inici, Fitxes, afegir, Línia i Més", botons.join("|") === "Inici|Fitxes|Afegeix una fitxa|Línia|Més" || botons.join("|") === "Inici|Fitxes||Línia|Més", botons.join("|"));
  await c.captura(p, "temps-mobil-00-buida");

  const ids = await sembrar(p);
  await p.waitForSelector(".lt-cuadro .lt-marca");

  /* --- d'entrada, el gràfic, fet per al dit --- */
  ok("al mòbil també surt el gràfic, amb un carril per categoria", (await p.locator(".lt-nombre[data-carril]").count()) === 7 && (await p.locator("[data-lista-tiempo]").count()) === 0);
  const gm = () => p.evaluate(() => {
    const q = document.querySelector(".lt-cuadro").getBoundingClientRect(), v = document.querySelector(".lt-vista").getBoundingClientRect();
    const m = Array.from(document.querySelectorAll(".lt-marca")).map((e) => e.getBoundingClientRect());
    const botons = Array.from(document.querySelectorAll(".lt-herramientas button, .lt-herramientas select, .lt-cab button")).filter((e) => e.offsetWidth).map((e) => e.getBoundingClientRect());
    return { ample: q.width, vista: v.width, alt: Math.min(...m.map((r) => r.height)), talla: Math.min(...m.map((r) => r.width)), fora: botons.filter((r) => r.right > innerWidth - 12 || r.left < 12).length, fila: new Set(botons.map((r) => Math.round((r.top + r.bottom) / 2))).size };
  });
  let m = await gm();
  ok("aprofita l'amplada: els noms dels carrils són només la icona", m.vista > 300 && m.ample <= 390 - 24, JSON.stringify(m));
  /* els noms posats al costat no trepitgen cap marca ni cap altre nom, i no en queda cap de solt */
  const noms = () => p.evaluate(() => {
    const cx = (s) => Array.from(document.querySelectorAll(s)).filter((e) => !e.hidden).map((e) => { const r = e.getBoundingClientRect(); return { t: e.textContent || e.getAttribute("aria-label"), a: r.left, b: r.right, c: r.top + r.height / 2, m: +e.dataset.marca }; });
    const l = cx(".lt-fuera"), tot = l.concat(cx(".lt-marca")), v = document.querySelector(".lt-vista");
    return { n: l.length, xocs: l.flatMap((x) => tot.filter((y) => y !== x && Math.abs(x.c - y.c) < 8 && x.a < y.b - 1 && y.a < x.b - 1).map((y) => x.t + "×" + y.t)), solts: l.filter((x) => x.m <= v.scrollLeft || x.m >= v.scrollLeft + v.clientWidth).map((x) => x.t) };
  });
  for (const z of ["todo", "mes", "anio"]) {
    await p.click("button[data-zoom='" + z + "']"); await p.waitForTimeout(300);
    const n = await noms();
    ok("«" + z + "»: el nom, al costat de les marques petites, sense trepitjar res", (z === "mes" || n.n > 0) && !n.xocs.length && !n.solts.length, JSON.stringify(n));
  }
  /* amb lloc de sobra, un nom no es talla mai: ni els curts ni els de lletres amples */
  const tallats = await p.evaluate(() => ["Dune", "Up", "WWW Mamma", "Els set samurais", "La lliga dels homes extraordinaris"].filter((titulo) => {
    const s = { tipo: "punto", desde: 400, hasta: 400, ficha: { titulo } }, r = MR.tiempo.carril([s], 1, 0, MR.tiempo.MEDIDAS.dedo, 800).marcas[0].rotulo;
    const e = document.createElement("span"); e.className = "lt-fuera"; e.style.width = r.ancho + "px"; e.textContent = titulo; document.querySelector(".lt.dedo").appendChild(e);
    const curt = e.scrollWidth > e.clientWidth; e.remove(); return curt;
  }));
  ok("un nom al costat amb lloc de sobra surt sencer", tallats.length === 0, tallats.join());
  /* a les llistes, les categories sense res no hi ocupen lloc; la que s'està mirant sí que hi és */
  const tira = () => p.evaluate(() => Array.from(document.querySelectorAll(".fichas-cats [data-lista-cat]")).map((e) => [e.dataset.listaCat, +e.querySelector(".cuenta").textContent]));
  const buida = await p.evaluate(() => MR.CATEGORIAS.find((x) => !MR.store.activas().some((f) => f.categoria === x.id)));
  await p.evaluate(() => { location.hash = "fichas"; }); await p.waitForSelector(".fichas-cats [data-lista-cat='todas'][aria-pressed='true']"); await p.waitForTimeout(200);
  ok("a «Fitxes», només les categories que en tenen", !!buida && (await tira()).length === 8 && (await tira()).every((x) => x[1] > 0), JSON.stringify(await tira()));
  await p.evaluate((r) => { location.hash = r; }, buida.ruta); await p.waitForSelector(".fichas-cats [data-lista-cat='" + buida.id + "'][aria-pressed='true']");
  ok("dins d'una de buida, també surt i es pot tornar a les altres", (await tira()).length === 9);
  await p.evaluate(() => { location.hash = "mas"; }); await p.waitForSelector(".lista .fila"); ok("a «Més», cap zero", !(await p.locator(".lista .cuenta").allTextContents()).includes("0"));
  await p.evaluate(() => { location.hash = "tiempo"; }); await p.waitForSelector(".lt-cuadro .lt-marca");
  /* de prop, cap carril guarda lloc per a files que no es fan servir, ni quan es va cap enrere */
  await p.click("button[data-zoom='mes']"); await p.waitForTimeout(500);
  const buits = () => p.evaluate(() => {
    const pint = Array.from(document.querySelectorAll(".lt-marca")).map((e) => e.getBoundingClientRect());
    return Array.from(document.querySelectorAll(".lt-carril[data-carril]")).map((e) => { const r = e.getBoundingClientRect(), files = Math.round((r.height - 10) / 38), us = new Set(pint.filter((m) => m.top >= r.top && m.bottom <= r.bottom).map((m) => Math.floor((m.top - r.top - 5) / 38))); return { c: e.dataset.carril, files, us: us.size }; }).filter((x) => x.files !== Math.max(1, x.us));
  });
  const enrere = [await buits()];
  for (let i = 0; i < 4; i++) { await p.evaluate(() => { document.querySelector(".lt-vista").scrollLeft -= 900; }); await p.waitForTimeout(450); enrere.push(await buits()); }
  ok("«Mes»: cada carril ocupa només les files que fa servir, també en desplaçar-lo", enrere.every((b) => !b.length), JSON.stringify(enrere));
  await p.click("button[data-zoom='anio']"); await p.waitForTimeout(300);
  await p.evaluate(() => { document.querySelector(".lt-vista").scrollLeft -= 130; }); await p.waitForTimeout(200);
  ok("en desplaçar-lo, cap nom no queda solt sense la seva marca", (await noms()).solts.length === 0, JSON.stringify(await noms()));
  await p.click("[data-accion='hoy']"); await p.waitForTimeout(200);
  ok("les marques són prou grans per al dit", m.alt >= 26 && m.talla >= 14, JSON.stringify(m));
  ok("tots els botons hi caben, en dues files comptant la del títol", m.fora === 0 && m.fila === 2, JSON.stringify(m));
  ok("el botó de gràfic o llista arriba al marge, i cap mes surt tallat", await p.evaluate(() => Math.abs(document.querySelector(".lt-cab .conmutador").getBoundingClientRect().right - document.querySelector(".lt-cuadro").getBoundingClientRect().right) < 2 && Array.from(document.querySelectorAll(".lt-tic")).every((e) => e.scrollWidth <= e.clientWidth + 1)));
  ok("la llegenda està plegada", !(await p.locator(".lt-leyenda").isVisible()) && (await p.locator(".lt .explicacion").count()) === 1);
  await p.selectOption("#lt-anio", String(A));
  await p.waitForFunction((a) => document.querySelector("#lt-anio").value === a, String(A));
  await p.waitForTimeout(200);
  await c.captura(p, "temps-mobil-06-grafic");
  await p.locator(".lt-marca[data-suceso='" + ids["Joc llarg"] + "']").tap();
  await p.waitForSelector(".hoja .ficha-cabeza");
  ok("prémer una barra obre la fitxa, sense resums pel mig", /Joc llarg/.test(await p.textContent(".hoja")) && (await p.locator(".lt-resumen").count()) === 0);
  await p.click(".hoja-cab button[aria-label='Tanca']");
  await p.waitForFunction(() => !document.querySelector(".hoja"));
  await p.locator(".lt-grupo").first().tap();
  await p.waitForSelector(".lt-lista");
  const ll = await p.evaluate(() => { const r = document.querySelector(".lt-lista").getBoundingClientRect(); return { e: r.left, d: r.right, n: document.querySelectorAll(".lt-lista .lt-item").length }; });
  ok("prémer un número desplega les que té, sense sortir de la pantalla", ll.e >= 0 && ll.d <= 390 && ll.n >= 2, JSON.stringify(ll));
  await p.click(".lt-lista-cab button");
  await p.locator(".conmutador [data-zoom='todo']").tap();
  await p.waitForSelector(".lt[data-zoom='todo'] .lt-marca");
  m = await gm();
  ok("amb «Tot», les marques segueixen sent grans i no surt res de la pantalla", m.alt >= 26 && m.talla >= 14 && m.fora === 0 && (await c.desbordaments(p)).length === 0, JSON.stringify(m));
  await p.locator(".conmutador [data-zoom='anio']").tap();
  /* --- amb el mòbil tombat, el gràfic és el que més ocupa --- */
  await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(300);
  const tombat = await p.evaluate(() => { const g = document.querySelector(".lt-cuadro").getBoundingClientRect(), n = document.querySelector(".navinf").getBoundingClientRect(), r = (q) => { const b = document.querySelector(q).getBoundingClientRect(); return (b.top + b.bottom) / 2; }; return { baix: Math.round(n.bottom), ample: document.documentElement.scrollWidth, part: (n.top - g.top) / innerHeight, fila: Math.abs(r(".fichas-cats") - r(".lt-cab .conmutador")) }; });
  ok("amb el mòbil tombat, el gràfic ocupa més de la meitat de la pantalla", tombat.part > 0.5 && tombat.part < 0.8 && tombat.fila < 6 && tombat.baix <= 390 && tombat.ample <= 844, JSON.stringify(tombat));
  const ambMarques = () => p.evaluate(() => { const v = document.querySelector(".lt-vista").getBoundingClientRect(); return Array.from(document.querySelectorAll(".lt-bloque-rotulo")).filter((e) => { const r = e.getBoundingClientRect(); return r.right > v.left && r.left < v.right; }).length; });
  const girat = [await ambMarques()]; let tapat = 1;
  for (const w of [700, 932, 1366, 844]) { await p.setViewportSize({ width: w, height: 390 }); await p.waitForTimeout(250); girat.push(await ambMarques()); if (w === 932) tapat = await p.evaluate(() => document.querySelector(".fichas-cats").getBoundingClientRect().right - document.querySelector(".lt-cab .conmutador").getBoundingClientRect().left); }
  ok("en girar o canviar d'amplada, el gràfic no queda mai buit", girat.every((n) => n >= 1), girat.join(","));
  ok("ni les categories tapen el botó de gràfic o llista", tapat <= 0, tapat + " px");
  await c.captura(p, "temps-mobil-07-tombat");
  await p.setViewportSize(c.MOBIL); await p.waitForTimeout(300);

  /* --- i la llista, a un toc --- */
  await p.locator("[data-vista-tiempo='lista']").tap();
  await p.waitForSelector(".lt-listado .lt-item");
  ok("el botó del costat del títol canvia a la llista", (await p.locator(".lt-cuadro").count()) === 0 && (await p.getAttribute("[data-vista-tiempo='lista']", "aria-pressed")) === "true");
  await p.reload();
  await p.waitForSelector(".lt-listado .lt-item");
  ok("en tornar a obrir la web, recorda que es volia la llista", (await p.locator("[data-lista-tiempo]").count()) === 1);
  await p.evaluate(() => { MR.faltan = new Set(); });
  const araMateix = await p.evaluate(() => Array.from(document.querySelectorAll(".lt-anio[data-anio='ahora'] .lt-item")).map((x) => x.textContent.replace(/\s+/g, " ").trim()));
  ok("a dalt, el que està en curs ara mateix, amb des de quan i per on vaig", araMateix.length === 3 && /Joc en curs.*Inici: \d+ \S+ \d{4}.*12 h/.test(araMateix[0]) && araMateix.some((t) => /Sèrie al dia.*T2 · Cap\. 5/.test(t)) && araMateix.some((t) => /Manga en curs.*Inici: gen\.? \d{4}.*Cap\. 120/.test(t) && !/Data aproximada/.test(t)), araMateix.join(" || "));
  const anys = await p.evaluate(() => Array.from(document.querySelectorAll(".lt-anio[data-anio]")).map((s) => s.dataset.anio));
  ok("després, per anys, del més nou al més antic", anys.slice(0, 3).join(",") === ["ahora", Y, A].join(","), anys.join(","));
  const mesos = await p.evaluate((a) => Array.from(document.querySelectorAll(".lt-anio[data-anio='" + a + "'] .lt-mes")).map((s) => s.dataset.mes + "=" + s.querySelector("h3").textContent.trim()), String(A));
  ok("i dins de cada any, per mesos amb el seu nom", mesos.join("|") === [A + "-11=Novembre " + A, A + "-10=Octubre " + A, A + "-09=Setembre " + A, A + "-07=Juliol " + A, A + "-06=Juny " + A, A + "-04=Abril " + A, A + "-03=Març " + A].join("|"), mesos.join("|"));
  const juliol = await p.evaluate((a) => Array.from(document.querySelectorAll(".lt-mes[data-mes='" + a + "-07'] .lt-item")).map((x) => x.textContent.replace(/\s+/g, " ").trim()), String(A));
  ok("dins del mes, del més recent al més antic, amb la data, la nota i el viatge durant el qual va ser", juliol.length === 4 && /Llibre d'estiu.*25 juny \d{4} – 20 jul\.? \d{4}.*8,5/.test(juliol[0]) && /Viatge de prova.*10 jul\.? \d{4} – 16 jul\.? \d{4}/.test(juliol[1])
    && /Peli de viatge.*12 jul\.? \d{4}.*Durant el viatge: Viatge de prova.*7,5/.test(juliol[2]) && /Restaurant de viatge.*Durant el viatge: Viatge de prova/.test(juliol[3]), juliol.join(" || "));
  ok("el viatge mateix no diu que és «durant el viatge»", !/Durant el viatge/.test(juliol[1]));
  const octubre = net(await p.textContent(".lt-mes[data-mes='" + A + "-10']"));
  ok("el que només té mes surt al seu mes, i la data ja diu que és aproximada", /Peli d'un mes.*oct\.? \d{4}/.test(octubre) && !/Data aproximada/.test(octubre), octubre);
  const novembre = net(await p.textContent(".lt-mes[data-mes='" + A + "-11']"));
  ok("la repetició surt al dia que es va repetir, amb la seva nota", /Peli repetida.*2 nov\.? \d{4}.*Repetició.*9/.test(novembre), novembre);
  ok("i la primera vegada, al seu dia, amb la seva", /Peli repetida.*10 maig \d{4}.*7/.test(net(await p.textContent(".lt-mes[data-mes='" + B + "-05']"))) && !/Repetició/.test(await p.textContent(".lt-mes[data-mes='" + B + "-05']")));
  ok("el que està pendent o esborrat no hi surt", !/Joc pendent|Peli esborrada/.test(await p.textContent(".lt-listado")));
  ok("cada fila porta la seva portada i la categoria escrita", (await p.locator(".lt-mes[data-mes='" + A + "-07'] .lt-item .portada").count()) === 4 && /Llibre/.test(juliol[0]) && /Viatge/.test(juliol[1]) && /Pel·lícula/.test(juliol[2]));
  await c.captura(p, "temps-mobil-01-llista");
  await p.evaluate((a) => document.querySelector(".lt-mes[data-mes='" + a + "-07']").scrollIntoView({ block: "start" }), String(A));
  await p.waitForTimeout(200);
  await c.captura(p, "temps-mobil-02-juliol");

  /* --- la llista llarga es va omplint --- */
  const primeres = await p.locator(".lt-listado .lt-item").count();
  ok("la llista llarga no es pinta tota de cop", primeres < 91, String(primeres));
  /* --- salt a un any --- */
  await p.selectOption("#lt-anio", String(C));
  await p.waitForSelector(".lt-anio[data-anio='" + C + "']");
  await p.waitForTimeout(300);
  const salt = await p.evaluate((a) => { const s = document.querySelector(".lt-anio[data-anio='" + a + "']").getBoundingClientRect(), m = document.querySelector(".principal").getBoundingClientRect(); return { dalt: s.top - m.top, titol: document.querySelector(".lt-anio[data-anio='" + a + "'] .lt-anio-titulo").textContent }; }, String(C));
  ok("el salt a un any porta la llista fins a aquell any", Math.abs(salt.dalt) < 40 && salt.titol === String(C), JSON.stringify(salt));
  const filaAny = await p.evaluate((x) => { const s = document.querySelector("#lt-anio").getBoundingClientRect(), t = document.querySelector(".lt-anio[data-anio='" + x + "'] .lt-anio-titulo").getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(document.querySelector(".lt-anio[data-anio='" + x + "'] .lt-anio-titulo")); return { s: [s.top, s.bottom], t: [t.top, t.bottom], lliure: s.left - r.getBoundingClientRect().right }; }, C);
  ok("«Ves a l'any» és a la fila del títol, i hi segueix en baixar", filaAny.s[0] >= filaAny.t[0] - 10 && filaAny.s[1] <= filaAny.t[1] + 10 && filaAny.lliure > 0, JSON.stringify(filaAny));
  const anyNomes = net(await p.textContent(".lt-mes[data-mes='" + B + "']"));
  ok("el que només té l'any va en un grup a part d'aquell any", /Algun moment del/.test(anyNomes) && /Joc d'un any/.test(anyNomes) && /Sèrie de fa anys/.test(anyNomes), anyNomes);
  await p.evaluate(() => { const m = document.querySelector(".principal"); m.scrollTop = m.scrollHeight; });
  await p.waitForFunction(() => document.querySelectorAll(".lt-listado .lt-item").length >= 91, null, { timeout: 8000 }).catch(() => {});
  for (let i = 0; i < 4 && (await p.locator(".lt-listado .lt-item").count()) < 91; i++) { await p.evaluate(() => { const m = document.querySelector(".principal"); m.scrollTop = m.scrollHeight; }); await p.waitForTimeout(400); }
  const totes = await p.locator(".lt-listado .lt-item").count();
  ok("en arribar a baix hi són totes (70 sessions, 20 fitxes més i la repetició)", totes === 91, String(totes));
  await c.captura(p, "temps-mobil-03-any");

  /* --- en prémer, la fitxa --- */
  await p.selectOption("#lt-anio", String(A));
  await p.waitForTimeout(300);
  await p.click(".lt-mes[data-mes='" + A + "-07'] .lt-item:has-text('Peli de viatge')");
  await p.waitForSelector(".hoja .ficha-cabeza");
  ok("en prémer una fila s'obre la fitxa", /Peli de viatge/.test(await p.textContent(".hoja")));
  await p.click(".hoja-cab button[aria-label='Tanca']");
  await p.waitForFunction(() => !document.querySelector(".hoja"));

  /* --- filtre --- */
  await p.evaluate(() => { document.querySelector(".principal").scrollTop = 0; });
  await p.click("[data-lista-cat='videojuegos']"); await p.click("[data-lista-cat='libros']");
  await p.waitForFunction(() => !/Peli de viatge/.test(document.querySelector(".lt-listado").textContent));
  ok("el filtre de categories també val a la llista", !/Sessió|Peli u/.test(await p.textContent(".lt-listado")) && /Joc llarg|Llibre d'estiu/.test(await p.textContent(".lt-listado")));
  await p.click("[data-lista-cat='todas']");
  await p.waitForFunction(() => /Peli de viatge/.test(document.querySelector(".lt-listado").textContent));

  ok("res no surt de l'amplada de la pantalla", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));

  /* --- «Més» --- */
  await p.click(".navinf [data-nav='mas']");
  await p.waitForSelector("[data-ir='pendientes']");
  const mes = net(await p.textContent(".pagina"));
  ok("«Més» recull Pendents (amb quants n'hi ha), Configuració i Paperera", /Pendents/.test(mes) && /Configuració/.test(mes) && /Paperera/.test(mes) && net(await p.textContent("[data-ir='pendientes'] .cuenta")) === "1", mes);
  await c.captura(p, "temps-mobil-04-mes");
  await p.click("[data-ir='pendientes']");
  await p.waitForFunction(() => location.hash === "#pendientes" && /Joc pendent/.test(document.querySelector(".principal").textContent));
  ok("des de «Més» s'arriba als pendents, i «Més» segueix marcat", /Joc pendent/.test(await p.textContent(".principal")) && (await p.getAttribute(".navinf [data-nav='mas']", "aria-current")) === "page");
  await p.click(".navinf [data-nav='mas']");
  await p.click("[data-ir='ajustes']");
  await p.waitForFunction(() => location.hash === "#ajustes" && !document.querySelector("[data-ir]"));
  ok("i a la configuració", (await p.locator(".titulo-pagina").count()) === 1);
  await p.click(".navinf [data-nav='mas']");
  await p.click("[data-ir='papelera']");
  await p.waitForFunction(() => location.hash === "#papelera" && /Peli esborrada/.test(document.querySelector(".principal").textContent));
  ok("i a la paperera, on hi ha l'esborrada", /Peli esborrada/.test(await p.textContent(".principal")));
  ok("res no surt de l'amplada de la pantalla («Més»)", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));

  ok("no queda cap text sense traduir", (await p.evaluate(() => Array.from(MR.faltan))).length === 0, (await p.evaluate(() => Array.from(MR.faltan).slice(0, 6).join(" | "))));
  ok("cap error a la consola", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).join(" | "));
  await D.ctx.close();

  /* --- fosc --- */
  const F = await c.dispositiu(navegador, c.MOBIL, { tema: "dark" });
  await F.pagina.goto(c.WEB);
  await c.entrar(F.pagina, "anna@example.com", CLAU);
  await anar(F.pagina, "tiempo");
  await F.pagina.waitForSelector(".lt-cuadro .lt-marca");
  await F.pagina.selectOption("#lt-anio", String(A));
  await F.pagina.waitForTimeout(300);
  await c.captura(F.pagina, "temps-mobil-05-fosc");
  await F.ctx.close();
}

/* Les comptes, sense pantalla: es demanen a la mateixa pàgina. */
async function comptes(navegador) {
  console.log("\n== línia temporal · comptes");
  const D = await c.dispositiu(navegador, c.ORDINADOR);
  const p = D.pagina;
  await p.goto(c.WEB);
  await p.waitForFunction(() => window.MR && MR.tiempo);
  const r = await p.evaluate(() => {
    const T = MR.tiempo, f = (o) => Object.assign({ id: o.titulo, estado: "terminado", inicio: null, fin: null, nota: null, det: {} }, o);
    const s = T.sucesos([
      f({ titulo: "a", categoria: "videojuegos", inicio: "2020-02-10", fin: "2020-03-01" }),
      f({ titulo: "b", categoria: "peliculas", inicio: "2020-01-01", fin: "2020-03-01" }),          /* una peli no dura: només compta el dia */
      f({ titulo: "c", categoria: "libros", inicio: "2020-05", fin: "2020-07" }),
      f({ titulo: "d", categoria: "libros", inicio: "2021-03-10", fin: "2021-03-10" }),
      f({ titulo: "e", categoria: "libros", inicio: "2021-06-10", fin: "2021-06-01" }),           /* la fi abans de l'inici: un punt, no una barra cap enrere */
      f({ titulo: "f", categoria: "series", estado: "en_curso", inicio: "2024-02-29" }),
      f({ titulo: "g", categoria: "series", estado: "en_curso" }),                                  /* en curs sense data: no se sap on posar-ho */
      f({ titulo: "h", categoria: "series", estado: "pendiente" }),
      f({ titulo: "i", categoria: "comer", fin: "2019", veces: [{ id: "x", fecha: "2022-12-31", nota: 8, comentario: "" }, { id: "y", fecha: "", nota: null, comentario: "" }] }),
      f({ titulo: "j", categoria: "viajes", inicio: "2020-02-27", fin: "2020-03-02" }),
      f({ titulo: "k", categoria: "viajes", fin: "2021" }),
      f({ titulo: "l", categoria: "viajes", fin: "2021-08", borrado: 5 })
    ], "2024-03-10");
    const per = (id) => s.filter((x) => x.clave === id)[0];
    const d = (x) => x && { t: x.tipo, de: T.aFecha(x.desde), a: T.aFecha(x.hasta), ap: x.aprox, ob: x.abierto, re: x.repeticion };
    const rang = T.rango(s, "2024-03-10");
    const viatges = T.viajes(s);
    return { n: s.length, a: d(per("a")), b: d(per("b")), c: d(per("c")), d: d(per("d")), e: d(per("e")), f: d(per("f")), g: d(per("g")), h: d(per("h")), i: d(per("i")), ix: d(per("i:x")), iy: d(per("i:y")),
      j: d(per("j")), k: d(per("k")), l: d(per("l")), rang: [T.aFecha(rang.desde), T.aFecha(rang.hasta)], viatges: viatges.map((v) => v.titulo).join(","),
      durant: [T.viajeDe(viatges, per("b")), T.viajeDe(viatges, per("a")), T.viajeDe(viatges, per("j"))].map((v) => (v ? v.titulo : null)),
      traspas: T.aFecha(T.deFecha("2024-02-29")) + " " + (T.deFecha("2024-03-01") - T.deFecha("2024-02-28")), febrer: T.aFecha(T.periodo("2023-02").hasta) + " " + T.aFecha(T.periodo("2024-02").hasta),
      carril: (function () {
        const k = T.carril(s.filter((x) => x.cat === "libros"), 2, T.deFecha("2020-01-01"));
        return { files: k.filas, tipus: k.marcas.map((m) => m.tipo + m.fila).sort().join(",") };
      })(),
      sobreposades: (function () {   /* tres barres que es trepitgen: tres files */
        const tres = ["2020-01-01", "2020-01-10", "2020-01-20"].map((i, n) => ({ clave: "s" + n, ficha: { titulo: "s" + n }, cat: "series", tipo: "barra", desde: T.deFecha(i), hasta: T.deFecha(i) + 30, aprox: false }));
        const k = T.carril(tres, 3, T.deFecha("2020-01-01"));
        return k.filas + ":" + k.marcas.map((m) => m.fila).join("");
      })(),
      moltes: (function () {   /* deu barres curtes seguides i una de llarga, i dues més de juntes: dos comptadors i la llarga */
        const b = (n, de, dies) => ({ clave: n, ficha: { titulo: n }, cat: "series", tipo: "barra", desde: T.deFecha(de), hasta: T.deFecha(de) + dies, aprox: false, fecha: de });
        const deu = Array.from({ length: 10 }, (_, i) => b("s" + i, "2020-03-" + (10 + i), 5)).concat([b("llarga", "2020-01-05", 400), b("x", "2022-03-01", 5), b("y", "2022-03-02", 5)]);
        const k = T.carril(deu, 0.1, T.deFecha("2020-01-01"), T.MEDIDAS.dedo, null, 8);
        return k.filas + ":" + k.marcas.map((m) => m.tipo + m.sucesos.length).sort().join() + ":" + k.marcas.reduce((n, m) => n + m.sucesos.length, 0);
      })(),
      noms: (function () {   /* quatre barres curtes, una rere l'altra: amb lloc per al nom, cadascuna a la seva fila; sense, totes a la mateixa */
        const l = [0, 40, 80, 120].map((d) => ({ clave: "b" + d, ficha: { titulo: "Un nom que ocupa lloc" }, cat: "videojuegos", tipo: "barra", desde: T.deFecha("2020-01-10") + d, hasta: T.deFecha("2020-01-10") + d + 20, aprox: false }));
        return [true, false].map((nom) => { const k = T.carril(l, 1, T.deFecha("2020-01-01"), T.MEDIDAS.dedo, T.deFecha("2021-12-31"), 0, nom); return k.filas + ":" + k.marcas.filter((m) => m.rotulo).length; }).join(" ");
      })(),
      alhora: (function () {   /* vint-i-cinc sèries seguides a la vegada: cap damunt d'una altra; les que no hi caben, juntes a l'última fila */
        const O = T.deFecha("2024-01-01"), una = (id, de, a) => ({ clave: id, ficha: { titulo: id }, cat: "manhwa", tipo: "barra", desde: de, hasta: a, aprox: false, fecha: "2024-01-01" });
        const l = Array.from({ length: 25 }, (_, i) => una("s" + i, O + i * 20, T.deFecha("2026-01-01")));
        /* i, molt després, vuit més: set files i una de sola a l'última, que surt amb el seu nom */
        const despres = Array.from({ length: 8 }, (_, i) => una("d" + i, T.deFecha("2027-01-01") + i, T.deFecha("2027-06-01")));
        /* una rere l'altra tot l'any, deu a la vegada: de prop, cada mes amb les seves */
        const cadena = Array.from({ length: 30 }, (_, i) => una("c" + i, O + i * 12, O + i * 12 + 110));
        const mira = (sucesos, max, ppd = 1) => {
          const k = T.carril(sucesos, ppd, O, T.MEDIDAS.dedo, null, max), de = (t) => k.marcas.filter((x) => x.tipo === t), dia = (px) => O + px / ppd;
          const pisen = k.marcas.filter((a, i) => k.marcas.some((b, j) => j > i && a.fila === b.fila && a.x < b.x + b.ancho && b.x < a.x + a.ancho)).length;
          /* en cada any (o mes, de prop) que ocupa una marca, hi són totes les que compta */
          const fora = de("varias").filter((x) => { for (let d = Math.ceil(dia(x.x)) + 2; d < dia(x.x + x.ancho) - 2; d++) { const e = T.periodo(T.aFecha(d).slice(0, ppd >= 10 ? 7 : 4)); if (x.sucesos.some((s) => s.hasta < e.desde || s.desde > e.hasta)) return true; } return false; }).length;
          const totes = new Set(k.marcas.flatMap((x) => x.sucesos)).size;
          return { files: k.filas, barres: de("barra").length, juntes: de("varias").map((x) => x.sucesos.length).join(), mal: [pisen, fora, sucesos.length - totes].join() };
        };
        const curt = (r) => r.files + " files, " + r.barres + "+" + r.juntes + ", " + r.mal;
        return [curt(mira(l, 8)), curt(mira(l, 12)), curt(mira(l)), curt(mira(l.concat(despres), 8)), curt(mira(cadena, 8, 20))].join(" / ");
      })(),
      alCostat: (function () {   /* el nom al costat: a la dreta si hi cap, a l'esquerra si no, sense trepitjar ningú */
        const b = (n, de, dies) => ({ clave: n, ficha: { titulo: n }, cat: "series", tipo: dies ? "barra" : "punto", desde: T.deFecha(de), hasta: T.deFecha(de) + dies, aprox: false });
        const k = T.carril([b("Curta amb lloc", "2020-01-10", 5), b("Llarga", "2020-06-01", 200), b("Final", "2021-12-20", 5)], 1, T.deFecha("2020-01-01"), T.MEDIDAS.dedo, T.deFecha("2021-12-31"));
        const seguits = T.carril([0, 40, 80, 120].map((d) => ({ clave: "p" + d, ficha: { titulo: "Un nom" }, cat: "peliculas", tipo: "punto", desde: T.deFecha("2020-01-10") + d, hasta: T.deFecha("2020-01-10") + d, aprox: false })), 1, T.deFecha("2020-01-01"), T.MEDIDAS.raton, T.deFecha("2021-12-31"));
        return k.marcas.map((m) => (m.rotulo ? (m.rotulo.derecha ? "dreta" : "esquerra") : "dins")).join() + " / " + seguits.marcas.map((m) => (m.rotulo ? (m.rotulo.derecha ? "dreta" : "esquerra") : "sense")).join();
      })(),
      mesos: (function () { const m = T.porMeses(s); return m.ahora.map((x) => x.clave).join(",") + " / " + m.grupos.map((x) => x.clave + "(" + x.sucesos.length + ")").join(" "); })()
    };
  });
  ok("un carril ple de barres curtes: comptadors i les llargues a part, sense perdre'n cap", /^2:barra1,grupo10,grupo2:13$/.test(r.moltes), r.moltes);
  ok("cada barra té lloc per al seu nom; i si no, comparteixen fila", r.noms === "4:4 1:1", r.noms);
  ok("cap barra no en tapa una altra: les que no hi caben van juntes, any per any, i si hi ha files per a totes, hi surten totes", r.alhora.split(" / ").slice(0, 4).join(" / ") === "8 files, 7+12,18, 0,0,0 / 12 files, 11+8,14, 0,0,0 / 25 files, 25+, 0,0,0 / 8 files, 15+12,18, 0,0,0", r.alhora);
  ok("de prop, cada mes diu les que hi ha aquell mes, i no se'n perd cap", /^8 files, \d+\+\d(,\d){5,}, 0,0,0$/.test(r.alhora.split(" / ")[4]), r.alhora);
  ok("el nom que no hi cap va al costat, on hi ha lloc; i si no n'hi ha, no es posa", r.alCostat === "dreta,dins,esquerra / sense,sense,sense,dreta", r.alCostat);
  ok("una barra va del primer dia a l'últim", r.a.t === "barra" && r.a.de === "2020-02-10" && r.a.a === "2020-03-01" && !r.a.ap, JSON.stringify(r.a));
  ok("una pel·lícula és sempre un punt al dia que es va veure", r.b.t === "punto" && r.b.de === "2020-03-01", JSON.stringify(r.b));
  ok("de maig a juliol (només mesos): barra aproximada de l'1 de maig al 31 de juliol", r.c.t === "barra" && r.c.de === "2020-05-01" && r.c.a === "2020-07-31" && r.c.ap, JSON.stringify(r.c));
  ok("començat i acabat el mateix dia: un punt", r.d.t === "punto" && r.d.de === "2021-03-10", JSON.stringify(r.d));
  ok("si la fi és abans de l'inici, un punt a la fi (no una barra cap enrere)", r.e.t === "punto" && r.e.de === "2021-06-01", JSON.stringify(r.e));
  ok("en curs: barra oberta fins avui", r.f.t === "barra" && r.f.ob && r.f.de === "2024-02-29" && r.f.a === "2024-03-10", JSON.stringify(r.f));
  ok("en curs sense data d'inici, pendent o esborrat: no hi surt", !r.g && !r.h && !r.l);
  ok("només l'any: un punt aproximat que ocupa tot l'any", r.i.t === "punto" && r.i.ap && r.i.de === "2019-01-01" && r.i.a === "2019-12-31", JSON.stringify(r.i));
  ok("cada repetició amb data és un punt a part; sense data, no", !!r.ix && r.ix.re && r.ix.de === "2022-12-31" && !r.iy, JSON.stringify(r.ix));
  ok("l'eix va de l'1 de gener del primer any al 31 de desembre de l'any d'avui", r.rang.join(" ") === "2019-01-01 2024-12-31", r.rang.join(" "));
  ok("fan de franja els viatges amb dies; un del qual només se sap l'any, no", r.viatges === "j", r.viatges);
  ok("«durant el viatge»: només el que és d'un dia de dins del viatge", r.durant[0] === "j" && r.durant[1] === null && r.durant[2] === null, JSON.stringify(r.durant));
  ok("els anys de traspàs i els febrers surten bé", r.traspas === "2024-02-29 2" && r.febrer === "2023-02-28 2024-02-29", r.traspas + " / " + r.febrer);
  ok("al carril, els punts van a dalt i les barres a sota", r.carril.files === 2 && r.carril.tipus === "barra1,grupo0" || r.carril.tipus === "barra1,punto0,punto0", JSON.stringify(r.carril));
  ok("les barres que es trepitgen es reparteixen en files", r.sobreposades === "3:012", r.sobreposades);
  ok("per mesos: el que està en curs a part, i la resta del més nou al més antic", r.mesos === "f / 2022-12(1) 2021-06(1) 2021-03(1) 2021(1) 2020-07(1) 2020-03(3) 2019(1)", r.mesos);
  await D.ctx.close();
}

/* Moltes coses a la vegada, amb la resta de categories a la mateixa pantalla: cada una té la seva línia i el seu nom. Només quan
   n'hi ha més que files (cent deu manhwas), les que no hi caben van juntes. */
async function alhora(navegador) {
  for (const [nom, mida, opcions] of [["mòbil", c.MOBIL, {}], ["ordinador, fosc", c.ORDINADOR, { tema: "dark" }]]) {
    console.log("\n== línia temporal · moltes alhora · " + nom);
    await c.netejar(); await c.nouUsuari("anna@example.com", CLAU);
    const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina;
    await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
    const posar = (de, a, altres) => p.evaluate(async ([de, a, altres]) => {
      const f = (o) => MR.prepararFicha(Object.assign(MR.fichaNueva(o.categoria), o)), dia = (n) => MR.tiempo.aFecha(MR.tiempo.deFecha(MR.hoy()) - n);
      const jocs = Array.from({ length: 30 }, (_, i) => { const fa = 10 + i * 23, dura = [3, 200, 12, 40, 90][i % 5]; return f({ categoria: "videojuegos", titulo: "Joc número " + (i + 1), estado: "terminado", inicio: dia(fa + dura), fin: dia(fa) }); });
      await MR.store.guardarVarias(Array.from({ length: a - de }, (_, i) => f({ categoria: "manhwa", titulo: "Sèrie " + (de + i + 1), estado: "en_curso", inicio: MR.tiempo.aFecha(MR.tiempo.deFecha("2025-02-01") + de + i) })).concat(altres ? jocs.concat([f({ categoria: "peliculas", titulo: "Una peli", fin: dia(3) })]) : []));
    }, [de, a, altres]);
    const mira = () => p.evaluate(() => {
      const m = Array.from(document.querySelectorAll(".lt-barra, .lt-varias")), l = m.map((e) => e.getBoundingClientRect()), fora = Array.from(document.querySelectorAll(".lt-fuera")).map((e) => e.textContent), vista = document.querySelector(".lt-vista").getBoundingClientRect();
      const barres = m.filter((e) => e.matches(".lt-barra"));
      return { barres: barres.length, tapades: l.filter((a, i) => l.some((b, j) => j > i && Math.abs(a.top - b.top) < 4 && a.left < b.right - 1 && b.left < a.right - 1)).length, juntes: document.querySelectorAll(".lt-grupo").length,
        senseNom: barres.filter((e) => { const r = e.getBoundingClientRect(); return r.left >= vista.left && r.right <= vista.right + 1 && !e.querySelector(".lt-rotulo") && !fora.includes(e.getAttribute("aria-label").split(",")[0]); }).length };
    });
    const zoom = async (z) => { await p.click("button[data-zoom='" + z + "']"); await p.waitForFunction((x) => document.querySelector(".lt").dataset.zoom === x, z); await quieta(p); };
    await p.evaluate(() => { MR.faltan = new Set(); });
    await posar(0, 25, true); await p.waitForFunction(() => MR.store.activas().length === 56);
    await anar(p, "tiempo"); await p.waitForSelector(".lt-barra");
    for (const z of ["anio", "todo"]) {
      await zoom(z); const m = await mira();
      ok("«" + z + "»: cada cosa té la seva línia i el seu nom, i cap no en tapa una altra", (z === "anio" || m.barres === 55) && m.tapades === 0 && m.juntes === 0 && m.senseNom === 0 && (await p.locator("[data-varias]").count()) === 0, JSON.stringify(m));
      await c.captura(p, "temps-linies-" + z + "-" + (mida.width < 900 ? "mobil" : "ordinador"));
    }
    const baixa = async (y) => { await p.evaluate((x) => { document.querySelector("#principal").scrollTop = x; }, y); await quieta(p); };
    await zoom("todo"); const files = await p.evaluate(() => { const x = {}; document.querySelectorAll(".lt-barra[aria-label^='Joc']").forEach((e) => { const r = e.getBoundingClientRect(), k = Math.round(r.top); x[k] = Math.min(x[k] === undefined ? Infinity : x[k], r.left); }); return Object.keys(x).sort((a, b) => a - b).map((k) => Math.round(x[k])); });
    ok("les files van del que va començar abans al que va començar després", files.length > 3 && files.every((x, i) => !i || x >= files[i - 1] - 1), files.join());
    await zoom("anio");
    const buides = [];
    for (const any of ["2024", "2025", "2026"]) {
      await p.selectOption("#lt-anio", any); await quieta(p); await p.waitForTimeout(400);
      buides.push(await p.evaluate(() => { const alts = new Set([...document.querySelectorAll(".lt-marca.c1")].map((e) => e.style.top)), fila = document.querySelector(".lt.dedo") ? 38 : 24; return (document.querySelector(".lt-nombre[data-carril='videojuegos']").offsetHeight - 10) / fila - Math.max(1, alts.size); }));
    }
    ok("en cap any el carril no té files buides", buides.join() === "0,0,0", buides.join());
    /* d'una barra que surt per l'esquerra només se'n veu el final i el nom no hi cap: surt al costat o, si no hi ha lloc, se'n llegeix el principi */
    const vora = { alCostat: 0, tallats: [], trepitgen: 0 }, inici = await p.evaluate(() => document.querySelector(".lt-vista").scrollLeft);
    for (let k = 0; k < 10; k++) {
      await p.evaluate((x) => { document.querySelector(".lt-vista").scrollLeft = x; }, inici - 60 * k); await quieta(p);
      const r = await p.evaluate(() => {
        const q = (e) => e.getBoundingClientRect(), tots = (s) => [...document.querySelectorAll(s)], v = q(document.querySelector(".lt-vista")), barres = tots(".lt-barra").map(q), al = tots(".lt-fuera[data-cabe]").filter((e) => !e.hidden);
        return { al: al.length, tallats: tots(".lt-rotulo[data-cabe]").filter((e) => !e.hidden && q(e.parentNode).right > v.left + 1 && q(e).left < v.left - 1).map((e) => e.textContent),
          trepitgen: al.filter((e) => { const a = q(e); return barres.some((b) => Math.abs(b.top + b.height / 2 - a.top - a.height / 2) < 6 && b.left < a.right - 1 && b.right > a.left + 1); }).length };
      });
      vora.alCostat += r.al; vora.tallats.push(...r.tallats); vora.trepitgen += r.trepitgen;
    }
    ok("de la línia que ve d'abans i només se'n veu el final, el nom no surt escapçat ni tapa res", (mida.width < 900 || vora.alCostat > 0) && !vora.tallats.length && !vora.trepitgen, JSON.stringify(vora));
    await p.click("[data-accion='hoy']"); await quieta(p);
    await posar(25, 110, false); await p.waitForFunction(() => MR.store.activas().length === 141); await p.waitForSelector("[data-varias]");
    let quants = 0;
    for (const z of ["mes", "todo", "anio"]) {
      await zoom(z); await p.waitForSelector("[data-varias]");
      const m = await mira(), diu = net(await p.textContent("[data-varias]")), man = await p.locator(".lt-barra[aria-label^='Sèrie']").count(); quants = 110 - man;
      ok("«" + z + "»: si n'hi ha més que files, cap no en tapa una altra i la resta diu quantes són", m.tapades === 0 && man > 25 && diu === quants + " més", JSON.stringify(m) + " " + man + " " + diu);
      if (z !== "todo") continue;
      await baixa(await p.evaluate(() => { const pr = document.querySelector("#principal"); return document.querySelector(".lt-nombre[data-carril='manhwa']").getBoundingClientRect().top - pr.getBoundingClientRect().top + pr.scrollTop + 200; }));
      const dalt = await p.evaluate(() => { const y = (e) => e.getBoundingClientRect(), eix = y(document.querySelector(".lt-eje")), nom = document.querySelector(".lt-nombre[data-carril='manhwa']"); return [eix.top - y(document.querySelector("#principal")).top, y(nom).top - eix.bottom, y(nom.firstElementChild).top - eix.bottom].map(Math.round); });
      ok("en baixar pel gràfic, els anys i la categoria es queden a dalt", dalt[0] === 0 && dalt[1] < -100 && dalt[2] >= 0 && dalt[2] < 14, dalt.join());
      await c.captura(p, "temps-baixat-" + (mida.width < 900 ? "mobil" : "ordinador")); await baixa(0);
      ok("i en tornar a pujar, tornen al seu lloc", await p.evaluate(() => Math.abs(document.querySelector(".lt-eje").getBoundingClientRect().top - document.querySelector(".lt-vista").getBoundingClientRect().top) < 1));
    }
    await p.locator("[data-varias]").scrollIntoViewIfNeeded(); await quieta(p);
    await c.captura(p, "temps-alhora-" + (mida.width < 900 ? "mobil" : "ordinador"));
    await p.click("[data-varias] .lt-rotulo"); await p.waitForSelector(".lt-lista");
    ok("un toc en fa la llista, amb des de quan", (await p.locator(".lt-lista .lt-item").count()) === quants && /^\d+ fitxesInici: /.test(net(await p.textContent(".lt-lista-cab"))), net(await p.textContent(".lt-lista-cab")));
    await p.keyboard.press("Escape"); await p.evaluate(() => { document.querySelector("#principal").scrollTop = 0; });
    await p.locator(".fichas-cats .ficha-cat", { hasText: "Manhwa" }).click(); await p.waitForFunction(() => !document.querySelector("[data-varias]"));
    const sola = await mira();
    ok("amb la categoria sola, hi surten totes amb el seu nom", sola.barres === 110 && sola.tapades === 0 && (await p.locator(".lt-barra .lt-rotulo").count()) === 110, JSON.stringify(sola));
    ok("sense desbordaments, textos sense traduir ni errors", (await c.desbordaments(p)).length === 0 && !(await p.evaluate(() => MR.faltan.size)) && D.errors.filter(filtreErrors).length === 0, (await c.desbordaments(p)).join(" | ") + D.errors.filter(filtreErrors).join(" | "));
    await p.click("button[data-zoom='mes']"); await p.reload(); await p.waitForSelector(".lt[data-zoom]");
    ok("en tornar a obrir la web, recorda el zoom", (await p.getAttribute(".lt", "data-zoom")) === "mes");
    await D.ctx.close();
  }
}

(async () => {
  const navegador = await c.chromium.launch();
  try {
    const quins = process.argv.slice(2);
    if (!quins.length || quins.includes("comptes")) { await comptes(navegador); await alhora(navegador); }
    if (!quins.length || quins.includes("ordinador")) await ordinador(navegador);
    if (!quins.length || quins.includes("mobil")) await mobil(navegador);
  } catch (e) { console.error(e); ok("la prova ha acabat sense interrupcions", false, e.message.slice(0, 300)); }
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})();
