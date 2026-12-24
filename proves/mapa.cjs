/* La ubicació dels llocs per menjar: l'enllaç de Google Maps primer (si porta a dins on és el lloc, el punt es posa sol)
   i, si no, marcar el punt cercant, amb la ubicació o tocant el mapa; i veure'l a la fitxa.
   El dibuix del mapa i el cercador (OpenStreetMap) se simulen: les proves no fan cap petició a fora. */
const zlib = require("zlib");
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";
const BASE = c.FIRESTORE + "/v1/projects/" + c.PROJECTE + "/databases/(default)/documents/";
const ADMIN = { Authorization: "Bearer owner" };

/* Una tessel·la inventada de 256×256: clara, amb una vora perquè es vegi la quadrícula. */
function tessela() {
  const n = 256, fila = Buffer.alloc(1 + n * 3), files = [];
  for (let y = 0; y < n; y++) {
    fila[0] = 0;
    for (let x = 0; x < n; x++) {
      const vora = x === 0 || y === 0, carrer = (x % 64 === 32) || (y % 64 === 32);
      const v = vora ? [196, 204, 212] : carrer ? [255, 255, 255] : [232, 236, 228];
      fila[1 + x * 3] = v[0]; fila[2 + x * 3] = v[1]; fila[3 + x * 3] = v[2];
    }
    files.push(Buffer.from(fila));
  }
  const crcT = []; for (let i = 0; i < 256; i++) { let k = i; for (let j = 0; j < 8; j++) k = k & 1 ? 0xedb88320 ^ (k >>> 1) : k >>> 1; crcT[i] = k >>> 0; }
  const crc = (b) => { let k = 0xffffffff; for (const x of b) k = crcT[(k ^ x) & 255] ^ (k >>> 8); return (k ^ 0xffffffff) >>> 0; };
  const tros = (tipus, dades) => { const cap = Buffer.alloc(4); cap.writeUInt32BE(dades.length); const cos = Buffer.concat([Buffer.from(tipus), dades]); const fi = Buffer.alloc(4); fi.writeUInt32BE(crc(cos)); return Buffer.concat([cap, cos, fi]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(n, 0); ihdr.writeUInt32BE(n, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), tros("IHDR", ihdr), tros("IDAT", zlib.deflateSync(Buffer.concat(files))), tros("IEND", Buffer.alloc(0))]);
}
const TESSELA = tessela();
const TROBATS = [
  { place_id: 1, lat: "41.3809004", lon: "2.1734001", name: "Can Prova", display_name: "Can Prova, 5, Carrer de Prova, el Gòtic, Barcelona, Catalunya, 08002, Espanya",
    address: { amenity: "Can Prova", house_number: "5", road: "Carrer de Prova", city: "Barcelona", country: "Espanya" } },
  { place_id: 2, lat: "41.9794", lon: "2.8214", name: "", display_name: "Carrer de Prova, Girona, Catalunya, 17001, Espanya", address: { road: "Carrer de Prova", city: "Girona" } },
  { place_id: 3, lat: "no", lon: "2.1", name: "Trencat", display_name: "Resultat sense coordenades" }
];
const INVERS = { place_id: 9, lat: "41.4036", lon: "2.1744", name: "", display_name: "401, Carrer de Mallorca, Barcelona", address: { road: "Carrer de Mallorca", house_number: "401", city: "Barcelona" } };
const AQUI = { latitude: 41.4036299, longitude: 2.1743558 };

/* Simula OpenStreetMap en un context i apunta què s'hi demana. */
async function simular(ctx) {
  const vist = { tesseles: 0, cerques: [], inversos: [], fotons: [], fitxes: [], altres: [], mode: "be", dibuix: "be" };
  await ctx.route(/^https?:\/\//, (ruta) => {
    const u = new URL(ruta.request().url());
    if (u.hostname === "127.0.0.1" || u.hostname === "localhost") return ruta.continue();
    if (u.hostname === "tile.openstreetmap.org") {
      vist.tesseles++;
      return vist.dibuix === "be" ? ruta.fulfill({ status: 200, contentType: "image/png", headers: { "cache-control": "no-store" }, body: TESSELA }) : ruta.abort("internetdisconnected");
    }
    if (u.hostname === "nominatim.openstreetmap.org") {
      const cap = { "access-control-allow-origin": "*" };
      if (u.pathname === "/reverse") { vist.inversos.push(u); return ruta.fulfill({ status: 200, contentType: "application/json", headers: cap, body: JSON.stringify(INVERS) }); }
      if (u.pathname === "/lookup") { vist.fitxes.push(u.searchParams.get("osm_ids")); return ruta.fulfill({ status: 200, contentType: "application/json", headers: cap, body: JSON.stringify([{ name: vist.nom, extratags: { cuisine: vist.cuina } }]) }); }
      vist.cerques.push(u);
      if (vist.mode === "falla") return ruta.abort("internetdisconnected");
      const propi = vist.perText ? vist.perText(u.searchParams.get("q")) : null;
      if (propi) return ruta.fulfill({ status: 200, contentType: "application/json", headers: cap, body: JSON.stringify(propi) });
      return ruta.fulfill({ status: 200, contentType: "application/json", headers: cap, body: JSON.stringify(vist.mode === "res" ? [] : TROBATS) });
    }
    if (u.hostname === "photon.komoot.io" && vist.fotoCau) { vist.fotons.push(u); return ruta.abort("connectionreset"); }
    if (u.hostname === "photon.komoot.io") { vist.fotons.push(u); return ruta.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ features: vist.llocs || [] }) }); }
    vist.altres.push(u.hostname);
    return ruta.abort("blockedbyclient");
  });
  return vist;
}
const anar = async (p, h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(250); };
const fitxa = (p, titol) => p.evaluate((t) => MR.store.activas().find((f) => f.titulo === t) || null, titol);
const tancat = (p) => p.waitForFunction(() => !document.querySelector("#f-titulo"), null, { timeout: 20000 });
const quiet = (p) => p.waitForFunction(() => MR.store.estado.sinSubir === 0 && MR.store.estado.guardando === 0, null, { timeout: 25000 });
const aprop = (a, b, marge) => Math.abs(a - b) <= (marge || 0.00002);
const net = (s) => String(s || "").replace(/\s+/g, " ").trim();
const filtreErrors = (e) => !/Failed to load resource|ERR_INTERNET_DISCONNECTED|ERR_BLOCKED_BY_CLIENT/.test(e);
/* On és la punta del marcador, en píxels dins del mapa. */
const punta = (p) => p.evaluate(() => {
  const m = document.querySelector(".hoja .mapa .mapa-pin"), caixa = document.querySelector(".hoja .mapa .mapa-lienzo");
  if (!m || !caixa) return null;
  const a = m.getBoundingClientRect(), b = caixa.getBoundingClientRect();
  return { x: a.left + a.width / 2 - b.left, y: a.bottom - 1 - b.top };
});
const aLatLng = (p, x, y) => p.evaluate(([px, py]) => { const ll = MR.mapa.ultimo.containerPointToLatLng([px, py]); return { lat: ll.lat, lng: ll.lng }; }, [x, y]);

