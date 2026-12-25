/* Una llista ja escrita (la nota del mòbil, un missatge, un full de càlcul): què s'entén de cada línia i tot el camí, des
   d'enganxar-la fins a desar-la o desfer-ho. A mida de mòbil, i d'ordinador en fosc i castellà. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";
const amb = (o) => c.WEB + (c.WEB.endsWith("/") ? "" : "/") + "?" + new URLSearchParams(o);

/* [categoria triada, el que s'enganxa, el que en surt: una línia per fitxa]. La triada és «pendent». */
const LINIES = [
  ["peliculas", "- Dune (2021) 9/10", "terminado Dune nota=9 estreno=2021"],
  ["peliculas", "1. Alien: 8,5", "terminado Alien nota=8.5"],
  ["peliculas", "Hereditary, 7", "terminado Hereditary nota=7"],
  ["peliculas", "La haine;8", "terminado La haine nota=8"],
  ["peliculas", "Up ★★★★½", "terminado Up nota=9"],
  ["peliculas", "Jaws 4★", "terminado Jaws nota=8"],
  ["peliculas", "Ran ★ 8,5", "terminado Ran nota=8.5"],
  ["peliculas", "Interstellar 12/05/2024", "terminado Interstellar fin=2024-05-12"],
  ["peliculas", "Perfect days, marzo de 2024", "terminado Perfect days fin=2024-03"],
  ["peliculas", "✅ Parásitos", "terminado Parásitos"],
  ["peliculas", "[x] Origen\n[ ] Tenet", "terminado Origen\npendiente Tenet"],
  ["peliculas", "☐ Memento 9/10", "pendiente Memento opinion=★ 9"],
  ["peliculas", "❤️ Amélie", "pendiente Amélie favorita"],
  ["peliculas", "Heat - me la recomendó Marta", "pendiente Heat de=Marta"],
  ["peliculas", "Dune (Denis Villeneuve)", "pendiente Dune director=Denis Villeneuve"],
  ["peliculas", "Roma (Netflix)", "pendiente Roma donde=Netflix"],
  ["peliculas", "Her (Drama, Romance) 9/10 (2013)", "terminado Her nota=9 estreno=2013 genero=Drama+Romance"],
  /* el que és del títol s'hi queda */
  ["peliculas", "Blade Runner 2049", "pendiente Blade Runner 2049"],
  ["peliculas", "Misión: Imposible - Fallout", "pendiente Misión: Imposible - Fallout"],
  ["peliculas", "Birdman (La inesperada virtud)", "pendiente Birdman (La inesperada virtud)"],
  ["peliculas", "(500) días juntos", "pendiente (500) días juntos"],
  ["peliculas", "22/11/63", "pendiente 22/11/63"],
  ["peliculas", "M*A*S*H\n*Akira*\n«Drive»\ntoy story 3", "pendiente M*A*S*H\npendiente Akira\npendiente Drive\npendiente Toy story 3"],
  ["peliculas", "Rocky 2\nRocky 3\nRocky 4", "pendiente Rocky 2\npendiente Rocky 3\npendiente Rocky 4"],
  ["peliculas", "Dune 2\nGladiator 2\nJoker 2", "pendiente Dune 2\npendiente Gladiator 2\npendiente Joker 2"],
  /* si gairebé totes acaben en un número, és el mateix a totes */
  ["peliculas", "Dune 9\nAlien 8,5\nMatrix 10\nUp", "terminado Dune nota=9\nterminado Alien nota=8.5\nterminado Matrix nota=10\npendiente Up"],
  ["peliculas", "Dune 2021\nAlien 1979\nMatrix 1999", "pendiente Dune estreno=2021\npendiente Alien estreno=1979\npendiente Matrix estreno=1999"],
  ["manga", "One Piece 1100\nMob Psycho 100\nBerserk 373\nKingdom 800", "en_curso One Piece voy=1100capitulo\npendiente Mob Psycho 100\nen_curso Berserk voy=373capitulo\nen_curso Kingdom voy=800capitulo"],
  ["videojuegos", "Series:\nDark 8\nLost 9\nThe Wire 10\nManga:\nmonster 10\nManhwa:\ntower of god 550\nPelis:\nDune 2",
    "series terminado Dark nota=8\nseries terminado Lost nota=9\nseries terminado The Wire nota=10\nmanga terminado Monster nota=10\nmanhwa en_curso Tower of god voy=550capitulo\npeliculas pendiente Dune 2"],
  ["manga", "one piece 1100", "en_curso One piece voy=1100capitulo"],
  ["manga", "Mob Psycho 100\nEyeshield 21", "pendiente Mob Psycho 100\npendiente Eyeshield 21"],
  /* per on vas */
  ["series", "The Bear T2 E5", "en_curso The Bear voy=2x5capitulo"],
  ["series", "Lost 2x05", "en_curso Lost voy=2x5capitulo"],
  ["series", "✅ Dark T3", "terminado Dark temporadas=3"],
  ["series", "The Wire 5 temporadas 10/10", "terminado The Wire nota=10 temporadas=5"],
  ["series", "The 100", "pendiente The 100"],
  ["libros", "Shogun 120/1200", "en_curso Shogun voy=120pagina paginas=1200"],
  ["libros", "Sapiens 45%", "en_curso Sapiens voy=45porcentaje"],
  ["manga", "Kingdom 45/80", "en_curso Kingdom voy=45capitulo total='80'"],
  ["manga", "Monster tomo 12", "en_curso Monster voy=12tomo"],
  ["videojuegos", "Stardew Valley 120 h", "en_curso Stardew Valley horas=120"],
  ["videojuegos", "Elden Ring (PS5) 9,5/10", "terminado Elden Ring nota=9.5 plataforma=PS5"],
  ["videojuegos", "Celeste 100%", "terminado Celeste completo=true"],
  /* de qui és i on és */
  ["libros", "1984 - George Orwell", "pendiente 1984 autor=George Orwell"],
  ["libros", "Orgullo y prejuicio, Jane Austen", "pendiente Orgullo y prejuicio autor=Jane Austen"],
  ["libros", "El león, la bruja y el armario", "pendiente El león, la bruja y el armario"],
  ["libros", "Harry Potter - La piedra filosofal", "pendiente Harry Potter - La piedra filosofal"],
  ["comer", "Can Provat, Barcelona 8/10", "terminado Can Provat nota=8 ciudad=Barcelona"],
  ["comer", "Ca la Prova, Carrer Major 46, 08001 Barcelona", "pendiente Ca la Prova direccion=Carrer Major 46 ciudad=Barcelona"],
  ["comer", "Bar Dos\nCarrer Major 3, Girona\nhttps://maps.app.goo.gl/DeF", "pendiente Bar Dos direccion=Carrer Major 3 ciudad=Girona mapa=https://maps.app.goo.gl/DeF"],
  ["viajes", "Roma, Italia\nLisboa 2019\nJapón", "pendiente Roma pais=Itàlia\nterminado Lisboa 2019 fin=2019\npendiente Japón pais=Japó"],
  /* on es mira, a què es juga, en què es llegeix i què s'hi menja, amb els altres noms que tenen */
  ["series", "The Bear (Disney Plus)\nFallout - Amazon Prime\nThe Last of Us (HBO)\nMerlí (TV3)\nTed Lasso (apple tv)", "pendiente The Bear plataforma=Disney+\npendiente Fallout plataforma=Prime Video\npendiente The Last of Us plataforma=HBO Max\npendiente Merlí plataforma=3Cat\npendiente Ted Lasso plataforma=Apple TV+"],
  ["videojuegos", "Elden Ring - PlayStation 5\nCeleste (Play 4)\nHades (Nintendo Switch)\nHalo (Xbox Series X|S)\nBraid (Steam)\nZelda (Nintendo)", "pendiente Elden Ring plataforma=PS5\npendiente Celeste plataforma=PS4\npendiente Hades plataforma=Switch\npendiente Halo plataforma=Xbox Series\npendiente Braid plataforma=PC\npendiente Zelda (Nintendo)"],
  ["libros", "Dune (Kindle)\nEmma (ebook)\nUlises (tapa dura)\nPatria (Tusquets, 2016)\nDrácula (en papel)", "pendiente Dune formato=ebook\npendiente Emma formato=ebook\npendiente Ulises formato=papel\npendiente Patria\npendiente Drácula formato=papel"],
  ["comer", "La Prova (Japonés), Girona\nEl Tast (cocina italiana)\nCan Prova (Olot)", "pendiente La Prova cocina=Japonesa ciudad=Girona\npendiente El Tast cocina=Italiana\npendiente Can Prova ciudad=Olot"],
  ["peliculas", "Barbie (en el cine)\nAlien (DVD)", "pendiente Barbie donde=Cine\npendiente Alien donde=Blu-ray o DVD"],
  /* …i sense separar-ho del títol, si no pot ser cap altra cosa o el que queda és un títol conegut */
  ["series", "Dark en Netflix\nUna cosa rara HBO Max\nThe Bear Disney+ 9/10", "pendiente Dark plataforma=Netflix\npendiente Una cosa rara plataforma=HBO Max\nterminado The Bear nota=9 plataforma=Disney+"],
  ["videojuegos", "Una cosa rara PS5\nUna altra Switch\nCeleste en Steam", "pendiente Una cosa rara plataforma=PS5\npendiente Una altra plataforma=Switch\npendiente Celeste plataforma=PC"],
  ["series", "Sonic Prime\nTransformers: Prime\nEl mundo de Disney\nVisible: Out on Television", "pendiente Sonic Prime\npendiente Transformers: Prime\npendiente El mundo de Disney\npendiente Visible: Out on Television"],
  ["peliculas", "Mad Max\nUna noche en el cine\nBarbie en el cine", "pendiente Mad Max\npendiente Una noche en el cine\npendiente Barbie donde=Cine"],
  ["videojuegos", "Kill Switch\nMetroid Prime", "pendiente Kill Switch\npendiente Metroid Prime"],
  /* més d'una cosa al mateix parèntesi: totes o cap */
  ["peliculas", "Dune (Denis Villeneuve, 2021)\nHer (2013, HBO Max)\nRan (2017, en coreano)", "pendiente Dune estreno=2021 director=Denis Villeneuve\npendiente Her estreno=2013 donde=HBO Max\npendiente Ran (2017, en coreano)"],
  ["videojuegos", "Hades (PS5/PC)\nBraid (Switch, 9)", "pendiente Hades plataforma=PS5\nterminado Braid nota=9 plataforma=Switch"],
  ["libros", "Buenos presagios (Terry Pratchett, Neil Gaiman)\nEl imperio final (Mistborn, 1)", "pendiente Buenos presagios autor=Terry Pratchett, Neil Gaiman\npendiente El imperio final (Mistborn, 1)"],
  /* les capçaleres diuen de què és i en quin estat */
  ["videojuegos", "Pelis por ver:\nDune\n\nLeídos 2023:\nEmma 7/10\nSeries: Dark, Lost\nRecomanades per la Marta:\nThe Wire",
    "peliculas pendiente Dune\npeliculas terminado Emma nota=7 fin=2023\nseries pendiente Dark\nseries pendiente Lost\nseries pendiente The Wire de=Marta"],
  ["libros", "Leyendo:\nDune 12/05/2024", "en_curso Dune inicio=2024-05-12"],
  /* d'on ve: un xat, una sola línia, un full de càlcul, enllaços */
  ["peliculas", "[24/12, 10:33] Anna: La sociedad de la nieve\n24/12/26, 10:33 - Pol: Matrix", "pendiente La sociedad de la nieve\npendiente Matrix"],
  ["peliculas", "Dune, Alien, Matrix y Origen", "pendiente Dune\npendiente Alien\npendiente Matrix\npendiente Origen"],
  ["peliculas", "Dune, Alien, etc.", "pendiente Dune\npendiente Alien"],
  ["peliculas", "Título\tNota\tAño\nDune\t9\t2021\nAlien\t\t1979", "terminado Dune nota=9 estreno=2021\npendiente Alien estreno=1979"],
  ["peliculas", "1\tDune\n2\tAlien\n300\t9", "pendiente Dune\npendiente Alien\nterminado 300 nota=9"],
  ["peliculas", "https://exemple.cat/film/perfect-days/\nhttps://exemple.cat/tt1160419/", "pendiente Perfect Days opinion=https://exemple.cat/film/perfect-days/\npendiente exemple.cat/tt1160419 opinion=https://exemple.cat/tt1160419/"],
  ["peliculas", " \n—\n...\n", ""]
];

