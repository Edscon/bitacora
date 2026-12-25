/* Lo que ya tienes. Fichas repetidas: la misma obra o el mismo sitio apuntados dos veces, a veces con otro nombre; se encuentran solas y tú
   decides si se juntan o si son cosas distintas (las que sobran van a la papelera). Y lo que escribes de algo que ya está («Voy por el
   capítulo 8 de The Bear»), que se pone en su ficha en vez de hacer otra. */
(function () {
  "use strict";
  var P = window.htmPreact, html = P.html, useState = P.useState, t = MR.t, U = MR.ui;
  var DISTINTAS = "repetidas-no";   /* en este dispositivo: los pares que has dicho que son cosas distintas */
  var ORDEN = ["terminado", "al_dia", "en_curso", "abandonado", "pendiente"];

  function par(a, b) { return [a.id, b.id].sort().join("+"); }
  /* Dos cosas que se llaman igual, ¿son la misma? Por el año, quién la hizo y dónde está (el punto o, si no, la ciudad), si las dos lo dicen:
     -1, son distintas; 0, no se sabe; más, cuanto más coinciden («Frank Herbert» con «Brian Herbert», solo a medias). */
  MR.coinciden = function (a, b) {
    var x = a.det || {}, y = b.det || {}, n = 0;
    function palabras(v) { return MR.claveTitulo(v).split(" ").filter(function (w) { return w.length > 1; }); }
    if (MR.puntoValido(x.punto) && MR.puntoValido(y.punto)) return MR.traer.mismoSitio(x, y) ? 2 : -1;
    if (x.estreno && y.estreno) {
      var d = Math.abs(x.estreno - y.estreno);
      if (d > 1) return -1;
      n += 2 - d;
    }
    return ["autor", "director", "ciudad"].every(function (k) {
      var u = palabras(x[k]), v = palabras(y[k]), comunes = u.filter(function (w) { return v.indexOf(w) >= 0; }).length;
      if (!u.length || !v.length) return true;
      n += comunes === u.length ? 2 : 1;
      return comunes > 0;
    }) ? n : -1;
  };
  /* → [[ficha, ficha…]…]. Los viajes no cuentan: se puede ir dos veces al mismo sitio. */
  MR.repetidas = function (fichas) {
    var no = MR.local.leer(DISTINTAS, []), por = {}, grupos = [];
    if (!Array.isArray(no)) no = [];
    fichas.forEach(function (f) {
      if (f.ejemplo || f.borrado || f.categoria === "viajes" || !MR.entendida(f) || MR.claveTitulo(f.titulo).length < 2) return;
      var claves = [f.titulo].concat(MR.otrosNombres(f)).map(function (n) { return f.categoria + "|" + MR.claveObra(n); }), g = null;
      claves.forEach(function (k) {
        g = g || (por[k] || []).find(function (l) { return l.every(function (x) { return MR.coinciden(x, f) >= 0 && no.indexOf(par(x, f)) < 0; }); });
      });
      if (g) g.push(f); else { g = [f]; grupos.push(g); }
      claves.forEach(function (k) { por[k] = por[k] || []; if (por[k].indexOf(g) < 0) por[k].push(g); });
    });
    return grupos.filter(function (l) { return l.length > 1; });
  };

  function vacio(v) { return v === null || v === undefined || v === "" || (Array.isArray(v) && !v.length); }
  /* Varias fichas de lo mismo → una. Se queda la terminada más antigua; las otras veces que la terminaste, con otra fecha,
     pasan a ser repeticiones, y de lo demás se rellena lo que falte. No se pierde ninguna nota ni opinión. */
  MR.juntarFichas = function (lista) {
    var l = lista.slice().sort(function (a, b) {
      return ORDEN.indexOf(a.estado) - ORDEN.indexOf(b.estado) || (MR.claveFecha(MR.fechaPrincipal(a)) || "9").localeCompare(MR.claveFecha(MR.fechaPrincipal(b)) || "9") || (a.creado || 0) - (b.creado || 0);
    });
    return enUna(MR.clonar(l[0]), l.slice(1).map(MR.clonar));
  };
  function enUna(f, otras) {
    var veces = MR.vecesDe(f).slice();
    f.det = f.det || {};
    otras.forEach(function (x) {
      var dia = MR.fechaPrincipal(x), opinion = String(x.opinion || "").trim(), nota = vacio(x.nota) ? null : x.nota;
      if (x.estado === "terminado" && f.estado === "terminado" && dia && MR.fechaPrincipal(f) && dia !== MR.fechaPrincipal(f)) {
        var ya = veces.find(function (v) { return v.fecha === dia; });
        if (!ya) veces.push({ fecha: dia, nota: nota, comentario: opinion });
        else { if (vacio(ya.nota)) ya.nota = nota; if (!ya.comentario) ya.comentario = opinion; else if (opinion && ya.comentario !== opinion) ya.comentario += "\n\n" + opinion; }
      } else {
        if (vacio(f.nota) && nota !== null) { f.nota = nota; f.veredicto = x.veredicto; f.veredictoManual = x.veredictoManual; f.subnotas = x.subnotas; }
        else if (nota !== null && nota !== f.nota) opinion = "★ " + MR.fmtNota(nota) + (opinion ? " · " + opinion : "");   /* otra nota para la misma vez: queda escrita */
        if (opinion && f.opinion !== opinion) f.opinion = f.opinion ? f.opinion + "\n\n" + opinion : opinion;
        if (vacio(f.fin) && f.estado !== "en_curso" && x.fin) f.fin = x.fin;
        if (vacio(f.inicio) && x.inicio && (!f.fin || x.inicio <= f.fin)) f.inicio = x.inicio;
      }
      MR.vecesDe(x).forEach(function (v) { if (!v.fecha || !veces.some(function (w) { return w.fecha === v.fecha; })) veces.push(v); });
      Object.keys(x.det || {}).forEach(function (k) {
        if (vacio(f.det[k])) f.det[k] = x.det[k];
        else if (k === "horas" && x.det[k] > f.det[k]) f.det[k] = x.det[k];
        else if (k === "voy" && x.det.voy.u === f.det.voy.u && (x.det.voy.t || 0) === (f.det.voy.t || 0) && x.det.voy.n > f.det.voy.n) f.det.voy = x.det.voy;
      });
      ["etiquetas", "con"].forEach(function (k) { f[k] = (f[k] || []).concat((x[k] || []).filter(function (e) { return (f[k] || []).indexOf(e) < 0; })); });
      ["portada", "recomendado", "motivo"].forEach(function (k) { if (vacio(f[k])) f[k] = x[k]; });
      f.favorito = f.favorito || x.favorito;
    });
    if (veces.length) f.veces = veces;
    return MR.prepararFicha(f);
  }
  async function juntar(grupos) {
    var cambios = [], ahora = Date.now();
    grupos.forEach(function (g) {
      var una = MR.juntarFichas(g);
      cambios.push(una);
      g.forEach(function (f) { if (f.id !== una.id) cambios.push(Object.assign(MR.clonar(f), { borrado: ahora })); });
    });
    var hechas = await MR.store.guardarVarias(cambios);
    MR.avisar(MR.plural(grupos.length, "ficha juntada", "fichas juntadas"), { accion: { texto: t("Deshacer"), hacer: function () {
      /* solo las que nadie ha vuelto a tocar desde entonces */
      var igual = function (f) { var d = hechas.find(function (x) { return x.id === f.id; }), a = MR.store.ficha(f.id); return d && a && a.modificado === d.modificado; };
      MR.store.guardarVarias(grupos.filter(function (g) { return g.every(igual); }).reduce(function (l, g) { return l.concat(g); }, [])).catch(MR.avisarFallo);
    } } });
  }

  /* ---------------- Poner al día lo que ya tienes ---------------- */
  /* La ficha que tienes de lo mismo, también si la apuntaste con su título en otro idioma, o null (de otro año o de otra ciudad no es la misma).
     Si hay varias, la que se llama justo así, la que más casa y, de esas, la que tienes en marcha. salvo: el id de una que no cuenta */
  MR.laTuya = function (f, salvo) {
    var mias = MR.store.activas().filter(function (x) { return !x.ejemplo; }), k = MR.claveTitulo(f.titulo), l = [];
    function igual(x) { return MR.claveTitulo(x.titulo) === k; }
    [f.titulo].concat(MR.otrosNombres(f)).forEach(function (n) { MR.mismoTitulo(mias, n, f.categoria, salvo).forEach(function (x) { if (l.indexOf(x) < 0 && MR.coinciden(x, f) >= 0) l.push(x); }); });
    return l.sort(function (a, b) { return igual(b) - igual(a) || MR.coinciden(b, f) - MR.coinciden(a, f) || MR.enMarcha(b.estado) - MR.enMarcha(a.estado); })[0] || null;
  };
  /* ¿Tienes alguna que se llame de una de esas maneras? Para preguntarlo de muchas seguidas, a cada letra que se escribe: los títulos de una saga */
  var claves = null, deCuales = null;
  MR.yaTienes = function (categoria, nombres) {
    var mias = MR.store.activas();
    if (deCuales !== mias) { deCuales = mias; claves = new Set(mias.filter(function (x) { return !x.ejemplo; }).map(function (x) { return x.categoria + "|" + MR.claveObra(x.titulo); })); }
    return nombres.some(function (n) { return claves.has(categoria + "|" + MR.claveObra(n)); });
  };
  /* Por dónde vas ahora en f, según n, que es de lo mismo: { n, t, u }, o null si no cambia. o: lo de MR.alDia */
  function avance(f, n, o) {
    var a = MR.progreso(f), b = MR.progreso(n), s = o.suma, q = o.quedan, x;
    if (!a || !b) return null;
    if (q) {   /* («me quedan 50 páginas»: se sabe por dónde vas si se sabe cuántas tiene) */
      x = MR.totalDe(f, q.u);
      return x > q.n && !(a.u === q.u && a.n >= x - q.n) ? { n: x - q.n, t: null, u: q.u } : null;
    }
    if (b.n === null) return null;
    if (o.sinUnidad && a.u === "tomo" && b.n <= 120) b.u = a.u;   /* («voy por el 29», si lo cuentas por tomos) */
    var vistas = a.campo.temporada && a.t === null ? Math.floor(Number(f.det && f.det.temporadas)) || 0 : 0;   /* (las temporadas que ya has visto, si no se sabe por dónde vas) */
    if (s && a.n !== null && (b.t === null || b.t === a.t)) {   /* («3 capítulos de la tercera», si vas por la segunda, no se suman) */
      if (s.u !== a.u && !(o.sinUnidad && a.u === "tomo")) return null;
      x = { n: a.n + s.n, t: a.t, u: a.u };
      /* «He jugado 40 horas», si llevas 30, no son 40 más: eso es lo que llevas. Y nunca más de las que tiene */
      if (!s.mas && s.n > a.n && (s.u === "hora" || (a.total && x.n > a.total))) x.n = s.n;
      if (a.total && a.n <= a.total) x.n = Math.min(x.n, a.total);
    } else {
      x = { n: b.n, t: b.t, u: b.u };
      if (x.u === "porcentaje" && a.u !== x.u && a.n !== null && a.total) { x.n = Math.round(a.total * x.n / 100); x.u = a.u; }   /* («voy por la mitad», si se cuenta por páginas) */
      if (o.adelante && a.n !== null && (x.u !== a.u || (a.t !== null && x.t === null && (o.parte || x.n < a.n)))) return null;
      if (x.t === null && a.t !== null) x.t = a.t + (x.n < a.n ? 1 : 0);   /* (sin decir la temporada: la de ahora o, si el número es menor, la siguiente) */
      else if (x.t === null && vistas && a.n === null) x.t = vistas + 1;
      else if (x.t !== null && x.t === a.t && x.n === 1) return null;   /* «Voy por la temporada 2», y ahí ibas */
    }
    var va = a.n === null || x.u !== a.u || (x.t || 0) > (a.t || 0) || ((x.t || 0) === (a.t || 0) && x.n > a.n), igual = x.n === a.n && x.u === a.u && (x.t || 0) === (a.t || 0);
    return igual || (o.adelante && !va) ? null : x;
  }
  /* Lo que cambia en una ficha tuya (f) con lo que se acaba de decir de lo mismo (n, una ficha entendida): el estado, por dónde vas, la nota…
     → { ficha (lista para guardar), estado, avance, temporadas, nota (tenia: la que quita), veredicto, con, recomendado, favorito, opinion (los que
     cambian), donde (los datos de DONDE que no tenía), preguntar (falta la nota: mejor en el formulario) }, o null si no cambia nada. Otra vez que
     la terminas no es un cambio: es una repetición.
     o: { suma, quedan, sinUnidad y supuesto (los de MR.frase), dice (los datos que dice la frase o el enlace), sinDia: la fecha de n es la que sale sola, adelante: es
     de una lista, solo se pone lo que falta y lo que va por delante, parte: es solo una temporada } */
  var DONDE = ["punto", "mapa", "direccion", "ciudad", "enlace", "plataforma", "donde"];
  MR.alDia = function (f, n, o) {
    o = o || {};
    if (!MR.entendida(f)) return null;
    var e = n.estado, ya = f.estado === "terminado", campo = MR.campoProgreso(f.categoria), pr = MR.progreso(f) || {}, va = e !== "pendiente" && avance(f, n, o), r = {}, x, y;
    if (va && o.quedan) n = Object.assign({}, n, { opinion: n.opinion.replace(o.quedan.dicho, "").replace(/^[\s.]+/, "") });   /* (lo que queda ya lo dice por dónde vas) */
    var soloParte = o.parte && MR.enMarcha(f.estado);   /* (de una serie que sigues, una temporada acabada solo puede decir por dónde vas) */
    var antes = Number(f.det && f.det.temporadas) || 0, vistas = Number(n.det.temporadas) || 0;
    /* (acabada, pero ha salido otra temporada o sigue el manga: no es verla otra vez) */
    var sigue = ya && !o.adelante && !o.suma && (MR.enMarcha(e) ? !!va && (va.t ? va.t > (antes || pr.t || 1) : pr.n !== null && va.u === pr.u && va.n > pr.n) : e === "terminado" && antes > 0 && vistas > antes);
    if (ya && !sigue) {
      if (e !== "pendiente" && (e !== "terminado" || !(MR.sinValorar(f) || o.supuesto) || MR.vecesDe(f).length || (!o.sinDia && n.fin && n.fin !== MR.fechaPrincipal(f)))) return null;
      va = null; vistas = 0;
    } else if (e !== f.estado && e !== "pendiente" && !soloParte && !(e === "en_curso" && f.estado === "al_dia") && !(o.adelante && (e === "abandonado" || f.estado === "abandonado" || f.estado === "al_dia"))) r.estado = e;
    if (va) r.avance = va;
    if (vistas > Math.max(antes, (pr.t || 1) - 1) && (r.estado || f.estado) !== (sigue ? "" : "terminado")) r.temporadas = vistas;
    if (e !== "pendiente" && !soloParte && !(o.adelante && (!vacio(f.nota) || f.veredicto))) {
      if (!vacio(n.nota) && n.nota !== f.nota && !(sigue && !vacio(f.nota))) { r.nota = n.nota; if (!vacio(f.nota)) r.tenia = f.nota; }
      else if (vacio(n.nota) && n.veredicto && n.veredicto !== f.veredicto && !sigue) r.veredicto = n.veredicto;
    }
    if (!ya && !o.adelante) {
      var otros = (n.con || []).filter(function (z) { return (f.con || []).indexOf(z) < 0; }), opinion = String(n.opinion || "").trim();
      if (otros.length) r.con = otros;
      if (n.recomendado && !f.recomendado) r.recomendado = n.recomendado;
      if (n.favorito && !f.favorito) r.favorito = true;
      if (opinion && !(e === "pendiente" && MR.enMarcha(f.estado)) && String(f.opinion || "").indexOf(opinion) < 0) r.opinion = opinion;
    }
    var dice = o.dice || {}, nuevos = DONDE.filter(function (k) { return !vacio(dice[k]) && !vacio(n.det[k]) && vacio((f.det || {})[k]); });
    if (nuevos.length) r.donde = nuevos;
    if (!Object.keys(r).length) return null;
    x = MR.clonar(f); y = MR.clonar(n); x.det = x.det || {};
    if (va && dice.enlace && n.det.enlace) x.det.enlace = n.det.enlace;   /* (el de ese capítulo) */
    if (ya && e === "pendiente") { y.opinion = ""; y.con = []; }   /* (de lo ya terminado, solo se completa dónde está) */
    if (vistas > antes) x.det.temporadas = vistas;
    if (va) { if (campo.progreso) x.det[campo.id] = va.n; else x.det[campo.id] = va.t ? va : { n: va.n, u: va.u }; }
    else if (r.temporadas && pr.t && pr.t <= vistas) delete x.det[campo.id];   /* (vista entera: ahora toca la siguiente) */
    /* (si se retoma y no se sabía cuándo se empezó, desde el último día que consta: hoy no es) */
    if (r.estado) x = Object.assign(MR.alCambiarEstado(x, e), { inicio: x.inicio || (MR.enMarcha(e) && x.fin) || (o.sinDia && f.estado === "abandonado" ? null : n.inicio) || null, fin: n.fin || null });
    else if (sigue) x.fin = n.fin || x.fin;
    if (r.nota !== undefined) x = n.veredictoManual ? Object.assign({}, x, { nota: n.nota, veredicto: n.veredicto, veredictoManual: true }) : MR.conNota(x, n.nota);
    else if (r.veredicto) x = MR.conVeredicto(x, n.veredicto);
    /* lo demás que se haya dicho, donde no había nada */
    if (campo) delete y.det[campo.id];
    if (!sigue) y.nota = y.veredicto = null;   /* (la de otra temporada no quita la que tenía: queda escrita en la opinión) */
    if (o.sinDia || r.estado || ya) y.inicio = y.fin = null;
    r.ficha = enUna(x, [y]);
    r.preguntar = (r.estado === "terminado" || r.estado === "abandonado") && vacio(r.ficha.nota) && !r.ficha.veredicto;
    return r;
  };
  /* …con lo que se acaba de escribir de ella: n es la ficha entendida, y x, lo de MR.leerTitulo (null si se ha rellenado a mano). → lo que más
     pega y, si puede ser otra cosa, también: solo has dicho qué te parece y estás en ello («The Bear, un 8»), o has acabado una temporada */
  MR.cambiosCon = function (f, n, x) {
    var fr = (x && x.frase) || {}, hoy = MR.hoy(), o = { suma: fr.suma, quedan: fr.quedan, sinUnidad: fr.sinUnidad, supuesto: x ? !x.frase || fr.supuesto : false, dice: x && x.ficha.det, sinDia: !fr.cuando && (!n.inicio || n.inicio === hoy) && (!n.fin || n.fin === hoy) };
    function como(estado) { return MR.alDia(f, Object.assign({}, n, { estado: estado, inicio: null, fin: null }), o); }
    var l = [MR.alDia(f, n, o)];
    if (n.estado === "terminado" && f.estado !== "terminado") {
      if ((fr.piezas || []).some(function (z) { return /^T\d+$/.test(z); })) { l.unshift(como("al_dia")); if (!l[0] && f.estado === "al_dia") return []; }   /* (esa ya constaba) */
      else if (o.supuesto && MR.enMarcha(f.estado)) l.push(como(f.estado));
    } else if (n.estado === "abandonado" && MR.enMarcha(f.estado) && l[0] && l[0].avance) l.push(como(f.estado));   /* («Lo dejé en el 6»: puede que solo hasta ahora) */
    return l.filter(Boolean);
  };
  /* …de una cosa de una lista (x: { ficha, frase, parte }), o null: con una frase, lo mismo y, si dice un día que no consta, también otra vez;
     si no es una frase, solo lo que falta y lo que va por delante */
  MR.cambioDe = function (f, x) {
    var n = x.ficha, frase = !!x.frase && !x.frase.supuesto, r = frase ? MR.cambiosCon(f, n, x)[0] : MR.alDia(f, n, { adelante: true, parte: x.parte });
    if (r || !frase || !MR.esOtraVez(f, n, x) || !n.fin || MR.fechasDe(f).indexOf(n.fin) >= 0) return r || null;
    return Object.assign({ ficha: MR.conVez(f, MR.vezCon(n)), otraVez: true }, vacio(n.nota) ? null : { nota: n.nota });
  };
  /* …y cómo se dice: «Temporada 2, capítulo 8», «★ 7»; detras: lo de menos, «con Ana» */
  function loQueCambia(r, corto) {
    var v = r.veredicto && MR.veredicto(r.veredicto);
    return [r.avance ? MR.textoProgreso(Object.assign(MR.progreso(r.ficha), { total: null }), corto) : "", r.temporadas ? MR.plural(r.temporadas, "temporada", "temporadas") : "", r.nota === undefined ? "" : (vacio(r.tenia) ? "" : "★ " + MR.fmtNota(r.tenia) + " → ") + "★ " + MR.fmtNota(r.nota), v ? "«" + MR.nombreVeredicto(v, r.ficha.estado) + "»" : ""].filter(Boolean);
  }
  function detras(r, como) {
    como = como || function (x) { return x; };
    var l = r.donde || [], pagina = /^https?:\/\/\S+$/.test(r.opinion || "");
    return [r.con ? t("con {personas}", { personas: r.con.join(", ") }) : "", r.recomendado ? como(t("Recomendado por {quien}", { quien: r.recomendado })) : "", r.favorito ? como(t("Favorito")) : "", r.opinion && !pagina ? (r.opinion.length < 40 ? "«" + r.opinion + "»" : como(t("Comentario"))) : "",
      l.some(function (k) { return DONDE.indexOf(k) < 4; }) ? como(t("Ubicación")) : "", pagina || l.indexOf("enlace") >= 0 ? como(t("Enlace")) : ""]
      .concat(MR.cat(r.ficha.categoria).campos.filter(function (c) { return c.tipo === "eleccion" && l.indexOf(c.id) >= 0; }).map(function (c) { return MR.textoCampo(c, r.ficha.det[c.id]); })).filter(Boolean);
  }
  MR.cambiosDe = function (r, corto) { return [r.otraVez ? t("Otra vez") : r.estado ? MR.nombreEstado(r.ficha.categoria, r.estado) : ""].concat(loQueCambia(r, corto), detras(r)).filter(Boolean).join(" · "); };
  function botonDe(r) {
    var l = loQueCambia(r).map(function (x) { return /^[★«]/.test(x) ? x : MR.minus(x); });
    if (r.estado) return t("Marcar como {estado}", { estado: [MR.minus(MR.nombreEstado(r.ficha.categoria, r.estado))].concat(l).join(" · ") });
    if (r.nota !== undefined && l.length === 1) return vacio(r.tenia) ? t("Poner la nota: {n}", { n: MR.fmtNota(r.nota) }) : t("Cambiar la nota: {antes} → {n}", { antes: MR.fmtNota(r.tenia), n: MR.fmtNota(r.nota) });
    return t("Poner {que}", { que: (l.length ? l : detras(r, MR.minus)).join(" · ") });
  }

  /* Pone en tu ficha (f) uno de esos cambios y dice qué ha cambiado, con «Deshacer». p: alGuardar(ficha) (ya está), completar(ficha) (falta la nota) */
  MR.ponerCambio = async function (f, r, p) {
    if (r.preguntar) { p.completar(r.ficha); return; }
    var deshacer = await MR.traer.guardar([], [r.ficha], [f]);
    p.alGuardar(r.ficha);
    MR.avisar(f.titulo + ": " + MR.cambiosDe(r), { accion: { texto: t("Deshacer"), hacer: deshacer } });
  };
  /* …o lo apunta como otra vez: { fecha, nota, comentario } */
  MR.vezCon = function (n) {
    return { fecha: MR.fechaValida(n.fin) ? n.fin : MR.hoy(), nota: n.nota === undefined ? null : n.nota,
      comentario: [String(n.opinion || "").trim(), (n.con || []).length ? t("con {personas}", { personas: n.con.join(", ") }) : ""].filter(Boolean).join(" · ") };
  };
  /* ¿Dice la frase (x, lo de MR.leerTitulo) que la has terminado otra vez? */
  MR.esOtraVez = function (f, n, x) { return f.estado === "terminado" && n.estado === "terminado" && !!x && !!x.frase && !x.frase.supuesto; };

  /* Escribiendo algo que ya tienes: qué tienes y, en un toque, lo que se puede hacer con lo escrito. Sale en el formulario y al buscar.
     p: ficha (la tuya), dicho (la ficha entendida), cambios (los de MR.cambiosCon), alGuardar y completar (los de MR.ponerCambio),
     repetir(id, vez); y, opcionales, abrir(id), aparte() (guardarla como otra; si no se da, texto) y alPulsar(evento) */
  U.YaLaTienes = function (p) {
    var f = p.ficha, l = p.cambios, e1 = useState(false), ocupado = e1[0], setOcupado = e1[1], por = MR.enMarcha(f.estado) ? MR.minus(MR.textoProgreso(MR.progreso(f))) : "";
    async function poner(r) {
      setOcupado(true);
      try { await MR.ponerCambio(f, r, p); } catch (e) { console.warn(e); setOcupado(false); MR.avisarFallo(e); }
    }
    return html`<div class="banda duplicado" role="status" data-duplicado=${f.id} onPointerDown=${p.alPulsar}>
      <p>${t("Ya tienes «{titulo}» ({detalle}).", { titulo: f.titulo, detalle: [MR.minus(MR.nombreEstado(f.categoria, f.estado)), por || (MR.ultimaFecha(f) ? MR.fmtFecha(MR.ultimaFecha(f)) : ""),
        MR.notaDe(f) !== null ? t("nota {n}", { n: MR.fmtNota(MR.notaDe(f)) }) : ""].filter(Boolean).join(", ") })}</p>
      <div class="acciones">
        ${l.map(function (r, i) { return html`<button type="button" key=${i} class=${"boton pequeno" + (i ? " secundario" : "")} data-accion=${i ? "duplicado-poner" : "duplicado-completar"} disabled=${ocupado} onClick=${function () { poner(r); }}>
          <${U.Icono} n=${r.estado ? MR.ESTADOS[r.estado].icono : "hecho"} t=${15} />${botonDe(r)}</button>`; })}
        ${f.estado === "terminado" && !(l[0] && l[0].estado) && html`<button type="button" class=${"boton pequeno" + (l.length ? " secundario" : "")} data-accion="duplicado-repetir" onClick=${function () { p.repetir(f.id, MR.vezCon(p.dicho)); }}><${U.Icono} n="repetir" t=${15} />${t("Añadir una repetición")}</button>`}
        ${p.abrir && html`<button type="button" class="boton secundario pequeno" data-accion="duplicado-abrir" onClick=${function () { p.abrir(f.id); }}>${t("Abrir su ficha")}</button>`}
      </div>
      ${p.abrir && html`<span class="ayuda">${p.aparte ? html`${t("¿Es otra cosa?")} <button type="button" class="enlace" data-accion="duplicado-aparte" onClick=${p.aparte}>${t("Guardarla aparte")}</button>` : t("¿Es otra cosa? Sigue y se guarda aparte.")}</span>`}
    </div>`;
  };

  /* El aviso de Inicio. p: grupos (los de MR.repetidas), ver() */
  U.BandaRepetidas = function (p) {
    var grupos = p.grupos;
    return html`<div class="banda" data-banda-repetidas=${grupos.length}>
      <p>${grupos.length === 1 ? t("«{titulo}» parece estar dos veces.", { titulo: grupos[0][0].titulo }) : t("Hay {n} cosas que parecen estar repetidas.", { n: grupos.length })}</p>
      <button type="button" class="boton secundario pequeno" data-accion="ver-repetidas" onClick=${p.ver}>${t("Revisarlas")}</button></div>`;
  };
  /* p: fichas, alCerrar */
  U.HojaRepetidas = function (p) {
    var otra = useState(0)[1], grupos = MR.repetidas(p.fichas);
    var e1 = useState(false), ocupado = e1[0], setOcupado = e1[1];
    async function hacer(cuales) {
      setOcupado(true);
      try { await juntar(cuales); if (cuales.length === grupos.length) p.alCerrar(); } catch (e) { console.warn(e); MR.avisarFallo(e); }
      setOcupado(false);
    }
    function distintas(g) {
      var no = MR.local.leer(DISTINTAS, []);
      if (!Array.isArray(no)) no = [];
      g.forEach(function (a, i) { g.slice(i + 1).forEach(function (b) { no.push(par(a, b)); }); });
      MR.local.guardar(DISTINTAS, no);
      if (grupos.length === 1) p.alCerrar(); else otra(function (n) { return n + 1; });
    }
    var pie = grupos.length > 1 && html`<button type="button" class="boton" data-accion="juntar-todas" disabled=${ocupado} onClick=${function () { hacer(grupos); }}>${ocupado ? t("Guardando…") : t("Juntar todas ({n})", { n: grupos.length })}</button>`;
    return html`<${U.Hoja} titulo=${t("Fichas repetidas")} alCerrar=${p.alCerrar} pie=${pie} id="repetidas-cuerpo">
      <div class="traer-pasos">
        <p class="ayuda">${t("Al juntarlas queda una sola ficha con todo: notas, opiniones y fechas. Las otras van a la papelera.")}</p>
        ${grupos.map(function (g) {
          return html`<section key=${g[0].id} data-repetida=${g[0].titulo}><div class="lista">${g.map(function (f) {
            var n = MR.notaDe(f), d = MR.ultimaFecha(f);
            return html`<div class="fila" key=${f.id}><span class="lt-mini"><${U.Portada} ficha=${f} sinRotulo=${true} /></span>
              <span class="fila-cuerpo"><span class="fila-titulo">${f.titulo}</span><span class="fila-sub">${[t(MR.cat(f.categoria).singular), MR.nombreEstado(f.categoria, f.estado), d ? MR.fmtFecha(d) : "", n === null ? "" : "★ " + MR.fmtNota(n)].filter(Boolean).join(" · ")}</span></span></div>`; })}</div>
            <div class="acciones"><button type="button" class="boton pequeno" data-accion="juntar" disabled=${ocupado} onClick=${function () { hacer([g]); }}>${t("Juntarlas")}</button>
              <button type="button" class="enlace" data-accion="distintas" disabled=${ocupado} onClick=${function () { distintas(g); }}>${t("Son distintas")}</button></div></section>`; })}
      </div></${U.Hoja}>`;
  };
})();
