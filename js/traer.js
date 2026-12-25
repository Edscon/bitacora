/* Lo que comparten las hojas para traer cosas (Steam, otras tiendas, AniList, Goodreads, Letterboxd, Google Maps, una lista escrita):
   comparar con lo que ya hay, la lista para elegir, guardar con «Deshacer», lo que sigue y de dónde se pueden traer. */
(function () {
  "use strict";
  var P = window.htmPreact, html = P.html, useState = P.useState, t = MR.t, U = MR.ui, Icono = U.Icono;
  var LARGA = 15;    /* con más cosas que estas, sale el buscador */
  var DE_ENTRADA = 60, MAS = 200, POCAS = 20;   /* filas que se pintan por grupo; si solo quedan unas pocas, salen ya */

  /* Trae de un toque lo que se ha copiado, sin abrir el teclado. Si el navegador no tiene cómo, no sale (o, con «siempre», es como si no diera permiso).
     p: poner(texto), noDeja() (no ha dado permiso), clase, icono, accion, siempre */
  U.BotonPegar = function (p) {
    var puede = navigator.clipboard && navigator.clipboard.readText;
    if (!puede && !p.siempre) return null;
    return html`<button type="button" class=${p.clase} data-accion=${p.accion} onClick=${function () { if (puede) navigator.clipboard.readText().then(p.poner, p.noDeja); else p.noDeja(); }}>
      ${p.icono && html`<${Icono} n="pegar" t=${17} />`}${t("Pegar lo copiado")}</button>`;
  };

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
        if (quedan <= POCAS) { tope += POCAS; quedan = 0; }
        return html`<section key=${g.id} data-grupo-traer=${g.id}>
          ${g.titulo && html`<div class="traer-cab"><h3>${g.titulo} <span class="cuenta">${g.cosas.length}</span></h3>
            <button type="button" class="enlace" data-todas=${g.id} onClick=${function () { marcar(g.cosas, !todas); }}>${todas ? t("Desmarcar todos") : t("Marcar todos")}</button></div>`}
          ${g.ayuda && html`<p class="ayuda">${g.ayuda}</p>`}
          <div class="lista">${g.cosas.slice(0, tope).map(function (x) {
            var si = !p.fuera[x.clave];
            return html`<div class=${"fila elegir-fila" + (si ? " elegida" : "")} key=${x.clave} data-clave=${x.clave} data-de=${x.titulo}>
              <button type="button" class="fila-cuerpo elegir-marca" aria-pressed=${si} onClick=${function () { marcar([x], !si); }}>
                <span class="marca-elegir">${si && html`<${Icono} n="hecho" t=${16} />`}</span>
                ${x.imagen ? html`<img class="portada-hallada" src=${x.imagen} alt="" loading="lazy" referrerpolicy="no-referrer" />` : ""}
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
  /* De unas fichas que se han cambiado (antes: como estaban; hechas: como quedaron), las que nadie ha vuelto a tocar: las que se pueden deshacer. */
  function sinTocar(antes, hechas) {
    return antes.filter(function (f) { var d = hechas.find(function (x) { return x.id === f.id; }), a = MR.store.ficha(f.id); return d && a && !a.borrado && a.modificado === d.modificado; });
  }
  /* Guarda las fichas nuevas y las cambiadas (antes: como estaban). Devuelve cómo deshacerlo. Las nuevas llegan de la más
     reciente a la más antigua: se apuntan con un instante de diferencia para que las listas sigan ese orden. */
  async function guardar(nuevas, cambiadas, antes) {
    var ahora = Date.now();
    nuevas.forEach(function (f, i) { f.creado = ahora - i; });
    var hechas = await MR.store.guardarVarias(nuevas.concat(cambiadas));
    return function () {
      var vuelven = sinTocar(antes, hechas);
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
  /* Lo que llega ({ clave, aqui, ficha, frase, parte }) frente a lo que ya hay: qué es nuevo, qué avanza (lo has empezado o terminado, vas por
     otro capítulo, faltaba la nota; en «cambio», lo de MR.cambioDe) y qué está ya (o sale dos veces: de una lista escrita, con linea, se juntan). Vale el título en inglés o en castellano.
     De lo tuyo solo se pone lo que falta: un sitio sin el punto, la dirección, la ciudad o el enlace que ahora se saben sale en completan.
     tuyas: cada cosa que ya está, con su ficha. parte: es solo una temporada de la serie, y no dice cómo va entera. */
  function comparar(cosas, fichas) {
    var mias = MR.porNombre(fichas), r = { nuevos: [], avanzan: [], completan: [], iguales: [], tuyas: [] }, vistas = {}, usadas = {}, nombres = {};
    cosas.forEach(function (x) { var k = MR.claveObra(x.ficha.titulo); nombres[k] = (nombres[k] || 0) + 1; });
    cosas.forEach(function (x) {
      var n = x.ficha, k = n.categoria + "|" + MR.claveTitulo(n.titulo), a = n.categoria === "viajes" ? MR.anioDe(n.fin) : n.det.estreno;
      var f = mias(n.categoria, n.titulo).concat(x.aqui ? mias(n.categoria, x.aqui) : []).find(function (g) { return n.categoria === "comer" ? !usadas[g.id] && mismoSitio(n.det, g.det || {}) : !otroAnio(n, g); });
      if (n.categoria === "comer") {
        k += "|" + x.clave;
        if (f) {
          usadas[f.id] = true;
          var falta = DONDE.some(function (c) { return n.det[c] && !(f.det && f.det[c]); });
          if (falta && !(n.estado === "terminado" && f.estado === "pendiente")) {
            r.completan.push({ clave: x.clave, ficha: f, con: n, seguro: nombres[MR.claveObra(n.titulo)] === 1 });
            return;
          }
        }
      }
      if (f) r.tuyas.push({ ficha: f, con: x });
      var id = f ? f.id : k + (a || ""), ya = vistas[id], cambio = ya ? x.linea !== undefined && MR.cambioDe(ya.cambio ? ya.cambio.ficha : ya.ficha, x) : f && MR.cambioDe(f, x);
      if (ya && cambio) seguido(ya, cambio, n);
      else if (cambio) r.avanzan.push(vistas[id] = { clave: x.clave, ficha: f, con: n, cambio: cambio });
      else if (f || ya) r.iguales.push(n.titulo);
      else r.nuevos.push(vistas[id] = Object.assign({}, x));
    });
    return r;
  }
  /* Varias líneas de lo mismo, como en un diario («Empecé Dark», «He acabado Dark, un 9»), son una cosa: cada una sigue donde la dejó la de antes */
  function seguido(ya, cambio, n) {
    if (!ya.cambio) { ya.ficha = cambio.ficha; ya.sub = MR.loEntendido(ya.ficha); return; }
    var antes = ya.cambio;
    ya.cambio = Object.assign({}, antes, cambio.estado ? { avance: null } : null, cambio); ya.con = n;
    if (antes.nota !== undefined) ya.cambio.tenia = antes.tenia;
  }
  var DONDE = ["punto", "direccion", "ciudad", "mapa"];
  function completada(x) {
    var f = MR.clonar(x.ficha);
    f.det = f.det || {};
    DONDE.forEach(function (c) { if (x.con.det[c] && !f.det[c]) f.det[c] = x.con.det[c]; });
    return MR.prepararFicha(f);
  }
  /* Guarda lo elegido de una comparación. l: { nuevas (fichas), avanzan, completan, llenan ([{ ficha, llenar(ficha) }], opcional) }; una misma
     ficha puede salir en dos. → { texto, deshacer, faltan (ids de las que se pueden completar), sitios (¿son todo sitios de comer?) } */
  async function guardarComparada(l) {
    var nuevas = l.nuevas, llenan = l.llenan || [], antes = [], cambiadas = [];
    function cambiar(f, como) { var i = antes.indexOf(f); if (i < 0) { i = antes.push(f) - 1; cambiadas.push(f); } cambiadas[i] = como(cambiadas[i]); }
    l.avanzan.forEach(function (x) { cambiar(x.ficha, function () { return x.cambio.ficha; }); });
    l.completan.forEach(function (x) { cambiar(x.ficha, function () { return completada(x); }); });
    llenan.forEach(function (x) { cambiar(x.ficha, x.llenar); });
    var deshacer = await guardar(nuevas, cambiadas, antes), todas = nuevas.concat(l.completan.map(completada)), completadas = l.completan.length + llenan.length;
    var acaban = l.avanzan.filter(function (x) { return x.cambio.estado === "terminado"; }).length, avanzan = l.avanzan.length - acaban;
    return { deshacer: deshacer, faltan: faltan(todas), sitios: todas.length > 0 && todas.every(function (f) { return f.categoria === "comer"; }),
      texto: [nuevas.length ? MR.plural(nuevas.length, "ficha añadida", "fichas añadidas") : "", acaban ? MR.plural(acaban, "terminada", "terminadas") : "",
        avanzan ? MR.plural(avanzan, "puesta al día", "puestas al día") : "", completadas ? MR.plural(completadas, "completada", "completadas") : ""].filter(Boolean).join(" · ") };
  }
  /* (con las sugerencias desactivadas no se pregunta nada fuera sin que lo pidas) */
  function faltan(fichas) { return MR.store.estado.enLinea && MR.sugerencias.activas() ? MR.completar.faltan(fichas).map(function (f) { return f.id; }) : []; }
  /* Después de guardar no se pregunta nada: se cierra la hoja, se dice lo hecho (con «Deshacer») y lo que falta (la portada, el punto de un
     sitio…) se busca solo. Si son todo sitios, se va al mapa, que es donde salen.
     r: lo que da guardarComparada; p: lo que recibe la hoja (alCerrar, verMapa) */
  function seguir(r, p) {
    p.alCerrar();
    if (r.faltan.length) MR.completar.buscar(r.faltan);
    if (r.sitios) p.verMapa();
    MR.avisar(r.texto + (r.faltan.length && !r.sitios ? " · " + t("buscando portadas…") : ""), { accion: { texto: t("Deshacer"), hacer: r.deshacer } });
  }
  /* Una cosa nueva, como fila para elegir. otro: el título que se enseña en lugar del suyo */
  function fila(x, otro) {
    var f = x.ficha, nota = MR.ultimaNota(f).nota, dia = MR.ultimaFecha(f) ? MR.fmtFecha(MR.ultimaFecha(f)) : "", veces = MR.vecesDe(f).length + 1;
    return { clave: x.clave, titulo: otro || f.titulo, sub: [otro ? f.titulo : "", x.sub, String(x.sub || "").indexOf(dia) < 0 ? dia : "", nota === null ? "" : "★ " + MR.fmtNota(nota), veces > 1 ? MR.plural(veces, "vez", "veces") : ""].filter(Boolean).join(" · ") };
  }
  /* Lo tuyo que avanza, como fila para elegir: «T2 · Cap. 5 → T2 · Cap. 8», «Pendiente → Terminado · ★ 8 · 3 mar 2025» */
  function filaQueAvanza(x) {
    var f = x.ficha, c = x.cambio, antes = c.estado ? MR.nombreEstado(f.categoria, f.estado) : c.avance && MR.enMarcha(f.estado) ? MR.textoProgreso(MR.progreso(f), true) : "";
    return { clave: x.clave, titulo: f.titulo, sub: (antes ? antes + " → " : "") + MR.cambiosDe(c, true) + ((c.estado === "terminado" || c.otraVez) && x.con.fin ? " · " + MR.fmtFecha(x.con.fin) : "") };
  }
  /* Una comparación para elegir: lo tuyo que se completa o se pone al día, lo nuevo (por categoría y estado, o en «grupos») y lo que ya estaba.
     p: lista, cats (las categorías que salen), conCategoria (se dice aunque solo haya una), fila(x) y grupos (opcionales), fuera, poner;
     dentro, lo que haya que decir antes de la lista */
  U.Comparada = function (p) {
    var l = p.lista, cats = p.cats || [], cual = cats.length > 1 || p.conCategoria, grupos = [{ id: "completar", titulo: t("Ya los tenías: se completan"), ayuda: t("Solo se pone lo que falta. Comprueba que es el mismo sitio."),
      cosas: l.completan.map(function (x) { return { clave: x.clave, titulo: x.ficha.titulo, sub: x.con.det.direccion || x.con.det.ciudad || "" }; }) },
      { id: "avanzan", titulo: t("Ya los tienes: se ponen al día"), cosas: l.avanzan.map(filaQueAvanza) }];
    if (p.grupos) grupos = grupos.concat(p.grupos);
    else cats.forEach(function (c) {
      MR.cat(c).estados.slice().reverse().forEach(function (k) {
        grupos.push({ id: cual ? c + "-" + k : k, titulo: (cual ? t(MR.cat(c).nombre) + " · " : "") + MR.nombreEstado(c, k),
          cosas: l.nuevos.filter(function (x) { return x.ficha.categoria === c && x.ficha.estado === k; }).map(function (x) { return (p.fila || fila)(x); }) });
      });
    });
    return html`
      ${p.children}
      <${U.ListaElegir} grupos=${grupos} fuera=${p.fuera} poner=${p.poner} />
      ${l.iguales.length > 0 && html`<p class="ayuda" data-iguales=${l.iguales.length}>${l.iguales.length > 6 ? t("Ya apuntados y sin cambios: {n}.", { n: l.iguales.length }) : t("Ya apuntados o repetidos: {titulos}.", { titulos: l.iguales.join(", ") })}</p>`}`;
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
  MR.traer = { fuera: fuera, recordar: recordar, guardar: guardar, sinTocar: sinTocar, comparar: comparar, guardarComparada: guardarComparada, faltan: faltan, seguir: seguir, fila: fila, mismoSitio: mismoSitio };
})();
