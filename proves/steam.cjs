/* Els jocs: portar els de Steam i lligar les expansions amb el seu joc. De Steam, el text enganxat (sense pantalla) i el full sencer, fins que les fitxes són desades.
   A mida de mòbil i d'ordinador, i en fosc i castellà. La llista és inventada, amb la forma que dona Steam. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";
const filtreErrors = (e) => !/Failed to load resource/.test(e);
const BASE = c.FIRESTORE + "/v1/projects/" + c.PROJECTE + "/databases/(default)/documents/";
const ADMIN = { Authorization: "Bearer owner", "Content-Type": "application/json" };
function valor(x) {
  if (x === null) return { nullValue: null };
  if (typeof x === "string") return { stringValue: x };
  if (typeof x === "boolean") return { booleanValue: x };
  if (typeof x === "number") return Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x };
  if (Array.isArray(x)) return { arrayValue: { values: x.map(valor) } };
  const camps = {}; Object.keys(x).forEach((k) => { camps[k] = valor(x[k]); });
  return { mapValue: { fields: camps } };
}
const posar = (uid, id, dades) => c.peticio(BASE + "usuarios/" + uid + "/fichas?documentId=" + id, { method: "POST", headers: ADMIN, body: JSON.stringify(valor(dades).mapValue) });
const DIA = 86400, ARA = Math.floor(Date.now() / 1000);
const LLISTA = { response: { game_count: 6, games: [
  { appid: 11, name: "Joc Nou™", playtime_forever: 754, rtime_last_played: ARA - 3 * DIA },
  { appid: 12, name: "Joc Vell", playtime_forever: 90, rtime_last_played: ARA - 400 * DIA },
  { appid: 13, name: "Joc Antic", playtime_forever: 6000, rtime_last_played: DIA },
  { appid: 14, name: "Provat i prou", playtime_forever: 59, rtime_last_played: ARA - DIA },
  { appid: 15, name: "El Meu: Joc®", playtime_forever: 1200, rtime_last_played: ARA - 40 * DIA },
  { appid: 16, name: "Pendent", playtime_forever: 300, rtime_last_played: ARA - 50 * DIA }
] } };

async function comptes(navegador) {
  console.log("\n== steam · comptes");
  const D = await c.dispositiu(navegador, c.ORDINADOR), p = D.pagina;
  await p.goto(c.WEB); await p.waitForFunction(() => window.MR && MR.steam);
  const r = await p.evaluate((L) => {
    const falla = (x) => { try { MR.steam.leer(x); return "cap error"; } catch (e) { return e.mensaje; } };
    const l = MR.steam.leer("  JSON\n" + JSON.stringify(L) + "\n");
    const f = (o) => Object.assign({ id: o.titulo, categoria: "videojuegos", estado: "terminado", det: {}, portada: null }, o);
    const k = MR.steam.comparar(l.juegos, [f({ titulo: "Un altre nom", portada: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12/library_600x900.jpg", det: { horas: 1 } }),
      f({ titulo: "el meu joc", det: { horas: 50 } }), f({ titulo: "Joc antic", ejemplo: true }), f({ titulo: "joc nou", categoria: "libros" }), f({ titulo: "Pendent", estado: "pendiente" })]);
    return { jocs: l.juegos.map((j) => [j.nombre, j.horas, !!j.ultima].join(":")).join("|"), pocs: l.pocos, nous: k.nuevos.map((j) => j.app).join(), pugen: k.cambian.map((x) => x.ficha.titulo + ":" + x.horas + ":" + (x.inicio || "")).join(), iguals: k.iguales,
      text: falla("hola"), altre: falla("{\"a\":1}"), buit: falla("{\"response\":{}}"), senseNoms: falla("{\"response\":{\"games\":[{\"appid\":1,\"playtime_forever\":90}]}}") };
  }, LLISTA);
  ok("llegeix els jocs, sense ™, en hores i amb l'últim primer", r.jocs === "Joc Nou:13:true|El Meu: Joc:20:true|Pendent:5:true|Joc Vell:2:true|Joc Antic:100:false", r.jocs);
  ok("els de menys d'una hora no surten, però es compten", r.pocs === 1);
  ok("reconeix els que ja hi són, per la caràtula o pel nom; els exemples i les altres categories no compten", r.nous === "11,13" && r.pugen === "Un altre nom:2:", r.nous + " · " + r.pugen);
  ok("si ja hi tens més hores, o el tens pendent, no es toca", r.iguals === 2, String(r.iguals));
  ok("cada text que no serveix diu què passa", new Set([r.text, r.buit, r.senseNoms]).size === 3 && r.altre === r.text && !/cap error/.test([r.text, r.buit, r.senseNoms].join()), JSON.stringify(r));
  const parts = await p.evaluate((ara) => {
    const g = (appid, name, min, dies) => ({ appid, name, playtime_forever: min, rtime_last_played: ara - dies * 86400 });
    const l = MR.steam.leer(JSON.stringify({ response: { games: [g(1, "Batalla Provada™ 6", 270, 50), g(2, "Batalla Provada™ 6 Open Beta", 230, 10), g(3, "Crida: Guerra", 30, 900), g(4, "Crida: Guerra - Multiplayer", 2831, 800),
      g(5, "Crida: Guerra - Zombies", 10, 700), g(6, "Sol Playtest", 90, 5), g(7, "Rovell - Staging Branch", 0, 1), g(8, "Rovell", 20, 3), g(9, "Contest", 120, 2)] } }));
    const x = (name, sourceName, h) => ({ playniteId: name, name, sourceName, playtimeSeconds: h * 3600 });
    return { jocs: l.juegos.map((j) => [j.nombre, j.horas, Math.round((ara * 1000 - new Date(j.ultima + "T12:00:00")) / 86400000), (j.partes || []).join("+")].join(":")).sort().join("|"), pocs: l.pocos,
      consoles: MR.steam.leerPlaynite(JSON.stringify([["Sony PlayStation 4"], ["PC (Windows)", "Nintendo Switch 2"], ["Microsoft Xbox Series"], ["Microsoft Xbox One", "PC (Windows)"], ["Macintosh"], ["Nintendo 64"], []].map((platforms, i) => Object.assign(x("Joc " + i, "Epic", 9 - i), { platforms }))))
        .juegos.sort((a, b) => a.nombre < b.nombre ? -1 : 1).map((j) => j.plataforma).join(),
      altres: MR.steam.leerPlaynite(JSON.stringify([x("Joc Provat", "Epic", 3), x("Joc Provat (Beta)", "Steam", 2)])).juegos.map((j) => [j.nombre, j.horas, j.tiendas.join("+")].join(":")).join("|") };
  }, ARA);
  ok("la beta i les parts d'un joc que també hi és se sumen a ell; si el joc no hi és, surten soles", /^Batalla Provada 6:8:(9|10|11):Open Beta\|Contest:2:\d+:\|Crida: Guerra:48:(699|700|701):Multiplayer\|Sol Playtest:2:\d+:$/.test(parts.jocs) && parts.pocs === 1, parts.jocs + " · " + parts.pocs);
  ok("la plataforma, amb el nom que té aquí: si en diu més d'una, la consola abans que el PC", parts.consoles === "PS4,Switch 2,Xbox Series,Xbox One,PC,PC,PC", parts.consoles);
  ok("i entre botigues, també", parts.altres === "Joc Provat:5:Epic+Steam", parts.altres);
  await D.ctx.close();
}

/* L'altre text de Steam, sense noms: el primer i l'últim dia que es va jugar a cada cosa. */
const A = (d) => Date.parse(d + "T12:00:00Z") / 1000;
const DATES = { response: { games: [
  { appid: 11, last_playtime: A("2026-12-01"), playtime_forever: 800, first_playtime: A("2026-10-05"), first_windows_playtime: A("2026-10-07"), first_deck_playtime: A("2026-10-03"), first_mac_playtime: 0 },
  { appid: 12, last_playtime: A("2025-03-20"), playtime_forever: 90, first_playtime: A("2025-02-10") },
  { appid: 13, last_playtime: DIA, playtime_forever: 6000, first_playtime: DIA },
  { appid: 15, last_playtime: A("2026-11-10"), playtime_forever: 1200, first_playtime: A("2024-04-02") },
  { appid: 99, last_playtime: A("2026-11-10"), playtime_forever: 3, first_playtime: A("2026-11-10") }
] } };
async function dates(navegador) {
  console.log("\n== steam · les dates");
  const D = await c.dispositiu(navegador, c.MOBIL), p = D.pagina;
  await p.goto(c.WEB); await p.waitForFunction(() => window.MR && MR.steam);
  const r = await p.evaluate(({ L, T }) => {
    const s = JSON.stringify(T), d = MR.steam.leerDias(s), tall = MR.steam.leerDias(s.slice(0, s.indexOf("\"appid\":13"))), jocs = (x, y) => MR.steam.leer(JSON.stringify(x), y).juegos;
    const g = (appid, name, min, ultim) => ({ appid, name, playtime_forever: min, rtime_last_played: ultim }), de = (l, app) => l.find((j) => j.app === app) || {};
    const f = (o) => Object.assign({ id: o.titulo, categoria: "videojuegos", estado: "terminado", inicio: null, fin: null, det: { horas: 500 }, portada: null }, o);
    const k = MR.steam.comparar([{ app: "1", nombre: "Sense", horas: 1, primera: "2025-02-10", ultima: "2025-03-20" }, { app: "2", nombre: "Amb inici", horas: 1, primera: "2025-02-10" }, { app: "3", nombre: "Acabat abans", horas: 1, primera: "2025-02-10" },
      { app: "4", nombre: "Només el mes", horas: 1, primera: "2025-02-10" }, { app: "5", nombre: "Pendent", horas: 1, primera: "2025-02-10" }, { app: "6", nombre: "No se sap", horas: 1, primera: null }, { app: "7", nombre: "Nou", horas: 1, primera: null }, { app: "8", nombre: "En curs", horas: 1, primera: "2026-10-03" }],
      [f({ titulo: "Sense", fin: "2025-03-20" }), f({ titulo: "Amb inici", inicio: "2024-01-01", fin: "2025-03-20" }), f({ titulo: "Acabat abans", fin: "2024-06-01" }), f({ titulo: "Només el mes", fin: "2025-02" }), f({ titulo: "Pendent", estado: "pendiente" }), f({ titulo: "No se sap", fin: "2025-01-01" }), f({ titulo: "En curs", estado: "en_curso" })]);
    const fa = (n) => MR.hoy(new Date(Date.now() - n * 86400000)), pc = { plataforma: "PC", horas: 10 }, j = (app, nombre, ultima, hores) => ({ app, nombre, horas: hores || 12, primera: null, ultima });
    const z = MR.steam.comparar([j("1", "Tornat", "2026-06-20"), j("2", "Mateixes hores", "2026-06-20", 10), j("3", "Repeticions a mà", "2026-06-20"), j("4", "A la consola", "2026-06-20"), j("5", "Sense hores", "2026-06-20"), j("6", "Només l'any", "2026-06-20"),
      j("7", "Aturat", fa(40)), j("8", "D'ara", fa(3)), j("9", "Començat després", fa(40)), j("10", "Un altre dia", "2026-06-20")],
      [f({ titulo: "Tornat", fin: "2026-03-15", det: pc }), f({ titulo: "Mateixes hores", fin: "2026-03-15", det: pc }), f({ titulo: "Repeticions a mà", fin: "2026-03-15", det: pc, veces: [{ fecha: "2026-06-20", nota: null, comentario: "" }] }),
        f({ titulo: "A la consola", fin: "2026-03-15", det: { plataforma: "PS5", horas: 10 } }), f({ titulo: "Sense hores", fin: "2026-03-15", det: { plataforma: "PC" } }), f({ titulo: "Només l'any", fin: "2026", det: pc }), f({ titulo: "Aturat", estado: "en_curso", det: pc }),
        f({ titulo: "D'ara", estado: "en_curso", det: pc }), f({ titulo: "Començat després", estado: "en_curso", inicio: fa(2), det: pc }), f({ titulo: "Un altre dia", fin: "2026-07-01", det: pc })]);
    return { finals: z.finales.map((x) => x.ficha.titulo + ":" + (x.fin === fa(40) ? "fa 40" : x.fin)).join(), primer: [11, 12, 13, 15].map((n) => d.por[n].primera).join(), ultim: d.por[13].ultima, sencer: d.cortado, tall: Object.keys(tall.por).join() + ":" + tall.cortado, altre: [MR.steam.leerDias(JSON.stringify(L)), MR.steam.leerDias("hola")].join(),
      amb: jocs(L, d.por).map((j) => j.app + ":" + j.primera).sort().join(), sense: jocs(L).every((j) => j.primera === null),
      junts: jocs({ response: { games: [g(1, "Crida", 60, 1700000000), g(2, "Crida - Multiplayer", 90, 1710000000)] } }, { 1: { primera: "2023-05-01" }, 2: { primera: "2023-01-08" } })[0].primera,
      enrere: jocs({ response: { games: [g(1, "Estrany", 90, 1700000000)] } }, { 1: { primera: "2025-05-01" } })[0].primera, pont: jocs({ response: { games: [Object.assign(g(1, "Del pont", 90, 1700000000), { first_playtime: 1690000000 })] } })[0].primera,
      cambien: k.cambian.map((x) => x.ficha.titulo + ":" + (x.horas || "") + ":" + x.inicio).join(), iguals: k.iguales, sinDia: k.sinDia };
  }, { L: LLISTA, T: DATES });
  ok("de cada joc se'n sap el primer dia, a l'aparell que sigui; una data inventada no val", r.primer === "2026-10-03,2025-02-10,,2024-04-02" && r.ultim === null && r.sencer === false, JSON.stringify(r));
  ok("si el text arriba tallat, es llegeix el que hi ha i se sap", r.tall === "11,12:true", r.tall);
  ok("la llista de jocs i un text qualsevol no són les dates", r.altre === ",", r.altre);
  ok("amb els dos textos, cada joc té el seu primer dia", r.amb === "11:2026-10-03,12:2025-02-10,13:null,15:2024-04-02,16:null" && r.sense, r.amb);
  ok("un joc i les seves parts comencen el dia de la primera", r.junts === "2023-01-08", r.junts);
  ok("un primer dia que va darrere de l'últim no es fa servir", r.enrere === null, String(r.enrere));
  ok("amb el botó de connectar, el primer dia ja ve amb la llista", r.pont === "2023-07-22", r.pont);
  ok("a les fitxes que ja hi són només s'hi posa el dia que falta, i si no va darrere del final", r.cambien === "Sense::2025-02-10,Només el mes::2025-02-10,En curs::2026-10-03" && r.iguals === 4 && r.sinDia === 2, [r.cambien, r.iguals, r.sinDia].join(" · "));
  ok("canvia l'últim dia del que s'ha tornat a jugar després d'apuntar-lo, i es pot donar per acabat el que fa més d'un mes que està en curs; res més", r.finals === "Tornat:2026-06-20,Aturat:fa 40", r.finals);
  await D.ctx.close();
}

