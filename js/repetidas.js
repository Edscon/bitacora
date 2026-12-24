/* Fichas repetidas: la misma obra o el mismo sitio apuntados dos veces, a veces con otro nombre. Se encuentran solas y tú
   decides si se juntan o si son cosas distintas. Las que sobran van a la papelera. */
(function () {
  "use strict";
  var P = window.htmPreact, html = P.html, useState = P.useState, t = MR.t, U = MR.ui;
  var DISTINTAS = "repetidas-no";   /* en este dispositivo: los pares que has dicho que son cosas distintas */
  var ORDEN = ["terminado", "al_dia", "en_curso", "abandonado", "pendiente"];

  function par(a, b) { return [a.id, b.id].sort().join("+"); }
  /* Dos cosas que se llaman igual, ¿son la misma? Por el año, quién la hizo y la ciudad, si las dos lo dicen: -1, son
     distintas; 0, no se sabe; más, cuanto más coinciden («Frank Herbert» con «Brian Herbert», solo a medias). */
  MR.coinciden = function (a, b) {
    var x = a.det || {}, y = b.det || {}, n = 0;
    function palabras(v) { return MR.claveTitulo(v).split(" ").filter(function (w) { return w.length > 1; }); }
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
      var claves = [f.titulo].concat(MR.otrosNombres(f)).map(function (n) { return f.categoria + "|" + MR.claveTitulo(n); }), g = null;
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
    var f = MR.clonar(l[0]), veces = MR.vecesDe(f).slice();
    f.det = f.det || {};
    l.slice(1).map(MR.clonar).forEach(function (x) {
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
  };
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