async function recorregut(navegador, nom, mida) {
  console.log("\n== mapa · " + nom + " " + mida.width + "x" + mida.height);
  const mobil = mida.width < 900;
  await c.netejar();
  const usuari = await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida);
  const p = D.pagina;
  const vist = await simular(D.ctx);
  await D.ctx.grantPermissions(["geolocation"]);
  await D.ctx.setGeolocation(AQUI);
  const afegir = async () => { if (mobil) await p.click(".nav-mas"); else await p.click(".lateral .boton"); await p.waitForSelector("#f-titulo"); };
  const obrirDetalls = async () => { if (!(await p.evaluate(() => document.querySelector("details.plegable").open))) await p.click("details.plegable > summary"); };
  const tocar = async (x, y) => { if (mobil) await p.tap(".hoja .mapa-lienzo", { position: { x, y } }); else await p.click(".hoja .mapa-lienzo", { position: { x, y } }); await p.waitForTimeout(250); };
  const avis = () => p.textContent("[data-aviso-mapa]").catch(() => "");
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(() => { MR.faltan = new Set(); });

  /* --- fitxa nova: el mapa no es carrega fins que es demana --- */
  await afegir();
  await p.click(".cat-opcion.c7");
  await p.fill("#f-titulo", "Can Prova");
  await obrirDetalls();
  ok("el bloc «Ubicació» hi és, amb el mapa tancat darrere d'un botó", (await p.textContent("[data-campo='punto'] > legend")) === "Ubicació" && (await p.locator("[data-accion='abrir-mapa']").count()) === 1 && (await p.locator(".hoja .mapa").count()) === 0
    && (await p.textContent("[data-campo='punto']")).includes("Cerca'l al mapa"));
  ok("fins llavors no es carrega la biblioteca ni es demana res a fora", (await p.evaluate(() => typeof window.L)) === "undefined" && vist.tesseles === 0 && vist.cerques.length === 0);
  await p.click("[data-accion='abrir-mapa']");
  await p.waitForSelector(".hoja .mapa[data-mapa='listo']", { timeout: 15000 });
  await p.waitForFunction(() => document.querySelectorAll(".hoja .mapa img.leaflet-tile-loaded").length > 0, null, { timeout: 15000 });
  ok("en obrir-lo, el mapa es dibuixa amb les tessel·les d'OpenStreetMap", vist.tesseles > 0 && (await p.evaluate(() => !!(window.L && MR.mapa.ultimo))));
  ok("amb el crèdit d'OpenStreetMap a la vista", (await p.locator(".hoja .mapa a[href='https://www.openstreetmap.org/copyright']").count()) === 1 && (await p.textContent(".hoja .mapa .leaflet-control-attribution")).includes("OpenStreetMap"));
  ok("sense punt encara: ho diu i no hi ha marcador", (await p.textContent("[data-campo='punto']")).includes("Encara no hi ha cap punt") && (await p.locator(".hoja .mapa-pin").count()) === 0 && (await p.locator("[data-accion='quitar-punto']").count()) === 0);
  ok("el cercador proposa el títol", (await p.inputValue("#campo-punto-buscar")) === "Can Prova");
  await p.waitForSelector(".mapa-resultados button", { timeout: 15000 });
  ok("i ja l'ha buscat: un toc menys", vist.cerques.length === 1 && vist.cerques[0].searchParams.get("q") === "Can Prova");
  vist.cerques.length = 0;

  /* --- cercar --- */
  await p.fill("#campo-punto-buscar", "Can Prova Barcel");
  await p.type("#campo-punto-buscar", "ona", { delay: 40 });
  await p.waitForTimeout(700);
  ok("escriure no cerca sol (el cercador no admet cerques a cada tecla)", vist.cerques.length === 0);
  await p.press("#campo-punto-buscar", "Enter");
  await p.waitForSelector(".mapa-resultados button", { timeout: 15000 });
  const u = vist.cerques[0];
  ok("una sola consulta, amb el text, l'idioma i el format", vist.cerques.length === 1 && u.searchParams.get("q") === "Can Prova Barcelona" && u.searchParams.get("accept-language") === "ca" && u.searchParams.get("format") === "jsonv2" && u.searchParams.get("limit") === "5");
  ok("Intro al cercador no desa la fitxa", (await p.locator("#f-titulo").count()) === 1);
  ok("resultats: només els que tenen coordenades", (await p.locator(".mapa-resultados button").count()) === 2 && (await p.textContent(".mapa-resultados li:first-child b")) === "Can Prova" && (await p.textContent(".mapa-resultados li:nth-child(2) b")) === "Carrer de Prova");
  await p.waitForTimeout(200);
  await c.captura(p, "mapa-" + nom + "-01-resultats");
  ok("sense desbordaments amb els resultats", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  const nums = await p.evaluate(() => { const m = MR.mapa.ultimo, b = m.getBounds(); return { n: Array.from(document.querySelectorAll(".hoja .mapa-num")).map((x) => x.textContent).join(), z: m.getZoom(), dins: b.contains([41.3809, 2.1734]) }; });
  ok("els resultats també es marquen al mapa, amb el mateix número, i el mapa s'hi acosta", nums.n === "1,2" && nums.dins && nums.z >= 9, JSON.stringify(nums));
  await p.click(".mapa-resultados li:first-child button");
  await p.waitForSelector(".hoja .mapa-pin");
  await p.waitForTimeout(600);
  ok("en triar-ne un, els números se'n van", (await p.locator(".mapa-num").count()) === 0);
  ok("triar un resultat posa el marcador i hi centra el mapa", await p.evaluate(() => { const m = MR.mapa.ultimo, ce = m.getCenter(); return Math.abs(ce.lat - 41.3809) < 0.0002 && Math.abs(ce.lng - 2.1734) < 0.0002 && m.getZoom() >= 17; }));
  ok("i omple la ciutat i l'adreça que eren buides", (await p.inputValue("#campo-ciudad")) === "Barcelona" && (await p.inputValue("#campo-direccion")) === "Carrer de Prova, 5" && (await avis()).includes("He omplert el que faltava"), await avis());
  ok("la llista de resultats es tanca", (await p.locator(".mapa-resultados").count()) === 0);

  /* --- tocar el mapa i arrossegar el marcador --- */
  const mides = await p.evaluate(() => { const r = document.querySelector(".hoja .mapa-lienzo").getBoundingClientRect(); return { w: r.width, h: r.height }; });
  const desti = { x: Math.round(mides.w / 2 + 70), y: Math.round(mides.h / 2 - 45) };
  let esperat = await aLatLng(p, desti.x, desti.y);
  await tocar(desti.x, desti.y);
  let on = await punta(p);
  ok("tocar el mapa mou el punt on has tocat", on && Math.abs(on.x - desti.x) <= 2 && Math.abs(on.y - desti.y) <= 2, JSON.stringify(on) + " / " + JSON.stringify(desti));
  ok("i no canvia la ciutat ni l'adreça", (await p.inputValue("#campo-ciudad")) === "Barcelona" && (await p.inputValue("#campo-direccion")) === "Carrer de Prova, 5");
  if (!mobil) {
    const caixa = await p.evaluate(() => { const r = document.querySelector(".hoja .mapa-lienzo").getBoundingClientRect(); return { x: r.left, y: r.top }; });
    await p.mouse.move(caixa.x + on.x, caixa.y + on.y - 15);
    await p.mouse.down();
    await p.mouse.move(caixa.x + on.x - 20, caixa.y + on.y + 5, { steps: 4 });
    await p.mouse.move(caixa.x + on.x - 60, caixa.y + on.y + 35, { steps: 6 });
    await p.mouse.up();
    await p.waitForTimeout(300);
    const nou = await punta(p);
    ok("arrossegar el marcador el mou", nou && Math.abs(nou.x - (on.x - 60)) <= 3 && Math.abs(nou.y - (on.y + 50)) <= 3, JSON.stringify(nou));
    esperat = await aLatLng(p, nou.x, nou.y + 1);
  }
  await p.waitForTimeout(200);
  await c.captura(p, "mapa-" + nom + "-02-formulari");
  ok("sense desbordaments al formulari amb el mapa", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.click("[data-guardar]"); await tancat(p);
  let f = await fitxa(p, "Can Prova");
  ok("es desa el punt, amb sis decimals", f && f.det.punto && aprop(f.det.punto.lat, esperat.lat) && aprop(f.det.punto.lng, esperat.lng) && String(f.det.punto.lat).split(".")[1].length <= 6 && Object.keys(f.det.punto).join() === "lat,lng", JSON.stringify(f && f.det.punto) + " / " + JSON.stringify(esperat));
  await quiet(p);
  const alServidor = (await c.peticio(BASE + "usuarios/" + usuari.uid + "/fichas/" + f.id, { headers: ADMIN })).fields.det.mapValue.fields.punto.mapValue.fields;
  ok("i arriba al servidor", aprop(Number(alServidor.lat.doubleValue), f.det.punto.lat, 1e-9) && aprop(Number(alServidor.lng.doubleValue), f.det.punto.lng, 1e-9));

  /* --- la fitxa: mapa petit i botó cap a Google Maps --- */
  await anar(p, "sitios-de-comer");
  await p.click(".tarjeta[aria-label^='Can Prova']");
  await p.waitForSelector("[data-bloque='mapa'] .mapa[data-mapa='listo']", { timeout: 15000 });
  await p.waitForSelector("[data-bloque='mapa'] .mapa-pin");
  await p.waitForFunction(() => document.querySelectorAll("[data-bloque='mapa'] img.leaflet-tile-loaded").length > 0, null, { timeout: 15000 });
  let href = await p.getAttribute("[data-bloque='mapa'] a.boton", "href");
  ok("a la fitxa es veu el mapa amb el marcador", await p.evaluate(() => { const ce = MR.mapa.ultimo.getCenter(), f = MR.store.activas().find((x) => x.titulo === "Can Prova"); return Math.abs(ce.lat - f.det.punto.lat) < 2e-5 && Math.abs(ce.lng - f.det.punto.lng) < 2e-5; }));
  ok("el botó obre Google Maps en aquell punt", href === "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(f.det.punto.lat + "," + f.det.punto.lng), href);
  ok("el punt no surt repetit a la llista de dades", (await p.locator("[data-dato='punto']").count()) === 0 && (await p.locator("[data-dato='ciudad']").count()) === 1);
  ok("l'adreça i la ciutat van amb el mapa, i no a la llista de dades", (await p.locator("[data-bloque='mapa'] [data-dato='ciudad']").count()) === 1 && (await p.locator(".datos [data-dato='ciudad'], .datos [data-dato='direccion']").count()) === 0);
  ok("el mapa de la fitxa no es pot arrossegar (no atrapa el dit en passar pàgina)", await p.evaluate(() => !MR.mapa.ultimo.dragging.enabled() && !MR.mapa.ultimo.scrollWheelZoom.enabled()));
  await p.waitForTimeout(300);
  await c.captura(p, "mapa-" + nom + "-03-fitxa");
  ok("sense desbordaments a la fitxa amb mapa", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));

  /* --- editar: el mapa ja ve obert; un enllaç enganxat mana sobre el punt --- */
  await p.click("[data-accion='editar']");
  await p.waitForSelector("#f-titulo");
  await obrirDetalls();
  await p.waitForSelector(".hoja .mapa[data-mapa='listo'] .mapa-pin", { timeout: 15000 });
  ok("en editar, el mapa ve obert amb el marcador al seu lloc", await p.evaluate(() => { const ce = MR.mapa.ultimo.getCenter(), f = MR.store.activas().find((x) => x.titulo === "Can Prova"); return Math.abs(ce.lat - f.det.punto.lat) < 2e-5 && MR.mapa.ultimo.dragging.enabled(); }));
  ok("i el camp de l'enllaç, buit; amb el punt posat, no cal explicar com es posa", (await p.inputValue("#campo-mapa")) === "" && !(await p.textContent("[data-campo='punto']")).includes("També hi valen"));
  await p.fill("#campo-mapa", "https://maps.app.goo.gl/AbC123xyz");
  await p.click("[data-guardar]"); await tancat(p);
  await p.waitForSelector("[data-bloque='mapa'] .mapa[data-mapa='listo']");
  ok("amb enllaç enganxat: el botó obre l'enllaç i el mapa segueix sortint", (await p.getAttribute("[data-bloque='mapa'] a.boton", "href")) === "https://maps.app.goo.gl/AbC123xyz" && (await p.locator("[data-bloque='mapa'] .mapa-pin").count()) === 1);

  /* --- treure el punt --- */
  await p.click("[data-accion='editar']");
  await p.waitForSelector("#f-titulo");
  await obrirDetalls();
  await p.waitForSelector(".hoja .mapa[data-mapa='listo'] .mapa-pin");
  await p.fill("#campo-mapa", "");
  await p.click("[data-accion='quitar-punto']");
  await p.waitForFunction(() => !document.querySelector(".hoja .mapa-pin"));
  ok("«Treu el punt» treu el marcador i deixa el mapa a punt per tornar-hi", (await p.locator(".hoja .mapa[data-mapa='listo']").count()) === 1 && (await p.locator("[data-accion='quitar-punto']").count()) === 0);
  await p.click("[data-guardar]"); await tancat(p);
  f = await fitxa(p, "Can Prova");
  ok("desat sense punt", f && f.det.punto === undefined && f.det.ciudad === "Barcelona");
  await p.waitForSelector(".hoja .ficha-cabeza");
  href = await p.getAttribute("[data-dato='direccion'] a", "href");
  ok("sense punt, la fitxa torna a cercar per nom i ciutat i no ensenya mapa", (await p.locator("[data-bloque='mapa']").count()) === 0 && decodeURIComponent(href.split("query=")[1]) === "Can Prova, Carrer de Prova, 5, Barcelona", href);
  await p.click(".hoja-cab button[aria-label='Tanca']");

  /* --- la ubicació del mòbil --- */
  await afegir();
  await p.click(".cat-opcion.c7");
  await p.fill("#f-titulo", "Bar d'aquí");
  await obrirDetalls();
  vist.mode = "res";   /* (si la cerca troba alguna cosa, el mapa se'n va cap allà) */
  await p.click("[data-accion='abrir-mapa']");
  await p.waitForSelector(".hoja .mapa[data-mapa='listo']");
  ok("el mapa comença a prop de l'últim punt que vas marcar", await p.evaluate(() => { const ce = MR.mapa.ultimo.getCenter(); return Math.abs(ce.lat - 41.38) < 0.05 && Math.abs(ce.lng - 2.17) < 0.05 && MR.mapa.ultimo.getZoom() === 13; }));
  vist.mode = "";
  await p.click("[data-accion='mi-ubicacion']");
  await p.waitForSelector(".hoja .mapa-pin", { timeout: 20000 });
  await p.waitForFunction(() => document.querySelector("#campo-ciudad").value !== "", null, { timeout: 20000 });
  await p.waitForFunction(() => MR.mapa.ultimo.getZoom() >= 17, null, { timeout: 5000 }).catch(() => {});   /* el mapa s'hi acosta amb una animació */
  await p.waitForTimeout(300);
  ok("«Fes servir la meva ubicació» posa el punt on ets", await p.evaluate(() => { const ce = MR.mapa.ultimo.getCenter(); return Math.abs(ce.lat - 41.40363) < 0.0002 && Math.abs(ce.lng - 2.174356) < 0.0002 && MR.mapa.ultimo.getZoom() >= 17; }));
  ok("i pregunta una sola vegada quina adreça hi correspon, per omplir el que falta", vist.inversos.length === 1 && vist.inversos[0].searchParams.get("lat") === "41.40363" && vist.inversos[0].searchParams.get("lon") === "2.174356"
    && (await p.inputValue("#campo-ciudad")) === "Barcelona" && (await p.inputValue("#campo-direccion")) === "Carrer de Mallorca, 401" && (await avis()).includes("on ets ara"), await avis());
  /* el que ja has escrit no es trepitja */
  await p.fill("#campo-ciudad", "Gràcia");
  await p.fill("#campo-direccion", "");
  await p.fill("#campo-punto-buscar", "Can Prova");
  await p.click("[data-accion='buscar-mapa']");
  await p.waitForSelector(".mapa-resultados button", { timeout: 15000 });
  await p.click(".mapa-resultados li:first-child button");
  await p.waitForTimeout(400);
  ok("la ciutat que has escrit tu no es trepitja; l'adreça buida sí que s'omple", (await p.inputValue("#campo-ciudad")) === "Gràcia" && (await p.inputValue("#campo-direccion")) === "Carrer de Prova, 5");
  await p.click("[data-accion='mi-ubicacion']");
  await p.waitForFunction(() => { const a = document.querySelector("[data-aviso-mapa]"); return a && a.textContent.includes("on ets ara"); }, null, { timeout: 20000 });
  await p.waitForTimeout(1500);
  ok("amb ciutat i adreça ja posades, la ubicació no fa cap consulta més", vist.inversos.length === 1 && (await p.inputValue("#campo-direccion")) === "Carrer de Prova, 5");

  /* --- quan el cercador no troba res o no respon --- */
  vist.mode = "res";
  await p.fill("#campo-punto-buscar", "un lloc que no existeix");
  await p.click("[data-accion='buscar-mapa']");
  await p.waitForSelector("[data-aviso-mapa='error']", { timeout: 15000 });
  ok("sense resultats: ho diu i proposa què fer", (await avis()).includes("No he trobat res amb aquest text"));
  vist.mode = "falla";
  await p.click("[data-accion='buscar-mapa']");
  await p.waitForFunction(() => { const a = document.querySelector("[data-aviso-mapa]"); return a && a.textContent.includes("No s'ha pogut cercar"); }, null, { timeout: 15000 });
  ok("si el cercador no respon: avisa i el formulari segueix funcionant", (await p.inputValue("#f-titulo")) === "Bar d'aquí" && !(await p.isDisabled("[data-accion='buscar-mapa']")));
  vist.mode = "be";
  await p.click("[data-guardar]"); await tancat(p);
  f = await fitxa(p, "Bar d'aquí");
  ok("la segona fitxa es desa amb el punt de la ubicació", f && aprop(f.det.punto.lat, 41.40363, 1e-9) && aprop(f.det.punto.lng, 2.174356, 1e-9) && f.det.ciudad === "Gràcia");
  await quiet(p);

  /* --- sense connexió: el mapa s'obre (sense dibuix) i el punt es pot posar igualment --- */
  vist.dibuix = "tallat";
  await afegir();
  await p.click(".cat-opcion.c7");
  await p.fill("#f-titulo", "Sense dibuix");
  await obrirDetalls();
  await p.click("[data-accion='abrir-mapa']");
  await p.waitForSelector(".hoja .mapa[data-mapa='listo']");
  await p.waitForSelector(".hoja .mapa-nota.abajo", { timeout: 15000 });
  ok("si no arriba el dibuix del mapa, ho explica", (await p.textContent(".hoja .mapa-nota.abajo")).includes("Sense connexió no es veu el dibuix del mapa"));
  await tocar(Math.round(mides.w / 2), Math.round(mides.h / 2));
  ok("i tot i així es pot posar el punt", (await p.locator(".hoja .mapa-pin").count()) === 1);
  await p.waitForTimeout(200);
  await c.captura(p, "mapa-" + nom + "-04-sense-dibuix");
  await p.click("[data-guardar]"); await tancat(p);
  ok("i es desa", !!(await fitxa(p, "Sense dibuix")).det.punto);
  vist.dibuix = "be";
  await quiet(p);

  /* --- altres categories, còpia de seguretat i un altre dispositiu --- */
  await afegir();
  await p.click(".cat-opcion.c1");
  await obrirDetalls();
  ok("les altres categories no tenen camp de mapa", (await p.locator("[data-campo='punto']").count()) === 0);
  await p.click(".hoja-cab button[aria-label='Tanca']");
  await p.waitForFunction(() => !document.querySelector(".hoja"));   /* (només s'ha triat la categoria: no pregunta) */
  await p.waitForFunction(() => !document.querySelector("#f-titulo"));
  const copia = await p.evaluate(() => MR.store.exportar());
  ok("la còpia de seguretat porta els punts", copia.fichas.filter((x) => x.det && x.det.punto).length === 2);
  const importat = await p.evaluate(async () => {
    const r = await MR.store.importar({ app: "bitacola", formato: 1, fichas: [
      { id: "importada0001", categoria: "comer", titulo: "Punt bo", estado: "terminado", det: { punto: { lat: 43.26271234567, lng: -2.92528, altre: "x" } }, creado: 5, modificado: 5 },
      { id: "importada0002", categoria: "comer", titulo: "Punt dolent", estado: "terminado", det: { punto: { lat: 999, lng: 2 }, ciudad: "Bilbao" }, creado: 5, modificado: 5 },
      { id: "importada0003", categoria: "comer", titulo: "Punt de text", estado: "terminado", det: { punto: "41.4,2.1" }, creado: 5, modificado: 5 }] });
    const de = (t) => MR.store.activas().find((x) => x.titulo === t).det;
    return { r, bo: de("Punt bo").punto, dolent: de("Punt dolent"), text: de("Punt de text") };
  });
  ok("en importar, un punt vàlid es conserva net i un d'invàlid es descarta sense perdre la resta", importat.r.nuevas === 3 && JSON.stringify(importat.bo) === JSON.stringify({ lat: 43.262712, lng: -2.92528 }) && importat.dolent.punto === undefined && importat.dolent.ciudad === "Bilbao" && importat.text.punto === undefined, JSON.stringify(importat));
  await quiet(p);
  const D2 = await c.dispositiu(navegador, mobil ? c.ORDINADOR : c.MOBIL);
  const vist2 = await simular(D2.ctx);
  await D2.pagina.goto(c.WEB); await c.entrar(D2.pagina, "anna@example.com", CLAU);
  await D2.pagina.waitForFunction(() => MR.store.activas().length === 6, null, { timeout: 20000 });
  await D2.pagina.evaluate(() => { location.hash = "sitios-de-comer"; });
  await D2.pagina.click(".tarjeta[aria-label^=\"Bar d'aquí\"]");
  await D2.pagina.waitForSelector("[data-bloque='mapa'] .mapa[data-mapa='listo'] .mapa-pin", { timeout: 15000 });
  ok("a l'altre dispositiu la fitxa surt amb el seu mapa", vist2.tesseles > 0 && (await D2.pagina.getAttribute("[data-bloque='mapa'] a.boton", "href")).endsWith(encodeURIComponent("41.40363,2.174356")));
  /* allà no s'ha donat permís d'ubicació */
  await D2.pagina.click("[data-accion='editar']");
  await D2.pagina.waitForSelector("#f-titulo");
  if (!(await D2.pagina.evaluate(() => document.querySelector("details.plegable").open))) await D2.pagina.click("details.plegable > summary");
  await D2.pagina.waitForSelector(".hoja .mapa[data-mapa='listo']");
  await D2.pagina.click("[data-accion='mi-ubicacion']");
  await D2.pagina.waitForSelector("[data-aviso-mapa='error']", { timeout: 20000 });
  ok("sense permís d'ubicació: ho explica i el punt desat no es toca", (await D2.pagina.textContent("[data-aviso-mapa]")).includes("No tinc permís per veure la teva ubicació") && (await D2.pagina.locator(".hoja .mapa-pin").count()) === 1);
  ok("l'altre dispositiu tampoc demana res a cap altre lloc", vist2.altres.length === 0, vist2.altres.join(" "));
  await D2.ctx.close();

  const falten = await p.evaluate(() => Array.from(MR.faltan));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 8).join(" | "));
  ok("res demanat a cap altre lloc que OpenStreetMap", vist.altres.length === 0, vist.altres.join(" "));
  ok("consultes al cercador comptades: 6 cerques (dues, en obrir el mapa) i 1 adreça", vist.cerques.length === 6 && vist.inversos.length === 1, vist.cerques.length + " / " + vist.inversos.length);
  ok("sense errors a la consola", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).slice(0, 4).join(" || "));
  await D.ctx.close();
}