/* El text de la llista, tal com pot arribar quan es copia amb el mòbil: tallat, enganxat dues vegades, amb salts de línia… */
async function trencada(navegador) {
  console.log("\n== steam · text que no arriba sencer");
  const D = await c.dispositiu(navegador, c.MOBIL), p = D.pagina;
  await p.goto(c.WEB); await p.waitForFunction(() => window.MR && MR.steam);
  const r = await p.evaluate((L) => {
    L.response.games[2].name = "El {joc} \"rar\" \\ [3]";
    const s = JSON.stringify(L), tall = s.indexOf("El {joc}");
    const llegir = (x) => { try { const l = MR.steam.leer(x); return [l.juegos.length + l.pocos, l.faltan, l.juegos.map((j) => j.app + ":" + j.horas).sort().join()].join("/"); } catch (e) { return e.mensaje; } };
    return { be: llegir(s), final: llegir(s.slice(0, -3)), mig: llegir(s.slice(0, tall)), dos: llegir(s + s), dues: llegir(s.slice(0, tall) + s), linies: [3, 7, 11].map((n) => llegir(s.replace(new RegExp("(.{" + n + "})", "g"), "$1\n"))).join("|"), resta: llegir(s.slice(tall)),
      nom: MR.steam.leer(s.slice(0, -3)).juegos.find((j) => j.app === "13").nombre, espai: MR.steam.leer(s.replace("Joc Vell", "Joc\nVell")).juegos.find((j) => j.app === "12").nombre,
      clau: llegir("Forbidden\n\nAccess is denied. Retrying will not help. Please verify your key= parameter."), altre: llegir("hola {\"a\":1}") };
  }, LLISTA);
  const totes = "6/0/11:13,12:2,13:100,15:20,16:5";
  ok("sencera, es llegeix com sempre", r.be === totes, r.be);
  ok("si falten els últims signes, dues vegades, o tallada i tornada a enganxar, hi són tots", r.final === totes && r.dos === totes && r.dues === totes, [r.final, r.dos, r.dues].join(" · "));
  ok("amb salts de línia pel mig, també, i amb les hores bones", r.linies === [totes, totes, totes].join("|") && r.espai === "Joc Vell", r.linies + " · " + r.espai);
  ok("tallada pel mig, surten els que han arribat i se sap quants en falten", r.mig === "2/4/11:13,12:2", r.mig);
  ok("i l'altre tros, sol, també es llegeix", r.resta === "3/0/15:20,16:5", r.resta);
  ok("un nom amb claus, cometes i barres no la confon", r.nom === "El {joc} \"rar\" \\ [3]", r.nom);
  ok("si Steam no reconeix la clau, es diu això i no que el text no val", r.clau !== r.altre && /clau|clave/.test(r.clau), r.clau + " · " + r.altre);
  await D.ctx.close();
}

/* Les altres botigues, amb el fitxer que deixa Playnite (complement «Playnite Library Exporter», versió 1). */
const joc = (name, botiga, hores, mes) => Object.assign({ playniteId: "id-" + name + botiga, name, sourceName: botiga, steamAppId: null, hidden: false, platforms: ["PC (Windows)"], lastActivity: null, playtimeSeconds: Math.round(hores * 3600) }, mes || {});
const PLAYNITE = { schemaVersion: 1, generator: { name: "Playnite Library Exporter" }, games: [
  joc("Atracament Provat V™", "Rockstar Games", 120.4, { lastActivity: new Date((ARA - 5 * DIA) * 1000).toISOString() }), joc("Joc Repetit", "Epic", 3), joc("Joc repetit®", "GOG", 2.4, { lastActivity: "2024-03-02T12:00:00Z" }),
  joc("De consola", "PlayStation", 40, { platforms: ["Sony PlayStation 5"], lastActivity: "2023-05-06T12:00:00Z" }), joc("De Steam", "Steam", 9, { steamAppId: 77 }), joc("Regalat", "Epic", 0), joc("Amagat", "Epic", 50, { hidden: true })] };
