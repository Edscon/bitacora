/* Tots els llocs per menjar en un sol mapa: la tercera manera de veure la llista. OpenStreetMap és simulat i les dades,
   inventades. A mida de mòbil i d'ordinador, i en fosc i castellà. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";
const filtreErrors = (e) => !/Failed to load resource/.test(e);
const net = (s) => String(s || "").replace(/\s+/g, " ").trim();
const TESSELA = "<svg xmlns='http://www.w3.org/2000/svg' width='256' height='256'><rect width='256' height='256' fill='#e8e4d8'/><path d='M0 70H256M90 0V256M0 190L256 150' stroke='#fff' stroke-width='12'/></svg>";

async function recorregut(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  console.log("\n== llocs · " + nom + " " + mida.width + "x" + mida.height);
  await c.netejar();
  await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina, es = opcions.idioma === "es";
  p.setDefaultTimeout(8000);
  const CERCA = mida.width < 900 ? "#buscar-lista" : "#buscar-global";
  let tesseles = 0, talla = false;
  await D.ctx.route("https://tile.openstreetmap.org/**", (r) => { tesseles++; return talla ? r.abort("internetdisconnected") : r.fulfill({ status: 200, contentType: "image/svg+xml", headers: { "cache-control": "no-store" }, body: TESSELA }); });
  const anar = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(250); };
  const pins = () => p.evaluate(() => Array.from(document.querySelectorAll(".mapa.grande [data-sitio], .mapa.grande [data-juntos]")).flatMap((x) => x.dataset.juntos ? x.title.split(": ")[1].split(", ") : [x.title.split(" · ")[0]]).sort().join());   /* (els que es tapen surten junts) */
  /* el mapa es repinta un moment després de filtrar: s'espera el resultat, no un temps fix (si no arriba, la comprovació falla) */
  const esperaPins = async (quins) => { for (let i = 0; i < 40 && (await pins()) !== quins; i++) await p.waitForTimeout(100); await p.waitForTimeout(150); };
  /* tots els marcadors, dins del que es veu del mapa */
  const dins = () => p.evaluate(() => { const m = document.querySelector(".mapa.grande").getBoundingClientRect();
    return Array.from(document.querySelectorAll(".mapa.grande [data-sitio], .mapa.grande [data-juntos]")).every((x) => { const r = x.getBoundingClientRect(); return r.left >= m.left && r.right <= m.right && r.top >= m.top && r.bottom <= m.bottom; }); });
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU);
  await p.evaluate(() => { MR.faltan = new Set(); });
  await p.evaluate(async () => {
    const posa = (o) => MR.store.guardar(MR.prepararFicha(Object.assign(MR.fichaNueva(o.categoria || "comer"), o)));
    await posa({ titulo: "Bar U", nota: 8, det: { cocina: ["Tapas"], punto: { lat: 41.38, lng: 2.17 }, ciudad: "Barcelona" } });
    await posa({ titulo: "Bar Dos", nota: 6, det: { cocina: ["Ramen"], punto: { lat: 41.41, lng: 2.19 } } });
    await posa({ titulo: "Vull anar-hi", estado: "pendiente", det: { cocina: ["Tapas"], punto: { lat: 41.98, lng: 2.82 } } });
    await posa({ titulo: "Sense punt", det: { cocina: ["Tapas"], ciudad: "Girona" } });
    await posa({ titulo: "Una peli", categoria: "peliculas" });
  });
  await anar("peliculas"); await p.waitForSelector(".rejilla .tarjeta");
  ok("a les pel·lícules no hi ha la vista de mapa", (await p.locator("[data-vista='mapa']").count()) === 0);
  await anar("sitios-de-comer"); await p.waitForSelector(".rejilla .tarjeta");
  ok("als llocs per menjar, sí; i mentre no es tria no es demana res a OpenStreetMap", (await p.locator("[data-vista='mapa']").count()) === 1 && tesseles === 0 && !(await p.evaluate(() => !!window.L)));
  await p.click("[data-vista='mapa']");
  await p.waitForSelector(".mapa.grande[data-mapa='listo'] [data-sitio]"); await p.waitForTimeout(400);
  ok("un punt per cada lloc que en té", (await pins()) === "Bar Dos,Bar U,Vull anar-hi", await pins());
  ok("tots a la vista, sense haver de moure el mapa", await dins());
  ok("i ara sí que es veu el dibuix", tesseles > 0, String(tesseles));
  ok("els que es taparien surten en un sol punt amb quants són", (await p.locator("[data-juntos='2']").innerText()) === "2" && (await p.locator("[data-sitio]").count()) === 1);
  await c.captura(p, "llocs-" + nom + "-00-junts");
  await p.locator("[data-juntos='2']").click(); await p.waitForSelector("[data-sitio][title^='Bar U']");
  ok("i en tocar-lo el mapa s'hi acosta fins que se separen", (await p.locator("[data-juntos]").count()) === 0 && await p.evaluate(() => { const b = MR.mapa.deSitios.getBounds(); return b.contains([41.38, 2.17]) && b.contains([41.41, 2.19]); }));
  const colors = await p.evaluate(() => Array.from(document.querySelectorAll(".mapa.grande [data-sitio]")).map((x) => x.title + "=" + getComputedStyle(x).color));
  const color = (t) => (colors.find((x) => x.startsWith(t)) || "").split("=")[1];
  ok("un color per als visitats i un altre per als que vull anar", color("Bar U") === color("Bar Dos") && color("Bar U") !== color("Vull"), colors.join(" | "));
  const llegenda = net((await p.locator("[data-leyenda]").allInnerTexts()).join(" "));
  ok("la llegenda diu quin és quin i quants n'hi ha", llegenda === (es ? "Visitado 2 Quiero ir 1" : "Visitat 2 Hi vull anar 1"), llegenda);
  await p.waitForSelector("[data-accion='sin-punto'][data-sabidas='1']"); await p.evaluate(() => MR.quitarAvisos());
  const sense = net(await p.innerText("[data-accion='sin-punto']"));
  ok("el que no té punt ja s'ha buscat sol; com que no surt, es diu quants en falten", sense === (es ? "Faltan en el mapa (1)" : "Falten al mapa (1)"), sense);
  ok("sense desbordaments", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await c.captura(p, "llocs-" + nom + "-01-mapa");

  /* --- obrir una fitxa, amb el dit o el ratolí i amb el teclat --- */
  const centre = () => p.evaluate(() => { const x = MR.mapa.deSitios.getCenter(); return x.lat.toFixed(4) + "," + x.lng.toFixed(4) + "," + MR.mapa.deSitios.getZoom(); });
  await p.evaluate(() => MR.mapa.deSitios.setView([41.95, 2.8], 12, { animate: false })); await p.waitForTimeout(200);
  const abans = await centre();
  /* (amb la pàgina a dalt de tot i el ratolí de debò: abans, en prémer, la pàgina saltava i el clic es perdia) */
  await p.evaluate(() => { document.getElementById("principal").scrollTop = 0; });
  const lloc = await p.locator("[data-sitio][title^='Vull']").boundingBox();
  await p.mouse.move(lloc.x + 15, lloc.y + 14); await p.mouse.down();
  ok("en prémer un punt, la pàgina no salta", (await p.evaluate(() => document.getElementById("principal").scrollTop)) === 0);
  await p.mouse.up(); await p.waitForSelector(".hoja .ficha-cabeza");
  ok("tocar un punt obre la seva fitxa", (await p.textContent(".hoja .ficha-cabeza h3")) === "Vull anar-hi");
  await p.keyboard.press("Escape"); await p.waitForSelector(".hoja", { state: "detached" });
  ok("en tancar-la, el mapa és on era", (await centre()) === abans, abans + " / " + (await centre()));
  await p.focus("[data-sitio][title^='Vull']"); await p.keyboard.press("Enter"); await p.waitForSelector(".hoja .ficha-cabeza");
  ok("també amb el teclat", (await p.textContent(".hoja .ficha-cabeza h3")) === "Vull anar-hi");
  await p.keyboard.press("Escape"); await p.waitForSelector(".hoja", { state: "detached" });

  /* --- la cerca i els filtres de la llista valen també al mapa --- */
  if (await p.evaluate(() => innerWidth < 900)) {
    const caixa = await p.evaluate(() => { document.querySelector("#principal").scrollTo(0, 0); const r = document.querySelector(".mapa.grande").getBoundingClientRect(); return { baix: Math.round(r.bottom), nav: Math.round(document.querySelector(".nav-movil, .barra-movil, .nav-mas").getBoundingClientRect().top) }; });
    ok("al mòbil el mapa es veu sencer sense baixar, i la cuina surt amb els filtres", caixa.baix <= caixa.nav && !(await p.isVisible("[data-faceta-valor='Tapas']")), JSON.stringify(caixa));
    await p.click("[data-filtros]");
  }
  await p.click("[data-faceta-valor='Tapas']"); await esperaPins("Bar U,Vull anar-hi");
  ok("el filtre de cuina també filtra el mapa, que es torna a enquadrar", (await pins()) === "Bar U,Vull anar-hi" && await dins(), await pins());
  await p.fill(CERCA, "bar u"); await esperaPins("Bar U");
  ok("la cerca, també", (await pins()) === "Bar U" && await dins(), await pins());
  ok("un sol punt no s'acosta massa", (await p.evaluate(() => MR.mapa.deSitios.getZoom())) === 16);
  await p.fill(CERCA, "sense punt"); await p.waitForSelector(".mapa-sitios .vacio");
  ok("si cap dels que queden té punt, ho diu, sense repetir-ho", (await p.locator(".mapa.grande").count()) === 0 && (await p.locator("[data-accion='sin-punto']").count()) === 1 && net(await p.innerText(".mapa-sitios")) === (es ? "Este sitio aún no sale en el mapa Faltan en el mapa (1)" : "Aquest lloc encara no surt al mapa Falten al mapa (1)").replace(/^[^F]+/, (x) => x.toUpperCase()), await p.innerText(".mapa-sitios"));
  await p.click("[data-accion='sin-punto']"); await p.waitForSelector("[data-portadas='hoja']");
  ok("i d'allà es veu quin és", (await p.locator("[data-nada='1'] [data-corregir='Sense punt']").count()) === 1);
  await p.keyboard.press("Escape"); await p.waitForSelector(".hoja", { state: "detached" });
  await p.fill(CERCA, ""); await p.click("[data-faceta-valor='']");
  await p.waitForSelector(".mapa.grande[data-mapa='listo'] [data-sitio]");
  await esperaPins("Bar Dos,Bar U,Vull anar-hi");
  ok("en treure la cerca i el filtre, hi tornen a ser tots", (await pins()) === "Bar Dos,Bar U,Vull anar-hi", await pins());

  /* --- un canvi a la fitxa es veu al mapa sense moure'l --- */
  await p.evaluate(() => MR.mapa.deSitios.setView([41.95, 2.8], 12, { animate: false }));
  const c1 = await centre();
  await p.evaluate(async () => { const f = MR.clonar(MR.store.activas().find((x) => x.titulo === "Vull anar-hi")); f.estado = "terminado"; await MR.store.guardar(MR.prepararFicha(f)); });
  await p.waitForFunction(() => !document.querySelector(".mapa.grande .quiero"));
  ok("quan un lloc passa a visitat canvia de color i el mapa no es mou", (await centre()) === c1, c1 + " / " + (await centre()));

  await p.evaluate(() => { document.getElementById("principal").scrollTop = 0; });

  /* --- a tota la pantalla, i del món al portal --- */
  await p.click("[data-accion='ampliar-mapa']"); await p.waitForTimeout(250);
  const ple = () => p.evaluate(() => { const r = document.querySelector(".mapa.grande").getBoundingClientRect(); return r.left === 0 && r.top === 0 && r.width === innerWidth && r.height === innerHeight && document.elementFromPoint(innerWidth / 2, innerHeight - 40).closest(".mapa.grande") !== null; });
  ok("el mapa es pot veure a tota la pantalla, per damunt de tot", await ple());
  ok("va del món sencer al portal", await p.evaluate(() => MR.mapa.deSitios.getMinZoom() === 2 && MR.mapa.deSitios.getMaxZoom() === 21 && MR.mapa.deSitios.scrollWheelZoom.enabled()));
  await c.captura(p, "llocs-" + nom + "-03-pantalla");
  await p.keyboard.press("Escape"); await p.waitForTimeout(250);
  ok("Escape el torna al seu lloc", !(await ple()) && (await p.locator(".mapa.grande").count()) === 1);
  /* --- les zones --- */
  const zones = async () => (await p.locator("[data-zona]").allInnerTexts()).map(net).join("|");
  ok("una zona per cada lloc on en tens, amb quants", (await zones()) === (es ? "Todo" : "Tot") + "|Barcelona 2|Vull anar-hi 1", await zones());
  await p.click("[data-zona='Barcelona']"); await p.waitForTimeout(300);
  ok("prémer una zona hi porta el mapa", await p.evaluate(() => { const b = MR.mapa.deSitios.getBounds(); return b.contains([41.38, 2.17]) && b.contains([41.41, 2.19]) && !b.contains([41.98, 2.82]); }));
  /* dos al mateix portal: per molt que s'acosti no se separen, i surt la llista */
  await p.evaluate(() => MR.store.guardar(MR.prepararFicha(Object.assign(MR.fichaNueva("comer"), { id: "veina", titulo: "La del costat", estado: "pendiente", det: { ciudad: "Barcelona", punto: { lat: 41.38, lng: 2.17 } } }))));
  await p.waitForSelector("[data-juntos='2']"); await p.focus("[data-juntos='2']"); await p.keyboard.press("Enter"); await p.waitForSelector(".mapa-lista");
  ok("si són al mateix portal, surt la llista per triar", (await p.locator("[data-en-lista]").allInnerTexts()).map((x) => x.split(" · ")[0]).sort().join() === "Bar U,La del costat"); await c.captura(p, "llocs-" + nom + "-06-portal");
  await p.click("[data-en-lista='veina']"); await p.waitForSelector(".hoja .ficha-cabeza");
  ok("i d'allà s'obre la fitxa", (await p.textContent(".hoja .ficha-cabeza h3")) === "La del costat");
  await p.keyboard.press("Escape"); await p.waitForSelector(".hoja", { state: "detached" });
  await p.evaluate(() => MR.store.eliminar("veina")); await p.waitForSelector("[data-juntos]", { state: "detached" });
  await p.click("[data-zona='']"); await p.waitForTimeout(300);
  ok("i «Tot» els torna a ensenyar", await dins());
  await p.evaluate(async () => { MR.local.guardar("ultimo-punto", { lat: 41.39, lng: 2.18 }); await MR.store.guardar(MR.prepararFicha(Object.assign(MR.fichaNueva("comer"), { id: "lluny", titulo: "Lluny", det: { ciudad: "Roma", punto: { lat: 41.9, lng: 12.49 } } }))); });
  await p.click("[data-vista='rejilla']"); await p.click("[data-vista='mapa']"); await p.waitForSelector(".mapa.grande[data-mapa='listo'] [data-sitio]"); await p.waitForTimeout(400);
  ok("amb llocs molt lluny, comença per la zona on vas marcar l'últim", (await p.getAttribute("[data-zona='Barcelona']", "aria-pressed")) === "true" && await p.evaluate(() => MR.mapa.deSitios.getZoom() > 10));
  await c.captura(p, "llocs-" + nom + "-04-zones");
  await p.evaluate(() => MR.store.eliminar("lluny")); await esperaPins("Bar Dos,Bar U,Vull anar-hi");

  /* --- què tinc a prop --- */
  const d = await p.evaluate(() => [MR.distancia({ lat: 41.38, lng: 2.17 }, { lat: 41.98, lng: 2.82 }), MR.distancia({ lat: 1, lng: 1 }, { lat: 1, lng: 1 }), [0, 344, 994, 995, 1249, 9949, 9950, 85600].map(MR.fmtDistancia).join()]);
  ok("distàncies: de Barcelona a Girona, uns 86 km; i com s'escriuen", Math.abs(d[0] - 85800) < 1000 && d[1] === 0 && d[2] === "10 m,340 m,990 m,1 km,1,2 km,9,9 km,10 km,86 km", d.join(" "));
  ok("no es demana la ubicació fins que es prem el botó", (await p.locator(".mapa-yo").count()) === 0 && (await p.locator("[data-cerca]").count()) === 0);
  await p.click("[data-accion='cerca']"); await p.waitForSelector(".mapa-sitios [role='alert']");
  ok("sense permís ho diu i el mapa segueix igual", (await p.textContent(".mapa-sitios [role='alert']")).includes(es ? "No tengo permiso" : "No tinc permís") && (await pins()).split(",").length === 3);
  await D.ctx.grantPermissions(["geolocation"]); await D.ctx.setGeolocation({ latitude: 41.409, longitude: 2.189 });
  await p.click("[data-accion='cerca']"); await p.waitForSelector("[data-cerca] .fila"); await p.waitForTimeout(300);
  const files = await p.evaluate(() => Array.from(document.querySelectorAll("[data-cerca] .fila")).map((x) => x.querySelector(".fila-titulo").textContent + " " + x.querySelector(".distancia").textContent));
  ok("els llocs, del més proper al més llunyà, amb la distància", files.length === 3 && files[0] === "Bar Dos 140 m" && files[1] === "Bar U 3,6 km" && files[2].startsWith("Vull anar-hi 8"), files.join(" | "));
  ok("i on sóc surt al mapa, a la vista", await p.evaluate(() => { const m = document.querySelector(".mapa.grande").getBoundingClientRect(), r = document.querySelector(".mapa-yo").getBoundingClientRect(); return r.left >= m.left && r.right <= m.right && r.top >= m.top && r.bottom <= m.bottom; }));
  ok("la ubicació no es desa enlloc", await p.evaluate(() => !/41\.409/.test(JSON.stringify(Object.assign({}, localStorage)) + JSON.stringify(MR.store.activas()) + JSON.stringify(MR.store.estado.ajustes || {}))));
  ok("sense desbordaments amb la llista del que hi ha a prop", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.evaluate(() => document.querySelector("[data-cerca]").scrollIntoView({ block: "center" }));
  await c.captura(p, "llocs-" + nom + "-02-a-prop");
  await p.click("[data-cerca] .fila"); await p.waitForSelector(".hoja .ficha-cabeza");
  ok("prémer-ne un obre la fitxa", (await p.textContent(".hoja .ficha-cabeza h3")) === "Bar Dos");
  await p.keyboard.press("Escape"); await p.waitForSelector(".hoja", { state: "detached" });

  /* --- es recorda, i les altres llistes no canvien --- */
  await anar("peliculas"); ok("les altres categories segueixen amb portades", (await p.locator(".rejilla .tarjeta").count()) === 1);
  await p.reload(); await p.waitForFunction(() => window.MR && MR.store.estado.fase === "listo", null, { timeout: 20000 });
  await p.evaluate(() => { MR.faltan = new Set(); });
  talla = true;
  await anar("sitios-de-comer"); await p.waitForSelector(".mapa.grande[data-mapa='listo'] [data-sitio]");
  ok("en tornar a obrir la web, els llocs segueixen al mapa", (await p.getAttribute("[data-vista='mapa']", "aria-pressed")) === "true");
  await p.waitForSelector(".mapa.grande .mapa-nota.abajo");
  ok("sense connexió ho diu, i els punts hi són igual", (await pins()).split(",").length === 3);
  await p.click("[data-vista='tabla']");
  ok("i es pot tornar a la taula", (await p.locator(".tabla").count()) === 1 && (await p.locator(".mapa.grande").count()) === 0);
  /* el formulari: en acabar de menjar, primer el que s'acaba de viure; i si encara no s'hi ha anat, no es pregunta */
  await p.click(mida.width < 900 ? ".nav-mas" : ".pagina .boton.solo-ancho"); await p.waitForSelector("#f-titulo");
  await p.evaluate(() => { document.querySelector(".hoja details.plegable").open = true; }); await p.waitForSelector("#campo-pedido");
  const on = (s) => p.evaluate((x) => { const r = document.querySelector(x).getBoundingClientRect(); return { x: r.left, y: Math.round(r.top) }; }, s);
  const [ped, gas, ciu] = [await on("#campo-pedido"), await on("#campo-gasto"), await on("#campo-ciudad")];
  const hiTorno = await p.evaluate(() => Math.round(document.querySelector("#campo-gasto").closest(".campo").previousElementSibling.getBoundingClientRect().top - document.querySelector("#campo-gasto").closest(".campo").getBoundingClientRect().top));
  ok("què he demanat i què he gastat van abans que l'adreça", ped.y < ciu.y && gas.y < ciu.y, JSON.stringify([ped, gas, ciu]));
  if (mida.width < 900) ok("i al mòbil, si hi tornaria i el que he gastat comparteixen fila", hiTorno === 0, String(hiTorno));
  ok("sense desbordaments al formulari", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await c.captura(p, "llocs-" + nom + "-07-formulari");
  /* les notes per apartat: un botó si no en poses mai, i obertes si n'hi ha en aquesta categoria */
  const subs = () => p.locator("[id^='f-sub-']").count();
  ok("si no poses mai notes per apartat, són un sol botó", (await subs()) === 0 && (await p.locator("[data-accion='poner-subnotas']").count()) === 1);
  await p.locator("[data-accion='poner-subnotas']").scrollIntoViewIfNeeded(); await c.captura(p, "llocs-" + nom + "-08-apartats");
  await p.click("[data-accion='poner-subnotas']"); await p.waitForSelector("#f-sub-comida");
  ok("en prémer-lo surten totes, amb la primera a punt", (await p.locator("#f-sub-comida, #f-sub-servicio, #f-sub-ambiente, #f-sub-calidad_precio").count()) === 4 && (await p.locator("[data-accion='poner-subnotas']").count()) === 0
    && await p.waitForFunction(() => document.activeElement && document.activeElement.id === "f-sub-comida", null, { timeout: 3000 }).then(() => true, () => false));
  await p.click(".cat-opcion.c1"); await p.waitForSelector("#f-sub-jugabilidad");
  await p.click(".cat-opcion.c7"); await p.waitForSelector("#campo-pedido");
  await p.locator(".hoja .opcion", { hasText: es ? "Quiero ir" : "Hi vull anar" }).first().click(); await p.waitForSelector("#campo-pedido", { state: "detached" });
  ok("si encara hi vull anar, no pregunta què vaig demanar ni gastar, i l'adreça sí", (await p.locator("#campo-gasto").count()) === 0 && (await p.locator("#campo-ciudad").count()) === 1);
  await p.locator(".hoja .opcion", { hasText: es ? "Visitado" : "Visitat" }).first().click(); await p.fill("#campo-pedido", "Croquetes");
  await p.locator(".hoja .opcion", { hasText: es ? "Quiero ir" : "Hi vull anar" }).first().click(); await p.waitForSelector("#campo-gasto", { state: "detached" });
  ok("però el que ja hi havia escrit no s'amaga", (await p.inputValue("#campo-pedido")) === "Croquetes");
  await p.keyboard.press("Escape"); const surt = p.locator("[data-accion='descartar'], button", { hasText: /^(Descartar|Descarta)/ }); if (await surt.count()) await surt.first().click();
  await p.waitForSelector("#f-titulo", { state: "detached" });
  await p.evaluate(() => MR.store.guardar(MR.prepararFicha(Object.assign(MR.fichaNueva("comer"), { titulo: "Amb apartats", nota: 7, subnotas: { comida: 8 } }))));
  await p.click(mida.width < 900 ? ".nav-mas" : ".pagina .boton.solo-ancho"); await p.waitForSelector("#f-titulo"); await p.evaluate(() => { document.querySelector(".hoja details.plegable").open = true; });
  ok("si en poses en aquesta categoria, ja surten obertes", await p.waitForSelector("#f-sub-comida", { timeout: 3000 }).then(() => true, () => false));
  const falten = await p.evaluate(() => Array.from(MR.faltan));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 5).join(" | "));
  ok("sense errors a la consola", D.errors.filter(filtreErrors).length === 0, D.errors.filter(filtreErrors).slice(0, 4).join(" || "));
  await D.ctx.close();
}
/* Els que no tenen punt es busquen sols en obrir el mapa: què es posa sense preguntar, què es pregunta i què no es torna a demanar.
   Photon (que busca a ull) i Nominatim, simulats. */