/* Una llista barrejada: [la categoria que hi havia, com (el que diu MR.leerLista), el que s'enganxa, la categoria que queda i la de cada
   cosa: «*» si se l'ha emportada el títol, «!» si ho diu la mateixa llista] */
const BARREJA = "Breaking Bad 9/10\nElden Ring\nOne Piece 1100\nDune\nThe Bear T2 E5\nHollow Knight (Switch)\nBerserk cap 300\nOrigen (2010)\nEls pilars del nord";
const BARREJADES = [
  ["videojuegos", "adivina", BARREJA, "videojuegos: Breaking Bad=series* · Elden Ring=videojuegos · One Piece=manga* · Dune=peliculas* · The Bear=series* · Hollow Knight=videojuegos · Berserk=manga* · Origen=peliculas* · Els pilars del nord=videojuegos"],
  ["libros", "todo", "Dune\nElden Ring", "libros: Dune=libros · Elden Ring=libros"],
  ["libros", "resto", "Dune\nElden Ring\nUna cosa", "libros: Dune=peliculas* · Elden Ring=videojuegos* · Una cosa=libros"],
  /* si gairebé tot és d'una categoria, la llista és d'aquella: el que és de dues, també, i el llibre o l'anime d'una altra, també */
  ["videojuegos", "adivina", "Matrix\nEl padrino\nDune\nParásitos\nCoco 8/10\nSilent Hill\nCarrie\nLa que no coneix ningú", "peliculas: Matrix=peliculas · El padrino=peliculas · Dune=peliculas · Parásitos=peliculas · Coco=peliculas · Silent Hill=peliculas · Carrie=peliculas · La que no coneix ningú=peliculas"],
  ["videojuegos", "adivina", "1984 - George Orwell\nDune\nDrácula\nEl padrino\nIt\nUn de rar", "libros: 1984=libros · Dune=libros · Drácula=libros · El padrino=libros · It=libros · Un de rar=libros"],
  ["series", "adivina", "Fallout\nHalo\nFar Cry 6\nPokémon\nZelda\nFinal Fantasy XI\nHades", "videojuegos: Fallout=videojuegos · Halo=videojuegos · Far Cry 6=videojuegos · Pokémon=videojuegos · Zelda=videojuegos · Final Fantasy XI=videojuegos · Hades=videojuegos"],
  ["series", "adivina", "Fallout\nDark\nLost\nSeverance\nElden Ring", "series: Fallout=series · Dark=series · Lost=series · Severance=series · Elden Ring=videojuegos*"],
  /* si no es coneix res, es queda on era */
  ["manga", "adivina", "Una cosa rara\nUna altra", "manga: Una cosa rara=manga · Una altra=manga"],
  /* un restaurant es pot dir «Origen»: els llocs hi segueixen sent, si no és que gairebé tot són títols */
  ["comer", "adivina", "Casa Lucio\nOrigen\nEl Celler\nBar Pepe\nCoco", "comer: Casa Lucio=comer · Origen=comer · El Celler=comer · Bar Pepe=comer · Coco=comer"],
  ["comer", "adivina", "Dark\nOrigen\nElden Ring\nBar Pepe", "comer: Dark=series* · Origen=peliculas* · Elden Ring=videojuegos* · Bar Pepe=comer"],
  ["comer", "adivina", "Matrix\nOrigen\nParásitos\nUna peli rara", "peliculas: Matrix=peliculas · Origen=peliculas · Parásitos=peliculas · Una peli rara=peliculas"],
  /* el que se'n fa també diu de què és: el que està per llegir no és una pel·lícula */
  ["videojuegos", "adivina", "Para ver:\nDune\nUna cosa rara\nPara leer:\nDune\nBerserk\nUna altra\nPer jugar:\nElden Ring\nUn joc rar", "videojuegos: Dune=peliculas* · Una cosa rara=peliculas* · Dune=libros* · Berserk=manga* · Una altra=libros* · Elden Ring=videojuegos · Un joc rar=videojuegos"],
  ["manga", "adivina", "Por leer:\nUn de rar\nUn altre", "manga: Un de rar=manga · Un altre=manga"],
  ["series", "adivina", "Leer: Dune, 1984", "libros: Dune=libros · 1984=libros"],
  ["videojuegos", "adivina", "Pelis por ver:\nDune\nLeídos 2023:\nEmma 7/10\nTerminados:\nIt", "libros: Dune=peliculas! · Emma=libros · It=libros"],
  /* i un parèntesi ho diu d'una sola línia, amb qualsevol llista */
  ["videojuegos", "adivina", "Dune (libro) 8/10\nDune (2021) (peli)\nThe Last of Us (la serie)\nThe Last of Us (PS5)\nOne Piece (anime)\nCasa Lucio (bar)", "videojuegos: Dune=libros! · Dune=peliculas! · The Last of Us=series! · The Last of Us=videojuegos · One Piece=series! · Casa Lucio=comer!"],
  ["peliculas", undefined, "Dune (llibre)\nElden Ring\nBirdman (La inesperada virtud)", "peliculas: Dune=libros! · Elden Ring=peliculas · Birdman (La inesperada virtud)=peliculas"],
  /* …i on es mira, a què es juga o en què es llegeix, encara que el títol no es conegui */
  ["series", "adivina", "Una cosa rara (PS5)\nUna altra (Play 5)\nI una més", "videojuegos: Una cosa rara=videojuegos · Una altra=videojuegos · I una més=videojuegos"],
  ["videojuegos", "adivina", "Severance (Apple TV)\nUna cosa (Kindle)\nUna cosa rara en Netflix\nThe Witcher (Netflix)\nThe Witcher (PS4)", "series: Severance=series · Una cosa=libros* · Una cosa rara=series · The Witcher=series · The Witcher=videojuegos*"],
  ["peliculas", "adivina", "Una cosa rara en Netflix", "peliculas: Una cosa rara=peliculas"],
  /* una sola línia amb comes: si se'n coneixen dos, són dues coses encara que siguin llibres */
  ["libros", "adivina", "Dune, Drácula", "libros: Dune=libros · Drácula=libros"],
  ["libros", "adivina", "Emma, Jane Austen", "libros: Emma=libros"],
  /* enllaços: cada pàgina diu de què és i com es diu, soles o amb el que s'hi hagi escrit */
  ["series", "adivina", "https://store.steampowered.com/app/1245620/ELDEN_RING/\nhttps://www.justwatch.com/es/serie/the-bear\nhttps://letterboxd.com/film/perfect-days-2023/\nhttps://www.casadellibro.com/libro-la-sombra-del-viento/9788408163381/3090010\nhttps://myanimelist.net/manga/2/Berserk\nMira «Dark» en Netflix https://www.netflix.com/es/title/80100172\n- El far 9/10 https://www.goodreads.com/book/show/1.El_far\nCan Prova, Girona https://maps.app.goo.gl/AbC",
    "series: Elden Ring=videojuegos! · The Bear=series! · Perfect Days=peliculas! · La sombra del viento=libros! · Berserk=manga* · Dark=series · El far=libros! · Can Prova=comer!"]
];