/* Formes d'enllaç i de coordenades que s'han de saber llegir (o deixar passar). «e»: el lloc exacte; «v»: només la vista. */
const FORMES = [
  ["41.40363, 2.174356", "41.40363,2.174356,e"], ["(41.4036299, 2.1743558)", "41.40363,2.174356,e"], ["41.40363 2.174356", "41.40363,2.174356,e"],
  ["-33.8567844,151.2152967", "-33.856784,151.215297,e"], ["41, 2", null], ["12.5", null], ["Can Prova", null], ["", null], ["99.5, 2.1", null], ["41.4, 222.1", null],
  ["https://maps.app.goo.gl/AbC123xyz", null], ["https://goo.gl/maps/abc", null],
  ["https://www.google.com/maps/place/Can+Prova/@41.3807695,2.1711926,17z/data=!3m1!4b1!4m6!3m5!1s0x12a4a2f7d4d5cf1b:0x8a2b4b1d0c1d3f5a!8m2!3d41.3807651!4d2.1737672!16s%2Fg%2F1tdcw0hb?entry=ttu", "41.380765,2.173767,e"],
  ["https://www.google.com/maps/place/Can+Prova/@41.3807695,2.1711926,17z", "41.38077,2.171193,v"],
  ["https://www.google.es/maps/@41.3807695,2.1711926,17z?entry=ttu", "41.38077,2.171193,v"],
  ["https://www.google.com/maps?q=41.40363,2.174356", "41.40363,2.174356,e"],
  ["https://www.google.com/maps/search/?api=1&query=41.40363%2C2.174356", "41.40363,2.174356,e"],
  ["https://maps.google.com/?q=loc:41.40363,+2.174356&z=17", "41.40363,2.174356,e"],
  ["https://www.google.com/maps/search/41.40363,+2.174356?entry=tts", "41.40363,2.174356,e"],
  ["https://www.google.com/maps/place/41.40363,2.174356", "41.40363,2.174356,e"],
  ["https://www.google.com/maps/dir/?api=1&destination=41.40363,2.174356", "41.40363,2.174356,e"],
  ["https://www.google.com/maps?q=Carrer+de+Prova+12,5+Barcelona", null],
  ["https://www.google.com/maps/place/Can+Prova,+Carrer+de+Prova,+5/data=!4m2!3m1!1s0x12a4a2f7:0x8a2b?utm_source=mapsandroid", null],
  ["https://www.google.com/maps?ll=41.40363,2.174356&z=16", "41.40363,2.174356,v"],
  ["https://www.google.com/maps/@?api=1&map_action=map&center=41.40363%2C2.174356&zoom=12", "41.40363,2.174356,v"],
  ["https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2993.5!2d2.1711926!3d41.3807695!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x12a4:0x8a2b!2sCan!5e0!3m2!1ses!2ses!4v1", "41.38077,2.171193,v"],
  ["https://www.openstreetmap.org/?mlat=41.40363&mlon=2.174356#map=17/41.40300/2.17400", "41.40363,2.174356,e"],
  ["https://www.openstreetmap.org/#map=17/41.40363/2.174356", "41.40363,2.174356,v"],
  ["https://maps.apple.com/?ll=41.40363,2.174356&q=Can%20Prova", "41.40363,2.174356,v"],
  ["https://maps.apple.com/place?coordinate=41.40363,2.174356&name=Can", "41.40363,2.174356,e"],
  ["geo:41.40363,2.174356?z=17", "41.40363,2.174356,e"],
  ["https://example.com/a?q=hola", null], ["https://www.google.com/maps/place/X/@95.5,2.1,17z", null],
  ["https://www.google.com/maps/place/A%20B/@41.38,2.17,17z/data=%213d41.3807651%214d2.1737672", "41.380765,2.173767,e"],
  ["Can Prova https://www.google.com/maps?q=41.40363,2.174356", null]
];
const LLARG = "https://www.google.com/maps/place/Can+Enlla%C3%A7/@41.3807695,2.1711926,17z/data=!3m1!4b1!4m6!3m5!1s0x12a4a2f7d4d5cf1b:0x8a2b4b1d0c1d3f5a!8m2!3d41.3807651!4d2.1737672!16s%2Fg%2F1tdcw0hb?entry=ttu";
const CURT = "https://maps.app.goo.gl/AbC123xyz";