async function sols(navegador, nom, mida, opcions) {
  opcions = opcions || {}; const es = opcions.idioma === "es";
  console.log("\n== llocs que es busquen sols · " + nom);
  await c.netejar(); await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina, E = { "access-control-allow-origin": "*" }, photon = [], mapa = [], st = { cau: false, espera: 0 };
  p.setDefaultTimeout(15000);
  const json = (r, x) => r.fulfill({ status: 200, contentType: "application/json", headers: E, body: JSON.stringify(x) });
  /* amb quina pregunta surt, nom, latitud, longitud, carrer, ciutat, què és */
  const PH = [[/^Clar\b/, "Clar", 41.4, 2.17, "Carrer Nou, 4", "Barcelona", "restaurant"], [/^Clar\b/, "Clar", 40.4, -3.7, "Calle Nueva, 9", "Madrid", "restaurant"], [/Dos Noms/, "Dos Noms", 41.41, 2.18, "Carrer Vell, 1", "Barcelona", "bar"],
    [/^Repetit/, "Repetit", 41.39, 2.16, "Carrer Alt, 2", "Barcelona", "cafe"], [/^Repetit/, "Repetit", 41.3901, 2.1601, "Carrer Alt, 2", "Barcelona", "cafe"], [/^Dues vegades/, "Dues vegades", 41.38, 2.15, "Carrer A, 1", "Barcelona", "bar"],
    [/^Dues vegades/, "Dues vegades", 41.42, 2.2, "Carrer B, 2", "Barcelona", "bar"], [/^Sense ciutat/, "Sense ciutat", 41.93, 2.25, "Plaça Major, 3", "Vic", "bar"], [/^No hi és/, "Una altra cosa", 41.4, 2.1, "Carrer C, 3", "Barcelona", "bar"],
    [/^Un altre/, "Un altre", 41.44, 2.19, "Carrer D, 4", "Barcelona", "bar"], [/^A poc a poc/, "A poc a poc", 41.45, 2.21, "Carrer E, 5", "Barcelona", "bar"]];
  const NO = [[/^Només al mapa/, "Només al mapa", 41.98, 2.82, "Carrer F, 6", "Girona", "restaurant"], [/^No hi és/, "Barcelona", 41.38, 2.17, "", "Barcelona", "city"], [/^Sense Photon/, "Sense Photon", 41.43, 2.17, "Carrer G, 7", "Barcelona", "pub"]];
  await D.ctx.route("https://tile.openstreetmap.org/**", (r) => r.fulfill({ status: 200, contentType: "image/svg+xml", body: TESSELA }));
  await D.ctx.route("https://photon.komoot.io/**", async (r) => {
    const u = new URL(r.request().url()).searchParams, q = u.get("q"); photon.push(q + (u.get("lat") ? " @" : "")); if (st.espera) await new Promise((f) => setTimeout(f, st.espera));
    if (st.cau) return r.fulfill({ status: 500, headers: E, body: "" });
    json(r, { features: PH.filter((x) => x[0].test(q)).map((x, i) => ({ geometry: { coordinates: [x[3], x[2]] }, properties: { name: x[1], street: x[4].split(", ")[0], housenumber: x[4].split(", ")[1], city: x[5], osm_value: x[6], osm_type: "N", osm_id: PH.indexOf(x) + 1 } })) });
  });
  await D.ctx.route("https://nominatim.openstreetmap.org/**", (r) => {
    const u = new URL(r.request().url()), q = u.searchParams.get("q"); mapa.push(q || u.pathname);
    if (u.pathname === "/lookup") return json(r, u.searchParams.get("osm_ids") === "N1" ? [{ extratags: { cuisine: "italian" } }] : []);
    if (u.pathname === "/reverse") return json(r, { lat: "41.981", lon: "2.821", name: "", type: "house", display_name: "Carrer H, 8, Girona", address: { road: "Carrer H", house_number: "8", city: "Girona" } });
    json(r, NO.filter((x) => x[0].test(q)).map((x) => ({ osm_type: "node", osm_id: 90 + NO.indexOf(x), lat: String(x[2]), lon: String(x[3]), name: x[1], type: x[6], display_name: x[1] + ", " + x[4] + ", " + x[5], address: { road: x[4].split(", ")[0], house_number: x[4].split(", ")[1], city: x[5] } })));
  });
  const una = (t) => p.evaluate((x) => { const f = MR.store.activas().find((y) => y.titulo === x); return f ? { d: f.det, s: f.sug || null, n: f.nota, m: f.modificado } : null; }, t);
  const posa = (l) => p.evaluate((x) => MR.store.guardarVarias(x.map(([titulo, det]) => MR.prepararFicha(Object.assign(MR.fichaNueva("comer"), { titulo, nota: 8, det: det || {} })))), l);
  const acabat = async () => { await p.waitForFunction(() => !document.querySelector("[data-buscando]") && document.querySelector("[data-aviso-accion]")); return net(await p.locator(".aviso").last().innerText()); };
  const avisNet = () => p.evaluate(() => MR.quitarAvisos()), pins = () => p.evaluate(() => [...document.querySelectorAll(".mapa.grande [data-sitio]")].length + [...document.querySelectorAll(".mapa.grande [data-juntos]")].reduce((n, x) => n + Number(x.dataset.juntos), 0));
  const centre = () => p.evaluate(() => { const x = MR.mapa.deSitios.getCenter(); return x.lat.toFixed(3) + "," + x.lng.toFixed(3) + "," + MR.mapa.deSitios.getZoom(); });
  await p.goto(c.WEB); await c.entrar(p, "anna@example.com", CLAU); await p.evaluate(() => { MR.faltan = new Set(); MR.mapa.PAUSA = 40; });
  await posa([["Clar", { ciudad: "Barcelona" }], ["Restaurant Dos Noms", { ciudad: "Barcelona" }], ["Repetit", { ciudad: "Barcelona" }], ["Només al mapa", { ciudad: "Girona" }], ["Té enllaç", { mapa: "https://www.google.com/maps/place/X/@41.98,2.82,17z/data=!3d41.981!4d2.821" }],
    ["Dues vegades", { ciudad: "Barcelona" }], ["Sense ciutat"], ["No hi és", { ciudad: "Barcelona" }]]);

  /* el mapa surt de seguida, i s'omple sol */
  await p.evaluate(() => { location.hash = "sitios-de-comer"; }); await p.waitForSelector(".rejilla .tarjeta"); await p.waitForTimeout(500);
  ok("sense obrir el mapa no es pregunta res", photon.length + mapa.length === 0);
  st.espera = 250; await p.click("[data-vista='mapa']"); await p.waitForSelector(".mapa.grande[data-mapa='listo'] [data-buscando]");
  ok("encara que cap lloc tingui punt, el mapa surt ja i diu per on va", / 8$/.test(await p.innerText("[data-buscando]")) && (await p.locator(".mapa-sitios .vacio").count()) === 0, await p.innerText("[data-buscando]"));
  await c.captura(p, "llocs-" + nom + "-10-buscant");
  const avis = await acabat(); st.espera = 0;
  ok("el que és clar es posa sol, i es diu què queda", avis === (es ? "5 sitios más en el mapa · 2 por elegir · 1 sin encontrar Ver" : "5 llocs més al mapa · 2 per triar · 1 sense trobar Mostra"), avis);
  ok("i tots són a la vista, amb «Tot» premut", (await pins()) === 5 && (await p.getAttribute("[data-zona='']", "aria-pressed")) === "true", String(await pins()));
  let f = await una("Clar");
  ok("del que es diu igual a la seva ciutat n'arriben el punt, l'adreça i la cuina", f.d.punto.lat === 41.4 && f.d.direccion === "Carrer Nou, 4" && f.d.cocina.join() === "Italiana" && f.d.ciudad === "Barcelona" && f.n === 8, JSON.stringify(f));
  ok("«Restaurant X» i «X» són el mateix, i el que surt dos cops al mateix lloc, també", (await una("Restaurant Dos Noms")).d.punto.lat === 41.41 && (await una("Repetit")).d.punto.lat === 41.39);
  ok("si Photon no el té, es pregunta a l'altre cercador", (await una("Només al mapa")).d.direccion === "Carrer F, 6");
  f = await una("Té enllaç");
  ok("si l'enllaç ja diu on és, no se'n pregunta el nom, només l'adreça", f.d.punto.lat === 41.981 && f.d.direccion === "Carrer H, 8" && f.d.ciudad === "Girona" && !photon.concat(mapa).some((x) => /enlla/.test(x)), JSON.stringify(f));
  ok("si n'hi ha dos a la mateixa ciutat, no es pregunta a ningú més", !mapa.some((x) => /Dues/.test(x)) && !(await una("Dues vegades")).d.punto);
  ok("amb la ciutat, no es diu per quina zona es mira", photon.length === 7 && photon.filter((x) => / @$/.test(x)).every((x) => /^Sense ciutat/.test(x)), photon.join("|"));
  await c.captura(p, "llocs-" + nom + "-11-ple");

  /* els dubtosos */
  await p.click("[data-aviso-accion]"); await p.waitForSelector("[data-portadas='hoja']"); await p.waitForTimeout(250);
  const opcions2 = (t) => p.evaluate((x) => [...document.querySelectorAll("[data-duda='" + x + "'] .cual-sitio")].map((b) => b.innerText.replace(/\s+/g, " ").trim() + (b.getAttribute("aria-pressed") === "true" ? "*" : "")).join("|"), t);
  ok("dels dubtosos es veu l'adreça de cadascun", (await opcions2("Dues vegades")) === "Carrer A, 1 · Barcelona|Carrer B, 2 · Barcelona" && (await opcions2("Sense ciutat")) === "Plaça Major, 3 · Vic", (await opcions2("Dues vegades")) + " / " + (await opcions2("Sense ciutat")));
  ok("i el que no hi té res a veure no s'ensenya", (await p.locator("[data-nada='1'] [data-corregir='No hi és']").count()) === 1);
  ok("sense desbordaments: la fulla", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await c.captura(p, "llocs-" + nom + "-12-dubtes");
  const tria = async (i, lat) => { await p.locator("[data-duda='Dues vegades'] .cual-sitio").nth(i).click(); await p.waitForFunction((y) => { const g = MR.store.activas().find((x) => x.titulo === "Dues vegades").det.punto; return (g ? g.lat : 0) === y; }, lat); };
  await tria(0, 41.38); await tria(1, 41.42); await tria(1, 0); await tria(0, 41.38);
  ok("tocar-ne un el posa, un altre el canvia i tornar-hi el treu", (await opcions2("Dues vegades")) === "Carrer A, 1 · Barcelona*|Carrer B, 2 · Barcelona");

  /* sense ciutat: es posa allà mateix */
  await p.click("[data-duda='Sense ciutat'] [data-accion='ninguna']"); await p.waitForSelector("[data-nada='2'] .poner-ciudad"); photon.length = 0;
  ok("només es demana la ciutat del que no en té", (await p.locator(".poner-ciudad").count()) === 1 && await p.isDisabled(".poner-ciudad button"));
  await p.fill(".poner-ciudad .entrada", "Vic"); await c.captura(p, "llocs-" + nom + "-13-ciutat"); await p.keyboard.press("Enter");
  await p.waitForSelector("[data-nada='1']"); f = await una("Sense ciutat");
  ok("amb la ciutat posada allà mateix es torna a buscar, i es troba", f.d.punto.lat === 41.93 && f.d.ciudad === "Vic" && photon.join() === "Sense ciutat, Vic", JSON.stringify(f) + photon.join());
  await p.click("[data-corregir='No hi és']"); await p.waitForSelector("#campo-punto-buscar");
  ok("del que no surt, el nom obre la fitxa amb el mapa ja buscant", (await p.inputValue("#campo-punto-buscar")) === "No hi és, Barcelona" && (await p.locator("#campo-punto .mapa").count()) === 1);
  await p.keyboard.press("Escape"); await p.waitForSelector("#campo-punto-buscar", { state: "detached" }); await p.waitForSelector("[data-portadas='hoja']");
  await p.click("[data-accion='portadas-listo']"); await p.waitForSelector(".hoja", { state: "detached" }); await p.waitForTimeout(300); await avisNet();

  /* desfer-ho, i el mapa no es mou si l'has mogut tu */
  photon.length = 0; await posa([["Un altre", { ciudad: "Barcelona" }]]); const sol = await acabat();
  ok("un de nou es busca sol amb el mapa obert", sol === (es ? "1 sitio más en el mapa Deshacer" : "1 lloc més al mapa Desfés") && !!(await una("Un altre")).d.punto, sol);
  await p.click("[data-aviso-accion]"); await p.waitForFunction(() => !MR.store.activas().find((x) => x.titulo === "Un altre").det.punto); await p.waitForTimeout(900); f = await una("Un altre");
  ok("es pot desfer, i cap aparell no l'hi torna a posar", photon.length === 1 && f.s && f.s.clave === "osm:N10" && !Object.keys(f.s.det).length && !f.d.direccion, JSON.stringify(f) + photon.join());
  st.espera = 700; await avisNet(); await posa([["A poc a poc", { ciudad: "Barcelona" }]]); await p.waitForSelector("[data-buscando]");
  await p.evaluate(() => MR.mapa.deSitios.setView([41.7, 2.3], 10, { animate: false })); const abans = await centre(); await acabat(); await p.waitForTimeout(200); st.espera = 0;
  ok("si has mogut el mapa, els que es van trobant no se l'enduen", !!(await una("A poc a poc")).d.punto && (await centre()) === abans, abans + " / " + (await centre()));
  st.cau = true; await avisNet(); await posa([["Sense Photon", { ciudad: "Barcelona" }]]); await acabat(); st.cau = false;
  ok("si Photon no contesta, el troba l'altre cercador", (await una("Sense Photon")).d.direccion === "Carrer G, 7");

  /* no es torna a preguntar pel que no se sap */
  await c.recarregar(p); await p.waitForFunction(() => window.MR && MR.store.estado.fase === "listo" && !MR.store.estado.provisional); photon.length = mapa.length = 0;
  await p.waitForSelector(".mapa.grande[data-mapa='listo'] [data-sitio], .mapa.grande[data-mapa='listo'] [data-juntos]"); await p.waitForTimeout(1200);
  ok("en tornar un altre dia no es pregunta pel que ja se sap que no surt", photon.length + mapa.length === 0 && /\(2\)/.test(await p.innerText("[data-accion='sin-punto']")), photon.concat(mapa).join("|") + " " + await p.innerText("[data-accion='sin-punto']"));
  await p.evaluate(() => { MR.faltan = MR.faltan || new Set(); MR.mapa.PAUSA = 40; }); await p.evaluate(() => MR.store.guardarAjustes({ sugerencias: false })); await p.waitForFunction(() => !MR.sugerencias.activas());
  await posa([["Callat", { ciudad: "Barcelona" }]]); await p.waitForTimeout(900);
  ok("amb els suggeriments desactivats, només si es demana", photon.length === 0 && /\(3\)/.test(await p.innerText("[data-accion='sin-punto']")));
  await p.click("[data-accion='sin-punto']"); await acabat(); ok("i el botó els busca", photon.length === 3, photon.join("|"));
  const falten = await p.evaluate(() => Array.from(MR.faltan || [])), errors = D.errors.filter(filtreErrors);
  ok("cap text sense traduir ni errors", falten.length === 0 && errors.length === 0, falten.concat(errors).slice(0, 4).join(" | "));
  await D.ctx.close();
}

(async () => {
  const navegador = await c.chromium.launch();
  await recorregut(navegador, "mobil", c.MOBIL);
  await recorregut(navegador, "ordinador", c.ORDINADOR);
  await recorregut(navegador, "mobil-fosc-castella", c.MOBIL, { tema: "dark", idioma: "es" });
  await sols(navegador, "mobil", c.MOBIL);
  await sols(navegador, "ordinador-fosc-castella", c.ORDINADOR, { tema: "dark", idioma: "es" });
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
