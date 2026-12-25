/* El que ja tens, al dia amb una frase: «Vaig pel capítol 8 de The Bear» puja el capítol a la seva fitxa en comptes de fer-ne una altra. Què en canvia
   i què no, i tot el camí des del formulari, el cercador, una llista enganxada i el que es comparteix. A mida de mòbil, i d'ordinador en fosc i castellà. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";
const amb = (o) => c.WEB + (c.WEB.endsWith("/") ? "" : "/") + "?" + new URLSearchParams(o);
const net = (x) => String(x || "").replace(/\s+/g, " ").trim();

/* Avui és divendres, 25 de desembre de 2026. [categoria, la fitxa que es té, { la frase: el que canviaria }]: «què es diu | com quedaria la fitxa», « // »
   entre una opció i l'altra, «?» si abans pregunta la nota; res si no canvia res (o és una altra vegada) */
const BEAR = { titulo: "The Bear", estado: "en_curso", inicio: "2026-12-01", det: { voy: { n: 5, u: "capitulo", t: 2 } } };
const CANVIS = [
  /* per on vas: el número que diu, el que s'hi suma i la temporada, si no es diu */
  ["series", BEAR, {
    "Vaig pel capítol 8 de The Bear": "Temporada 2, capítol 8 | en_curso voy=2x8", "Voy por el capítulo 3 de The Bear": "Temporada 3, capítol 3 | en_curso voy=3x3",
    "He vist dos capítols de The Bear": "Temporada 2, capítol 7 | en_curso voy=2x7", "He visto otro capítulo de The Bear": "Temporada 2, capítol 6 | en_curso voy=2x6",
    "The Bear T2 E7": "Temporada 2, capítol 7 | en_curso voy=2x7", "Voy por la temporada 3 de The Bear": "Temporada 3, capítol 1 | en_curso voy=3x1",
    "Vaig per la temporada 2 de The Bear": "", "Voy por el capítulo 5 de The Bear": "", "Quiero ver The Bear": "", "Estic veient The Bear": "",
    /* …sense dir de què és el número, com es diu parlant */
    "Vaig pel 6 de The Bear": "Temporada 2, capítol 6 | en_curso voy=2x6", "The Bear, voy por el 6": "Temporada 2, capítol 6 | en_curso voy=2x6", "M'he quedat al 6 de The Bear": "Temporada 2, capítol 6 | en_curso voy=2x6", "He visto The Bear hasta el 6": "Temporada 2, capítol 6 | en_curso voy=2x6",
    "He vist un altre de The Bear": "Temporada 2, capítol 6 | en_curso voy=2x6", "He visto dos más de The Bear": "Temporada 2, capítol 7 | en_curso voy=2x7", "Vaig pel 2x07 de The Bear": "Temporada 2, capítol 7 | en_curso voy=2x7", "He empezado la tercera de The Bear": "Temporada 3, capítol 1 | en_curso voy=3x1", "He acabat la segona de The Bear": "Al dia · 2 temporades | al_dia temporadas=2 // Acabada ? | terminado fi=2026-12-25 voy=2x5 temporadas=2",
    "Em queden dos de The Bear": "«Em queden dos capítols» | en_curso voy=2x5 opinio=Em queden dos capítols", "He deixat The Bear al 6": "Abandonada · Temporada 2, capítol 6 ? | abandonado fi=2026-12-25 voy=2x6 // Temporada 2, capítol 6 | en_curso voy=2x6",
    "Quiero ver el 6 de The Bear": "", "Encara no he vist el 6 de The Bear": "", "Me voy a ver el capítulo 6 de The Bear": "",
    /* …el capítol i la temporada, dits per separat; els d'una altra temporada no se sumen als d'aquesta */
    "Vaig pel 7 de la segona de The Bear": "Temporada 2, capítol 7 | en_curso voy=2x7", "Voy por el capítulo 5 de la tercera de The Bear": "Temporada 3, capítol 5 | en_curso voy=3x5", "He visto 3 capítulos de la tercera de The Bear": "Temporada 3, capítol 3 | en_curso voy=3x3",
    /* l'estat i la nota: si només es diu què sembla, pot ser que encara no s'hagi acabat */
    "He acabado The Bear, un 9": "Acabada · ★ 9 | terminado fi=2026-12-25 nota=9 voy=2x5 temporadas=2", "He acabat The Bear": "Acabada ? | terminado fi=2026-12-25 voy=2x5 temporadas=2",
    "The Bear, un 8": "Acabada · ★ 8 | terminado fi=2026-12-25 nota=8 voy=2x5 temporadas=2 // ★ 8 | en_curso nota=8 voy=2x5", "He deixat The Bear": "Abandonada ? | abandonado fi=2026-12-25 voy=2x5",
    "He acabat la temporada 2 de The Bear": "Al dia · 2 temporades | al_dia temporadas=2 // Acabada ? | terminado fi=2026-12-25 voy=2x5 temporadas=2",
    /* i el que no se'n sabia */
    "Estic veient The Bear amb l'Anna a Disney": "amb Anna · Disney+ | en_curso voy=2x5 plataforma=Disney+ con=Anna"
  }],
  ["series", { titulo: "The Bear", estado: "al_dia", inicio: "2026-06-01", det: { temporadas: 2 } }, {
    "Vaig pel capítol 3 de The Bear": "Temporada 3, capítol 3 | al_dia voy=3x3 temporadas=2", "He acabado la temporada 3 de The Bear, un 9": "3 temporades · ★ 9 | al_dia nota=9 temporadas=3 // Acabada · ★ 9 | terminado fi=2026-12-25 nota=9 temporadas=3",
    "He acabado la temporada 2 de The Bear": ""
  }],
  /* acabada, però n'ha sortit una altra temporada: no és tornar-la a veure */
  ["series", { titulo: "The Bear", estado: "terminado", fin: "2026-06-01", nota: 9, det: { temporadas: 3 } }, {
    "Voy por la temporada 4 de The Bear": "En curs · Temporada 4, capítol 1 | en_curso inici=2026-06-01 nota=9 voy=4x1 temporadas=3", "He acabat la temporada 4 de The Bear, un 7": "4 temporades | terminado fi=2026-12-25 nota=9 temporadas=4 opinio=★ 7",
    "He vuelto a ver The Bear, un 8": "", "Estic veient The Bear": ""
  }],
  ["series", { titulo: "Dark", estado: "pendiente" }, {
    "Ahir vaig veure el primer capítol de Dark": "En curs · Capítol 1 | en_curso inici=2026-12-24 voy=1", "He visto dos temporadas de Dark": "En curs · 2 temporades | en_curso temporadas=2", "Ayer empecé Dark, voy por el capítulo 2": "En curs · Capítol 2 | en_curso inici=2026-12-24 voy=2"
  }],
  ["libros", { titulo: "1984", estado: "en_curso", det: { voy: { n: 80, u: "pagina" }, paginas: 326 } }, {
    "Voy por la página 120 de 1984": "Pàgina 120 | en_curso voy=120", "Avui he llegit 30 pàgines de 1984": "Pàgina 110 | en_curso voy=110", "Vaig per la meitat de 1984": "Pàgina 163 | en_curso voy=163", "1984 página 100": "Pàgina 100 | en_curso voy=100",
    "Vaig per la 120 de 1984": "Pàgina 120 | en_curso voy=120", "1984, voy por la 120 de 326": "Pàgina 120 | en_curso voy=120", "Llevo la mitad de 1984": "Pàgina 163 | en_curso voy=163", "Em queden 50 pàgines de 1984": "Pàgina 276 | en_curso voy=276", "Estoy a 50 páginas de acabar 1984": "Pàgina 276 | en_curso voy=276", "1984, me quedan 300 páginas": "«Me quedan 300 páginas» | en_curso voy=80 opinio=Me quedan 300 páginas"
  }],
  /* si el que es té es compta per toms, «el 29» és un tom; comprar-lo no és llegir-lo */
  ["manga", { titulo: "Berserk", estado: "en_curso", det: { voy: { n: 28, u: "tomo" } } }, {
    "Vaig pel 29 de Berserk": "Tom 29 | en_curso voy=29", "He leído otro de Berserk": "Tom 29 | en_curso voy=29", "Voy por el 380 de Berserk": "Capítol 380 | en_curso voy=380", "Me he comprado el 29 de Berserk": "", "M'he comprat el tom 29 de Berserk": ""
  }],
  ["manhwa", { titulo: "Solo Leveling", estado: "en_curso", det: { voy: { n: 90, u: "capitulo" }, total: "179 capítulos" } }, { "Me quedan 79 de Solo Leveling": "Capítol 100 | en_curso voy=100", "Només em queda un capítol de Solo Leveling": "Capítol 178 | en_curso voy=178" }],
  /* les hores se sumen, si no en diu més de les que en portes: aleshores són les que portes */
  ["videojuegos", { titulo: "Elden Ring", estado: "en_curso", det: { horas: 30 } }, {
    "He jugat 3 hores a l'Elden Ring": "33 h | en_curso horas=33", "Elden Ring, 3 horas más": "33 h | en_curso horas=33", "He jugado 40 horas a Elden Ring": "40 h | en_curso horas=40", "Llevo 35 horas a Elden Ring": "35 h | en_curso horas=35",
    "M'he passat l'Elden Ring a la Play 5, un 10": "Acabat · ★ 10 · PS5 | terminado fi=2026-12-25 nota=10 horas=30 plataforma=PS5", "He vuelto a Elden Ring": ""
  }],
  ["manga", { titulo: "Naruto", estado: "abandonado", inicio: "2024-03-01", fin: "2025-01-01", motivo: "Lent", det: { voy: { n: 200, u: "capitulo" } } }, {
    "He retomado Naruto": "En curs | en_curso inici=2024-03-01 voy=200", "Vaig pel capítol 210 de Naruto": "En curs · Capítol 210 | en_curso inici=2024-03-01 voy=210"
  }],
  /* vista: la nota que faltava o una altra; tornar-la a veure és una repetició, i no canvia res d'aquella vegada */
  ["peliculas", { titulo: "Barbie", estado: "terminado", fin: "2025-03-02" }, { "A Barbie li poso un 7": "★ 7 | terminado fi=2025-03-02 nota=7", "Barbie, me ha encantado": "«M'ha encantat» | terminado fi=2025-03-02 veredicte=encanto", "He tornat a veure Barbie": "", "Avui he vist Barbie, un 7": "" }],
  ["peliculas", { titulo: "Dune", estado: "terminado", fin: "2025-02-02", nota: 9 }, { "Dune, un 8": "★ 9 → ★ 8 | terminado fi=2025-02-02 nota=8", "Ayer vi Dune en HBO": "", "Dune, un 9": "" }],
  /* una segona part, dita com es diu (js/sagas.js) */
  ["peliculas", { titulo: "Dune: Parte Dos", estado: "terminado", fin: "2024-03-02", nota: 9 }, { "Dune 2, un 8": "★ 9 → ★ 8 | terminado fi=2024-03-02 nota=8", "A la segona de Dune li poso un 8": "★ 9 → ★ 8 | terminado fi=2024-03-02 nota=8", "Ayer vi la segunda de Dune": "" }],
  ["peliculas", { titulo: "Avatar: El sentido del agua", estado: "pendiente" }, { "He visto la segunda de Avatar, un 7": "Vista · ★ 7 | terminado fi=2026-12-25 nota=7", "Me falta por ver la segunda de Avatar": "" }],
  ["libros", { titulo: "Harry Potter y el prisionero de Azkaban", estado: "en_curso", det: { voy: { n: 80, u: "pagina" }, paginas: 326 } }, {
    "Voy por la página 120 del tercero de Harry Potter": "Pàgina 120 | en_curso voy=120", "He acabado Harry Potter 3, un 9": "Acabat · ★ 9 | terminado fi=2026-12-25 nota=9 voy=80"
  }],
  ["peliculas", { titulo: "Parásitos", estado: "pendiente" }, {
    "Ahir vaig veure Parásitos amb l'Anna, un 9": "Vista · ★ 9 · amb Anna | terminado fi=2026-12-24 nota=9 con=Anna", "Quiero ver Parásitos en Filmin, me la recomendó Ana": "Recomanat per Ana · Filmin | pendiente donde=Filmin de=Ana"
  }],
  ["comer", { titulo: "Can Roca", estado: "terminado", fin: "2025-05-05", nota: 8 }, { "Quiero ir a Can Roca en Girona": "Ubicació | terminado fi=2025-05-05 nota=8 ciudad=Girona", "Ahir vaig sopar a Can Roca, un 9": "" }]
];

