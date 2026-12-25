/* Compartir cap a la web des d'una altra app (share_target), o enganxar un enllaç al títol: s'entén de què és la pàgina i com es diu
   l'obra, i la fitxa s'obre ja omplerta si està clar quina és. TVmaze i Open Library simulades, amb obres inventades. A mida de mòbil i
   d'ordinador, i en fosc i castellà. */
const fs = require("fs"), path = require("path");
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";
const filtreErrors = (e) => !/Failed to load resource/.test(e);
const CURT = "https://maps.app.goo.gl/AbCdEf123";
const LLARG = "https://www.google.com/maps/place/Can+Prova/@41.40,2.17,17z/data=!3d41.4036!4d2.1743";
const NOVELLA = "https://wtr-lab.com/en/novel/1234/the-test-novel/chapter-12";
const amb = (o) => c.WEB + (c.WEB.endsWith("/") ? "" : "/") + "?" + new URLSearchParams(o);

/* Com es diu cada pàgina (el títol que li posa la web o el text que comparteix la seva app), el seu enllaç i l'última categoria que s'ha fet
   servir → la fitxa que n'ha de sortir. (Els títols de les pàgines són els que se sap que posen; cap prova no els demana a cap web.) */
const PAGINES = [
  /* les fitxes de pel·lícules i sèries */
  ["Spider-Man: No Way Home (2021) - IMDb", "https://www.imdb.com/title/tt10872600/", "series", "peliculas Spider-Man: No Way Home estreno=2021"],
  ["Dune - Película 2021 - SensaCine.com", "https://www.sensacine.com/peliculas/pelicula-133392/", "libros", "peliculas Dune estreno=2021"],
  ["Dune | Rotten Tomatoes", "https://www.rottentomatoes.com/m/dune_2021", "libros", "peliculas Dune"],
  ["Dune (2021) - IMDb", "https://www.imdb.com/title/tt1160419/", "series", "peliculas Dune estreno=2021"],
  ["Dune: Part One (2021) ⭐ 8.0 | Action, Adventure, Drama", "https://m.imdb.com/title/tt1160419/?ref_=ext_shr_lnk", "videojuegos", "peliculas Dune: Part One estreno=2021"],
  ["Breaking Bad (Serie de TV 2008–2013) - IMDb", "https://www.imdb.com/es-es/title/tt0903747/", "videojuegos", "series Breaking Bad"],
  ["Breaking Bad (TV Series 2008–2013) ⭐ 9.5 | Crime, Drama, Thriller", "https://www.imdb.com/title/tt0903747/", "videojuegos", "series Breaking Bad"],
  ["Una cosa rara (Video Game 2022) - IMDb", "https://www.imdb.com/title/tt1/", "series", "videojuegos Una cosa rara"],
  ["Breaking Bad (Serie de TV) (2008) - Filmaffinity", "https://www.filmaffinity.com/es/film489970.html", "libros", "series Breaking Bad"],
  ["Una pel·lícula de por ahí (2019) - Filmaffinity", "https://www.filmaffinity.com/es/film1.html", "series", "peliculas Una pel·lícula de por ahí estreno=2019"],
  ["\u200eDune (2021) directed by Denis Villeneuve • Reviews, film + cast • Letterboxd", "https://letterboxd.com/film/dune-2021/", "series", "peliculas Dune director=Denis Villeneuve estreno=2021"],
  ["Dune (2021)", "https://boxd.it/oPWO", "series", "peliculas Dune estreno=2021"],
  ["Breaking Bad (Serie de TV 2008-2013) — The Movie Database (TMDB)", "https://www.themoviedb.org/tv/1396-breaking-bad?language=es-ES", "videojuegos", "series Breaking Bad"],
  ["Una de rara (2021) — The Movie Database (TMDB)", "https://www.themoviedb.org/movie/9-una-de-rara", "series", "peliculas Una de rara estreno=2021"],
  ["Dune - película: Ver online completas en español", "https://www.justwatch.com/es/pelicula/dune-2021", "series", "peliculas Dune"],
  ["One Piece - Ver la serie online completas en español", "https://www.justwatch.com/es/serie/one-piece", "videojuegos", "series One Piece"],
  ["Breaking Bad - Serie 2008 - SensaCine.com", "https://www.sensacine.com/series/serie-3517/", "libros", "series Breaking Bad"],
  ["Misión: Imposible - Fallout (2018) - IMDb", "https://www.imdb.com/title/tt4912910/", "series", "peliculas Misión: Imposible - Fallout estreno=2018"],
  ["Get Out (2017) - IMDb", "https://www.imdb.com/title/tt5052448/", "series", "peliculas Déjame salir estreno=2017"],
  ["Crazy, Stupid, Love. (2011) - IMDb", "https://www.imdb.com/title/tt1570728/", "series", "peliculas Crazy, Stupid, Love estreno=2011"],
  ["Mad Max (1979) - IMDb", "https://www.imdb.com/title/tt0079501/", "series", "peliculas Mad Max estreno=1979"],
  ["", "https://letterboxd.com/film/perfect-days-2023/", "series", "peliculas Perfect Days estreno=2023"],
  ["", "https://letterboxd.com/film/wonder-woman-1984/", "series", "peliculas Wonder Woman estreno=1984"],
  /* on es miren */
  ["Watch The Last of Us | Official Website for the HBO Series | HBO.com", "https://www.hbo.com/the-last-of-us", "libros", "series The Last of Us plataforma=HBO Max"],
  ["Cuéntame cómo pasó - Todos los capítulos | RTVE Play", "https://www.rtve.es/play/videos/cuentame-como-paso/", "series", "series Cuéntame cómo pasó"],
  ["The Bear - Temporada 2 | Disney+", "https://www.disneyplus.com/es-es/series/the-bear/1", "libros", "series The Bear plataforma=Disney+"],
  ["Netflix", "https://www.netflix.com/es/title/1", "libros", "peliculas  opinion=https://www.netflix.com/es/title/1"],
  ["", "Te recomiendo esto en Netflix https://www.netflix.com/es/title/1", "series", "series  opinion=https://www.netflix.com/es/title/1"],
  ["Check out this title on Netflix", "Check out \"Dark\" on Netflix https://www.netflix.com/title/1", "libros", "series Dark plataforma=Netflix"],
  ["Attack on Titan Final Season THE FINAL CHAPTERS - Crunchyroll", "https://www.crunchyroll.com/es/series/GR751KNZY/attack-on-titan", "libros", "series Attack on Titan Final Season THE FINAL CHAPTERS plataforma=Crunchyroll"],
  ["Ver ONE PIECE - Crunchyroll", "https://www.crunchyroll.com/es-es/series/GRMG8ZQZR/one-piece", "libros", "series One Piece plataforma=Crunchyroll"],
  ["Ver Breaking Bad | Netflix", "https://www.netflix.com/es/title/70143836", "libros", "series Breaking Bad plataforma=Netflix"],
  ["", "Echa un vistazo a \"Breaking Bad\" en Netflix\n\nhttps://www.netflix.com/es/title/70143836?s=a&trkid=13", "libros", "series Breaking Bad plataforma=Netflix"],
  ["", "¿Ya has visto «Una cosa rara» en Netflix?\nhttps://www.netflix.com/es/title/1", "series", "series Una cosa rara plataforma=Netflix"],
  ["", "Hola, estoy viendo One Piece. Échale un vistazo ahora en Prime Video https://watch.amazon.com/detail?gti=amzn1.dv", "series", "series One Piece plataforma=Prime Video"],
  ["Prime Video: One Piece", "https://www.primevideo.com/-/es/detail/0QTMSX53WM88YGN3N7C3QYOE84", "libros", "series One Piece plataforma=Prime Video"],
  ["Ver Coco | Disney+", "https://www.disneyplus.com/es-es/movies/coco/db9orsI5O4gC", "libros", "peliculas Coco donde=Disney+"],
  ["", "Mira Juego de tronos en HBO Max https://play.hbomax.com/show/4f6b4985-2dc9-4ab6-ac79-d60f0860b0ac", "libros", "series Juego de tronos plataforma=HBO Max"],
  ["Parásitos | Ver en Filmin", "https://www.filmin.es/pelicula/parasitos", "libros", "peliculas Parásitos donde=Filmin"],
  ["Ver One Piece - Apple TV (ES)", "https://tv.apple.com/es/show/one-piece/umc.cmc.2jf3h5bibsseewr9bh0rg5kcl", "libros", "series One Piece plataforma=Apple TV+"],
  ["", "https://www.netflix.com/es/title/70143836", "series", "series  opinion=https://www.netflix.com/es/title/70143836"],
  ["Una cosa rara - 3Cat", "https://www.3cat.cat/3cat/una-cosa-rara/", "libros", "series Una cosa rara plataforma=3Cat"],
  /* les botigues de jocs i qui en parla */
  ["ELDEN RING Shadow of the Erdtree en Steam", "https://store.steampowered.com/app/2778580/", "series", "videojuegos ELDEN RING Shadow of the Erdtree plataforma=PC"],
  ["Ahorra un 75 % en The Witcher® 3: Wild Hunt en Steam", "https://store.steampowered.com/app/292030/", "series", "videojuegos The Witcher 3: Wild Hunt plataforma=PC"],
  ["100% Orange Juice en Steam", "https://store.steampowered.com/app/282800/", "series", "videojuegos 100% Orange Juice plataforma=PC"],
  ["Read Only Memories: NEURODIVER on Steam", "https://store.steampowered.com/app/1/", "series", "videojuegos Read Only Memories: NEURODIVER plataforma=PC"],
  ["ELDEN RING en Steam", "https://store.steampowered.com/app/1245620/ELDEN_RING/", "series", "videojuegos Elden Ring plataforma=PC"],
  ["Ahorra un 40% en ELDEN RING en Steam", "https://store.steampowered.com/app/1245620/ELDEN_RING/", "series", "videojuegos Elden Ring plataforma=PC"],
  ["Save 40% on Some Rare Game on Steam", "https://store.steampowered.com/app/9/Some_Rare_Game/", "series", "videojuegos Some Rare Game plataforma=PC"],
  ["Watch Dogs® on Steam", "https://store.steampowered.com/app/243470/Watch_Dogs/", "series", "videojuegos Watch Dogs plataforma=PC"],
  ["", "https://store.steampowered.com/app/1245620/ELDEN_RING/", "series", "videojuegos Elden Ring plataforma=PC"],
  ["Elden Ring - Juegos de PS4 y PS5 | PlayStation (España)", "https://www.playstation.com/es-es/games/elden-ring/", "series", "videojuegos Elden Ring"],
  ["Comprar ELDEN RING | Xbox", "https://www.xbox.com/es-ES/games/store/elden-ring/9P3J32CTXLRZ", "series", "videojuegos Elden Ring"],
  ["Hollow Knight | Programas descargables Nintendo Switch | Juegos | Nintendo ES", "https://www.nintendo.com/es-es/Juegos/Programas-descargables-Nintendo-Switch/Hollow-Knight-1125772.html", "series", "videojuegos Hollow Knight"],
  ["Nintendo Switch Sports | Nintendo Switch | Juegos | Nintendo ES", "https://www.nintendo.com/es-es/Juegos/x/Nintendo-Switch-Sports-1.html", "series", "videojuegos Nintendo Switch Sports"],
  ["-50% Hollow Knight on GOG.com", "https://www.gog.com/en/game/hollow_knight", "series", "videojuegos Hollow Knight plataforma=PC"],
  ["Hollow Knight | Descárgalo y cómpralo hoy - Epic Games Store", "https://store.epicgames.com/es-ES/p/hollow-knight", "series", "videojuegos Hollow Knight plataforma=PC"],
  ["How long is Elden Ring? | HowLongToBeat", "https://howlongtobeat.com/game/68151", "series", "videojuegos Elden Ring"],
  ["Elden Ring Reviews - Metacritic", "https://www.metacritic.com/game/elden-ring/", "series", "videojuegos Elden Ring"],
  ["", "https://www.instant-gaming.com/es/4824-comprar-elden-ring-pc-steam/", "series", "videojuegos Elden Ring plataforma=PC"],
  ["Elden Ring - Videojuego (PS4, PC, PS5 y Xbox) - 3DJuegos", "https://www.3djuegos.com/juegos/elden-ring/", "series", "videojuegos Elden Ring opinion=https://www.3djuegos.com/juegos/elden-ring/"],
  /* els llibres */
  ["El nombre del viento - Patrick Rothfuss - Google Books", "https://books.google.es/books?id=abc", "series", "libros El nombre del viento autor=Patrick Rothfuss"],
  ["El nombre del viento de Patrick Rothfuss - Libros en Google Play", "https://play.google.com/store/books/details?id=abc", "series", "libros El nombre del viento autor=Patrick Rothfuss"],
  ["El nombre del viento eBook de Patrick Rothfuss - EPUB | Rakuten Kobo España", "https://www.kobo.com/es/es/ebook/el-nombre-del-viento", "series", "libros El nombre del viento autor=Patrick Rothfuss"],
  ["The Name of the Wind (The Kingkiller Chronicle, #1) by Patrick Rothfuss | Goodreads", "https://www.goodreads.com/book/show/186074.The_Name_of_the_Wind", "series", "libros El nombre del viento autor=Patrick Rothfuss"],
  ["Check out this book on Goodreads: The Name of the Wind", "https://www.goodreads.com/book/show/186074", "series", "libros The Name of the Wind"],
  ["EL NOMBRE DEL VIENTO | PATRICK ROTHFUSS | Casa del Libro", "https://www.casadellibro.com/libro-el-nombre-del-viento/9788499082479/1819660", "series", "libros El nombre del viento autor=Patrick Rothfuss"],
  ["", "https://www.casadellibro.com/libro-el-nombre-del-viento/9788499082479/1819660", "series", "libros El nombre del viento"],
  ["El nombre del viento (Crónica del asesino de reyes 1) : Rothfuss, Patrick: Amazon.es: Libros", "https://www.amazon.es/dp/8499082475", "series", "libros El nombre del viento autor=Patrick Rothfuss"],
  /* manga i manhwa */
  ["Berserk (ベルセルク) · AniList", "https://anilist.co/manga/30002/Berserk/", "series", "manga Berserk"],
  ["Berserk (Berserk) · AniList", "https://anilist.co/manga/30002/Berserk/", "series", "manga Berserk"],
  ["Berserk | Manga - MyAnimeList.net", "https://myanimelist.net/manga/2/Berserk", "series", "manga Berserk"],
  ["Solo Leveling | Manga - MyAnimeList.net", "https://myanimelist.net/manga/121496/Solo_Leveling", "series", "manhwa Solo Leveling"],
  ["Cowboy Bebop - MyAnimeList.net", "https://myanimelist.net/anime/1/Cowboy_Bebop", "libros", "series Cowboy Bebop"],
  ["Tower of God | WEBTOON", "https://www.webtoons.com/en/fantasy/tower-of-god/list?title_no=95", "libros", "manhwa Tower of God enlace=https://www.webtoons.com/en/fantasy/tower-of-god/list?title_no=95"],
  ["Berserk - MangaDex", "https://mangadex.org/title/801513ba-a712-498c-8f57-cae55b38cc92/berserk", "libros", "manga Berserk enlace=https://mangadex.org/title/801513ba-a712-498c-8f57-cae55b38cc92/berserk"],
  /* les altres */
  ["Dune: Parte Dos | Tráiler oficial - YouTube", "https://youtu.be/abc", "series", "peliculas Dune: Parte Dos opinion=https://youtu.be/abc"],
  ["Crítica de 'Dune: Parte Dos': arena y silencio - Espinof", "https://www.espinof.com/criticas/dune-parte-dos", "series", "peliculas Dune: Parte Dos opinion=https://www.espinof.com/criticas/dune-parte-dos"],
  ["‘El juego del calamar’: todo lo que sabemos | El País", "https://elpais.com/x/el-juego.html", "libros", "series El juego del calamar opinion=https://elpais.com/x/el-juego.html"],
  ["CAN PROVA, Barcelona - Fotos y Restaurante Opiniones - Tripadvisor", "https://www.tripadvisor.es/Restaurant_Review-g1-d1-Reviews-Can_Prova-Barcelona.html", "series", "comer CAN PROVA ciudad=Barcelona opinion=https://www.tripadvisor.es/Restaurant_Review-g1-d1-Reviews-Can_Prova-Barcelona.html"],
  ["Una altra pel·lícula", "", "peliculas", "peliculas Una altra pel·lícula"],
  ["Crazy, Stupid, Love", "", "peliculas", "peliculas Crazy, Stupid, Love"],
  /* (la categoria és l'última que es va fer servir: val si el títol en pot ser tant com d'una altra) */
  ["Dune 9/10", "", "series", "peliculas Dune [terminado] nota=9"], ["Dark 9/10", "", "series", "series Dark [terminado] nota=9"], ["Dune 9/10", "", "libros", "libros Dune [terminado] nota=9"],
  ["Una cosa rara (2020)", "https://exemple.cat/peli/una-cosa-rara", "peliculas", "peliculas Una cosa rara estreno=2020 opinion=https://exemple.cat/peli/una-cosa-rara"],
  ["Una cosa rara", "http://www.exemple.cat/a/b", "libros", "libros Una cosa rara opinion=http://www.exemple.cat/a/b"],
  ["Mira Una cosa rara", "https://exemple.cat/a/b", "peliculas", "peliculas Mira Una cosa rara opinion=https://exemple.cat/a/b"],
  ["Dune (novela) - Wikipedia, la enciclopedia libre", "https://es.wikipedia.org/wiki/Dune_(novela)", "series", "libros Dune"],
  ["Dune (pel·lícula de 2021) - Viquipèdia, l'enciclopèdia lliure", "https://ca.wikipedia.org/wiki/Dune_(pel%C2%B7l%C3%ADcula_de_2021)", "series", "peliculas Dune estreno=2021"],
  ["The Last of Us (TV series) - Wikipedia", "https://en.wikipedia.org/wiki/The_Last_of_Us_(TV_series)", "videojuegos", "series The Last of Us"],
  ["ELDEN RING - Official Launch Trailer - YouTube", "https://www.youtube.com/watch?v=abc", "series", "videojuegos Elden Ring opinion=https://www.youtube.com/watch?v=abc"],
  ["Las 10 mejores series de 2025 | El País", "https://elpais.com/television/las-10-mejores.html", "libros", "libros Las 10 mejores series de 2025 enlace=https://elpais.com/television/las-10-mejores.html"],
  ["Can Prova\nCarrer Major 3, Girona", "https://maps.app.goo.gl/AbC", "series", "comer Can Prova ciudad=Girona direccion=Carrer Major 3 mapa=https://maps.app.goo.gl/AbC"]
];