async function playnite(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  console.log("\n== steam · altres botigues · " + nom);
  await c.netejar(); await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina;
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  const fora = []; p.on("request", (r) => { if (!/127\.0\.0\.1|localhost|^data:|^blob:|akamai|google|firebase/.test(r.url())) fora.push(r.url()); });
  const tria = (cos) => p.setInputFiles("[data-archivo-playnite]", { name: "playnite-library.json", mimeType: "application/json", buffer: Buffer.from(cos) });
  const mirar = async (n) => { const d = await c.desbordaments(p); ok("sense desbordaments: " + n, d.length === 0, d.join(" | ")); await c.captura(p, "playnite-" + n + "-" + nom); };
  const obrir = async () => { await p.evaluate(() => { location.hash = "ajustes"; }); await p.click("[data-accion='playnite']"); await p.waitForSelector("[data-accion='playnite-archivo']"); };
  await obrir(); await mirar("passos");
  await tria("{\"fichas\":[]}"); await p.waitForSelector("[data-steam='playnite'] [role='alert']");
  ok("un altre fitxer ho diu, amb el nom del bo", (await p.textContent("[data-steam='playnite'] [role='alert']")).includes("playnite-library.json"));
  await tria("\uFEFF" + JSON.stringify(PLAYNITE)); await p.waitForSelector("[data-steam='lista']");
  const files = (await p.locator(".elegir-fila .fila-cuerpo").allInnerTexts()).map((x) => x.replace(/\s+/g, " ").trim());
  ok("surten els que tenen hores, amb la botiga; el repetit a dues botigues és un, amb les hores sumades; els amagats, no", files.length === 4 && /^Atracament Provat V 120 h · .* · Rockstar Games$/.test(files[0]) && files.some((x) => /^Joc Repetit 5 h · .* · Epic, GOG$/.test(x)) && !files.join().includes("Amagat"), files.join(" | "));
  await p.click("[data-accion='playnite-sin-horas']"); await p.waitForSelector(".elegir-fila:has-text('Regalat')");
  ok("els que no tenen hores es demanen a part i arriben sense marcar", (await p.getAttribute(".elegir-fila:has-text('Regalat') .elegir-marca", "aria-pressed")) === "false" && (await p.locator(".elegir-fila").count()) === 5);
  await p.click(".elegir-fila:has-text('Regalat') .elegir-marca");
  ok("i, si en tries un, surt com a pendent", (await p.locator(".elegir-fila:has-text('Regalat') select").inputValue()) === "pendiente");
  await mirar("llista");
  ok("el fitxer no s'envia enlloc", fora.length === 0, fora.join(" "));
  await p.click("[data-accion='steam-guardar']"); await p.waitForSelector("[data-steam='hecho']");
  ok("en desar, les caràtules que falten es busquen soles", /cercant|buscando/.test(await p.textContent("[data-steam='hecho']")));
  const f = await p.evaluate(() => Object.fromEntries(MR.store.activas().map((x) => [x.titulo, [x.estado, x.det.plataforma, x.det.horas || "", x.fin || "", /apps\/77\//.test(x.portada || "")].join(":")])));
  ok("es desen amb la plataforma, les hores i el dia; la caràtula, si són de Steam", f["Atracament Provat V"] === "en_curso:PC:120::false" && f["De consola"] === "terminado:PS5:40:2023-05-06:false" && f["De Steam"] === "terminado:PC:9::true" && f.Regalat === "pendiente:PC:::false", JSON.stringify(f));
  await p.keyboard.press("Escape"); await p.waitForSelector(".hoja", { state: "detached" }); await p.waitForTimeout(400);
  PLAYNITE.games[0].playtimeSeconds += 36000;
  try { await obrir(); await tria(JSON.stringify(PLAYNITE)); await p.waitForSelector("[data-grupo-traer='cambian']"); } finally { PLAYNITE.games[0].playtimeSeconds -= 36000; }
  ok("en repetir-ho només pugen les hores", (await p.textContent("[data-grupo-traer='cambian'] .lista")).includes("120 → 130 h") && (await p.locator(".elegir-fila").count()) === 1);
  const falten = await p.evaluate(() => Array.from(MR.faltan || []));
  ok("cap text sense traduir ni errors", falten.length === 0 && D.errors.filter(filtreErrors).length === 0, falten.join(" | ") + D.errors.filter(filtreErrors).join(" || "));
  await D.ctx.close();
}

/* El botó «Connecta amb Steam»: el Worker de debò (eines/steam), amb Steam simulat, i la web que hi va i en torna. */
const PONT = "https://bitacola-steam.example.workers.dev", COMPTE = "76561190000000001", CLAU_STEAM = "ABCDEF0123456789ABCDEF0123456789";
const SIGNATS = "signed,op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle";
async function connectar(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  console.log("\n== steam · connectar · " + nom);
  const pont = (await import("../eines/steam/servidor.mjs")).default, env = { STEAM_KEY: CLAU_STEAM, WEB: c.WEB };
  /* (les dates són del compte de la clau: es reconeix perquè algun joc hi té el mateix últim instant) */
  const seves = { response: { games: LLISTA.response.games.map((g) => ({ appid: g.appid, last_playtime: g.rtime_last_played, first_playtime: g.appid === 12 ? A("2024-02-10") : 0, first_deck_playtime: g.appid === 11 ? A("2024-05-06") : 0 })) } };
  const st = { valida: true, jocs: LLISTA, dies: seves, demanat: [], cau: false };
  const deDebo = globalThis.fetch;
  globalThis.fetch = async (u, o) => {
    const s = String(u);
    if (s === "https://steamcommunity.com/openid/login") { st.comprovat = String(o.body); return new Response("ns:http://specs.openid.net/auth/2.0\nis_valid:" + st.valida + "\n"); }
    if (s.startsWith("https://api.steampowered.com/IPlayerService/ClientGetLastPlayedTimes/")) { if (!st.dies) throw new Error("no contesta"); return new Response(JSON.stringify(st.dies)); }
    if (s.startsWith("https://api.steampowered.com/")) { st.demanat.push(new URL(s)); return st.cau ? new Response("", { status: 500 }) : new Response(JSON.stringify(st.jocs)); }
    return deDebo(u, o);
  };
  try {
    const demana = (cami, cap) => pont.fetch(new Request(PONT + cami, { headers: cap || {} }), env);
    const estat = "0123456789abcdef0123456789abcdef";
    const signat = (canvi) => "/tornada?" + new URLSearchParams(Object.assign({ estat, "openid.ns": "http://specs.openid.net/auth/2.0", "openid.mode": "id_res", "openid.op_endpoint": "https://steamcommunity.com/openid/login", "openid.claimed_id": "https://steamcommunity.com/openid/id/" + COMPTE,
      "openid.identity": "https://steamcommunity.com/openid/id/" + COMPTE, "openid.return_to": PONT + "/tornada?estat=" + estat, "openid.response_nonce": "2026-01-01T00:00:00Zx", "openid.assoc_handle": "1", "openid.signed": SIGNATS, "openid.sig": "x" }, canvi || {}));
    const on = async (cami) => (await demana(cami)).headers.get("location");
    if (nom === "mobil") {
      const bona = await on(signat()), passi = (/#steam=([^&]+)&/.exec(bona) || [])[1];
      ok("pont: amb la sessió confirmada torna a la web amb un passi", bona.startsWith(c.WEB + "#steam=" + COMPTE + ".") && bona.endsWith("&estat=" + estat) && /check_authentication/.test(st.comprovat), bona);
      const dolentes = [await on(signat({ "openid.return_to": "https://una-altra.example/tornada" })), await on(signat({ "openid.claimed_id": "https://dolent.example/openid/id/" + COMPTE })), await on(signat({ "openid.op_endpoint": "https://dolent.example/" })), await on(signat({ "openid.signed": "signed" })), await on(signat({ "openid.mode": "cancel" }))];
      st.valida = false; dolentes.push(await on(signat())); st.valida = true;
      ok("pont: una resposta que no quadra, o que Steam no confirma, no dona passi", dolentes.every((x) => x.startsWith(c.WEB + "#steam-no=")), dolentes.join(" "));
      const jocs = (p) => demana("/jocs", { Authorization: "Bearer " + p });
      const fals = passi.replace(COMPTE, "76561190000000002"), b = await jocs(passi), ara = Date.now;
      ok("pont: amb el passi dona els jocs d'aquell compte, i només a la nostra web", b.status === 200 && st.demanat[0].searchParams.get("steamid") === COMPTE && b.headers.get("access-control-allow-origin") === new URL(c.WEB).origin);
      ok("pont: sense passi, amb un de retocat o fora de temps, res", (await demana("/jocs")).status === 401 && (await jocs(fals)).status === 401 && await (async () => { Date.now = () => ara() + 700000; try { return (await jocs(passi)).status === 401; } finally { Date.now = ara; } })() && st.demanat.length === 1);
      const cos = await b.text(), primers = async () => JSON.parse(await (await jocs(passi)).text()).response.games.map((g) => g.appid + ":" + (g.first_playtime || "")).join();
      ok("pont: la clau de Steam no surt mai enlloc", !(cos + (await on("/entrar?estat=" + estat))).includes(CLAU_STEAM));
      ok("pont: cada joc porta el dia que es va començar, a l'aparell que sigui", JSON.parse(cos).response.games.map((g) => g.first_playtime || "").join() === [A("2024-05-06"), A("2024-02-10"), "", "", "", ""].join(), cos);
      st.dies = { response: { games: seves.response.games.map((g) => Object.assign({}, g, { last_playtime: g.last_playtime - 5 })) } };
      const altri = await primers(); st.dies = null;
      ok("pont: si la clau és d'un altre compte, o Steam no dona les dates, la llista surt sense", altri === "11:,12:,13:,14:,15:,16:" && (await primers()) === altri, altri);
      st.dies = seves;
    }
    await c.netejar(); await c.nouUsuari("anna@example.com", CLAU);
    const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina, es = opcions.idioma === "es";
    await D.ctx.route("**/js/config.js*", async (r) => { const q = await r.fetch(); await r.fulfill({ response: q, body: (await q.text()).replace('MR.STEAM_PUENTE = ""', 'MR.STEAM_PUENTE = "' + PONT + '"') }); });
    let entra = true;
    await D.ctx.route(PONT + "/**", async (r) => {
      const q = r.request(), x = await pont.fetch(new Request(q.url(), { method: q.method(), headers: { authorization: q.headers().authorization || "" } }), env), l = x.headers.get("location");
      /* (Playwright no deixa redirigir a una altra web des d'aquí: hi porta la pàgina) */
      if (l) return r.fulfill({ status: 200, contentType: "text/html", body: "<script>location.replace(" + JSON.stringify(l) + ")</script>" });
      return r.fulfill({ status: x.status, headers: Object.fromEntries(x.headers), body: await x.text() });
    });
    await D.ctx.route("https://steamcommunity.com/**", (r) => {
      const u = new URL(r.request().url()), t = new URL(u.searchParams.get("openid.return_to"));
      const q = new URLSearchParams(signat(entra ? {} : { "openid.mode": "cancel" }).split("?")[1]); q.set("openid.return_to", t.href); q.set("estat", t.searchParams.get("estat"));
      return r.fulfill({ status: 200, contentType: "text/html", body: "<script>location.replace(" + JSON.stringify(t.origin + "/tornada?" + q) + ")</script>" });
    });
    await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
    const obrir = async () => { await p.evaluate(() => { location.hash = "ajustes"; }); await p.click("[data-accion='steam']"); await p.waitForSelector("[data-accion='steam-conectar']"); };
    await obrir();
    ok("un sol botó, sense clau ni número ni res per enganxar", (await p.locator("#steam-cuerpo input, #steam-cuerpo textarea").count()) === 0);
    const d = await c.desbordaments(p); ok("sense desbordaments", d.length === 0, d.join(" | ")); await c.captura(p, "steam-connectar-" + nom);
    entra = false; await p.click("[data-accion='steam-conectar']"); await p.waitForSelector("[data-steam='conectar'] [role='alert']", { timeout: 20000 });
    ok("si no s'arriba a iniciar sessió, ho diu i es pot tornar a provar", (await p.textContent("[data-steam='conectar'] [role='alert']")).includes(es ? "No has llegado" : "No has arribat"));
    entra = true; await p.click("[data-accion='steam-conectar']"); await p.waitForSelector("[data-steam='lista']", { timeout: 20000 });
    ok("en tornar de Steam, els jocs ja hi són per triar", (await p.locator(".elegir-fila").count()) === 5, String(await p.locator(".elegir-fila").count()));
    ok("i el passi no queda ni a l'adreça ni desat", !(await p.evaluate(() => location.href + JSON.stringify(Object.assign({}, localStorage)) + JSON.stringify(Object.assign({}, sessionStorage)))).includes(COMPTE));
    await c.captura(p, "steam-connectat-" + nom);
    await p.click("[data-accion='steam-guardar']"); await p.waitForSelector("[data-steam='hecho']");
    ok("i es desen com sempre, amb el dia que es va començar cadascun", (await p.evaluate(() => MR.store.activas().filter((f) => f.inicio).map((f) => f.titulo + ":" + f.inicio).sort().join("|") + "|" + MR.store.activas().length)) === "Joc Nou:2024-05-06|Joc Vell:2024-02-10|5");
    await p.keyboard.press("Escape"); await p.waitForSelector(".hoja", { state: "detached" });
    await p.waitForTimeout(500);   /* (en tancar el full es torna enrere en l'historial) */
    await p.goto(c.WEB + "?a#steam=" + COMPTE + ".9999999999." + "a".repeat(64) + "&estat=" + estat); await p.waitForFunction(() => window.MR && MR.store.estado.fase === "listo"); await p.waitForTimeout(300);
    ok("una tornada que no s'havia demanat des d'aquí no fa res", (await p.locator(".hoja").count()) === 0 && !(await p.evaluate(() => location.hash)));
    st.jocs = { response: {} }; await obrir(); await p.click("[data-accion='steam-conectar']"); await p.waitForSelector("[data-steam='conectar'] [role='alert']", { timeout: 20000 });
    ok("si el perfil és privat, diu què s'ha de canviar", /Detal/.test(await p.textContent("[data-steam='conectar'] [role='alert']")));
    st.cau = true; await p.click("[data-accion='steam-conectar']"); await p.waitForFunction(() => /no contesta/.test((document.querySelector("[data-steam='conectar'] [role='alert']") || {}).textContent || ""), null, { timeout: 20000 });
    ok("si Steam no contesta, també ho diu", true);
    const falten = await p.evaluate(() => Array.from(MR.faltan || []));
    ok("cap text sense traduir ni errors", falten.length === 0 && D.errors.filter(filtreErrors).length === 0, falten.join(" | ") + D.errors.filter(filtreErrors).join(" || "));
    await D.ctx.close();
  } finally { globalThis.fetch = deDebo; }
}

async function pantalla(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  const es = opcions.idioma === "es";
  console.log("\n== steam · " + nom + " " + mida.width + "x" + mida.height);
  await c.netejar();
  const { uid } = await c.nouUsuari("anna@example.com", CLAU);
  await posar(uid, "elmeu00001", { titulo: "El meu joc", categoria: "videojuegos", estado: "terminado", inicio: null, fin: "2024-05-01", nota: 8, veredicto: "gusto", veredictoManual: false, subnotas: {}, opinion: "La meva opinió",
    etiquetas: [], con: [], favorito: true, det: { plataforma: "PS5", horas: 12 }, prioridad: null, recomendado: "", motivo: "", portada: null, v: 1, creado: 1, modificado: 1 });
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina;
  await D.ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  const obrir = async () => { await p.evaluate(() => { location.hash = "ajustes"; }); await p.click("[data-accion='steam']"); await p.waitForSelector("#steam-texto"); };
  const enganxa = async (text) => { await p.evaluate((x) => navigator.clipboard.writeText(x), text); await p.click("[data-accion='steam-pegar']"); };
  const fitxes = () => p.evaluate(() => MR.store.activas().map((f) => ({ t: f.titulo, e: f.estado, fi: f.fin, d: f.det, n: f.nota, o: f.opinion, fav: f.favorito, p: f.portada })));
  const mirar = async (n) => { const d = await c.desbordaments(p); ok("sense desbordaments: " + n, d.length === 0, d.join(" | ")); await c.captura(p, "steam-" + n + "-" + nom); };
  await obrir();
  if (nom === "ordinador") { const alts = await p.evaluate(() => [...document.querySelectorAll(".ajustes-cols > div")].map((e) => e.lastElementChild.getBoundingClientRect().bottom - e.getBoundingClientRect().top)); ok("a Ajustos, les dues columnes fan més o menys el mateix", Math.abs(alts[0] - alts[1]) < 200, alts.join()); }
  ok("sense la clau i el número, l'enllaç no es pot prémer", await p.locator("button[data-accion='steam-abrir']").isDisabled());
  await p.fill("#steam-llave", "0123456789abcdef0123456789ABCDEF"); await p.fill("#steam-cuenta", "76561190000000000");
  const a = await p.evaluate(() => { const x = document.querySelector("a[data-accion='steam-abrir']"); return x && { h: x.href, r: x.rel, t: x.target }; });
  ok("amb tots dos, obre la llista de Steam en una altra pestanya, sense dir d'on ve", a && a.h.startsWith("https://api.steampowered.com/IPlayerService/GetOwnedGames/") && a.h.includes("steamid=76561190000000000") && a.t === "_blank" && a.r.includes("noreferrer"), JSON.stringify(a));
  await mirar("passos");
  await p.fill("#steam-texto", "qualsevol cosa"); await p.waitForSelector("#steam-cuerpo .error-campo");
  ok("un text on no hi ha cap joc ho diu al costat", (await p.textContent("#steam-cuerpo .error-campo")).includes(es ? "ningún juego" : "cap joc") && (await p.locator("[data-accion='steam-ver']").count()) === 0);
  const tota = JSON.stringify(LLISTA), tall = tota.indexOf("Joc Antic"), enrere = async () => { await p.locator(".hoja .boton.secundario").last().click(); await p.waitForSelector("#steam-texto"); };
  await p.fill("#steam-texto", tota.slice(0, tall)); await p.waitForSelector("[data-steam='lista']");
  ok("en enganxar, els jocs surten sols; si el text s'ha tallat, es diu quants n'han arribat", /2 .* 6/.test(await p.textContent("[data-steam='cortada']")), await p.textContent("[data-steam='cortada']"));
  await mirar("tallada");
  await enrere(); await p.waitForTimeout(500);
  ok("tornant enrere s'hi queda, amb el text", (await p.inputValue("#steam-texto")).length === tall && (await p.locator("[data-steam='lista']").count()) === 0);
  await p.click("[data-accion='steam-ver']"); await p.waitForSelector("[data-steam='cortada']"); await enrere();
  await enganxa(tota); await p.waitForSelector("[data-steam='lista']"); await enrere();
  ok("amb el botó, el que s'ha copiat substitueix el que hi havia: no es pot repetir", (await p.inputValue("#steam-texto")) === tota);
  await p.evaluate(() => { navigator.clipboard.readText = () => Promise.reject(new Error("sense permís")); }); await p.click("[data-accion='steam-pegar']"); await p.waitForSelector("#steam-cuerpo .error-campo");
  ok("si el navegador no el deixa llegir, ho diu i porta al quadre", (await p.textContent("#steam-cuerpo .error-campo")).includes(es ? "no deja leer" : "no deixa llegir") && await p.evaluate(() => document.activeElement.id === "steam-texto"));
  await p.evaluate(() => { delete navigator.clipboard.readText; });
  await enganxa(JSON.stringify({ response: { games: Array.from({ length: 75 }, (x, i) => ({ appid: 100 + i, name: "Joc de la llista " + i, playtime_forever: 90 })) } })); await p.waitForSelector("[data-steam='lista']");
  ok("si només en faltarien uns quants per pintar, surten tots de cop", (await p.locator(".elegir-fila").count()) === 75 && (await p.locator("[data-ver-mas]").count()) === 0, await p.locator(".elegir-fila").count());
  await enrere(); await enganxa(tota.slice(0, tall)); await p.waitForSelector("[data-steam='cortada']"); await enrere();
  await p.click("#steam-texto"); await p.keyboard.press("Control+End"); await p.keyboard.insertText(tota.slice(tall)); await p.waitForSelector("[data-steam='lista']");
  ok("i si s'hi enganxa el que faltava, hi són tots", (await p.locator("[data-steam='cortada']").count()) === 0);
  ok("el que ja hi era puja d'hores; els nous surten a part", (await p.textContent("[data-grupo-traer='cambian'] .lista")) === "El meu joc12 → 20 h" && (await p.locator(".elegir-fila").count()) === 5, await p.textContent("[data-grupo-traer='cambian'] .lista"));
  const estat = (app) => p.locator("[data-clave='" + app + "'] select").inputValue();
  ok("el jugat fa poc surt en curs i l'altre, acabat", (await estat(11)) === "en_curso" && (await estat(12)) === "terminado");
  await p.selectOption("[data-clave='12'] select", "abandonado");
  await p.click("[data-clave='13'] .elegir-marca");
  ok("en treure'n un, el botó diu quants se'n desen", (await p.getAttribute("[data-clave='13'] .elegir-marca", "aria-pressed")) === "false" && (await p.textContent("[data-accion='steam-guardar']")).includes("4"), await p.textContent("[data-accion='steam-guardar']"));
  ok("les dates es poden portar aquí mateix, però es pot desar sense", (await p.locator("[data-steam='dias'] a[data-accion='steam-abrir-dias']").count()) === 1 && (await p.locator("[data-steam='dias'] #steam-llave").count()) === 0);
  await mirar("llista");
  await p.click("[data-accion='steam-guardar']"); await p.waitForSelector("[data-steam='hecho']");
  await mirar("fet");
  await p.click("[data-accion='steam-puntuar']"); await p.waitForSelector(".hoja [data-bloque='puntuar']");
  ok("en acabar es pot posar nota als acabats, un darrere l'altre", (await p.evaluate(() => MR.store.activas().find((f) => f.titulo === document.querySelector(".hoja .ficha-cabeza h3").textContent).estado)) === "terminado");
  await p.keyboard.press("Escape"); await p.waitForSelector(".hoja", { state: "detached" });
  await p.waitForFunction(() => MR.store.estado.sinSubir === 0);
  let l = await fitxes(); const de = (t) => l.find((f) => f.t === t) || { d: {} };
  ok("es desen amb les hores, la plataforma i la caràtula", l.length === 4 && de("Joc Nou").e === "en_curso" && de("Joc Nou").fi === null && de("Joc Nou").d.horas === 13 && de("Joc Nou").d.plataforma === "PC" && /\/apps\/11\//.test(de("Joc Nou").p)
    && de("Joc Vell").e === "abandonado" && !!de("Joc Vell").fi, JSON.stringify(l));
  const ordre = await p.evaluate(() => MR.store.activas().filter((f) => /steam/.test(f.portada || "")).sort((a, b) => b.creado - a.creado).map((f) => (f.fin || "9999")));
  ok("i queden apuntades en ordre: primer, les jugades fa menys", ordre.length > 2 && ordre.join() === ordre.slice().sort().reverse().join(), ordre.join());
  const meu = de("El meu joc");
  ok("de la fitxa que ja hi era només canvien les hores", meu.d.horas === 20 && meu.d.plataforma === "PS5" && meu.n === 8 && meu.o === "La meva opinió" && meu.fav === true && meu.fi === "2024-05-01" && meu.p === null, JSON.stringify(meu));
  ok("la clau no es desa enlloc del dispositiu", !(await p.evaluate(() => JSON.stringify(Object.assign({}, localStorage)) + JSON.stringify(Object.assign({}, sessionStorage)))).includes("0123456789abcdef"));
  await obrir();
  ok("en tornar-hi, la clau no hi és", (await p.inputValue("#steam-llave")) === "");
  await p.fill("#steam-texto", tota); await p.waitForSelector("[data-steam='lista']");
  ok("repetir-ho no duplica res, i el que es va deixar fora continua sense marcar", (await p.locator(".elegir-fila").count()) === 1 && (await p.getAttribute("[data-clave='13'] .elegir-marca", "aria-pressed")) === "false" && await p.locator("[data-accion='steam-guardar']").isDisabled());
  await p.click("[data-todas]"); await p.click("[data-accion='steam-guardar']"); await p.waitForSelector("[data-steam='hecho']");
  ok("i es pot afegir més tard", (await fitxes()).length === 5);
  await p.click("[data-accion='steam-deshacer']"); await p.waitForFunction(() => MR.store.activas().length === 4 && !document.querySelector(".hoja"));
  ok("es pot desfer", !(await fitxes()).some((f) => f.t === "Joc Antic"));
  const falten = await p.evaluate(() => Array.from(MR.faltan || []));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 5).join(" | "));
  ok("sense errors a la consola", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).slice(0, 4).join(" || "));
  await D.ctx.close();
}

/* El dia que es va començar cada joc: Steam el dona en un altre text. Amb ell, a la línia temporal cada joc surt sencer, i no com un punt. */
async function dies(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  const es = opcions.idioma === "es";
  console.log("\n== steam · el primer dia de cada joc · " + nom);
  await c.netejar();
  const { uid } = await c.nouUsuari("anna@example.com", CLAU);
  const joc = (id, titulo, app, mes) => posar(uid, id, Object.assign({ titulo, categoria: "videojuegos", estado: "terminado", inicio: null, fin: null, nota: 8, veredicto: "gusto", veredictoManual: false, subnotas: {}, opinion: "La meva opinió",
    etiquetas: [], con: [], favorito: false, det: { plataforma: "PC", horas: 13 }, prioridad: null, recomendado: "", motivo: "", portada: app ? "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/" + app + "/library_600x900.jpg" : null, v: 1, creado: 1, modificado: 1 }, mes || {}));
  await Promise.all([joc("jocencurs01", "Joc Nou", 11, { estado: "en_curso" }), joc("jocacabat01", "Joc Vell", 12, { fin: "2025-03-20" }), joc("jocantic001", "Joc Antic", 13, { fin: "2018-01-01", det: { plataforma: "PC", horas: 100 } }),
    joc("jocsencer01", "Ja sencer", 17, { inicio: "2025-05-01", fin: "2025-06-01" }), joc("jocconsola1", "De consola", null, { fin: "2021-07-01", det: { plataforma: "PS5", horas: 30 } }), joc("jocpendent1", "Pendent", 16, { estado: "pendiente", det: { plataforma: "PC" } }),
    joc("unllibre001", "Un llibre", null, { categoria: "libros", inicio: "2025-05-01", fin: "2025-06-01", det: {} })]);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina;
  await D.ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  const enganxa = async (text, boto) => { await p.evaluate((x) => navigator.clipboard.writeText(x), typeof text === "string" ? text : JSON.stringify(text)); await p.click("[data-accion='" + boto + "']"); };
  const mirar = async (n) => { const d = await c.desbordaments(p); ok("sense desbordaments: " + n, d.length === 0, d.join(" | ")); await c.captura(p, "steam-dies-" + n + "-" + nom); };
  const files = async () => (await p.locator("[data-grupo-traer='cambian'] .elegir-fila").allInnerTexts()).map((x) => x.replace(/\s+/g, " ").trim()).join("|");
  const error = async () => { await p.waitForSelector("#steam-cuerpo [role='alert']"); return p.textContent("#steam-cuerpo [role='alert']"); };
  const marca = (titol) => p.evaluate((x) => { const e = [...document.querySelectorAll(".lt-marca[aria-label^=\"" + x + ",\"]")]; return e.map((y) => (y.matches(".lt-barra") ? "barra" : "punt")).join(); }, titol);
  const falta = () => p.evaluate(() => { const e = document.querySelector("[data-sin-dia]"); return e ? e.dataset.sinDia : ""; });

  await p.evaluate(() => { location.hash = "tiempo"; }); await p.waitForSelector("[data-sin-dia]");
  await p.click("[data-zoom='todo']"); await p.waitForTimeout(200);
  ok("a la línia temporal es diu quants jocs de Steam no hi surten sencers; els d'altres llocs, els pendents i els que ja tenen inici no compten", (await falta()) === "3" && (await marca("Joc Vell")) === "punt" && (await marca("Joc Nou")) === "", (await falta()) + " " + (await marca("Joc Vell")));
  await mirar("falten");
  const nomes = async (x) => { await p.click(".fichas-cats " + x); await p.waitForTimeout(150); };
  await nomes("[data-lista-cat='libros']"); ok("si només es miren els llibres, no es diu", (await falta()) === ""); await nomes(".todas");
  await p.click("[data-accion='traer-dias']"); await p.waitForSelector("#steam-llave");
  ok("només cal la clau", (await p.locator("#steam-cuenta").count()) === 0 && await p.locator("button[data-accion='steam-abrir-dias']").isDisabled());
  await p.fill("#steam-llave", "0123456789abcdef0123456789ABCDEF");
  const a = await p.evaluate(() => { const x = document.querySelector("a[data-accion='steam-abrir-dias']"); return x && [x.href, x.target, x.rel].join(" "); });
  ok("i obre les dates de Steam en una altra pestanya", /^https:\/\/api\.steampowered\.com\/IPlayerService\/ClientGetLastPlayedTimes\/v1\/\?key=0123456789abcdef0123456789ABCDEF&format=json _blank .*noreferrer/.test(a || ""), a);
  await mirar("passos");
  await enganxa("una altra cosa", "steam-pegar"); const altre = await error();
  await enganxa("Forbidden\n\nAccess is denied. Retrying will not help. Please verify your key= parameter.", "steam-pegar"); await p.waitForFunction((x) => { const e = document.querySelector("#steam-cuerpo [role='alert']"); return e && e.textContent !== x; }, altre);
  ok("un text que no són les dates ho diu; i si és per la clau, també", altre.includes(es ? "texto de las fechas" : "text de les dates") && /clau|clave/.test(await error()), altre + " · " + (await error()));
  await enganxa({ response: { games: DATES.response.games.map((g) => ({ appid: g.appid, last_playtime: g.last_playtime, playtime_forever: 1, first_playtime: 0 })) } }, "steam-pegar"); await p.waitForFunction((x) => { const e = document.querySelector("#steam-cuerpo [role='alert']"); return e && /primer|empezaste|començar/.test(e.textContent) && e.textContent !== x; }, altre);
  ok("si Steam no sap cap dia, també es diu", true);
  await enganxa(DATES, "steam-pegar"); await p.waitForSelector("[data-grupo-traer='cambian']");
  const esperat = await p.evaluate(() => ["Joc Nou " + MR.t("Desde {fecha}", { fecha: MR.fmtFecha("2026-10-03") }), "Joc Vell " + MR.textoFechas({ inicio: "2025-02-10", fin: "2025-03-20" })].join("|"));
  ok("surten els jocs que hi guanyen, amb els seus dies; res més", (await files()) === esperat && (await p.locator(".elegir-fila").count()) === 2 && (await p.locator("[data-steam='dias']").count()) === 0, await files());
  await mirar("llista");
  const fitxa = (id) => p.evaluate((x) => { const f = MR.store.ficha(x); return [f.estado, f.inicio, f.fin, f.nota, f.opinion, f.det.horas, f.det.plataforma].join(); }, id);
  await p.click("[data-accion='steam-guardar']"); await p.waitForSelector(".hoja", { state: "detached" }); await p.waitForFunction(() => MR.store.estado.sinSubir === 0);
  ok("es posa el dia que es va començar, i res més", (await fitxa("jocacabat01")) === "terminado,2025-02-10,2025-03-20,8,La meva opinió,13,PC" && (await fitxa("jocencurs01")) === "en_curso,2026-10-03,,8,La meva opinió,13,PC", (await fitxa("jocacabat01")) + " · " + (await fitxa("jocencurs01")));
  ok("a la línia temporal, cada joc és una línia del primer dia a l'últim; del que Steam no sap, ja no se'n diu res", (await marca("Joc Vell")) === "barra" && (await marca("Joc Nou")) === "barra" && (await falta()) === "", [await marca("Joc Vell"), await marca("Joc Nou"), await falta()].join());
  await mirar("sencers");
  await p.click(".aviso button:not(.aviso-cerrar)"); await p.waitForFunction(() => MR.store.ficha("jocacabat01").inicio === null && document.querySelector("[data-sin-dia]"));
  ok("es pot desfer, i torna a dir els que falten", (await marca("Joc Vell")) === "punt" && (await falta()) === "2", await falta());

  /* i des de la llista de jocs: els dos textos, l'un darrere l'altre */
  await p.evaluate(() => { MR.quitarAvisos(); location.hash = "ajustes"; }); await p.click("[data-accion='steam']"); await p.waitForSelector("#steam-texto");
  await enganxa(DATES, "steam-pegar"); await p.waitForSelector("[data-grupo-traer='cambian']");
  ok("amb les dates soles es posen al dia els que ja tens", (await files()) === esperat, await files());
  await p.locator(".hoja .boton.secundario").last().click(); await p.waitForSelector("#steam-texto");
  await enganxa(LLISTA, "steam-pegar"); await p.waitForSelector("[data-grupo-traer='nuevos']");
  ok("i si després s'enganxa la llista, es recorden", (await p.locator("[data-steam='dias']").count()) === 0 && /2024/.test(await p.textContent("[data-clave='15'] .fila-sub")), await p.textContent("[data-clave='15'] .fila-sub"));
  await p.keyboard.press("Escape"); await p.waitForSelector(".hoja", { state: "detached" }); await p.waitForTimeout(400);
  await p.evaluate(() => { MR.local.quitar("steam-sin-dia"); }); await p.click("[data-accion='steam']"); await p.waitForSelector("#steam-texto");
  await enganxa(LLISTA, "steam-pegar"); await p.waitForSelector("[data-steam='dias'] #steam-llave");
  await p.selectOption("[data-clave='15'] select", "abandonado");
  await enganxa("una altra cosa", "steam-pegar-dias");
  ok("a la llista hi ha un avís per portar les dates; un altre text no l'espatlla", (await error()) === altre && (await p.inputValue("[data-clave='15'] select")) === "abandonado");
  await mirar("avis");
  const tallat = JSON.stringify(DATES); await enganxa(tallat.slice(0, tallat.indexOf("\"appid\":13")), "steam-pegar-dias"); await p.waitForSelector("[data-steam='cortado']");
  ok("si les dates arriben tallades, es diu quantes en falten", /2/.test(await p.textContent("[data-steam='cortado']")) && (await files()) === esperat, await p.textContent("[data-steam='cortado']"));
  await p.locator(".hoja .boton.secundario").last().click(); await p.waitForSelector("#steam-texto"); await enganxa(DATES, "steam-pegar"); await p.waitForSelector("[data-steam='lista']");
  ok("i en tornar-les a enganxar, hi són totes i el que s'havia triat es queda", (await p.locator("[data-steam='cortado']").count()) === 0 && (await p.inputValue("[data-clave='15'] select")) === "abandonado");
  await p.click("[data-accion='steam-guardar']"); await p.waitForFunction(() => (document.querySelector("[data-steam='hecho']") || !document.querySelector(".hoja")) && MR.store.estado.sinSubir === 0);
  const nou = await p.evaluate(() => { const f = MR.store.activas().find((x) => x.titulo === "El Meu: Joc"); return f && [f.estado, f.inicio, f.fin === MR.hoy(new Date(Date.now() - 40 * 86400000))].join(); });
  ok("un joc nou es desa amb el primer dia i l'últim", nou === "abandonado,2024-04-02,true", nou);
  const falten = await p.evaluate(() => Array.from(MR.faltan || []));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 5).join(" | "));
  ok("sense errors a la consola", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).slice(0, 4).join(" || "));
  await D.ctx.close();
}

