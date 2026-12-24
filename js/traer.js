/* Lo que comparten las hojas para traer cosas de otros sitios (Steam, otras tiendas, AniList, Goodreads, Letterboxd, Google Maps) y la de las portadas que
   faltan: la lista para elegir, guardar con «Deshacer» y de dónde se pueden traer. */
(function () {
  "use strict";
  var P = window.htmPreact, html = P.html, useState = P.useState, t = MR.t, U = MR.ui, Icono = U.Icono;
  var LARGA = 15;    /* con más cosas que estas, sale el buscador */
  var DE_ENTRADA = 60, MAS = 200;   /* filas que se pintan por grupo */

  /* p: grupos [{ id, titulo, ayuda, cosas: [{ clave, titulo, sub, imagen, lado(marcada) }] }], fuera { clave: true } (las que
     no están marcadas), poner(fuera). Sin título, el grupo va sin cabecera. */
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
                ${x.imagen && html`<img class="portada-hallada" src=${x.imagen} alt="" loading="lazy" referrerpolicy="no-referrer" />`}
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

  /* De dónde se pueden traer cosas, en un solo sitio para todas las pantallas. */
  var DE = [
    { id: "steam", nombre: function () { return "Steam"; }, texto: function () { return t("Juegos de Steam"); }, para: ["videojuegos"] },
    { id: "playnite", nombre: function () { return t("Otras tiendas de juegos"); }, texto: function () { return t("Juegos de otras tiendas"); }, para: ["videojuegos"] },
    { id: "anilist", nombre: function () { return "AniList"; }, texto: function () { return t("Manga y anime de AniList"); }, para: ["manga", "manhwa", "series"] },
    { id: "goodreads", nombre: function () { return "Goodreads"; }, texto: function () { return t("Libros de Goodreads"); }, para: ["libros"] },
    { id: "letterboxd", nombre: function () { return "Letterboxd"; }, texto: function () { return t("Películas de Letterboxd"); }, para: ["peliculas"] },
    { id: "googlemaps", nombre: function () { return "Google Maps"; }, texto: function () { return t("Sitios de Google Maps"); }, para: ["comer"] }
  ];
  /* p: ver(id), categoria (solo lo que le sirve, en enlaces; sin ella, todo, plegado), copia() (además, una copia), botones (todo a la vista) */
  U.Traer = function (p) {
    var l = DE.filter(function (x) { return !p.categoria || x.para.indexOf(p.categoria) >= 0; });
    if (!l.length) return null;
    function fila(id, categoria, nombre, sub, ver) {
      return html`<div class="fila" key=${id}><button type="button" class="fila-cuerpo" data-accion=${p.botones ? id : null} data-traer=${p.botones ? null : id} onClick=${ver}>
        ${categoria ? html`<${U.Sello} categoria=${categoria} />` : html`<span class="sello neutro"><${Icono} n="descargar" t=${17} /></span>`}<span><span class="fila-titulo">${nombre}</span><span class="fila-sub">${sub}</span></span></button></div>`;
    }
    if (p.botones || !p.categoria) {
      var filas = html`<div class="lista traer-de">${l.map(function (x) { return fila(x.id, x.para[0], x.nombre(), x.para.map(function (c) { return t(MR.cat(c).nombre); }).join(" · "), function () { p.ver(x.id); }); })}
        ${p.copia && fila("copia", null, t("Una copia de esta web"), "", p.copia)}</div>`;
      return p.botones ? filas : html`<details class="explicacion vacio-de"><summary data-accion="traer-de">${t("¿Ya lo tienes en otro sitio?")}<${Icono} n="abajo" t=${16} /></summary><div>${filas}</div></details>`;
    }
    return html`<p class="vacio-traer"><span>${t("¿Ya lo tienes en otro sitio?")}</span>
      ${l.map(function (x) { return html`<button type="button" class="enlace" key=${x.id} data-traer=${x.id} onClick=${function () { p.ver(x.id); }}>${x.texto()}</button>`; })}</p>`;
  };
  MR.traer = { fuera: fuera, recordar: recordar, guardar: guardar };
})();