async function lectura(navegador) {
  console.log("\n== compartir · què s'entén");
  const m = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "manifest.webmanifest"), "utf8")).share_target;
  ok("el manifest rep títol, text i enllaç dins de la web", m && m.method === "GET" && m.action === "./" && JSON.stringify(m.params) === JSON.stringify({ title: "titulo", text: "texto", url: "enlace" }));
  const D = await c.dispositiu(navegador, c.MOBIL), p = D.pagina;
  await p.goto(c.WEB); await p.waitForFunction(() => window.MR && MR.fichaCompartida);
  const llegir = (o) => p.evaluate((x) => { const f = MR.fichaCompartida(x, "peliculas"); return f && [f.categoria, f.titulo, f.estado, f.det, f.opinion]; }, o);
  const casos = [
    ["Google Maps des del mòbil (nom i enllaç al text)", { texto: "Can Prova\n" + CURT }, ["comer", "Can Prova", "pendiente", { mapa: CURT }, ""]],
    ["amb el nom al títol", { titulo: "Can Prova", texto: CURT }, ["comer", "Can Prova", "pendiente", { mapa: CURT }, ""]],
    ["un enllaç de mapa que diu on és posa el punt", { titulo: "Can Prova", enlace: LLARG }, ["comer", "Can Prova", "pendiente", { mapa: LLARG, punto: { lat: 41.4036, lng: 2.1743 } }, ""]],
    ["una pàgina de lectura coneguda: títol, capítol i «Llegint»", { titulo: "The Test Novel - Chapter 12 | web", enlace: NOVELLA }, ["libros", "The test novel", "en_curso", { enlace: NOVELLA, formato: "online", voy: { n: 12, u: "capitulo" } }, ""]],
    ["una altra pàgina: el títol, i l'enllaç no es perd", { titulo: "Una pel·lícula", texto: "https://exemple.cat/peli." }, ["peliculas", "Una pel·lícula", "pendiente", {}, "https://exemple.cat/peli"]],
    ["un enllaç que acaba en parèntesi es queda sencer, i el parèntesi diu de què és", { titulo: "Dune", texto: "https://exemple.cat/wiki/Dune_(novela)" }, ["libros", "Dune", "pendiente", { enlace: "https://exemple.cat/wiki/Dune_(novela)" }, ""]],
    ["i d'un enllaç entre parèntesis, se'n treuen", { titulo: "Una pel·lícula", texto: "(https://exemple.cat/peli)" }, ["peliculas", "Una pel·lícula", "pendiente", {}, "https://exemple.cat/peli"]],
    ["només text", { texto: "Una altra pel·lícula" }, ["peliculas", "Una altra pel·lícula", "pendiente", {}, ""]],
    ["un domini que s'assembla a un mapa no ho és", { titulo: "Una cosa", enlace: "https://maps.google.com.exemple.cat/a" }, ["peliculas", "Una cosa", "pendiente", {}, "https://maps.google.com.exemple.cat/a"]],
    ["una adreça javascript: no es desa com a enllaç", { enlace: "javascript:alert(1)", titulo: "Y" }, ["peliculas", "Y", "pendiente", {}, ""]],
    ["res d'aprofitable", { texto: "  \n " }, null]
  ];
  for (const [nom, entra, surt] of casos) { const r = await llegir(entra); const ord = (x) => JSON.stringify(x, (k, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v); ok(nom, ord(r) === ord(surt), ord(r)); }

  const surt = await p.evaluate((l) => l.map(([titulo, texto, ultima]) => {
    /* (una frase arriba sencera al títol, i el formulari la posa al seu lloc en obrir-se) */
    const f0 = MR.fichaCompartida({ titulo, texto }, ultima), y = f0 && MR.leerTitulo(f0.titulo, f0.categoria, true), f = y ? MR.conLeido(f0, y) : f0, d = f && f.det;
    return f ? [f.categoria, f.titulo, ...Object.keys(d).sort().map((k) => k + "=" + (typeof d[k] === "object" ? JSON.stringify(d[k]) : d[k])), f.estado === "pendiente" ? "" : "[" + f.estado + "]",
      f.nota === null ? "" : "nota=" + f.nota, f.opinion ? "opinion=" + f.opinion : ""].filter((x, i) => x || i === 1).join(" ") : "res";
  }), PAGINES);
  PAGINES.forEach(([titol, text, , vol], i) => ok(JSON.stringify(titol || text).slice(0, 90), surt[i] === vol, surt[i] + " / esperat: " + vol));

  const llistes = await p.evaluate((l) => l.map((x) => !!MR.listaCompartida(x)), [{ texto: "Dune\nAlien" }, { texto: "Can Prova\nCarrer Major 3, Girona\n" + CURT }, { texto: "Mira això\nhttps://exemple.cat/a", enlace: "https://exemple.cat/a" },
    { texto: "https://exemple.cat/a\nhttps://exemple.cat/b" }, { texto: "Una\nhttps://exemple.cat/a\nDues\nhttps://exemple.cat/b" }, { titulo: "Dune", texto: "Dune" }]);
  ok("és una llista si hi ha més d'una cosa: dues línies, o dos enllaços", llistes.join() === "true,false,false,true,true,false", llistes.join());

  /* Quina és, segur, de les que se suggereixen */
  const segures = await p.evaluate(() => {
    const una = (titulo, fama, det, mes) => Object.assign({ titulo, fama, det: det || {} }, mes), f = (titulo, det, categoria) => Object.assign(MR.fichaNueva(categoria || "peliculas"), { titulo, det: det || {} });
    const quina = (x, l) => { const s = MR.completar.segura(x, l); return s ? String(l.indexOf(s)) : "cap"; };
    return { "una de sola que es diu així": quina(f("Duna"), [una("Duna", 1), una("Duna: segona part", 9)]), "dues, i cap de molt més coneguda": quina(f("Duna"), [una("Duna", 9), una("Duna", 3)]),
      "dues, i una de molt més coneguda": quina(f("Duna"), [una("Duna", 1), una("Duna", 90)].reverse()), "dues, i l'any diu quina": quina(f("Duna", { estreno: 1984 }), [una("Duna", 90, { estreno: 2021 }), una("Duna", 1, { estreno: 1984 })]),
      "una, però d'un altre any": quina(f("Duna", { estreno: 1984 }), [una("Duna", 90, { estreno: 2021 })]), "cap que es digui així": quina(f("Duna"), [una("Dunes", 90)]), "res": quina(f("Duna"), []),
      "n'hi ha una d'una altra categoria": quina(f("Duna"), [una("Duna", 1), una("Duna", 90, {}, { deOtra: true })]), "un lloc": quina(f("Can Prova", {}, "comer"), [una("Can Prova", 1)]) };
  });
  Object.entries({ "una de sola que es diu així": "0", "dues, i cap de molt més coneguda": "cap", "dues, i una de molt més coneguda": "0", "dues, i l'any diu quina": "1", "una, però d'un altre any": "cap", "cap que es digui així": "cap", "res": "cap",
    "n'hi ha una d'una altra categoria": "cap", "un lloc": "cap" }).forEach(([cas, vol]) => ok("quina és, segur: " + cas, segures[cas] === vol, segures[cas]));
  ok("cap error", D.errors.length === 0, D.errors.join(" | "));
  await D.ctx.close();
}