/* Tornar a portar la llista al cap d'un temps: l'últim dia dels que s'han tornat a jugar, i els que han quedat a mig jugar. */
async function tornar(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  console.log("\n== steam · tornar-hi al cap d'un temps · " + nom);
  await c.netejar();
  const { uid } = await c.nouUsuari("anna@example.com", CLAU), fa = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
  const joc = (id, titulo, mes) => posar(uid, id, Object.assign({ titulo, categoria: "videojuegos", estado: "terminado", inicio: fa(500), fin: null, nota: null, veredicto: null, veredictoManual: false, subnotas: {}, opinion: "",
    etiquetas: [], con: [], favorito: false, det: { plataforma: "PC", horas: 2 }, prioridad: null, recomendado: "", motivo: "", portada: null, v: 1, creado: 1, modificado: 1 }, mes || {}));
  await Promise.all([joc("joctornat01", "Joc Nou", { fin: fa(100), nota: 8, veredicto: "gusto" }), joc("jocaturat01", "Joc Vell", { estado: "en_curso" }), joc("jocconsola1", "El Meu: Joc", { fin: fa(200), nota: 8, veredicto: "gusto", det: { plataforma: "PS5", horas: 20 } })]);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina;
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  const obrir = async () => { await p.evaluate(() => { MR.quitarAvisos(); location.hash = "ajustes"; }); await p.click("[data-accion='steam']"); await p.fill("#steam-texto", JSON.stringify(LLISTA)); await p.waitForSelector("[data-steam='lista']"); };
  const fitxa = (id) => p.evaluate((x) => { const f = MR.store.ficha(x), dies = (d) => (d ? Math.round((Date.now() - Date.parse(d + "T12:00:00")) / 86400000) : ""); return [f.estado, dies(f.inicio), dies(f.fin), f.det.horas].join(); }, id);
  const grup = (g) => p.locator("[data-grupo-traer='" + g + "'] .elegir-fila"), boto = () => p.textContent("[data-accion='steam-guardar']");
  const calDir = async (g) => (await grup(g).count()) === 1 && (await grup(g).locator(".elegir-marca").getAttribute("aria-pressed"));
  await obrir(); await p.click("[data-todas='nuevos']");
  ok("el que s'ha tornat a jugar surt marcat amb el dia nou; el que està aturat, a part i sense marcar", (await calDir("siguen")) === "true" && (await grup("siguen").textContent()).startsWith("Joc Nou") && (await calDir("parados")) === "false" && (await grup("parados").textContent()).startsWith("Joc Vell"), [await grup("siguen").textContent(), await grup("parados").textContent()].join(" · "));
  ok("un joc que canvia d'hores i de final compta un sol cop", /1$/.test(await boto()) && (await grup("cambian").count()) === 1, await boto());
  await grup("parados").locator(".elegir-marca").click();
  ok("i en marcar l'altre, dos", /2$/.test(await boto()), await boto());
  const d = await c.desbordaments(p); ok("sense desbordaments", d.length === 0, d.join(" | ")); await grup("parados").scrollIntoViewIfNeeded(); await c.captura(p, "steam-tornar-" + nom);
  await p.click("[data-accion='steam-guardar']"); await p.waitForSelector("[data-steam='hecho']");
  ok("cada joc arriba fins a l'últim dia que s'hi ha jugat, i l'aturat queda acabat, per posar-hi nota", /^terminado,500,[234],13$/.test(await fitxa("joctornat01")) && /^terminado,500,(399|400|401),2$/.test(await fitxa("jocaturat01")) && (await fitxa("jocconsola1")).includes(",200,20"), [await fitxa("joctornat01"), await fitxa("jocaturat01"), await fitxa("jocconsola1")].join(" · "));
  await p.click("[data-accion='steam-deshacer']"); await p.waitForFunction(() => MR.store.ficha("jocaturat01").estado === "en_curso" && !document.querySelector(".hoja"));
  ok("es pot desfer", (await fitxa("joctornat01")) === "terminado,500,100,2" && (await fitxa("jocaturat01")) === "en_curso,500,,2", [await fitxa("joctornat01"), await fitxa("jocaturat01")].join(" · "));
  await p.waitForTimeout(400); await obrir(); await grup("siguen").locator(".elegir-marca").click();
  await p.click("[data-accion='steam-guardar']"); await p.waitForSelector(".hoja", { state: "detached" });
  ok("si es desmarca, només canvien les hores", (await fitxa("joctornat01")) === "terminado,500,100,13", await fitxa("joctornat01"));
  await p.waitForTimeout(400); await obrir();
  ok("i no es torna a proposar", (await grup("siguen").count()) === 0 && (await grup("parados").count()) === 1);
  const falten = await p.evaluate(() => Array.from(MR.faltan || []));
  ok("cap text sense traduir ni errors", falten.length === 0 && D.errors.filter(filtreErrors).length === 0, falten.join(" | ") + D.errors.filter(filtreErrors).join(" || "));
  await D.ctx.close();
}

