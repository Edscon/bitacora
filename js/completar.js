/* Lo que les falta a las fichas: la portada o, a un sitio de comer, su punto en el mapa; y, con ello, lo que tengan vacío y la
   fuente sepa (el autor, el año, los géneros, la dirección…). Se busca solo, de fondo: se pregunta por cada ficha a las fuentes de
   su categoría, de una en una, y la que está clara se completa en cuanto sale. De las demás se pregunta al final, enseñando las
   que pueden ser. Lo que ya está escrito no se toca. */
(function () {
  "use strict";
  var P = window.htmPreact, html = P.html, useState = P.useState, useEffect = P.useEffect, t = MR.t, U = MR.ui, Icono = U.Icono;

  var MUCHO = 10;    /* cuántas veces más conocida tiene que ser una obra para no dudar entre las que se llaman igual */
  var CUANTAS = 4;   /* las que se enseñan cuando hay duda */
  var ENTRE = 250;   /* ms entre una ficha y la siguiente (sin prisa: son servicios gratuitos) */

  function esSitio(f) { return f.categoria === "comer"; }
  /* Lo que le falta a una ficha y se puede buscar: "punto", "portada" o "" */
  function falta(f) {
    if (!f || f.borrado || !MR.entendida(f)) return "";
    if (esSitio(f)) return MR.puntoLimpio(f.det && f.det.punto) ? "" : "punto";
    return !f.portada && MR.sugerencias.hayPortadas(f.categoria) && MR.sugerencias.basta(f.categoria, f.titulo) ? "portada" : "";
  }
  function sinPortada(fichas) { return fichas.filter(function (f) { return falta(f) === "portada"; }); }
  function sinPunto(fichas) { return fichas.filter(function (f) { return falta(f) === "punto"; }); }
  /* Lo que se pregunta por ella. Si cambia, lo que se sabía ya no vale. */
  function pregunta(f) { return String(f.titulo || "") + (esSitio(f) ? "|" + String((f.det || {}).ciudad || "") : ""); }

  function imagenDe(s) { return MR.sugerencias.elegirImagen(s).catch(function () { return null; }); }
  /* (los géneros de algunas fuentes, o la cocina de un sitio, se piden aparte; si no llegan, se sigue sin ellos) */
  function masDe(s) { return s.completar ? s.completar().catch(function () { return {}; }) : Promise.resolve({}); }
  /* Primero, las que se llaman igual; de esas, la del mismo año, autor o ciudad, si la ficha lo dice. → { cola, iguales, mejores } */
  function ordenar(f, lista) {
    /* («Restaurante Casa Lucio» y «Casa Lucio» son el mismo) */
    function clave(titulo) { var k = MR.claveTitulo(titulo); return esSitio(f) ? k.replace(/^restaurante? (?=.)/, "") : k; }
    /* (igual: 2, se llama así; 1, es la que se dice así: «Kill Bill 2» es «Kill Bill: Volumen 2») */
    var k = clave(f.titulo), suyo = clave(MR.sugerencias.conSuTitulo(f.categoria, f.titulo)) || k;
    var cola = lista.map(function (s, i) { var c = clave(s.titulo); return { s: s, i: i, igual: c === k ? 2 : c === suyo ? 1 : 0, casa: MR.coinciden(f, s) }; })
      .sort(function (a, b) { return b.igual - a.igual || b.casa - a.casa || a.i - b.i; });
    var iguales = cola.filter(function (x) { return x.igual && x.igual === cola[0].igual && !x.s.propia; });   /* (de la que solo se sabe el nombre, no hay nada que poner) */
    return { cola: cola, iguales: iguales, mejores: iguales.filter(function (x) { return x.casa === iguales[0].casa; }) };
  }

  /* De esas, la que es, seguro: no hay otra que pueda ser, o las demás no las conoce casi nadie. null si hay duda */
  function segura(m) { return m.length > 0 && m[0].casa >= 0 && (m.length === 1 || m[0].s.fama > MUCHO * (m[1].s.fama || 1)) ? m[0].s : null; }

  /* → { obra, imagen (o null), mas }: es esa, seguro. Se llama igual y no hay otra que pueda ser, o las demás no las conoce casi nadie.
       { opciones: [{ obra, imagen }] }: puede ser una de estas. null: no sale. Si no contestan, falla con { espera }; también si
       falta alguna por contestar y no está claro, menos con «conforme»: entonces vale lo que digan las demás. */
  async function buscarObra(f, conforme) {
    /* (solo en su categoría: la ficha ya dice lo que es) */
    var r = await new Promise(function (ok) { MR.sugerencias.buscar(f.categoria, f.titulo, function (x) { if (!x.cargando) ok(x); }, true); });
    if (r.fallo) throw { espera: r.espera || 3000 };
    var o = ordenar(f, r.lista), es = segura(o.mejores);
    if (r.aMedias && !es && !conforme) throw { espera: r.espera };   /* (puede que la tenga quien no ha contestado) */
    if (es) { var x = await Promise.all([imagenDe(es), masDe(es)]); return { obra: es, imagen: x[0], mas: x[1] }; }
    var otras = (o.iguales.length > 1 ? o.iguales : o.cola).slice(0, CUANTAS).map(function (y) { return y.s; }), imagenes = await Promise.all(otras.map(imagenDe));
    var l = otras.map(function (s, i) { return { obra: s, imagen: imagenes[i] }; }).filter(function (y) { return y.imagen; });
    if (!l.length && r.aMedias) throw { espera: r.espera };
    return l.length ? { opciones: l } : null;
  }
  /* Lo mismo con un sitio. Si su enlace ya dice dónde está, solo se pregunta qué dirección es. Si no, se busca con su ciudad: primero en
     el buscador rápido y, si ahí no está claro, en el del mapa. Es ese, seguro, si se llama igual, está en esa ciudad y no hay otro. */
  async function buscarSitio(f, conforme) {
    var d = f.det || {}, leido = typeof d.mapa === "string" && MR.leerPunto(d.mapa.trim()), l = [], mudos = 0, m;
    if (leido && !leido.vista) return { obra: { clave: "enlace", fuente: "Google Maps", titulo: f.titulo, det: { punto: leido.punto } }, imagen: null,
      mas: d.ciudad && d.direccion ? {} : await MR.mapa.direccionDe(leido.punto).then(function (x) { return x ? { ciudad: x.ciudad, direccion: x.direccion } : {}; }, function () { return {}; }) };
    function junto(a, b) { return a.clave === b.clave || MR.distancia(a.det.punto, b.det.punto) < 100; }   /* (en OpenStreetMap, a veces, el mismo está dos veces) */
    for (var i = 0; i < 2; i++) {
      try { l = l.concat(await MR.sugerencias.sitio(f, i === 0)); } catch (e) { mudos++; }
      m = ordenar(f, l.filter(function (s) { return !s.otraCosa; })).mejores;
      if (!m.length || m[0].casa < 2) continue;
      if (m.every(function (x) { return junto(x.s, m[0].s); })) return { obra: m[0].s, imagen: null, mas: await masDe(m[0].s) };
      break;   /* (hay más de uno en esa ciudad: preguntar a otro no lo aclara) */
    }
    if (mudos > 1 || (mudos && !conforme)) throw { espera: 3000 };
    var otros = ordenar(f, l).cola.filter(function (x) { return x.igual || !x.s.otraCosa; }).map(function (x) { return x.s; });
    otros = otros.filter(function (s, n) { return !otros.slice(0, n).some(function (o) { return o.clave === s.clave || (MR.claveTitulo(o.titulo) === MR.claveTitulo(s.titulo) && junto(o, s)); }); }).slice(0, CUANTAS);
    return otros.length ? { opciones: otros.map(function (s) { return { obra: s, imagen: null }; }) } : null;
  }

  /* ---------- la búsqueda de fondo: una para toda la web; sigue al cambiar de pantalla y se acaba al cerrarla ---------- */
  var cola = [], enMarcha = false, oyentes = [], enHoja = false;   /* enHoja: la hoja de lo que no está claro está abierta */
  var vez = null;      /* esta búsqueda: { ids, vistas, hechas: [{ antes, modificado }] } */
  var sabido = {};     /* lo que no está claro: id → { pregunta, opciones, puesta (la elegida, o null) } o { pregunta, nada: true } */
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
  async function libre() { while (MR.completar.quieto) await pausa(400); }
  function loSabido(f) { return sabido[f.id] && sabido[f.id].pregunta === pregunta(f) ? sabido[f.id] : null; }
  function viva(id) { var f = MR.store.ficha(id); return falta(f) ? f : null; }

  /* Los sitios sin punto se buscan solos al abrir el mapa, una vez cada uno: en este dispositivo se recuerda por cuáles se ha preguntado y no
     han salido claros. Los que tienen «sug», tampoco: ya se les puso el punto una vez, y si no lo tienen es que lo han quitado. */
  var MIRADOS = "sitios-mirados";   /* id → lo que se preguntó */
  function mirado(f) {
    var m = MR.local.leer(MIRADOS, {}), n = {};
    sinPunto(MR.store.activas()).forEach(function (x) { if (m[x.id]) n[x.id] = m[x.id]; });
    n[f.id] = pregunta(f); MR.local.guardar(MIRADOS, n);
  }
  function porMirar(fichas) {
    if (!MR.store.estado.enLinea || !MR.sugerencias.activas()) return [];
    var m = MR.local.leer(MIRADOS, {});
    return sinPunto(fichas).filter(function (f) { return !f.sug && m[f.id] !== pregunta(f) && !loSabido(f); });
  }
  function buscarSitios(fichas) {
    var l = MR.store.estado.provisional ? [] : porMirar(fichas);   /* (con lo de la última vez aún en pantalla, puede que otro aparato ya los haya puesto) */
    if (l.length) buscar(l.map(function (f) { return f.id; }));
  }
  /* Si se están buscando algunas de estas fichas, por cuál se va: { n, total }; si no, null */
  function buscando(fichas) {
    return vez && fichas.some(function (f) { return cola.indexOf(f.id) >= 0; }) ? { n: Math.min(vez.vistas + 1, vez.vistas + cola.length), total: vez.vistas + cola.length } : null;
  }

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
      try { r = await (esSitio(f) ? buscarSitio : buscarObra)(f, conforme); } catch (e) { falla = e; }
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
    if (!a || pregunta(a) !== pregunta(f) || a.categoria !== f.categoria) return;
    if (!r || r.opciones) {
      sabido[id] = r ? { pregunta: pregunta(a), opciones: r.opciones, puesta: null } : { pregunta: pregunta(a), nada: true };
      if (esSitio(a)) mirado(a);
      return;
    }
    var x = MR.sugerencias.rellenar(a, r.obra, r.imagen, r.mas);
    if (x.campos.length) { var h = await MR.store.guardarVarias([x.ficha], true); vez.hechas.push({ antes: a, modificado: h[0].modificado, obra: r.obra }); }
    if (falta(x.ficha)) sabido[id] = { pregunta: pregunta(x.ficha), nada: true };   /* (es esa, pero nadie tiene su portada) */
  }
  function acabar() {
    var v = vez, quedan = cola;
    cola = []; vez = null; decir();
    if (MR.store.estado.fase !== "listo") return;
    v.hechas = v.hechas.filter(function (x) { var a = MR.store.ficha(x.antes.id); return a && !a.borrado; });   /* (puede que se haya deshecho lo que se trajo) */
    var sin = v.ids.map(viva).filter(function (f) { return f && loSabido(f); }), dudas = sin.filter(function (f) { return !loSabido(f).nada; }).length;
    var texto = [v.hechas.length ? loHecho(v.hechas) : "", dudas ? t("{n} por elegir", { n: dudas }) : "",
      sin.length > dudas ? t("{n} sin encontrar", { n: sin.length - dudas }) : ""].filter(Boolean).join(" · ");
    function seguir() { buscar(quedan, v); }
    if (sin.length && !enHoja) MR.avisar(texto, { accion: { texto: t("Ver"), hacer: function () { MR.completar.alVer({ ids: sin.map(function (f) { return f.id; }), hechas: v.hechas, quedan: quedan.length, seguir: seguir }); } } });
    else if (quedan.length) MR.avisar(t("Han dejado de contestar. Por buscar: {n}.", { n: quedan.length }), { accion: { texto: t("Seguir buscando"), hacer: seguir } });
    else if (v.hechas.length) MR.avisar(texto, { accion: { texto: t("Deshacer"), hacer: function () { deshacer(v.hechas); } } });
  }
  function loHecho(hechas) {
    return hechas.every(function (x) { return esSitio(x.antes); }) ? MR.plural(hechas.length, "sitio más en el mapa", "sitios más en el mapa") : MR.plural(hechas.length, "ficha completada", "fichas completadas");
  }
  /* Vuelven a estar como antes, menos las que alguien ha tocado desde entonces */
  function deshacer(hechas) {
    var l = hechas.filter(function (x) { var a = MR.store.ficha(x.antes.id); return a && !a.borrado && a.modificado === x.modificado; }).map(function (x) {
      /* (a un sitio le queda «sug», vacío: así ningún otro aparato se lo vuelve a poner al abrir el mapa) */
      return esSitio(x.antes) ? Object.assign(MR.clonar(x.antes), { sug: { clave: x.obra.clave, fuente: x.obra.fuente, portada: null, det: {} } }) : x.antes;
    });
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

  function ciudades() { return Array.from(new Set(MR.store.activas().map(function (f) { return esSitio(f) && (f.det || {}).ciudad; }).filter(Boolean))).sort(MR.comparar); }
  /* A un sitio que no ha salido y no tiene ciudad se le pone aquí mismo, y se vuelve a buscar con ella. p: ficha */
  function PonerCiudad(p) {
    var e1 = useState(""), ciudad = e1[0], setCiudad = e1[1], e2 = useState(false), va = e2[0], setVa = e2[1];
    async function poner(e) {
      e.preventDefault();
      var f = viva(p.ficha.id), n = f && MR.clonar(f);
      if (va || !n || !ciudad.trim()) return;
      setVa(true);
      n.det = Object.assign({}, n.det, { ciudad: ciudad.trim() });
      try { await MR.store.guardar(MR.prepararFicha(n)); buscar([n.id]); } catch (x) { MR.avisarFallo(x); setVa(false); }
    }
    return html`<form class="poner-ciudad" onSubmit=${poner}>
      <input class="entrada" list="ciudades-usadas" enterkeyhint="search" autocomplete="off" placeholder=${t("Ciudad")} aria-label=${t("Ciudad de «{titulo}»", { titulo: p.ficha.titulo })} value=${ciudad} onInput=${function (e) { setCiudad(e.target.value); }} />
      <button type="submit" class="boton pequeno" disabled=${va || !ciudad.trim()}>${t("Buscar")}</button></form>`;
  }

  /* Lo que no está claro: cuál es de estas, o que no sale. p: ids, alCerrar, editar(ficha); y, si se acaba de buscar, hechas
     (las que se han completado), quedan (cuántas no se han podido buscar) y seguir() */
  U.HojaCompletar = function (p) {
    usar();
    var fichas = useState(function () { return p.ids.map(viva).filter(function (f) { return f && loSabido(f); }); })[0];   /* las de cuando se abrió */
    var dudas = fichas.filter(function (f) { return !sabido[f.id].nada; }), nada = fichas.filter(function (f) { return sabido[f.id].nada && viva(f.id); });
    var sitios = fichas.filter(esSitio).length, deTodo = sitios > 0 && sitios < fichas.length;
    useEffect(function () { enHoja = true; return function () { enHoja = false; }; }, []);
    useEffect(function () { if (!dudas.length && !nada.length) p.alCerrar(); });   /* (al volver del formulario, o al ponerles la ciudad, puede que ya no falte ninguna) */
    return html`<${U.Hoja} titulo=${deTodo ? t("Lo que falta") : sitios ? t("Sitios que faltan en el mapa") : t("Portadas que faltan")} alCerrar=${p.alCerrar} id="portadas-cuerpo" pie=${html`<button type="button" class="boton" data-accion="portadas-listo" onClick=${p.alCerrar}>${t("Listo")}</button>`}>
      <div class="traer-pasos" data-portadas="hoja">
        ${p.hechas && p.hechas.length > 0 && html`<p role="status">${loHecho(p.hechas)}.${" "}
          <button type="button" class="enlace" data-accion="portadas-deshacer" onClick=${function () { deshacer(p.hechas.splice(0)); decir(); }}>${t("Deshacer")}</button></p>`}
        ${p.quedan > 0 && html`<p class="ayuda" data-quedan=${p.quedan}>${t("Han dejado de contestar. Por buscar: {n}.", { n: p.quedan })}${" "}
          <button type="button" class="enlace" data-accion="portadas-seguir" onClick=${function () { p.alCerrar(); p.seguir(); }}>${t("Seguir buscando")}</button></p>`}
        ${dudas.length > 0 && html`<section data-dudas=${dudas.length}><h3>${sitios && !deTodo ? t("¿Cuál es el tuyo?") : t("¿Cuál es la tuya?")}</h3>
          ${dudas.map(function (f) {
            var s = sabido[f.id], ahora = MR.store.ficha(f.id) || f, sitio = esSitio(f);   /* (al elegir se corrigen las erratas del título) */
            return html`<div class="duda" key=${f.id} data-duda=${f.titulo} role="group" aria-label=${f.titulo}>
              <p class="duda-cab"><b>${ahora.titulo}</b>${s.puesta === null && html`<button type="button" class="enlace" data-accion="ninguna" onClick=${function () { sabido[f.id] = { pregunta: pregunta(f), nada: true }; decir(); }}>${sitio ? t("Ninguno") : t("Ninguna")}</button>`}</p>
              <div class=${sitio ? "lista" : "cuales"}>${s.opciones.map(function (o, i) {
                var otro = MR.claveTitulo(o.obra.titulo) === MR.claveTitulo(f.titulo) ? "" : o.obra.titulo, puesta = s.puesta === i, marca = (sitio || puesta) && html`<span class="marca-elegir">${puesta && html`<${Icono} n="hecho" t=${16} />`}</span>`;
                return html`<button type="button" class=${(sitio ? "fila cual-sitio" : "cual") + (puesta ? " elegida" : "")} key=${o.obra.clave} aria-pressed=${puesta} onClick=${function () { elegir(f.id, i); }}>
                  ${!sitio && html`<span class="cual-foto"><img src=${MR.sugerencias.muestra(o.imagen)} alt="" referrerpolicy="no-referrer" />${marca}</span>`}
                  <span>${otro && html`<b>${otro}</b>`}${o.obra.linea || (otro ? "" : f.titulo)}</span>${sitio && marca}</button>`; })}</div></div>`; })}</section>`}
        ${nada.length > 0 && html`<section data-nada=${nada.length}><h3>${t("Sin encontrar")}</h3>
          ${!deTodo && html`<p class="ayuda">${sitios ? t("Con su ciudad se encuentran casi todos. Si no, toca el nombre y márcalo tú en el mapa.") : t("Mira si el título está bien escrito, o pon tú una foto.")}</p>`}
          <div class="lista">${nada.map(function (f) {
            var ahora = viva(f.id), ciudad = esSitio(f) && (ahora.det || {}).ciudad, va = buscando([ahora]);
            return html`<div class="fila" key=${f.id}><button type="button" class="fila-cuerpo elegir-marca" data-corregir=${f.titulo} onClick=${function () { p.editar(ahora); }}>
              <${U.Sello} categoria=${f.categoria} /><span><span class="fila-titulo">${f.titulo}</span>${(ciudad || va) && html`<span class="fila-sub">${va ? t("Buscando…") : ciudad}</span>`}</span></button>
              ${esSitio(f) && !ciudad && html`<${PonerCiudad} ficha=${ahora} />`}</div>`; })}</div>
          ${sitios > 0 && html`<datalist id="ciudades-usadas">${ciudades().map(function (c) { return html`<option key=${c} value=${c} />`; })}</datalist>`}</section>`}
      </div>
    </${U.Hoja}>`;
  };

  /* Lo que toca con las fichas de una lista a las que les falta lo mismo: buscarlo, cómo va, o ver las que no están claras.
     p: fichas (todas sin portada, o todas sitios sin punto), ver({ ids }), clase (la del botón; si no, un enlace) */
  U.Faltan = function (p) {
    usar();
    var ids = p.fichas.map(function (f) { return f.id; }), va = buscando(p.fichas), sitios = p.fichas.some(esSitio);
    if (va) return html`<span class="ayuda" data-buscando="1">${sitios ? t("Buscando dónde están… {n} de {total}", va) : t("Buscando portadas… {n} de {total}", va)}</span>`;
    var nuevas = p.fichas.filter(function (f) { return !loSabido(f); }).length, n = { n: ids.length };
    return html`<button type="button" class=${p.clase || "enlace"} data-accion=${sitios ? "sin-punto" : "portadas"} data-sabidas=${ids.length - nuevas} onClick=${function () { if (nuevas) buscar(ids); else p.ver({ ids: ids }); }}>
      ${sitios ? (nuevas ? t("Buscar dónde están ({n})", n) : t("Faltan en el mapa ({n})", n)) : nuevas ? t("Buscar portadas ({n})", n) : t("Portadas que faltan ({n})", n)}</button>`;
  };
  /* faltan: las que no tienen lo suyo; sitios: los que hay que buscar al abrir el mapa, y porMirar, cuáles son; quieto: hay un formulario
     abierto; alVer: lo pone la app, y abre la hoja */
  MR.completar = { faltan: function (fichas) { return fichas.filter(falta); }, sinPortada: sinPortada, sinPunto: sinPunto, porMirar: porMirar, sitios: buscarSitios, buscar: buscar, buscando: buscando,
    /* la sugerencia que es esa ficha, seguro, o null (de un sitio no basta el nombre; y si alguna es de otra categoría, que se elija) */
    segura: function (f, lista) { return esSitio(f) || lista.some(function (s) { return s.deOtra; }) ? null : segura(ordenar(f, lista).mejores); }, usar: usar, libre: libre, quieto: false, alVer: function () {} };
})();