async function lectura(navegador) {
  console.log("\n== al dia · què canvia de cada fitxa");
  const D = await c.dispositiu(navegador, c.MOBIL), p = D.pagina;
  await p.goto(c.WEB); await p.waitForFunction(() => window.MR && MR.cambiosCon && MR.leerTitulo && MR.famosas);
  const surt = await p.evaluate((l) => {
    const de = MR.hoy; MR.hoy = (d) => d ? de(d) : "2026-12-25";
    window.diu = (f, abans) => { const d = f.det; return [f.estado, f.inicio && f.inicio !== abans.inicio || (f.inicio && abans.estado === "abandonado") ? "inici=" + f.inicio : "", f.fin && "fi=" + f.fin, f.nota === null ? f.veredicto && "veredicte=" + f.veredicto : "nota=" + f.nota,
      d.voy ? "voy=" + (d.voy.t ? d.voy.t + "x" : "") + d.voy.n : "", ...["horas", "temporadas", "plataforma", "donde", "ciudad"].map((k) => d[k] === undefined ? "" : k + "=" + d[k]), f.con.length ? "con=" + f.con.join("+") : "", f.recomendado && "de=" + f.recomendado, f.opinion && "opinio=" + f.opinion].filter(Boolean).join(" "); };
    return l.map(([categoria, tinc, frases]) => {
      const f = MR.prepararFicha(Object.assign(MR.fichaNueva(categoria), { inicio: null, fin: null }, tinc));
      return Object.keys(frases).map((x) => {
        const y = MR.leerTitulo(x, categoria, true); if (!y) return "no s'entén";
        const n = MR.conLeido(MR.fichaNueva(categoria), y);
        if (n.categoria !== categoria || MR.claveObra(n.titulo) !== MR.claveObra(f.titulo)) return "és una altra cosa: " + n.categoria + " " + n.titulo;
        return MR.cambiosCon(f, n, y).map((r) => MR.cambiosDe(r) + (r.preguntar ? " ?" : "") + " | " + diu(r.ficha, f)).join(" // ");
      });
    });
  }, CANVIS);
  CANVIS.forEach(([, tinc, frases], i) => Object.keys(frases).forEach((x, j) => ok("«" + x + "», amb «" + tinc.titulo + "» " + tinc.estado, surt[i][j] === frases[x], surt[i][j] + (surt[i][j] === frases[x] ? "" : " / esperat: " + frases[x]))));

  /* Quina és la que ja tens: ni d'un altre any, ni d'una altra ciutat; i si n'hi ha dues, la que està en marxa */
  const quina = await p.evaluate(() => {
    const de = MR.store.activas, f = (id, categoria, titulo, estado, det) => MR.prepararFicha(Object.assign(MR.fichaNueva(categoria), { id, titulo, estado, inicio: null, fin: null, det: det || {} }));
    const mias = [f("dune21", "peliculas", "Dune", "terminado", { estreno: 2021 }), f("hades", "videojuegos", "Hades II", "pendiente"), f("bear1", "series", "The Bear", "terminado"), f("bear2", "series", "The Bear", "en_curso"),
      f("goiko", "comer", "Goiko", "terminado", { punto: { lat: 41.4, lng: 2.17 } }), f("taverna", "comer", "La Taverna", "terminado", { ciudad: "Girona" }), f("titans", "manga", "Attack on Titan", "en_curso"), f("mm10", "videojuegos", "Mega Man 10", "en_curso"), f("mmx", "videojuegos", "Mega Man X", "terminado"),
      f("dune2", "peliculas", "Dune: Parte Dos", "terminado"), f("kill2", "peliculas", "Kill Bill 2", "pendiente")];
    MR.store.activas = () => mias;
    const q = (categoria, titulo, det) => (MR.laTuya({ categoria, titulo, det: det || {} }) || { id: "cap" }).id;
    const r = [q("peliculas", "Dune"), q("peliculas", "Dune", { estreno: 1984 }), q("peliculas", "Dune", { estreno: 2020 }), q("videojuegos", "Hades 2"), q("videojuegos", "Hades"), q("series", "The Bear"), q("libros", "Dune"),
      q("comer", "Goiko", { punto: { lat: 41.4005, lng: 2.1705 } }), q("comer", "Goiko", { punto: { lat: 40.42, lng: -3.7 } }), q("comer", "La taverna", { ciudad: "Barcelona" }), q("manga", "Ataque a los titanes"), q("videojuegos", "Mega Man X"), q("videojuegos", "Mega man 10"),
      q("peliculas", "Dune 2"), q("peliculas", "Dune parte 2"), q("peliculas", "Kill Bill: Volumen 2"), q("peliculas", "Dune 3")].join(" ");
    MR.store.activas = de;
    /* …i en portar-ne unes quantes: cada una amb la que es diu justament així; de les noves, només és la mateixa la que s'escriu igual */
    const x = (titulo) => ({ clave: titulo, ficha: f("n", "videojuegos", titulo, "terminado") }), tinc = MR.traer.comparar(["Mega Man X", "MEGA MAN 10", "Hades 2", "Rocky V"].map(x), mias), noves = MR.traer.comparar(["Rocky V", "Rocky 5", "Rocky V"].map(x), mias);
    return r + " / " + tinc.tuyas.map((y) => y.ficha.id).join(" ") + " + " + tinc.nuevos.map((y) => y.clave).join() + " / " + noves.nuevos.map((y) => y.clave).join() + " = " + noves.iguales.join();
  });
  ok("és la mateixa, encara que s'escrigui d'una altra manera («Dune 2» és «Dune: Parte Dos»); no la d'un altre any o lloc", quina === "dune21 cap dune21 hades cap bear2 cap goiko cap cap titans mmx mm10 dune2 dune2 kill2 cap / mmx mm10 hades + Rocky V / Rocky V,Rocky 5 = Rocky V", quina);
  ok("cap error", D.errors.length === 0, D.errors.join(" | "));
  await D.ctx.close();
}