/* El gènere no el diu Steam: el sap Wikidata, pel número del joc. Als que es porten els arriba amb la fitxa; als que ja hi eren, en obrir la web. */
async function generes(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  console.log("\n== steam · el gènere · " + nom);
  await c.netejar();
  const { uid } = await c.nouUsuari("anna@example.com", CLAU);
  const joc = (id, titulo, app, mes) => posar(uid, id, Object.assign({ titulo, categoria: "videojuegos", estado: "terminado", inicio: "2025-04-01", fin: "2025-05-01", nota: 8, veredicto: "gusto", veredictoManual: false, subnotas: {}, opinion: "",
    etiquetas: [], con: [], favorito: false, det: { plataforma: "PC", horas: 3 }, prioridad: null, recomendado: "", motivo: "", portada: app ? "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/" + app + "/library_600x900.jpg" : null, v: 1, creado: 1, modificado: 7 }, mes || {}));
  await Promise.all([joc("jocsensegen", "Sense gènere", 21), joc("jocambgener", "Ja en té", 22, { det: { plataforma: "PC", genero: ["Puzles"] } }), joc("jocdesconeg", "Que no surt enlloc", 23), joc("jocdeconsola", "De consola", null),
    joc("joctriat0001", "Triat a mà", 24, { sug: { clave: "wp:Q1", fuente: "Wikipedia", portada: null, det: {} } })]);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina, demanat = [], st = { calla: false };
  const SAP = { 21: "action-adventure game, survival horror", 22: "racing video game", 24: "racing video game", 11: "turn-based strategy video game, 4X, video game with LGBT character", 12: "association football video game", 15: "science fiction video game",
    101: "city-building game, construction and management simulation", 102: "walking simulator, adventure game", 103: "Metroidvania, 2D platform game, soulsvania", 104: "first-person shooter, tactical shooter", 105: "fighting game", 106: "tactical role-playing game" };
  await D.ctx.route("https://www.wikidata.org/**", (r) => {
    const q = new URL(r.request().url()).searchParams, cap = { "access-control-allow-origin": "*" }; demanat.push(q.get("srsearch") || q.get("text"));
    if (st.calla) return r.fulfill({ status: 429, headers: cap, body: "" });
    const cos = q.get("action") === "query" ? { query: { search: q.get("srsearch").match(/\d+(?=\||$)/g).filter((n) => SAP[n]).map((n) => ({ ns: 0, title: "Q" + n })) } }
      : { expandtemplates: { wikitext: q.get("text").split("\n").map((l) => l.split("=")[0]).map((e) => e + "=" + e.slice(1) + "|" + SAP[e.slice(1)]).join("\n") } };
    return r.fulfill({ status: 200, contentType: "application/json", headers: cap, body: JSON.stringify(cos) });
  });
  await D.ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  const genere = (id) => p.evaluate((x) => { const f = MR.store.ficha(x); return MR.listaDe(f.det.genero).join(); }, id), avis = () => p.locator(".aviso").allInnerTexts();
  const esperaAvis = () => p.waitForFunction(() => [...document.querySelectorAll(".aviso")].some((x) => /g[éè]ner/i.test(x.textContent)), null, { timeout: 15000 });
  await esperaAvis();
  ok("en obrir la web, el joc de Steam que no tenia gènere ja en té, i es diu", (await genere("jocsensegen")) === "Acción,Aventura,Terror,Supervivencia", (await genere("jocsensegen")) + " · " + (await avis()).join());
  ok("als altres no se'ls toca res", (await genere("jocambgener")) === "Puzles" && (await genere("jocdesconeg")) === "" && (await genere("jocdeconsola")) === "" && (await genere("joctriat0001")) === "");
  ok("a Wikidata només hi va el número de cada joc", demanat.length === 2 && /^haswbstatement:P1733=2[13]\|P1733=2[13]$/.test(demanat[0]) && !/sense|surt/i.test(demanat.join()), JSON.stringify(demanat));
  ok("no compta com si s'hagués tocat la fitxa", (await p.evaluate(() => MR.store.ficha("jocsensegen").modificado)) === 8);
  const d = await c.desbordaments(p); ok("sense desbordaments", d.length === 0, d.join(" | ")); await c.captura(p, "steam-generes-" + nom);
  await p.click(".aviso button:not(.aviso-cerrar)"); await p.waitForFunction(() => !MR.listaDe(MR.store.ficha("jocsensegen").det.genero).length && MR.store.estado.sinSubir === 0);
  demanat.length = 0; await c.recarregar(p); await p.waitForFunction(() => window.MR && MR.store.estado.fase === "listo" && !MR.store.estado.provisional); await p.waitForTimeout(3600);
  ok("es pot desfer, i ja no s'hi torna a posar ni es torna a preguntar pel que no se sap", (await genere("jocsensegen")) === "" && demanat.length === 0, (await genere("jocsensegen")) + " · " + demanat.join());

  /* en portar la llista */
  const obrir = async () => { await p.evaluate(() => { MR.quitarAvisos(); location.hash = "ajustes"; }); await p.click("[data-accion='steam']"); await p.waitForSelector("#steam-texto"); await p.evaluate((x) => navigator.clipboard.writeText(x), JSON.stringify(LLISTA)); await p.click("[data-accion='steam-pegar']"); await p.waitForSelector("[data-steam='lista']"); };
  const desar = async () => { await p.click("[data-accion='steam-guardar']"); await p.waitForFunction(() => (document.querySelector("[data-steam='hecho']") || !document.querySelector(".hoja")) && MR.store.estado.sinSubir === 0); if (await p.locator("[data-steam='hecho']").count()) await p.click("[data-accion='steam-ahora-no']"); await p.waitForSelector(".hoja", { state: "detached" }); await p.waitForTimeout(400); };
  const nous = () => p.evaluate(() => ["Joc Nou", "Joc Vell"].map((x) => { const f = MR.store.activas().find((y) => y.titulo === x); return f ? MR.listaDe(f.det.genero).join("+") : "no hi és"; }).join());
  st.calla = true; await obrir(); await desar();
  ok("si Wikidata no contesta, els jocs es desen igualment", (await nous()) === ",", await nous());
  st.calla = false; await c.recarregar(p); await p.waitForFunction(() => window.MR && MR.store.estado.fase === "listo"); await esperaAvis();
  ok("i el gènere arriba el següent cop que s'obre la web", (await nous()) === "Estrategia,Deportes", await nous());
  await p.evaluate(async () => { MR.quitarAvisos(); await MR.store.eliminarVarias(MR.store.activas().filter((f) => /^Joc /.test(f.titulo)).map((f) => f.id)); });
  await obrir(); await p.waitForFunction(() => MR.sugerencias.generosSabidos(["12"])["12"]); await desar();
  ok("si contesta mentre es tria què desar, les fitxes ja arriben amb el gènere, sense cap més avís", (await nous()) === "Estrategia,Deportes" && !(await avis()).some((x) => /g[éè]ner/i.test(x)), (await nous()) + " · " + (await avis()).join());
  await p.evaluate(() => { MR.quitarAvisos(); location.hash = "videojuegos"; }); await p.click("[data-filtros]"); await p.waitForSelector("#fl-genero");
  const triar = await p.evaluate(() => Array.from(document.querySelectorAll("#fl-genero option")).slice(1).map((e) => e.value).sort().join());
  await p.selectOption("#fl-genero", "Estrategia"); await p.waitForTimeout(150);
  ok("a Videojocs es pot filtrar pel gènere; per la plataforma no, que tots són de PC", triar === "Deportes,Estrategia,Puzles" && (await p.locator("#fl-plataforma").count()) === 0 && (await p.locator(".rejilla .tarjeta").count()) === 1 && (await p.locator(".rejilla .tarjeta[aria-label^='Joc Nou']").count()) === 1, triar);
  await c.captura(p, "steam-generes-filtre-" + nom);
  if (nom === "mobil") {
    const g = await p.evaluate(async (l) => { const r = await MR.sugerencias.generosDeSteam(l); return Object.keys(r).filter((n) => n > 100 && r[n]).map((n) => n + ":" + r[n].genero.join("+")).join(); }, ["101", "102", "103", "104", "105", "106"].concat(Array.from({ length: 15 }, (x, i) => String(900 + i))));
    ok("els noms de Wikidata passen als gèneres de la web", g === "101:Simulación+Estrategia,102:Aventura,103:Metroidvania+Plataformas+Soulslike,104:Shooter,105:Lucha,106:Rol+Estrategia", g);
    ok("i es pregunten per tandes", demanat.filter((x) => /P1733=9/.test(x)).length === 2 && demanat.every((x) => !/^hasw/.test(x) || x.length <= 300), String(demanat.length));
    await p.evaluate(() => MR.store.guardarAjustes({ sugerencias: false })); await p.waitForFunction(() => !MR.sugerencias.activas()); demanat.length = 0;
    await p.evaluate(async () => { MR.local.quitar("steam-sin-genero"); const f = MR.clonar(MR.store.ficha("jocdesconeg")); await MR.store.guardarVarias([f]); await MR.steam.ponerGeneros(); });
    ok("amb els suggeriments desactivats no es pregunta res", demanat.length === 0, demanat.join());
  }
  const falten = await p.evaluate(() => Array.from(MR.faltan || []));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 5).join(" | "));
  ok("sense errors a la consola", D.errors.filter(filtreErrors).filter((x) => !/429/.test(x)).length === 0, D.errors.filter(filtreErrors).slice(0, 4).join(" || "));
  await D.ctx.close();
}

