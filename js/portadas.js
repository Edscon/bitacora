/* Las portadas que faltan y, con ellas, lo que la ficha tenga vacío y la fuente sepa (el autor, el año, los géneros…). Se
   buscan solas, de fondo: se pregunta por cada ficha a las fuentes de su categoría, de una en una, y la que está clara se
   pone en cuanto sale. De las demás se pregunta al final, enseñando las que pueden ser. Lo que ya está escrito no se toca. */
(function () {
  "use strict";
  var P = window.htmPreact, html = P.html, useState = P.useState, useEffect = P.useEffect, t = MR.t, U = MR.ui, Icono = U.Icono;

  var MUCHO = 10;    /* cuántas veces más conocida tiene que ser una obra para no dudar entre las que se llaman igual */
  var CUANTAS = 4;   /* las que se enseñan cuando hay duda */
  var ENTRE = 250;   /* ms entre una ficha y la siguiente (sin prisa: son servicios gratuitos) */

  /* Las fichas de una lista a las que se les puede buscar portada */
  function sinPortada(fichas) {
    return fichas.filter(function (f) { return !f.portada && MR.entendida(f) && MR.sugerencias.hayPortadas(f.categoria) && String(f.titulo || "").trim().length >= MR.sugerencias.MIN; });
  }
  function imagenDe(s) { return MR.sugerencias.elegirImagen(s).catch(function () { return null; }); }
  /* (los géneros de algunas fuentes se piden aparte; si no llegan, se sigue sin ellos) */
  function masDe(s) { return s.completar ? s.completar().catch(function () { return {}; }) : Promise.resolve({}); }

  /* → { obra, imagen (o null), mas }: es esa, seguro. Se llama igual y no hay otra que pueda ser, o las demás no las conoce casi nadie.
       { opciones: [{ obra, imagen }] }: puede ser una de estas. null: no sale. Si no contestan, falla con { espera }; también si
       falta alguna por contestar y no está claro, menos con «conforme»: entonces vale lo que digan las demás. */
  function buscarUna(f, conforme) {
    return new Promise(function (ok, mal) {
      MR.sugerencias.buscar(f.categoria, f.titulo, function (r) {
        if (r.cargando) return;
        if (r.fallo) { mal({ espera: r.espera || 3000 }); return; }
        /* primero, las que se llaman igual; de esas, la del mismo año o autor, si la ficha lo dice */
        var k = MR.claveTitulo(f.titulo), cola = r.lista.map(function (s, i) { return { s: s, i: i, igual: MR.claveTitulo(s.titulo) === k, casa: MR.coinciden(f, s) }; })
          .sort(function (a, b) { return b.igual - a.igual || b.casa - a.casa || a.i - b.i; });
        var iguales = cola.filter(function (x) { return x.igual; }), mejores = iguales.filter(function (x) { return x.casa === iguales[0].casa; });
        var seguro = mejores.length > 0 && mejores[0].casa >= 0 && (mejores.length === 1 || mejores[0].s.fama > MUCHO * (mejores[1].s.fama || 1));
        if (r.aMedias && !seguro && !conforme) { mal({ espera: r.espera }); return; }   /* (puede que la tenga quien no ha contestado) */
        if (seguro) { var obra = mejores[0].s; Promise.all([imagenDe(obra), masDe(obra)]).then(function (x) { ok({ obra: obra, imagen: x[0], mas: x[1] }); }); return; }
        var otras = (iguales.length > 1 ? iguales : cola).slice(0, CUANTAS).map(function (x) { return x.s; });
        Promise.all(otras.map(imagenDe)).then(function (ims) {
          var l = otras.map(function (s, i) { return { obra: s, imagen: ims[i] }; }).filter(function (x) { return x.imagen; });
          if (l.length || !r.aMedias) ok(l.length ? { opciones: l } : null); else mal({ espera: r.espera });
        });
      });
    });
  }

  /* ---------- la búsqueda de fondo: una para toda la web; sigue al cambiar de pantalla y se acaba al cerrarla ---------- */
  var cola = [], enMarcha = false, oyentes = [];
  var vez = null;      /* esta búsqueda: { ids, vistas, hechas: [{ antes, modificado }] } */
  var sabido = {};     /* lo que no está claro: id → { titulo, opciones, puesta (la elegida, o null) } o { titulo, nada: true } */
  function decir() { oyentes.forEach(function (f) { f(); }); }
  /* Quien lo use se vuelve a pintar cuando hay novedades */
  function usar() {
    var tick = useState(0)[1];
    useEffect(function () {
      function otra() { tick(function (n) { return n + 1; }); }
      oyentes = oyentes.concat(otra);
      return function () { oyentes = oyentes.filter(function (f) { return f !== otra; }); };
    }, []);
  }
  function pausa(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  /* Con un formulario abierto no se cambia ninguna ficha por detrás: podría ser esa. */
  async function libre() { while (MR.portadas.quieto) await pausa(400); }
  /* (si después se le ha cambiado el título, lo que se sabía ya no vale) */
  function loSabido(f) { return sabido[f.id] && sabido[f.id].titulo === f.titulo ? sabido[f.id] : null; }
  function viva(id) { var f = MR.store.ficha(id); return f && !f.borrado && !f.portada ? f : null; }

  /* ids: las fichas (de las que ya se sabe que no están claras no se vuelve a preguntar, pero salen al final con las demás);
     sigue: la búsqueda que se quedó a medias, si es la misma */
  function buscar(ids, sigue) {
    if (!vez) vez = sigue || { ids: [], vistas: 0, hechas: [] };
    vez.ids = vez.ids.concat(ids.filter(function (id) { return vez.ids.indexOf(id) < 0; }));
    cola = cola.concat(ids.filter(function (id) { var f = viva(id); return f && !loSabido(f) && cola.indexOf(id) < 0; }));
    decir();
    if (!enMarcha) trabajar();
  }
  async function trabajar() {
    var fallos = 0, esperado = false, conforme = false;
    enMarcha = true;
    while (cola.length && MR.store.estado.fase === "listo") {
      await libre();   /* (además, pregunta a las mismas webs) */
      var f = viva(cola[0]), r = null, falla = null;
      if (!f) { cola.shift(); vez.vistas++; continue; }
      try { r = await buscarUna(f, conforme); } catch (e) { falla = e; }
      if (falla) {
        /* Esa se deja para el final y se prueba con las otras. Si fallan tres seguidas, o las que quedan, se espera lo que
           piden; si al volver siguen igual, o piden mucho, vale lo que digan las que sí contestan. Y si no dicen nada, se para. */
        cola.push(cola.shift());
        if (++fallos < Math.min(3, cola.length)) { await pausa(ENTRE); continue; }
        if (conforme) break;
        fallos = 0;
        if (esperado || falla.espera > 65000) conforme = true; else { esperado = true; await pausa(falla.espera); }
        continue;
      }
      await libre();
      fallos = 0; esperado = false; cola.shift(); vez.vistas++;
      try { await apuntar(f, r); } catch (e) { console.warn(e); MR.avisarFallo(e); cola = []; }
      decir();
      if (cola.length) await pausa(ENTRE);
    }
    enMarcha = false;
    acabar();
  }
  async function apuntar(f, r) {
    var id = f.id, a = viva(id);   /* como está ahora: puede haber cambiado mientras tanto, quizá en otro aparato */
    if (!a || a.titulo !== f.titulo || a.categoria !== f.categoria) return;
    if (!r || r.opciones) { sabido[id] = r ? { titulo: a.titulo, opciones: r.opciones, puesta: null } : { titulo: a.titulo, nada: true }; return; }
    var x = MR.sugerencias.rellenar(a, r.obra, r.imagen, r.mas);
    if (x.campos.length) { var h = await MR.store.guardarVarias([x.ficha], true); vez.hechas.push({ antes: a, modificado: h[0].modificado }); }
    if (!r.imagen) sabido[id] = { titulo: x.ficha.titulo, nada: true };   /* (es esa, pero nadie tiene su portada) */
  }
  function acabar() {
    var v = vez, quedan = cola;
    cola = []; vez = null; decir();
    if (MR.store.estado.fase !== "listo") return;
    v.hechas = v.hechas.filter(function (x) { var a = MR.store.ficha(x.antes.id); return a && !a.borrado; });   /* (puede que se haya deshecho lo que se trajo) */
    var sin = v.ids.map(viva).filter(function (f) { return f && loSabido(f); }), dudas = sin.filter(function (f) { return !loSabido(f).nada; }).length;
    var texto = [v.hechas.length ? MR.plural(v.hechas.length, "ficha completada", "fichas completadas") : "", dudas ? t("{n} por elegir", { n: dudas }) : "",
      sin.length > dudas ? t("{n} sin encontrar", { n: sin.length - dudas }) : ""].filter(Boolean).join(" · ");
    function seguir() { buscar(quedan, v); }
    if (sin.length) MR.avisar(texto, { accion: { texto: t("Ver"), hacer: function () { MR.portadas.alVer({ ids: sin.map(function (f) { return f.id; }), hechas: v.hechas, quedan: quedan.length, seguir: seguir }); } } });
    else if (quedan.length) MR.avisar(t("Han dejado de contestar. Por buscar: {n}.", { n: quedan.length }), { accion: { texto: t("Seguir buscando"), hacer: seguir } });
    else if (v.hechas.length) MR.avisar(texto, { accion: { texto: t("Deshacer"), hacer: function () { deshacer(v.hechas); } } });
  }
  /* Vuelven a estar como antes, menos las que alguien ha tocado desde entonces */
  function deshacer(hechas) {
    var l = hechas.filter(function (x) { var a = MR.store.ficha(x.antes.id); return a && !a.borrado && a.modificado === x.modificado; }).map(function (x) { return x.antes; });
    if (l.length) MR.store.guardarVarias(l, true).catch(MR.avisarFallo);
  }
  /* En una dudosa, tocar una la pone, tocar otra la cambia y volver a tocarla la quita. Se guarda al momento. */
  function elegir(id, i) {
    var s = sabido[id];
    s.puesta = s.puesta === i ? null : i; decir();
    s.turno = (s.turno || Promise.resolve()).then(async function () {
      var cual = s.puesta, a = MR.store.ficha(id);
      if (cual === (s.guardada === undefined ? null : s.guardada) || !a || a.borrado) return;
      var base = s.antes && a.modificado === s.modificado ? s.antes : a, o = cual === null ? null : s.opciones[cual];
      var h = await MR.store.guardarVarias([o ? MR.sugerencias.rellenar(base, o.obra, o.imagen, await masDe(o.obra), true).ficha : base], true);
      s.antes = base; s.modificado = h[0].modificado; s.guardada = cual;
    }).catch(function (e) { console.warn(e); s.puesta = s.guardada === undefined ? null : s.guardada; decir(); MR.avisarFallo(e); });
  }

  /* Lo que no está claro: cuál es de estas, o que no sale. p: ids, alCerrar, editar(ficha); y, si se acaba de buscar, hechas
     (las que se han completado), quedan (cuántas no se han podido buscar) y seguir() */
  U.HojaPortadas = function (p) {
    usar();
    var fichas = useState(function () { return p.ids.map(viva).filter(function (f) { return f && loSabido(f); }); })[0];   /* las de cuando se abrió */
    var dudas = fichas.filter(function (f) { return !sabido[f.id].nada; }), nada = fichas.filter(function (f) { return sabido[f.id].nada; });
    useEffect(function () { if (!fichas.length) p.alCerrar(); }, []);   /* (al volver del formulario puede que ya no falte ninguna) */
    return html`<${U.Hoja} titulo=${t("Portadas que faltan")} alCerrar=${p.alCerrar} id="portadas-cuerpo" pie=${html`<button type="button" class="boton" data-accion="portadas-listo" onClick=${p.alCerrar}>${t("Listo")}</button>`}>
      <div class="traer-pasos" data-portadas="hoja">
        ${p.hechas && p.hechas.length > 0 && html`<p role="status">${MR.plural(p.hechas.length, "ficha completada", "fichas completadas")}.${" "}
          <button type="button" class="enlace" data-accion="portadas-deshacer" onClick=${function () { deshacer(p.hechas.splice(0)); decir(); }}>${t("Deshacer")}</button></p>`}
        ${p.quedan > 0 && html`<p class="ayuda" data-quedan=${p.quedan}>${t("Han dejado de contestar. Por buscar: {n}.", { n: p.quedan })}${" "}
          <button type="button" class="enlace" data-accion="portadas-seguir" onClick=${function () { p.alCerrar(); p.seguir(); }}>${t("Seguir buscando")}</button></p>`}
        ${dudas.length > 0 && html`<section data-dudas=${dudas.length}><h3>${t("¿Cuál es la tuya?")}</h3>
          ${dudas.map(function (f) {
            var s = sabido[f.id], ahora = MR.store.ficha(f.id) || f;   /* (al elegir se corrigen las erratas del título) */
            return html`<div class="duda" key=${f.id} data-duda=${f.titulo} role="group" aria-label=${f.titulo}>
              <p class="duda-cab"><b>${ahora.titulo}</b>${s.puesta === null && html`<button type="button" class="enlace" data-accion="ninguna" onClick=${function () { sabido[f.id] = { titulo: f.titulo, nada: true }; decir(); }}>${t("Ninguna")}</button>`}</p>
              <div class="cuales">${s.opciones.map(function (o, i) {
                var otro = MR.claveTitulo(o.obra.titulo) === MR.claveTitulo(f.titulo) ? "" : o.obra.titulo;
                return html`<button type="button" class=${"cual" + (s.puesta === i ? " elegida" : "")} key=${o.obra.clave} aria-pressed=${s.puesta === i} onClick=${function () { elegir(f.id, i); }}>
                  <span class="cual-foto"><img src=${MR.sugerencias.muestra(o.imagen)} alt="" referrerpolicy="no-referrer" />${s.puesta === i && html`<span class="marca-elegir"><${Icono} n="hecho" t=${16} /></span>`}</span>
                  <span>${otro && html`<b>${otro}</b>`}${o.obra.linea || (otro ? "" : f.titulo)}</span></button>`; })}</div></div>`; })}</section>`}
        ${nada.length > 0 && html`<section data-nada=${nada.length}><h3>${t("Sin encontrar")}</h3>
          <p class="ayuda">${t("Mira si el título está bien escrito, o pon tú una foto.")}</p>
          <div class="lista">${nada.map(function (f) { return html`<div class="fila" key=${f.id}><button type="button" class="fila-cuerpo elegir-marca" data-corregir=${f.titulo} onClick=${function () { p.editar(MR.store.ficha(f.id) || f); }}>
            <${U.Sello} categoria=${f.categoria} /><span class="fila-titulo">${f.titulo}</span></button></div>`; })}</div></section>`}
      </div>
    </${U.Hoja}>`;
  };

  /* En una lista, lo que toca con las que no tienen portada: buscarlas, cómo va, o ver las que no están claras.
     p: fichas (las de la lista sin portada), ver({ ids }) */
  U.FaltanPortadas = function (p) {
    usar();
    var ids = p.fichas.map(function (f) { return f.id; });
    if (vez && ids.some(function (id) { return cola.indexOf(id) >= 0; }))
      return html`<span class="ayuda" data-buscando="1">${t("Buscando portadas… {n} de {total}", { n: Math.min(vez.vistas + 1, vez.vistas + cola.length), total: vez.vistas + cola.length })}</span>`;
    var nuevas = p.fichas.filter(function (f) { return !loSabido(f); });
    return html`<button type="button" class="enlace" data-accion="portadas" data-sabidas=${ids.length - nuevas.length} onClick=${function () { if (nuevas.length) buscar(ids); else p.ver({ ids: ids }); }}>
      ${nuevas.length ? t("Buscar portadas ({n})", { n: ids.length }) : t("Portadas que faltan ({n})", { n: ids.length })}</button>`;
  };
  /* quieto: hay un formulario abierto; alVer: lo pone la app, y abre la hoja */
  MR.portadas = { faltan: sinPortada, buscar: buscar, libre: libre, quieto: false, alVer: function () {} };
})();
