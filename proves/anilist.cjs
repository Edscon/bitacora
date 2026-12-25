/* Portar les llistes d'AniList amb el nom d'usuari (AniList simulat, amb la forma de les respostes de debò i obres
   inventades), i els llocs des d'on es pot portar el que ja es té. A mida de mòbil, i d'ordinador en fosc i castellà. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1", CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
const d = (year, month, day) => ({ year: year || null, month: month || null, day: day || null });
const equip = (...l) => ({ edges: l.map(([role, full]) => ({ role, node: { name: { full } } })) });
const obra = (id, english, mes) => Object.assign({ id, format: "MANGA", countryOfOrigin: "JP", title: { english, romaji: "Romaji " + id }, coverImage: { extraLarge: "https://s4.anilist.co/" + id + ".jpg", large: null },
  status: "FINISHED", chapters: null, volumes: null, startDate: { year: 2001 }, genres: ["Action", "Sci-Fi"], tags: [{ name: "Shounen", rank: 90 }, { name: "Isekai", rank: 20 }], staff: equip(["Translator (Spanish)", "Tomàs Traductor"], ["Story & Art", "Anna Autora"], ["Director", "Dina Directora"]) }, mes);
const entrada = (status, media, mes) => Object.assign({ status, score: 0, progress: 0, startedAt: d(), completedAt: d(), media }, mes);
const repetida = entrada("CURRENT", obra(1, "Pirates provats", { status: "RELEASING" }), { progress: 1100, score: 85, startedAt: d(2020, 3) });
const MANGA = [[repetida, entrada("COMPLETED", obra(2, "La torre provada", { countryOfOrigin: "KR", chapters: 179 }), { progress: 179, score: 92, startedAt: d(2021, 1, 5), completedAt: d(2021, 6, 7) })],
  [repetida, entrada("PLANNING", obra(3, "Novel·la provada", { format: "NOVEL", chapters: 90 })), entrada("DROPPED", obra(4, null), { progress: 12 })]];
const ANIME = [[entrada("COMPLETED", obra(5, "El viatge provat", { format: "MOVIE" }), { score: 100, completedAt: d(2019) }), entrada("CURRENT", obra(6, "Sèrie provada", { format: "TV" }), { progress: 7 }), entrada("COMPLETED", obra(7, "Un videoclip", { format: "MUSIC" }))]];

async function recorregut(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  console.log("\n== anilist · " + nom);
  await c.netejar(); await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina, demanat = [];
  const foto = await c.imatgeDeProva(p, 230, 330);
  let mode = "be";
  await p.route("https://s4.anilist.co/**", (r) => r.fulfill({ status: 200, contentType: "image/jpeg", headers: CORS, body: foto }));
  await p.route("https://graphql.anilist.co/**", (r) => {
    if (r.request().method() === "OPTIONS") return r.fulfill({ status: 200, headers: CORS });
    const v = JSON.parse(r.request().postData()).variables; demanat.push(v.u + ":" + v.t + ":" + v.c);
    const cos = (status, x) => r.fulfill({ status, contentType: "application/json", headers: CORS, body: JSON.stringify(x) });
    if (mode === "limit") return cos(429, {});
    if (v.u !== "Lectora") return cos(404, { errors: [{ message: "User not found", status: 404 }], data: { MediaListCollection: null } });
    const trossos = v.t === "MANGA" ? MANGA : ANIME;
    cos(200, { data: { MediaListCollection: { hasNextChunk: v.c < trossos.length, lists: [{ entries: trossos[v.c - 1] }] } } });
  });
  const mirar = async (n) => { const x = await c.desbordaments(p); ok("sense desbordaments: " + n, x.length === 0, x.join(" | ")); await c.captura(p, "anilist-" + n + "-" + nom); };
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.waitForSelector("[data-accion='traer-de']");
  const de = () => p.evaluate(() => [...document.querySelectorAll("[data-traer]")].map((x) => x.dataset.traer).join());
  ok("el primer dia s'ofereix tot el que es pot portar", (await de()) === "steam,playnite,anilist,goodreads,letterboxd,googlemaps,lista,copia", await de());
  await mirar("inici");
  const buida = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(300); return de(); };
  ok("en una categoria buida, només el que hi va", (await buida("videojuegos")) === "steam,playnite,lista" && (await buida("manga")) === "anilist,lista" && (await buida("viajes")) === "lista", await de());
  await buida("manga"); await p.click("[data-traer='anilist']"); await p.waitForSelector("#anilist-usuario");
  await p.fill("#anilist-usuario", "Ningu"); await p.click("[data-accion='anilist-traer']"); await p.waitForSelector("#anilist-cuerpo [role='alert'], [data-anilist] [role='alert']");
  ok("si no existeix o és privada, ho diu", /Ningu/.test(await p.textContent("[data-anilist] [role='alert']")));
  await mirar("error");
  mode = "limit"; await p.click("[data-accion='anilist-traer']"); await p.waitForFunction(() => { const e = document.querySelector("[data-anilist] [role='alert']"); return e && !/Ningu/.test(e.textContent); });
  ok("si AniList va massa carregat, demana esperar", true); mode = "be"; demanat.length = 0;
  await p.fill("#anilist-usuario", "https://anilist.co/user/Lectora/mangalist"); await p.click("[data-accion='anilist-traer']"); await p.waitForSelector("[data-anilist='lista']");
  ok("amb l'adreça del perfil també va, i es demanen tots els trossos", demanat.slice().sort().join() === "Lectora:ANIME:1,Lectora:MANGA:1,Lectora:MANGA:2", demanat.join());
  const surt = await p.evaluate(() => [...document.querySelectorAll("[data-grupo-traer]")].map((g) => g.dataset.grupoTraer + ":" + [...g.querySelectorAll("[data-de]")].map((x) => x.dataset.de).join("+")).join("|"));
  ok("cada cosa a la seva categoria, sense repetits", surt === "peliculas:El viatge provat|series:Sèrie provada|libros:Novel·la provada|manga:Pirates provats+Romaji 4|manhwa:La torre provada", surt);
  await mirar("llista");
  await p.click("[data-de='Romaji 4'] .elegir-marca");
  await p.click("[data-accion='anilist-guardar']"); await p.waitForSelector("[data-anilist]", { state: "detached" });
  const f = await p.evaluate(() => Object.fromEntries(MR.store.activas().map((x) => [x.titulo, [x.categoria, x.estado, x.nota, x.inicio, x.fin, x.det.voy ? x.det.voy.n + x.det.voy.u : "", !!x.portada].join(":")])));
  ok("es desen amb l'estat, la nota, les dates, el capítol i la portada", Object.keys(f).length === 5 && f["Pirates provats"] === "manga:en_curso:8.5:2020-03::1100capitulo:true"
    && f["La torre provada"] === "manhwa:terminado:9.2:2021-01-05:2021-06-07::true" && f["El viatge provat"] === "peliculas:terminado:10::2019::true" && f["Novel·la provada"] === "libros:pendiente:::::true" && f["Sèrie provada"] === "series:en_curso::::7capitulo:true", JSON.stringify(f));
  const dades = () => p.evaluate(() => Object.fromEntries(MR.store.activas().map((x) => [x.titulo, Object.keys(x.det).filter((k) => k !== "voy").sort().map((k) => x.det[k]).join(":")])));
  const d1 = await dades(), espera1 = { "Pirates provats": "Anna Autora:Shonen:Acción,Ciencia ficción:en_publicacion", "La torre provada": "Anna Autora:Acción,Ciencia ficción:finalizado:179", "Novel·la provada": "Anna Autora:90:Novela,Ciencia ficción",
    "El viatge provat": "Dina Directora:2001:Anime,Acción,Ciencia ficción", "Sèrie provada": "finalizada:Anime,Acción,Ciencia ficción" };
  ok("i arriben amb tot el que en sap AniList: qui l'ha fet, els gèneres, els totals…", Object.keys(espera1).every((k) => d1[k] === espera1[k]), JSON.stringify(d1));
  await p.waitForFunction(() => MR.store.estado.guardando === 0 && MR.store.estado.sinSubir === 0); await p.waitForTimeout(400);

  /* repetir-ho: el nom ja hi és, el que tens es posa al dia i el que no es va voler surt sense marcar */
  const novela = MANGA[1][1], serie = ANIME[0][1], abans = [novela, serie].map((x) => Object.assign({}, x));
  repetida.progress = 1105; Object.assign(novela, { status: "COMPLETED", score: 80, completedAt: d(2022, 3) }); Object.assign(serie, { status: "COMPLETED", progress: 12, score: 90 });
  try {
    await p.evaluate(() => { location.hash = "ajustes"; }); await p.click("[data-panel='steam'] [data-accion='anilist']"); await p.waitForSelector("#anilist-usuario");
    ok("recorda el nom en aquest aparell", (await p.inputValue("#anilist-usuario")) === "Lectora");
    await p.click("[data-accion='anilist-traer']"); await p.waitForSelector("[data-grupo-traer='avanzan']");
  } finally { repetida.progress = 1100; Object.assign(novela, abans[0]); Object.assign(serie, abans[1]); }
  const avanca = await p.evaluate(() => [...document.querySelectorAll("[data-de]")].map((x) => x.dataset.de + ": " + x.querySelector(".fila-sub").textContent).join(" | "));
  ok("en repetir-ho, el que tens es posa al dia (una temporada acabada no acaba la sèrie) i res es duplica", /^Pirates provats: Cap\. 1100 → Cap\. 1105 \| Novel·la provada: (Pendent → Acabat · ★ 8 · març 2022|Pendiente → Terminado · ★ 8 · mar 2022) \| Romaji 4: /.test(avanca) && (await p.locator("[data-de]").count()) === 3 && (await p.getAttribute("[data-de='Romaji 4'] .elegir-marca", "aria-pressed")) === "false", avanca);
  await mirar("al-dia");
  const boto = () => p.textContent("[data-accion='anilist-guardar']"), b0 = await boto(); await p.click("[data-de='Pirates provats'] .elegir-marca");
  ok("i el que no vulguis es pot deixar com està", /2/.test(b0) && /1/.test(await boto()), b0 + " → " + await boto()); await p.click("[data-de='Pirates provats'] .elegir-marca");
  await p.click("[data-accion='anilist-guardar']"); await p.waitForSelector("[data-anilist]", { state: "detached" });
  const com = () => p.evaluate(() => ["Pirates provats", "Novel·la provada", "Sèrie provada"].map((t) => { const x = MR.store.activas().find((y) => y.titulo === t); return [x.estado, x.det.voy ? x.det.voy.n : "", x.nota, x.fin].join("/"); }).join(" ") + " " + MR.store.activas().length);
  ok("canvia el que ha canviat, i prou", (await com()) === "en_curso/1105/8.5/ terminado//8/2022-03 en_curso/7// 5", await com());
  await p.waitForFunction(() => MR.store.estado.guardando === 0);
  await p.locator("[data-aviso-accion]").last().click(); await p.waitForFunction(() => MR.store.activas().some((y) => y.det.voy && y.det.voy.n === 1100));
  ok("i es pot desfer", (await com()) === "en_curso/1100/8.5/ pendiente/// en_curso/7// 5", await com());
  /* una fitxa que ja tenies a mitges: només se n'omple el que falta */
  await p.waitForFunction(() => MR.store.estado.guardando === 0);
  await p.evaluate(() => { const x = MR.clonar(MR.store.activas().find((y) => y.titulo === "La torre provada")); x.titulo = "la torre provada"; x.det = { autor: "Qui jo dic" }; x.portada = null; delete x.sug; return MR.store.guardar(x); });
  await p.click("[data-panel='steam'] [data-accion='anilist']"); await p.click("[data-accion='anilist-traer']"); await p.waitForSelector("[data-grupo-traer='llenar']");
  const omplir = await p.textContent("[data-grupo-traer='llenar']");
  ok("de les que ja hi són, s'ofereix omplir el que falta i es diu què", /1 (fitxa|ficha)/.test(omplir) && /Portada · (Capítols totals · Publicació · Gènere · Títol|Capítulos totales · Publicación · Género · Título)/.test(omplir), omplir);
  await mirar("omplir");
  await p.click("[data-grupo-traer='llenar'] .elegir-marca");
  ok("i es pot dir que no", await p.isDisabled("[data-accion='anilist-guardar']"));
  await p.click("[data-grupo-traer='llenar'] .elegir-marca"); await p.click("[data-accion='anilist-guardar']"); await p.waitForSelector("[data-anilist]", { state: "detached" });
  const d2 = await dades(); ok("s'omple el que era buit, i el que ja hi havia no canvia", d2["La torre provada"] === "Qui jo dic:Acción,Ciencia ficción:finalizado:179", JSON.stringify(d2));
  await p.waitForFunction(() => MR.store.estado.guardando === 0);
  await p.locator("[data-aviso-accion]").last().click(); await p.waitForFunction(() => MR.store.activas().some((y) => y.titulo === "la torre provada"));
  ok("i també es pot desfer", (await dades())["la torre provada"] === "Qui jo dic", JSON.stringify(await dades()));
  await p.waitForFunction(() => MR.store.estado.guardando === 0); await p.waitForTimeout(400);

  /* una llista molt llarga: cercador, i es pinta a trossos */
  MANGA[1].push(...Array.from({ length: 400 }, (_, i) => entrada("PLANNING", obra(1000 + i, "Llarga número " + i))));
  try {
    await p.click("[data-panel='steam'] [data-accion='anilist']"); await p.click("[data-accion='anilist-traer']"); await p.waitForSelector("#traer-buscar");
  } finally { MANGA[1].splice(-400); }
  const files = () => p.locator("[data-grupo-traer='manga'] .elegir-fila").count();
  ok("d'una llista llarga se'n pinten unes quantes i la resta es demana", (await files()) === 60 && /341/.test(await p.textContent("[data-ver-mas='manga']")), await files());
  await p.click("[data-ver-mas='manga']"); ok("«Mostra'n més» n'afegeix", (await files()) === 260, await files());
  const marcades = () => p.evaluate(() => document.querySelector("[data-accion='anilist-guardar']").textContent.replace(/\D/g, ""));
  await p.fill("#traer-buscar", "numero 39"); await mirar("cercar");
  ok("el cercador troba sense accents ni ordre", (await files()) === 14, await files());
  const n0 = +(await marcades()); await p.click("[data-todas='manga']"); const n1 = +(await marcades());
  ok("marcar-ho tot només toca el que es veu, i la resta queda com estava", Math.abs(n1 - n0) === 14, n0 + " → " + n1);
  await p.fill("#traer-buscar", "zzz"); ok("si no hi ha res, ho diu", (await p.locator("[data-grupo-traer]").count()) === 0 && (await p.textContent("[data-anilist='lista']")).includes("zzz"));
  await p.keyboard.press("Escape"); if (await p.locator("[data-anilist]").count()) await p.keyboard.press("Escape");
  await p.waitForSelector("[data-anilist]", { state: "detached" }); await p.waitForTimeout(400);

  await p.evaluate(() => document.querySelector("[data-panel='steam']").scrollIntoView()); await mirar("ajustos");

  /* després de portar-ne moltes: l'ordre és el d'AniList (l'últim tocat, primer) i «En curs» no és una tira sense fi */
  const orig = MANGA[1].slice(); MANGA[1].push(...Array.from({ length: 30 }, (_, i) => entrada("CURRENT", obra(2000 + i, "Seguida " + i), { progress: 1, updatedAt: 5000 + (i * 7) % 30 })));
  try {
    await p.click("[data-panel='steam'] [data-accion='anilist']"); await p.click("[data-accion='anilist-traer']"); await p.waitForSelector("[data-anilist='lista']");
  } finally { MANGA[1].splice(0, 99, ...orig); }
  await p.click("[data-accion='anilist-guardar']"); await p.waitForSelector("[data-anilist]", { state: "detached" });
  await p.evaluate(() => { location.hash = "inicio"; }); await p.waitForSelector("[data-accion='todo-en-curso']");
  const tira = await p.evaluate(() => [...document.querySelector(".carril").querySelectorAll(".tarjeta")].map((x) => x.getAttribute("aria-label").split(",")[0]));
  const espera = Array.from({ length: 30 }, (_, i) => i).sort((a, b) => (b * 7) % 30 - (a * 7) % 30).slice(0, 12).map((i) => "Seguida " + i);
  ok("a l'inici, les dotze últimes en l'ordre d'AniList", tira.join() === espera.join(), tira.join());
  await mirar("en-curs");
  await p.click("[data-accion='todo-en-curso']"); await p.waitForSelector("[data-grupo='1']");
  ok("i «Mostra-les totes» les ensenya totes", /32/.test(await p.textContent(".cuenta-lista p")) && !/:/.test(await p.textContent("[data-grupo='1'] p")), await p.textContent("[data-grupo='1'] p") + " " + await p.textContent(".cuenta-lista p"));
  const falten = await p.evaluate(() => Array.from(MR.faltan || [])), errors = D.errors.filter((e) => !/Failed to load resource/.test(e));
  ok("cap text sense traduir ni errors", falten.length === 0 && errors.length === 0, falten.join(" | ") + errors.join(" || "));
  await D.ctx.close();
}

(async () => {
  const navegador = await c.chromium.launch();
  await recorregut(navegador, "mobil", c.MOBIL);
  await recorregut(navegador, "ordinador-fosc-castella", c.ORDINADOR, { tema: "dark", idioma: "es" });
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
