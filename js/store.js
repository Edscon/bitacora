/* Datos: sesión, carga, escucha y escritura sobre Firestore.
     usuarios/<uid>/fichas/<id>      cada ficha es un documento
     usuarios/<uid>/config/ajustes   idioma, escala de notas y opciones añadidas
     usuarios/<uid>/portadas/<id>    imágenes de portada subidas por ti
   Son privados (solo los lee quien ha iniciado sesión con esa cuenta) y los mismos en todos tus dispositivos.
   Cada dispositivo guarda además una copia en disco: se puede consultar y apuntar sin conexión,
   y lo apuntado se sube solo cuando la conexión vuelve. */
(function () {
  var MR = window.MR;
  var t = MR.t;
  var FB = window.FB;

  var S = {
    fase: "conectando",   // conectando | sin_configurar | sin_sesion | cargando | listo | error
    usuario: null,        // { uid, correo, nombre, conClave, conGoogle }
    lento: false,         // llevan más de 10 s sin responder
    provisional: false,   // lo mostrado es la copia de este dispositivo, aún sin confirmar con el servidor
    sinSubir: 0,          // cambios apuntados aquí que todavía no han llegado al servidor
    enLinea: window.navigator.onLine !== false,
    detalle: "",
    fichas: new Map(),
    ajustes: null,
    guardando: 0,
    errorGuardado: "",
    protegida: null,      // el navegador se ha comprometido a no borrar la copia de este dispositivo (null: no se sabe)
    version: 0
  };
  var oyentes = new Set();
  var refs = null;
  var bajas = [];
  var temporizador = null;
  var delServidor = new Map();   // id → modificado, según la última foto de la base de datos
  var fotoFichas = new Map();    // id → ficha, tal cual venía en esa foto
  var borrandose = new Set();     // ids que se están borrando y cuyo borrado todavía no ha acabado
  var ultimaEscrita = new Map(); // id → lo último que se ha mandado guardar de esa ficha y todavía no ha acabado
  var esperas = [];
  var enVuelo = 0, pendientesFoto = 0, pendientesAjustes = false;
  var purgado = false;
  var idiomaVisto = null;
  var alRechazar = null;

  function emitir() {
    S.version++;
    oyentes.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
  }
  function suscribir(fn) { oyentes.add(fn); return function () { oyentes.delete(fn); }; }
  function espera(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function recontar() { S.sinSubir = Math.max(enVuelo, pendientesFoto + (pendientesAjustes ? 1 : 0)); }

  function mensajeError(e) {
    var c = e && e.code;
    if (c === "tiempo" || c === "unavailable" || c === "deadline-exceeded") return t("No hay respuesta. Comprueba la conexión y vuelve a intentarlo.");
    if (c === "resource-exhausted") return t("Se ha alcanzado el límite gratuito de hoy de la base de datos. Vuelve a intentarlo mañana.");
    if (c === "permission-denied" || c === "unauthenticated") return t("La base de datos no ha aceptado el cambio. Cierra la sesión, vuelve a entrar e inténtalo otra vez.");
    if (c === "sin_sesion") return t("No hay ninguna sesión abierta y no se puede guardar. Vuelve a entrar.");
    return t("No se ha podido guardar. Vuelve a intentarlo.");
  }

  /* ---------- sesión ---------- */
  var iniciado = false;
  async function iniciar() {
    if (iniciado) return;
    if (!MR.nube.configurada()) { S.fase = "sin_configurar"; emitir(); return; }
    iniciado = true;
    S.fase = "conectando"; S.lento = false; S.detalle = ""; emitir();
    try {
      await MR.nube.preparar();
    } catch (e) {
      console.error(e);
      iniciado = false;
      S.fase = "error"; S.detalle = t("No se ha podido conectar con la base de datos."); emitir();
      return;
    }
    window.addEventListener("online", function () { S.enLinea = true; emitir(); });
    window.addEventListener("offline", function () { S.enLinea = false; emitir(); });
    MR.nube.alCambiarSesion(function (u) {
      detener();
      if (!u) {
        S.usuario = null; S.fichas = new Map(); S.ajustes = null; delServidor = new Map();
        S.provisional = false; S.errorGuardado = ""; portadas.clear();
        S.fase = "sin_sesion"; emitir();
        return;
      }
      ponerUsuario(u);
      escuchar(u.uid);
      protegerCopia();
    }, function (e) {
      console.error(e);
      S.fase = "error"; S.detalle = t("No se ha podido comprobar tu sesión."); emitir();
    });
  }
  /* Con la sesión iniciada se pide al navegador que no borre la copia de este dispositivo cuando le falte sitio.
     Lo concede o no según sus reglas (suele bastar con tener la web instalada); Ajustes dice cómo ha quedado. */
  var pedida = false;
  function protegerCopia() {
    var almacen = window.navigator.storage;
    if (pedida || !MR.nube.persistente || !almacen || !almacen.persist || !almacen.persisted) return;
    pedida = true;
    almacen.persisted().then(function (ya) { return ya || almacen.persist(); })
      .then(function (si) { S.protegida = !!si; emitir(); }, function (e) { console.warn("copia protegida", e); });
  }
  function ponerUsuario(u) {
    S.usuario = { uid: u.uid, correo: u.email || "", nombre: u.displayName || "", conClave: MR.nube.tieneClave(), conGoogle: MR.nube.tieneGoogle() };
  }
  function detener() {
    clearTimeout(temporizador);
    bajas.forEach(function (b) { try { b(); } catch (e) {} });
    bajas = []; refs = null; purgado = false;
    ultimaEscrita.clear(); borrandose.clear(); fotoFichas = new Map();
    pendientesFoto = 0; pendientesAjustes = false; recontar();
  }

  function escuchar(uid) {
    refs = MR.nube.refs(uid);
    S.fase = "cargando"; S.lento = false; S.detalle = ""; emitir();
    temporizador = setTimeout(function () { if (S.fase === "cargando") { S.lento = true; emitir(); } }, 10000);

    bajas.push(FB.onSnapshot(refs.fichas, { includeMetadataChanges: true }, function (foto) {
      var mapa = new Map(), vistos = new Map(), pendientes = 0;
      foto.forEach(function (d) {
        var x = MR.leerFicha(d.data(), d.id);
        mapa.set(d.id, x); vistos.set(d.id, x.modificado || 0);
        if (d.metadata.hasPendingWrites) pendientes++;
      });
      /* Una foto puede llegar un instante después de haber guardado algo aquí y no traerlo todavía (la base de
         datos apunta las escrituras por turnos). Mientras ese guardado no acabe manda lo último que se escribió:
         si no, al pulsar varias veces seguidas el número volvería atrás un momento y se podría perder un toque. */
      var visibles = new Map(mapa);
      ultimaEscrita.forEach(function (doc, id) {
        var x = mapa.get(id);
        if (!x || (x.modificado || 0) < doc.modificado) visibles.set(id, doc);
      });
      /* y lo que se está borrando no reaparece, aunque la foto lo traiga todavía */
      borrandose.forEach(function (id) { visibles.delete(id); });
      S.fichas = visibles; fotoFichas = mapa; delServidor = vistos;
      pendientesFoto = pendientes; recontar();
      S.provisional = !!foto.metadata.fromCache;
      if (S.fase !== "listo") { S.fase = "listo"; S.lento = false; clearTimeout(temporizador); }
      comprobarEcos();
      emitir();
      if (!foto.metadata.fromCache && !purgado) { purgado = true; purgarPapelera(); }
    }, function (e) {
      console.error("fichas", e);
      if (S.fase !== "listo") { clearTimeout(temporizador); S.fase = "error"; S.detalle = mensajeLectura(e); }
      else S.errorGuardado = mensajeLectura(e);
      emitir();
    }));

    bajas.push(FB.onSnapshot(refs.ajustes, { includeMetadataChanges: true }, function (foto) {
      if (foto.exists()) S.ajustes = foto.data();
      else if (!foto.metadata.fromCache) S.ajustes = null;
      pendientesAjustes = !!foto.metadata.hasPendingWrites; recontar();
      /* El idioma elegido en otro dispositivo se aplica aquí cuando cambia. */
      var remoto = S.ajustes && S.ajustes.idioma;
      if (remoto && remoto !== idiomaVisto) { idiomaVisto = remoto; MR.ponerIdioma(remoto); }
      emitir();
    }, function (e) { console.warn("ajustes", e); }));
  }
  function mensajeLectura(e) {
    var c = e && e.code;
    if (c === "permission-denied" || c === "unauthenticated") return t("La base de datos no deja leer tus fichas con esta cuenta. Revisa las reglas de Firestore o entra con la cuenta correcta.");
    if (c === "resource-exhausted") return t("Se ha alcanzado el límite gratuito de hoy de la base de datos. Vuelve a intentarlo mañana.");
    return t("No hay respuesta. Comprueba la conexión y vuelve a intentarlo.");
  }
  function reintentar() {
    var u = MR.nube.lista && MR.nube.usuario();
    if (!iniciado) return iniciar();
    if (u) { detener(); escuchar(u.uid); }
  }

  /* ---------- escritura ----------
     Una escritura se da por buena cuando el servidor la confirma. Si no hay conexión y este dispositivo
     guarda copia en disco, se da por buena en cuanto queda apuntada aquí: se subirá sola al volver.
     Devuelve "servidor" o "local". */
  function comprobarEcos() {
    esperas = esperas.filter(function (w) {
      var m = delServidor.get(w.id);
      var hecho = w.modificado === null ? m === undefined : m === w.modificado;
      if (hecho) w.ok();
      return !hecho;
    });
  }
  function eco(id, modificado) {
    return new Promise(function (ok) {
      esperas.push({ id: id, modificado: modificado, ok: ok });
      comprobarEcos();
    });
  }
  function escribir(crear, apuntada, alRechazarTarde) {
    if (!refs) return Promise.reject({ code: "sin_sesion" });
    var promesa;
    try { promesa = crear(); } catch (e) { return Promise.reject(e); }
    enVuelo++; recontar();
    return new Promise(function (ok, mal) {
      var resuelta = false;
      promesa.then(function () {
        enVuelo--; recontar();
        if (!resuelta) { resuelta = true; ok("servidor"); }
        emitir();
      }, function (e) {
        enVuelo--; recontar();
        if (!resuelta) { resuelta = true; mal(e); }
        else { console.warn("rechazada al subir", e); if (alRechazarTarde) alRechazarTarde(e); }
        emitir();
      });
      if (MR.nube.persistente) {
        espera(S.enLinea ? 4000 : 300).then(function () {
          if (resuelta) return;
          return Promise.race([apuntada ? apuntada() : Promise.resolve(), espera(6000).then(function () { return "tarde"; })]).then(function (r) {
            if (resuelta) return;
            resuelta = true;
            if (r === "tarde") mal({ code: "tiempo" }); else ok("local");
          });
        });
      } else {
        espera(20000).then(function () { if (!resuelta) { resuelta = true; mal({ code: "tiempo" }); } });
      }
    });
  }

  var ultimaLocal = false;
  /* Guarda una ficha entera. Lanza un error con .mensaje si no se pudo. */
  async function guardar(ficha) {
    var ahora = Date.now();
    var doc = MR.clonar(ficha);
    var anterior = S.fichas.get(doc.id) || null;
    /* Lo que esta versión no entiende no se toca: al guardarlo desde aquí se perdería lo que no se conoce. */
    if (!MR.entendida(doc) || (anterior && !MR.entendida(anterior)))
      throw { mensaje: t("Esta ficha tiene algo que esta versión de la web no entiende y aquí no se puede cambiar.") };
    doc.v = MR.VERSION_ESQUEMA;
    doc.creado = doc.creado || ahora;
    /* siempre posterior a la versión que había: dos guardados en el mismo milisegundo no pueden confundirse */
    doc.modificado = anterior && anterior.modificado >= ahora ? anterior.modificado + 1 : ahora;
    S.guardando++;
    if (refs) { S.fichas.set(doc.id, doc); ultimaEscrita.set(doc.id, doc); borrandose.delete(doc.id); }
    emitir();
    try {
      var como = await escribir(
        function () { return FB.setDoc(FB.doc(refs.fichas, doc.id), MR.clonar(doc)); },
        function () { return eco(doc.id, doc.modificado); },
        function (e) {
          /* Se apuntó sin conexión y el servidor no la ha aceptado: se conserva para no perder lo escrito. */
          S.errorGuardado = t("No se ha podido subir «{titulo}».", { titulo: doc.titulo }) + " " + mensajeError(e);
          if (alRechazar) alRechazar(doc, !anterior);
        });
      ultimaLocal = como === "local";
      S.errorGuardado = "";
      if (anterior && esIdPortada(anterior.portada) && anterior.portada !== doc.portada) borrarPortada(anterior.portada);
      return doc;
    } catch (e) {
      console.warn("guardar", e);
      /* Si la base de datos sigue teniéndola apuntada (sin respuesta todavía), se deja como está.
         Y si mientras tanto se ha guardado otra versión más nueva de la misma ficha, esa no se toca. */
      if (delServidor.get(doc.id) !== doc.modificado && S.fichas.get(doc.id) === doc) {
        /* se vuelve a lo que dice la base de datos; si aún no ha dicho nada de esta ficha, a lo que había aquí */
        var real = fotoFichas.get(doc.id);
        if (real) S.fichas.set(doc.id, real); else if (anterior) S.fichas.set(doc.id, anterior); else S.fichas.delete(doc.id);
      }
      e.mensaje = mensajeError(e);
      S.errorGuardado = e.mensaje;
      throw e;
    } finally {
      if (ultimaEscrita.get(doc.id) === doc) ultimaEscrita.delete(doc.id);
      S.guardando--;
      emitir();
    }
  }

  function aPapelera(id) {
    var f = S.fichas.get(id);
    if (!f) return Promise.resolve();
    var x = MR.clonar(f); x.borrado = Date.now();
    return guardar(x);
  }
  function restaurar(id) {
    var f = S.fichas.get(id);
    if (!f) return Promise.resolve();
    var x = MR.clonar(f); delete x.borrado;
    return guardar(x);
  }
  async function eliminar(id) {
    var anterior = S.fichas.get(id);
    S.guardando++;
    if (refs) { S.fichas.delete(id); ultimaEscrita.delete(id); borrandose.add(id); }
    emitir();
    try {
      await escribir(function () { return FB.deleteDoc(FB.doc(refs.fichas, id)); }, function () { return eco(id, null); });
      if (anterior && esIdPortada(anterior.portada)) borrarPortada(anterior.portada);
    } catch (e) {
      if (anterior && delServidor.has(id)) S.fichas.set(id, anterior);
      e.mensaje = mensajeError(e);
      throw e;
    } finally { borrandose.delete(id); S.guardando--; emitir(); }
  }
  /* Muchos cambios de golpe (recuperar una copia, vaciar la papelera): van por grupos y un grupo detrás de otro.
     De uno en uno, con unos cientos, los últimos no llegaban a tiempo y se daban por fallidos.
     Cada cambio es { poner(lote), aplicar(), acabar(bien), id, modificado, peso }; id es el de la ficha, si lo es.
     Al primer grupo que falla se para. Devuelve cuántos cambios se han guardado. */
  /* (cada grupo hace rehacer la lista entera a la base de datos: con grupos más pequeños, una copia grande tarda el doble) */
  var EN_GRUPO = 100, PESO_GRUPO = 4000000;
  function cuantas(cambios) { return cambios.filter(function (c) { return c.id; }).length; }   /* las portadas no se cuentan */
  async function porGrupos(cambios, alAvanzar) {
    var mias = refs, hechos = 0;
    while (hechos < cambios.length) {
      var grupo = [], peso = 0;
      while (hechos + grupo.length < cambios.length && grupo.length < EN_GRUPO) {
        var c = cambios[hechos + grupo.length];
        if (grupo.length && peso + (c.peso || 0) > PESO_GRUPO) break;
        grupo.push(c); peso += c.peso || 0;
      }
      if (!refs || refs !== mias) return hechos;   /* se ha cerrado la sesión a medias */
      var bien = await guardarGrupo(grupo);
      if (!bien) return hechos;
      hechos += grupo.length;
      if (alAvanzar) alAvanzar(cuantas(cambios.slice(0, hechos)), cuantas(cambios));
    }
    return hechos;
  }
  async function guardarGrupo(grupo) {
    var bien = false;
    grupo.forEach(function (c) { if (c.aplicar) c.aplicar(); });
    emitir();
    try {
      await escribir(function () {
        var lote = FB.writeBatch(refs.fichas.firestore);
        grupo.forEach(function (c) { c.poner(lote); });
        return lote.commit();
      }, function () {
        return Promise.all(grupo.filter(function (c) { return c.id; }).map(function (c) { return eco(c.id, c.modificado); }));
      }, function (e) { S.errorGuardado = mensajeError(e); });   /* apuntado sin conexión, y al subirlo no se ha aceptado */
      bien = true;
    } catch (e) { console.warn("grupo", e); }
    grupo.forEach(function (c) { if (c.acabar) c.acabar(bien); });
    emitir();
    return bien;
  }

  /* Guarda varias fichas de golpe. Devuelve las que se han guardado, tal como han quedado; si no son todas, lanza un
     error con .mensaje y .guardadas. Las que esta versión no entiende no se tocan. deFondo: lo hace la web por su cuenta
     (las portadas que faltan): no cuenta como haberlas tocado, así que en Inicio siguen en su sitio, ni dice «Guardando…». */
  async function guardarVarias(fichas, deFondo) {
    if (!refs) throw { mensaje: t("No hay ninguna sesión abierta y no se puede guardar. Vuelve a entrar.") };
    var mias = refs, ahora = Date.now(), docs = [], buenas = [];
    fichas.forEach(function (f) {
      var anterior = S.fichas.get(f.id) || null, doc = MR.clonar(f);
      if (!MR.entendida(doc) || (anterior && !MR.entendida(anterior))) return;
      doc.v = MR.VERSION_ESQUEMA; doc.creado = doc.creado || ahora;
      doc.modificado = anterior && (deFondo || anterior.modificado >= ahora) ? (anterior.modificado || 0) + 1 : ahora;
      docs.push({
        id: doc.id, modificado: doc.modificado, peso: JSON.stringify(doc).length,
        poner: function (lote) { lote.set(FB.doc(mias.fichas, doc.id), MR.clonar(doc)); },
        aplicar: function () { S.fichas.set(doc.id, doc); ultimaEscrita.set(doc.id, doc); borrandose.delete(doc.id); },
        acabar: function (bien) {
          if (ultimaEscrita.get(doc.id) === doc) ultimaEscrita.delete(doc.id);
          if (bien) { buenas.push(doc); return; }
          if (refs !== mias || delServidor.get(doc.id) === doc.modificado || S.fichas.get(doc.id) !== doc) return;
          var real = fotoFichas.get(doc.id) || anterior;
          if (real) S.fichas.set(doc.id, real); else S.fichas.delete(doc.id);
        }
      });
    });
    if (!deFondo) { S.guardando++; emitir(); }
    try {
      var fallos = docs.length - await porGrupos(docs);
      if (fallos) throw { mensaje: t("No se han podido cambiar {n} fichas. Vuelve a intentarlo.", { n: fallos }), guardadas: buenas };
      return buenas;
    } finally { if (!deFondo) { S.guardando--; emitir(); } }
  }

  async function eliminarVarias(ids) {
    if (!ids.length) return;
    if (!refs) throw { mensaje: t("No hay ninguna sesión abierta y no se puede guardar. Vuelve a entrar.") };
    var mias = refs, fuera = new Set(ids), usadas = new Set(), quitadas = new Set();
    S.fichas.forEach(function (f) { if (!fuera.has(f.id)) usadas.add(f.portada); });
    var cambios = ids.map(function (id) {
      var anterior = S.fichas.get(id), portada = anterior && esIdPortada(anterior.portada) && !usadas.has(anterior.portada) && !quitadas.has(anterior.portada) ? anterior.portada : null;
      if (portada) quitadas.add(portada);
      return {
        id: id, modificado: null,
        poner: function (lote) { lote.delete(FB.doc(mias.fichas, id)); if (portada) lote.delete(FB.doc(mias.portadas, portada)); },
        aplicar: function () { S.fichas.delete(id); ultimaEscrita.delete(id); borrandose.add(id); },
        acabar: function (bien) {
          borrandose.delete(id);
          if (bien && portada) portadas.delete(portada);
          if (!bien && refs === mias && anterior && delServidor.has(id)) S.fichas.set(id, anterior);
        }
      };
    });
    S.guardando++; emitir();
    try {
      var fallos = ids.length - await porGrupos(cambios);
      if (fallos) throw { mensaje: t("No se han podido borrar {n} fichas. Vuelve a intentarlo.", { n: fallos }) };
    } finally { S.guardando--; emitir(); }
  }
  /* Lo que lleva más de 30 días en la papelera se borra del todo. */
  function purgarPapelera() {
    var limite = Date.now() - MR.DIAS_PAPELERA * 86400000;
    var caducadas = [];
    S.fichas.forEach(function (f) { if (f.borrado && f.borrado < limite) caducadas.push(f.id); });
    if (caducadas.length) eliminarVarias(caducadas).catch(function () {});
  }

  /* cambios puede ser un objeto o una función que recibe los ajustes actuales y devuelve los cambios. */
  async function guardarAjustes(cambios) {
    var base = S.ajustes || {};
    var c = typeof cambios === "function" ? cambios(base) : cambios;
    var nuevo = Object.assign({}, base, c, { v: MR.VERSION_ESQUEMA, modificado: Date.now() });
    S.guardando++;
    if (refs) S.ajustes = nuevo;
    emitir();
    try {
      await escribir(function () { return FB.setDoc(refs.ajustes, MR.clonar(nuevo)); });
    } catch (e) {
      e.mensaje = mensajeError(e);
      throw e;
    } finally { S.guardando--; emitir(); }
  }

  /* Idioma: se aplica al momento en este dispositivo y se guarda para los demás. */
  function elegirIdioma(id) {
    idiomaVisto = id;
    MR.ponerIdioma(id);
    return guardarAjustes({ idioma: id });
  }

  /* Opciones añadidas por ti a las listas de género, plataforma, cocina… */
  function opcionesPropias(lista) {
    var o = S.ajustes && S.ajustes.opciones;
    return (o && Array.isArray(o[lista]) && o[lista]) || [];
  }
  function anadirOpcion(lista, valor) {
    valor = String(valor || "").trim();
    if (!valor) return Promise.resolve();
    return guardarAjustes(function (base) {
      var o = Object.assign({}, base.opciones || {});
      var l = (o[lista] || []).slice();
      if (!l.some(function (x) { return MR.mismoTexto(x, valor); })) l.push(valor);
      o[lista] = l;
      return { opciones: o };
    });
  }
  function quitarOpcion(lista, valor) {
    return guardarAjustes(function (base) {
      var o = Object.assign({}, base.opciones || {});
      o[lista] = (o[lista] || []).filter(function (x) { return !MR.mismoTexto(x, valor); });
      if (!o[lista].length) delete o[lista];
      return { opciones: o };
    });
  }

  /* ---------- portadas ----------
     ficha.portada es la dirección https de una imagen o el identificador de una imagen subida por ti,
     que se guarda aparte (usuarios/<uid>/portadas/<id>) para que la lista de fichas siga siendo ligera. */
  var portadas = new Map();   // id → datos de la imagen ("" si no existe)
  var pidiendo = new Map();
  function esIdPortada(x) { return typeof x === "string" && /^[A-Za-z0-9_-]{6,80}$/.test(x); }
  function esEnlacePortada(x) { return typeof x === "string" && /^https:\/\/\S+$/.test(x); }
  function portadaLista(id) { return portadas.has(id) ? portadas.get(id) : null; }
  function cargarPortada(id) {
    if (portadas.has(id)) return Promise.resolve(portadas.get(id));
    if (!refs || !esIdPortada(id)) return Promise.resolve("");
    if (pidiendo.has(id)) return pidiendo.get(id);
    var ref = FB.doc(refs.portadas, id);
    var p = FB.getDocFromCache(ref).catch(function () { return FB.getDoc(ref); }).then(function (d) {
      var datos = d.exists() ? (d.data().datos || "") : "";
      if (typeof datos !== "string" || !/^data:image\//.test(datos)) datos = "";
      portadas.set(id, datos);
      pidiendo.delete(id);
      return datos;
    }, function (e) { pidiendo.delete(id); console.warn("portada", e); return ""; });
    pidiendo.set(id, p);
    return p;
  }
  function leerComoDatos(blob) {
    return new Promise(function (ok, mal) {
      var l = new FileReader();
      l.onload = function () { ok(String(l.result)); };
      l.onerror = function () { mal(l.error || new Error("lectura")); };
      l.readAsDataURL(blob);
    });
  }
  async function subirImagen(blob) {
    var fallo = t("No se ha podido subir la imagen. Vuelve a intentarlo.");
    if (!refs) throw { mensaje: t("No hay ninguna sesión abierta y no se puede guardar. Vuelve a entrar.") };
    var datos;
    try { datos = await leerComoDatos(blob); } catch (e) { throw { mensaje: fallo }; }
    if (!/^data:image\//.test(datos)) throw { mensaje: t("Ese archivo no es una imagen que pueda usar.") };
    if (datos.length > 950000) throw { mensaje: t("La imagen pesa demasiado incluso reducida. Prueba con otra.") };
    var id = MR.nuevoId();
    try {
      await escribir(function () { return FB.setDoc(FB.doc(refs.portadas, id), { datos: datos, creado: Date.now() }); });
    } catch (e) { console.warn("imagen", e); throw { mensaje: fallo }; }
    portadas.set(id, datos);
    return id;
  }
  /* Quita una imagen subida que ya no usa ninguna ficha. */
  function borrarPortada(id) {
    if (!refs || !esIdPortada(id)) return;
    var enUso = false;
    S.fichas.forEach(function (f) { if (f.portada === id) enUso = true; });
    if (enUso) return;
    portadas.delete(id);
    escribir(function () { return FB.deleteDoc(FB.doc(refs.portadas, id)); }).catch(function (e) { console.warn("portada", e); });
  }

  /* ---------- fichas de ejemplo ---------- */
  async function cargarEjemplos() {
    var lista = MR.fichasDeEjemplo();
    var r = await Promise.all(lista.map(function (f) { return guardar(f).then(function () { return true; }, function () { return false; }); }));
    var fallos = r.filter(function (x) { return !x; }).length;
    if (fallos) throw { mensaje: t("No se han podido crear {n} fichas de ejemplo. Vuelve a intentarlo.", { n: fallos }) };
  }
  function borrarEjemplos() {
    var ids = [];
    S.fichas.forEach(function (f) { if (f.ejemplo) ids.push(f.id); });
    return eliminarVarias(ids);
  }

  /* ---------- copia de seguridad ---------- */
  async function exportar() {
    var fichas = [], ids = [];
    S.fichas.forEach(function (f) { fichas.push(MR.clonar(f)); if (esIdPortada(f.portada) && ids.indexOf(f.portada) < 0) ids.push(f.portada); });
    var imagenes = {};
    var datos = await Promise.all(ids.map(cargarPortada));
    ids.forEach(function (id, i) { if (datos[i]) imagenes[id] = datos[i]; });
    return { app: "bitacola", formato: 1, exportado: new Date().toISOString(), fichas: fichas, ajustes: S.ajustes ? MR.clonar(S.ajustes) : null, portadas: imagenes };
  }
  /* Añade las fichas de una copia. Las que ya existen solo se cambian si las de la copia son más recientes. */
  async function importar(copia, alAvanzar) {
    if (!refs) throw { mensaje: t("No hay ninguna sesión abierta y no se puede guardar. Vuelve a entrar.") };
    if (!copia || typeof copia !== "object" || !Array.isArray(copia.fichas)) throw { mensaje: t("Ese archivo no es una copia de Bitácora.") };
    var r = { nuevas: 0, actualizadas: 0, iguales: 0, descartadas: 0 };
    var imagenes = (copia.portadas && typeof copia.portadas === "object") ? copia.portadas : {};
    var mias = refs, cambios = [], tareas = [];
    copia.fichas.forEach(function (bruta) {
      var f = MR.sanearFicha(bruta);
      if (!f) { r.descartadas++; return; }
      var actual = S.fichas.get(f.id);
      if (actual && (actual.modificado || 0) >= (f.modificado || 0)) { r.iguales++; return; }
      if (actual) r.actualizadas++; else r.nuevas++;
      if (esIdPortada(f.portada)) {
        var img = imagenes[f.portada];
        if (typeof img === "string" && /^data:image\//.test(img) && img.length <= 950000) {
          portadas.set(f.portada, img);
          cambios.push({ peso: img.length, poner: function (lote) { lote.set(FB.doc(mias.portadas, f.portada), { datos: img, creado: Date.now() }); } });
        } else if (!portadas.get(f.portada)) f.portada = null;
      }
      cambios.push({
        id: f.id, modificado: f.modificado || 0, peso: JSON.stringify(f).length,
        poner: function (lote) { lote.set(FB.doc(mias.fichas, f.id), MR.clonar(f)); },
        aplicar: function () { S.fichas.set(f.id, f); ultimaEscrita.set(f.id, f); borrandose.delete(f.id); },
        acabar: function () { if (ultimaEscrita.get(f.id) === f) ultimaEscrita.delete(f.id); }
      });
    });
    if (copia.ajustes && typeof copia.ajustes === "object" && !Array.isArray(copia.ajustes)
        && (!S.ajustes || (S.ajustes.modificado || 0) < (copia.ajustes.modificado || 0))) {
      var a = {};
      if (copia.ajustes.idioma === "ca" || copia.ajustes.idioma === "es") a.idioma = copia.ajustes.idioma;
      if (copia.ajustes.leyenda && typeof copia.ajustes.leyenda === "object") a.leyenda = copia.ajustes.leyenda;
      if (copia.ajustes.opciones && typeof copia.ajustes.opciones === "object") a.opciones = copia.ajustes.opciones;
      if (typeof copia.ajustes.sugerencias === "boolean") a.sugerencias = copia.ajustes.sugerencias;
      tareas.push(guardarAjustes(a));
    }
    S.guardando++; emitir();
    try {
      var hechos = await Promise.all(tareas.map(function (p) { return p.then(function () { return true; }, function (e) { console.warn("importar", e); return false; }); }));
      if (await porGrupos(cambios, alAvanzar) < cambios.length || hechos.indexOf(false) >= 0) throw { mensaje: t("No se ha podido guardar todo lo de la copia. Vuelve a importarla: no se duplicará nada.") };
      return r;
    } finally { S.guardando--; emitir(); }
  }

  /* Vistas derivadas */
  var cache = { version: -1, activas: [], papelera: [] };
  function derivar() {
    if (cache.version === S.version) return cache;
    var activas = [], papelera = [];
    S.fichas.forEach(function (f) { (f.borrado ? papelera : activas).push(f); });
    cache = { version: S.version, activas: activas, papelera: papelera };
    return cache;
  }

  MR.store = {
    estado: S,
    suscribir: suscribir,
    iniciar: iniciar,
    reintentar: reintentar,
    guardar: guardar,
    guardarVarias: guardarVarias,
    /* true si lo último guardado quedó apuntado en este dispositivo a la espera de conexión */
    ultimaFueLocal: function () { return ultimaLocal; },
    alRechazar: function (fn) { alRechazar = fn; },
    aPapelera: aPapelera,
    restaurar: restaurar,
    eliminar: eliminar,
    eliminarVarias: eliminarVarias,
    guardarAjustes: guardarAjustes,
    cargarEjemplos: cargarEjemplos,
    borrarEjemplos: borrarEjemplos,
    activas: function () { return derivar().activas; },
    papelera: function () { return derivar().papelera; },
    ficha: function (id) { return S.fichas.get(id) || null; },
    elegirIdioma: elegirIdioma,
    opcionesPropias: opcionesPropias,
    anadirOpcion: anadirOpcion,
    quitarOpcion: quitarOpcion,
    subirImagen: subirImagen,
    borrarPortada: borrarPortada,
    cargarPortada: cargarPortada,
    portadaLista: portadaLista,
    esIdPortada: esIdPortada,
    esEnlacePortada: esEnlacePortada,
    exportar: exportar,
    importar: importar,
    refrescarUsuario: function () { var u = MR.nube.usuario(); if (u) { ponerUsuario(u); emitir(); } },
    /* Escala de notas: la que hayas escrito tú; si no, la original en el idioma elegido. */
    leyendaOriginal: function () {
      var l = {};
      Object.keys(MR.LEYENDA_DEFECTO).forEach(function (k) { l[k] = t(MR.LEYENDA_DEFECTO[k]); });
      return l;
    },
    leyenda: function () { return Object.assign(MR.store.leyendaOriginal(), (S.ajustes && S.ajustes.leyenda) || {}); }
  };
})();
