/* Les capçaleres de les llistes: al mòbil la primera fitxa surt aviat, les eines caben en una fila, la categoria
   que es mira queda a la vista i el «+» de baix afegeix el que toca. A l'ordinador, els botons de sempre. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";

async function recorregut(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  const mobil = mida.width < 900, es = opcions.idioma === "es";
  console.log("\n== llistes · " + nom + " " + mida.width + "x" + mida.height);
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina;
  p.setDefaultTimeout(10000);
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(async () => {
    MR.faltan = new Set();
    const posa = (o) => MR.store.guardar(MR.prepararFicha(Object.assign(MR.fichaNueva(o.categoria), { fin: "2024-05-01" }, o)));
    await Promise.all(["viajes", "comer", "libros"].map((k) => posa({ categoria: k, titulo: "Fitxa " + k, det: k === "comer" ? { cocina: ["Tapas"] } : {} })).concat(
      ["libros", "peliculas"].map((k) => posa({ categoria: k, titulo: "Pendent " + k, estado: "pendiente", fin: null }))));
  });
  const vesA = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForFunction((x) => location.hash === "#" + x && document.querySelector(".fichas-cats"), h); await p.waitForTimeout(250); };
  const caixa = (s) => p.evaluate((x) => { const e = Array.from(document.querySelectorAll("#principal " + x)).filter((y) => y.getBoundingClientRect().width)[0]; if (!e) return null; const r = e.getBoundingClientRect(); return { dalt: Math.round(r.top), esq: r.left, dreta: r.right, ample: r.width, alt: r.height }; }, s);
  for (const h of ["fichas", "sitios-de-comer", "viajes"]) {
    await vesA(h);
    const t = await caixa(".tarjeta"), marcada = mobil ? await caixa(".fichas-cats [aria-pressed='true']") : await p.evaluate(() => { const r = document.querySelector(".lateral [aria-current='page']").getBoundingClientRect(); return { esq: r.left, dreta: r.right }; });
    if (mobil) {
      ok(h + ": la primera fitxa surt a la meitat de dalt", t && t.dalt < (h === "sitios-de-comer" ? 370 : 300), t && t.dalt + " px");
      const files = await p.evaluate(() => new Set(Array.from(document.querySelectorAll(".herramientas > :not(.cuenta-lista)")).filter((e) => e.getBoundingClientRect().width).map((e) => { const r = e.getBoundingClientRect(); return Math.round((r.top + r.bottom) / 2 / 6); })).size);
      const f = await caixa("[data-filtros]"), b = await caixa(".herramientas .busqueda");
      ok(h + ": cerca, filtres i vista en una sola fila, i de bon prémer", files === 1 && f.ample >= 44 && b.ample >= 140, files + " files, cerca de " + Math.round(b.ample) + " px");
      ok(h + ": un sol botó per afegir, el de baix", (await caixa(".cabecera-pagina .boton")) === null);
    } else ok(h + ": " + (h === "fichas" ? "afegir és a la barra lateral" : "el botó d'afegir, a la capçalera"), (h === "fichas") === ((await caixa(".cabecera-pagina .boton")) === null));
    ok(h + ": la categoria marcada és a la vista", marcada && marcada.esq >= 0 && marcada.dreta <= mida.width, marcada && Math.round(marcada.esq) + "-" + Math.round(marcada.dreta));
    const peus = await p.evaluate(() => Array.from(document.querySelectorAll(".tarjeta-pie")).filter((e) => Array.from(e.children).some((x) => x.getBoundingClientRect().right > e.getBoundingClientRect().right + 1)).map((e) => e.textContent.trim()));
    ok(h + ": el que diu cada targeta a sota hi cap, també acabada i sense nota", peus.length === 0, peus.join(" | "));
    ok(h + ": sense desbordaments", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
    await c.captura(p, "llistes-" + nom + "-" + h);
  }
  ok("el botó de filtres té nom encara que només es vegi la icona", (await p.getAttribute("[data-filtros]", "aria-label")) === (es ? "Filtros" : "Filtres"));
  await p.click("[data-filtros]"); await p.selectOption("#fl-nota", "5");
  ok("i diu quants n'hi ha de posats", / \(1\)$/.test(await p.getAttribute("[data-filtros]", "aria-label")) && (await p.textContent("[data-filtros]")).includes("(1)"));
  ok("amb un filtre posat, tampoc no es desborda", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));

  /* a l'inici, cap nom de categoria es parteix enmig d'una paraula */
  await p.evaluate(() => { location.hash = "inicio"; }); await p.waitForSelector(".cat-boton", { state: "attached" });
  ok(mobil ? "inici: al mòbil hi ha les categories" : "inici: a l'ordinador les categories no es repeteixen, ja són a la barra", (await p.isVisible(".cat-boton")) === mobil);
  /* «Tal día como hoy»: en surten tres, i la resta en demanar-ho */
  await p.evaluate(() => Promise.all([1, 2, 3, 4, 5].map((n) => MR.store.guardar(MR.prepararFicha(Object.assign(MR.fichaNueva("peliculas"), { titulo: "Record " + n, fin: (MR.hoy().slice(0, 4) - n) + MR.hoy().slice(4) })), true))));
  await p.waitForSelector("[data-accion='mas-tal-dia']");
  const dies = () => p.locator("[data-seccion='tal-dia'] .fila").count();
  const pocs = await dies(), mes = await p.textContent("[data-accion='mas-tal-dia']");
  await p.click("[data-accion='mas-tal-dia']");
  const tots = await dies();
  ok("inici: «Tal dia com avui» n'ensenya tres i diu quants en queden", pocs === 3 && tots >= 5 && mes.includes("(" + (tots - 3) + ")") && (await p.locator("[data-accion='mas-tal-dia']").count()) === 0, pocs + " → " + tots + " · " + mes);
  for (const ample of mobil ? [390, 360] : [740]) {
    await p.setViewportSize({ width: ample, height: mida.height }); await p.waitForTimeout(120);
    const partits = await p.evaluate(() => Array.from(document.querySelectorAll(".cat-boton .nombre")).filter((e) => {
      const linies = e.getClientRects().length && Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight));
      return e.scrollWidth > e.clientWidth + 1 || linies > e.textContent.trim().split(" ").length;
    }).map((e) => e.textContent));
    ok("inici a " + ample + " px: els noms de les categories hi caben sencers", partits.length === 0, partits.join(" | "));
    /* (amb marge: cada sistema dibuixa la lletra una mica diferent) */
    const marge = await p.evaluate(() => Math.min(...Array.from(document.querySelectorAll(".cat-boton .nombre")).filter((e) => !e.textContent.trim().includes(" ")).map((e) => {
      const r = document.createRange(); r.selectNodeContents(e); return e.parentNode.getBoundingClientRect().right - parseFloat(getComputedStyle(e.parentNode).paddingRight) - r.getBoundingClientRect().right;
    })));
    ok("inici a " + ample + " px: i en sobra una mica", marge >= 6, Math.round(marge) + " px");
    ok("inici a " + ample + " px: sense desbordaments", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  }
  await p.setViewportSize(mida);
  if (mobil) {
    await p.evaluate(() => { location.hash = "tiempo"; }); await p.click("[data-vista-tiempo='lista']"); await p.waitForSelector(".lt-mini .portada");
    ok("a la línia temporal, les portades petites no porten res tallat", await p.evaluate(() => Array.from(document.querySelectorAll(".lt-mini .portada")).every((e) => {
      const q = e.getBoundingClientRect();
      return Array.from(e.querySelectorAll(".anio-portada, .icono, .portada-titulo")).every((x) => { const r = x.getBoundingClientRect(); return !r.width || (r.right <= q.right + 1 && r.left >= q.left - 1); });
    })));
  }

  ok("al peu d'una targeta, la data ja diu que està acabada; sense data ni nota, ho diu l'estat", await p.evaluate(() => {
    const e = document.createElement("div"); document.body.appendChild(e);
    const n = [["terminado", "2024-05-01", null], ["terminado", "", null], ["abandonado", "2024-05-01", null], ["terminado", "2024-05-01", 8]].map((x) => {
      htmPreact.render(htmPreact.h(MR.ui.Tarjeta, { ficha: Object.assign(MR.fichaNueva("libros"), { titulo: "Peu", estado: x[0], fin: x[1], nota: x[2] }), abrir() {} }), e);
      return [".pildora", ".fecha", ".nota"].map((s) => e.querySelectorAll(".tarjeta-pie " + s).length).join("");
    });
    htmPreact.render(null, e); e.remove();
    return n.join();
  }) === "010,100,100,011");
  ok("la icona de categoria damunt d'una imatge només hi és on hi ha categories barrejades", await p.evaluate(() => {
    const e = document.createElement("div"); document.body.appendChild(e);
    const f = Object.assign(MR.fichaNueva("videojuegos"), { titulo: "Amb imatge", portada: "https://upload.wikimedia.org/x.jpg" });
    const n = [false, true].map((x) => { htmPreact.render(htmPreact.h(MR.ui.Tarjeta, { ficha: f, sinCategoria: x, abrir() {} }), e); return e.querySelectorAll(".con-foto").length + "/" + e.querySelectorAll(".foto-sello").length; });
    htmPreact.render(null, e); e.remove();
    return n.join() === "1/1,1/0";
  }));
  ok("a les portades, un títol llarg hi cap i les línies no es toquen", await p.evaluate(() => {
    const e = document.createElement("div"); e.style.width = "148px"; document.body.appendChild(e);
    htmPreact.render(htmPreact.h(MR.ui.Portada, { ficha: Object.assign(MR.fichaNueva("peliculas"), { titulo: "¿Teléfono rojo? Volamos hacia Moscú o cómo aprendí a dejar de preocuparme y amar la bomba" }) }), e);
    const x = e.querySelector(".portada-titulo"), s = getComputedStyle(x), dins = x.scrollHeight <= x.clientHeight + 2 && x.getBoundingClientRect().top > e.querySelector(".portada-arriba").getBoundingClientRect().bottom;
    const be = dins && parseFloat(s.lineHeight) >= parseFloat(s.fontSize); htmPreact.render(null, e); e.remove(); return be;
  }));

  await vesA("pendientes");
  await p.locator(".fichas-cats .ficha-cat", { hasText: es ? "Películas" : "Pel·lícules" }).click();
  await p.click(mobil ? ".nav-mas" : ".cabecera-pagina .boton"); await p.waitForSelector("#f-titulo");
  await p.fill("#f-titulo", "Nova pendent");
  await p.locator(".hoja button", { hasText: es ? /^Guardar/ : /^Desa/ }).first().click();
  await p.waitForFunction(() => MR.store.activas().some((f) => f.titulo === "Nova pendent"));
  const nova = await p.evaluate(() => { const f = MR.store.activas().filter((x) => x.titulo === "Nova pendent")[0]; return f.categoria + " " + f.estado; });
  ok("a «Pendents», afegir crea un pendent de la categoria que es mira", nova === "peliculas pendiente", nova);
  /* amb pocs pendents no hi ha cercador ni filtre propi; amb molts, s'hi busca sense sortir-ne, no es pinten tots de cop i d'un es passa al següent */
  await p.keyboard.press("Escape"); await p.waitForFunction(() => !document.querySelector(".hoja"));
  ok("amb quatre pendents, ni cercador ni filtre de la categoria", (await p.locator(".pend-cab .busqueda, #principal .faceta").count()) === 0);
  await p.evaluate(() => MR.store.guardarVarias(Array.from({ length: 90 }, (_, i) => MR.prepararFicha(Object.assign(MR.fichaNueva("videojuegos"), { titulo: "Joc " + (i + 1), estado: "pendiente", det: { plataforma: [i % 3 ? "PC" : "Switch"] }, creado: 1e12 - i * 1000 })))));
  await p.waitForSelector(".pend-cab .busqueda", { state: "attached" }); await p.locator(".fichas-cats .ficha-cat").first().click(); await p.waitForTimeout(150);
  const files = () => p.locator("#principal .lista .fila-titulo").evaluateAll((l) => l.map((e) => e.textContent)), cercador = mobil ? "#buscar-lista" : "#buscar-global";
  const primeres = (await files()).length;
  await p.evaluate(() => { const e = document.querySelector("#principal"); e.scrollTop = e.scrollHeight; }); await p.waitForFunction((n) => document.querySelectorAll("#principal .lista .fila").length > n, primeres);
  ok("amb 93 pendents, de primer se'n pinten uns quants i en baixar surten els altres", primeres === 24 && (await files()).length === 84, primeres + " → " + (await files()).length);
  if (mobil) await p.click("[data-accion='buscar']"); else { await p.evaluate(() => document.activeElement.blur()); await p.keyboard.press("/"); }
  ok("la lupa (o «/») busca aquí mateix, sense anar a una altra pantalla", "#" + await p.evaluate(() => document.activeElement.id) === cercador && (await p.evaluate(() => location.hash)) === "#pendientes");
  await p.fill(cercador, "joc 9"); await p.waitForTimeout(200);
  ok("i surten els pendents que es diuen així", (await files()).join() === "Joc 9,Joc 90,Joc 19,Joc 29,Joc 39,Joc 49,Joc 59,Joc 69,Joc 79,Joc 89" && (await p.evaluate(() => location.hash)) === "#pendientes", (await files()).join());
  await p.fill(cercador, es ? "juegos de nintendo switch" : "jocs de nintendo switch"); await p.waitForTimeout(200);
  ok("una plataforma es troba amb qualsevol dels seus noms", (await files()).length >= 24 && (await files()).slice(0, 3).join() === "Joc 1,Joc 4,Joc 7", (await files()).slice(0, 4).join());
  await p.fill(cercador, "joc 9"); await p.waitForTimeout(200);
  ok("la cerca als pendents, sense desbordaments", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.locator("#principal .lista .fila-cuerpo").first().click(); await p.waitForSelector(".ficha-pasar"); await p.click("[data-pasar='despues']");
  await p.waitForFunction(() => document.querySelector(".hoja .ficha-cabeza").textContent.includes("Joc 90"));
  ok("d'un pendent es passa al següent de la llista", /2 de 10/.test(await p.textContent(".ficha-pasar")));
  await p.keyboard.press("Escape"); await p.waitForFunction(() => !document.querySelector(".hoja"));
  await p.fill(cercador, "fitxa viajes"); await p.waitForSelector("[data-fuera]");
  ok("el que no és pendent surt a part, i ho diu", (await p.locator("#principal .rejilla .tarjeta").count()) === 1 && (await files()).length === 0 && (await p.locator("[data-fuera] [data-accion='anadir-buscada']").count()) === 1 && (await c.desbordaments(p)).length === 0);
  await c.captura(p, "llistes-" + nom + "-pendents-a-fora");
  await p.fill(cercador, ""); await p.locator(".fichas-cats .ficha-cat", { hasText: es ? "Videojuegos" : "Videojocs" }).click(); await p.click("[data-faceta-valor='Switch']"); await p.waitForTimeout(150);
  const deSwitch = await p.locator("#principal .lista .fila .lt-cat").allTextContents(), diu = await p.textContent(".cuenta-lista p");
  ok("una categoria amb molts pendents té el seu filtre, i cada fila diu de quina plataforma és", /^30 /.test(diu) && deSwitch.length === 24 && deSwitch.every((x) => x === "Switch"), diu + " " + deSwitch.slice(0, 3));
  await p.click("[data-accion='azar']"); await p.waitForSelector("[data-tocado]");
  ok("i l'atzar tria d'allà", await p.evaluate(() => String(MR.store.ficha(document.querySelector("[data-tocado]").dataset.tocado).det.plataforma)) === "Switch");
  ok("el filtre dels pendents, sense desbordaments", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await c.captura(p, "llistes-" + nom + "-pendents-molts");
  await p.locator(".fichas-cats .ficha-cat", { hasText: es ? "Películas" : "Pel·lícules" }).click(); await p.waitForTimeout(150);
  ok("en canviar de categoria, el filtre es treu", (await files()).length === 2 && (await p.locator("#principal .faceta").count()) === 0);
  await p.evaluate(() => MR.store.eliminarVarias(MR.store.activas().filter((f) => /^Joc \d/.test(f.titulo)).map((f) => f.id)));
  /* un filtre sense resultats parla dels filtres, i un toc en surt; la paperera buida s'explica una sola vegada */
  await p.keyboard.press("Escape"); await p.waitForFunction(() => !document.querySelector(".hoja"));
  await vesA("fichas");
  { const e = await caixa(".herramientas .conmutador"), n = await caixa(".cuenta-lista");
    ok(mobil ? "quantes fitxes hi ha surt just a sota del cercador" : "quantes fitxes hi ha surt a la mateixa fila que els filtres", mobil ? n.dalt >= e.dalt + 20 && n.dalt < e.dalt + 70 : Math.abs(n.dalt + n.alt / 2 - e.dalt - e.alt / 2) < 4, JSON.stringify([e, n])); }
  if (!(await p.locator("#fl-nota").isVisible())) await p.click(".herramientas [aria-expanded='false']");
  if (mobil) {
    if (await p.locator(".filtros .enlace").count()) await p.click(".filtros .enlace");
    const f = await p.evaluate(() => { const r = document.querySelector(".filtros").getBoundingClientRect(), x = document.createElement("canvas").getContext("2d");
      const sobra = Array.from(document.querySelectorAll(".filtros select")).map((o) => { const s = getComputedStyle(o); x.font = s.fontWeight + " " + s.fontSize + " " + s.fontFamily; return Math.round(o.clientWidth - 24 - x.measureText(o.selectedOptions[0].text).width); });
      const files = new Map(); document.querySelectorAll(".filtros > *").forEach((e) => { const y = Math.round(e.getBoundingClientRect().top); files.set(y, (files.get(y) || 0) + 1); });
      return { alt: Math.round(r.height), sobra, files: Array.from(files.values()), eines: Math.round(document.querySelector(".cuenta-lista").getBoundingClientRect().height) }; });
    ok("els filtres caben en tres files, cap amb un de sol, i es llegeixen sencers", f.alt <= 175 && Math.min(...f.sobra) >= 0 && Math.min(...f.files) >= 2, JSON.stringify(f));
    ok("l'ordre, «Tria'n diverses» i les portades que falten caben en una fila", f.eines <= 36, JSON.stringify(f));
  }
  await p.selectOption("#fl-nota", { index: 1 }); await p.waitForSelector("#principal .vacio");
  const buit = await p.innerText("#principal .vacio"), compte = await caixa(".cuenta-lista");
  ok("si els filtres no troben res, ho diu sense parlar de cap cerca ni comptar zero", !/cerca|búsqueda/i.test(buit) && compte.ample <= 1, buit.replace(/\n+/g, " | "));
  await c.captura(p, "llistes-" + nom + "-sense-resultats");
  await p.click("#principal .vacio .acciones button"); await p.waitForSelector("#principal .tarjeta");
  await vesA("libros"); await p.click("[data-vista='tabla']"); await p.waitForSelector(".tabla.con-portadas .lt-mini .portada");
  ok("a la llista d'una sola categoria hi va la portada petita, sense tapar el títol", await p.evaluate(() => Array.from(document.querySelectorAll(".tabla tbody tr")).every((r) => {
    const q = r.getBoundingClientRect(), m = r.querySelector(".lt-mini").getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(r.querySelector(".t-titulo button")); g.setStartAfter(r.querySelector(".lt-mini"));
    return !r.querySelector(".sello") && m.top >= q.top && m.bottom <= q.bottom + 0.5 && g.getBoundingClientRect().left >= m.right + 4;
  })) && (await c.desbordaments(p)).length === 0);
  await c.captura(p, "llistes-" + nom + "-taula-portades");
  await vesA("fichas"); await p.waitForSelector(".tabla:not(.con-portadas) .sello");
  ok("i on hi ha categories barrejades, la icona", (await p.locator(".tabla .lt-mini").count()) === 0);
  await p.click("[data-vista='rejilla']"); await p.waitForSelector(".rejilla .tarjeta");
  /* en triar-ne diverses, un avís no tapa la barra; i a la paperera el títol té lloc */
  await p.evaluate(() => MR.store.guardar(MR.prepararFicha(Object.assign(MR.fichaNueva("libros"), { titulo: "Un títol prou llarg per ocupar", fin: "2024-05-01" })))); await p.waitForFunction(() => document.querySelector("#principal").textContent.includes("prou llarg"));
  await p.click("[data-accion='elegir']"); await p.locator("#principal .tarjeta", { hasText: "prou llarg" }).first().click(); await p.waitForSelector(".barra-varias");
  await p.evaluate(() => MR.avisar("Avís de prova")); await p.waitForSelector(".avisos .aviso"); await p.waitForTimeout(300);
  const topa = await p.evaluate(() => { const a = [...document.querySelectorAll(".avisos .aviso")].map((e) => e.getBoundingClientRect()), b = document.querySelector(".barra-varias").getBoundingClientRect(); return a.some((r) => r.bottom > b.top && r.top < b.bottom); });
  ok("un avís no tapa els botons de triar-ne diverses", !topa); await c.captura(p, "llistes-" + nom + "-diverses-avis");
  await p.evaluate(() => { const f = MR.store.activas().find((x) => /prou llarg/.test(x.titulo)); return MR.store.aPapelera(f.id); });
  await p.evaluate(() => { location.hash = "papelera"; }); await p.waitForSelector(".fila-acciones");
  const titol = await p.evaluate(() => { const t = document.querySelector(".fila-titulo").getBoundingClientRect(); return t.width; });
  ok("a la paperera, el títol té lloc", titol > 200, titol + " px"); await c.captura(p, "llistes-" + nom + "-paperera");
  await p.evaluate(() => MR.store.eliminarVarias(MR.store.papelera().map((f) => f.id)));
  await p.evaluate(() => { location.hash = "papelera"; }); await p.waitForFunction(() => location.hash === "#papelera" && document.querySelector("#principal .vacio") && !document.querySelector(".fichas-cats"));
  ok("la paperera buida s'explica una sola vegada", (await p.innerText("#principal")).match(/30/g).length === 1, await p.innerText("#principal"));
  const falten = await p.evaluate(() => Array.from(MR.faltan));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 5).join(" | "));
  const errors = D.errors.filter((e) => !/Failed to load resource/.test(e));
  ok("sense errors a la consola", errors.length === 0, errors.slice(0, 4).join(" || "));
  await D.ctx.close();
}
(async () => {
  const navegador = await c.chromium.launch();
  await recorregut(navegador, "mobil", c.MOBIL);
  await recorregut(navegador, "ordinador", c.ORDINADOR);
  await recorregut(navegador, "mobil-petit-fosc-castella", { width: 360, height: 740 }, { tema: "dark", idioma: "es" });
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