/* El camí principal: enganxar l'enllaç de Google Maps i que el mapa s'ompli sol quan l'enllaç ho permet. */
async function perEnllac(navegador, nom, mida) {
  console.log("\n== ubicació amb l'enllaç de Google Maps · " + nom + " " + mida.width + "x" + mida.height);
  const mobil = mida.width < 900;
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida);
  const p = D.pagina;
  const vist = await simular(D.ctx);
  const afegir = async () => { if (mobil) await p.click(".nav-mas"); else await p.click(".lateral .boton"); await p.waitForSelector("#f-titulo"); };
  const obrirDetalls = async () => { if (!(await p.evaluate(() => document.querySelector("details.plegable").open))) await p.click("details.plegable > summary"); };
  const avis = () => p.textContent("[data-aviso-mapa]").catch(() => "");
  const esperaAvis = (tros) => p.waitForFunction((x) => { const a = document.querySelector("[data-aviso-mapa]"); return !!a && a.textContent.includes(x); }, tros, { timeout: 20000 });
  const centre = (lat, lng) => p.evaluate(([a, b]) => { const m = MR.mapa.ultimo, ce = m.getCenter(); return Math.abs(ce.lat - a) < 0.0002 && Math.abs(ce.lng - b) < 0.0002 && m.getZoom() >= 17; }, [lat, lng]);
  const acostat = () => p.waitForFunction(() => MR.mapa.ultimo && MR.mapa.ultimo.getZoom() >= 17, null, { timeout: 5000 }).catch(() => {});
  const aLaVista = async () => { await p.evaluate(() => document.querySelector("[data-campo='punto']").scrollIntoView({ block: "start" })); await p.waitForTimeout(250); };
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(() => { MR.faltan = new Set(); });

  if (mobil) {
    const llegit = await p.evaluate((formes) => formes.map(([e]) => { const r = MR.leerPunto(e); return r ? r.punto.lat + "," + r.punto.lng + "," + (r.vista ? "v" : "e") : null; }), FORMES);
    const malament = FORMES.filter((f, i) => f[1] !== llegit[i]).map((f) => f[0]);
    ok("es llegeixen bé " + FORMES.length + " formes d'enllaç i de coordenades (i els enllaços curts es deixen passar)", malament.length === 0, malament.join(" | "));
    ok("el que no és text no es llegeix", await p.evaluate(() => MR.leerPunto(null) === null && MR.leerPunto(42) === null && MR.leerPunto({}) === null && MR.leerPunto("https://x.example/" + "a".repeat(4000)) === null));
  }

  /* --- un enllaç llarg: porta a dins on és el lloc --- */
  await afegir();
  await p.click(".cat-opcion.c7");
  await p.fill("#f-titulo", "Can Enllaç");
  await obrirDetalls();
  const ordre = await p.evaluate(() => {
    const y = (s) => document.querySelector(s).getBoundingClientRect().top;
    return { dins: !!document.querySelector("[data-campo='punto'] #campo-mapa"), quants: document.querySelectorAll("#campo-mapa").length,
      abansDelBoto: y("#campo-mapa") < y("[data-accion='abrir-mapa']"), abansDeCiutat: y("#campo-mapa") < y("#campo-ciudad") && y("#campo-mapa") < y("#campo-direccion"),
      etiqueta: document.querySelector("#campo-mapa").getAttribute("aria-label") + " / " + document.querySelector("#campo-mapa").placeholder };
  });
  ok("el bloc «Ubicació» comença pel botó de cercar-lo al mapa; l'enllaç de Google Maps va després, un sol cop", ordre.dins && ordre.quants === 1 && !ordre.abansDelBoto && ordre.etiqueta === "Enllaç de Google Maps / O enganxa el seu enllaç de Google Maps", JSON.stringify(ordre));
  ok("i va abans de la ciutat i l'adreça, que pot omplir ell", ordre.abansDeCiutat);
  ok("l'ajuda diu què més s'hi pot enganxar", (await p.textContent("[data-campo='punto']")).includes("També hi valen unes coordenades o el seu codi plus."));
  ok("fins que no s'enganxa res, no es carrega el mapa ni es demana res a fora", (await p.evaluate(() => typeof window.L)) === "undefined" && vist.tesseles === 0 && vist.cerques.length === 0 && vist.inversos.length === 0);
  await aLaVista();
  await c.captura(p, "enllac-" + nom + "-01-buit");
  await p.fill("#campo-mapa", LLARG);
  await p.waitForSelector(".hoja .mapa[data-mapa='listo'] .mapa-pin", { timeout: 15000 });
  await acostat();
  await p.waitForTimeout(400);
  ok("enganxar un enllaç llarg obre el mapa sol i hi posa el lloc (no el centre de la vista)", await centre(41.380765, 2.173767));
  await p.waitForFunction(() => document.querySelector("#campo-ciudad").value !== "", null, { timeout: 20000 });
  ok("i omple la ciutat i l'adreça amb una sola consulta", vist.inversos.length === 1 && vist.inversos[0].searchParams.get("lat") === "41.380765" && vist.inversos[0].searchParams.get("lon") === "2.173767"
    && (await p.inputValue("#campo-ciudad")) === "Barcelona" && (await p.inputValue("#campo-direccion")) === "Carrer de Mallorca, 401");
  ok("ho diu amb un missatge", (await avis()).includes("He llegit a l'enllaç on és i l'he posat al mapa") && (await avis()).includes("També he omplert el que faltava"), await avis());
  ok("l'enllaç es queda al camp, sense cap error ni cap cerca per nom", (await p.inputValue("#campo-mapa")) === LLARG && (await p.locator("[data-campo='punto'] .error-campo").count()) === 0 && vist.cerques.length === 0 && (await p.locator("[data-pista]").count()) === 0);
  await p.waitForTimeout(300);
  await aLaVista();
  await c.captura(p, "enllac-" + nom + "-02-llarg");
  ok("sense desbordaments amb el mapa omplert per l'enllaç", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.click("[data-guardar]"); await tancat(p);
  let f = await fitxa(p, "Can Enllaç");
  ok("es desen l'enllaç i el punt", f && f.det.mapa === LLARG && JSON.stringify(f.det.punto) === JSON.stringify({ lat: 41.380765, lng: 2.173767 }) && f.det.ciudad === "Barcelona", JSON.stringify(f && f.det));
  await anar(p, "sitios-de-comer");
  await p.click(".tarjeta[aria-label^='Can Enllaç']");
  await p.waitForSelector("[data-bloque='mapa'] .mapa[data-mapa='listo'] .mapa-pin", { timeout: 15000 });
  ok("a la fitxa: el mapa amb el lloc i el botó que obre l'enllaç de Google Maps", (await p.getAttribute("[data-bloque='mapa'] a.boton", "href")) === LLARG
    && await p.evaluate(() => { const ce = MR.mapa.ultimo.getCenter(); return Math.abs(ce.lat - 41.380765) < 2e-5 && Math.abs(ce.lng - 2.173767) < 2e-5; }));
  await p.waitForTimeout(300);
  await c.captura(p, "enllac-" + nom + "-03-fitxa");
  await p.click(".hoja-cab button[aria-label='Tanca']");

  /* --- un enllaç curt, com el que dona «Comparteix» al mòbil: no diu on és --- */
  await afegir();
  await p.click(".cat-opcion.c7");
  await p.fill("#f-titulo", "Can Prova");
  await obrirDetalls();
  const abans = { t: vist.tesseles, c: vist.cerques.length, i: vist.inversos.length };
  await p.fill("#campo-mapa", CURT);
  await p.waitForSelector("[data-pista='sin-punto']");
  ok("un enllaç curt s'accepta, s'explica que no diu on és i s'ofereix cercar-lo", (await p.textContent("[data-pista='sin-punto']")).includes("Els enllaços curts no porten a dins on és") && (await p.textContent("[data-accion='buscar-nombre']")).includes("Cerca'l pel nom")
    && (await p.locator("[data-campo='punto'] .error-campo").count()) === 0 && (await p.locator(".hoja .mapa").count()) === 0);
  await p.waitForTimeout(1300);
  ok("enganxar-lo no demana res a fora", vist.tesseles === abans.t && vist.cerques.length === abans.c && vist.inversos.length === abans.i);
  await aLaVista();
  await c.captura(p, "enllac-" + nom + "-04-curt");
  ok("sense desbordaments amb la pista de l'enllaç curt", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.click("[data-accion='buscar-nombre']");
  await p.waitForSelector(".mapa-resultados button", { timeout: 15000 });
  ok("«Cerca'l pel nom» obre el mapa i cerca amb el títol, d'un sol toc", vist.cerques.length === abans.c + 1 && vist.cerques[vist.cerques.length - 1].searchParams.get("q") === "Can Prova"
    && (await p.locator(".hoja .mapa[data-mapa]").count()) === 1 && (await p.inputValue("#campo-punto-buscar")) === "Can Prova");
  await p.click(".mapa-resultados li:first-child button");
  await p.waitForSelector(".hoja .mapa-pin");
  await acostat();
  await p.waitForTimeout(400);
  ok("en triar-lo: punt, ciutat i adreça; la pista desapareix i l'enllaç segueix al seu lloc", (await centre(41.3809, 2.1734)) && (await p.inputValue("#campo-ciudad")) === "Barcelona" && (await p.inputValue("#campo-direccion")) === "Carrer de Prova, 5"
    && (await p.locator("[data-pista]").count()) === 0 && (await p.inputValue("#campo-mapa")) === CURT);
  await p.click("[data-guardar]"); await tancat(p);
  f = await fitxa(p, "Can Prova");
  ok("es desen l'enllaç curt i el punt trobat pel nom", f && f.det.mapa === CURT && aprop(f.det.punto.lat, 41.3809, 1e-9) && aprop(f.det.punto.lng, 2.1734, 1e-9), JSON.stringify(f && f.det));
  await anar(p, "sitios-de-comer");
  await p.click(".tarjeta[aria-label^='Can Prova']");
  await p.waitForSelector("[data-bloque='mapa'] .mapa[data-mapa='listo'] .mapa-pin", { timeout: 15000 });
  ok("a la fitxa: el botó obre l'enllaç curt i el mapa ensenya el punt", (await p.getAttribute("[data-bloque='mapa'] a.boton", "href")) === CURT && (await p.locator("[data-bloque='mapa'] .mapa-pin").count()) === 1);

  /* --- en editar: altres coses que es poden enganxar --- */
  await p.click("[data-accion='editar']");
  await p.waitForSelector("#f-titulo");
  await obrirDetalls();
  await p.waitForSelector(".hoja .mapa[data-mapa='listo'] .mapa-pin", { timeout: 15000 });
  ok("en editar, l'enllaç desat ve al camp i el punt no es torna a calcular", (await p.inputValue("#campo-mapa")) === CURT && (await p.locator("[data-aviso-mapa]").count()) === 0 && (await p.locator("[data-pista]").count()) === 0);
  await p.fill("#campo-mapa", "https://maps.app.goo.gl/UnAltre999");
  await esperaAvis("El punt del mapa segueix on era");
  ok("canviar l'enllaç per un altre de curt: avisa que el punt segueix on era", (await p.locator(".hoja .mapa-pin").count()) === 1);
  await p.fill("#campo-mapa", "Can Prova https://maps.app.goo.gl/Compartit1");
  await p.waitForTimeout(200);
  ok("«Nom del lloc https://…», com ho comparteix el mòbil: es queda només l'enllaç", (await p.inputValue("#campo-mapa")) === "https://maps.app.goo.gl/Compartit1" && (await p.locator("[data-campo='punto'] .error-campo").count()) === 0);
  await p.fill("#campo-mapa", "https://www.google.com/maps/@41.9794,2.8214,15z");
  await esperaAvis("només diu quina zona es veia");
  await acostat();
  await p.waitForTimeout(400);
  ok("un enllaç que només porta la vista: posa el punt al centre i demana que es revisi", await centre(41.9794, 2.8214));
  await p.waitForTimeout(1300);
  ok("i no trepitja la ciutat ni l'adreça ja escrites, ni torna a consultar-les", (await p.inputValue("#campo-ciudad")) === "Barcelona" && (await p.inputValue("#campo-direccion")) === "Carrer de Prova, 5" && vist.inversos.length === abans.i);
  await p.fill("#campo-mapa", "41.40363, 2.174356");
  await esperaAvis("Punt posat en aquestes coordenades");
  await p.waitForTimeout(600);
  ok("unes coordenades enganxades van directes al punt i el camp de l'enllaç queda buit", (await centre(41.40363, 2.174356)) && (await p.inputValue("#campo-mapa")) === "");
  await p.click("#campo-mapa");
  await p.keyboard.type("41.9794, 2.82", { delay: 20 });
  ok("escrivint coordenades a mà: ni error d'enllaç ni punt mogut abans d'hora", (await p.locator("[data-campo='punto'] .error-campo").count()) === 0 && (await centre(41.40363, 2.174356)) && (await p.inputValue("#campo-mapa")) === "41.9794, 2.82");
  await p.keyboard.type("14", { delay: 20 });
  await p.keyboard.press("Enter");
  await p.waitForTimeout(700);
  ok("en acabar amb Intro es posa el punt, el camp queda buit i la fitxa no es desa", (await centre(41.9794, 2.8214)) && (await p.inputValue("#campo-mapa")) === "" && (await p.locator("#f-titulo").count()) === 1);
  await p.click("#campo-mapa");
  await p.keyboard.type("https://maps.app.goo.gl/Escrit", { delay: 5 });
  ok("un enllaç escrit lletra a lletra es queda tal qual", (await p.inputValue("#campo-mapa")) === "https://maps.app.goo.gl/Escrit" && (await p.locator("[data-campo='punto'] .error-campo").count()) === 0);

  /* --- el cercador del mapa també entén coordenades i enllaços --- */
  const cerquesAbans = vist.cerques.length;
  await p.fill("#campo-punto-buscar", "(41.3809, 2.1734)");
  await p.click("[data-accion='buscar-mapa']");
  await esperaAvis("Punt posat en aquestes coordenades");
  await p.waitForTimeout(600);
  ok("al cercador del mapa també valen unes coordenades, sense consultar res", (await centre(41.3809, 2.1734)) && vist.cerques.length === cerquesAbans);
  await p.fill("#campo-punto-buscar", CURT);
  await p.click("[data-accion='buscar-mapa']");
  await p.waitForSelector("[data-aviso-mapa='error']");
  ok("i un enllaç curt al cercador s'explica en lloc de cercar-lo", (await avis()).includes("no porta a dins on és el lloc") && vist.cerques.length === cerquesAbans);

  /* --- treure el punt quan l'enllaç el porta: es pot tornar a posar --- */
  await p.fill("#campo-mapa", LLARG);
  await esperaAvis("He llegit a l'enllaç on és");
  await p.click("[data-accion='quitar-punto']");
  await p.waitForFunction(() => !document.querySelector(".hoja .mapa-pin"));
  ok("si treus el punt i l'enllaç el porta, un botó el torna a posar", (await p.locator("[data-accion='leer-enlace']").count()) === 1 && (await p.locator("[data-pista]").count()) === 0);
  await p.click("[data-accion='leer-enlace']");
  await p.waitForSelector(".hoja .mapa-pin");
  await p.waitForTimeout(600);
  ok("i torna al lloc de l'enllaç", (await centre(41.380765, 2.173767)) && (await p.locator("[data-accion='leer-enlace']").count()) === 0);
  await p.click("[data-guardar]"); await tancat(p);
  f = await fitxa(p, "Can Prova");
  ok("es desa amb l'enllaç nou i el seu punt", f && f.det.mapa === LLARG && JSON.stringify(f.det.punto) === JSON.stringify({ lat: 41.380765, lng: 2.173767 }) && f.det.ciudad === "Barcelona", JSON.stringify(f && f.det));
  await quiet(p);

  const falten = await p.evaluate(() => Array.from(MR.faltan));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 8).join(" | "));
  ok("res demanat a cap altre lloc que OpenStreetMap (a Google no s'hi demana res)", vist.altres.length === 0, vist.altres.join(" "));
  ok("consultes al cercador comptades: 1 cerca i 1 adreça", vist.cerques.length === 1 && vist.inversos.length === 1, vist.cerques.length + " / " + vist.inversos.length);
  ok("sense errors a la consola", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).slice(0, 4).join(" || "));
  await D.ctx.close();
}