/* La fitxa que s'omple sola: en compartir, en enganxar un enllaç al títol i en afegir el que s'ha buscat */
const CORS = { "access-control-allow-origin": "*", "access-control-expose-headers": "Retry-After" };
const serie = (id, name, any, weight) => ({ show: { id, name, weight, premiered: any + "-01-01", genres: ["Drama"], status: "Ended", network: { name: "Canal " + id }, image: { medium: "https://static.tvmaze.com/" + id + ".jpg", original: "https://static.tvmaze.com/" + id + "g.jpg" } } });
const TV = { "far clar": [serie(1, "Far Clar", 2020, 60), serie(2, "Far Clar: la fi", 2023, 40)], "dues vegades": [serie(3, "Dues vegades", 1990, 50), serie(4, "Dues vegades", 2015, 50)], "far nou": [serie(5, "Far Nou", 2011, 50)] };
const LLIBRE = { key: "/works/OL1W", title: "Far Clar", author_name: ["Anna Autora"], first_publish_year: 2003, cover_i: 77, number_of_pages_median: 320, readinglog_count: 9, subject: ["Fantasy fiction"] };
async function omplir(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  console.log("\n== compartir · la fitxa s'omple sola · " + nom);
  await c.netejar(); await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina, mobil = mida.width < 900, es = opcions.idioma === "es";
  p.setDefaultTimeout(10000);
  const foto = await c.imatgeDeProva(p, 210, 295);
  await p.route(/^https:\/\/(static\.tvmaze\.com|covers\.openlibrary\.org)\//, (r) => r.fulfill({ status: 200, contentType: "image/jpeg", headers: CORS, body: foto }));
  await p.route("https://api.tvmaze.com/**", (r) => r.fulfill({ status: 200, contentType: "application/json", headers: CORS, body: JSON.stringify(TV[(new URL(r.request().url()).searchParams.get("q") || "").toLowerCase()] || []) }));
  await p.route("https://openlibrary.org/**", (r) => r.fulfill({ status: 200, contentType: "application/json", headers: CORS, body: JSON.stringify({ docs: /far.+clar/i.test(new URL(r.request().url()).searchParams.get("q")) ? [LLIBRE] : [] }) }));
  const llest = async () => { await p.waitForFunction(() => window.MR && MR.store.estado.fase === "listo", null, { timeout: 20000 }); await p.evaluate(() => { MR.faltan = MR.faltan || new Set(); }); };
  const comparteix = async (o) => { await p.goto(amb(o)); await llest(); await p.waitForSelector("[data-compartida]"); };
  const nova = async () => { await p.click(mobil ? ".nav-mas" : ".lateral .boton"); await p.waitForSelector("#f-titulo"); };
  const enganxa = async (text) => { await p.focus("#f-titulo"); return p.evaluate((x) => { const d = new DataTransfer(); d.setData("text", x); return document.activeElement.dispatchEvent(new ClipboardEvent("paste", { clipboardData: d, bubbles: true, cancelable: true })); }, text); };
  const omplerta = (text) => p.waitForFunction((x) => { const e = document.querySelector("[data-relleno]"); return e && e.textContent.includes(x) && e.querySelector("img"); }, text);
  const te = () => p.evaluate(() => { const v = (s) => document.querySelector(s); return [v(".cat-opcion[aria-pressed='true']").dataset.cat, v("#f-titulo").value, v("[data-estado][aria-pressed='true']").dataset.estado, !!v("[data-relleno] img"), v("#f-sugerencias") ? "llista" : ""].join("|"); });
  const tanca = async () => { if (await p.locator("#f-sugerencias").count()) await p.click("[data-accion='cerrar-sugerencias']"); await p.keyboard.press("Escape"); await p.waitForTimeout(250); const pregunta = await p.locator(".dialogo").count(); if (pregunta) await p.locator(".dialogo .boton").last().click(); await p.waitForFunction(() => !document.querySelector("#f-titulo")); return pregunta > 0; };
  const desb = async (que) => { const d = await c.desbordaments(p); ok("sense desbordaments: " + que, d.length === 0, d.join(" | ")); };

  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU); await llest();
  await comparteix({ titulo: "Far Clar (Serie de TV 2020–2023) ⭐ 8.1 | Drama", texto: "https://www.imdb.com/title/tt1/" });
  await omplerta("TVmaze");
  ok("una sèrie compartida des d'IMDb s'obre amb el nom net, a Sèries, pendent i amb la portada", (await te()) === "series|Far Clar|pendiente|true|", await te());
  ok("i diu quina ha triat, per veure si és aquesta", (await p.textContent("[data-relleno] b")) === "2020 · Canal 1", await p.textContent("[data-relleno]"));
  ok("al mòbil no s'obre el teclat, que el títol ja hi és; a l'ordinador, s'hi pot escriure", (await p.evaluate(() => document.activeElement.id === "f-titulo")) === !mobil);
  ok("la nota d'IMDb no és la teva, i l'enllaç ja no fa falta", (await p.inputValue("#f-opinion")) === "");
  await desb("omplerta"); await c.captura(p, "compartir-" + nom + "-02-omplerta");
  await p.click("[data-accion='deshacer-sugerencia']"); await p.waitForSelector("#f-sugerencias");
  ok("si no és aquesta, «Desfés» la treu i ensenya les altres", (await te()) === "series|Far Clar|pendiente|false|llista" && (await p.locator("#f-sugerencias .sug").count()) === 2, await te());
  await p.locator("#f-sugerencias .sug").nth(1).click(); await omplerta("TVmaze");
  ok("i se'n tria una altra com sempre", (await p.inputValue("#f-titulo")) === "Far Clar: la fi");
  await p.click("[data-guardar]"); await p.waitForFunction(() => !document.querySelector("#f-titulo"));
  ok("en desar-la queda com qualsevol altra, amb la portada", await p.evaluate(() => { const f = MR.store.activas()[0]; return f.titulo === "Far Clar: la fi" && f.categoria === "series" && f.estado === "pendiente" && !!f.portada && !f.opinion; }));

  /* --- de quina categoria és: si es canvia, el que s'havia omplert sol era de l'altra --- */
  await comparteix({ texto: "Mira \"Far Clar\" en Netflix\nhttps://www.netflix.com/es/title/123?s=a" });
  await omplerta("TVmaze");
  ok("de Netflix: la sèrie, i on es mira", (await te()) === "series|Far Clar|pendiente|true|" && (await p.evaluate(() => [...document.querySelectorAll("[aria-pressed='true']")].some((x) => x.textContent.trim() === "Netflix"))), await te());
  await p.click("[data-cat='libros']"); await omplerta("Open Library");
  ok("en dir que és el llibre, es treu el de la sèrie i s'omple amb el del llibre", (await te()) === "libros|Far Clar|pendiente|true|" && (await p.inputValue("#campo-autor")) === "Anna Autora", await te());
  await tanca();
  await comparteix({ titulo: "Dues vegades - Ver la serie online completas en español", texto: "https://www.justwatch.com/es/serie/dues-vegades" });
  await p.waitForSelector("#f-sugerencias");
  ok("si n'hi ha dues que es diuen igual, no en tria cap: les ensenya", (await te()) === "series|Dues vegades|pendiente|false|llista" && (await p.locator("#f-sugerencias .sug").count()) === 2, await te());
  await c.captura(p, "compartir-" + nom + "-03-dues"); await tanca();
  await comparteix({ texto: "https://www.netflix.com/es/title/123" });
  ok("si l'enllaç no diu com es diu, es demana, i l'enllaç no es perd", (await p.inputValue("#f-titulo")) === "" && (await p.inputValue("#f-opinion")) === "https://www.netflix.com/es/title/123"
    && (await p.textContent("[data-sin-nombre]")) === (es ? "El enlace no dice cómo se llama: escríbelo tú." : "L'enllaç no diu com es diu: escriu-ho tu.") && (await p.evaluate(() => document.activeElement.id)) === "f-titulo");
  await tanca();

  /* --- un enllaç enganxat al títol fa el mateix (a l'iPhone no es pot compartir amb una web) --- */
  await nova(); await p.click("[data-cat='manga']");
  ok("un enllaç enganxat al títol no hi queda escrit", (await enganxa("https://www.casadellibro.com/libro-far-clar/9788499082479/1819660")) === false); await omplerta("Open Library");
  ok("la fitxa passa a ser el que diu, amb l'estat que ja tenia", (await te()) === "libros|Far Clar|terminado|true|", await te());
  await desb("un enllaç enganxat"); await c.captura(p, "compartir-" + nom + "-04-enllac"); await tanca();
  await nova(); await enganxa("Can Prova\nCarrer Major 3, Girona\n" + CURT); await p.waitForFunction(() => document.querySelector("#f-titulo").value);
  ok("un lloc del mapa: el nom, l'adreça i l'enllaç", (await te()).startsWith("comer|Can Prova|") && (await p.evaluate(() => MR.local.leer("borrador", null) !== undefined)));
  await tanca();
  await nova(); ok("un text sense enllaç s'enganxa com sempre", (await enganxa("Far Clar")) === true); await tanca();
  await nova(); await enganxa("https://letterboxd.com/film/perfect-days-2023/\nhttps://www.justwatch.com/es/serie/the-bear"); await p.waitForSelector("#l-texto");
  ok("dos enllaços són una llista, cada un amb el seu títol", (await p.locator("[data-lista-escrita] .fila, [data-lista-escrita] label").allTextContents()).join(" ").replace(/\s+/g, " ").match(/Perfect Days|The Bear/g).length >= 2);
  await p.keyboard.press("Escape"); await p.waitForFunction(() => !document.querySelector("#l-texto"));

  /* --- el que s'ha buscat i no hi és --- */
  await p.evaluate(() => { MR.local.guardar("ultima-categoria", "series"); location.hash = "fichas"; });
  const cerca = mobil ? "#buscar-lista" : "#buscar-global"; await p.waitForSelector(cerca);
  await p.fill(cerca, "far nou"); await p.waitForTimeout(400);
  await p.locator("[data-accion='anadir-buscada']").first().click(); await omplerta("TVmaze");
  ok("«Afegeix «far nou»»: s'omple sola, amb el títol ben escrit", (await te()) === "series|Far Nou|terminado|true|", await te());
  ok("i si es tanca sense haver tocat res, no pregunta", (await tanca()) === false);
  await p.fill(cerca, "https://www.justwatch.com/es/serie/far-nou"); await p.waitForTimeout(400);
  await p.locator("[data-accion='anadir-buscada']").first().click(); await omplerta("TVmaze");
  ok("i un enllaç escrit al cercador també s'entén", (await te()) === "series|Far Nou|terminado|true|", await te());
  await tanca();
  const falten = await p.evaluate(() => Array.from(MR.faltan || []));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 5).join(" | "));
  ok("sense errors a la consola", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).slice(0, 4).join(" || "));
  await D.ctx.close();
}

