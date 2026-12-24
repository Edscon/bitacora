/* Lo que comparten las hojas para traer cosas (Steam, otras tiendas, AniList, Goodreads, Letterboxd, Google Maps, una lista escrita) y la de las
   portadas que faltan: comparar con lo que ya hay, la lista para elegir, guardar con «Deshacer» y de dónde se pueden traer. */
(function () {
  "use strict";
  var P = window.htmPreact, html = P.html, useState = P.useState, t = MR.t, U = MR.ui, Icono = U.Icono;
  var LARGA = 15;    /* con más cosas que estas, sale el buscador */
  var DE_ENTRADA = 60, MAS = 200;   /* filas que se pintan por grupo */

  /* p: grupos [{ id, titulo, ayuda, cosas: [{ clave, titulo, sub, imagen, lado(marcada) }] }], fuera { clave: true } (las que
     no están marcadas), poner(fuera). Sin título, el grupo va sin cabecera; con la imagen vacía, se deja su hueco. */
  U.ListaElegir = function (p) {
    var e1 = useState(""), texto = e1[0], setTexto = e1[1];
    var e2 = useState({}), topes = e2[0], setTopes = e2[1];
    var total = p.grupos.reduce(function (n, g) { return n + g.cosas.length; }, 0), ps = MR.normalizar(texto).split(/\s+/).filter(Boolean);
    var grupos = p.grupos.map(function (g) {
      return Object.assign({}, g, { cosas: ps.length ? g.cosas.filter(function (x) { var k = MR.normalizar(x.titulo + " " + (x.sub || "")); return ps.every(function (w) { return k.indexOf(w) >= 0; }); }) : g.cosas });
    }).filter(function (g) { return g.cosas.length; });
    function marcar(cosas, si) { var x = Object.assign({}, p.fuera); cosas.forEach(function (c) { if (si) delete x[c.clave]; else x[c.clave] = true; }); p.poner(x); }
    return html`
      ${total > LARGA && html`<label class="busqueda traer-buscar"><${Icono} n="buscar" t=${18} /><span class="solo-lector">${t("Buscar en la lista")}</span>
        <input type="search" id="traer-buscar" autocomplete="off" placeholder=${t("Buscar en la lista")} value=${texto} onInput=${function (e) { setTexto(e.target.value); }} />
        ${texto && html`<button type="button" aria-label=${t("Borrar búsqueda")} onClick=${function () { setTexto(""); }}><${Icono} n="cerrar" t=${16} /></button>`}</label>`}
      ${ps.length > 0 && !grupos.length && html`<p class="ayuda" role="status">${t("No tienes nada con «{texto}».", { texto: texto.trim() })}</p>`}
      ${grupos.map(function (g) {
        var todas = g.cosas.every(function (x) { return !p.fuera[x.clave]; }), tope = topes[g.id] || DE_ENTRADA, quedan = g.cosas.length - tope;
        return html`<section key=${g.id} data-grupo-traer=${g.id}>
          ${g.titulo && html`<div class="traer-cab"><h3>${g.titulo} <span class="cuenta">${g.cosas.length}</span></h3>
            <button type="button" class="enlace" data-todas=${g.id} onClick=${function () { marcar(g.cosas, !todas); }}>${todas ? t("Desmarcar todos") : t("Marcar todos")}</button></div>`}
          ${g.ayuda && html`<p class="ayuda">${g.ayuda}</p>`}
          <div class="lista">${g.cosas.slice(0, tope).map(function (x) {
            var si = !p.fuera[x.clave];
            return html`<div class=${"fila elegir-fila" + (si ? " elegida" : "")} key=${x.clave} data-clave=${x.clave} data-de=${x.titulo}>
              <button type="button" class="fila-cuerpo elegir-marca" aria-pressed=${si} onClick=${function () { marcar([x], !si); }}>
                <span class="marca-elegir">${si && html`<${Icono} n="hecho" t=${16} />`}</span>
                ${x.imagen ? html`<img class="portada-hallada" src=${x.imagen} alt="" loading="lazy" referrerpolicy="no-referrer" />` : x.imagen === "" && html`<span class="portada-hallada"></span>`}
                <span><span class="fila-titulo">${x.titulo}</span><span class="fila-sub">${x.sub}</span></span></button>
              ${x.lado && x.lado(si)}</div>`; })}</div>
          ${quedan > 0 && html`<div class="acciones"><button type="button" class="boton secundario pequeno" data-ver-mas=${g.id} onClick=${function () { var n = Object.assign({}, topes); n[g.id] = tope + MAS; setTopes(n); }}>${t("Ver más ({n})", { n: quedan })}</button></div>`}
        </section>`; })}`;
  };

  /* Lo que se dejó sin marcar se recuerda en este dispositivo (clave), para no volver a proponerlo. */
  function fuera(clave, claves) {
    var antes = MR.local.leer(clave, []), x = {};
    if (Array.isArray(antes)) claves.forEach(function (k) { if (antes.indexOf(k) >= 0) x[k] = true; });
    return x;
  }
  /* (claves: las que salían ahora; lo apuntado de otras listas se queda como estaba) */
  function recordar(clave, claves, sinMarcar) {
    var antes = MR.local.leer(clave, []);
    MR.local.guardar(clave, (Array.isArray(antes) ? antes : []).filter(function (k) { return claves.indexOf(k) < 0; }).concat(claves.filter(function (k) { return sinMarcar[k]; })));
  }
  /* Guarda las fichas nuevas y las cambiadas (antes: como estaban). Devuelve cómo deshacerlo. Las nuevas llegan de la más
     reciente a la más antigua: se apuntan con un instante de diferencia para que las listas sigan ese orden. */
  async function guardar(nuevas, cambiadas, antes) {
    var ahora = Date.now();
    nuevas.forEach(function (f, i) { f.creado = ahora - i; });
    var hechas = await MR.store.guardarVarias(nuevas.concat(cambiadas));
    return function () {
      /* de las cambiadas, solo las que nadie ha vuelto a tocar desde entonces */
      var vuelven = antes.filter(function (f) { var d = hechas.find(function (x) { return x.id === f.id; }), a = MR.store.ficha(f.id); return d && a && a.modificado === d.modificado; });
      Promise.all([nuevas.length ? MR.store.eliminarVarias(nuevas.map(function (f) { return f.id; })) : null, vuelven.length ? MR.store.guardarVarias(vuelven) : null]).catch(MR.avisarFallo);
    };
  }

  function mismoSitio(a, b) {
    if (MR.puntoValido(a.punto) && MR.puntoValido(b.punto)) return MR.distancia(a.punto, b.punto) < 300;
    return !a.ciudad || !b.ciudad || MR.normalizar(a.ciudad) === MR.normalizar(b.ciudad);
  }
  /* Dos películas con el mismo título y otro año son distintas (con uno de margen: no todas las webs dicen el mismo); dos viajes al mismo sitio, también */
  function otroAnio(a, b) {
    if (a.categoria === "viajes") return !!a.fin && !!b.fin && MR.anioDe(a.fin) !== MR.anioDe(b.fin);
    var x = a.det.estreno, y = b.det && b.det.estreno;
    return !!x && !!y && Math.abs(x - y) > 1;
  }
  /* Lo que llega ({ clave, aqui, ficha }) frente a lo que ya hay: qué es nuevo, qué tenías pendiente y ya has terminado, y
     qué está ya (o sale dos veces). Vale el título en inglés o en castellano. De lo tuyo solo se pone lo que falta: un sitio
     sin el punto, la dirección, la ciudad o el enlace que ahora se saben sale en completan. */
  function comparar(cosas, fichas) {
    var por = {}, r = { nuevos: [], acaban: [], completan: [], iguales: [] }, vistas = {}, usadas = {}, nombres = {};
    cosas.forEach(function (x) { var k = MR.claveTitulo(x.ficha.titulo); nombres[k] = (nombres[k] || 0) + 1; });
    fichas.forEach(function (f) { if (!f.ejemplo && MR.entendida(f)) { var k = f.categoria + "|" + MR.claveTitulo(f.titulo); (por[k] = por[k] || []).push(f); } });
    cosas.forEach(function (x) {
      var n = x.ficha, k = n.categoria + "|" + MR.claveTitulo(n.titulo), a = n.categoria === "viajes" ? MR.anioDe(n.fin) : n.det.estreno;
      var f = (por[k] || []).concat((x.aqui && por[n.categoria + "|" + MR.claveTitulo(x.aqui)]) || []).find(function (g) { return n.categoria === "comer" ? !usadas[g.id] && mismoSitio(n.det, g.det || {}) : !otroAnio(n, g); });
      if (n.categoria === "comer") {
        k += "|" + x.clave;
        if (f) {
          usadas[f.id] = true;
          var falta = DONDE.some(function (c) { return n.det[c] && !(f.det && f.det[c]); });
          if (falta && !(n.estado === "terminado" && f.estado === "pendiente")) {
            r.completan.push({ clave: x.clave, ficha: f, con: n, seguro: nombres[MR.claveTitulo(n.titulo)] === 1 });
            return;
          }
        }
      }
      if (f && n.estado === "terminado" && (f.estado === "pendiente" || f.estado === "en_curso") && !vistas[f.id]) { vistas[f.id] = true; r.acaban.push({ ficha: f, con: n }); }
      else if (f || vistas[k + (a || "")]) r.iguales.push(n.titulo);
      else { vistas[k + (a || "")] = true; r.nuevos.push(x); }
    });
    return r;
  }
  var DONDE = ["punto", "direccion", "ciudad", "mapa"];
  function completada(x) {
    var f = MR.clonar(x.ficha);
    f.det = f.det || {};
    DONDE.forEach(function (c) { if (x.con.det[c] && !f.det[c]) f.det[c] = x.con.det[c]; });
    return MR.prepararFicha(f);
  }
  function acabada(x) {
    var f = x.con.categoria === "comer" ? completada(x) : MR.clonar(x.ficha), n = x.con;
    f.estado = "terminado"; f.fin = n.fin || f.fin || null;
    if (f.nota === null || f.nota === undefined) f.nota = n.nota;
    if (!f.opinion) f.opinion = n.opinion;
    if (n.veces && !MR.vecesDe(f).length) f.veces = MR.clonar(n.veces);
    return MR.prepararFicha(f);
  }
  /* Guarda lo elegido de una comparación. → { texto, deshacer, sigue: "portadas" | "mapa" | "", sinFoto (ids), sinPunto (cuántos) } */
  async function guardarComparada(nuevas, acaban, completan) {
    var deshacer = await guardar(nuevas, acaban.map(acabada).concat(completan.map(completada)), acaban.concat(completan).map(function (x) { return x.ficha; }));
    var sinFoto = MR.store.estado.enLinea ? MR.portadas.faltan(nuevas).map(function (f) { return f.id; }) : [], sitios = nuevas.concat(completan.map(completada)).filter(function (f) { return f.categoria === "comer"; });
    return { deshacer: deshacer, sinFoto: sinFoto, sinPunto: sitios.filter(function (f) { return !f.det.punto; }).length, sigue: sinFoto.length ? "portadas" : sitios.length ? "mapa" : "",
      texto: [nuevas.length ? MR.plural(nuevas.length, "ficha añadida", "fichas añadidas") : "", acaban.length ? MR.plural(acaban.length, "terminada", "terminadas") : "",
        completan.length ? MR.plural(completan.length, "completada", "completadas") : ""].filter(Boolean).join(" · ") };
  }
  /* Una cosa nueva, como fila para elegir. otro: el título que se enseña en lugar del suyo */
  function fila(x, otro) {
    var f = x.ficha, nota = MR.ultimaNota(f).nota, dia = MR.ultimaFecha(f), veces = MR.vecesDe(f).length + 1;
    return { clave: x.clave, titulo: otro || f.titulo, sub: [otro ? f.titulo : "", x.sub, dia ? MR.fmtFecha(dia) : "", nota === null ? "" : "★ " + MR.fmtNota(nota), veces > 1 ? MR.plural(veces, "vez", "veces") : ""].filter(Boolean).join(" · ") };
  }
  /* Una comparación para elegir: lo que pasa a terminado, lo nuevo (por categoría y estado, o en «grupos») y lo que ya estaba.
     p: lista, cats (las categorías que salen), conCategoria (se dice aunque solo haya una), fila(x) y grupos (opcionales), fuera, poner;
     dentro, lo que haya que decir antes de la lista */
  U.Comparada = function (p) {
    var l = p.lista, cats = p.cats || [], cual = cats.length > 1 || p.conCategoria, grupos = [{ id: "completar", titulo: t("Ya los tenías: se completan"), ayuda: t("Solo se pone lo que falta. Comprueba que es el mismo sitio."),
      cosas: l.completan.map(function (x) { return { clave: x.clave, titulo: x.ficha.titulo, sub: x.con.det.direccion || x.con.det.ciudad || "" }; }) }];
    if (p.grupos) grupos = grupos.concat(p.grupos);
    else cats.forEach(function (c) {
      MR.cat(c).estados.slice().reverse().forEach(function (k) {
        grupos.push({ id: cual ? c + "-" + k : k, titulo: (cual ? t(MR.cat(c).nombre) + " · " : "") + MR.nombreEstado(c, k),
          cosas: l.nuevos.filter(function (x) { return x.ficha.categoria === c && x.ficha.estado === k; }).map(function (x) { return (p.fila || fila)(x); }) });
      });
    });
    return html`
      ${l.acaban.length > 0 && html`<section data-archivo="acaban"><h3>${t("Los tenías por terminar: pasan a terminados")}</h3>
        <div class="lista">${l.acaban.map(function (x) {
          return html`<div class="fila" key=${x.ficha.id}><span class="fila-cuerpo"><span class="fila-titulo">${x.ficha.titulo}</span><span class="fila-sub">${x.con.fin ? MR.fmtFecha(x.con.fin) : ""}</span></span></div>`; })}</div></section>`}
      ${p.children}
      <${U.ListaElegir} grupos=${grupos} fuera=${p.fuera} poner=${p.poner} />
      ${l.iguales.length > 0 && html`<p class="ayuda" data-iguales=${l.iguales.length}>${l.iguales.length > 6 ? t("Ya apuntados y sin cambios: {n}.", { n: l.iguales.length }) : t("Ya apuntados o repetidos: {titulos}.", { titulos: l.iguales.join(", ") })}</p>`}`;
  };
  /* Después de guardar: qué se ha hecho, deshacerlo y lo que sigue (las portadas o el mapa).
     p: titulo, hecho (lo que da guardarComparada), alCerrar, verPortadas(ids), verMapa(buscar los que no tienen punto) */
  U.Traido = function (p) {
    var h = p.hecho, mapa = h.sigue === "mapa";
    return html`<${U.Hoja} titulo=${p.titulo} alCerrar=${p.alCerrar} id="archivo-cuerpo"
      pie=${html`<button type="button" class="boton secundario" data-accion="archivo-ahora-no" onClick=${p.alCerrar}>${t("Ahora no")}</button>
        ${mapa ? html`<button type="button" class="boton" data-accion="archivo-mapa" onClick=${function () { p.alCerrar(); p.verMapa(h.sinPunto > 0); }}><${Icono} n=${h.sinPunto ? "buscar" : "lugar"} t=${17} />${h.sinPunto ? t("Buscar dónde están") : t("Verlos en el mapa")}</button>`
          : html`<button type="button" class="boton" data-accion="archivo-portadas" onClick=${function () { p.alCerrar(); p.verPortadas(h.sinFoto); }}><${Icono} n="buscar" t=${17} />${t("Buscar portadas ({n})", { n: h.sinFoto.length })}</button>`}`}>
      <div class="traer-pasos" data-archivo="hecho"><h3 role="status">${h.texto}</h3>
        <p>${!mapa ? t("Llegan sin portada. Al buscarlas se rellena también lo que falte: el autor, el año, los géneros…") : h.sinPunto ? t("Sin punto en el mapa: {n}. Se pueden buscar todos de una vez.", { n: h.sinPunto }) : t("Todos tienen ya su punto en el mapa.")}</p>
        <div class="acciones"><button type="button" class="enlace" data-accion="archivo-deshacer" onClick=${function () { h.deshacer(); p.alCerrar(); }}>${t("Deshacer")}</button></div></div>
    </${U.Hoja}>`;
  };

  /* De dónde se pueden traer cosas, en un solo sitio para todas las pantallas. */
  var DE = [
    { id: "steam", nombre: function () { return "Steam"; }, texto: function () { return t("Juegos de Steam"); }, para: ["videojuegos"] },
    { id: "playnite", nombre: function () { return t("Otras tiendas de juegos"); }, texto: function () { return t("Juegos de otras tiendas"); }, para: ["videojuegos"] },
    { id: "anilist", nombre: function () { return "AniList"; }, texto: function () { return t("Manga y anime de AniList"); }, para: ["manga", "manhwa", "series"] },
    { id: "goodreads", nombre: function () { return "Goodreads"; }, texto: function () { return t("Libros de Goodreads"); }, para: ["libros"] },
    { id: "letterboxd", nombre: function () { return "Letterboxd"; }, texto: function () { return t("Películas de Letterboxd"); }, para: ["peliculas"] },
    { id: "googlemaps", nombre: function () { return "Google Maps"; }, texto: function () { return t("Sitios de Google Maps"); }, para: ["comer"] },
    { id: "lista", nombre: function () { return t("Una lista escrita"); }, texto: function () { return t("Una lista escrita"); }, sub: function () { return t("Cualquier categoría"); } }
  ];
  /* p: ver(id, { categoria }), categoria (solo lo que le sirve, en enlaces; sin ella, todo, plegado), copia() (además, una copia), botones (todo a la vista) */
  U.Traer = function (p) {
    var l = DE.filter(function (x) { return !p.categoria || !x.para || x.para.indexOf(p.categoria) >= 0; });
    function fila(id, categoria, nombre, sub, ver) {
      return html`<div class="fila" key=${id}><button type="button" class="fila-cuerpo" data-accion=${p.botones ? id : null} data-traer=${p.botones ? null : id} onClick=${ver}>
        ${categoria ? html`<${U.Sello} categoria=${categoria} />` : html`<span class="sello neutro"><${Icono} n=${id === "lista" ? "lista" : "descargar"} t=${17} /></span>`}<span><span class="fila-titulo">${nombre}</span><span class="fila-sub">${sub}</span></span></button></div>`;
    }
    if (p.botones || !p.categoria) {
      var filas = html`<div class="lista traer-de">${l.map(function (x) { return fila(x.id, x.para && x.para[0], x.nombre(), x.para ? x.para.map(function (c) { return t(MR.cat(c).nombre); }).join(" · ") : x.sub(), function () { p.ver(x.id); }); })}
        ${p.copia && fila("copia", null, t("Una copia de esta web"), "", p.copia)}</div>`;
      return p.botones ? filas : html`<details class="explicacion vacio-de"><summary data-accion="traer-de">${t("¿Ya lo tienes en otro sitio?")}<${Icono} n="abajo" t=${16} /></summary><div>${filas}</div></details>`;
    }
    return html`<p class="vacio-traer"><span>${t("¿Ya lo tienes en otro sitio?")}</span>
      ${l.map(function (x) { return html`<button type="button" class="enlace" key=${x.id} data-traer=${x.id} onClick=${function () { p.ver(x.id, { categoria: p.categoria }); }}>${x.texto()}</button>`; })}</p>`;
  };
  MR.traer = { fuera: fuera, recordar: recordar, guardar: guardar, comparar: comparar, guardarComparada: guardarComparada, fila: fila, mismoSitio: mismoSitio };
})();
