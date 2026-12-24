/* Línea temporal: qué estaba haciendo en cada época.
   Es un gráfico con un carril por categoría: lo que dura es una barra, lo de un día es un punto,
   lo que solo tiene mes o año se pinta distinto sobre todo ese periodo, y los viajes cruzan además todos los carriles
   como una franja de fondo. En el móvil las marcas son más grandes, para el dedo. También se puede ver como lista por meses. */
(function () {
  var MR = window.MR, U = MR.ui, V = MR.vistas;
  var P = MR.P, html = P.html, useState = P.useState, useEffect = P.useEffect, useRef = P.useRef, useMemo = P.useMemo;
  var useLayoutEffect = P.useLayoutEffect || P.useEffect;
  var Icono = U.Icono, t = MR.t;
  var T = MR.tiempo = {};

  /* ======================= cuentas (sin pantalla) ======================= */
  var MS_DIA = 86400000;
  function dos(n) { return (n < 10 ? "0" : "") + n; }
  /* Los días se cuentan desde 1970 y sin horas: así el cambio de hora no descuadra nada. */
  T.dia = function (a, m, d) { return Math.round(Date.UTC(a, m - 1, d) / MS_DIA); };
  T.deFecha = function (f) { var p = f.split("-"); return T.dia(+p[0], +(p[1] || 1), +(p[2] || 1)); };
  T.aFecha = function (n) { var d = new Date(n * MS_DIA); return d.getUTCFullYear() + "-" + dos(d.getUTCMonth() + 1) + "-" + dos(d.getUTCDate()); };
  /* El periodo que cubre una fecha: un día, el mes entero o el año entero. { desde, hasta }, en días, los dos incluidos. */
  T.periodo = function (f) {
    var p = f.split("-"), a = +p[0];
    if (p.length === 1) return { desde: T.dia(a, 1, 1), hasta: T.dia(a, 12, 31) };
    if (p.length === 2) return { desde: T.dia(a, +p[1], 1), hasta: T.dia(a, +p[1] + 1, 0) };
    var d = T.dia(a, +p[1], +p[2]);
    return { desde: d, hasta: d };
  };

  /* Lo que se pinta de cada ficha: su primera vez (una barra si duró, un punto si fue cosa de un día) y, aparte, un
     punto por cada repetición. Lo pendiente no tiene fecha y no sale.
     { clave, ficha, cat, tipo: "barra" | "punto", desde, hasta (días), aprox (alguna fecha es solo mes o año),
       abierto (sigue en curso), repeticion, fecha (la que la coloca), inicio, fin, nota } */
  T.sucesos = function (fichas, hoy) {
    var hoyN = T.deFecha(hoy), lista = [];
    fichas.forEach(function (f) {
      if (f.borrado || f.estado === "pendiente") return;
      var c = MR.cat(f.categoria);
      var ini = MR.fechaValida(f.inicio) ? f.inicio : null, fin = MR.fechaValida(f.fin) ? f.fin : null;
      var base = { ficha: f, cat: f.categoria, repeticion: false, abierto: false, inicio: null, fin: null, nota: f.nota === undefined ? null : f.nota };
      if (MR.enMarcha(f.estado)) {
        if (ini) {
          var pi = T.periodo(ini);
          lista.push(Object.assign({}, base, { clave: f.id, tipo: "barra", desde: pi.desde, hasta: Math.max(hoyN, pi.desde), aprox: ini.length < 10, abierto: true, fecha: ini, inicio: ini }));
        }
      } else {
        var a = ini ? T.periodo(ini) : null, b = fin ? T.periodo(fin) : null;
        if (!c.fechaUnica && a && b && ini !== fin && b.hasta > a.desde) {
          lista.push(Object.assign({}, base, { clave: f.id, tipo: "barra", desde: a.desde, hasta: b.hasta, aprox: ini.length < 10 || fin.length < 10, fecha: fin, inicio: ini, fin: fin }));
        } else if (fin || ini) {
          var d = fin || ini, pd = T.periodo(d);
          lista.push(Object.assign({}, base, { clave: f.id, tipo: "punto", desde: pd.desde, hasta: pd.hasta, aprox: d.length < 10, fecha: d }));
        }
      }
      MR.vecesDe(f).forEach(function (v) {
        if (!MR.fechaValida(v.fecha)) return;
        var pv = T.periodo(v.fecha);
        lista.push({ clave: f.id + ":" + v.id, ficha: f, cat: f.categoria, tipo: "punto", desde: pv.desde, hasta: pv.hasta, aprox: v.fecha.length < 10,
          abierto: false, repeticion: true, fecha: v.fecha, inicio: null, fin: null, nota: v.nota === undefined ? null : v.nota });
      });
    });
    return lista;
  };

  /* De qué día a qué día va el eje: años enteros, del primero con algo apuntado al de hoy (o al último, si hay algo después). */
  T.rango = function (sucesos, hoy) {
    var hoyN = T.deFecha(hoy), min = hoyN, max = hoyN;
    sucesos.forEach(function (s) { if (s.desde < min) min = s.desde; if (s.hasta > max) max = s.hasta; });
    var a1 = +T.aFecha(min).slice(0, 4), a2 = +T.aFecha(max).slice(0, 4);
    return { desde: T.dia(a1, 1, 1), hasta: T.dia(a2, 12, 31), anioDesde: a1, anioHasta: a2 };
  };

  /* Lo que se terminó, se vio o se visitó durante un viaje, por orden de día: [{ ficha, fecha, nota, repeticion }].
     Solo con días exactos, los del viaje y los de cada cosa: con un mes no se sabe si cayó dentro. */
  T.duranteViaje = function (viaje, fichas, hoy) {
    function exacta(f) { return MR.fechaValida(f) && f.length === 10; }
    var ini = viaje.inicio || viaje.fin, fin = MR.enMarcha(viaje.estado) ? hoy : viaje.fin || viaje.inicio, lista = [];
    if (viaje.estado === "pendiente" || !exacta(ini) || !exacta(fin)) return lista;
    function mirar(f, fecha, nota, repeticion) {
      if (exacta(fecha) && fecha >= ini && fecha <= fin) lista.push({ ficha: f, fecha: fecha, nota: nota === undefined ? null : nota, repeticion: repeticion });
    }
    fichas.forEach(function (f) {
      if (f.id === viaje.id || f.categoria === "viajes" || f.borrado || f.estado === "pendiente" || !MR.entendida(f)) return;
      if (!MR.enMarcha(f.estado)) mirar(f, MR.fechaPrincipal(f), f.nota, false);
      MR.vecesDe(f).forEach(function (v) { mirar(f, v.fecha, v.nota, true); });
    });
    return lista.sort(function (a, b) { return a.fecha.localeCompare(b.fecha) || MR.comparar(a.ficha.titulo, b.ficha.titulo); });
  };

  /* Los viajes que hacen de franja de fondo: los que tienen días concretos (o, como mucho, un mes aproximado).
     Uno del que solo se sabe el año taparía el año entero sin decir nada. */
  T.viajes = function (sucesos) {
    return sucesos.filter(function (s) { return s.cat === "viajes" && !s.repeticion && (!s.aprox || s.hasta - s.desde < 62); })
      .map(function (s) { return { clave: s.clave, desde: s.desde, hasta: s.hasta, aprox: s.aprox, titulo: s.ficha.titulo }; });
  };
  /* El viaje durante el que pasó algo de un día concreto (null si ninguno). */
  T.viajeDe = function (viajes, s) {
    if (s.cat === "viajes" || s.aprox || s.tipo !== "punto") return null;
    for (var i = 0; i < viajes.length; i++) if (!viajes[i].aprox && viajes[i].desde <= s.desde && s.desde <= viajes[i].hasta) return viajes[i];
    return null;
  };

  /* Píxeles por día de cada zoom: en «todo» cabe la historia entera; en «año», un año; en «mes», un mes más o menos. */
  T.escala = function (zoom, ancho, dias) {
    if (!ancho) return 1;
    return zoom === "todo" ? ancho / dias : zoom === "anio" ? ancho / 366 : Math.max(18, ancho / 31);
  };

  var MARGEN_CARRIL = 5, ANCHO_PERIODO = 28, FILAS_MINIMAS = 8, NOMBRE_MINIMO = 56;
  /* fila: alto de cada fila; barra: su alto y el ancho mínimo; celda: lo que ocupa un punto (los que caen en la misma se juntan);
     filas: las que hay para todo el gráfico, entre todos los carriles; con una sola categoría, el doble */
  T.MEDIDAS = { raton: { fila: 24, barra: 18, minimo: 6, celda: 22, filas: 100 }, dedo: { fila: 38, barra: 28, minimo: 14, celda: 28, filas: 64 } };
  T.ALTO_FILA = T.MEDIDAS.raton.fila; T.MARGEN_CARRIL = MARGEN_CARRIL;
  /* Lo que ocupa un nombre puesto al lado (la letra de .lt-fuera, con sus márgenes) */
  var lienzo = null, letra = "";
  function anchoNombre(texto, dedo) {
    if (!lienzo) { lienzo = document.createElement("canvas").getContext("2d"); letra = getComputedStyle(document.body).fontFamily; }
    lienzo.font = "600 " + (dedo ? 13 : 12) + "px " + letra;
    return Math.ceil(lienzo.measureText(texto).width) + 12;
  }
  /* El nombre de un punto o de una barra corta, a la derecha o, si no cabe, a la izquierda, sin pisar a los de su fila.
     Si no cabe entero en ningún lado, se corta; y con menos de NOMBRE_MINIMO no se pone. La que lo lleva dentro también apunta
     lo que pide su nombre y lo que tendría libre a la derecha (asoma: { pide, ancho }), para cuando solo se le vea el final. */
  function rotular(marcas, celda, fin) {
    var filas = {};
    marcas.forEach(function (m) { (filas[m.fila] = filas[m.fila] || []).push(m); });
    Object.keys(filas).forEach(function (k) {
      var l = filas[k].sort(function (a, b) { return a.x - b.x; }), libre = 0;
      function borde(m, lado) { return m.ancho ? m.x + (lado > 0 ? m.ancho : 0) : m.x + lado * celda / 2; }
      l.forEach(function (m, i) {
        var der = borde(m, 1), izq = borde(m, -1), antes = libre;
        libre = Math.max(libre, der);
        if (m.tipo === "grupo" || m.sucesos.length > 1) return;
        var pide = anchoNombre(m.sucesos[0].ficha.titulo, celda === T.MEDIDAS.dedo.celda);
        if (m.ancho >= pide + 6) { m.asoma = { pide: pide }; return; }
        var aDer = (l[i + 1] ? borde(l[i + 1], -1) : fin) - der, aIzq = izq - antes, sitio = Math.max(aDer, aIzq);
        if (sitio < pide && (sitio < NOMBRE_MINIMO || m.ancho >= 44)) return;
        var derecha = aDer >= pide || aDer >= aIzq;
        m.rotulo = { derecha: derecha, x: derecha ? der : izq, ancho: Math.min(pide, sitio) };
        if (derecha) libre = Math.max(libre, der + m.rotulo.ancho);
      });
      l.forEach(function (m, i) {
        var n = l[i + 1];
        if (m.asoma) m.asoma.ancho = Math.min(m.asoma.pide, (n ? borde(n, -1) - (n.rotulo && !n.rotulo.derecha ? n.rotulo.ancho : 0) : fin) - borde(m, 1));
      });
    });
  }
  function porFecha(a, b) { return a.desde - b.desde || a.hasta - b.hasta || MR.comparar(a.ficha.titulo, b.ficha.titulo); }

  /* Coloca los sucesos de una categoría para un zoom (ppd: píxeles por día; origen: el día del borde izquierdo).
     Los puntos van en la fila de arriba; los que caen en la misma casilla de 22 px se juntan en un grupo con su
     contador (la casilla es fija, así que al desplazarse no cambian). Las barras y los periodos aproximados (un mes
     o un año entero, una sola marca por periodo aunque tenga muchas fichas) se reparten en filas sin pisarse.
     Cada barra tiene su línea; con «conNombre», también sitio para su nombre, que va al lado si no cabe dentro.
     Si no caben en «max» filas, las barras más cortas que una casilla también se juntan en grupos. Y si aún hay más que filas, las
     que sobran se juntan en la última: «varias», una marca por año (de cerca, por mes) con las que son de entonces, o una sola
     mientras sean las mismas.
     Si el nombre no cabe en su marca y al lado hay sitio libre (hasta el día «hasta»), se pone ahí: «rotulo».
     Devuelve { filas, marcas: [{ tipo: "punto" | "grupo" | "barra" | "periodo" | "varias", x, ancho, fila, sucesos, rotulo }] }. */
  T.carril = function (sucesos, ppd, origen, medidas, hasta, max, conNombre) {
    var M = medidas || T.MEDIDAS.raton, CELDA = M.celda, ANCHO_MIN_BARRA = M.minimo, tope = max || Infinity;
    function x(d) { return (d - origen) * ppd; }
    var celdas = {}, tramos = [], periodos = {}, hayPuntos = false, marcas = [];
    sucesos.forEach(function (s) {
      var x1 = x(s.desde), x2 = x(s.hasta + 1);
      if (s.tipo === "barra") tramos.push({ tipo: "barra", x: x1, ancho: Math.max(ANCHO_MIN_BARRA, x2 - x1), sucesos: [s], casilla: x2 - x1 < CELDA && !s.abierto ? Math.floor((x1 + x2) / 2 / CELDA) : null });
      else if (s.aprox && x2 - x1 >= ANCHO_PERIODO) {
        var k = s.desde + ":" + s.hasta;
        if (!periodos[k]) { periodos[k] = { tipo: "periodo", x: x1, ancho: x2 - x1, sucesos: [], casilla: null }; tramos.push(periodos[k]); }
        periodos[k].sucesos.push(s);
      } else {
        var i = Math.floor((x1 + x2) / 2 / CELDA);
        (celdas[i] = celdas[i] || []).push({ x: (x1 + x2) / 2, s: s });
        hayPuntos = true;
      }
    });
    var filas = 0;
    /* Lo que ocupa una: su marca y, con «conNombre», el nombre que no cabe dentro: a la derecha o, si se saldría, a la izquierda. */
    function sitioDe(m) {
      var der = m.x + m.ancho, pide = conNombre && m.sucesos.length === 1 ? anchoNombre(m.sucesos[0].ficha.titulo, CELDA === T.MEDIDAS.dedo.celda) : 0;
      if (m.ancho >= pide + 6) pide = 0;
      return der + pide <= x(hasta + 1) ? { m: m, ini: m.x, fin: der + pide } : { m: m, ini: m.x - pide, fin: der };
    }
    /* cada una, en la primera fila libre; devuelve las que no caben en «max» filas */
    function repartir(max) {
      var finales = [];
      var sobran = tramos.map(sitioDe).sort(function (a, b) { return a.ini - b.ini || b.fin - a.fin; }).filter(function (s) {
        s.m.fila = finales.findIndex(function (x) { return x <= s.ini - 2; });
        if (s.m.fila < 0) s.m.fila = finales.length;
        if (s.m.fila >= max) return true;
        finales[s.m.fila] = s.fin;
      });
      filas = finales.length;
      /* de arriba abajo, según cuándo empieza la primera de cada fila (un nombre puesto delante no cuenta) */
      var primeras = finales.map(function () { return Infinity; });
      tramos.forEach(function (m) { if (m.fila < max) primeras[m.fila] = Math.min(primeras[m.fila], m.x); });
      var orden = primeras.map(function (x, i) { return i; }).sort(function (a, b) { return primeras[a] - primeras[b] || a - b; });
      tramos.forEach(function (m) { if (m.fila < max) m.fila = orden.indexOf(m.fila); });
      return sobran.map(function (s) { return s.m; });
    }
    /* las que no caben: en cada época, una marca por cada tramo seguido; si la siguiente tiene las mismas, es la misma marca */
    function juntar(sobran) {
      var epocas = {}, juntas = [], largo = ppd >= 10 ? 7 : 4;   /* («2026-12» o «2026») */
      sobran.forEach(function (m) {
        for (var s = m.sucesos[0], e, d = s.desde; d <= s.hasta; d = e.hasta + 1) {
          e = T.periodo(T.aFecha(d).slice(0, largo));
          (epocas[e.desde] = epocas[e.desde] || { ini: x(e.desde), fin: x(e.hasta + 1), de: [] }).de.push(m);
        }
      });
      Object.keys(epocas).sort(function (a, b) { return a - b; }).forEach(function (k) {
        var e = epocas[k], seguidas = [];
        e.de.forEach(function (m) {
          var ini = Math.max(m.x, e.ini), fin = Math.min(m.x + m.ancho, e.fin), u = seguidas[seguidas.length - 1];
          if (!u || ini >= u.fin + 2) seguidas.push(u = { ini: ini, fin: fin, de: [] });
          u.de.push(m); u.fin = Math.max(u.fin, fin);
        });
        seguidas.forEach(function (n) {
          var u = juntas[juntas.length - 1];
          var mismas = u && n.ini < u.fin + 2 && u.de.length === n.de.length && n.de.every(function (m) { return u.de.indexOf(m) >= 0; });
          if (mismas || u && n.ini < u.ini + CELDA + 2) {   /* (o no cabrían las dos) */
            u.fin = Math.max(u.fin, n.fin);
            n.de.forEach(function (m) { if (u.de.indexOf(m) < 0) u.de.push(m); });
          } else { if (u) u.fin = Math.min(u.fin, n.ini - 2); juntas.push(n); }
        });
      });
      return juntas.map(function (u) {
        var sola = u.de.length === 1;
        return Object.assign({}, sola ? u.de[0] : { tipo: "varias", sucesos: [].concat.apply([], u.de.map(function (m) { return m.sucesos; })) },
          { x: u.ini, ancho: Math.max(u.fin - u.ini, sola ? ANCHO_MIN_BARRA : CELDA), fila: tope - 1, parte: true });
      });
    }
    var sobran = repartir(tope);
    /* las barras cortas que comparten casilla pasan a ser un grupo, como los puntos */
    if (sobran.length) {
      var cuantas = {};
      Object.keys(celdas).forEach(function (i) { cuantas[i] = celdas[i].length; });
      tramos.forEach(function (m) { if (m.casilla !== null) cuantas[m.casilla] = (cuantas[m.casilla] || 0) + 1; });
      tramos = tramos.filter(function (m) {
        if (m.casilla === null || cuantas[m.casilla] < 2) return true;
        (celdas[m.casilla] = celdas[m.casilla] || []).push({ x: m.x + m.ancho / 2, s: m.sucesos[0] });
        hayPuntos = true;
        return false;
      });
      sobran = repartir(tope);
    }
    if (sobran.length) {
      sobran = repartir(tope - 1); filas = tope;
      tramos = tramos.filter(function (m) { return sobran.indexOf(m) < 0; }).concat(juntar(sobran));
    }
    Object.keys(celdas).forEach(function (i) {
      var ps = celdas[i], ini = +i * CELDA;
      if (ps.length === 1) marcas.push({ tipo: "punto", x: Math.min(ini + CELDA - 8, Math.max(ini + 8, ps[0].x)), ancho: 0, fila: 0, sucesos: [ps[0].s] });
      else marcas.push({ tipo: "grupo", x: ini + CELDA / 2, ancho: 0, fila: 0, sucesos: ps.map(function (p) { return p.s; }).sort(porFecha) });
    });
    tramos.forEach(function (m) {
      if (hayPuntos) m.fila++;
      if (m.tipo !== "barra") m.sucesos.sort(porFecha);
      marcas.push(m);
    });
    if (hasta) rotular(marcas, CELDA, x(hasta + 1));
    return { filas: Math.max(1, (hayPuntos ? 1 : 0) + filas), marcas: marcas };
  };

  /* Para la lista: lo que sigue en curso, aparte, y lo demás agrupado por mes, del más reciente al más antiguo.
     Lo que solo tiene año forma su propio grupo, detrás de enero de ese año. */
  T.porMeses = function (sucesos) {
    var ahora = [], grupos = {};
    sucesos.forEach(function (s) {
      if (s.abierto) { ahora.push(s); return; }
      var k = s.fecha.length >= 7 ? s.fecha.slice(0, 7) : s.fecha;
      (grupos[k] = grupos[k] || { clave: k, anio: k.slice(0, 4), mes: k.length > 4 ? +k.slice(5, 7) : 0, sucesos: [] }).sucesos.push(s);
    });
    function reciente(a, b) { return MR.claveFecha(b.fecha).localeCompare(MR.claveFecha(a.fecha)) || MR.comparar(a.ficha.titulo, b.ficha.titulo); }
    ahora.sort(reciente);
    var lista = Object.keys(grupos).map(function (k) { grupos[k].sucesos.sort(reciente); return grupos[k]; })
      .sort(function (a, b) { return MR.claveFecha(b.clave).localeCompare(MR.claveFecha(a.clave)); });
    return { ahora: ahora, grupos: lista };
  };

  /* ---------- textos ---------- */
  function mayus(s) { return s.replace(/^./, function (c) { return c.toLocaleUpperCase(MR.idioma); }); }
  T.nombreMes = function (a, m) { return mayus(MR.mesesLargos()[m - 1]) + " " + a; };
  T.textoFecha = function (s) {
    if (s.tipo === "barra") return s.abierto ? t("Desde {fecha}", { fecha: MR.fmtFecha(s.inicio) }) : MR.fmtFecha(s.inicio) + " – " + MR.fmtFecha(s.fin);
    return MR.fmtFecha(s.fecha);
  };
  function veredictoDe(s) {
    if (s.nota === null || s.nota === undefined) return null;
    return MR.veredicto(s.repeticion ? MR.veredictoDeNota(s.nota) : s.ficha.veredicto);
  }
  T.etiqueta = function (s) {
    var f = s.ficha;
    return [f.titulo, t(MR.cat(f.categoria).singular), T.textoFecha(s), s.aprox ? t("fecha aproximada") : "",
      s.repeticion ? MR.minus(t("Repetición")) : "", f.estado === "abandonado" && !s.repeticion ? MR.minus(MR.nombreEstado(f.categoria, f.estado)) : "",
      s.nota !== null && s.nota !== undefined ? t("nota {n}", { n: MR.fmtNota(s.nota) }) : ""].filter(Boolean).join(", ");
  };
  function etiquetaGrupo(m) {
    var ss = m.sucesos, c = MR.cat(ss[0].cat);
    return MR.plural(ss.length, "ficha", "fichas") + ", " + t(c.nombre) + ", " + periodoDe(ss);
  }
  /* «3 mar 2024 – 9 mar 2024», o una sola fecha si todas son la misma; «Desde…», si alguna sigue en curso. */
  function periodoDe(ss) {
    var a = ss[0].inicio || ss[0].fecha, b = ss.reduce(function (u, s) { return s.hasta > u.hasta ? s : u; }).fecha;
    if (ss.some(function (s) { return s.abierto; })) return t("Desde {fecha}", { fecha: MR.fmtFecha(a) });
    return a === b ? MR.fmtFecha(a) : MR.fmtFecha(a) + " – " + MR.fmtFecha(b);
  }

  /* ======================= piezas ======================= */
  function NotaSuceso(p) {
    var s = p.suceso;
    if (s.nota === null || s.nota === undefined) return null;
    var v = veredictoDe(s);
    return html`<span class="nota">${MR.fmtNota(s.nota)}${v && html`<${Icono} n=${v.icono} t=${15} />`}</span>`;
  }
  /* Las etiquetas pequeñas de un suceso: repetición, fecha aproximada (en la lista no: ya se lee en la fecha), abandonado y
     el viaje durante el que pasó. */
  function Detalles(p) {
    var s = p.suceso, f = s.ficha, viaje = T.viajeDe(p.viajes || [], s);
    return html`
      ${s.repeticion && html`<span class="pildora" data-detalle="repeticion"><${Icono} n="repetir" t=${12} />${t("Repetición")}</span>`}
      ${s.aprox && !p.enLista && html`<span class="pildora aprox" data-detalle="aprox">${t("Fecha aproximada")}</span>`}
      ${f.estado === "abandonado" && !s.repeticion && html`<span class="pildora" data-detalle="estado">${MR.nombreEstado(f.categoria, f.estado)}</span>`}
      ${viaje && html`<span class="pildora c8 lt-de-viaje" data-detalle="viaje"><${Icono} n="viajes" t=${12} />${t("Durante el viaje: {viaje}", { viaje: viaje.titulo })}</span>`}`;
  }

  /* El resumen que sale al pasar el ratón (o al llegar con el teclado). */
  function Resumen(p) {
    var m = p.marca, ss = m.sucesos;
    if (ss.length === 1) {
      var s = ss[0], f = s.ficha, pr = s.abierto ? MR.textoProgreso(MR.progreso(f), true) : "";
      return html`<div class="lt-resumen-int">
        <span class="lt-mini"><${U.Portada} ficha=${f} sinRotulo=${true} /></span>
        <div class="lt-resumen-texto">
          <b class="lt-resumen-titulo">${f.titulo}</b>
          <span class="fila-sub"><span>${t(MR.cat(f.categoria).singular)}</span><span>${T.textoFecha(s)}</span>${pr && html`<span>${pr}</span>`}</span>
          <span class="fila-sub"><${NotaSuceso} suceso=${s} />${(s.nota === null || s.nota === undefined) && html`<span>${s.abierto ? MR.nombreEstado(f.categoria, f.estado) : t("Sin nota")}</span>`}
            <${Detalles} suceso=${s} viajes=${p.viajes} /></span>
        </div>
      </div>`;
    }
    return html`<div class="lt-resumen-int">
      <${U.Sello} categoria=${ss[0].cat} grande=${true} />
      <div class="lt-resumen-texto">
        <b class="lt-resumen-titulo">${MR.plural(ss.length, "ficha", "fichas")} · ${periodoDe(ss)}</b>
        <span class="fila-sub">${ss.slice(0, 3).map(function (s) { return s.ficha.titulo; }).join(" · ")}${ss.length > 3 ? " · " + t("y {n} más", { n: ss.length - 3 }) : ""}</span>
        <span class="ayuda">${t("Pulsa para verlas todas.")}</span>
      </div>
    </div>`;
  }

  /* Una fila de la lista (y del desplegable de un grupo): portada pequeña, título, cuándo y nota. */
  function Fila(p) {
    var s = p.suceso, f = s.ficha, c = MR.cat(f.categoria);
    var pr = s.abierto ? MR.textoProgreso(MR.progreso(f), true) : "";
    return html`<button type="button" class="lt-item" data-suceso=${s.clave} aria-label=${T.etiqueta(s)} onClick=${function () { p.abrir(f.id); }}>
      ${p.conPortada ? html`<span class="lt-mini"><${U.Portada} ficha=${f} sinRotulo=${true} /></span>` : html`<${U.Sello} categoria=${f.categoria} />`}
      <span class="lt-item-cuerpo">
        <span class="fila-titulo">${f.titulo}</span>
        <span class="fila-sub">
          ${p.conPortada && html`<span class=${"lt-cat c" + c.slot}><${Icono} n=${c.icono} t=${13} />${t(c.singular)}</span>`}
          <span>${T.textoFecha(s)}</span>${pr && html`<span data-voy="1">${pr}</span>`}
          <${Detalles} suceso=${s} viajes=${p.viajes} enLista=${true} />
        </span>
      </span>
      <${NotaSuceso} suceso=${s} />
    </button>`;
  }

  /* ======================= el gráfico ======================= */
  var ZOOMS = ["todo", "anio", "mes"], memoria = { zoom: ZOOMS.find(function (z) { return z === MR.local.leer("zoom-tiempo", ""); }) || "anio", elegidas: [], vista: MR.local.leer("vista-tiempo", "grafico") === "lista" ? "lista" : "grafico", centro: null, conHoy: true };

  function LEYENDA() {
    return html`<ul class="lt-leyenda" aria-label=${t("Qué significa cada marca")}>
    <li><i class="lt-m-barra"></i>${t("Lo que dura: de principio a fin")}</li>
    <li><i class="lt-m-punto"></i>${t("Un día concreto")}</li>
    <li><i class="lt-m-punto repe"></i>${t("Repetición")}</li>
    <li><i class="lt-m-grupo">3</i>${t("Varias juntas: pulsa para verlas")}</li>
    <li><i class="lt-m-periodo"></i>${t("Fecha aproximada (solo mes o año)")}</li>
    <li><i class="lt-m-viaje"></i>${t("Durante un viaje")}</li>
    </ul>`;
  }

  function Grafico(p) {
    var eZ = useState(memoria.zoom), zoom = eZ[0], setZoomE = eZ[1];
    var eA = useState(0), ancho = eA[0], setAncho = eA[1];
    var eI = useState(0), izq = eI[0], setIzq = eI[1];
    var eY = useState(""), anioVisto = eY[0], setAnioVisto = eY[1];
    var eR = useState(null), resumen = eR[0], setResumen = eR[1];
    var eL = useState(null), lista = eL[0], setLista = eL[1];
    var raiz = useRef(null), vista = useRef(null), destino = useRef(null), arrastre = useRef(null), cubo = useRef(-1), panel = useRef(null), rumbo = useRef(null);
    var M = p.dedo ? T.MEDIDAS.dedo : T.MEDIDAS.raton, ALTO_FILA = M.fila, ALTO_BARRA = M.barra, CELDA = M.celda;
    var rango = p.rango, hoyN = T.deFecha(p.hoy);
    var dias = rango.hasta - rango.desde + 1;
    var ppd = T.escala(zoom, ancho, dias);
    var total = Math.max(ancho, Math.round(dias * ppd));
    function x(d) { return (d - rango.desde) * ppd; }

    /* cuánto sitio hay */
    useLayoutEffect(function () {
      var el = vista.current;
      if (!el) return;
      function medir() { var w = el.clientWidth; if (w) setAncho(w); }
      medir();
      var ro = window.ResizeObserver ? new ResizeObserver(medir) : null;
      if (ro) ro.observe(el); else window.addEventListener("resize", medir);
      return function () { if (ro) ro.disconnect(); else window.removeEventListener("resize", medir); };
    }, []);

    /* Un nombre puesto al lado no se queda suelto cuando su marca ya ha salido de la vista. Y si de una barra solo asoma el final y
       dentro no le cabe el nombre (pasado «cabe»), sale al lado; si al lado no hay sitio, se lee el principio y no el final. */
    function sinSueltos() {
      var el = vista.current;
      if (!el || !ancho) return;
      var s = el.scrollLeft;
      el.querySelectorAll(".lt-fuera, .lt-rotulo[data-cabe]").forEach(function (e) {
        var x = +e.dataset.marca, seVe = x > s && x < s + ancho, asoma = "cabe" in e.dataset && seVe && s > +e.dataset.cabe, queda = x - s - 12;
        if (e.matches(".lt-fuera")) { e.hidden = !seVe || ("cabe" in e.dataset && !asoma); return; }
        e.hidden = asoma && ("alLado" in e.dataset || queda < 24);
        e.style.maxWidth = asoma ? Math.max(0, queda) + "px" : "";
      });
    }
    useLayoutEffect(sinSueltos);

    /* Solo se pinta lo que cae cerca de lo que se ve: «izq» avanza a saltos de media pantalla. */
    function apuntar(s) {
      if (!ancho) return;
      sinSueltos();
      var centro = rango.desde + (s + ancho / 2) / ppd;
      if (zoom !== "todo") { memoria.centro = centro; memoria.conHoy = s <= x(hoyN) && x(hoyN) <= s + ancho; }   /* (con todo a la vista no se mira ninguna época en particular: al volver a acercarse, la de antes) */
      var a = zoom === "todo" ? "" : T.aFecha(Math.round(Math.max(rango.desde, Math.min(rango.hasta, centro)))).slice(0, 4);
      if (a !== anioVisto) setAnioVisto(a);
      var nueva = Math.floor(s / (ancho / 2)) * ancho / 2;   /* (en píxeles: si cambia el ancho, al girar el móvil, también cambia) */
      if (nueva !== cubo.current) { cubo.current = nueva; setIzq(nueva); }
    }
    /* Deja a la vista lo que toca: el destino de un salto o, si no hay, lo que se estaba mirando (la primera vez, hoy). */
    function colocar() {
      var el = vista.current;
      if (!el || !ancho) return;
      var d = destino.current; destino.current = null;
      var centro = d ? (d.donde === "izquierda" ? d.dia + ancho / 2 / ppd : d.dia) : memoria.centro !== null ? memoria.centro : hoyN - ancho * 0.28 / ppd;
      var s = Math.max(0, Math.min(total - ancho, x(centro) - ancho / 2));
      el.scrollLeft = s;
      apuntar(s);
    }
    useLayoutEffect(colocar, [zoom, ancho, rango.desde, rango.hasta]);

    function cerrarTodo() { if (resumen) setResumen(null); if (lista) setLista(null); }
    /* con el teclado, llegar a una ficha puede mover el gráfico: su resumen va con ella */
    function alDesplazar() {
      var el = resumen && resumen.foco;
      if (el && el === document.activeElement && el.matches(":focus-visible")) setResumen({ marca: resumen.marca, sitio: sitio(el, null), foco: el });
      else cerrarTodo();
    }
    /* si hoy estaba a la vista, se sigue mirando hoy; si se miraba otra época, esa */
    function setZoom(z) {
      if (z !== zoom && memoria.conHoy) memoria.centro = null;
      memoria.zoom = z; MR.local.guardar("zoom-tiempo", z); cerrarTodo(); setZoomE(z);
    }
    function saltar(dia, donde, otroZoom) {
      destino.current = { dia: dia, donde: donde };
      cerrarTodo();
      if (otroZoom && otroZoom !== zoom) setZoom(otroZoom); else colocar();
    }
    function irAnio(a) { saltar(T.dia(+a, 1, 1), "izquierda", zoom === "todo" ? "anio" : zoom); }
    /* Las flechas: casi una pantalla. Si se pulsan seguidas, cada paso sale de donde iba a parar el anterior
       (el desplazamiento es suave y aún estaría a medias). */
    function mover(sentido) {
      var el = vista.current, suave = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      var ahora = Date.now(), desde = rumbo.current && ahora - rumbo.current.t < 700 ? rumbo.current.x : el.scrollLeft;
      var x = Math.max(0, Math.min(total - ancho, desde + sentido * ancho * 0.8));
      rumbo.current = { x: x, t: ahora };
      el.scrollTo({ left: x, behavior: suave ? "smooth" : "auto" });
    }

    /* arrastrar con el ratón para desplazarse */
    function alBajar(e) {
      if (e.pointerType !== "mouse" || e.button !== 0 || e.target.closest("button")) return;
      /* (sobre la barra de desplazamiento no: esa ya se arrastra sola, y en sentido contrario) */
      if (e.clientY - vista.current.getBoundingClientRect().top >= vista.current.clientHeight) return;
      arrastre.current = { x: e.clientX, s: vista.current.scrollLeft, id: e.pointerId };
      try { vista.current.setPointerCapture(e.pointerId); } catch (err) {}
      vista.current.classList.add("arrastrando");
    }
    function alMover(e) { var a = arrastre.current; if (a) vista.current.scrollLeft = a.s - (e.clientX - a.x); }
    function alSoltar() {
      var a = arrastre.current;
      if (!a) return;
      arrastre.current = null;
      try { vista.current.releasePointerCapture(a.id); } catch (err) {}
      vista.current.classList.remove("arrastrando");
    }

    /* el resumen y el desplegable se colocan respecto al gráfico entero, pegados a la marca */
    function sitio(el, e) {
      var R = raiz.current.getBoundingClientRect(), Vr = vista.current.getBoundingClientRect(), r = el.getBoundingClientRect();
      var cx = e && typeof e.clientX === "number" && e.clientX ? e.clientX : Math.max(Vr.left + 12, Math.min(Vr.right - 12, r.left + r.width / 2));
      return { x: cx - R.left, arriba: r.top - R.top, abajo: r.bottom - R.top, ancho: R.width, alto: R.height };
    }
    /* (con el dedo no hay «pasar por encima»: se abre la ficha directamente) */
    function ver(m, e) { if (!lista && !p.dedo) setResumen({ marca: m, sitio: sitio(e.currentTarget, e), foco: e.type === "focus" && e.currentTarget }); }
    function pulsar(m, e) {
      setResumen(null);
      if (m.sucesos.length === 1) { setLista(null); p.abrir(m.sucesos[0].ficha.id); }
      else setLista(lista && lista.marca === m ? null : { marca: m, sitio: sitio(e.currentTarget, null) });
    }
    useEffect(function () {
      if (!lista) return;
      function fuera(e) { if (panel.current && !panel.current.contains(e.target) && !(e.target.closest && e.target.closest(".lt-marca"))) setLista(null); }
      function tecla(e) { if (e.key === "Escape") setLista(null); }
      document.addEventListener("mousedown", fuera); document.addEventListener("keydown", tecla);
      if (panel.current) { var b = panel.current.querySelector("button"); if (b) b.focus(); }
      return function () { document.removeEventListener("mousedown", fuera); document.removeEventListener("keydown", tecla); };
    }, [lista]);
    function estiloFlotante(s, anchoCaja) {
      var izquierda = Math.max(8, Math.min(s.ancho - anchoCaja - 8, s.x - anchoCaja / 2));
      return "left:" + izquierda + "px;width:" + anchoCaja + "px;" + (s.abajo + 220 > s.alto && s.arriba > 200 ? "bottom:" + (s.alto - s.arriba + 8) + "px" : "top:" + (s.abajo + 8) + "px");
    }

    /* Al bajar por un gráfico más alto que la pantalla, los años y la categoría se quedan arriba. (Con «sticky» no se puede:
       .lt-vista ya se desplaza, hacia los lados.) */
    var cuadro = useRef(null);
    useEffect(function () {
      var c = cuadro.current, principal = c.closest(".principal");
      function bajar() {
        var baja = Math.max(0, Math.min(principal.getBoundingClientRect().top - c.getBoundingClientRect().top - c.clientTop, c.offsetHeight - 120));
        c.style.setProperty("--baja", baja + "px");
        c.classList.toggle("bajado", baja > 0);
      }
      principal.addEventListener("scroll", bajar, { passive: true });
      return function () { principal.removeEventListener("scroll", bajar); };
    }, []);

    /* ---- carriles ---- */
    var enteros = useMemo(function () {
      if (!ancho) return [];
      var porCat = {};
      p.sucesos.forEach(function (s) { (porCat[s.cat] = porCat[s.cat] || []).push(s); });
      var filas = M.filas * (p.cats.length === 1 ? 2 : 1), usadas = 0, rs = [];
      function carril(i, max, conNombre) { return T.carril(porCat[p.cats[i].id] || [], ppd, rango.desde, M, rango.hasta, max, conNombre); }
      /* Las filas se reparten empezando por los carriles que piden menos; al que no le llegan, sin sitio para los nombres */
      p.cats.map(function (c, i) { return { i: i, r: carril(i, Infinity, true) }; }).sort(function (a, b) { return a.r.filas - b.r.filas; }).forEach(function (c) {
        rs[c.i] = usadas + c.r.filas <= filas ? c.r : carril(c.i, Math.max(FILAS_MINIMAS, filas - usadas));
        usadas += rs[c.i].filas;
      });
      return p.cats.map(function (c, i) { return { cat: c, marcas: rs[i].marcas, alto: rs[i].filas * ALTO_FILA + 2 * MARGEN_CARRIL }; });
    }, [p.sucesos, p.cats, ppd, rango.desde, ancho, M]);
    /* Si no se ve todo, cada carril ocupa solo las filas que se usan por aquí: las de su época más llena dejarían un hueco. Se
       mira media pantalla más a cada lado, así que lo que entra al desplazarse ya tiene su sitio. */
    var carriles = useMemo(function () {
      if (zoom === "todo") return enteros;
      return enteros.map(function (c) {
        var cerca = c.marcas.filter(function (m) { return m.x + Math.max(m.ancho, CELDA) >= izq - ancho / 2 && m.x - CELDA <= izq + 2 * ancho; }), filas = {};
        cerca.forEach(function (m) { filas[m.fila] = true; });
        var usadas = Object.keys(filas).map(Number).sort(function (a, b) { return a - b; });
        return { cat: c.cat, marcas: cerca.map(function (m) { return Object.assign({}, m, { fila: usadas.indexOf(m.fila) }); }), alto: Math.max(1, usadas.length) * ALTO_FILA + 2 * MARGEN_CARRIL };
      });
    }, [enteros, zoom, izq, ancho]);
    var altoEje = zoom === "todo" ? 30 : 52, altoPie = 26;   /* abajo queda una tira para el rótulo de «Hoy» */
    var altoTotal = altoEje, arribas = carriles.map(function (c) { var y = altoTotal; altoTotal += c.alto; return y; });
    var altoCarriles = altoTotal - altoEje;
    altoTotal += altoPie;

    /* ---- lo que cae en la ventana ---- */
    var v1 = izq - ancho, v2 = izq + 2.5 * ancho;
    var d1 = Math.max(rango.desde, Math.floor(rango.desde + v1 / ppd)), d2 = Math.min(rango.hasta, Math.ceil(rango.desde + v2 / ppd));
    var f1 = T.aFecha(d1), f2 = T.aFecha(d2), a1 = +f1.slice(0, 4), a2 = +f2.slice(0, 4);
    var anios = [], meses = [], diasEje = [];
    if (ancho) {
      for (var a = a1; a <= a2; a++) anios.push({ a: a, x: x(T.dia(a, 1, 1)), ancho: (T.dia(a + 1, 1, 1) - T.dia(a, 1, 1)) * ppd });
      if (zoom !== "todo") {
        var am = a1, mm = +f1.slice(5, 7);
        while (am < a2 || (am === a2 && mm <= +f2.slice(5, 7))) {
          meses.push({ a: am, m: mm, x: x(T.dia(am, mm, 1)), ancho: (T.dia(am, mm + 1, 1) - T.dia(am, mm, 1)) * ppd });
          mm++; if (mm > 12) { mm = 1; am++; }
        }
      }
      if (zoom === "mes") for (var d = d1; d <= d2; d++) diasEje.push({ d: d, n: +T.aFecha(d).slice(8, 10), x: x(d) });
    }
    /* en «todo», si los años quedan muy juntos solo se rotula uno de cada tantos */
    var anchoAnio = 365.25 * ppd, pasoAnio = anchoAnio >= 40 ? 1 : anchoAnio >= 20 ? 2 : anchoAnio >= 8 ? 5 : 10;
    function enVentana(m) { return m.x + Math.max(m.ancho, CELDA) >= v1 && m.x - CELDA <= v2; }

    function siAsoma(m) { return m.asoma ? { "data-marca": m.x + m.ancho, "data-cabe": m.x + m.ancho - m.asoma.pide, "data-al-lado": hayAlLado(m) ? "1" : undefined } : {}; }
    function hayAlLado(m) { return !!m.asoma && m.asoma.ancho >= NOMBRE_MINIMO; }
    function marca(m, c, arriba) {
      var s = m.sucesos[0], y = arriba + MARGEN_CARRIL + m.fila * ALTO_FILA, n = m.sucesos.length;
      var comun = { key: c.id + ":" + m.tipo + ":" + (m.tipo === "barra" || m.tipo === "punto" ? s.clave : m.tipo !== "periodo" ? Math.round(m.x) : s.desde + "-" + s.hasta) + (m.parte ? ":" + Math.round(m.x) : ""),
        onMouseEnter: function (e) { ver(m, e); }, onMouseLeave: function () { setResumen(null); },
        onFocus: function (e) { ver(m, e); }, onBlur: function () { setResumen(null); }, onClick: function (e) { pulsar(m, e); } };
      if (m.tipo === "punto") {
        return html`<button type="button" ...${comun} class=${"lt-marca lt-punto c" + c.slot + (s.aprox ? " aprox" : "") + (s.repeticion ? " repe" : "")} data-suceso=${s.clave}
          style=${"left:" + (m.x - CELDA / 2) + "px;top:" + (y + (ALTO_FILA - CELDA) / 2) + "px"} aria-label=${T.etiqueta(s)}><i></i></button>`;
      }
      if (m.tipo === "grupo") {
        return html`<button type="button" ...${comun} class=${"lt-marca lt-grupo c" + c.slot} data-grupo=${n} aria-haspopup="true" aria-expanded=${!!lista && lista.marca === m}
          style=${"left:" + (m.x - CELDA / 2) + "px;top:" + (y + (ALTO_FILA - CELDA) / 2) + "px"} aria-label=${etiquetaGrupo(m)}>${n > 99 ? "99+" : n}</button>`;
      }
      var estilo = "left:" + m.x + "px;top:" + (y + (ALTO_FILA - ALTO_BARRA) / 2) + "px;width:" + m.ancho + "px";
      if (m.tipo === "periodo") {
        return html`<button type="button" ...${comun} class=${"lt-marca lt-periodo c" + c.slot} data-periodo=${s.fecha} data-cuantas=${n} aria-haspopup=${n > 1 ? "true" : undefined}
          aria-expanded=${n > 1 ? !!lista && lista.marca === m : undefined} style=${estilo} aria-label=${n === 1 ? T.etiqueta(s) : etiquetaGrupo(m)}>
          ${!m.rotulo && html`<span class="lt-rotulo" ...${siAsoma(m)}>${n === 1 ? s.ficha.titulo : m.ancho >= 84 ? MR.plural(n, "ficha", "fichas") : n}</span>`}</button>`;
      }
      if (m.tipo === "varias") {
        return html`<button type="button" ...${comun} class=${"lt-marca lt-varias c" + c.slot + (m.ancho < 48 ? " corta" : "")} data-varias=${n} aria-haspopup="true" aria-expanded=${!!lista && lista.marca === m}
          style=${estilo} aria-label=${etiquetaGrupo(m)}><span class="lt-rotulo">${m.ancho >= 90 ? t("{n} más", { n: n }) : n}${m.ancho >= 48 && html`<${Icono} n="abajo" t=${14} />`}</span></button>`;
      }
      return html`<button type="button" ...${comun} class=${"lt-marca lt-barra c" + c.slot + (s.aprox ? " aprox" : "") + (s.abierto ? " abierto" : "") + (s.ficha.estado === "abandonado" ? " dejado" : "")}
        data-suceso=${s.clave} style=${estilo} aria-label=${T.etiqueta(s)}>${m.ancho >= 44 && !m.rotulo && html`<span class="lt-rotulo" ...${siAsoma(m)}>${s.ficha.titulo}</span>`}</button>`;
    }

    /* el nombre al lado: es el mismo de la etiqueta de su marca, así que un lector de pantalla no lo repite */
    function alLado(m, c, arriba) {
      var s = m.sucesos[0], r = m.rotulo || { derecha: true, x: m.x + m.ancho, ancho: m.asoma.ancho };
      return html`<span class=${"lt-fuera" + (r.derecha ? "" : " antes")} aria-hidden="true" data-marca=${r.x} ...${siAsoma(m)} key=${"r:" + c.id + ":" + s.clave}
        style=${"top:" + (arriba + MARGEN_CARRIL + m.fila * ALTO_FILA) + "px;height:" + ALTO_FILA + "px;line-height:" + ALTO_FILA + "px;width:" + r.ancho + "px;left:" + (r.derecha ? r.x : r.x - r.ancho) + "px"}>${s.ficha.titulo}</span>`;
    }

    var arriba = zoom === "mes" ? meses : anios;   /* el renglón de arriba del eje: bloques con el rótulo siempre a la vista */
    return html`<div class=${"lt" + (p.dedo ? " dedo" : "")} ref=${raiz} data-zoom=${zoom}>
      <div class="lt-herramientas">
        <div class="conmutador" role="group" aria-label=${t("Zoom")}>
          ${[["todo", t("Todo")], ["anio", t("Año")], ["mes", t("Mes")]].map(function (z) {
            return html`<button type="button" key=${z[0]} data-zoom=${z[0]} aria-pressed=${zoom === z[0]} onClick=${function () { setZoom(z[0]); }}>${z[1]}</button>`;
          })}
        </div>
        <div class="lt-mover">
          <button type="button" class="boton-icono" data-accion="antes" aria-label=${t("Más atrás")} disabled=${total <= ancho} onClick=${function () { mover(-1); }}><${Icono} n="izquierda" /></button>
          <button type="button" class="boton secundario pequeno" data-accion="hoy" onClick=${function () { saltar(hoyN, "centro"); }}>${t("Hoy")}</button>
          <button type="button" class="boton-icono" data-accion="despues" aria-label=${t("Más adelante")} disabled=${total <= ancho} onClick=${function () { mover(1); }}><${Icono} n="derecha" /></button>
        </div>
        <label class="lt-salto"><span class="solo-lector">${t("Ir al año")}</span>
          <select id="lt-anio" value=${anioVisto} onChange=${function (e) { if (e.target.value) irAnio(e.target.value); }}>
            ${zoom === "todo" && html`<option value="">${t("Ir al año")}</option>`}
            ${p.anios.map(function (a) { return html`<option key=${a} value=${a}>${a}</option>`; })}
          </select></label>
      </div>

      <div class="lt-cuadro" ref=${cuadro}>
        <div class="lt-nombres" aria-hidden="true">
          <div class="lt-nombre-eje" style=${"height:" + altoEje + "px"}></div>
          ${carriles.map(function (c, i) { return html`<div class="lt-nombre" key=${c.cat.id} data-carril=${c.cat.id} style=${"height:" + c.alto + "px;--arriba:" + (arribas[i] - altoEje) + "px;--alto:" + c.alto + "px"}><${U.Sello} categoria=${c.cat.id} /><span>${t(c.cat.nombre)}</span></div>`; })}
        </div>
        <div class="lt-vista" ref=${vista} tabindex="0" role="group" aria-label=${t("Línea temporal: desplázate hacia los lados para ver otras épocas")}
          onScroll=${function (e) { apuntar(e.currentTarget.scrollLeft); alDesplazar(); }}
          onPointerDown=${alBajar} onPointerMove=${alMover} onPointerUp=${alSoltar} onPointerCancel=${alSoltar}>
          <div class="lt-lienzo" style=${"width:" + total + "px;height:" + altoTotal + "px"}>
            ${ancho > 0 && html`
              ${p.viajes.filter(function (v) { return (v.hasta + 1 - v.desde) * ppd >= 3 && x(v.hasta + 1) >= v1 && x(v.desde) <= v2; /* (más estrecha sería solo una raya) */ }).map(function (v) {
                return html`<div class=${"lt-viaje" + (v.aprox ? " aprox" : "")} key=${"v" + v.clave} data-viaje=${v.clave} style=${"left:" + x(v.desde) + "px;width:" + (x(v.hasta + 1) - x(v.desde)) + "px;top:" + altoEje + "px;height:" + altoCarriles + "px"}></div>`; })}
              ${anios.map(function (y) { return html`<div class=${"lt-linea" + (zoom === "todo" ? "" : " fuerte")} key=${"la" + y.a} style=${"left:" + y.x + "px"}></div>`; })}
              ${zoom !== "todo" && meses.filter(function (m) { return m.m > 1; }).map(function (m) { return html`<div class=${"lt-linea" + (zoom === "mes" ? " fuerte" : "")} key=${"lm" + m.a + "-" + m.m} style=${"left:" + m.x + "px;top:" + (zoom === "mes" ? 0 : 26) + "px"}></div>`; })}
              ${diasEje.filter(function (d) { return d.n > 1; }).map(function (d) { return html`<div class="lt-linea" key=${"ld" + d.d} style=${"left:" + d.x + "px;top:26px"}></div>`; })}
              <div class=${"lt-hoy" + (ppd >= 8 ? " ancho" : "") + (x(hoyN) > total - 30 ? " al-final" : x(hoyN) < 30 ? " al-inicio" : "")} data-hoy=${p.hoy} style=${"left:" + x(hoyN) + "px;width:" + Math.max(2, ppd) + "px"}><span>${t("Hoy")}</span></div>

              <div class="lt-eje" style=${"height:" + altoEje + "px"}>
                ${arriba.map(function (b) {
                  var esMes = zoom === "mes", texto = esMes ? T.nombreMes(b.a, b.m) : String(b.a);
                  if (zoom === "todo" && b.a % pasoAnio !== 0) return null;
                  return html`<div class="lt-bloque" key=${"b" + b.a + "-" + (b.m || 0)} style=${"left:" + b.x + "px;width:" + (zoom === "todo" ? Math.max(b.ancho, 40) : b.ancho) + "px"}>
                    ${zoom === "todo"
                      ? html`<button type="button" class="lt-bloque-rotulo" data-anio=${b.a} title=${t("Ver {anio}", { anio: b.a })} onClick=${function () { irAnio(b.a); }}>${texto}</button>`
                      : html`<span class="lt-bloque-rotulo" data-bloque=${esMes ? b.a + "-" + dos(b.m) : b.a}>${texto}</span>`}
                  </div>`;
                })}
                ${zoom === "anio" && meses.map(function (m) {
                  return html`<button type="button" class="lt-tic" tabindex="-1" key=${"m" + m.a + "-" + m.m} data-mes=${m.a + "-" + dos(m.m)} title=${t("Ver {mes}", { mes: T.nombreMes(m.a, m.m) })}
                    style=${"left:" + m.x + "px;width:" + m.ancho + "px"} onClick=${function () { saltar(T.dia(m.a, m.m, 1), "izquierda", "mes"); }}>${p.dedo ? MR.meses()[m.m - 1].slice(0, 3) : MR.meses()[m.m - 1]}</button>`;
                })}
                ${diasEje.map(function (d) { return html`<span class=${"lt-tic" + (d.d === hoyN ? " es-hoy" : "")} key=${"d" + d.d} style=${"left:" + d.x + "px;width:" + ppd + "px"}>${d.n}</span>`; })}
              </div>

              ${carriles.map(function (c, i) {
                return html`<div class="lt-carril" key=${"c" + c.cat.id} data-carril=${c.cat.id} style=${"top:" + arribas[i] + "px;height:" + c.alto + "px"}></div>`;
              })}
              <div class="lt-carril" style=${"top:" + (altoEje + altoCarriles) + "px;height:" + altoPie + "px"}></div>
              ${carriles.map(function (c, i) { return c.marcas.filter(enVentana).map(function (m) { return marca(m, c.cat, arribas[i]); }); })}
              ${carriles.map(function (c, i) { return c.marcas.filter(function (m) { return (m.rotulo || hayAlLado(m)) && enVentana(m); }).map(function (m) { return alLado(m, c.cat, arribas[i]); }); })}
            `}
          </div>
        </div>
      </div>

      ${resumen && !lista && html`<div class="lt-resumen" role="status" style=${estiloFlotante(resumen.sitio, 300)}><${Resumen} marca=${resumen.marca} viajes=${p.viajes} /></div>`}
      ${lista && html`<div class="lt-lista" ref=${panel} role="dialog" aria-label=${etiquetaGrupo(lista.marca)} style=${estiloFlotante(lista.sitio, 320)}>
        <div class="lt-lista-cab"><b>${MR.plural(lista.marca.sucesos.length, "ficha", "fichas")}</b><span>${periodoDe(lista.marca.sucesos)}</span>
          <button type="button" class="boton-icono" aria-label=${t("Cerrar")} onClick=${function () { setLista(null); }}><${Icono} n="cerrar" t=${16} /></button></div>
        <div class="lt-lista-cuerpo">${lista.marca.sucesos.map(function (s) { return html`<${Fila} key=${s.clave} suceso=${s} viajes=${p.viajes} abrir=${function (id) { setLista(null); p.abrir(id); }} />`; })}</div>
      </div>`}

      ${p.dedo ? html`<details class="explicacion"><summary>${t("Qué significa cada marca")}<${Icono} n="abajo" t=${16} /></summary><div>${LEYENDA()}</div></details>` : LEYENDA()}
    </div>`;
  }

  /* ======================= la lista ======================= */
  var PASO = 60;
  function Lista(p) {
    var eT = useState(PASO), tope = eT[0], setTope = eT[1];
    var centinela = useRef(null), irA = useRef(null);
    var datos = useMemo(function () { return T.porMeses(p.sucesos); }, [p.sucesos]);
    var total = datos.grupos.reduce(function (n, g) { return n + g.sucesos.length; }, 0);

    useEffect(function () {
      var el = centinela.current;
      if (!el || !window.IntersectionObserver) return;
      var ob = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) setTope(function (n) { return n + PASO; }); }, { rootMargin: "400px" });
      ob.observe(el);
      return function () { ob.disconnect(); };
    }, [tope >= total]);
    useEffect(function () {
      if (!irA.current) return;
      var el = document.querySelector('.lt-anio[data-anio="' + irA.current + '"]');
      irA.current = null;
      if (el) el.scrollIntoView({ block: "start" });
    });
    function irAnio(a) {
      var antes = 0;
      for (var i = 0; i < datos.grupos.length && datos.grupos[i].anio > a; i++) antes += datos.grupos[i].sucesos.length;
      irA.current = a;
      setTope(Math.max(tope, antes + PASO));
      p.alSaltar && p.alSaltar();
    }

    /* un bloque por año (su título se queda arriba mientras se recorre) y, dentro, uno por mes */
    var quedan = tope, porAnio = [];
    datos.grupos.forEach(function (g) {
      if (quedan <= 0) return;
      var visibles = g.sucesos.slice(0, quedan); quedan -= visibles.length;
      var ultimo = porAnio[porAnio.length - 1];
      if (!ultimo || ultimo.anio !== g.anio) porAnio.push(ultimo = { anio: g.anio, meses: [] });
      ultimo.meses.push(html`<section class="lt-mes" key=${g.clave} data-mes=${g.clave}>
        <div class="lt-mes-cab"><h3>${g.mes ? T.nombreMes(g.anio, g.mes) : t("Algún momento de {anio}", { anio: g.anio })}</h3><span class="cuenta">${g.sucesos.length}</span></div>
        <div class="lt-items">${visibles.map(function (s) { return html`<${Fila} key=${s.clave} suceso=${s} viajes=${p.viajes} abrir=${p.abrir} conPortada=${true} />`; })}</div>
      </section>`);
    });
    var bloques = porAnio.map(function (a) {
      return html`<section class="lt-anio" key=${a.anio} data-anio=${a.anio}><h2 class="lt-anio-titulo" id=${"lt-anio-" + a.anio}>${a.anio}</h2>${a.meses}</section>`;
    });
    var aniosCon = [];
    datos.grupos.forEach(function (g) { if (aniosCon[aniosCon.length - 1] !== g.anio) aniosCon.push(g.anio); });

    return html`<div class="lt-listado" data-lista-tiempo="1">
      <div class="lt-herramientas">
        <label class="lt-salto"><span class="solo-lector">${t("Ir al año")}</span>
          <select id="lt-anio" value="" onChange=${function (e) { if (e.target.value) { irAnio(e.target.value); e.target.value = ""; } }}>
            <option value="">${t("Ir al año")}</option>
            ${aniosCon.map(function (a) { return html`<option key=${a} value=${a}>${a}</option>`; })}
          </select></label>
      </div>
      ${datos.ahora.length > 0 && html`<section class="lt-anio" data-anio="ahora">
        <h2 class="lt-anio-titulo">${t("Ahora mismo")}</h2>
        <div class="lt-items">${datos.ahora.map(function (s) { return html`<${Fila} key=${s.clave} suceso=${s} viajes=${p.viajes} abrir=${p.abrir} conPortada=${true} />`; })}</div>
      </section>`}
      ${bloques}
      ${tope < total && html`<div ref=${centinela}><button type="button" class="boton secundario" data-accion="mas-tiempo" onClick=${function () { setTope(tope + PASO); }}>${t("Mostrar más (quedan {n})", { n: total - tope })}</button></div>`}
    </div>`;
  }

  /* ======================= la pantalla ======================= */
  V.Tiempo = function (p) {
    var e1 = useState(memoria.elegidas), pedidas = e1[0], setPedidas = e1[1];
    var e2 = useState(memoria.vista), vista = e2[0], setVistaE = e2[1];
    var e3 = useState(function () { return window.matchMedia("(min-width: 900px)").matches; }), ancha = e3[0], setAncha = e3[1];
    useEffect(function () {
      var mq = window.matchMedia("(min-width: 900px)");
      function cambio() { setAncha(mq.matches); }
      if (mq.addEventListener) mq.addEventListener("change", cambio); else mq.addListener(cambio);
      return function () { if (mq.removeEventListener) mq.removeEventListener("change", cambio); else mq.removeListener(cambio); };
    }, []);
    function setVista(v) { memoria.vista = v; MR.local.guardar("vista-tiempo", v); setVistaE(v); }

    var hoy = MR.hoy();
    var todos = useMemo(function () { return T.sucesos(p.fichas, hoy); }, [p.fichas, hoy]);
    var rango = useMemo(function () { return T.rango(todos, hoy); }, [todos, hoy]);
    var cuentas = {};
    var total = 0;
    todos.forEach(function (s) { if (!s.repeticion) { cuentas[s.cat] = (cuentas[s.cat] || 0) + 1; total++; } });
    var cats = MR.CATEGORIAS.filter(function (c) { return cuentas[c.id]; });
    /* Sin ninguna elegida se ven todas; la primera que se pulsa se queda sola y las siguientes se suman. */
    var elegidas = pedidas.filter(function (id) { return cuentas[id]; });
    var clave = cats.map(function (c) { return c.id; }).join(",") + "|" + elegidas.join(",");
    function seVe(id) { return !elegidas.length || elegidas.indexOf(id) >= 0; }
    var visibles = useMemo(function () { return cats.filter(function (c) { return seVe(c.id); }); }, [clave]);
    var sucesos = useMemo(function () { return todos.filter(function (s) { return seVe(s.cat); }); }, [todos, clave]);
    var viajes = useMemo(function () { return T.viajes(sucesos); }, [sucesos]);
    var sinDia = MR.steam.sinDia(p.fichas).length;
    var anios = [];
    for (var a = rango.anioHasta; a >= rango.anioDesde; a--) anios.push(String(a));
    function elegir(id) {
      var n = !id ? [] : elegidas.indexOf(id) >= 0 ? elegidas.filter(function (x) { return x !== id; }) : elegidas.concat([id]);
      if (n.length === cats.length) n = [];
      memoria.elegidas = n; setPedidas(n);
    }

    if (!todos.length) {
      return html`<div class="pagina">
        <h1 class="titulo-pagina">${t("Línea temporal")}</h1>
        <${V.Vacio} titulo=${t("Aquí verás qué estabas haciendo en cada época")} anadir=${function () { p.anadir(); }} conEjemplos=${!p.fichas.length}
          texto=${t("Cada ficha con fecha aparecerá en su momento.")} />
      </div>`;
    }
    var enGrafico = vista === "grafico";
    var conmutador = html`<div class="conmutador" role="group" aria-label=${t("Cómo verla")}>
      <button type="button" data-vista-tiempo="grafico" aria-pressed=${vista === "grafico"} aria-label=${t("Gráfico")} title=${t("Gráfico")} onClick=${function () { setVista("grafico"); }}><${Icono} n="tiempo" t=${17} /></button>
      <button type="button" data-vista-tiempo="lista" aria-pressed=${vista === "lista"} aria-label=${t("Lista por meses")} title=${t("Lista por meses")} onClick=${function () { setVista("lista"); }}><${Icono} n="lista" t=${17} /></button>
    </div>`;

    return html`<div class=${"pagina lt-pagina" + (enGrafico ? " ancha" : "")}>
      <div class="cabecera-pagina lt-cab"><div><h1 class="titulo-pagina">${t("Línea temporal")}</h1></div>${conmutador}</div>
      <${U.Categorias} cats=${cats} cuentas=${cuentas} total=${total} elegidas=${elegidas} elegir=${elegir} />
      ${sinDia > 0 && seVe("videojuegos") && html`<p class="ayuda lt-falta" data-sin-dia=${sinDia}>${sinDia === 1 ? t("Un juego de Steam no sale entero: falta el día en que lo empezaste.") : t("{n} juegos de Steam no salen enteros: falta el día en que los empezaste.", { n: sinDia })}
        ${" "}<button type="button" class="enlace" data-accion="traer-dias" onClick=${function () { p.verTraer("steam", { dias: true }); }}>${t("Traerlo de Steam")}</button></p>`}
      ${enGrafico
          ? html`<${Grafico} sucesos=${sucesos} cats=${visibles} viajes=${viajes} rango=${rango} anios=${anios} hoy=${hoy} dedo=${!ancha} abrir=${p.abrir} />`
          : html`<${Lista} sucesos=${sucesos} viajes=${viajes} abrir=${p.abrir} />`}
    </div>`;
  };

  /* En el móvil, lo que no cabe en la barra de abajo. */
  V.Mas = function (p) {
    var pendientes = p.fichas.filter(function (f) { return f.estado === "pendiente"; }).length;
    function fila(ruta, icono, texto, sub, cuenta) {
      return html`<button type="button" class="fila lt-enlace" data-ir=${ruta} onClick=${function () { p.ir(ruta); }}>
        <span class="sello grande neutro"><${Icono} n=${icono} t=${20} /></span>
        <span class="fila-cuerpo"><span class="fila-titulo">${texto}</span><span class="fila-sub">${sub}</span></span>
        ${cuenta !== undefined && html`<span class="cuenta">${cuenta}</span>`}<${Icono} n="derecha" t=${18} />
      </button>`;
    }
    return html`<div class="pagina">
      <h1 class="titulo-pagina">${t("Más")}</h1>
      <div class="lista">
        ${fila("pendientes", "pendiente", t("Pendientes"), t("Lo que quieres jugar, ver, leer o visitar"), pendientes || undefined)}
        ${fila("resumen", "resumen", t("Resumen"), t("Tu año, de un vistazo"))}
        ${fila("ajustes", "ajustes", t("Ajustes"), t("Copia de seguridad, apariencia, idioma y cuenta"))}
        ${fila("papelera", "papelera", t("Papelera"), t("Lo borrado, durante {n} días", { n: MR.DIAS_PAPELERA }))}
      </div>
    </div>`;
  };
})();
