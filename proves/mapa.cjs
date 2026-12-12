/* El mapa dels llocs per menjar: marcar el punt cercant, amb la ubicació o tocant el mapa, i veure'l a la fitxa.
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
  const vist = { tesseles: 0, cerques: [], inversos: [], altres: [], mode: "be", dibuix: "be" };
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
      vist.cerques.push(u);
      if (vist.mode === "falla") return ruta.abort("internetdisconnected");
      return ruta.fulfill({ status: 200, contentType: "application/json", headers: cap, body: JSON.stringify(vist.mode === "res" ? [] : TROBATS) });
    }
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
  ok("el camp «Punt al mapa» hi és, tancat, amb un botó", (await p.textContent("[data-campo='punto']")).includes("Punt al mapa") && (await p.locator("[data-accion='abrir-mapa']").count()) === 1 && (await p.locator(".hoja .mapa").count()) === 0);
  ok("fins llavors no es carrega la biblioteca ni es demana res a fora", (await p.evaluate(() => typeof window.L)) === "undefined" && vist.tesseles === 0 && vist.cerques.length === 0);
  await p.click("[data-accion='abrir-mapa']");
  await p.waitForSelector(".hoja .mapa[data-mapa='listo']", { timeout: 15000 });
  await p.waitForFunction(() => document.querySelectorAll(".hoja .mapa img.leaflet-tile-loaded").length > 0, null, { timeout: 15000 });
  ok("en obrir-lo, el mapa es dibuixa amb les tessel·les d'OpenStreetMap", vist.tesseles > 0 && (await p.evaluate(() => !!(window.L && MR.mapa.ultimo))));
  ok("amb el crèdit d'OpenStreetMap a la vista", (await p.locator(".hoja .mapa a[href='https://www.openstreetmap.org/copyright']").count()) === 1 && (await p.textContent(".hoja .mapa .leaflet-control-attribution")).includes("OpenStreetMap"));
  ok("sense punt encara: ho diu i no hi ha marcador", (await p.textContent("[data-campo='punto']")).includes("Encara no hi ha cap punt") && (await p.locator(".hoja .mapa-pin").count()) === 0 && (await p.locator("[data-accion='quitar-punto']").count()) === 0);
  ok("el cercador proposa el títol", (await p.inputValue("#campo-punto-buscar")) === "Can Prova");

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
  await p.click(".mapa-resultados li:first-child button");
  await p.waitForSelector(".hoja .mapa-pin");
  await p.waitForTimeout(600);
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
  ok("el botó obre Google Maps en aquell punt", href === "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(f.det.punto.lat + "," + f.det.punto.lng) && (await p.textContent("[data-bloque='mapa']")).includes("Obre el punt que vas marcar al mapa"), href);
  ok("el punt no surt repetit a la llista de dades", (await p.locator("[data-dato='punto']").count()) === 0 && (await p.locator("[data-dato='ciudad']").count()) === 1);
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
  ok("l'ajuda de l'enllaç diu que és opcional", (await p.textContent(".hoja")).includes("Opcional. Si enganxes l'enllaç de Compartir de Google Maps"));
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
  href = await p.getAttribute("[data-bloque='mapa'] a.boton", "href");
  ok("sense punt, la fitxa torna a cercar per nom i ciutat i no ensenya mapa", (await p.locator("[data-bloque='mapa'] .mapa").count()) === 0 && decodeURIComponent(href.split("query=")[1]) === "Can Prova, Carrer de Prova, 5, Barcelona" && (await p.textContent("[data-bloque='mapa']")).includes("marca'l al mapa"), href);
  await p.click(".hoja-cab button[aria-label='Tanca']");

  /* --- la ubicació del mòbil --- */
  await afegir();
  await p.click(".cat-opcion.c7");
  await p.fill("#f-titulo", "Bar d'aquí");
  await obrirDetalls();
  await p.click("[data-accion='abrir-mapa']");
  await p.waitForSelector(".hoja .mapa[data-mapa='listo']");
  ok("el mapa comença a prop de l'últim punt que vas marcar", await p.evaluate(() => { const ce = MR.mapa.ultimo.getCenter(); return Math.abs(ce.lat - 41.38) < 0.05 && Math.abs(ce.lng - 2.17) < 0.05 && MR.mapa.ultimo.getZoom() === 13; }));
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
  await p.click(".dialogo .boton.peligro");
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
  ok("consultes al cercador comptades: 4 cerques i 1 adreça", vist.cerques.length === 4 && vist.inversos.length === 1, vist.cerques.length + " / " + vist.inversos.length);
  ok("sense errors a la consola", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).slice(0, 4).join(" || "));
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
  ok("en castellà: «Punto en el mapa» i «Marcar en el mapa»", (await p.textContent("[data-campo='punto']")).includes("Punto en el mapa") && (await p.textContent("[data-accion='abrir-mapa']")).includes("Marcar en el mapa"));
  await p.click("[data-accion='abrir-mapa']");
  await p.waitForSelector(".hoja .mapa[data-mapa='listo']");
  await p.click("[data-accion='buscar-mapa']");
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
  ok("fitxa en castellà: «Abre el punto que marcaste en el mapa.»", (await p.textContent("[data-bloque='mapa']")).includes("Abre el punto que marcaste en el mapa."));
  await D.ctx.close();
}

(async () => {
  const navegador = await c.chromium.launch();
  await recorregut(navegador, "mobil", c.MOBIL);
  await recorregut(navegador, "ordinador", c.ORDINADOR);
  await foscICastella(navegador);
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