const LLOC = "https://www.google.com/maps/place/Can+Roca/@41.99,2.80,17z/data=!3d41.9931!4d2.8081", NOVELLA = (n) => "https://wtr-lab.com/en/novel/8683/the-test-novel/chapter-" + n;

async function recorregut(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  const es = opcions.idioma === "es", diu = (ca, cas) => (es ? cas : ca);
  console.log("\n== al dia · " + nom);
  await c.netejar(); await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina;
  p.setDefaultTimeout(10000);
  const llest = () => p.waitForFunction(() => window.MR && MR.store.estado.fase === "listo", null, { timeout: 20000 });
  const mirar = async (n) => { await p.waitForTimeout(250); const x = await c.desbordaments(p); ok("sense desbordaments: " + n, x.length === 0, x.join(" | ")); await c.captura(p, "aldia-" + n + "-" + nom); };
  const nova = async (frase) => { await p.click(mida.width < 900 ? ".nav-mas" : ".lateral .boton"); await p.waitForSelector("#f-titulo"); if (frase) await p.fill("#f-titulo", frase); };
  const tancada = () => p.waitForFunction(() => !document.querySelector("#f-titulo"));
  const quieta = async () => { await p.waitForFunction(() => MR.store.estado.guardando === 0 && MR.store.estado.sinSubir === 0); await p.waitForTimeout(150); };
  const banda = async () => { await p.waitForSelector("[data-duplicado]"); return net(await p.textContent("[data-duplicado] p")) + " [" + (await p.locator("[data-duplicado] .acciones button").allTextContents()).map(net).join("] [") + "]"; };
  /* (l'últim avís que es pot desfer: el de les portades que falten també té un botó) */
  const boto = () => p.locator("[data-aviso-accion]").filter({ hasText: diu("Desfés", "Deshacer") }).last();
  const avis = async () => net(await boto().evaluate((x) => x.parentElement.textContent));
  const desfes = async () => { await boto().click(); await p.waitForTimeout(200); await quieta(); };
  const quantes = () => p.evaluate(() => MR.store.activas().length);
  /* com està la meva fitxa */
  const una = (titol) => p.evaluate((x) => MR.store.activas().filter((y) => y.titulo === x).map((f) => [f.estado, f.nota === null ? "" : "★" + f.nota, f.det.voy ? (f.det.voy.t ? f.det.voy.t + "x" : "") + f.det.voy.n : f.det.horas || "", f.con.join(), (f.veces || []).length ? f.veces.length + " vegades" : ""].filter(Boolean).join(" ")).join(" + "), titol);
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU); await llest();
  const ahir = await p.evaluate(() => MR.hoy(new Date(Date.now() - 864e5)));
  await p.evaluate(async () => {
    const f = (categoria, titulo, estado, mes) => MR.prepararFicha(Object.assign(MR.fichaNueva(categoria), { titulo, estado, inicio: null, fin: null }, mes));
    await MR.store.guardarVarias([f("series", "The Bear", "en_curso", { inicio: "2025-11-02", det: { voy: { n: 5, u: "capitulo", t: 2 } } }), f("manga", "One Piece", "en_curso", { inicio: "2020-01-01", det: { voy: { n: 1100, u: "capitulo" } } }),
      f("libros", "1984", "en_curso", { inicio: "2025-12-01", det: { voy: { n: 80, u: "pagina" }, paginas: 326 } }), f("videojuegos", "Elden Ring", "en_curso", { inicio: "2025-10-01", det: { horas: 30 } }), f("peliculas", "Dune", "terminado", { fin: "2025-02-02", nota: 9 }),
      f("peliculas", "Parásitos", "pendiente"), f("videojuegos", "Hades II", "pendiente"), f("comer", "Can Roca", "terminado", { fin: "2025-05-05", nota: 8 }), f("libros", "The test novel", "en_curso", { inicio: "2025-06-01", det: { voy: { n: 10, u: "capitulo" }, enlace: "https://wtr-lab.com/en/novel/8683/the-test-novel/chapter-10" } })]);
  });
  await quieta();
  const N = await quantes();

  /* al formulari: abans i tot de sortir del títol, què tinc i, en un toc, el que hi canvia */
  await nova(diu("Vaig pel 8 de The Bear", "Voy por el 8 de The Bear"));
  let b = await banda();
  ok("en escriure-ho es veu què en tinc i què s'hi posaria", b === diu("Ja tens «The Bear» (en curs, temporada 2, capítol 5). [Posa-hi temporada 2, capítol 8] [Obre la seva fitxa]", "Ya tienes «The Bear» (en curso, temporada 2, capítulo 5). [Poner temporada 2, capítulo 8] [Abrir su ficha]"), b);
  ok("…sense repetir a sota què se n'entén", (await p.locator("[data-frase]").count()) === 0);
  await mirar("formulari");
  await p.click("[data-accion='duplicado-completar']"); await tancada(); await quieta();
  ok("un toc i la fitxa és al dia, sense fer-ne cap altra", (await una("The Bear")) === "en_curso 2x8" && (await quantes()) === N, await una("The Bear"));
  ok("…i es diu, amb «Desfés»", (await avis()) === diu("The Bear: Temporada 2, capítol 8Desfés", "The Bear: Temporada 2, capítulo 8Deshacer"), await avis());
  await desfes(); ok("«Desfés» la deixa com estava", (await una("The Bear")) === "en_curso 2x5", await una("The Bear"));

  /* «Desa» fa el mateix que el primer botó */
  await nova(diu("He jugat 3 hores a l'Elden Ring", "He jugado 3 horas a Elden Ring")); await p.waitForSelector("[data-duplicado]"); await p.click("[data-guardar]"); await tancada(); await quieta();
  ok("«Desa» també: les hores se sumen a les que hi havia, i no queda dues vegades", (await una("Elden Ring")) === "en_curso 33" && (await quantes()) === N, await una("Elden Ring"));

  /* dues coses que pot voler dir: el primer botó, el més probable, i l'altre */
  await nova(diu("The Bear, un 8", "The Bear, un 8")); b = await banda();
  ok("si pot ser que encara no s'hagi acabat, dona a triar", b.endsWith(diu("[Marca com a acabada · ★ 8] [Posa-hi la nota: 8] [Obre la seva fitxa]", "[Marcar como terminada · ★ 8] [Poner la nota: 8] [Abrir su ficha]")), b);
  await mirar("dues-opcions");
  await p.click("[data-accion='duplicado-poner']"); await tancada(); await quieta();
  ok("…i el segon només hi posa la nota", (await una("The Bear")) === "en_curso ★8 2x5", await una("The Bear"));

  /* acabar una cosa sense dir la nota: es demana, a la seva fitxa */
  await nova(diu("He acabat 1984", "He acabado 1984")); await p.waitForSelector("[data-duplicado]"); await p.click("[data-accion='duplicado-completar']");
  await p.waitForSelector(".hoja-cab h2:text-is('1984')"); await mirar("sense-nota");
  ok("en acabar-la sense nota, es demana a la seva fitxa, amb la data d'avui", (await p.locator("#f-nota").count()) === 1 && (await p.inputValue("#f-fin")) === (await p.evaluate(() => MR.hoy())) && (await p.locator("[data-duplicado]").count()) === 0);
  await p.click(".hoja [data-veredicto='gusto']"); await p.click("[data-guardar]"); await p.waitForFunction(() => !document.querySelector("[data-guardar]")); await quieta();
  ok("…i es desa a la mateixa", /^terminado/.test(await una("1984")) && (await p.evaluate(() => MR.store.activas().find((x) => x.titulo === "1984").veredicto)) === "gusto" && (await quantes()) === N, await una("1984"));

  /* una altra vegada: «Desa» porta a la seva fitxa amb la repetició a punt */
  await nova(diu("Ahir vaig tornar a veure Dune amb en Pol, un 8", "Ayer volví a ver Dune con Pol, un 8")); await p.waitForSelector("[data-duplicado]"); await p.click("[data-guardar]"); await p.waitForSelector("[data-vez-form]");
  ok("tornar-la a veure és una repetició: el dia, la nota i amb qui ja hi són", (await p.inputValue("#vez-fecha")) === ahir && net(await p.textContent("[data-vez-form] .nota-cifra")) === "8" && (await p.inputValue("#vez-comentario")) === diu("amb Pol", "con Pol"));
  await p.click("[data-accion='guardar-vez']"); await p.waitForFunction(() => !document.querySelector("[data-vez-form]")); await quieta();
  ok("…a la mateixa fitxa", (await una("Dune")) === "terminado ★9 1 vegades" && (await quantes()) === N, await una("Dune"));
  await p.keyboard.press("Escape"); await p.waitForFunction(() => !document.querySelector(".hoja"));

  /* i si és una altra cosa, a part */
  await nova(diu("Dune, un 6", "Dune, un 6")); await p.waitForSelector("[data-duplicado]"); await p.click("[data-accion='duplicado-aparte']"); await tancada(); await quieta();
  ok("si és una altra cosa que es diu igual, es pot desar a part", (await una("Dune")).split(" + ").sort().join(" + ") === "terminado ★6 + terminado ★9 1 vegades" && (await quantes()) === N + 1, await una("Dune"));
  await p.evaluate(async () => { const f = MR.store.activas().find((x) => x.titulo === "Dune" && x.nota === 6); await MR.store.eliminar(f.id); }); await quieta();

  /* un cop posada al seu lloc: es pot corregir el títol, o el número, i en recarregar no es perd què deia */
  await nova(diu("He vist dos capítols de The Beer", "He visto dos capítulos de The Beer")); await p.waitForSelector("[data-frase]"); await p.locator("#f-titulo").blur(); await p.waitForSelector("[data-frase-puesta]");
  ok("amb el títol mal escrit no se sap quina és", (await p.locator("[data-duplicado]").count()) === 0);
  await p.fill("#f-titulo", "The Bear"); b = await banda();
  ok("en corregir-lo, sí, i els capítols se sumen als que portava", b.includes(diu("[Posa-hi temporada 2, capítol 7]", "[Poner temporada 2, capítulo 7]")), b);
  await mirar("posada");
  await p.waitForTimeout(500); await c.recarregar(p); await llest(); b = await banda();
  ok("si es recarrega a mig fer, també", b.includes(diu("[Posa-hi temporada 2, capítol 7]", "[Poner temporada 2, capítulo 7]")) && (await p.locator("[data-frase-puesta]").count()) === 1, b);
  await p.click("[data-guardar]"); await tancada(); await quieta();
  ok("…i es desa a la seva fitxa", (await una("The Bear")) === "en_curso ★8 2x7" && (await quantes()) === N, await una("The Bear"));

  /* el que es comparteix des d'una altra aplicació: una frase, el lloc d'un mapa, el capítol que s'està llegint */
  await p.goto(amb({ texto: diu("He jugat 2 hores a l'Elden Ring", "He jugado 2 horas a Elden Ring") })); await llest(); b = await banda();
  ok("una frase compartida, també", b.includes(diu("[Posa-hi 35 h]", "[Poner 35 h]")), b);
  ok("…amb un sol avís", (await p.locator("[data-compartida]").count()) === 0 && (await p.locator("[data-frase-puesta]").count()) === 1);
  await mirar("compartida");
  await p.click("[data-guardar]"); await tancada(); await quieta();
  ok("…i es desa on toca", (await una("Elden Ring")) === "en_curso 35" && (await quantes()) === N, await una("Elden Ring"));
  await p.goto(amb({ texto: "Can Roca\n" + LLOC })); await llest(); b = await banda();
  ok("un lloc que ja tenia sense el punt: l'hi posa", b.includes(diu("[Posa-hi ubicació]", "[Poner ubicación]")), b);
  await p.click("[data-guardar]"); await tancada(); await quieta();
  const roca = await p.evaluate(() => { const f = MR.store.activas().find((x) => x.titulo === "Can Roca"); return JSON.stringify([f.estado, f.nota, f.fin, f.det.punto, !!f.det.mapa]); });
  ok("…i la resta es queda igual", roca === '["terminado",8,"2025-05-05",{"lat":41.9931,"lng":2.8081},true]' && (await quantes()) === N, roca);
  await p.goto(amb({ titulo: "The Test Novel - Chapter 12 | web", enlace: NOVELLA(12) })); await llest(); b = await banda();
  ok("la pàgina del capítol que s'està llegint: el capítol", b.includes(diu("[Posa-hi capítol 12]", "[Poner capítulo 12]")), b);
  await p.click("[data-guardar]"); await tancada(); await quieta();
  ok("…i l'enllaç d'aquell capítol, per seguir des d'allà", (await una("The test novel")) === "en_curso 12" && (await p.evaluate(() => MR.store.activas().find((x) => x.titulo === "The test novel").det.enlace)) === NOVELLA(12) && (await quantes()) === N, await una("The test novel"));
  await p.goto(amb({ titulo: "Dune - IMDb", enlace: "https://www.imdb.com/title/tt1160419/" })); await llest(); await p.waitForSelector("[data-duplicado]"); await p.click("[data-guardar]");
  await p.waitForFunction(() => !document.querySelector("#f-titulo") && document.querySelector(".hoja"));
  ok("i la d'una obra que ja tinc, si no diu res de nou, obre la seva fitxa", (await quantes()) === N && /Dune/.test(await p.textContent(".hoja")));
  await p.keyboard.press("Escape"); await p.waitForFunction(() => !document.querySelector(".hoja"));

  /* el cercador: a la llista i als pendents */
  const cerca = mida.width < 900 ? "#buscar-lista" : "#buscar-global";
  await p.evaluate(() => { location.hash = "fichas"; }); await p.waitForTimeout(300);
  await p.fill(cerca, diu("vaig pel 1105 de one piece", "voy por el 1105 de one piece")); b = await banda();
  ok("en cercar-ho, el mateix, sense obrir cap formulari", b === diu("Ja tens «One Piece» (en curs, capítol 1100). [Posa-hi capítol 1105]", "Ya tienes «One Piece» (en curso, capítulo 1100). [Poner capítulo 1105]"), b);
  ok("…i a sota surt la seva fitxa", (await p.locator(".principal .tarjeta").count()) === 1);
  await mirar("cerca");
  await p.click("[data-accion='duplicado-completar']"); await quieta();
  ok("un toc i ja hi és; al cercador queda el títol", (await una("One Piece")) === "en_curso 1105" && (await p.inputValue(cerca)) === "One Piece" && (await p.locator("[data-duplicado]").count()) === 0, (await una("One Piece")) + " · " + await p.inputValue(cerca));
  await p.evaluate(() => { location.hash = "pendientes"; }); await p.waitForTimeout(300);
  if (await p.locator("#buscar-pendientes").count()) await p.fill("#buscar-pendientes", diu("Ahir vaig veure Parásitos amb l'Anna, un 9", "Ayer vi Parásitos con Ana, un 9"));
  else { await p.evaluate(() => { location.hash = "fichas"; }); await p.waitForTimeout(300); await p.fill(cerca, diu("Ahir vaig veure Parásitos amb l'Anna, un 9", "Ayer vi Parásitos con Ana, un 9")); }
  await p.waitForSelector("[data-duplicado]"); await p.click("[data-accion='duplicado-completar']"); await quieta();
  ok("una de pendent passa a vista, amb el que deia la frase", (await una("Parásitos")) === diu("terminado ★9 Anna", "terminado ★9 Ana") && (await p.evaluate(() => MR.store.activas().find((x) => x.titulo === "Parásitos").fin)) === ahir, await una("Parásitos"));
  await p.evaluate(() => { location.hash = "fichas"; }); await p.waitForTimeout(300);
  await p.fill(cerca, diu("Avui he tornat a veure Parásitos, un 10", "Hoy he vuelto a ver Parásitos, un 10")); await p.waitForSelector("[data-duplicado]"); await p.click("[data-accion='duplicado-repetir']"); await p.waitForSelector("[data-vez-form]");
  ok("i si és una altra vegada, obre la seva fitxa amb la repetició a punt", net(await p.textContent("[data-vez-form] .nota-cifra")) === "10");
  await p.click("[data-accion='guardar-vez']"); await p.waitForFunction(() => !document.querySelector("[data-vez-form]")); await quieta(); await p.keyboard.press("Escape"); await p.waitForFunction(() => !document.querySelector(".hoja"));

  /* unes quantes de cop, enganxades o dictades: el que ja tinc es posa al dia, i unes quantes línies del mateix en fan una */
  const M = await quantes();
  await p.evaluate(() => { location.hash = "ajustes"; }); await p.click("[data-panel='steam'] [data-accion='lista']"); await p.waitForSelector("#l-texto");
  await p.fill("#l-texto", [diu("He vist un altre de The Bear", "He visto otro de The Bear"), diu("Elden Ring 40 h", "Elden Ring 40 h"), diu("He començat Hades 2", "He empezado Hades 2"), diu("Avui he vist Dune, un 10", "Hoy he visto Dune, un 10"), diu("Vaig començar Severance el 3 de maig", "Empecé Severance el 3 de mayo"),
    diu("He acabat Severance, un 9", "He acabado Severance, un 9"), "One Piece 1105"].join("\n"));
  await p.waitForSelector("[data-grupo-traer='avanzan']");
  const files = () => p.evaluate(() => [...document.querySelectorAll("[data-grupo-traer]")].map((g) => g.querySelector("h3").textContent.trim() + ": " + [...g.querySelectorAll("[data-de]")].map((x) => x.dataset.de + " [" + x.querySelector(".fila-sub").textContent.trim() + "]").join(" ")).join(" | "));
  const f0 = (await files()).replace(/ \d+(?=:)/g, "");
  ok("a la llista, el que ja tinc diu què hi canvia", f0.startsWith(diu("Ja els tens: es posen al dia: The Bear [T2 · Cap. 7 → T2 · Cap. 8] Elden Ring [35 h → 40 h] Hades II [Pendent → En curs] Dune [Una altra vegada · ★ 10 · ", "Ya los tienes: se ponen al día: The Bear [T2 · Cap. 7 → T2 · Cap. 8] Elden Ring [35 h → 40 h] Hades II [Pendiente → En curso] Dune [Otra vez · ★ 10 · ")), f0);
  ok("…i dues línies de la mateixa cosa en són una", (f0.match(/Severance \[/g) || []).length === 1 && /Severance \[(?:Inici: 3 maig|Desde 3 may) \d{4} · ★ 9\]/.test(f0) && (await p.locator("[data-iguales]").count()) === 1, f0);
  await p.evaluate(() => { document.activeElement.blur(); document.querySelector("[data-grupo-traer='avanzan']").scrollIntoView({ block: "center" }); }); await mirar("llista");
  await p.click("[data-de='Elden Ring'] .elegir-marca"); await p.click("[data-accion='lista-guardar']"); await p.waitForSelector("#l-texto", { state: "detached" }); await quieta();
  ok("es desa el que s'ha deixat marcat", (await una("The Bear")) === "en_curso ★8 2x8" && (await una("Elden Ring")) === "en_curso 35" && (await una("Hades II")) === "en_curso" && (await una("Dune")) === "terminado ★9 2 vegades" && (await una("Severance")) === "terminado ★9" && (await quantes()) === M + 1,
    [await una("The Bear"), await una("Elden Ring"), await una("Hades II"), await una("Dune"), await una("Severance"), await quantes() - M].join(" · "));
  ok("…i es diu quantes", (await avis()).startsWith(diu("1 fitxa afegida · 3 posades al dia", "1 ficha añadida · 3 puestas al día")), await avis());
  await desfes();
  ok("i es desfà tot de cop", (await una("The Bear")) === "en_curso ★8 2x7" && (await una("Hades II")) === "pendiente" && (await una("Dune")) === "terminado ★9 1 vegades" && (await quantes()) === M, [await una("The Bear"), await una("Hades II"), await una("Dune"), await quantes() - M].join(" · "));

  const falten = await p.evaluate(() => Array.from(MR.faltan || []));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 5).join(" | "));
  const errors = D.errors.filter((e) => !/Failed to load resource/.test(e));
  ok("sense errors a la consola", errors.length === 0, errors.slice(0, 4).join(" || "));
  await D.ctx.close();
}

(async () => {
  const navegador = await c.chromium.launch();
  await lectura(navegador);
  await recorregut(navegador, "mobil", c.MOBIL);
  await recorregut(navegador, "ordinador-fosc-castella", c.ORDINADOR, { tema: "dark", idioma: "es" });
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
