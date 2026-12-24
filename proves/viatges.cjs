/* La fitxa d'un viatge ensenya què s'hi va fer: les comptes (sense pantalla) i la llista dins de la fitxa.
   A mida de mòbil i d'ordinador, i en fosc i castellà. Dades inventades. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";
const filtreErrors = (e) => !/Failed to load resource/.test(e);

async function comptes(navegador) {
  console.log("\n== viatges · comptes");
  const D = await c.dispositiu(navegador, c.ORDINADOR), p = D.pagina;
  await p.goto(c.WEB); await p.waitForFunction(() => window.MR && MR.tiempo);
  const r = await p.evaluate(() => {
    const f = (o) => Object.assign({ id: o.titulo, estado: "terminado", inicio: null, fin: null, nota: null, det: {} }, o);
    const v = (o) => f(Object.assign({ titulo: "viatge", categoria: "viajes" }, o));
    const l = [
      f({ titulo: "últim dia", categoria: "comer", fin: "2024-05-05", nota: 0 }), f({ titulo: "primer dia", categoria: "comer", fin: "2024-05-01" }),
      f({ titulo: "abans", categoria: "comer", fin: "2024-04-30" }), f({ titulo: "després", categoria: "comer", fin: "2024-05-06" }),
      f({ titulo: "llibre acabat", categoria: "libros", inicio: "2024-01-01", fin: "2024-05-03" }), f({ titulo: "llibre començat", categoria: "libros", inicio: "2024-05-03", fin: "2024-06-01" }),
      f({ titulo: "en curs", categoria: "series", estado: "en_curso", inicio: "2024-05-03" }), f({ titulo: "pendent", categoria: "comer", estado: "pendiente", fin: "2024-05-03" }),
      f({ titulo: "aproximada", categoria: "peliculas", fin: "2024-05" }), f({ titulo: "esborrada", categoria: "peliculas", fin: "2024-05-03", borrado: 5 }),
      f({ titulo: "tornada", categoria: "comer", fin: "2020-01-01", nota: 5, veces: [{ id: "a", fecha: "2024-05-04", nota: 9 }] }),
      f({ titulo: "un altre viatge", categoria: "viajes", fin: "2024-05-03" })
    ];
    const T = (x, avui) => MR.tiempo.duranteViaje(x, l, avui || "2026-01-01").map((y) => y.ficha.titulo + (y.repeticion ? "*" : "") + (y.nota === null ? "" : ":" + y.nota)).join("|");
    return { exacte: T(v({ inicio: "2024-05-01", fin: "2024-05-05" })), undia: T(v({ fin: "2024-05-01" })), mes: T(v({ fin: "2024-05" })), mig: T(v({ inicio: "2024-05", fin: "2024-05-05" })), res: T(v({})),
      pendent: T(v({ estado: "pendiente", inicio: "2024-05-01", fin: "2024-05-05" })), encurs: T(v({ estado: "en_curso", inicio: "2024-05-03" }), "2024-05-04") };
  });
  ok("el que cau dins dels dies, extrems inclosos, per ordre; una repetició amb la seva nota", r.exacte === "primer dia|llibre acabat|tornada*:9|últim dia:0", r.exacte);
  ok("un viatge d'un sol dia", r.undia === "primer dia", r.undia);
  ok("sense dies exactes no s'endevina", r.mes === "" && r.mig === "" && r.res === "", JSON.stringify([r.mes, r.mig, r.res]));
  ok("un viatge pendent no té res", r.pendent === "", r.pendent);
  ok("un viatge en curs, fins avui", r.encurs === "llibre acabat|tornada*:9", r.encurs);
  await D.ctx.close();
}

async function pantalla(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  const es = opcions.idioma === "es";
  console.log("\n== viatges · " + nom + " " + mida.width + "x" + mida.height);
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina;
  p.setDefaultTimeout(10000);
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(() => { MR.faltan = new Set(); });
  await p.evaluate(async () => {
    const posa = (o) => MR.store.guardar(MR.prepararFicha(Object.assign(MR.fichaNueva(o.categoria), { fin: null }, o)));
    await posa({ categoria: "viajes", titulo: "Escapada", inicio: "2024-05-01", fin: "2024-05-05" });
    await posa({ categoria: "viajes", titulo: "Viatge buit", inicio: "2023-05-01", fin: "2023-05-05" });
    await posa({ categoria: "comer", titulo: "Bar del port", fin: "2024-05-02", nota: 8.5 });
    await posa({ categoria: "libros", titulo: "Llibre de l'avió", fin: "2024-05-04" });
  });
  await p.evaluate(() => { location.hash = "viajes"; });
  const titol = () => p.textContent(".hoja .ficha-cabeza h3");
  const obre = async (t) => { await p.click(".tarjeta[aria-label^='" + t + "']"); await p.waitForSelector(".hoja .ficha-cabeza"); };
  const espera = (t) => p.waitForFunction((x) => { const h = document.querySelector(".hoja .ficha-cabeza h3"); return !!h && h.textContent === x; }, t);
  await obre("Escapada");
  const files = await p.locator("[data-bloque='viaje'] .fila-titulo").allTextContents();
  ok("la fitxa del viatge ensenya què s'hi va fer", files.join("|") === "Bar del port|Llibre de l'avió", files.join("|"));
  ok("amb el seu títol i quantes són", (await p.textContent("[data-bloque='viaje'] h4")) === (es ? "Durante este viaje · 2" : "Durant aquest viatge · 2"), await p.textContent("[data-bloque='viaje'] h4"));
  ok("sense desbordaments", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.locator("[data-bloque='viaje']").evaluate((e) => e.scrollIntoView({ block: "center" }));
  await c.captura(p, "viatges-" + nom + "-01-fitxa");
  await p.click("[data-bloque='viaje'] .fila"); await espera("Bar del port");
  ok("prémer-ne una l'obre", (await titol()) === "Bar del port");
  await p.keyboard.press("Escape"); await espera("Escapada");
  ok("en tancar-la es torna al viatge", true);
  await p.click("[data-bloque='viaje'] .fila"); await espera("Bar del port");
  await p.goBack(); await espera("Escapada");
  ok("i amb el botó d'enrere, també", true);
  await p.keyboard.press("Escape"); await p.waitForSelector(".hoja", { state: "detached" });
  await p.waitForTimeout(400);
  ok("tancar el viatge ho tanca tot", (await p.locator(".hoja").count()) === 0 && (await p.evaluate(() => location.hash)) === "#viajes");
  await obre("Viatge buit");
  ok("un viatge sense res apuntat no ensenya el bloc", (await p.locator("[data-bloque='viaje']").count()) === 0);
  /* les dates d'un viatge nou */
  await p.keyboard.press("Escape"); await p.waitForSelector(".hoja", { state: "detached" });
  await p.click(mida.width < 900 ? ".nav-mas" : ".pagina .boton.solo-ancho"); await p.waitForSelector("#f-titulo"); await p.click(".cat-opcion.c8");
  const dies = () => p.evaluate(() => { const e = document.querySelector("[data-dias-fuera]"); return e ? e.textContent.trim() : ""; });
  ok("sense sortida, la tornada és avui i no es compten dies", (await p.inputValue("#f-fin")) === (await p.evaluate(() => MR.hoy())) && (await dies()) === "");
  await p.fill("#f-inicio", "2024-07-28");
  ok("en posar la sortida, la tornada comença allà mateix", (await p.inputValue("#f-fin")) === "2024-07-28" && (await dies()) === (es ? "1 día" : "1 dia"), await dies());
  await p.fill("#f-fin", "2024-08-02");
  ok("i diu quants dies són, comptant el d'anada i el de tornada", (await dies()) === (es ? "6 días" : "6 dies"), await dies());
  await p.locator("#f-fin").scrollIntoViewIfNeeded(); await c.captura(p, "viatges-" + nom + "-02-dates");
  await p.fill("#f-inicio", "2024-07-30");
  ok("la tornada que has posat tu no es mou", (await p.inputValue("#f-fin")) === "2024-08-02" && (await dies()) === (es ? "4 días" : "4 dies"));
  ok("sense desbordaments al formulari", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.click(".cat-opcion.c1");
  ok("en un joc no es compten dies", (await dies()) === "");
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