/* Quan el lloc no surt pel nom: el cercador prova sense el nom, es pot enganxar el text que comparteix el mòbil
   (nom i enllaç) i es pot posar el punt amb el «codi plus» de Google Maps. */
const CIUTAT = [{ place_id: 21, lat: "41.3828939", lon: "2.1774322", name: "Barcelona", display_name: "Barcelona, Barcelonès, Catalunya, Espanya", addresstype: "city",
  boundingbox: ["41.3170353", "41.4679135", "2.0524977", "2.2283555"], address: { city: "Barcelona", country: "Espanya" } }];
const ADRECA = [{ place_id: 22, lat: "41.3912", lon: "2.1649", name: "", display_name: "12, Carrer de Mostra, l'Eixample, Barcelona, Catalunya, 08007, Espanya",
  boundingbox: ["41.3911", "41.3913", "2.1648", "2.1650"], address: { house_number: "12", road: "Carrer de Mostra", city: "Barcelona" } }];
const CARRER = [{ place_id: 23, lat: "41.3915", lon: "2.1655", name: "Carrer de Mostra", display_name: "Carrer de Mostra, l'Eixample, Barcelona, Catalunya, 08007, Espanya",
  boundingbox: ["41.3900", "41.3930", "2.1630", "2.1680"], address: { road: "Carrer de Mostra", city: "Barcelona" } }];
