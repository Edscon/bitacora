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
  const sense = net(await p.innerText(".mapa-sin summary"));
  ok("els que no tenen punt es compten a sota", sense === (es ? "1 sitio sin punto en el mapa" : "1 lloc sense punt al mapa"), sense);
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
  ok("si cap dels que queden té punt, ho diu", (await p.locator(".mapa.grande").count()) === 0 && (await p.locator("[data-sin-punto='1']").count()) === 1);
  await p.click("[data-sin-punto] .fila"); await p.waitForSelector(".hoja .ficha-cabeza");
  ok("i des de la llista dels que no en tenen s'obre la fitxa", (await p.textContent(".hoja .ficha-cabeza h3")) === "Sense punt");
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

  /* --- posar al mapa els que no tenen punt --- */
  const cerques = [];
  await D.ctx.route("https://nominatim.openstreetmap.org/**", (r) => { const u = new URL(r.request().url()); cerques.push(u.searchParams.get("q"));
    const troba = /^Sense punt/.test(cerques[cerques.length - 1]);
    return r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(troba ? [{ lat: "41.7", lon: "1.8", name: "Sense punt", type: "isolated_dwelling", display_name: "Sense punt, Manresa", address: { city: "Manresa" } }, { type: "restaurant", lat: "41.983", lon: "2.824", name: "Sense punt", display_name: "Sense punt, Carrer Nou, Girona", address: { road: "Carrer Nou", house_number: "4", city: "Girona" } }] : []) }); });
  await p.evaluate(async () => { for (const [id, o] of [["cap", { titulo: "No hi és", det: {} }], ["ambenllac", { titulo: "Té enllaç", det: { mapa: "https://www.google.com/maps/place/X/@41.98,2.82,17z/data=!3d41.981!4d2.821" } }]]) await MR.store.guardar(MR.prepararFicha(Object.assign(MR.fichaNueva("comer"), { id: id }, o))); });
  await p.waitForSelector("[data-poner-puntos='3']");
  ok("diu quants en falten i no busca res fins que es demana", cerques.length === 0);
  await p.click("[data-accion='buscar-puntos']"); await p.waitForSelector("[data-nada='1']", { timeout: 15000 });
  await p.waitForFunction(() => document.querySelectorAll("[data-duda]").length === 2 && !document.querySelector("[data-accion='buscar-puntos']"));
  ok("un botó els busca tots, amb la ciutat; el que ja ho diu a l'enllaç no es pregunta", cerques.slice().sort().join("|") === "No hi és|Sense punt, Girona", cerques.join("|"));
  ok("no en desa cap sense que diguis que sí", await p.evaluate(() => MR.store.activas().filter((f) => f.categoria === "comer" && !f.det.punto).length === 3));
  ok("sense desbordaments, amb els resultats", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.evaluate(() => document.querySelector("[data-poner-puntos]").scrollIntoView({ block: "center" }));
  await c.captura(p, "llocs-" + nom + "-05-posar");
  ok("primer proposa el que és un lloc per menjar, no el poble que es diu igual", net(await p.innerText("[data-duda]:has-text('Sense punt')")).includes("Carrer Nou, 4 · Girona"));
  await p.click("[data-duda]:has-text('Sense punt') [data-no]");
  ok("«No» ensenya el següent que s'hi assembla", net(await p.innerText("[data-duda]:has-text('Sense punt')")).includes("Manresa"));
  await p.click("[data-duda]:has-text('Sense punt') [data-no]");
  ok("i quan no en queden, el deixa com a no trobat", (await p.locator("[data-duda]").count()) === 1 && (await p.locator("[data-nada='2']").count()) === 1);
  const titolDuda = await p.innerText("[data-duda] b"); await p.click("[data-si]");
  await p.waitForSelector("[data-poner-puntos='2']");
  await p.click("[data-aviso-accion]"); await p.waitForSelector("[data-poner-puntos='3']");
  /* de nou, i ara el bo */
  await p.click("[data-vista='rejilla']"); await p.click("[data-vista='mapa']"); await p.click("[data-accion='buscar-puntos']"); await p.waitForSelector("[data-nada='1']", { timeout: 15000 });
  const tots = net(await p.innerText("[data-accion='todos-puntos']")); await p.click("[data-accion='todos-puntos']"); await p.waitForSelector("[data-poner-puntos='1']");
  ok("i es poden posar de cop els que coincideixen", tots.includes("2"), tots);
  const posat = await p.evaluate((x) => MR.store.activas().find((f) => f.titulo === x).det, "Sense punt");
  ok("«És aquest» el posa al mapa, amb el que en faltava", !!posat.punto && posat.direccion === "Carrer Nou, 4" && posat.ciudad === "Girona", JSON.stringify(posat));
  await p.click("[data-aviso-accion]"); await p.waitForSelector("[data-poner-puntos='3']");
  ok("i es pot desfer", await p.evaluate((x) => !MR.store.activas().find((f) => f.titulo === x).det.punto, titolDuda));
  await p.evaluate(async () => { const s = MR.clonar(MR.store.activas().find((f) => f.titulo === "Sense punt")); s.det.punto = null; s.det.direccion = ""; await MR.store.guardar(MR.prepararFicha(s)); await MR.store.eliminar("cap"); await MR.store.eliminar("ambenllac"); });
  await esperaPins("Bar Dos,Bar U,Vull anar-hi"); await p.evaluate(() => { document.getElementById("principal").scrollTop = 0; });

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
(async () => {
  const navegador = await c.chromium.launch();
  await recorregut(navegador, "mobil", c.MOBIL);
  await recorregut(navegador, "ordinador", c.ORDINADOR);
  await recorregut(navegador, "mobil-fosc-castella", c.MOBIL, { tema: "dark", idioma: "es" });
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