/* Les expansions (DLC) es veuen amb el seu joc: són les que tenen el gènere «Expansión» i un títol que comença com ell. */
async function expansions(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  const es = opcions.idioma === "es";
  console.log("\n== steam · expansions · " + nom);
  await c.netejar();
  const { uid } = await c.nouUsuari("anna@example.com", CLAU);
  const joc = (id, titulo, genero, mes) => posar(uid, id, Object.assign({ titulo, categoria: "videojuegos", estado: "terminado", inicio: null, fin: "2024-05-01", nota: 9, veredicto: "encanto", veredictoManual: false, subnotas: {}, opinion: "",
    etiquetas: [], con: [], favorito: false, det: { genero }, prioridad: null, recomendado: "", motivo: "", portada: null, v: 1, creado: 1, modificado: 1 }, mes || {}));
  await Promise.all([joc("jocgros0001", "Anell Provat", ["Rol"], { det: { genero: ["Rol"], horas: 1000 } }), joc("expansio001", "ANELL PROVAT™: L'ombra de l'arbre", ["Expansión", "Rol"], { det: { genero: ["Expansión", "Rol"], horas: 34 } }), joc("sequela0001", "Anell Provat: La seqüela", ["Rol"]),
    joc("orfe0000001", "Un altre: Expansió sense joc", ["Expansión"]), joc("jocgros0002", "Anell", ["Rol"])]);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina;
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(() => { location.hash = "videojuegos"; });
  const obre = async (t) => { await p.click(".tarjeta[aria-label^='" + t + "']"); await p.waitForSelector(".hoja .ficha-cabeza"); };
  const tanca = async () => { await p.keyboard.press("Escape"); await p.waitForSelector(".hoja", { state: "detached" }); };
  const bloc = () => p.evaluate(() => { const b = document.querySelector("[data-bloque='expansiones']"); return b ? b.querySelector("h4").textContent + ":" + [...b.querySelectorAll(".fila-titulo")].map((x) => x.textContent).join("|") : ""; });
  await obre("Anell Provat,");
  ok("el joc ensenya la seva expansió, i no la seqüela", (await bloc()) === (es ? "Expansiones" : "Expansions") + ":ANELL PROVAT™: L'ombra de l'arbre", await bloc());
  ok("i les hores de tots dos juntes", /1\.034 h/.test(await p.textContent("[data-horas-juntas]")), await p.textContent("[data-horas-juntas]"));
  const d = await c.desbordaments(p); ok("sense desbordaments", d.length === 0, d.join(" | ")); await c.captura(p, "expansions-" + nom);
  await p.click("[data-bloque='expansiones'] .fila"); await p.waitForFunction(() => /ombra/.test(document.querySelector(".hoja .ficha-cabeza h3").textContent));
  ok("i des de l'expansió es torna al joc (el del títol més llarg que hi casa)", (await bloc()) === (es ? "Es una expansión de" : "És una expansió de") + ":Anell Provat", await bloc());
  const titol = (es2) => p.waitForFunction((x) => (document.querySelector(".hoja .ficha-cabeza h3").textContent.includes("ombra")) === x, es2);
  await p.keyboard.press("Escape"); await titol(false);
  await p.click("[data-bloque='expansiones'] .fila"); await titol(true);
  await p.click("[data-bloque='expansiones'] .fila"); await titol(false);
  await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  ok("en anar i tornar, la fitxa es tanca d'un sol cop", (await p.locator(".hoja").count()) === 0);
  await obre("Anell Provat,"); await p.click("[data-accion='anadir-expansion']"); await p.waitForSelector("#f-titulo");
  ok("des del joc es pot apuntar una expansió: títol començat i gènere posat", (await p.inputValue("#f-titulo")) === "Anell Provat: ");
  await p.type("#f-titulo", "Segona ombra"); await p.waitForTimeout(200);
  ok("el cursor és al final del títol", (await p.inputValue("#f-titulo")) === "Anell Provat: Segona ombra", await p.inputValue("#f-titulo"));
  await p.click("[data-guardar]"); await p.waitForFunction(() => document.querySelectorAll("[data-bloque='expansiones'] .fila").length === 2);
  ok("en desar-la, ja surt a la fitxa del joc", (await bloc()).includes("Segona ombra"), await bloc());
  await tanca();
  const manté = await p.evaluate(() => { const f = MR.fichaNueva("videojuegos"); f.titulo = "X: "; f.det = { genero: ["Expansión"] }; return MR.sugerencias.aplicar(f, { clave: "a", fuente: "b", titulo: "X: Y", det: { genero: ["Rol"] } }).ficha.det.genero.join(); });
  ok("triar un suggeriment no li treu la marca d'expansió", manté === "Expansión,Rol", manté);
  await obre("Anell Provat: La seq"); ok("una seqüela no diu res", (await bloc()) === ""); await tanca();
  await obre("Un altre"); ok("una expansió sense el seu joc, tampoc", (await bloc()) === "");
  const falten = await p.evaluate(() => Array.from(MR.faltan || []));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 5).join(" | "));
  ok("sense errors a la consola", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).slice(0, 4).join(" || "));
  await D.ctx.close();
}

