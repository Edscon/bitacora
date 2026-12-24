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
    return { jocs: l.juegos.map((j) => [j.nombre, j.horas, !!j.ultima].join(":")).join("|"), pocs: l.pocos, nous: k.nuevos.map((j) => j.app).join(), pugen: k.suben.map((x) => x.ficha.titulo + ":" + x.horas).join(), iguals: k.iguales,
      text: falla("hola"), altre: falla("{\"a\":1}"), buit: falla("{\"response\":{}}"), senseNoms: falla("{\"response\":{\"games\":[{\"appid\":1,\"playtime_forever\":90}]}}") };
  }, LLISTA);
  ok("llegeix els jocs, sense ™, en hores i amb l'últim primer", r.jocs === "Joc Nou:13:true|El Meu: Joc:20:true|Pendent:5:true|Joc Vell:2:true|Joc Antic:100:false", r.jocs);
  ok("els de menys d'una hora no surten, però es compten", r.pocs === 1);
  ok("reconeix els que ja hi són, per la caràtula o pel nom; els exemples i les altres categories no compten", r.nous === "11,13" && r.pugen === "Un altre nom:2", r.nous + " · " + r.pugen);
  ok("si ja hi tens més hores, o el tens pendent, no es toca", r.iguals === 2, String(r.iguals));
  ok("cada text que no serveix diu què passa", new Set([r.text, r.buit, r.senseNoms]).size === 3 && r.altre === r.text && !/cap error/.test([r.text, r.buit, r.senseNoms].join()), JSON.stringify(r));
  const parts = await p.evaluate((ara) => {
    const g = (appid, name, min, dies) => ({ appid, name, playtime_forever: min, rtime_last_played: ara - dies * 86400 });
    const l = MR.steam.leer(JSON.stringify({ response: { games: [g(1, "Batalla Provada™ 6", 270, 50), g(2, "Batalla Provada™ 6 Open Beta", 230, 10), g(3, "Crida: Guerra", 30, 900), g(4, "Crida: Guerra - Multiplayer", 2831, 800),
      g(5, "Crida: Guerra - Zombies", 10, 700), g(6, "Sol Playtest", 90, 5), g(7, "Rovell - Staging Branch", 0, 1), g(8, "Rovell", 20, 3), g(9, "Contest", 120, 2)] } }));
    const x = (name, sourceName, h) => ({ playniteId: name, name, sourceName, playtimeSeconds: h * 3600 });
    return { jocs: l.juegos.map((j) => [j.nombre, j.horas, Math.round((ara * 1000 - new Date(j.ultima + "T12:00:00")) / 86400000), (j.partes || []).join("+")].join(":")).sort().join("|"), pocs: l.pocos,
      altres: MR.steam.leerPlaynite(JSON.stringify([x("Joc Provat", "Epic", 3), x("Joc Provat (Beta)", "Steam", 2)])).juegos.map((j) => [j.nombre, j.horas, j.tiendas.join("+")].join(":")).join("|") };
  }, ARA);
  ok("la beta i les parts d'un joc que també hi és se sumen a ell; si el joc no hi és, surten soles", /^Batalla Provada 6:8:(9|10|11):Open Beta\|Contest:2:\d+:\|Crida: Guerra:48:(699|700|701):Multiplayer\|Sol Playtest:2:\d+:$/.test(parts.jocs) && parts.pocs === 1, parts.jocs + " · " + parts.pocs);
  ok("i entre botigues, també", parts.altres === "Joc Provat:5:Epic+Steam", parts.altres);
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
  await tria("\uFEFF" + JSON.stringify(PLAYNITE)); await p.waitForSelector("[data-steam='nuevos']");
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
  try { await obrir(); await tria(JSON.stringify(PLAYNITE)); await p.waitForSelector("[data-steam='suben']"); } finally { PLAYNITE.games[0].playtimeSeconds -= 36000; }
  ok("en repetir-ho només pugen les hores", (await p.textContent("[data-steam='suben'] .lista")).includes("120 → 130 h") && (await p.locator(".elegir-fila").count()) === 0);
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
  const st = { valida: true, jocs: LLISTA, demanat: [], cau: false };
  const deDebo = globalThis.fetch;
  globalThis.fetch = async (u, o) => {
    const s = String(u);
    if (s === "https://steamcommunity.com/openid/login") { st.comprovat = String(o.body); return new Response("ns:http://specs.openid.net/auth/2.0\nis_valid:" + st.valida + "\n"); }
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
      ok("pont: la clau de Steam no surt mai enlloc", !(bona + (await b.text()) + (await on("/entrar?estat=" + estat))).includes(CLAU_STEAM));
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
    entra = true; await p.click("[data-accion='steam-conectar']"); await p.waitForSelector("[data-steam='nuevos']", { timeout: 20000 });
    ok("en tornar de Steam, els jocs ja hi són per triar", (await p.locator(".elegir-fila").count()) === 5, String(await p.locator(".elegir-fila").count()));
    ok("i el passi no queda ni a l'adreça ni desat", !(await p.evaluate(() => location.href + JSON.stringify(Object.assign({}, localStorage)) + JSON.stringify(Object.assign({}, sessionStorage)))).includes(COMPTE));
    await c.captura(p, "steam-connectat-" + nom);
    await p.click("[data-accion='steam-guardar']"); await p.waitForSelector("[data-steam='hecho']");
    ok("i es desen com sempre", (await p.evaluate(() => MR.store.activas().length)) === 5);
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
  await p.fill("#steam-texto", tota.slice(0, tall)); await p.waitForSelector("[data-steam='nuevos']");
  ok("en enganxar, els jocs surten sols; si el text s'ha tallat, es diu quants n'han arribat", /2 .* 6/.test(await p.textContent("[data-steam='cortada']")), await p.textContent("[data-steam='cortada']"));
  await mirar("tallada");
  await enrere(); await p.waitForTimeout(500);
  ok("tornant enrere s'hi queda, amb el text", (await p.inputValue("#steam-texto")).length === tall && (await p.locator("[data-steam='nuevos']").count()) === 0);
  await p.click("[data-accion='steam-ver']"); await p.waitForSelector("[data-steam='cortada']"); await enrere();
  await enganxa(tota); await p.waitForSelector("[data-steam='nuevos']"); await enrere();
  ok("amb el botó, el que s'ha copiat substitueix el que hi havia: no es pot repetir", (await p.inputValue("#steam-texto")) === tota);
  await p.evaluate(() => { navigator.clipboard.readText = () => Promise.reject(new Error("sense permís")); }); await p.click("[data-accion='steam-pegar']"); await p.waitForSelector("#steam-cuerpo .error-campo");
  ok("si el navegador no el deixa llegir, ho diu i porta al quadre", (await p.textContent("#steam-cuerpo .error-campo")).includes(es ? "no deja leer" : "no deixa llegir") && await p.evaluate(() => document.activeElement.id === "steam-texto"));
  await p.evaluate(() => { delete navigator.clipboard.readText; });
  await enganxa(JSON.stringify({ response: { games: Array.from({ length: 75 }, (x, i) => ({ appid: 100 + i, name: "Joc de la llista " + i, playtime_forever: 90 })) } })); await p.waitForSelector("[data-steam='nuevos']");
  ok("si només en faltarien uns quants per pintar, surten tots de cop", (await p.locator(".elegir-fila").count()) === 75 && (await p.locator("[data-ver-mas]").count()) === 0, await p.locator(".elegir-fila").count());
  await enrere(); await enganxa(tota.slice(0, tall)); await p.waitForSelector("[data-steam='cortada']"); await enrere();
  await p.click("#steam-texto"); await p.keyboard.press("Control+End"); await p.keyboard.insertText(tota.slice(tall)); await p.waitForSelector("[data-steam='nuevos']");
  ok("i si s'hi enganxa el que faltava, hi són tots", (await p.locator("[data-steam='cortada']").count()) === 0);
  ok("el que ja hi era puja d'hores; els nous surten a part", (await p.textContent("[data-steam='suben'] .lista")) === "El meu joc12 → 20 h" && (await p.locator(".elegir-fila").count()) === 4, await p.textContent("[data-steam='suben'] .lista"));
  const estat = (app) => p.locator("[data-clave='" + app + "'] select").inputValue();
  ok("el jugat fa poc surt en curs i l'altre, acabat", (await estat(11)) === "en_curso" && (await estat(12)) === "terminado");
  await p.selectOption("[data-clave='12'] select", "abandonado");
  await p.click("[data-clave='13'] .elegir-marca");
  ok("en treure'n un, el botó diu quants se'n desen", (await p.getAttribute("[data-clave='13'] .elegir-marca", "aria-pressed")) === "false" && (await p.textContent("[data-accion='steam-guardar']")).includes("4"), await p.textContent("[data-accion='steam-guardar']"));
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
  await p.fill("#steam-texto", tota); await p.waitForSelector("[data-steam='nuevos']");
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
  await trencada(navegador);
  await connectar(navegador, "mobil", c.MOBIL);
  await connectar(navegador, "ordinador-fosc-castella", c.ORDINADOR, { tema: "dark", idioma: "es" });
  await playnite(navegador, "mobil", c.MOBIL);
  await playnite(navegador, "ordinador-fosc-castella", c.ORDINADOR, { tema: "dark", idioma: "es" });
  await pantalla(navegador, "mobil", c.MOBIL);
  await pantalla(navegador, "ordinador", c.ORDINADOR);
  await pantalla(navegador, "mobil-fosc-castella", c.MOBIL, { tema: "dark", idioma: "es" });
  await exemples(navegador, "mobil", c.MOBIL);
  await exemples(navegador, "ordinador-fosc-castella", c.ORDINADOR, { tema: "dark", idioma: "es" });
  await puntuar(navegador, "mobil", c.MOBIL);
  await puntuar(navegador, "ordinador-fosc-castella", c.ORDINADOR, { tema: "dark", idioma: "es" });
  await expansions(navegador, "mobil", c.MOBIL);
  await expansions(navegador, "ordinador-fosc-castella", c.ORDINADOR, { tema: "dark", idioma: "es" });
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