async function lectura(navegador) {
  console.log("\n== escrita · què s'entén de cada línia");
  const D = await c.dispositiu(navegador, c.MOBIL), p = D.pagina;
  await p.goto(c.WEB); await p.waitForFunction(() => window.MR && MR.leerLista);
  const surt = await p.evaluate((casos) => casos.map(([cat, text]) => MR.leerLista(text, cat, "pendiente").map((x) => {
    const f = x.ficha, v = (k, y) => k === "voy" ? (y.t ? y.t + "x" : "") + y.n + y.u : Array.isArray(y) ? y.join("+") : k === "total" ? "'" + y + "'" : y;
    return [text.includes(":\n") && cat === "videojuegos" ? f.categoria : "", f.estado, f.titulo, ...["nota", "inicio", "fin"].map((k) => f[k] === null ? "" : k + "=" + f[k]),
      ...["estreno", "director", "donde", "autor", "formato", "cocina", "direccion", "ciudad", "mapa", "pais", "voy", "paginas", "total", "horas", "temporadas", "plataforma", "completo", "genero"].map((k) => f.det[k] === undefined ? "" : k + "=" + v(k, f.det[k])),
      f.recomendado && "de=" + f.recomendado, f.opinion && "opinion=" + f.opinion, f.favorito && "favorita"].filter(Boolean).join(" ");
  }).join("\n")), LINIES);
  LINIES.forEach(([cat, text, vol], i) => ok(cat + ": " + JSON.stringify(text).slice(0, 90), surt[i] === vol, JSON.stringify(surt[i]) + " / esperat: " + JSON.stringify(vol)));
  const barrejades = await p.evaluate((casos) => casos.map(([cat, com, text]) => { const r = MR.leerLista(text, cat, "pendiente", com);
    return r.categoria + ": " + r.map((x) => x.ficha.titulo + "=" + x.ficha.categoria + (x.suya ? "!" : "") + (x.movida ? "*" : "")).join(" · "); }), BARREJADES);
  BARREJADES.forEach(([cat, com, text, vol], i) => ok("barrejada, " + cat + " (" + com + "): " + JSON.stringify(text).slice(0, 70), barrejades[i] === vol, barrejades[i] + " / esperat: " + vol));
  const comptes = await p.evaluate((text) => ["adivina", "todo"].map((com) => MR.leerLista(text, "videojuegos", "pendiente", com).otras).join(), BARREJA);
  ok("i diu quantes són d'una altra, encara que no es reparteixi", comptes === "6,6", comptes);
  const triada = await p.evaluate((text) => MR.leerLista(text, "videojuegos", "pendiente", "adivina", { "Els pilars del nord": "libros", "Dune": "libros" }).filter((x) => x.puesta).map((x) => x.ficha.titulo + "=" + x.ficha.categoria).join(), BARREJA);
  ok("la que s'ha triat a mà, mana", triada === "Dune=libros,Els pilars del nord=libros", triada);
  const temps = await p.evaluate(() => { const l = []; for (let i = 0; i < 2000; i++) l.push("- Pel·lícula " + i + " (20" + (10 + i % 14) + ") - " + (i % 10) + ",5/10 https://exemple.cat/" + i); const a = performance.now(); return [MR.leerLista(l.join("\n"), "peliculas", "pendiente", "adivina").length, performance.now() - a]; });
  ok("dues mil línies es llegeixen i es reparteixen sense que es noti", temps[0] === 2000 && temps[1] < 1500, temps.join());
  ok("cap error", D.errors.length === 0, D.errors.join(" | "));
  await D.ctx.close();
}