async function recorregut(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  console.log("\n== compartir · " + nom + " " + mida.width + "x" + mida.height);
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina;
  p.setDefaultTimeout(10000);
  const llest = async () => { await p.waitForFunction(() => window.MR && MR.store.estado.fase === "listo", null, { timeout: 20000 }); await p.evaluate(() => { MR.faltan = MR.faltan || new Set(); }); };
  const tancat = () => p.waitForFunction(() => !document.querySelector("#f-titulo"));
  const titol = () => p.inputValue("#f-titulo");

  await p.goto(amb({ titulo: "Can Prova", texto: "Can Prova\n" + CURT }));
  await c.entrar(p, "anna@example.com", CLAU); await llest();
  await p.waitForSelector("[data-compartida]");
  ok("si cal entrar al compte, el que s'ha compartit espera i s'obre després", (await titol()) === "Can Prova");
  ok("com a lloc per menjar on es vol anar, amb l'enllaç a la vista", (await p.getAttribute("[data-estado='pendiente']", "aria-pressed")) === "true" && (await p.inputValue("#campo-mapa")) === CURT);
  ok("l'adreça queda neta: en recarregar no torna a sortir com a nou", (await p.evaluate(() => location.search)) === "");
  ok("sense desbordaments", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await c.captura(p, "compartir-" + nom + "-01-lloc");
  await p.click("[data-guardar]"); await tancat();
  const f = await p.evaluate(() => MR.store.activas()[0]);
  ok("es desa com qualsevol altra fitxa", f && f.categoria === "comer" && f.estado === "pendiente" && f.det.mapa === CURT, JSON.stringify(f && f.det));

  /* --- amb una fitxa a mig escriure: primer es recupera i després ve el que s'ha compartit --- */
  await p.goto(c.WEB); await llest();
  if (mida.width < 900) await p.click(".nav-mas"); else await p.click(".lateral .boton");
  await p.fill("#f-titulo", "A mig escriure"); await p.waitForTimeout(500);
  await p.goto(amb({ titulo: "Una pel·lícula", enlace: "https://exemple.cat/peli" })); await llest();
  await p.waitForSelector("#f-titulo");
  ok("el que estava a mig escriure va primer", (await titol()) === "A mig escriure");
  await p.click("[data-guardar]"); await p.waitForSelector("[data-compartida]");
  ok("i en desar-lo s'obre el que s'ha compartit", (await titol()) === "Una pel·lícula" && (await p.inputValue("#f-opinion")) === "https://exemple.cat/peli");
  await p.waitForTimeout(500); await p.reload(); await llest(); await p.waitForSelector("#f-titulo");
  ok("si es recarrega sense desar, no es perd", (await titol()) === "Una pel·lícula");
  await p.click("[data-guardar]"); await tancat();
  await p.waitForTimeout(600);
  ok("en desar-lo es tanca, no torna a obrir-se i no s'ha creat res de més", (await p.locator("#f-titulo").count()) === 0 && (await p.evaluate(() => MR.store.activas().length)) === 3);
  await p.goto(amb({ altre: "1" })); await llest(); await p.waitForTimeout(400);
  ok("una adreça amb altres coses no obre res", (await p.locator("#f-titulo").count()) === 0);
  const falten = await p.evaluate(() => Array.from(MR.faltan || []));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 5).join(" | "));
  ok("sense errors a la consola", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).slice(0, 4).join(" || "));
  await D.ctx.close();
}
(async () => {
  const navegador = await c.chromium.launch();
  await lectura(navegador);
  await recorregut(navegador, "mobil", c.MOBIL);
  await recorregut(navegador, "ordinador", c.ORDINADOR);
  await recorregut(navegador, "mobil-fosc-castella", c.MOBIL, { tema: "dark", idioma: "es" });
  await omplir(navegador, "mobil", c.MOBIL);
  await omplir(navegador, "ordinador-fosc-castella", c.ORDINADOR, { tema: "dark", idioma: "es" });
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
