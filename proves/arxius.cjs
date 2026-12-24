/* Portar els llibres de Goodreads i les pel·lícules de Letterboxd amb el fitxer que en donen. La capçalera de Goodreads és la
   d'un fitxer de debò; les obres són inventades. A mida de mòbil, i d'ordinador en fosc i castellà. */
const zlib = require("zlib"), c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";
const GR = `Book Id,Title,Author,Author l-f,Additional Authors,ISBN,ISBN13,My Rating,Average Rating,Publisher,Binding,Number of Pages,Year Published,Original Publication Year,Date Read,Date Added,Bookshelves,Bookshelves with positions,Exclusive Shelf,My Review,Spoiler,Private Notes,Read Count,Owned Copies
11,"El far, provat (La costa, #1)",Anna  Provada,"Provada, Anna",,"=""0865477043""","=""9780865477049""",5,4.03,Casa,Paperback,310,2006,2006,2021/05/31,2021/04/24,,,read,"Molt bo.<br/>I diu ""adéu"" &amp; ja està.",,,1,0
12,Llibre pendent,Joan Provat,"Provat, Joan",,"=""""","=""""",0,3.9,Casa,Kindle Edition,120,2010,2010,,2022/01/02,to-read,to-read (#1),to-read,,,,0,0
13,Llibre a mitges,Joan Provat,"Provat, Joan",,"=""""","=""""",0,3.9,Casa,Kindle Edition,,2010,2010,,2023/01/02,,,currently-reading,,,,1,0
14,Llibre deixat,Joan Provat,"Provat, Joan",,"=""""","=""""",2,3.9,Casa,Audible Audio,,2010,2010,,2020/01/02,,,did-not-finish,,,,0,0
15,Ja el volia,Joan Provat,"Provat, Joan",,"=""""","=""""",4,3.9,Casa,Hardcover,200,2010,2010,2024/02/03,2020/01/02,,,read,,,,1,0
`;
const LB = {
  "watched.csv": "Date,Name,Year,Letterboxd URI\n2024-05-01,La casa provada,2001,https://boxd.it/a\n2024-05-02,Sense dia,1999,https://boxd.it/b\n2024-05-03,El remake,1984,https://boxd.it/c\n2024-05-03,El remake,2021,https://boxd.it/d\n",
  "ratings.csv": "Date,Name,Year,Letterboxd URI,Rating\n2024-05-02,Sense dia,1999,https://boxd.it/b,3.5\n2024-05-02,La casa provada,2001,https://boxd.it/a,5\n",
  "diary.csv": "Date,Name,Year,Letterboxd URI,Rating,Rewatch,Tags,Watched Date\n2023-01-02,La casa provada,2001,https://boxd.it/x,4,,,2023-01-01\n2024-05-01,La casa provada,2001,https://boxd.it/y,5,Yes,,2024-04-30\n",
  "reviews.csv": "Date,Name,Year,Letterboxd URI,Rating,Rewatch,Review,Tags,Watched Date\n2024-05-01,La casa provada,2001,https://boxd.it/y,5,Yes,\"Millor, encara\",,2024-04-30\n",
  "watchlist.csv": "Date,Name,Year,Letterboxd URI\n2024-06-01,Per veure,2020,https://boxd.it/e\n",
  "deleted/diary.csv": "Date,Name,Year,Letterboxd URI,Rating,Rewatch,Tags,Watched Date\n2023-01-02,Esborrada,2001,https://boxd.it/z,4,,,2023-01-01\n",
  "profile.csv": "Date Joined,Username\n2020-01-01,prova\n"
};
/* un .zip de debò: cada fitxer comprimit (el primer, tal qual) i l'índex al final */
function zip(fitxers) {
  const parts = [], index = []; let on = 0;
  Object.entries(fitxers).forEach(([nom, text], i) => {
    const n = Buffer.from(nom), cru = Buffer.from(text), dades = i ? zlib.deflateRawSync(cru) : cru, cap = Buffer.alloc(30), ent = Buffer.alloc(46);
    cap.writeUInt32LE(0x04034b50, 0); cap.writeUInt16LE(20, 4); cap.writeUInt16LE(i ? 8 : 0, 8); cap.writeUInt32LE(zlib.crc32 ? zlib.crc32(cru) : 0, 14); cap.writeUInt32LE(dades.length, 18); cap.writeUInt32LE(cru.length, 22); cap.writeUInt16LE(n.length, 26);
    ent.writeUInt32LE(0x02014b50, 0); cap.copy(ent, 6, 4, 30); ent.writeUInt32LE(on, 42);
    parts.push(cap, n, dades); index.push(ent, n); on += 30 + n.length + dades.length;
  });
  const ix = Buffer.concat(index), fi = Buffer.alloc(22);
  fi.writeUInt32LE(0x06054b50, 0); fi.writeUInt16LE(index.length / 2, 8); fi.writeUInt16LE(index.length / 2, 10); fi.writeUInt32LE(ix.length, 12); fi.writeUInt32LE(on, 16);
  return Buffer.concat([...parts, ix, fi]);
}