const ZURIC = [{ place_id: 24, lat: "47.3744489", lon: "8.5410422", name: "Zúric", display_name: "Zúric, Suïssa", boundingbox: ["47.32", "47.43", "8.44", "8.62"], address: { city: "Zúric" } }];
async function cercaDificil(navegador, nom, mida) {
  console.log("\n== mapa · quan no surt pel nom · " + nom + " " + mida.width + "x" + mida.height);
  const mobil = mida.width < 900;
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida);
  const p = D.pagina;
  const vist = await simular(D.ctx);
  vist.perText = (q) => /fondeta|inexistent/i.test(q) ? [] : /^Carrer de Mostra, 12, Barcelona$/.test(q) ? ADRECA : /^Carrer de Mostra, Barcelona$/.test(q) ? CARRER
    : /^Barcelona$/.test(q) ? CIUTAT : /^Z[uú]ric$/i.test(q) ? ZURIC : /^Enlloc$/.test(q) ? [] : null;
  const afegir = async () => { if (mobil) await p.click(".nav-mas"); else await p.click(".lateral .boton"); await p.waitForSelector("#f-titulo"); await p.click(".cat-opcion.c7"); };
  const obrirDetalls = async () => { if (!(await p.evaluate(() => document.querySelector("details.plegable").open))) await p.click("details.plegable > summary"); };
  const avis = () => p.textContent("[data-aviso-mapa]").catch(() => "");
  const esperaAvis = (text) => p.waitForFunction((x) => { const a = document.querySelector("[data-aviso-mapa]"); return a && a.textContent.includes(x); }, text, { timeout: 20000 });
  const centre = (lat, lng, marge) => p.evaluate(([a, b, m]) => { const ce = MR.mapa.ultimo.getCenter(); return Math.abs(ce.lat - a) < m && Math.abs(ce.lng - b) < m; }, [lat, lng, marge || 0.0002]);
  const punt = () => p.evaluate(() => { const m = document.querySelector(".hoja .mapa-pin"); return !!m; });
  const qs = (des) => vist.cerques.slice(des).map((u) => u.searchParams.get("q"));
  const enganxa = (text) => p.evaluate((t) => {
    const camp = document.querySelector("#campo-mapa"), dades = new DataTransfer();
    dades.setData("text/plain", t);
    camp.focus();
    return !camp.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dades, bubbles: true, cancelable: true }));
  }, text);
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(() => { MR.faltan = new Set(); });

  /* --- el que comparteix el mòbil: el nom a dalt i l'enllaç a sota --- */
  await afegir();
  await obrirDetalls();
  const aturat = await enganxa("Fondeta\nCasa de menjars\n" + CURT);
  await p.waitForSelector("[data-pista='sin-punto']");
  ok("enganxar «nom + enllaç»: l'enllaç va al seu camp i el nom, al títol que era buit", aturat && (await p.inputValue("#campo-mapa")) === CURT && (await p.inputValue("#f-titulo")) === "Fondeta", (await p.inputValue("#campo-mapa")) + " / " + (await p.inputValue("#f-titulo")));
  ok("la pista de l'enllaç curt parla també del codi plus", (await p.textContent("[data-pista='sin-punto']")).includes("enganxa el seu codi plus"));
  await p.fill("#campo-mapa", "");
  await p.fill("#campo-mapa", "Un altre nom " + CURT);
  ok("si la fitxa ja té títol, el nom enganxat no el trepitja", (await p.inputValue("#f-titulo")) === "Fondeta" && (await p.inputValue("#campo-mapa")) === CURT);
  await p.fill("#f-titulo", "");
  await p.fill("#campo-mapa", "");
  await p.fill("#campo-mapa", "Fondeta: " + CURT);
  ok("també quan arriba tot en una línia (teclats que enganxen sense avisar)", (await p.inputValue("#f-titulo")) === "Fondeta" && (await p.inputValue("#campo-mapa")) === CURT, await p.inputValue("#f-titulo"));
  ok("només l'enllaç, sense nom: el pegat segueix el seu curs", (await enganxa(CURT)) === false);

  /* --- el nom no hi és: prova sense el nom i ensenya el que surt --- */
  await p.fill("#campo-ciudad", "Barcelona");
  let des = vist.cerques.length;
  await p.click("[data-accion='buscar-nombre']");
  await p.waitForSelector(".mapa-resultados button", { timeout: 20000 });
  ok("«Fondeta, Barcelona» no surt: cerca tot seguit només «Barcelona»", JSON.stringify(qs(des)) === JSON.stringify(["Fondeta, Barcelona", "Barcelona"]), JSON.stringify(qs(des)));
  ok("sense cap punt marcat abans, no es dona preferència a cap zona", vist.cerques[des].searchParams.get("viewbox") === null);
  ok("ho explica: el nom no hi és i això és el que surt amb la resta", (await avis()).includes("No trobo «Fondeta» en aquest mapa") && (await avis()).includes("amb «Barcelona»") && (await p.getAttribute("[data-aviso-mapa]", "data-aviso-mapa")) === "bien", await avis());
  await p.locator("[data-campo='punto']").scrollIntoViewIfNeeded();
  await c.captura(p, "dificil-" + nom + "-01-sense-nom");
  ok("sense desbordaments amb l'avís i els resultats", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.waitForSelector(".hoja .mapa[data-mapa='listo']", { timeout: 15000 });
  await p.click(".mapa-resultados li:first-child button");
  await esperaAvis("He portat el mapa a Barcelona");
  ok("triar la població hi porta el mapa però no posa cap punt (no seria el del lloc)", !(await punt()) && (await centre(41.3925, 2.1404, 0.02)) && (await p.evaluate(() => MR.mapa.ultimo.getZoom() >= 10)) && (await p.locator(".mapa-resultados").count()) === 0,
    JSON.stringify(await p.evaluate(() => ({ c: MR.mapa.ultimo.getCenter(), z: MR.mapa.ultimo.getZoom() }))));
  /* amb l'adreça escrita, el segon intent és l'adreça i la ciutat */
  await p.fill("#campo-direccion", "Carrer de Mostra, 12");
  await p.fill("#campo-punto-buscar", "Fondeta, Carrer de Mostra, 12, Barcelona");
  des = vist.cerques.length;
  await p.click("[data-accion='buscar-mapa']");
  await p.waitForSelector(".mapa-resultados button", { timeout: 20000 });
  ok("amb adreça: després del text sencer prova «adreça, ciutat»", JSON.stringify(qs(des)) === JSON.stringify(["Fondeta, Carrer de Mostra, 12, Barcelona", "Carrer de Mostra, 12, Barcelona"]), JSON.stringify(qs(des)));
  ok("ara que el mapa mira una zona, la cerca li dona preferència", (() => { const v = (vist.cerques[des].searchParams.get("viewbox") || "").split(",").map(Number); return v.length === 4 && v[0] < 2.14 && v[2] > 2.14 && v[1] > 41.39 && v[3] < 41.39 && vist.cerques[des].searchParams.get("bounded") === null; })(), vist.cerques[des].searchParams.get("viewbox"));
  ok("la preferència és per al text sencer (el nom); el retall, que ja diu el carrer i la ciutat, es busca sense", vist.cerques[des + 1].searchParams.get("viewbox") === null, vist.cerques[des + 1].searchParams.get("viewbox"));
  await p.click(".mapa-resultados li:first-child button");
  await p.waitForSelector(".hoja .mapa-pin");
  await p.waitForTimeout(500);
  ok("un resultat amb número de carrer sí que posa el punt", (await centre(41.3912, 2.1649)) && (await avis()).includes("Punt posat"), await avis());
  await p.click("[data-accion='quitar-punto']");
  await p.waitForFunction(() => !document.querySelector(".hoja .mapa-pin"));
  /* res de res: tres intents i un missatge que diu què més es pot fer */
  await p.fill("#campo-punto-buscar", "Fondeta, Carrer inexistent, Enlloc");
  des = vist.cerques.length;
  await p.click("[data-accion='buscar-mapa']");
  await p.waitForSelector("[data-aviso-mapa='error']", { timeout: 20000 });
  ok("si cap intent troba res: tres consultes com a molt i ho diu", qs(des).length === 3 && qs(des)[2] === "Enlloc" && (await avis()).includes("No he trobat res amb aquest text") && (await avis()).includes("codi plus"), JSON.stringify(qs(des)) + " " + (await avis()));

  /* --- el codi plus de Google Maps --- */
  des = vist.cerques.length;
  await p.fill("#campo-punto-buscar", "8FVC9G8F+6X");
  await p.click("[data-accion='buscar-mapa']");
  await esperaAvis("Punt posat amb el codi plus");
  await p.waitForTimeout(500);
  ok("un codi plus sencer posa el punt sense consultar res", (await centre(47.365562, 8.524813)) && vist.cerques.length === des && (await punt()));
  await p.click("[data-accion='quitar-punto']");
  await p.waitForFunction(() => !document.querySelector(".hoja .mapa-pin"));
  await p.fill("#campo-mapa", "");
  await p.fill("#campo-mapa", "C53F+CR Barcelona");
  await esperaAvis("Punt posat amb el codi plus");
  await p.waitForTimeout(500);
  const curt = await p.evaluate(() => MR.store && document.querySelector("#campo-mapa").value);
  ok("un codi curt amb la població, enganxat al camp de l'enllaç: una consulta per situar-lo i el camp queda buit", JSON.stringify(qs(des)) === JSON.stringify(["Barcelona"]) && curt === "" && (await p.inputValue("#campo-punto-buscar")) === "C53F+CR Barcelona"
    && (await p.locator("[data-campo='punto'] .error-campo").count()) === 0 && await p.evaluate(() => { const ce = MR.mapa.ultimo.getCenter(); return Math.abs(ce.lat - 41.3828939) < 0.5 && Math.abs(ce.lng - 2.1774322) < 0.5; }),
    JSON.stringify(qs(des)) + " / " + curt + " / " + JSON.stringify(await p.evaluate(() => MR.mapa.ultimo.getCenter())));
  ok("i cau a la casella d'aquell codi més propera a la població", (await centre(41.4035625, 2.1745625, 2e-5)), JSON.stringify(await p.evaluate(() => MR.mapa.ultimo.getCenter())));
  await p.click("[data-accion='quitar-punto']");
  await p.waitForFunction(() => !document.querySelector(".hoja .mapa-pin"));
  des = vist.cerques.length;
  await p.fill("#campo-punto-buscar", "9G8F+6X Zúric");
  await p.click("[data-accion='buscar-mapa']");
  await esperaAvis("Punt posat amb el codi plus");
  await p.waitForTimeout(500);
  ok("un codi curt d'una altra població va allà, no a prop d'on mirava el mapa", (await centre(47.365562, 8.524813)) && JSON.stringify(qs(des)) === JSON.stringify(["Zúric"]), JSON.stringify(await p.evaluate(() => MR.mapa.ultimo.getCenter())));
  ok("la població d'un codi plus es busca sense preferència per la zona del mapa (sortiria un carrer d'aquí amb aquell nom)", vist.cerques[des].searchParams.get("viewbox") === null, vist.cerques[des].searchParams.get("viewbox"));
  des = vist.cerques.length;
  await p.fill("#campo-punto-buscar", "9G8F+6X Enlloc");
  await p.click("[data-accion='buscar-mapa']");
  await p.waitForSelector("[data-aviso-mapa='error']", { timeout: 20000 });
  ok("si no es troba la població del codi: ho diu i el punt no es mou", (await avis()).includes("No he trobat «Enlloc» per situar el codi plus") && (await centre(47.365562, 8.524813)));
  await p.fill("#campo-punto-buscar", "9G8F+7X");
  des = vist.cerques.length;
  await p.click("[data-accion='buscar-mapa']");
  await esperaAvis("comptant des de la zona que ensenya el mapa");
  await p.waitForTimeout(500);
  ok("un codi curt sense població compta des de la zona del mapa i demana que es comprovi", vist.cerques.length === des && await p.evaluate(() => { const ce = MR.mapa.ultimo.getCenter(), q = MR.puntoDeCodigoPlus("8FVC9G8F+7X"); return Math.abs(ce.lat - q.lat) < 2e-5 && Math.abs(ce.lng - q.lng) < 2e-5; }));
  await p.fill("#campo-punto-buscar", "XXXXXXXX+XX");
  await p.click("[data-accion='buscar-mapa']");
  await p.waitForSelector("[data-aviso-mapa='error']", { timeout: 20000 });
  ok("un codi que no és de cap lloc: s'avisa i el punt es queda on era", (await avis()).includes("no correspon a cap lloc") && await p.evaluate(() => { const ce = MR.mapa.ultimo.getCenter(), q = MR.puntoDeCodigoPlus("8FVC9G8F+7X"); return Math.abs(ce.lat - q.lat) < 2e-5; }));
  await p.locator("[data-campo='punto']").scrollIntoViewIfNeeded();
  await c.captura(p, "dificil-" + nom + "-02-codi-plus");
  await p.click("[data-guardar]"); await tancat(p);
  const f = await fitxa(p, "Fondeta");
  ok("es desa amb l'enllaç... buit, la ciutat i el punt del codi plus", f && f.det.mapa === undefined && f.det.ciudad === "Barcelona" && f.det.punto && Math.abs(f.det.punto.lat - 47.3656875) < 2e-4, JSON.stringify(f && f.det));
  /* una fitxa nova, amb el mapa encara tancat: l'últim punt marcat (Zúric) no serveix per endevinar un codi curt */
  await afegir(); await p.fill("#f-titulo", "Sense població"); await obrirDetalls();
  des = vist.cerques.length;
  await p.fill("#campo-mapa", "C53F+CR");
  await p.keyboard.press("Enter");
  await p.waitForSelector("[data-aviso-mapa='error']", { timeout: 20000 });
  ok("un codi curt sense població i amb el mapa tancat: demana la població i no posa cap punt (no compta des de l'últim lloc marcat)",
    (await avis()).includes("li falta la població") && !(await punt()) && vist.cerques.length === des && (await p.inputValue("#campo-mapa")) === "", await avis());
  await quiet(p);
  const falten = await p.evaluate(() => Array.from(MR.faltan));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 8).join(" | "));
  ok("res demanat a cap altre lloc que OpenStreetMap", vist.altres.length === 0, vist.altres.join(" "));
  ok("sense errors a la consola", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).slice(0, 4).join(" || "));
  await D.ctx.close();
}