/* Les fitxes d'exemple i les teves, alhora. */
async function exemples(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  const es = opcions.idioma === "es";
  console.log("\n== steam · exemples · " + nom);
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina;
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.click("[data-ejemplos]"); await p.waitForSelector("[data-borrar-ejemplos]"); await p.waitForFunction(() => MR.store.estado.sinSubir === 0);
  const banda = () => p.evaluate(() => document.querySelector("[data-borrar-ejemplos]").closest(".banda").textContent);
  ok("només amb exemples, l'avís diu per a què són", (await banda()).includes(es ? "para que veas" : "perquè vegis"), await banda());
  const nou = async () => { await p.keyboard.press("n"); await p.waitForSelector("#f-titulo"); };
  if (mida.width > 800) await nou(); else { await p.click(".nav-mas"); await p.waitForSelector("#f-titulo"); }
  await p.click("[data-cat='videojuegos']"); await p.fill("#f-titulo", "Elden Ring"); await p.waitForTimeout(200);
  ok("un exemple amb el mateix títol no compta com a repetit", (await p.locator("[data-duplicado]").count()) === 0);
  await p.click("[data-guardar]"); await p.waitForSelector(".hoja", { state: "detached" });
  await p.waitForFunction((x) => document.querySelector("[data-borrar-ejemplos]").closest(".banda").textContent.includes(x), es ? "cuentan en" : "compten a");
  ok("quan ja en tens de teves, l'avís diu que els exemples també compten", true);
  const d = await c.desbordaments(p); ok("sense desbordaments", d.length === 0, d.join(" | ")); await c.captura(p, "exemples-" + nom);
  const quin = await p.evaluate(() => { const f = MR.store.activas().find((x) => x.ejemplo && x.estado === "terminado" && x.categoria === "videojuegos"); return { id: f.id, t: f.titulo }; });
  await p.evaluate(() => { location.hash = "videojuegos"; }); await p.click(".tarjeta[aria-label^=" + JSON.stringify(quin.t) + "]");
  await p.click("[data-accion='editar']"); await p.waitForSelector("#f-opinion"); await p.fill("#f-opinion", "Ara és meva"); await p.click("[data-guardar]");
  await p.waitForFunction((id) => MR.store.ficha(id).opinion === "Ara és meva" && !MR.store.ficha(id).ejemplo && MR.store.estado.sinSubir === 0, quin.id);
  await p.evaluate(() => MR.store.borrarEjemplos()); await p.waitForFunction(() => MR.store.activas().length === 2);
  ok("un exemple que has editat passa a ser teu, i en esborrar els exemples es queda", await p.evaluate((id) => !!MR.store.ficha(id), quin.id));
  const falten = await p.evaluate(() => Array.from(MR.faltan || []));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 5).join(" | "));
  ok("sense errors a la consola", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).slice(0, 4).join(" || "));
  await D.ctx.close();
}