async function recorregut(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  console.log("\n== arxius · " + nom);
  await c.netejar(); await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina;
  const mirar = async (n) => { const x = await c.desbordaments(p); ok("sense desbordaments: " + n, x.length === 0, x.join(" | ")); await c.captura(p, "arxius-" + n + "-" + nom); };
  const fitxer = (name, cos, mimeType) => ({ name, mimeType: mimeType || "text/csv", buffer: Buffer.from(cos) });
  const posar = (f) => p.setInputFiles("[data-archivo-web]", f);
  const files = () => p.evaluate(() => [...document.querySelectorAll("[data-grupo-traer]")].map((g) => g.dataset.grupoTraer + ":" + [...g.querySelectorAll("[data-de]")].map((x) => x.dataset.de).join("+")).join("|"));
  const una = (titol) => p.evaluate((x) => { const f = MR.store.activas().find((y) => y.titulo === x); return f && { e: f.estado, fi: f.fin, n: f.nota, o: f.opinion, d: f.det, v: (f.veces || []).map((y) => [y.fecha, y.nota, y.comentario].join()).join("|") }; }, titol);
  const quieta = async () => { await p.waitForFunction(() => MR.store.estado.guardando === 0 && MR.store.estado.sinSubir === 0); await p.waitForTimeout(300); };
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU); await p.waitForSelector("[data-traer]");
  await p.evaluate(() => MR.store.guardarVarias([Object.assign(MR.fichaNueva("libros"), { titulo: "Ja el volia", estado: "pendiente", opinion: "Me'l van recomanar" })]));

  /* Goodreads */
  await p.evaluate(() => { location.hash = "ajustes"; }); await p.waitForSelector("[data-panel='steam']");
  const llocs = await p.evaluate(() => [...document.querySelectorAll("[data-panel='steam'] [data-accion]")].map((b) => ({ id: b.dataset.accion, alt: b.getBoundingClientRect().height, y: b.getBoundingClientRect().top, sub: b.querySelector(".fila-sub").textContent })));
  ok("a la configuració, un lloc per fila, amb el que en ve i prou alt per prémer-lo", llocs.map((x) => x.id).join() === "steam,playnite,anilist,goodreads,letterboxd" && llocs.every((x, i) => x.sub && x.alt >= 44 && (!i || x.y > llocs[i - 1].y)), JSON.stringify(llocs));
  await p.click("[data-panel='steam'] [data-accion='goodreads']"); await p.waitForSelector("[data-archivo='pedir']");
  await mirar("goodreads");
  await posar(fitxer("foto.csv", "hola,adeu\n1,2\n")); await p.waitForSelector("[data-archivo] [role='alert']");
  ok("si no és el fitxer, ho diu i es pot tornar a triar", await p.locator("[data-accion='archivo-elegir']:not([disabled])").count() === 1);
  await posar(fitxer("goodreads_library_export.csv", "\uFEFF" + GR.replace(/\n/g, "\r\n"))); await p.waitForSelector("[data-archivo='lista']");
  ok("cada llibre surt al seu estat, sense la saga al títol", (await files()) === "abandonado:Llibre deixat|terminado:El far, provat|en_curso:Llibre a mitges|pendiente:Llibre pendent", await files());
  ok("el que ja era pendent surt a part", (await p.textContent("[data-archivo='acaban']")).includes("Ja el volia"));
  await mirar("llibres");
  await p.click("[data-de='Llibre deixat'] .elegir-marca");
  await p.click("[data-accion='archivo-guardar']"); await p.waitForSelector("[data-archivo='hecho']"); await mirar("fet");
  await p.click("[data-accion='archivo-ahora-no']"); await quieta();
  let f = await una("El far, provat");
  ok("ve amb la data, la nota sobre 10, la crítica neta, l'autor, les pàgines i el format", f && f.e === "terminado" && f.fi === "2021-05-31" && f.n === 10 && f.o === "Molt bo.\nI diu \"adéu\" & ja està." && f.d.autor === "Anna Provada" && f.d.paginas === 310 && f.d.formato === "papel", JSON.stringify(f));
  f = await una("Ja el volia");
  ok("el pendent passa a acabat amb la data i la nota, i la teva opinió no es toca", f.e === "terminado" && f.fi === "2024-02-03" && f.n === 8 && f.o === "Me'l van recomanar", JSON.stringify(f));
  ok("el que no es marca no es desa, i el pendent no porta nota", !(await una("Llibre deixat")) && (await una("Llibre pendent")).n === null && !(await una("Llibre a mitges")).fi);
  await p.click("[data-panel='steam'] [data-accion='goodreads']"); await posar(fitxer("goodreads_library_export.csv", GR)); await p.waitForSelector("[data-archivo='lista']");
  ok("repetir-ho no duplica res, i el que es va deixar surt sense marcar", (await files()) === "abandonado:Llibre deixat" && (await p.getAttribute("[data-de='Llibre deixat'] .elegir-marca", "aria-pressed")) === "false" && (await p.locator("[data-archivo='acaban']").count()) === 0, await files());
  await p.keyboard.press("Escape"); await p.waitForSelector("[data-archivo]", { state: "detached" }); await p.waitForTimeout(300);

  /* Letterboxd: el .zip sencer */
  await p.click("[data-panel='steam'] [data-accion='letterboxd']"); await p.waitForSelector("[data-archivo='pedir']"); await mirar("letterboxd");
  await posar(fitxer("trencat.zip", "PK trencat", "application/zip")); await p.waitForSelector("[data-archivo] [role='alert']");
  ok("un .zip trencat no fa caure res", true);
  await posar(fitxer("letterboxd-prova.zip", zip(LB), "application/zip")); await p.waitForSelector("[data-archivo='lista']");
  const surt = await files();
  ok("del .zip surten les vistes i les pendents, i no les esborrades", surt === "terminado:El remake+El remake+La casa provada+Sense dia|pendiente:Per veure", surt);
  await mirar("pellicules");
  await p.click("[data-accion='archivo-guardar']"); await p.waitForSelector("[data-archivo='hecho']"); await quieta();
  f = await una("La casa provada");
  ok("la primera vegada és la fitxa, i la segona, una repetició amb la crítica", f && f.fi === "2023-01-01" && f.n === 8 && f.v === "2024-04-30,10,Millor, encara" && f.d.estreno === 2001, JSON.stringify(f));
  f = await una("Sense dia"); ok("sense diari, porta la nota i cap data inventada", f.n === 7 && f.fi === null, JSON.stringify(f));
  const n = () => p.evaluate(() => MR.store.activas().filter((x) => x.categoria === "peliculas").length);
  ok("dues pel·lícules amb el mateix títol i un altre any són dues", (await n()) === 5, await n());
  await p.click("[data-accion='archivo-deshacer']"); await p.waitForFunction(() => !MR.store.activas().some((x) => x.categoria === "peliculas"));
  ok("i es pot desfer", true); await quieta();
  await p.click("[data-panel='steam'] [data-accion='letterboxd']"); await posar([fitxer("watchlist (1).csv", LB["watchlist.csv"]), fitxer("ratings.csv", LB["ratings.csv"])]); await p.waitForSelector("[data-archivo='lista']");
  ok("amb els .csv solts també va", /Per veure/.test(await files()) && /Sense dia/.test(await files()), await files());
  await p.click("[data-accion='archivo-guardar']"); await p.waitForSelector("[data-archivo='hecho']"); await p.click("[data-accion='archivo-portadas']"); await p.waitForSelector("[data-portadas]");
  ok("en acabar es poden buscar les portades", true);

  /* els títols: allà són en anglès; els coneguts surten en castellà i no es dupliquen */
  await p.keyboard.press("Escape"); await p.waitForSelector("[data-portadas]", { state: "detached" }); await quieta();
  await p.evaluate(() => MR.store.guardarVarias([["El viaje de Chihiro", "pendiente"], ["The Shining", "terminado"]].map((x) => Object.assign(MR.fichaNueva("peliculas"), { titulo: x[0], estado: x[1] }))));
  const cap = "Date,Name,Year,Letterboxd URI\n", vistes = cap + "2024-01-05,Spirited Away,2001,u\n2024-01-04,The Shining,1980,u\n2024-01-03,Jaws,1975,u\n2024-01-02,Jaws,2012,u\n2024-01-01,Inception,2010,u\n";
  await p.click("[data-panel='steam'] [data-accion='letterboxd']"); await posar(fitxer("watched.csv", vistes)); await p.waitForSelector("[data-archivo='lista']");
  ok("els coneguts surten en castellà, si l'any també hi casa", (await files()) === "terminado:Tiburón+Jaws+Origen", await files());
  ok("«Spirited Away» és «El viaje de Chihiro», que ja era pendent", (await p.textContent("[data-archivo='acaban']")).includes("El viaje de Chihiro"));
  ok("i sota hi ha el títol d'allà", /Jaws/.test(await p.textContent("[data-de='Tiburón'] .fila-sub")));
  await mirar("titols");
  await p.click("[data-accion='titulos-aqui']"); ok("es poden deixar en anglès", (await files()) === "terminado:Jaws+Jaws+Inception", await files());
  await p.click("[data-accion='titulos-aqui']"); await p.click("[data-accion='archivo-guardar']"); await p.waitForSelector("[data-archivo='hecho']"); await quieta();
  ok("i es desen amb el nom triat", (await una("Origen")) && (await una("Tiburón")) && (await una("El viaje de Chihiro")).e === "terminado" && !(await una("Inception")));
  await p.click("[data-accion='archivo-ahora-no']");
  ok("els llibres casen per l'autor", await p.evaluate(() => MR.tituloAqui("libros", "The Hobbit", "J.R.R. Tolkien") === "El hobbit" && MR.tituloAqui("libros", "The Hobbit", "Un altre") === "" && MR.tituloAqui("libros", "One Hundred Years of Solitude", "Gabriel García Márquez") === "Cien años de soledad"));

  /* i a la resta de la web: es troba amb l'altre nom, i en apuntar-la a mà avisa que ja hi és */
  ok("en cercar, val qualsevol dels dos noms", await p.evaluate(() => { const f = (t) => MR.store.activas().find((x) => x.titulo === t); return MR.cercania(f("El viaje de Chihiro"), "spirited") === 1 && MR.cercania(f("The Shining"), "resplandor") === 1 && MR.cercania(f("Jaws"), "tiburon") === 4; }));
  await p.evaluate(() => { location.hash = "peliculas"; }); await p.waitForSelector(".rejilla .tarjeta");
  await p.click(mida === c.MOBIL ? ".nav-mas" : ".lateral .boton"); await p.waitForSelector("#f-titulo"); await p.fill("#f-titulo", "El resplandor"); await p.waitForSelector("[data-duplicado]");
  ok("en apuntar «El resplandor» avisa que ja hi ha «The Shining»", /The Shining/.test(await p.textContent("[data-duplicado]"))); await mirar("altre-nom");

  const falten = await p.evaluate(() => Array.from(MR.faltan || [])), errors = D.errors.filter((e) => !/Failed to load resource|ERR_|Access to fetch|CORS/.test(e));
  ok("cap text sense traduir ni errors", falten.length === 0 && errors.length === 0, falten.join(" | ") + errors.join(" | "));
  await D.ctx.close();
}

(async () => {
  const navegador = await c.chromium.launch();
  await recorregut(navegador, "mobil", c.MOBIL);
  await recorregut(navegador, "ordinador-fosc-castella", c.ORDINADOR, { tema: "dark", idioma: "es" });
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
