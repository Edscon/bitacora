/* Conexión con Firebase: inicio de sesión y base de datos (Firestore).
   Lo demás de la web no llama a Firebase directamente: pasa por aquí y por store.js. */
(function () {
  var MR = window.MR;
  var FB = window.FB;
  /* En las pruebas se usan los emuladores locales en vez del proyecto real. */
  var emu = window.__BITACOLA_EMULADOR || null;
  var app = null, auth = null, db = null;

  var N = MR.nube = {
    lista: false,
    persistente: false,   // este dispositivo guarda copia en disco y puede trabajar sin conexión
    FB: FB
  };

  N.configurada = function () {
    var c = MR.FIREBASE;
    return !!emu || !!(c && c.apiKey && c.projectId);
  };

  /* ¿Se puede guardar en disco aquí? (en algunos modos privados no) */
  function hayDisco() {
    return new Promise(function (ok) {
      try {
        if (!window.indexedDB) return ok(false);
        var p = window.indexedDB.open("bitacola-prueba");
        var fin = setTimeout(function () { ok(false); }, 3000);
        p.onsuccess = function () { clearTimeout(fin); try { p.result.close(); window.indexedDB.deleteDatabase("bitacola-prueba"); } catch (e) {} ok(true); };
        p.onerror = function () { clearTimeout(fin); ok(false); };
        p.onblocked = function () { clearTimeout(fin); ok(false); };
      } catch (e) { ok(false); }
    });
  }

  var preparando = null;
  N.preparar = function () {
    if (!preparando) preparando = (async function () {
      if (!FB) throw new Error("No se ha cargado Firebase");
      var conf = emu ? { apiKey: "prueba", authDomain: "demo-bitacola.firebaseapp.com", projectId: "demo-bitacola" } : MR.FIREBASE;
      app = FB.initializeApp(conf);
      auth = FB.getAuth(app);
      try { auth.languageCode = MR.idioma; } catch (e) {}
      if (emu) { FB.connectAuthEmulator(auth, emu.auth, { disableWarnings: true }); N.authDePrueba = auth; }
      var conDisco = !/[?&]sincache=1/.test(window.location.search) && await hayDisco();
      var ajustes = { ignoreUndefinedProperties: true };
      ajustes.localCache = conDisco
        ? FB.persistentLocalCache({ tabManager: FB.persistentMultipleTabManager() })
        : FB.memoryLocalCache();
      db = FB.initializeFirestore(app, ajustes);
      if (emu) FB.connectFirestoreEmulator(db, emu.firestore[0], emu.firestore[1]);
      N.persistente = conDisco;
      N.lista = true;
    })();
    return preparando;
  };

  /* ---------- sesión ---------- */
  N.alCambiarSesion = function (fn, alFallar) { return FB.onAuthStateChanged(auth, fn, alFallar); };
  N.usuario = function () { return auth ? auth.currentUser : null; };
  N.entrarConGoogle = function () {
    var p = new FB.GoogleAuthProvider();
    p.setCustomParameters({ prompt: "select_account" });
    return FB.signInWithPopup(auth, p);
  };
  N.entrarConCorreo = function (correo, clave) { return FB.signInWithEmailAndPassword(auth, correo, clave); };
  N.recordarClave = function (correo) { try { auth.languageCode = MR.idioma; } catch (e) {} return FB.sendPasswordResetEmail(auth, correo); };
  /* Cierra la sesión. Con limpiar, borra además la copia guardada en este dispositivo y recarga la página;
     no debe pedirse si quedan cambios sin subir, porque se perderían. */
  N.salir = async function (limpiar) {
    await FB.signOut(auth);
    if (!limpiar || !N.persistente) return;
    try { await FB.terminate(db); await FB.clearIndexedDbPersistence(db); }
    catch (e) { console.warn("copia local", e); }
    window.location.reload();
  };
  N.tieneClave = function () {
    var u = N.usuario();
    return !!u && u.providerData.some(function (p) { return p.providerId === "password"; });
  };
  N.tieneGoogle = function () {
    var u = N.usuario();
    return !!u && u.providerData.some(function (p) { return p.providerId === "google.com"; });
  };
  /* Pone o cambia la contraseña de la cuenta. Si ya hay una, se comprueba antes la actual.
     Si no la hay y hace tiempo que se entró, Firebase pide volver a identificarse con Google. */
  N.ponerClave = async function (nueva, actual) {
    var u = N.usuario();
    if (N.tieneClave()) {
      await FB.reauthenticateWithCredential(u, FB.EmailAuthProvider.credential(u.email, actual || ""));
      await FB.updatePassword(u, nueva);
    } else {
      try {
        await FB.updatePassword(u, nueva);
      } catch (e) {
        if (!e || e.code !== "auth/requires-recent-login" || !N.tieneGoogle()) throw e;
        await FB.reauthenticateWithPopup(u, new FB.GoogleAuthProvider());
        await FB.updatePassword(u, nueva);
      }
    }
    await u.reload().catch(function () {});
  };

  /* ---------- dónde está cada cosa ----------
     usuarios/<uid>/fichas/<id>        una ficha
     usuarios/<uid>/config/ajustes     idioma, escala de notas y opciones añadidas
     usuarios/<uid>/portadas/<id>      una imagen de portada subida por ti */
  N.refs = function (uid) {
    return {
      fichas: FB.collection(db, "usuarios", uid, "fichas"),
      ajustes: FB.doc(db, "usuarios", uid, "config", "ajustes"),
      portadas: FB.collection(db, "usuarios", uid, "portadas")
    };
  };
  N.lote = function () { return FB.writeBatch(db); };
})();