async function recorregut(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  const es = opcions.idioma === "es", diu = (a, b) => (es ? b : a);
  console.log("\n== escrita · " + nom);
  await c.netejar(); await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina;
  p.setDefaultTimeout(10000);
  await D.ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
  const llest = () => p.waitForFunction(() => window.MR && MR.store.estado.fase === "listo", null, { timeout: 20000 });
  const mirar = async (n) => { const x = await c.desbordaments(p); ok("sense desbordaments: " + n, x.length === 0, x.join(" | ")); await c.captura(p, "escrita-" + n + "-" + nom); };
  const anar = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(300); };
  const grups = () => p.evaluate(() => [...document.querySelectorAll("[data-grupo-traer]")].map((g) => g.dataset.grupoTraer + ":" + [...g.querySelectorAll("[data-de]")].map((x) => x.dataset.de).join("+")).join("|"));
  const una = (titol) => p.evaluate((x) => { const f = MR.store.activas().find((y) => y.titulo === x); return f && [f.categoria, f.estado, f.nota, f.fin, JSON.stringify(f.det), f.recomendado, f.opinion].join(" "); }, titol);
  const quieta = async () => { await p.waitForFunction(() => MR.store.estado.guardando === 0 && MR.store.estado.sinSubir === 0); await p.waitForTimeout(200); };
  const tancada = () => p.waitForSelector("[data-lista-escrita], [data-archivo]", { state: "detached" });
  /* en desar es tanca sola; el que s'ha fet es diu a l'avís, amb «Desfés» */
  const desa = async () => { await p.click("[data-accion='lista-guardar']"); await tancada(); await quieta(); };
  const nova = () => p.click(mida.width < 900 ? ".nav-mas" : ".lateral .boton");
  const triada = () => p.evaluate(() => { const e = document.querySelector("#lista-cuerpo [data-estado][aria-pressed='true']"), k = document.querySelector("#lista-cuerpo .cat-puesta, #lista-cuerpo [data-cat][aria-pressed='true']"); return [k ? k.className.match(/\bc\d/)[0] : "", e ? e.dataset.estado : ""].join(); });
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU); await llest();

  /* des d'una categoria buida: ja sap de què és */
  await anar("peliculas"); await p.click("[data-traer='lista']"); await p.waitForSelector("#l-texto");
  ok("des d'una categoria buida, ja la porta triada i en pendent, amb un exemple de com s'escriu", (await triada()) === "c2,pendiente" && /Dune \(2021\) 9\/10/.test(await p.getAttribute("#l-texto", "placeholder")), await triada());
  ok("sense res escrit no hi ha res per desar", (await p.locator("[data-accion='lista-guardar']").count()) === 0);
  await mirar("buida");
  await p.evaluate(() => navigator.clipboard.writeText("Dune\nAlien 8/10")); await p.click("[data-accion='lista-pegar']"); await p.waitForSelector("[data-de='Alien']");
  ok("«Enganxa el que has copiat» ho posa, i es veu què en surt", (await grups()) === "terminado:Alien|pendiente:Dune", await grups());
  await p.click("[data-accion='lista-borrar']");
  ok("«Esborra» ho deixa buit, amb el cursor a punt", (await p.inputValue("#l-texto")) === "" && (await p.evaluate(() => document.activeElement.id)) === "l-texto");
  await p.keyboard.press("Escape"); await tancada();

  /* el camí sencer: el que ja hi era, el que era pendent i el que és nou */
  await p.evaluate(() => MR.store.guardarVarias([["peliculas", "Dune", "terminado"], ["peliculas", "Alien", "pendiente"], ["libros", "Emma", "terminado"]].map((x) => Object.assign(MR.fichaNueva(x[0]), { titulo: x[1], estado: x[2], fin: null, opinion: x[1] === "Alien" ? "La meva" : "" }))));
  await quieta(); await anar("ajustes"); await p.click("[data-panel='steam'] [data-accion='lista']"); await p.waitForSelector("#l-texto");
  await p.fill("#l-texto", "Matrix 9/10\nDune\nAlien 12/05/2024 8/10\nRoma (Netflix)\nCoco\nLibros:\nEmma\n1984 - George Orwell\nComer:\nCan Provat, Barcelona");
  ok("sense dir-ho, se sap que són pel·lícules, i es pot canviar", (await triada()) === "c2,pendiente" && (await p.locator("#lista-cuerpo [data-accion='cambiar-categoria']").count()) === 1, await triada());
  ok("cada cosa, a la seva categoria i al seu estat", (await grups()) === "avanzan:Alien|peliculas-terminado:Matrix|peliculas-pendiente:Roma+Coco|libros-pendiente:1984|comer-pendiente:Can Provat", await grups());
  ok("el que era pendent i ja està fet, a part; el que ja hi és, dit pel nom", (await p.textContent("[data-grupo-traer='avanzan']")).includes("Alien") && (await p.textContent("[data-iguales]")).includes("Dune, Emma"), await p.textContent("[data-iguales]"));
  ok("sota de cada títol, el que s'ha entès", (await p.textContent("[data-de='1984'] .fila-sub")) === "George Orwell" && (await p.textContent("[data-de='Can Provat'] .fila-sub")) === "Barcelona" && (await p.textContent("[data-de='Matrix'] .fila-sub")) === "★ 9");
  await mirar("llista");
  await p.click("[data-de='Coco'] .elegir-marca");
  ok("el que es desmarca no compta", /5/.test(await p.textContent("[data-accion='lista-guardar']")), await p.textContent("[data-accion='lista-guardar']"));
  await desa(); await mirar("feta");
  ok("es desa el que diu cada línia", (await una("Matrix")) === "peliculas terminado 9  {}  " && (await una("1984")) === 'libros pendiente   {"autor":"George Orwell"}  ' && (await una("Can Provat")) === 'comer pendiente   {"ciudad":"Barcelona"}  ' && !(await una("Coco")), [await una("Matrix"), await una("1984"), await una("Can Provat")].join(" | "));
  ok("el pendent passa a vist amb la data i la nota, i l'opinió no es toca", (await una("Alien")) === "peliculas terminado 8 2024-05-12 {}  La meva", await una("Alien"));
  await p.locator(".aviso", { hasText: diu("afegides", "añadidas") }).locator("[data-aviso-accion]").click(); await p.waitForFunction(() => MR.store.activas().length === 3); await quieta();
  ok("i es pot desfer", (await una("Alien")) === "peliculas pendiente   {}  La meva", await una("Alien"));

  /* on es pot veure una de pendent */
  await anar("pendientes"); await nova(); await p.waitForSelector("#f-titulo");
  await p.click("[data-cat='series']"); await p.click("#formulario-cuerpo [data-estado='en_curso']");
  const alt = await p.evaluate(() => { const r = document.querySelector("[data-accion='varias']").getBoundingClientRect(); return r.height; });
  ok("al formulari, «Diverses alhora» es pot prémer bé", alt >= 40, alt);
  await p.fill("#f-titulo", "x"); ok("amb el títol començat, no hi és", (await p.locator("[data-accion='varias']").count()) === 0); await p.fill("#f-titulo", "");
  await p.click("[data-accion='varias']"); await p.waitForSelector("#l-texto");
  ok("i segueix amb la categoria i l'estat que hi havia triats", (await triada()) === "c3,en_curso", await triada());
  await p.fill("#l-texto", "Pelis per veure:\nRoma (Netflix)");
  ok("si ja ho diu la llista, no es pregunta de què és ni l'estat", (await p.locator("#lista-cuerpo fieldset").count()) === 0 && (await grups()) === "peliculas-pendiente:Roma", await grups());
  await mirar("ho-diu");

  /* tancar sense desar no perd res */
  await p.keyboard.press("Escape"); await tancada();
  ok("en tancar-la avisa que es queda", (await p.textContent(".avisos")).includes(diu("continua aquí", "sigue ahí")) || /aquí/.test(await p.textContent(".avisos")), await p.textContent(".avisos"));
  await c.recarregar(p); await llest(); await anar("ajustes"); await p.click("[data-panel='steam'] [data-accion='lista']"); await p.waitForSelector("#l-texto");
  ok("i en tornar-hi, encara que es recarregui, hi continua sent", (await p.inputValue("#l-texto")) === "Pelis per veure:\nRoma (Netflix)");
  await p.evaluate(() => MR.quitarAvisos()); await desa(); await p.locator(".aviso", { hasText: diu("sense trobar", "sin encontrar") }).last().locator("[data-aviso-accion]").click(); await p.waitForSelector("[data-portadas]");
  ok("la portada es busca sola, i si no surt es diu", (await p.locator("[data-corregir='Roma']").count()) === 1); await p.keyboard.press("Escape"); await p.waitForSelector("[data-portadas]", { state: "detached" }); await quieta();
  ok("i, un cop desada, la llista no torna a sortir", (await p.evaluate(() => MR.local.leer("lista-escrita", null))) === null);
  await anar("peliculas"); await p.click(".tarjeta[aria-label^='Roma']"); await p.waitForSelector(".hoja .ficha-cabeza");
  const etiqueta = () => p.evaluate(() => { const d = document.querySelector("[data-dato='donde']"); return d && d.previousElementSibling.textContent + ": " + d.textContent; });
  ok("la fitxa d'una pendent diu on veure-la, no on s'ha vist", (await etiqueta()) === diu("On veure-la", "Dónde verla") + ": Netflix", await etiqueta());
  await p.keyboard.press("Escape"); await p.waitForSelector(".hoja", { state: "detached" });

  /* unes quantes línies enganxades al títol */
  const enganxa = (text) => p.evaluate((x) => { const e = document.querySelector("#f-titulo"), d = new DataTransfer(); d.setData("text/plain", x); return e.dispatchEvent(new ClipboardEvent("paste", { clipboardData: d, bubbles: true, cancelable: true })); }, text);
  await anar("manhwa"); await nova(); await p.waitForSelector("#f-titulo");
  ok("un títol enganxat s'enganxa com sempre", (await enganxa("Un títol")) === true && (await enganxa("Un títol\npartit")) === true && (await p.locator("#l-texto").count()) === 0);
  await enganxa("Solo Leveling 179\nTower of God 600\nLookism 480"); await p.waitForSelector("#l-texto");
  ok("una llista enganxada al títol va a la seva pantalla, i s'entén per on vas", (await triada()) === "c6,pendiente" && (await grups()) === "en_curso:Solo Leveling+Tower of God+Lookism", (await triada()) + " " + (await grups()));
  await mirar("enganxada");
  await desa();
  ok("i es desa per on vas", (await una("Lookism")) === 'manhwa en_curso   {"voy":{"n":480,"u":"capitulo"}}  ', await una("Lookism"));
  await p.click(".tarjeta[aria-label^='Lookism']"); await p.waitForSelector(".hoja .ficha-cabeza"); await p.click(".hoja [data-accion='editar']"); await p.waitForSelector("#f-titulo");
  ok("en editar una fitxa no surt «Diverses alhora»", (await p.locator("[data-accion='varias']").count()) === 0);
  await p.keyboard.press("Escape"); await p.waitForSelector("#f-titulo", { state: "detached" }); await p.keyboard.press("Escape"); await p.waitForSelector(".hoja", { state: "detached" }); await p.waitForTimeout(300);

  /* compartida des d'una altra app */
  await p.goto(amb({ titulo: "Restaurants", texto: "Bar Provat, Girona 9/10\nPizzeria Provada" })); await llest(); await p.waitForSelector("#l-texto");
  ok("una nota compartida amb unes quantes línies s'obre com a llista", (await grups()) === "comer-terminado:Bar Provat|comer-pendiente:Pizzeria Provada", await grups());
  await p.route("https://nominatim.openstreetmap.org/**", (r) => { const q = new URL(r.request().url()).searchParams.get("q"), hi = q === "Bar Provat, Girona";
    r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(hi ? [{ lat: "41.98", lon: "2.82", name: "Bar Provat", type: "bar", address: { city: "Girona", road: "Carrer Provat" } }] : []) }); });
  await desa(); await p.waitForSelector("[data-accion='sin-punto'][data-sabidas='1']");
  ok("i si són llocs, en desar se'n van al mapa: el que és clar s'hi posa sol, i de l'altre es diu que falta", (await p.locator(".mapa-pin[data-sitio][title^='Bar Provat']").count()) === 1 && /\(1\)/.test(await p.textContent("[data-accion='sin-punto']")));
  await mirar("llocs");

  /* i des dels pendents, si no n'hi ha cap */
  await p.evaluate(() => MR.store.eliminarVarias(MR.store.activas().filter((f) => f.estado === "pendiente").map((f) => f.id))); await quieta();
  await anar("pendientes"); await p.click("[data-traer='lista']"); await p.waitForSelector("#l-texto");
  ok("des de «Pendents», sense cap, també", (await p.getAttribute("#lista-cuerpo [data-estado='pendiente']", "aria-pressed")) === "true");
  await p.keyboard.press("Escape"); await tancada();

  const falten = await p.evaluate(() => Array.from(MR.faltan || [])), errors = D.errors.filter((e) => !/Failed to load resource|ERR_|Access to fetch|CORS/.test(e));
  ok("cap text sense traduir ni errors", falten.length === 0 && errors.length === 0, falten.join(" | ") + errors.join(" | "));
  await D.ctx.close();
}