/* Escriure el nom del lloc, triar-lo i tenir-ho tot posat: el punt, la ciutat, l'adreça i la cuina. */
const FOTO = (o) => ({ type: "Feature", geometry: { type: "Point", coordinates: o.c }, properties: Object.assign({ osm_type: "N", osm_key: "amenity", osm_value: "restaurant", country: "Espanya", countrycode: "ES" }, o.p) });
async function pelNom(navegador, nom, mida, opcions) {
  console.log("\n== mapa · pel nom · " + nom);
  await c.netejar(); await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions || {}), p = D.pagina, vist = await simular(D.ctx);
  vist.llocs = [FOTO({ c: [2.17, 41.38], p: { osm_id: 11, name: "Can Pep", street: "Carrer de Prova", housenumber: "7", city: "Barcelona" } }),
    FOTO({ c: [2.82, 41.98], p: { osm_id: 12, name: "Can Pepet", osm_value: "bar", city: "Girona" } }), FOTO({ c: [2.35, 48.85], p: { osm_id: 13, name: "Can Pep Paris", city: "Paris", country: "França", countrycode: "FR" } }),
    { type: "Feature", geometry: null, properties: { name: "Trencat" } }];
  vist.cuina = "tapas;seafood";
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(() => { MR.faltan = new Set(); MR.local.guardar("ultimo-punto", { lat: 41.38765, lng: 2.17012 }); location.hash = "sitios-de-comer"; });
  const nou = async () => { await p.evaluate(() => { const b = Array.from(document.querySelectorAll(".nav-mas, .lateral .boton")).find((x) => x.offsetWidth); b.click(); }); await p.waitForSelector("#f-titulo"); await p.click("[data-cat='comer']"); };
  await nou();
  await p.click("#f-titulo"); await p.keyboard.type("can p", { delay: 20 });
  await p.waitForSelector("[data-sug]");
  const files = (await p.locator("[data-sug]").allInnerTexts()).map(net);
  ok("en escriure el nom surten els llocs, amb l'adreça i la ciutat", files.join(" | ") === "Can Pep Carrer de Prova, 7 · Barcelona | Can Pepet Girona | Can Pep Paris Paris · França", files.join(" | "));
  const q = vist.fotons[0].searchParams;
  ok("s'envia el text i la zona, a un quilòmetre, no el lloc exacte; i només es demanen llocs per menjar", q.get("q") === "can p" && q.get("lat") === "41.39" && q.get("lon") === "2.17" && q.getAll("osm_tag").includes("amenity:restaurant") && q.getAll("osm_tag").every((x) => x.startsWith("amenity:")), vist.fotons[0].search);
  await c.captura(p, "mapa-" + nom + "-40-pel-nom");
  await p.click("[data-sug='osm:N11']");
  if (!(await p.evaluate(() => document.querySelector("details.plegable").open))) await p.click("details.plegable > summary");
  await p.waitForSelector(".hoja .mapa[data-mapa='listo'] .mapa-pin", { timeout: 15000 });
  await p.waitForTimeout(400);
  ok("en triar-lo, el mapa s'obre sol al lloc, amb el punt posat", await p.evaluate(() => { const x = MR.mapa.ultimo.getCenter(); return Math.abs(x.lat - 41.38) < 1e-4 && Math.abs(x.lng - 2.17) < 1e-4 && MR.mapa.ultimo.getZoom() >= 16; }));
  ok("i la ciutat i l'adreça", (await p.inputValue("#campo-ciudad")) === "Barcelona" && (await p.inputValue("#campo-direccion")) === "Carrer de Prova, 7");
  await p.waitForFunction(() => /Tap/.test(Array.from(document.querySelectorAll(".opcion[aria-pressed='true']")).map((x) => x.textContent).join())).catch(() => {});
  ok("el tipus de cuina, el que diu OpenStreetMap", /Tapes|Tapas/.test((await p.locator(".opcion[aria-pressed='true']").allInnerTexts()).join()) && vist.fitxes.join() === "N11", vist.fitxes.join());
  await p.locator("[data-campo='punto']").scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
  await c.captura(p, "mapa-" + nom + "-41-triat");
  await p.click("[data-guardar]"); await tancat(p); await quiet(p);
  const f = await fitxa(p, "Can Pep");
  ok("es desa com sempre: punt, ciutat, adreça i cuina", !!f && f.det.punto.lat === 41.38 && f.det.ciudad === "Barcelona" && f.det.cocina.join() === "Tapas,Marisco", JSON.stringify(f && f.det));
  await nou(); await p.click("#f-titulo"); await p.keyboard.type("can pep", { delay: 15 }); await p.waitForSelector("[data-sug='osm:N11']");
  ok("si ja el tens, ho diu", (await p.locator("[data-sug='osm:N11'] [data-ya]").count()) === 1);
  /* si el cercador que suggereix no contesta, un botó pregunta a l'altre (que no admet una pregunta per lletra) */
  await quiet(p); await p.fill("#f-titulo", "");
  vist.fotoCau = true; const abans = vist.cerques.length;
  await p.click("#f-titulo"); await p.keyboard.type("casa exemple", { delay: 15 });
  await p.waitForSelector("[data-accion='buscar-sitio']");
  ok("si no contesta, surt un botó per buscar-lo al mapa, i no s'ha preguntat sol", vist.cerques.length === abans);
  await c.captura(p, "mapa-" + nom + "-42-no-contesta");
  await p.click("[data-accion='buscar-sitio']"); await p.waitForSelector("[data-sug]");
  const q2 = vist.cerques[vist.cerques.length - 1].searchParams;
  ok("en prémer-lo, una sola pregunta, i surten els llocs per triar", vist.cerques.length === abans + 1 && q2.get("q") === "casa exemple" && (await p.locator("[data-sug]").count()) > 0);
  await p.waitForTimeout(3600);
  ok("i la llista no se'n va quan l'altre es torna a provar", (await p.locator("[data-sug]").count()) > 0);
  await p.click("[data-sug]"); await p.waitForTimeout(500);
  ok("en triar-ne un, també queden el punt i la ciutat", (await p.locator(".hoja .mapa .mapa-pin").count()) === 1 && (await p.inputValue("#campo-ciudad")).length > 0);
  /* un viatge: el títol ja diu on és, i no cal escriure-ho tres cops */
  await quiet(p); vist.fotoCau = false; vist.nom = "Londres";
  await p.click(".cat-opcion.c8"); await p.fill("#f-titulo", "");
  const abansF = vist.fotons.length;
  const lloc = (n, id, mes) => ({ geometry: { coordinates: [0, 51] }, properties: Object.assign({ name: n, osm_type: "R", osm_id: id, osm_key: "place", osm_value: "city", type: "city", countrycode: "GB", country: "United Kingdom" }, mes) });
  vist.llocs = [lloc("London", 90, { state: "England" }), lloc("London Fields", 91, { osm_value: "suburb", type: "district" })];
  await p.click("#f-titulo"); await p.keyboard.type("Londres", { delay: 15 });
  await p.waitForSelector("[data-sug='osm:R90']", { timeout: 25000 });
  const viatge = await p.$$eval("[data-sug]", (l) => l.map((x) => x.innerText.replace(/\s+/g, " ").trim()).join(" | "));
  ok("en un viatge surt la ciutat amb el seu país, i cap barri", /London England · (Regne Unit|Reino Unido)/.test(viatge) && !viatge.includes("Fields"), viatge);
  ok("i no s'envia per quina zona cau l'últim punt", vist.fotons.slice(abansF).every((u) => !u.searchParams.has("lat")));
  await c.captura(p, "mapa-" + nom + "-43-viatge");
  await p.click("[data-sug='osm:R90']"); await p.waitForFunction(() => document.querySelector("#f-titulo").value === "Londres", null, { timeout: 8000 }).catch(() => {});
  ok("en triar-la queden el títol en el teu idioma, la destinació i el país", (await p.inputValue("#f-titulo")) === "Londres" && (await p.inputValue("#campo-destino")) === "Londres" && /Regne Unit|Reino Unido/.test(await p.inputValue("#campo-pais")),
    [await p.inputValue("#f-titulo"), await p.inputValue("#campo-destino"), await p.inputValue("#campo-pais")].join(" / "));
  await quiet(p); vist.llocs = []; await p.fill("#f-titulo", ""); await p.click("#f-titulo"); await p.keyboard.type("Japo", { delay: 15 });
  await p.waitForSelector("[data-sug='pais:japo'], [data-sug='pais:japon']");
  await p.click("[data-sug^='pais:japo']"); await p.waitForTimeout(300);
  ok("un país només omple el país, i en treu la destinació d'abans", /^Jap[oó]n?$/.test(await p.inputValue("#campo-pais")) && (await p.inputValue("#campo-destino")) === "", [await p.inputValue("#campo-pais"), await p.inputValue("#campo-destino")].join(" / "));
  const falten = await p.evaluate(() => Array.from(MR.faltan));
  ok("cap text sense traduir, cap error i res demanat a ningú més", falten.length === 0 && vist.altres.length === 0 && D.errors.filter(filtreErrors).length === 0, falten.join() + vist.altres.join() + D.errors.filter(filtreErrors).join());
  ok("sense desbordaments", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await D.ctx.close();
}

