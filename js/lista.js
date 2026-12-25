/* La hoja de una lista que ya tienes escrita, una cosa por línea: se enseña lo que se ha entendido de cada una (js/leer.js) antes de
   guardar nada. */
(function () {
  "use strict";
  var P = window.htmPreact, html = P.html, useState = P.useState, useMemo = P.useMemo, useEffect = P.useEffect, useRef = P.useRef, t = MR.t, U = MR.ui, Icono = U.Icono;

  var CLAVE = "lista-escrita";   /* lo que se dejó a medias en este dispositivo */
  /* un ejemplo de cada categoría: enseña qué se puede poner al lado del título */
  var EJEMPLOS = {
    videojuegos: "Elden Ring 9,5/10\nHollow Knight (Switch)\nStardew Valley 120 h", peliculas: "Dune (2021) 9/10\nParásitos\nInterstellar 12/05/2024",
    series: "The Bear T2 E5\nDark 9/10\nSeverance", libros: "1984 - George Orwell\nEl hobbit 8/10\nDune cap. 12", manga: "One Piece cap. 1100\nMonster 10/10\nVagabond",
    manhwa: "Solo Leveling cap. 179\nTower of God 9/10\nLookism", comer: "Can Paixano, Barcelona\nCasa Montaña, Valencia 8/10", viajes: "Roma, Italia\nLisboa 2019\nJapón"
  };
  var DE_TODO = "Elden Ring 9,5/10\nThe Bear T2 E5\nOne Piece cap. 1100\nAyer vi Dune en HBO";   /* si no se ha elegido ninguna */
  /* p: categoria, estado, texto (lo que ya viene escrito), elegida (false: la categoría es solo la que había puesta), alCerrar, verMapa() */
  U.HojaLista = function (p) {
    var inicial = useRef(null);
    if (!inicial.current) {
      var x = !p.texto && MR.local.leer(CLAVE, null), previa = x && typeof x.texto === "string" && x.texto.trim() ? x : null, id = (previa || p).categoria || MR.local.leer("ultima-categoria", "");
      var laCat = MR.CATEGORIAS.some(function (c) { return c.id === id; }) ? MR.cat(id) : MR.CATEGORIAS[0];
      inicial.current = { texto: previa ? previa.texto : p.texto || "", categoria: laCat.id, estado: MR.estadoCompatible(laCat, (previa || p).estado || "pendiente"), sabida: !!(previa || p.categoria),
        como: previa ? previa.como || "todo" : p.categoria && p.elegida !== false ? "todo" : "adivina", puestas: (previa && previa.puestas) || {} };
    }
    var e1 = useState(inicial.current.texto), texto = e1[0], setTexto = e1[1];
    var e2 = useState(inicial.current.categoria), cat = e2[0], setCat = e2[1];
    var e3 = useState(inicial.current.estado), estado = e3[0], setEstado = e3[1];
    var e4 = useState({}), fuera = e4[0], setFuera = e4[1];
    var e5 = useState(false), ocupado = e5[0], setOcupado = e5[1];
    var e6 = useState(inicial.current.como), como = e6[0], setComo = e6[1];   /* cómo se sabe de qué es cada cosa: lo dice MR.leerLista */
    var e7 = useState(inicial.current.puestas), puestas = e7[0], setPuestas = e7[1];
    var area = useRef(null), listo = useRef(false), ultima = useRef(null);
    useEffect(function () { if (area.current && !texto) area.current.focus(); }, []);
    P.useLayoutEffect(function () {   /* (antes de pintar: si se cierra enseguida, lo último escrito también queda) */
      if (listo.current) return;
      if (texto.trim()) MR.local.guardar(CLAVE, { texto: texto, categoria: cat, estado: estado, como: como, puestas: puestas }); else MR.local.quitar(CLAVE);
    }, [texto, cat, estado, como, puestas]);
    var cosas = useMemo(function () { return MR.leerLista(texto, cat, estado, como, puestas); }, [texto, cat, estado, como, puestas]);
    /* deLista: la categoría de lo que no se sabe de qué es; reparte: hay cosas puestas en otra (y entonces se puede cambiar una a una);
       quedan: hay alguna que no se sabe */
    var deLista = cosas.categoria, reparte = cosas.some(function (x) { return x.movida || x.puesta; }), quedan = cosas.some(function (x) { return x.puesta || (!x.movida && !x.suya); });
    /* (mientras se guarda, la de antes: si no, por un momento todas salen como ya apuntadas) */
    var lista = useMemo(function () {
      if (ocupado) return ultima.current;
      var r = ultima.current = MR.traer.comparar(cosas, MR.store.activas());
      r.nuevos = r.nuevos.map(function (x) { return Object.assign({}, x, { clave: x.linea }); });   /* (lo que se desmarca es la línea, sea de la categoría que sea) */
      return r;
    }, [cosas, MR.store.estado.version, ocupado]);
    function elegidas(l) { return l.filter(function (x) { return !fuera[x.clave]; }); }
    var nuevas = elegidas(lista.nuevos), completar = elegidas(lista.completan), avanzan = elegidas(lista.avanzan);
    var cuantas = nuevas.length + completar.length + avanzan.length, hay = lista.nuevos.length + lista.completan.length + lista.avanzan.length + lista.iguales.length;
    var cats = MR.CATEGORIAS.map(function (c) { return c.id; }).filter(function (id) { return cosas.some(function (x) { return x.ficha.categoria === id; }); });
    /* lo que ya dice la propia lista («Pelis por ver:») no se pregunta */
    var suya = cosas.length > 0 && cosas.every(function (x) { return x.suya; }), suyo = cosas.length > 0 && cosas.every(function (x) { return x.suyo; }), deEstado = suya && cats.length === 1 ? cats[0] : deLista;
    function cerrar() {
      if (ocupado) return;
      if (texto.trim()) MR.avisar(t("Lo que has escrito se queda aquí: al volver a abrir la lista, sigue ahí."));
      p.alCerrar();
    }
    /* (con lo pegado se quita el teclado del móvil, para que se vea lo que se ha entendido) */
    function pegar(x) { if (x.trim()) { setTexto(x.trim()); area.current.blur(); } }
    async function guardar() {
      setOcupado(true);
      try {
        var r = await MR.traer.guardarComparada({ nuevas: nuevas.map(function (x) { return x.ficha; }), avanzan: avanzan, completan: completar });
        listo.current = true; MR.local.quitar(CLAVE); MR.local.guardar("ultima-categoria", deLista);
        MR.traer.seguir(r, p);
      } catch (e) { console.warn(e); setOcupado(false); MR.avisarFallo(e); }
    }
    /* (si hay cosas repartidas, se elige la de las demás; si no, o si son sitios o viajes, la de todo) */
    function elegirCat(id) { setCat(id); setComo(reparte && !MR.sonSitios(id) ? "resto" : "todo"); setEstado(MR.estadoCompatible(MR.cat(id), estado)); }
    function repartir(si) { setCat(deLista); setComo(si ? "resto" : "todo"); setPuestas({}); }
    /* repartidas, cada una dice su categoría y ahí mismo se cambia: van por estados, para que al cambiarla no se vaya a otro sitio */
    function conCategoria(x) {
      return Object.assign(MR.traer.fila(x), { lado: function (si) {
        return html`<span class="campo"><select data-categoria-de=${x.ficha.titulo} aria-label=${t("Categoría de {titulo}", { titulo: x.ficha.titulo })} disabled=${!si} value=${x.ficha.categoria}
          onChange=${function (e) { var y = Object.assign({}, puestas); y[x.linea] = e.target.value; setPuestas(y); }}>
          ${MR.CATEGORIAS.map(function (c) { return html`<option key=${c.id} value=${c.id}>${t(c.singular)}</option>`; })}</select></span>`;
      } });
    }
    var grupos = reparte && Object.keys(MR.ESTADOS).reverse().map(function (k) {
      return { id: k, titulo: t(MR.ESTADOS[k].nombre), cosas: lista.nuevos.filter(function (x) { return x.ficha.estado === k; }).map(conCategoria) };
    });
    return html`<${U.Hoja} titulo=${t("Una lista escrita")} alCerrar=${cerrar} id="lista-cuerpo" pie=${hay > 0 && html`
      <button type="button" class="boton" data-accion="lista-guardar" disabled=${ocupado || !cuantas} onClick=${guardar}>${ocupado ? t("Guardando…") : t("Guardar {n}", { n: cuantas })}</button>`}>
      <div class="traer-pasos" data-lista-escrita="1">
        <div class="campo">
          <div class="campo-cab"><label for="l-texto">${t("Una cosa por línea")}</label>
            ${texto ? html`<button type="button" class="enlace" key="borrar" data-accion="lista-borrar" onClick=${function () { setTexto(""); area.current.focus(); }}>${t("Borrar")}</button>`
              : html`<${U.BotonPegar} key="pegar" clase="enlace" accion="lista-pegar" poner=${pegar} noDeja=${function () { area.current.focus(); }} />`}</div>
          <textarea id="l-texto" class="lista-texto" ref=${area} value=${texto} placeholder=${como === "adivina" && !MR.sonSitios(cat) ? DE_TODO : EJEMPLOS[cat]} spellcheck="false" onInput=${function (e) { setTexto(e.target.value); }}></textarea>
          <span class="ayuda">${t("Al lado del título se entiende la nota, la fecha, la plataforma, por dónde vas, el autor o la ciudad.")} ${t("También entiende una frase: «{frase}».", { frase: t("Ayer vi Dune en HBO con Ana, un 9") })}</span>
        </div>
        ${(reparte || cosas.otras > 0) && html`<p class="ayuda" data-reparte=${reparte ? "1" : "0"}>${reparte && t("Cada cosa va a su categoría.") + " "}
          <button type="button" class="enlace" data-accion=${reparte ? "lista-todo" : "lista-repartir"} onClick=${function () { repartir(!reparte); }}>${reparte ? t("Todo en {categoria}", { categoria: t(MR.cat(deLista).nombre) }) : t("Poner cada cosa en su categoría")}</button></p>`}
        ${!suya && (quedan || !cosas.length) && html`<${U.ElegirCategoria} key=${deLista !== cat ? "sola" : ""} valor=${deLista} titulo=${(reparte || cosas.some(function (x) { return x.suya; })) && t("Categoría de los demás")}
          plegada=${inicial.current.sabida || deLista !== cat || como !== "adivina"} plegar=${true} elegir=${elegirCat} />`}
        ${!suyo && html`<${U.ElegirEstado} categoria=${deEstado} valor=${MR.estadoCompatible(MR.cat(deEstado), estado)} elegir=${setEstado} />`}
        ${hay > 0 && html`<${U.Comparada} lista=${lista} cats=${cats} conCategoria=${suya} grupos=${grupos} fuera=${fuera} poner=${setFuera} />`}
      </div>
    </${U.Hoja}>`;
  };
})();
