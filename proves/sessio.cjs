/* Sessió i privacitat: ningú veu res sense entrar, cada compte només veu el seu,
   entrar amb correu o amb Google, contrasenya i tancar la sessió. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";

async function llegir(cami, token) {
  const r = await fetch(c.FIRESTORE + "/v1/projects/" + c.PROJECTE + "/databases/(default)/documents/" + cami,
    token ? { headers: { Authorization: "Bearer " + token } } : undefined);
  return r.status;
}
async function documentsLocals(pagina) {
  /* Quants documents queden a la còpia del dispositiu (IndexedDB de Firestore). */
  return pagina.evaluate(async () => {
    const bases = (await indexedDB.databases()).filter((b) => /^firestore\//.test(b.name));
    let n = 0;
    for (const b of bases) {
      n += await new Promise((fet) => {
        const p = indexedDB.open(b.name);
        p.onsuccess = () => {
          const db = p.result;
          const noms = Array.from(db.objectStoreNames).filter((x) => /^remoteDocuments/.test(x) || x === "mutations");
          if (!noms.length) { db.close(); return fet(0); }
          const tx = db.transaction(noms, "readonly"); let total = 0, pendents = noms.length;
          noms.forEach((nom) => { const q = tx.objectStore(nom).count(); q.onsuccess = () => { total += q.result; if (!--pendents) { db.close(); fet(total); } }; q.onerror = () => { if (!--pendents) { db.close(); fet(total); } }; });
        };
        p.onerror = () => fet(0);
      });
    }
    return n;
  });
}
async function novaFitxa(pagina, titol) {
  await pagina.evaluate((t) => { const f = MR.fichaNueva("libros"); f.titulo = t; return MR.store.guardar(MR.prepararFicha(f)); }, titol);
}