/* Posar nota als que han arribat sense, un darrere l'altre i sense obrir el formulari. */
async function puntuar(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  console.log("\n== steam · posar nota · " + nom);
  await c.netejar();
  const { uid } = await c.nouUsuari("anna@example.com", CLAU);
  const joc = (id, titulo, fin, mes) => posar(uid, id, Object.assign({ titulo, categoria: "videojuegos", estado: "terminado", inicio: null, fin, nota: null, veredicto: null, veredictoManual: false, subnotas: {}, opinion: "",
    etiquetas: [], con: [], favorito: false, det: { horas: 5 }, prioridad: null, recomendado: "", motivo: "", portada: null, v: 1, creado: 1, modificado: 1 }, mes || {}));
  await Promise.all([joc("sensenota01", "Joc u", "2024-05-04"), joc("sensenota02", "Joc dos", "2024-05-03", { det: { genero: ["Expansión"] } }), joc("sensenota03", "Joc tres", "2024-05-02"),
    joc("ambnota0001", "Ja puntuat", "2024-05-05", { nota: 8, veredicto: "gusto" }), joc("ambveredic1", "Només veredicte", "2024-05-05", { veredicto: "no", veredictoManual: true }),
    joc("pendent0001", "Per jugar", null, { estado: "pendiente" }), joc("pelicula001", "Una pel·lícula", "2024-05-01", { categoria: "peliculas", det: {} })]);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina;
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(() => { location.hash = "videojuegos"; });
  await p.waitForSelector(".tarjeta");
  await p.click("[data-filtros]"); await p.selectOption("#fl-nota", "sin");
  const titols = () => p.evaluate(() => [...document.querySelectorAll(".tarjeta")].map((e) => e.getAttribute("aria-label").split(",")[0]).join("|"));
  await p.waitForFunction(() => document.querySelectorAll(".tarjeta").length === 3);
  ok("el filtre «Sense nota» deixa els acabats que no en tenen, ni nota ni veredicte", (await titols()) === "Joc u|Joc dos|Joc tres", await titols());
  await p.selectOption("#fl-nota", "");
  const titol = (x) => p.waitForFunction((y) => { const h = document.querySelector(".hoja .ficha-cabeza h3"); return h && h.textContent === y; }, x);
  const fitxa = (id) => p.evaluate((x) => { const f = MR.store.ficha(x); return [f.nota, f.veredicto, f.veredictoManual].join(); }, id);
  await p.click(".tarjeta[aria-label^='Joc u']"); await titol("Joc u");
  await p.click("[data-accion='puntuar']");
  ok("sense triar res, no es pot desar", await p.isDisabled("[data-accion='puntuar-seguir']"));
  await p.click(".hoja [data-veredicto='encanto']");
  const d = await c.desbordaments(p); ok("sense desbordaments", d.length === 0, d.join(" | ")); await c.captura(p, "puntuar-" + nom);
  await p.click("[data-accion='puntuar-seguir']"); await titol("Joc dos");
  ok("es desa i passa al següent sense nota", (await fitxa("sensenota01")) === ",encanto,true", await fitxa("sensenota01"));
  await p.click("[data-accion='puntuar-saltar']"); await titol("Joc tres");
  await p.fill("#puntuar-nota", "9");
  ok("la nota posa el veredicte", (await p.getAttribute(".hoja [data-veredicto='encanto']", "aria-pressed")) === "true");
  await p.keyboard.press("Escape"); await p.waitForSelector(".hoja [data-respuesta], .dialogo, [role='alertdialog']");
  ok("si es tanca amb una nota a mig posar, ho pregunta", true);
  await p.keyboard.press("Escape"); await p.waitForTimeout(300); await titol("Joc tres");
  await p.click("[data-accion='puntuar-seguir']"); await titol("Joc dos");
  ok("i en acabar la llista torna al que s'havia saltat", (await fitxa("sensenota03")) === "9,encanto,false" && (await p.locator("[data-accion='puntuar-seguir']").count()) === 0, await fitxa("sensenota03"));
  await p.click(".hoja [data-veredicto='regular']"); await p.click("[data-accion='puntuar-guardar']");
  await p.waitForSelector("[data-bloque='puntuar']", { state: "detached" });
  await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  ok("la fitxa es tanca d'un sol cop", (await p.locator(".hoja").count()) === 0);
  await p.fill(mida.width > 800 ? "#buscar-global" : "#buscar-lista", opcions.idioma === "es" ? "expansión" : "expansió");
  await p.waitForFunction(() => document.querySelectorAll(".tarjeta").length === 1);
  ok("les expansions es troben cercant-les pel gènere", (await titols()) === "Joc dos", await titols());
  const falten = await p.evaluate(() => Array.from(MR.faltan || []));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 5).join(" | "));
  ok("sense errors a la consola", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).slice(0, 4).join(" || "));
  await D.ctx.close();
}

(async () => {
  const navegador = await c.chromium.launch();
  await comptes(navegador);
  await dates(navegador);
  await trencada(navegador);
  await connectar(navegador, "mobil", c.MOBIL);
  await connectar(navegador, "ordinador-fosc-castella", c.ORDINADOR, { tema: "dark", idioma: "es" });
  await playnite(navegador, "mobil", c.MOBIL);
  await playnite(navegador, "ordinador-fosc-castella", c.ORDINADOR, { tema: "dark", idioma: "es" });
  await pantalla(navegador, "mobil", c.MOBIL);
  await pantalla(navegador, "ordinador", c.ORDINADOR);
  await pantalla(navegador, "mobil-fosc-castella", c.MOBIL, { tema: "dark", idioma: "es" });
  await dies(navegador, "mobil", c.MOBIL);
  await dies(navegador, "ordinador-fosc-castella", c.ORDINADOR, { tema: "dark", idioma: "es" });
  await tornar(navegador, "mobil", c.MOBIL);
  await tornar(navegador, "ordinador-fosc-castella", c.ORDINADOR, { tema: "dark", idioma: "es" });
  await generes(navegador, "mobil", c.MOBIL);
  await generes(navegador, "ordinador-fosc-castella", c.ORDINADOR, { tema: "dark", idioma: "es" });
  await exemples(navegador, "mobil", c.MOBIL);
  await exemples(navegador, "ordinador-fosc-castella", c.ORDINADOR, { tema: "dark", idioma: "es" });
  await puntuar(navegador, "mobil", c.MOBIL);
  await puntuar(navegador, "ordinador-fosc-castella", c.ORDINADOR, { tema: "dark", idioma: "es" });
  await expansions(navegador, "mobil", c.MOBIL);
  await expansions(navegador, "ordinador-fosc-castella", c.ORDINADOR, { tema: "dark", idioma: "es" });
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