/* En castellà i en mode fosc, per veure els textos i els colors. */
async function foscICastella(navegador) {
  console.log("\n== mapa · castellà i mode fosc");
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, c.MOBIL, { tema: "dark", idioma: "es" });
  const p = D.pagina;
  const vist = await simular(D.ctx);
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.click(".nav-mas"); await p.waitForSelector("#f-titulo");
  await p.click(".cat-opcion.c7");
  await p.fill("#f-titulo", "Casa Ejemplo");
  if (!(await p.evaluate(() => document.querySelector("details.plegable").open))) await p.click("details.plegable > summary");
  ok("en castellà: «Ubicación», «O pega su enlace de Google Maps» i «Buscarlo en el mapa»", (await p.textContent("[data-campo='punto'] > legend")) === "Ubicación" && (await p.getAttribute("#campo-mapa", "placeholder")) === "O pega su enlace de Google Maps"
    && (await p.textContent("[data-accion='abrir-mapa']")).includes("Buscarlo en el mapa") && (await p.textContent("[data-campo='punto']")).includes("También valen"));
  await p.fill("#campo-mapa", CURT);
  await p.waitForSelector("[data-pista='sin-punto']");
  ok("la pista de l'enllaç curt, en castellà", (await p.textContent("[data-pista='sin-punto']")).includes("Los enlaces cortos no llevan dentro dónde está") && (await p.textContent("[data-accion='buscar-nombre']")).includes("Buscarlo por el nombre"));
  await p.locator("[data-campo='punto']").scrollIntoViewIfNeeded();
  await c.captura(p, "mapa-mobil-fosc-00-enllac-curt");
  await p.click("[data-accion='buscar-nombre']");
  await p.waitForSelector(".mapa-resultados button", { timeout: 15000 });
  ok("la consulta es fa en castellà", vist.cerques[0].searchParams.get("accept-language") === "es" && vist.cerques[0].searchParams.get("q") === "Casa Ejemplo");
  await p.click(".mapa-resultados li:first-child button");
  await p.waitForSelector(".hoja .mapa-pin");
  await p.waitForTimeout(700);
  await p.locator("[data-campo='punto']").scrollIntoViewIfNeeded();
  await c.captura(p, "mapa-mobil-fosc-01-formulari");
  ok("mode fosc: sense desbordaments ni errors", (await c.desbordaments(p)).length === 0 && D.errors.filter(filtreErrors).length === 0, D.errors.slice(0, 3).join(" || "));
  await p.click("[data-guardar]"); await tancat(p);
  await p.evaluate(() => { location.hash = "sitios-de-comer"; });
  await p.click(".tarjeta[aria-label^='Casa Ejemplo']");
  await p.waitForSelector("[data-bloque='mapa'] .mapa[data-mapa='listo'] .mapa-pin");
  await p.waitForTimeout(500);
  await p.locator("[data-bloque='mapa']").scrollIntoViewIfNeeded();
  await c.captura(p, "mapa-mobil-fosc-02-fitxa");
  ok("fitxa en castellà: el botó obre l'enllaç desat", (await p.textContent("[data-bloque='mapa']")).includes("Abrir en Google Maps") && (await p.getAttribute("[data-bloque='mapa'] a.boton", "href")) === CURT);
  await D.ctx.close();
}

(async () => {
  const navegador = await c.chromium.launch();
  if (c.part(1)) { await perEnllac(navegador, "mobil", c.MOBIL); await recorregut(navegador, "mobil", c.MOBIL); await cercaDificil(navegador, "mobil", c.MOBIL); await pelNom(navegador, "mobil", c.MOBIL); }
  if (c.part(2)) { await perEnllac(navegador, "ordinador", c.ORDINADOR); await recorregut(navegador, "ordinador", c.ORDINADOR); await cercaDificil(navegador, "ordinador", c.ORDINADOR); await pelNom(navegador, "ordinador", c.ORDINADOR, { tema: "dark" }); await foscICastella(navegador); }
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