async function recorregut(navegador, nom, mida) {
  console.log("\n== sessió · " + nom + " " + mida.width + "x" + mida.height);
  await c.netejar();
  const anna = await c.nouUsuari("anna@example.com", CLAU);
  const bernat = await c.nouUsuari("bernat@example.com", CLAU);
  const d = await c.dispositiu(navegador, mida);
  const p = d.pagina;

  /* --- sense sessió --- */
  await p.goto(c.WEB);
  await p.waitForSelector(".entrada-caja", { timeout: 15000 });
  await p.waitForTimeout(300);
  await c.captura(p, "sessio-" + nom + "-01-entrada");
  ok("sense sessió es demana entrar i no es veu cap fitxa", await p.evaluate(() => MR.store.estado.fase === "sin_sesion" && MR.store.estado.fichas.size === 0 && !document.querySelector(".app")));
  ok("la pantalla d'entrada surt en català per defecte", (await p.textContent(".entrada-caja")).includes("Continua amb Google"));
  ok("sense desbordaments a l'entrada", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));
  await p.click(".idiomas [data-idioma='es']");
  ok("es pot canviar d'idioma abans d'entrar", (await p.textContent(".entrada-caja")).includes("Continuar con Google"));
  await p.click(".idiomas [data-idioma='ca']");

  /* --- errors en entrar --- */
  await p.fill("#e-correo", "anna@example.com"); await p.fill("#e-clave", "no-es-aquesta");
  await p.click("[data-entrar='correo']");
  await p.waitForSelector(".entrada-caja .error-campo");
  ok("contrasenya equivocada: avisa i no entra", (await p.textContent(".entrada-caja .error-campo")).includes("no són correctes") && await p.evaluate(() => MR.store.estado.fase === "sin_sesion"));
  await p.fill("#e-correo", ""); await p.fill("#e-clave", "");
  await p.click(".entrada-caja > .enlace");
  ok("contrasenya oblidada sense correu: demana el correu", (await p.textContent(".entrada-caja .error-campo")).includes("Escriu el teu correu"));
  await p.fill("#e-correo", "anna@example.com");
  await p.click(".entrada-caja > .enlace");
  await p.waitForSelector(".entrada-caja .ayuda[role='status']");
  ok("contrasenya oblidada: diu que s'envia un missatge", (await p.textContent(".entrada-caja .ayuda[role='status']")).includes("rebràs un missatge"));

  /* --- entrar amb correu i contrasenya --- */
  await c.entrar(p, "anna@example.com", CLAU);
  ok("entra amb correu i contrasenya", await p.evaluate(() => MR.store.estado.usuario.correo === "anna@example.com" && MR.store.estado.usuario.conClave));
  await novaFitxa(p, "Llibre de l'Anna");
  await p.waitForFunction(() => MR.store.estado.sinSubir === 0 && MR.store.estado.guardando === 0);
  await p.reload();
  await p.waitForFunction(() => window.MR && MR.store.estado.fase === "listo", null, { timeout: 15000 });
  ok("en recarregar continua amb la sessió i les fitxes", await p.evaluate(() => MR.store.activas().some((f) => f.titulo === "Llibre de l'Anna")));

  /* --- regles: cadascú només el seu --- */
  const cami = "usuarios/" + anna.uid + "/fichas";
  ok("la base de dades no deixa llegir sense sessió", (await llegir(cami)) === 403, String(await llegir(cami)));
  ok("un altre compte no pot llegir les fitxes de l'Anna", (await llegir(cami, bernat.token)) === 403, String(await llegir(cami, bernat.token)));
  ok("l'Anna sí que pot llegir les seves", (await llegir(cami, anna.token)) === 200);
  ok("fora de «usuarios» no es pot llegir res ni amb sessió", (await llegir("altres/coses", anna.token)) === 403);
  const escriure = await fetch(c.FIRESTORE + "/v1/projects/" + c.PROJECTE + "/databases/(default)/documents/" + cami + "?documentId=intrus",
    { method: "POST", headers: { Authorization: "Bearer " + bernat.token, "Content-Type": "application/json" }, body: JSON.stringify({ fields: { titulo: { stringValue: "intrús" } } }) });
  ok("un altre compte no pot escriure-hi", escriure.status === 403, String(escriure.status));

  /* --- configuració: compte --- */
  await p.evaluate(() => { location.hash = "ajustes"; });
  await p.waitForSelector("[data-panel='cuenta']");
  ok("la configuració mostra amb quin compte has entrat", (await p.textContent("[data-correo]")) === "anna@example.com");
  await p.locator("[data-panel='cuenta']").scrollIntoViewIfNeeded();
  await p.waitForTimeout(200);
  await c.captura(p, "sessio-" + nom + "-02-compte");
  await p.click("[data-accion='clave']");
  await p.fill("#c-actual", "equivocada"); await p.fill("#c-nueva", "clau-nova-2222"); await p.fill("#c-repetida", "clau-nova-2222");
  await p.click("[data-accion='guardar-clave']");
  await p.waitForSelector(".clave-form .error-campo");
  ok("canviar la contrasenya amb l'actual equivocada: no la canvia", (await p.textContent(".clave-form .error-campo")).includes("actual no és correcta"));
  await p.fill("#c-actual", CLAU); await p.fill("#c-repetida", "no-coincideix");
  await p.click("[data-accion='guardar-clave']");
  await p.waitForFunction(() => /no coincideixen/.test(document.querySelector(".clave-form .error-campo").textContent));
  ok("les dues contrasenyes han de coincidir", true);
  await p.fill("#c-repetida", "clau-nova-2222");
  await p.click("[data-accion='guardar-clave']");
  await p.waitForSelector(".aviso:has-text('Contrasenya desada')");
  ok("contrasenya canviada", true);
  ok("sense desbordaments a la configuració", (await c.desbordaments(p)).length === 0, (await c.desbordaments(p)).join(" | "));

  /* --- tancar la sessió --- */
  ok("abans de sortir hi ha còpia al dispositiu", (await documentsLocals(p)) > 0, String(await documentsLocals(p)));
  await p.click("[data-accion='salir']");
  await p.waitForSelector(".dialogo");
  await c.captura(p, "sessio-" + nom + "-03-sortir");
  await c.finsARecarregar(p, () => p.click(".dialogo .boton:not(.secundario)"));
  ok("en tancar la sessió torna a demanar entrar", await p.evaluate(() => MR.store.estado.fichas.size === 0 && !document.querySelector(".app")));
  ok("i s'esborra la còpia del dispositiu", (await documentsLocals(p)) === 0, String(await documentsLocals(p)));
  await p.fill("#e-correo", "anna@example.com"); await p.fill("#e-clave", CLAU);
  await p.click("[data-entrar='correo']");
  await p.waitForSelector(".entrada-caja .error-campo");
  ok("la contrasenya antiga ja no serveix", true);

  /* --- un altre compte al mateix dispositiu no veu res de l'Anna --- */
  await c.entrar(p, "bernat@example.com", CLAU);
  ok("un altre compte al mateix dispositiu comença buit", await p.evaluate(() => MR.store.estado.fichas.size === 0));
  await c.finsARecarregar(p, () => p.evaluate(() => { MR.nube.salir(true); }));
  await p.waitForSelector("#e-correo");
  await c.entrar(p, "anna@example.com", "clau-nova-2222");
  ok("l'Anna entra amb la contrasenya nova i recupera les fitxes", await p.evaluate(() => MR.store.activas().some((f) => f.titulo === "Llibre de l'Anna")));

  /* --- sortir amb canvis sense pujar: no s'esborra la còpia --- */
  await d.ctx.setOffline(true);
  await p.waitForFunction(() => MR.store.estado.enLinea === false);
  await novaFitxa(p, "Apuntada sense connexió");
  await p.waitForFunction(() => MR.store.estado.sinSubir > 0);
  await p.evaluate(() => { location.hash = "ajustes"; });
  await p.click("[data-accion='salir']");
  await p.waitForSelector(".dialogo");
  ok("sortir amb canvis sense pujar: avisa que no es perden", (await p.textContent(".dialogo")).includes("No es perden"));
  await p.click(".dialogo .boton:not(.secundario)");
  await p.waitForFunction(() => MR.store.estado.fase === "sin_sesion");
  ok("la còpia amb els canvis pendents es conserva", (await documentsLocals(p)) > 0, String(await documentsLocals(p)));
  await d.ctx.setOffline(false);
  await c.entrar(p, "anna@example.com", "clau-nova-2222");
  await p.waitForFunction(() => MR.store.estado.sinSubir === 0 && !MR.store.estado.provisional, null, { timeout: 20000 });
  const alServidor = await c.peticio(c.FIRESTORE + "/v1/projects/" + c.PROJECTE + "/databases/(default)/documents/" + cami, { headers: { Authorization: "Bearer owner" } });
  ok("en tornar a entrar, el que s'havia apuntat sense connexió es puja", (alServidor.documents || []).some((x) => x.fields.titulo.stringValue === "Apuntada sense connexió"));

  ok("sense errors a la consola", d.errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource|Could not reach Cloud Firestore|auth\/network-request-failed|400 \(Bad Request\)/.test(e)).length === 0, d.errors.slice(0, 4).join(" || "));
  await d.ctx.close();
}

