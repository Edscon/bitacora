/* El resum per anys: les comptes (sense pantalla, amb fitxes fetes a mida) i la pantalla, a mida de mòbil i d'ordinador,
   en clar i en fosc, en català i en castellà. Amb dades inventades. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";
const filtreErrors = (e) => !/Failed to load resource/.test(e);
const net = (s) => String(s || "").replace(/\s+/g, " ").trim();
const Y = new Date().getFullYear();

async function comptes(navegador) {
  console.log("\n== resum · comptes");
  const D = await c.dispositiu(navegador, c.ORDINADOR), p = D.pagina;
  await p.goto(c.WEB);
  await p.waitForFunction(() => window.MR && MR.resumen);
  const r = await p.evaluate(() => {
    const f = (o) => Object.assign({ id: o.titulo, estado: "terminado", inicio: null, fin: null, nota: null, det: {}, con: [] }, o);
    const l = [
      f({ titulo: "joc", categoria: "videojuegos", fin: "2024-02-01", nota: 9, det: { horas: 40 }, con: ["Anna"], veces: [{ id: "v1", fecha: "2025-01", nota: 7 }, { id: "v2", fecha: null, nota: null }] }),
      f({ titulo: "joc deixat", categoria: "videojuegos", estado: "abandonado", fin: "2024", nota: 3, det: { horas: 5.5 } }),
      f({ titulo: "joc en curs", categoria: "videojuegos", estado: "en_curso", inicio: "2024-05-01", det: { horas: 10 } }),
      f({ titulo: "joc pendent", categoria: "videojuegos", estado: "pendiente", det: { horas: 99 } }),
      f({ titulo: "esborrat", categoria: "videojuegos", fin: "2024-02-01", nota: 1, borrado: 5 }),
      f({ titulo: "estrany", categoria: "videojuegos", estado: "en_pausa", fin: "2024-02-01", nota: 1 }),
      f({ titulo: "llibre", categoria: "libros", inicio: "2023-12-20", fin: "2024-01-10", nota: 8.5, det: { paginas: 300 } }),
      f({ titulo: "llibre a mig fer", categoria: "libros", estado: "en_curso", inicio: "2024-01-10", det: { paginas: 500, voy: { n: 120, u: "pagina" } } }),
      f({ titulo: "llibre %", categoria: "libros", estado: "abandonado", fin: "2024-01-10", det: { voy: { n: 50, u: "porcentaje" } } }),
      f({ titulo: "manga", categoria: "manga", fin: "2024-03", nota: 10, det: { total: "27 tomos" } }),
      f({ titulo: "manga sense unitat", categoria: "manga", fin: "2024-03", det: { total: "50" } }),
      f({ titulo: "manhwa", categoria: "manhwa", fin: "2024-03", det: { total: "179" } }),
      f({ titulo: "bar", categoria: "comer", fin: "2024-06-01", nota: 7, det: { cocina: ["Tapas", "Marisco"], gasto: 30 }, con: ["anna", "Biel"] }),
      f({ titulo: "bar 2", categoria: "comer", fin: "2024-06-02", det: { cocina: ["Tapas"], gasto: 20.5 } }),
      f({ titulo: "viatge", categoria: "viajes", inicio: "2024-07-30", fin: "2024-08-02", det: { pais: "Portugal", gasto: 400 }, con: ["Anna"] }),
      f({ titulo: "viatge d'un mes", categoria: "viajes", fin: "2024-09", det: { pais: "portugal" } }),
      f({ titulo: "sense data", categoria: "peliculas", nota: 0 })
    ];
    const R = MR.resumen, k = (x) => Object.assign({}, x, { mejores: x.mejores.map((m) => m.ficha.titulo + ":" + m.nota) });
    return { anys: R.anios(l), a24: k(R.cuentas(l, "2024")), a25: k(R.cuentas(l, "2025")), a23: k(R.cuentas(l, "2023")), tot: k(R.cuentas(l, "")), buit: k(R.cuentas([], "")) };
  });
  const a = r.a24, t = r.tot;
  ok("anys amb alguna cosa, del més nou al més antic (compten les repeticions)", r.anys.join() === "2025,2024", r.anys.join());
  ok("acabades el 2024: ni pendents, ni esborrades, ni deixades, ni les que no s'entenen", a.terminadas === 9 && a.abandonadas === 2 && a.enCurso === 0, a.terminadas + " " + a.abandonadas + " " + a.enCurso);
  ok("un llibre començat un any i acabat el següent compta al segon", r.a23.terminadas === 0 && a.paginas === 300, r.a23.terminadas + " " + a.paginas);
  ok("nota mitjana del 2024", a.media === (9 + 8.5 + 10 + 7) / 4, String(a.media));
  ok("repartiment de notes: el 8,5 va amb el 8", a.notas.join() === "0,0,0,0,0,0,0,1,1,1,1", a.notas.join());
  ok("el més ben puntuat, per ordre", a.mejores.join() === "manga:10,joc:9,llibre:8.5,bar:7", a.mejores.join());
  ok("una repetició compta l'any en què va passar, amb la seva nota", r.a25.terminadas === 0 && r.a25.repeticiones === 1 && r.a25.media === 7 && r.a25.mejores.join() === "joc:7" && a.repeticiones === 0, JSON.stringify(r.a25.categorias));
  ok("hores: les acabades i les deixades; en el total, també les que estan en curs", a.horas === 45.5 && t.horas === 55.5, a.horas + " " + t.horas);
  const exp = await p.evaluate(() => { const f = (titulo, genero, fin, horas) => Object.assign(MR.fichaNueva("videojuegos"), { id: titulo, titulo, estado: "terminado", fin, det: { genero: [genero], horas } });
    const l = [f("Anell", "Rol", "2024-01-01", 60), f("Anell: L'ombra", "Expansión", "2024-06-01", 20), f("Anell: La nit", "Expansión", "2025-06-01", 5), f("Sol: Sense joc", "Expansión", "2024-07-01", 3)];
    return ["2024", "2025", ""].map((a) => { const r = MR.resumen.cuentas(l, a); return r.horas + "/" + r.juegos + "/" + r.terminadas; }).join(" "); });
  ok("una expansió suma hores al seu joc, no un joc més; sense el joc apuntat, compta ella", exp === "83/2/3 5/1/1 88/2/4", exp);
  ok("pàgines: en el total, també per on vas", t.paginas === 420, String(t.paginas));
  ok("toms i capítols segons el que diu el total; sense unitat, un manga no compta", a.tomos === 27 && a.capitulos === 179, a.tomos + " " + a.capitulos);
  ok("llocs: quants, què més es repeteix i la despesa", a.sitios === 2 && a.cocina.texto === "Tapas" && a.cocina.n === 2 && a.gastoSitios === 50.5, JSON.stringify([a.sitios, a.cocina, a.gastoSitios]));
  ok("viatges: els dies només si se saben, i un país repetit compta un cop", a.viajes === 2 && a.dias === 4 && a.paises === 1 && a.gastoViajes === 400, JSON.stringify([a.viajes, a.dias, a.paises, a.gastoViajes]));
  ok("amb qui: el mateix nom amb majúscules o sense és la mateixa persona", a.personas.map((x) => x.texto + x.n).join() === "Anna3,Biel1", JSON.stringify(a.personas));
  ok("el que no té data només surt al total", t.terminadas === 10 && t.notas[0] === 1 && t.repeticiones === 2, t.terminadas + " " + t.repeticiones);
  ok("sense cap fitxa, tot a zero i sense nota", r.buit.terminadas === 0 && r.buit.media === null && r.buit.mejores.length === 0);
  await D.ctx.close();
}

async function pantalla(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  console.log("\n== resum · " + nom + " " + mida.width + "x" + mida.height);
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina;
  const es = opcions.idioma === "es";
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(() => { MR.faltan = new Set(); });
  const entra = async () => {
    if (mida.width < 900) { await p.click("[data-nav='mas']"); await p.click("[data-ir='resumen']"); }
    else await p.click(".lateral .nav-item:has-text('" + (es ? "Resumen" : "Resum") + "')");
    await p.waitForSelector("h1:has-text('" + (es ? "Resumen" : "Resum") + "')");
  };
  await entra();
  ok("sense res apuntat ho diu i ofereix afegir", (await p.locator(".vacio button").count()) === 2 && (await p.locator(".cifras-resumen").count()) === 0);
  await p.evaluate(async (Y) => {
    const posa = (o) => MR.store.guardar(MR.prepararFicha(Object.assign(MR.fichaNueva(o.categoria), { fin: null }, o)));
    await posa({ categoria: "videojuegos", titulo: "Joc d'enguany", fin: Y + "-01-01", nota: 9, det: { horas: 1200 }, con: ["Biel"] });
    await posa({ categoria: "peliculas", titulo: "Peli d'enguany", fin: String(Y), nota: 6 });
    await posa({ categoria: "peliculas", titulo: "Peli dos", fin: String(Y), nota: 6.5 });
    await posa({ categoria: "peliculas", titulo: "Peli tres", fin: String(Y), nota: 6 });
    await posa({ categoria: "comer", titulo: "Bar", fin: (Y - 1) + "-05", nota: 8, det: { cocina: ["Tapas"], gasto: 25 }, veces: [{ id: "vez1", fecha: Y + "-01-01", nota: 10, comentario: "" }] });
    await posa({ categoria: "viajes", titulo: "Viatge", inicio: (Y - 2) + "-05-01", fin: (Y - 2) + "-05-03", det: { pais: "Portugal", gasto: 300 } });
  }, Y);
  await p.waitForSelector("[data-anio]");
  const xifra = async (id) => ((await p.locator("[data-cifra='" + id + "']").count()) ? net(await p.locator("[data-cifra='" + id + "']").innerText()) : null);
  ok("de sortida, l'any d'ara", (await p.getAttribute("[data-anio][aria-pressed='true']", "data-anio")) === String(Y));
  ok("els anys que hi ha, del més nou al més antic", (await p.locator("[data-anio]").allTextContents()).join() === [es ? "Todo" : "Tot", Y, Y - 1, Y - 2].join());
  ok("quantes, nota mitjana i repeticions", (await xifra("terminadas")).startsWith("4 ") && (await xifra("media")).startsWith("7,5 ") && (await xifra("repeticiones")).startsWith("1 "), [await xifra("terminadas"), await xifra("media"), await xifra("repeticiones")].join(" | "));
  ok("les hores, amb el punt dels milers", (await xifra("horas")).startsWith("1.200 "), await xifra("horas"));
  const barres = await p.evaluate(() => { const h = (n) => document.querySelector("[data-nota='" + n + "'] i").getBoundingClientRect().height; return h(9) / h(6); });
  ok("les barres de les notes tenen l'alçada que els toca (1 de 3)", Math.abs(barres - 1 / 3) < 0.02, barres.toFixed(3));
  const cols = await p.evaluate(() => Array.from(document.querySelectorAll(".resumen-cols > .seccion")).map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.bottom)]; }));
  const buits = cols.slice(1).filter((x, i) => x[0] === cols[i][0] && x[1] - cols[i][2] > 40).length;
  ok("les seccions del resum van seguides, sense forats entremig", buits === 0, JSON.stringify(cols));
  const aire = await p.evaluate(() => { const altres = Array.from(document.querySelectorAll(".resumen-cols > .seccion")).slice(1); altres.forEach((e) => { e.style.display = "none"; });
    const r = document.querySelector("[data-seccion='cifras']").getBoundingClientRect().top - document.querySelector("[data-seccion='categorias']").lastElementChild.getBoundingClientRect().bottom; altres.forEach((e) => { e.style.display = ""; }); return Math.round(r); });
  ok("amb una sola secció, «En xifres» no hi queda enganxada", aire >= 24, aire);
  const notes = await p.evaluate(() => Array.from(document.querySelectorAll("[data-nota]")).map((e) => e.dataset.nota).join());
  ok("el repartiment comença al 5 si no hi ha cap nota més baixa", notes === "5,6,7,8,9,10", notes);
  const ambMitjos = await p.evaluate(() => { const l = MR.store.activas(), mig = l.some((f) => MR.historial(f).some((v) => v.nota % 1)); return { mig, text: /8,5/.test(document.querySelector("[data-seccion='notas']").textContent) }; });
  ok("els mitjos punts només s'expliquen si n'hi ha", ambMitjos.text === ambMitjos.mig, JSON.stringify(ambMitjos));
  const cats = await p.evaluate(() => { const w = (n) => document.querySelector("[data-cat-resumen='" + n + "'] i").getBoundingClientRect().width; return w("videojuegos") / w("peliculas"); });
  ok("i les de les categories, l'amplada", Math.abs(cats - 1 / 3) < 0.02, cats.toFixed(3));
  ok("sense desbordaments", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  const graella = await p.evaluate(() => { const f = (q) => Array.from(document.querySelectorAll(q)).map((e) => e.getBoundingClientRect()); const a = f(".principales .cifra-resumen"); const d = f("[data-seccion='cifras'] .cifra-resumen"); return { files: new Set(a.map((r) => Math.round(r.top))).size, n: a.length, forat: Math.round(document.querySelector("[data-seccion='cifras']").getBoundingClientRect().right - d[d.length - 1].right), portades: document.querySelectorAll("[data-seccion='mejores'] .fila .portada").length }; });
  ok("les xifres principals en una fila, sense forats a sota, i el més ben puntuat amb portada", graella.n === 3 && graella.files === 1 && Math.abs(graella.forat) < 2 && graella.portades >= 4, JSON.stringify(graella));
  await c.captura(p, "resum-" + nom + "-01-any");

  const primer = p.locator("[data-seccion='mejores'] .fila").first();
  ok("el més ben puntuat, a dalt: la repetició amb un 10", net(await primer.locator(".fila-titulo").innerText()) === "Bar" && net(await primer.locator(".nota-resumen").innerText()) === "10", net(await primer.innerText()));
  await primer.click(); await p.waitForSelector(".hoja .ficha-cabeza");
  ok("prémer-lo obre la fitxa", (await p.textContent(".hoja .ficha-cabeza h3")) === "Bar");
  await p.keyboard.press("Escape"); await p.waitForSelector(".hoja", { state: "detached" });

  await p.click("[data-anio='" + (Y - 1) + "']");
  ok("amb poques notes, el més ben puntuat però sense gràfic de repartiment", (await p.locator("[data-seccion='mejores'] .fila").count()) === 1 && (await p.locator("[data-seccion='notas']").count()) === 0);
  ok("i el que ja s'hi veu no es repeteix: ni la mitjana d'una sola nota ni les categories, si n'hi ha una", (await xifra("media")) === null && (await p.locator("[data-seccion='categorias']").count()) === 0, await xifra("media"));
  await c.captura(p, "resum-" + nom + "-01b-any-amb-poc");
  await p.click("[data-anio='" + (Y - 2) + "']");
  ok("un altre any: només el d'aquell any", (await xifra("terminadas")).startsWith("1 ") && (await xifra("viajes")).includes(es ? "3 días · 1 país · 300 €" : "3 dies · 1 país · 300 €") && (await xifra("horas")) === null && (await p.locator("[data-seccion='notas']").count()) === 0, await xifra("viajes"));
  await p.evaluate(() => { location.hash = "inicio"; }); await p.waitForTimeout(200);
  await entra();
  ok("en tornar-hi, recorda l'any que es mirava", (await p.getAttribute("[data-anio][aria-pressed='true']", "data-anio")) === String(Y - 2));
  await p.click("[data-anio='']");
  ok("«Tot» ho suma tot", (await xifra("terminadas")).startsWith("6 ") && (await xifra("sitios")).includes("25 €"), await xifra("sitios"));
  ok("sense desbordaments a «Tot»", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  /* --- prémer una xifra obre la llista amb les fitxes que hi ha al darrere --- */
  const llista = async () => (await p.evaluate(() => Array.from(document.querySelectorAll(".rejilla .tarjeta")).map((x) => x.getAttribute("aria-label").split(",")[0]).sort().join("|")));
  const grup = async () => net(await p.textContent("[data-grupo] p").catch(() => ""));
  /* el més ben puntuat, sencer */
  ok("si el més ben puntuat ja hi surt tot, no hi ha «Mostra-les totes»", (await p.locator("[data-accion='mejores-todas']").count()) === 0);
  await p.evaluate((Y) => MR.store.guardar(MR.prepararFicha(Object.assign(MR.fichaNueva("libros"), { id: "sisena", titulo: "Sisè", fin: Y + "-01-02", nota: 5 }))), Y);
  await p.click("[data-accion='mejores-todas']"); await p.waitForSelector("[data-grupo]");
  const ordre = () => p.evaluate(() => Array.from(document.querySelectorAll(".rejilla .tarjeta")).map((x) => x.getAttribute("aria-label").split(",")[0]).join("|"));
  const millors = await ordre();
  ok("«Mostra-les totes»: totes les que tenen nota, la millor primer", millors.split("|").length === 6 && millors.startsWith("Bar|Joc d'enguany|") && millors.endsWith("|Sisè") && (await p.inputValue("#fl-orden").catch(() => "nota_desc")) === "nota_desc", millors);
  await c.captura(p, "resum-" + nom + "-01c-millors");
  await p.click("[data-accion='quitar-grupo']"); await p.waitForTimeout(200);
  ok("en treure-ho, la llista torna a l'ordre que tenia", !(await ordre()).endsWith("|Sisè") || !(await ordre()).startsWith("Bar|"), await ordre());
  await p.evaluate(() => MR.store.aPapelera("sisena")); await entra();
  /* l'any en una imatge */
  await p.click("[data-anio='']");
  ok("sense un any triat no s'ofereix la imatge", (await p.locator("[data-accion='imagen']").count()) === 0);
  await p.click("[data-anio='" + Y + "']");
  await p.evaluate(() => {
    /* s'apunta tot el que s'hi escriu, i on */
    window.escrit = []; const escriu = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (s, x, y) { const mt = this.measureText(s), w = mt.width, e = this.textAlign === "right" ? x - w : x; window.escrit.push({ s, e, d: e + w, a: y - mt.actualBoundingBoxAscent, b: y + mt.actualBoundingBoxDescent, H: this.canvas.height }); return escriu.apply(this, arguments); };
    window.enviat = null; navigator.canShare = (o) => o.files.length === 1 && o.files[0].type === "image/png"; navigator.share = async (o) => { window.enviat = o.files[0].name; };
  });
  await p.click("[data-accion='imagen']"); await p.waitForSelector(".imagen-anio");
  const im = await p.evaluate(async () => { const i = document.querySelector(".imagen-anio"); await i.decode(); const r = i.getBoundingClientRect(); return { w: i.naturalWidth, h: i.naturalHeight, prop: r.width / r.height, textos: window.escrit }; });
  const tot = im.textos.map((x) => x.s).join(" | ");
  ok("la imatge fa 1080 d'ample, entre 864 i 1350 d'alt, i no es deforma", im.w === 1080 && im.h >= 864 && im.h <= 1350 && Math.abs(im.prop - im.w / im.h) < 0.01, im.w + "x" + im.h);
  ok("hi surt l'any, quantes, la mitjana i el més ben puntuat", [String(Y), "5", "7,5", "Bar", "Joc d'enguany"].every((x) => im.textos.some((y) => y.s === x)), tot);
  ok("i ni les despeses ni les persones", !/€|Biel/.test(tot), tot);
  const cap = (l) => l.every((x) => x.e >= 60 && x.d <= 1021 && x.a >= 60 && x.b <= x.H - 60) && l.every((x, i) => l.every((y, j) => i >= j || x.d <= y.e || y.d <= x.e || x.b <= y.a || y.b <= x.a));
  ok("tots els textos hi caben i cap no en trepitja un altre", cap(im.textos));
  /* el pitjor cas: les vuit categories, títols molt llargs i xifres grans */
  const ple = await p.evaluate(async (Y) => {
    window.escrit = [];
    const fitxes = []; MR.CATEGORIAS.forEach((k, i) => { for (let n = 0; n < 130 + i; n++) fitxes.push(Object.assign(MR.prepararFicha(Object.assign(MR.fichaNueva(k.id), { titulo: "Un títol llarguíssim que no hi cap de cap manera, número " + n, fin: Y + "-01-01", nota: 10 })), {})); });
    await MR.imagenDelAnio(String(Y), MR.resumen.cuentas(fitxes, String(Y)), [{ valor: "12.345", texto: "horas jugadas" }, { valor: "123.456", texto: "páginas leídas" }, { valor: "12.345", texto: "capítulos leídos" }, { valor: "1.234", texto: "tomos leídos" }]);
    return window.escrit;
  }, Y);
  ok("tampoc amb les vuit categories i títols molt llargs", ple.length > 20 && cap(ple), ple.length + " textos");
  ok("sense desbordaments amb la imatge oberta", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await c.captura(p, "resum-" + nom + "-04-imatge");
  const [baixada] = await Promise.all([p.waitForEvent("download"), p.click("[data-accion='descargar-imagen']")]);
  ok("es pot baixar", baixada.suggestedFilename() === "bitacola-" + Y + ".png", baixada.suggestedFilename());
  await p.click("[data-accion='compartir-imagen']");
  ok("i compartir, si el dispositiu ho permet", (await p.evaluate(() => window.enviat)) === "bitacola-" + Y + ".png");
  await p.keyboard.press("Escape"); await p.waitForSelector(".imagen-anio", { state: "detached" }); await p.waitForTimeout(300);

  const obreGrup = async (any, sel) => { await p.evaluate(() => { location.hash = "resumen"; }); await p.click("[data-anio='" + any + "']"); await p.click(sel); await p.waitForSelector("[data-grupo]"); };
  await obreGrup(Y, "[data-cat-resumen='peliculas']");
  ok("prémer una categoria obre la seva llista, només amb les d'aquell any", (await llista()) === "Peli d'enguany|Peli dos|Peli tres" && (await p.evaluate(() => location.hash)) === "#peliculas", await llista());
  ok("i diu d'on ve", (await grup()) === (es ? "Del resumen: Películas · " : "Del resum: Pel·lícules · ") + Y, await grup());
  ok("sense desbordaments a la llista", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await c.captura(p, "resum-" + nom + "-03-llista");
  await p.goBack(); await p.waitForSelector("[data-resumen-anio]");
  ok("enrere torna al resum, al mateix any", (await p.getAttribute("[data-resumen-anio]", "data-resumen-anio")) === String(Y));
  await obreGrup(Y, "[data-cat-resumen='comer']");
  ok("una repetició d'aquell any també hi porta", (await llista()) === "Bar", await llista());
  await obreGrup(Y, "[data-nota='6'] button");
  ok("prémer una nota: totes les fitxes amb aquella nota", (await llista()) === "Peli d'enguany|Peli dos|Peli tres" && (await grup()).endsWith("Nota 6 · " + Y), (await llista()) + " / " + (await grup()));
  ok("una nota sense fitxes no es pot prémer", await (async () => { await p.evaluate(() => { location.hash = "resumen"; }); await p.waitForSelector("[data-nota='5'] button"); return p.isDisabled("[data-nota='5'] button"); })());
  await obreGrup("", "[data-persona='Biel']");
  ok("prémer una persona: el que s'ha fet amb ella", (await llista()) === "Joc d'enguany", await llista());
  await p.click("[data-accion='quitar-grupo']"); await p.waitForSelector("[data-grupo]", { state: "detached" });
  ok("«Veure-les totes» treu el filtre", (await p.locator(".rejilla .tarjeta").count()) === 6);
  await obreGrup(Y, "[data-cat-resumen='peliculas']");
  await p.evaluate(() => { location.hash = "fichas"; }); await p.waitForTimeout(250);
  ok("en canviar de llista no queda cap filtre amagat", (await p.locator("[data-grupo]").count()) === 0 && (await p.locator(".rejilla .tarjeta").count()) === 6);
  await p.evaluate(() => { location.hash = "peliculas"; }); await p.waitForTimeout(250);
  ok("ni en tornar-hi", (await p.locator("[data-grupo]").count()) === 0);
  await p.evaluate(() => { location.hash = "resumen"; }); await p.click("[data-anio='']");
  await p.locator("[data-seccion='cifras']").scrollIntoViewIfNeeded();
  await c.captura(p, "resum-" + nom + "-02-tot");
  const falten = await p.evaluate(() => Array.from(MR.faltan));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 5).join(" | "));
  ok("sense errors a la consola", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).slice(0, 4).join(" || "));
  await D.ctx.close();
}

(async () => {
  const navegador = await c.chromium.launch();
  await comptes(navegador);
  await pantalla(navegador, "mobil", c.MOBIL);
  await pantalla(navegador, "ordinador", c.ORDINADOR);
  await pantalla(navegador, "mobil-fosc-castella", c.MOBIL, { tema: "dark", idioma: "es" });
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