/* Una llista barrejada, des de «Diverses alhora»: es reparteix sola, es canvia d'una en una i es pot tornar a ajuntar */
async function repartida(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  console.log("\n== escrita · barrejada · " + nom);
  await c.netejar(); await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina;
  p.setDefaultTimeout(10000);
  const llest = () => p.waitForFunction(() => window.MR && MR.store.estado.fase === "listo", null, { timeout: 20000 });
  const quieta = async () => { await p.waitForFunction(() => MR.store.estado.guardando === 0 && MR.store.estado.sinSubir === 0); await p.waitForTimeout(200); };
  const mirar = async (n) => { const x = await c.desbordaments(p); ok("sense desbordaments: " + n, x.length === 0, x.join(" | ")); await c.captura(p, "escrita-" + n + "-" + nom); };
  const nova = async (on) => { await p.evaluate((x) => { location.hash = x; }, on); await p.waitForTimeout(300); await p.click(mida.width < 900 ? ".nav-mas" : ".lateral .boton"); await p.waitForSelector("#f-titulo"); };
  const obre = async (on) => { await nova(on); await p.click("[data-accion='varias']"); await p.waitForSelector("#l-texto"); };
  const tanca = async () => { await p.fill("#l-texto", ""); await p.keyboard.press("Escape"); await p.waitForSelector("#l-texto", { state: "detached" }); };
  /* el que es veu, grup a grup: cada títol amb la categoria que porta al costat (i «-» si no està marcat) */
  const surt = () => p.evaluate(() => [...document.querySelectorAll("[data-grupo-traer]")].map((g) => g.dataset.grupoTraer + ": " + [...g.querySelectorAll("[data-de]")].map((x) => { const s = x.querySelector("select"); return (x.classList.contains("elegida") ? "" : "-") + x.dataset.de + (s ? "=" + s.value : ""); }).join(", ")).join(" | "));
  const triada = () => p.evaluate(() => { const k = document.querySelector("#lista-cuerpo .cat-puesta, #lista-cuerpo [data-cat][aria-pressed='true']"); return k ? k.className.match(/\bc\d/)[0] : ""; });
  const una = (titol) => p.evaluate((x) => MR.store.activas().filter((y) => y.titulo === x).map((f) => [f.categoria, f.estado, f.nota, JSON.stringify(f.det)].join(" ")).join(" + "), titol);
  const delForm = () => p.evaluate(() => { const k = document.querySelector("#formulario-cuerpo .cat-puesta, #formulario-cuerpo [data-cat][aria-pressed='true']"); return k ? k.className.match(/\bc\d/)[0] : ""; });
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU); await llest();
  await p.evaluate(() => { MR.local.guardar("ultima-categoria", "videojuegos"); return MR.store.guardarVarias([Object.assign(MR.fichaNueva("libros"), { titulo: "Els pilars del nord", estado: "pendiente", fin: null })]); }); await quieta();

  await obre("inicio");
  ok("l'exemple ensenya que es pot barrejar tot", /Elden Ring[^]*The Bear[^]*One Piece/.test(await p.getAttribute("#l-texto", "placeholder")), await p.getAttribute("#l-texto", "placeholder"));
  await p.fill("#l-texto", BARREJA + " 8/10\nUna cosa rara");
  const REPARTIDA = "avanzan: Els pilars del nord | terminado: Breaking Bad=series | en_curso: One Piece=manga, The Bear=series, Berserk=manga | pendiente: Elden Ring=videojuegos, Dune=peliculas, Hollow Knight=videojuegos, Origen=peliculas, Una cosa rara=videojuegos";
  ok("cada cosa surt amb la seva categoria, per estats i en l'ordre de la llista", (await surt()) === REPARTIDA, await surt());
  ok("i el que ja tenies apuntat, on el tens", (await p.textContent("[data-grupo-traer='avanzan']")).includes("Els pilars del nord"));
  ok("la categoria de dalt és la de la resta", (await triada()) === "c1" && /resta|demás/.test(await p.textContent("#lista-cuerpo fieldset legend")), await triada());
  await mirar("barrejada");
  /* d'una en una */
  await p.focus("[data-categoria-de='Dune']"); await p.selectOption("[data-categoria-de='Dune']", "libros");
  ok("cada una es canvia allà mateix, i ni es mou ni es perd el lloc", (await surt()) === REPARTIDA.replace("Dune=peliculas", "Dune=libros") && (await p.evaluate(() => document.activeElement.dataset.categoriaDe)) === "Dune", await surt());
  await p.click("[data-de='Origen'] .elegir-marca");
  ok("la que es desmarca ja no es pot canviar", await p.isDisabled("[data-categoria-de='Origen']"));
  /* tot junt, i un altre cop repartit */
  await p.click("[data-accion='lista-todo']");
  ok("«Tot a Videojocs» ho ajunta, i la desmarcada ho segueix estant", (await surt()) === "terminado: Breaking Bad, Els pilars del nord | pendiente: Elden Ring, One Piece 1100, Dune, The Bear T2 E5, Hollow Knight, Berserk cap 300, -Origen, Una cosa rara", await surt());
  await mirar("ajuntada");
  await p.click("[data-accion='lista-repartir']");
  ok("i es torna a repartir", (await surt()) === REPARTIDA.replace("Origen", "-Origen"), await surt());
  /* la categoria de la resta */
  await p.click("#lista-cuerpo [data-accion='cambiar-categoria']"); await p.click("#lista-cuerpo [data-cat='peliculas']");
  ok("en triar la de la resta, el que es coneix no es mou", (await surt()) === REPARTIDA.replace("Origen", "-Origen").replace("rara=videojuegos", "rara=peliculas") && (await triada()) === "c2", await surt());
  await p.click("[data-accion='lista-guardar']"); await p.waitForSelector("#l-texto", { state: "detached" }); await quieta();
  const fetes = [await una("Breaking Bad"), await una("One Piece"), await una("The Bear"), await una("Hollow Knight"), await una("Els pilars del nord"), await una("Origen"), await una("Una cosa rara")].join(" · ");
  ok("i es desa cada una a la seva", fetes === 'series terminado 9 {} · manga en_curso  {"voy":{"n":1100,"u":"capitulo"}} · series en_curso  {"voy":{"n":5,"u":"capitulo","t":2}} · videojuegos pendiente  {"plataforma":"Switch"} · libros terminado 8 {} ·  · peliculas pendiente  {}', fetes);

  /* si la categoria s'ha triat, tot hi va; repartir-ho és un toc */
  await obre("series"); await p.fill("#l-texto", "Dark\nTerraria\nUna altra");
  ok("des d'una categoria tot hi va, i s'ofereix repartir-ho", (await surt()) === "pendiente: Dark, Terraria, Una altra" && (await triada()) === "c3" && (await p.locator("[data-accion='lista-repartir']").count()) === 1, await surt());
  await p.click("[data-accion='lista-repartir']");
  ok("i en tocar-ho, el joc va als jocs", (await surt()) === "pendiente: Dark=series, Terraria=videojuegos, Una altra=series", await surt());
  await tanca();
  await obre("inicio"); await p.fill("#l-texto", "Celeste\nHades\nTerraria");
  ok("si tot és d'una categoria, és la d'aquella i no cal triar res d'una en una", (await surt()) === "pendiente: Celeste, Hades, Terraria" && (await triada()) === "c1" && (await p.locator("[data-reparte]").count()) === 0, await surt() + " " + await triada());
  await tanca();

  /* un títol que se sap de què és obre la fitxa a la seva categoria */
  await p.evaluate(() => { MR.local.guardar("ultima-categoria", "series"); location.hash = "fichas"; }); const cercador = mida.width < 900 ? "#buscar-lista" : "#buscar-global"; await p.waitForSelector(cercador); await p.fill(cercador, "Slay the Spire"); await p.click("[data-accion='anadir-buscada']"); await p.waitForSelector("#f-titulo");
  ok("el que s'ha cercat i no hi era s'apunta a la seva categoria", (await delForm()) === "c1" && (await p.inputValue("#f-titulo")) === "Slay the Spire", await delForm());
  for (let i = 0; i < 4 && await p.locator("#f-titulo").count(); i++) { await p.keyboard.press("Escape"); await p.waitForTimeout(300); if (await p.locator(".dialogo").count()) { await p.locator(".dialogo .boton").last().click(); await p.waitForTimeout(300); } }
  await p.goto(amb({ titulo: "Vagabond" })); await llest(); await p.waitForSelector("[data-compartida]");
  ok("i un títol compartit, també", (await delForm()) === "c5", await delForm());

  const falten = await p.evaluate(() => Array.from(MR.faltan || [])), errors = D.errors.filter((e) => !/Failed to load resource|ERR_|Access to fetch|CORS/.test(e));
  ok("cap text sense traduir ni errors", falten.length === 0 && errors.length === 0, falten.join(" | ") + errors.join(" | "));
  await D.ctx.close();
}

(async () => {
  const navegador = await c.chromium.launch();
  await lectura(navegador);
  await recorregut(navegador, "mobil", c.MOBIL);
  await recorregut(navegador, "ordinador-fosc-castella", c.ORDINADOR, { tema: "dark", idioma: "es" });
  await repartida(navegador, "mobil", c.MOBIL);
  await repartida(navegador, "ordinador-fosc-castella", c.ORDINADOR, { tema: "dark", idioma: "es" });
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