/* Un compte de Google (inventat: l'emulador accepta credencials de prova) que després es posa una contrasenya.
   La finestra de Google de debò no es pot provar aquí: necessita un compte real. */
async function ambGoogle(navegador) {
  console.log("\n== sessió · compte de Google (emulat)");
  await c.netejar();
  const d = await c.dispositiu(navegador, c.ORDINADOR);
  const p = d.pagina;
  await p.goto(c.WEB);
  await p.waitForSelector("[data-entrar='google']");
  await p.evaluate(() => { FB.signInWithCredential(MR.nube.authDePrueba, FB.GoogleAuthProvider.credential('{"sub": "g-prova-1", "email": "gemma@example.com", "email_verified": true}')); });
  await p.waitForFunction(() => window.MR && MR.store.estado.fase === "listo", null, { timeout: 20000 });
  ok("un compte de Google entra i queda identificat com a tal", await p.evaluate(() => MR.store.estado.usuario.conGoogle && !MR.store.estado.usuario.conClave && MR.store.estado.usuario.correo === "gemma@example.com"));
  await p.evaluate(() => { location.hash = "ajustes"; });
  await p.waitForSelector("[data-panel='cuenta']");
  ok("ofereix posar una contrasenya al compte de Google", (await p.textContent("[data-accion='clave']")).includes("Posa una contrasenya") && (await p.textContent("[data-panel='cuenta']")).includes("Entres amb Google."));
  await p.click("[data-accion='clave']");
  ok("no demana contrasenya actual si no n'hi ha", (await p.locator("#c-actual").count()) === 0);
  await p.evaluate(() => document.querySelector("#c-nueva").removeAttribute("minlength"));
  await p.fill("#c-nueva", "curta"); await p.fill("#c-repetida", "curta");
  await p.click("[data-accion='guardar-clave']");
  await p.waitForSelector(".clave-form .error-campo");
  ok("contrasenya massa curta: no la desa", (await p.textContent(".clave-form .error-campo")).includes("massa curta"));
  await p.fill("#c-nueva", "contrasenya-llarga-9"); await p.fill("#c-repetida", "contrasenya-llarga-9");
  await p.click("[data-accion='guardar-clave']");
  await p.waitForSelector(".aviso:has-text('Contrasenya desada')");
  ok("contrasenya posada: ara el compte té les dues maneres d'entrar", await p.evaluate(() => MR.store.estado.usuario.conClave && MR.store.estado.usuario.conGoogle));
  ok("i la configuració ho diu", (await p.textContent("[data-panel='cuenta']")).includes("Pots entrar amb Google o amb correu i contrasenya."));
  await c.finsARecarregar(p, () => p.evaluate(() => { MR.nube.salir(true); }));
  await c.entrar(p, "gemma@example.com", "contrasenya-llarga-9");
  ok("es pot entrar al mateix compte amb correu i contrasenya", await p.evaluate(() => MR.store.estado.usuario.conGoogle && MR.store.estado.usuario.conClave));
  ok("sense errors a la consola (compte de Google)", d.errors.filter((e) => !/Failed to load resource|400 \(Bad Request\)/.test(e)).length === 0, d.errors.slice(0, 4).join(" || "));
  await d.ctx.close();
}

(async () => {
  const navegador = await c.chromium.launch();
  await recorregut(navegador, "mobil", c.MOBIL);
  await recorregut(navegador, "ordinador", c.ORDINADOR);
  await ambGoogle(navegador);
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
