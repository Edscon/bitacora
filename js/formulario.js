/* Formulario de añadir y editar. Primero título y categoría; el resto se puede completar después. */
(function () {
  var MR = window.MR, U = MR.ui;
  var P = MR.P, html = P.html, useState = P.useState, useEffect = P.useEffect, useRef = P.useRef, useMemo = P.useMemo;
  var Icono = U.Icono;
  var t = MR.t;

  /* Valores ya usados, para sugerirlos. */
  function sugerencias(fichas, categoria) {
    var etiquetas = new Map(), deAqui = new Map(), personas = new Map(), campos = {}, uso = {};
    function sumar(mapa, v) { if (!v) return; var k = MR.normalizar(v), x = mapa.get(k); if (x) x.n++; else mapa.set(k, { v: String(v), n: 1 }); }
    fichas.forEach(function (f) {
      (f.etiquetas || []).forEach(function (x) { sumar(etiquetas, x); if (f.categoria === categoria) sumar(deAqui, x); });
      (f.con || []).forEach(function (x) { sumar(personas, x); });
      if (f.recomendado) sumar(personas, f.recomendado);
      /* cuántas veces se ha elegido cada opción, por lista (películas y series comparten la suya) */
      MR.cat(f.categoria).campos.forEach(function (c) {
        if (c.tipo !== "eleccion" || !f.det) return;
        var u = uso[c.lista] = uso[c.lista] || {};
        MR.listaDe(f.det[c.id]).forEach(function (x) { var k = MR.normalizar(x); u[k] = (u[k] || 0) + 1; });
      });
      if (f.categoria === categoria && f.det) {
        Object.keys(f.det).forEach(function (k) {
          if (typeof f.det[k] !== "string") return;
          campos[k] = campos[k] || new Map();
          sumar(campos[k], f.det[k]);
        });
      }
    });
    /* las más usadas, primero */
    function lista(m) { return Array.from(m.values()).sort(function (a, b) { return b.n - a.n || MR.comparar(a.v, b.v); }).map(function (x) { return x.v; }); }
    var porCampo = {};
    MR.cat(categoria).campos.forEach(function (c) {
      if (!c.sugerir) return;
      porCampo[c.id] = lista(campos[c.id] || new Map());
    });
    /* lo que ya se elige más arriba (género, plataforma…), en los dos idiomas */
    var arriba = new Set();
    MR.cat(categoria).campos.forEach(function (c) {
      if (c.tipo === "eleccion") MR.opcionesDe(c, []).forEach(function (o) { arriba.add(MR.normalizar(o)); arriba.add(MR.normalizar(MR.tOp(o))); });
    });
    /* las etiquetas de esta categoría van delante, y se ofrecen a un toque las que no repiten lo de arriba */
    var propias = lista(deAqui).map(function (x) { return etiquetas.get(MR.normalizar(x)).v; }), sonPropias = new Set(propias);
    return { etiquetas: propias.concat(lista(etiquetas).filter(function (x) { return !sonPropias.has(x); })), etiquetasPropias: new Set(propias.filter(function (x) { return !arriba.has(MR.normalizar(x)); })), personas: lista(personas), campos: porCampo, uso: uso };
  }

  /* Elegir de una lista de opciones habituales, con un botón para añadir una propia. De las listas largas se ven
     primero las que usas (o, si aún hay pocas fichas, las más habituales) y las elegidas; el resto, en «Ver más». */
  var A_LA_VISTA = 8, POCAS = 4, YA_SE_SABE = 5;
  function Eleccion(p) {
    var c = p.campo;
    var e1 = useState(false), anadiendo = e1[0], setAnadiendo = e1[1];
    var e2 = useState(""), txt = e2[0], setTxt = e2[1];
    var refNueva = useRef(null);
    var elegidos = MR.listaDe(p.valor);
    var opciones = MR.opcionesDe(c, elegidos);
    var e3 = useState(false), todas = e3[0], setTodas = e3[1];
    /* se decide al abrir el formulario, para que nada cambie de sitio mientras se elige */
    var primeras = useMemo(function () {
      var uso = p.uso || {}, veces = 0, usadas = 0;
      opciones.forEach(function (o) { var n = uso[MR.normalizar(o)] || 0; veces += n; if (n) usadas++; });
      /* con unas cuantas fichas ya se sabe cuáles son las tuyas: basta con esas */
      var caben = veces >= YA_SE_SABE ? Math.min(A_LA_VISTA, Math.max(POCAS, usadas)) : A_LA_VISTA;
      return opciones.map(function (o, i) { return { o: o, i: i, n: uso[MR.normalizar(o)] || 0 }; })
        .sort(function (a, b) { return b.n - a.n || a.i - b.i; }).slice(0, caben).map(function (x) { return x.o; });
    }, []);
    var larga = opciones.length > primeras.length + 2;
    if (larga) {
      var resto = opciones.filter(function (o) { return primeras.indexOf(o) < 0; });
      opciones = primeras.concat(resto);
    }
    var visibles = larga && !todas ? opciones.filter(function (o) { return primeras.indexOf(o) >= 0 || esta(o); }) : opciones;
    function esta(o) { return elegidos.some(function (x) { return MR.mismoTexto(x, o); }); }
    function alternar(o) {
      if (c.varias) p.alCambiar(c.id, esta(o) ? elegidos.filter(function (x) { return !MR.mismoTexto(x, o); }) : elegidos.concat([o]));
      else p.alCambiar(c.id, esta(o) ? null : o);
    }
    function anadir() {
      var v = txt.trim();
      setTxt(""); setAnadiendo(false);
      if (!v) return;
      /* Si ya existe (con otro uso de mayúsculas, en el otro idioma o con otro nombre: «Disney Plus»), se elige la que hay. */
      var existente = opciones.find(function (o) { return MR.mismoTexto(o, v); }) || MR.opcionDe(c, v, true);
      var valor = existente || v;
      if (!existente) MR.store.anadirOpcion(c.lista, v).catch(function () {});
      if (!esta(valor)) p.alCambiar(c.id, c.varias ? elegidos.concat([valor]) : valor);
    }
    P.useLayoutEffect(function () { if (anadiendo && refNueva.current) refNueva.current.focus(); }, [anadiendo]);
    return html`<fieldset class="campo ancho" id=${"campo-" + c.id}>
      <legend>${t(c.etiqueta)}${c.varias && html` <span class="nota-legenda">${t("puedes elegir varias")}</span>`}</legend>
      <div class="opciones">
        ${visibles.map(function (o) {
          return html`<button type="button" class="opcion" key=${o} aria-pressed=${esta(o)} onClick=${function () { alternar(o); }}>${MR.tOp(o)}</button>`;
        })}
        ${larga && html`<button type="button" class="opcion nueva" key="_mas" data-ver-mas=${c.id} aria-expanded=${todas} onClick=${function () { setTodas(!todas); }}>${todas ? t("Ver menos") : t("Ver más ({n})", { n: opciones.length - visibles.length })}</button>`}
        ${!anadiendo && html`<button type="button" class="opcion nueva" key="_otra" data-anadir=${c.id} onClick=${function () { setAnadiendo(true); }}><${Icono} n="mas" t=${14} />${t("Otra")}</button>`}
      </div>
      ${anadiendo && html`<div class="nueva-opcion">
        <input class="entrada" type="text" ref=${refNueva} value=${txt} maxlength="40" enterkeyhint="done" autocomplete="off"
          aria-label=${t("Nueva opción para {campo}", { campo: t(c.etiqueta) })} placeholder=${t("Escribe la nueva opción")}
          onInput=${function (e) { setTxt(e.target.value); }}
          onKeyDown=${function (e) {
            if (e.key === "Enter") { e.preventDefault(); anadir(); }
            else if (e.key === "Escape") { e.stopPropagation(); setTxt(""); setAnadiendo(false); }
          }} />
        <button type="button" class="boton pequeno" onClick=${anadir}>${t("Añadir")}</button>
        <button type="button" class="boton secundario pequeno" onClick=${function () { setTxt(""); setAnadiendo(false); }}>${t("Cancelar")}</button>
      </div>`}
    </fieldset>`;
  }

  function Campo(p) {
    var c = p.campo, v = p.valor, id = "campo-" + c.id;
    function poner(x) { p.alCambiar(c.id, x); }
    if (c.tipo === "eleccion") return html`<${Eleccion} campo=${c} valor=${v} uso=${p.uso} alCambiar=${p.alCambiar} />`;
    if (c.tipo === "opcion" || c.tipo === "si_no") {
      var ops = c.tipo === "si_no" ? [[true, "Sí"], [false, "No"]] : c.opciones;
      return html`<fieldset class=${"campo" + (c.medio ? " medio" : "")} id=${id}>
        <legend>${t(c.etiqueta)}</legend>
        <div class="opciones">
          ${ops.map(function (o) {
            return html`<button type="button" class="opcion" key=${String(o[0])} aria-pressed=${v === o[0]}
              onClick=${function () { poner(v === o[0] ? null : o[0]); }}>${t(o[1])}</button>`;
          })}
        </div>
      </fieldset>`;
    }
    if (c.tipo === "largo") {
      return html`<div class="campo"><label for=${id}>${t(c.etiqueta)}</label>
        <textarea id=${id} value=${v || ""} onInput=${function (e) { poner(e.target.value); }}></textarea></div>`;
    }
    if (c.tipo === "numero") {
      return html`<div class=${"campo" + (c.medio ? " medio" : "")}><label for=${id}>${t(c.etiqueta)}</label>
        <div class="con-sufijo">
          <input class="entrada" id=${id} type="number" inputmode="decimal" min="0" step="any" value=${v === null || v === undefined ? "" : v}
            onInput=${function (e) { poner(e.target.value === "" ? null : e.target.value); }} />
          ${c.sufijo && html`<span>${c.sufijo}</span>`}
        </div></div>`;
    }
    if (c.tipo === "enlace") {
      var mal = v && !/^https:\/\/\S+$/.test(String(v).trim());
      return html`<div class="campo ancho"><label for=${id}>${t(c.etiqueta)}</label>
        <input class=${"entrada" + (mal ? " mal" : "")} id=${id} type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck=${false}
          placeholder=${c.marcador || "https://"} value=${v || ""} aria-invalid=${!!mal}
          onInput=${function (e) { poner(e.target.value); }} />
        ${mal && html`<span class="error-campo">${t("El enlace tiene que empezar por https://")}</span>`}
        ${p.nota && html`<span class="ayuda fuerte" role="status" data-nota-enlace>${p.nota}</span>`}
        ${c.ayuda && html`<span class="ayuda">${t(c.ayuda)}</span>`}
      </div>`;
    }
    var lista = p.sugeridos || [];
    return html`<div class="campo"><label for=${id}>${t(c.etiqueta)}</label>
      <input class="entrada" id=${id} type="text" value=${v || ""} list=${lista.length ? id + "-lista" : undefined} autocomplete="off"
        onInput=${function (e) { poner(e.target.value); }} />
      ${lista.length > 0 && html`<datalist id=${id + "-lista"}>${lista.slice(0, 60).map(function (s) { return html`<option key=${s} value=${s}></option>`; })}</datalist>`}
    </div>`;
  }

  /* Por dónde vas: en qué se cuenta (si se puede elegir), el número y, en las series, la temporada. */
  function CampoProgreso(p) {
    var c = p.campo, f = p.ficha;
    var bruto = (f.det && f.det[c.id] && typeof f.det[c.id] === "object") ? f.det[c.id] : {};
    var pr = MR.progreso(f), u = pr.u;
    function texto(v) { return v === null || v === undefined ? "" : String(v); }
    var escrito = texto(bruto.n);
    function poner(n, unidad, temporada) {
      var v = { n: n, u: unidad };
      if (c.temporada) v.t = temporada === undefined ? (bruto.t === undefined ? null : bruto.t) : temporada;
      p.alCambiar(c.id, v);
    }
    return html`<fieldset class="campo" data-campo=${c.id}>
      <legend>${f.estado === "abandonado" ? t("Hasta dónde llegué") : t(c.etiqueta)}</legend>
      <div class="progreso-form">
        ${c.temporada && html`<div class="con-sufijo">
          <span>${t("Temporada")}</span>
          <input class="entrada" id=${"campo-" + c.id + "-t"} type="number" inputmode="numeric" min="0" step="1" value=${texto(bruto.t)}
            aria-label=${t("Temporada")} placeholder=${t("Número")}
            onInput=${function (e) { poner(bruto.n === undefined ? null : bruto.n, u, e.target.value === "" ? null : e.target.value); }} />
        </div>`}
        ${c.unidades.length > 1 && html`<div class="opciones">
          ${c.unidades.map(function (x) {
            return html`<button type="button" class="opcion" key=${x} data-unidad=${x} aria-pressed=${u === x}
              onClick=${function () { MR.local.guardar("unidad-" + f.categoria, x); poner(bruto.n === undefined ? null : bruto.n, x); }}>${t(MR.UNIDADES[x].nombre)}</button>`;
          })}
        </div>`}
        <div class="con-sufijo">
          ${c.unidades.length === 1 && html`<span>${t(pr.unidad.nombre)}</span>`}
          <input class="entrada" id=${"campo-" + c.id} type="number" inputmode="decimal" min="0" step="any" value=${escrito}
            aria-label=${t(pr.unidad.nombre)} placeholder=${t("Número")}
            onInput=${function (e) { poner(e.target.value === "" ? null : e.target.value, u); }} />
          ${pr.total !== null && !pr.unidad.tope && html`<span>${t("de {total}", { total: MR.fmtNumero(pr.total) })}</span>`}
        </div>
      </div>
    </fieldset>`;
  }

  /* Portada: una imagen elegida, pegada o arrastrada. Sin imagen se usa la portada generada. */
  function CampoPortada(p) {
    var f = p.ficha, g = p.galeria;
    var ref = useRef(null);
    function elegida(e) {
      var a = e.target.files && e.target.files[0];
      e.target.value = "";
      if (a) p.alElegir(a);
    }
    function soltada(e) {
      e.preventDefault();
      var a = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (a && /^image\//.test(a.type)) p.alElegir(a);
    }
    return html`<fieldset class="campo ancho">
      <legend>${t("Portada")}</legend>
      <div class="portada-campo" onDragOver=${function (e) { e.preventDefault(); }} onDrop=${soltada}>
        <div class="portada-muestra"><${U.Portada} ficha=${f} sinRotulo=${true} /></div>
        <div class="portada-acciones">
          <input type="file" accept="image/*" class="solo-lector" id="f-portada" ref=${ref} tabindex="-1" onChange=${elegida} />
          <div class="acciones">
            <button type="button" class="boton secundario pequeno" disabled=${p.subiendo} onClick=${function () { if (ref.current) ref.current.click(); }}>
              ${p.subiendo ? t("Subiendo…") : f.portada ? t("Cambiar imagen") : t("Elegir imagen")}</button>
            ${p.puedeBuscar && html`<button type="button" class="boton secundario pequeno" data-accion="buscar-portada" disabled=${!!(g && g.cargando)} onClick=${p.alBuscar}>
              ${g && g.cargando ? t("Buscando…") : t("Buscar una portada")}</button>`}
            ${f.portada && !p.subiendo && html`<button type="button" class="boton secundario pequeno" onClick=${p.alQuitar}>${t("Quitar la imagen")}</button>`}
          </div>
          ${p.error && html`<span class="error-campo" role="alert">${p.error}</span>`}
          ${g && g.lista.length > 0 && html`<div class="galeria" role="group" aria-label=${t("Portadas encontradas")} aria-busy=${!!g.cargando}>
            ${g.lista.map(function (x) {
              /* cada una es una imagen que ya se ha visto cargar y es vertical */
              var u = MR.sugerencias.muestra(x.imagen), nombre = x.titulo + (x.linea ? " · " + x.linea : "");
              return html`<button type="button" class="galeria-una" key=${x.clave} title=${nombre} aria-label=${nombre} onClick=${function () { p.alTomar(x); }}>
                <img src=${u} alt="" decoding="async" referrerpolicy="no-referrer"
                  onError=${function (e) { e.target.parentNode.style.display = "none"; }} /></button>`;
            })}
          </div>
          <span class="ayuda">${t("Fuente: {fuentes}", { fuentes: p.fuentes })}</span>`}
          ${g && !g.cargando && !g.lista.length && html`<span class="ayuda fuerte" data-galeria="vacia">${t("No he encontrado ninguna portada con ese título.")}</span>`}
          <span class="ayuda solo-ancho">${t("También puedes pegarla o arrastrarla aquí.")}</span>
        </div>
      </div>
    </fieldset>`;
  }

  /* La miniatura de una sugerencia: su primera imagen que sirve de portada (carga y es vertical). Cada una se
     comprueba antes de enseñarla; si no sirve se pasa a la siguiente, y si no queda ninguna se ve la icona de debajo. */
  function Miniatura(p) {
    var e = useState(0), repintar = e[1], vivo = useRef(true);
    var m = MR.sugerencias.mejor(p.sugerencia), u = m ? MR.sugerencias.muestra(m.imagen) : "";
    function otra() { if (vivo.current) repintar(function (n) { return n + 1; }); }
    useEffect(function () { return function () { vivo.current = false; }; }, []);
    useEffect(function () { if (m && !m.vista) MR.sugerencias.comprobar(m.imagen).then(otra); }, [u, !!(m && m.vista)]);
    if (!m || !m.vista) return null;
    return html`<img key=${u} src=${u} alt="" decoding="async" referrerpolicy="no-referrer"
      onError=${function () { MR.sugerencias.rota(u); otra(); }} />`;
  }

  function conDedo() { return window.matchMedia("(pointer: coarse)").matches; }
  /* Al salir de un campo, cuando acabe el clic que lo ha causado (si lo hay): si lo de debajo se moviera antes, el clic caería en otro sitio. */
  function trasElClic(hacer) {
    var reloj = setInterval(function () { if (!document.querySelector(":active")) ya(); }, 250);
    function ya() { clearInterval(reloj); document.removeEventListener("click", ya); setTimeout(hacer, 0); }   /* (con lo que haya hecho el clic ya puesto) */
    document.addEventListener("click", ya);
  }
  /* En «x», lo que ha cambiado de «antes» a «ahora» */
  function conLoTocado(x, antes, ahora) { Object.keys(ahora).forEach(function (k) { if (k !== "det" && JSON.stringify(antes[k]) !== JSON.stringify(ahora[k])) x[k] = ahora[k]; }); }
  /* El título también entiende una frase entera: se enseña con un ejemplo las primeras veces, hasta que se usa. */
  var VECES = 8;
  function unaFrase(cat) {
    return { videojuegos: t("He acabado Elden Ring en la PS5, un 9"), peliculas: t("Ayer vi Dune en HBO con Ana, un 9"), series: t("Voy por el 6 de The Bear"), libros: t("Voy por la 80 de Dune"),
      manga: t("Voy por el 1100 de One Piece"), manhwa: t("He empezado Solo Leveling"), comer: t("Ayer cenamos en Can Roca con Ana, un 8"), viajes: t("En mayo fuimos a Roma con Ana") }[cat];
  }

  U.Formulario = function (p) {
    var est = useState(function () { return MR.clonar(p.inicial); }), f = est[0], setF = est[1];
    var e2 = useState(false), guardando = e2[0], setGuardando = e2[1];
    var e3 = useState(""), error = e3[0], setError = e3[1];
    var e4 = useState(!!p.recuperado || !!p.modificada), tocado = e4[0], setTocado = e4[1];
    var e5 = useState(false), intentado = e5[0], setIntentado = e5[1];
    var e6 = useState(false), verLeyenda = e6[0], setVerLeyenda = e6[1];
    var e7 = useState(function () { return (!p.esNueva && !p.modificada) || !!p.compartida || (!!p.esNueva && MR.local.leer("mas-detalles", false)); }), abierto = e7[0], setAbierto = e7[1];
    var e8 = useState(false), subiendo = e8[0], setSubiendo = e8[1];
    var e9 = useState(""), errorFoto = e9[0], setErrorFoto = e9[1];
    var e10 = useState({ abierto: false, lista: [], cargando: false }), caja = e10[0], setCaja = e10[1];   /* sugerencias para el título */
    var e11 = useState(-1), activo = e11[0], setActivo = e11[1];
    /* La última sugerencia elegida en este formulario: la ficha como estaba (antes) y como la dejó (despues), para deshacer. */
    var e12 = useState(null), relleno = e12[0], setRelleno = e12[1];
    var e13 = useState(null), galeria = e13[0], setGaleria = e13[1];   /* portadas encontradas con el botón de buscar */
    var e14 = useState(""), notaEnlace = e14[0], setNotaEnlace = e14[1];   /* lo que se ha leído del enlace de donde lo lees */
    var e15 = useState(false), subsPedidas = e15[0], setSubsPedidas = e15[1];
    var e16 = useState(!!p.compartida && !p.inicial.titulo), sinNombre = e16[0], setSinNombre = e16[1];   /* ha llegado un enlace que no dice cómo se llama */
    var refTitulo = useRef(null), refCampoTitulo = useRef(null);
    /* Al acabar algo desde su ficha, lo que toca es la nota y la fecha: qué es y su estado ya se saben, y se enseñan si se piden. */
    var eQ = useState(!(p.modificada && !p.esNueva && String(p.inicial.titulo || "").trim())), verQue = eQ[0], setVerQue = eQ[1];
    /* entero: el título ha llegado escrito de una vez (compartido, buscado, un enlace pegado) y, si está claro qué obra es, se rellena solo */
    var tecleado = useRef(!!p.sugerir), entero = useRef(!!p.entero), descartado = useRef(""), aMano = useRef(""), ultimoTitulo = useRef(""), vivo = useRef(true);
    var turno = useRef(0), turnoCopia = useRef(0), copia = useRef(null), dejarCopia = useRef(null), dejarGaleria = useRef(null);
    /* La vuelta de un viaje nuevo empieza siendo hoy: mientras no la toques, va detrás de la salida que pongas. */
    var vueltaMia = useRef(!p.esNueva || !!p.recuperado || p.inicial.fin !== MR.hoy());
    var midiendo = useRef(null);   /* la portada elegida cuya forma todavía se está mirando */
    var refRelleno = useRef(null);
    refRelleno.current = relleno;
    /* La frase del título que ya se ha puesto en su sitio: la ficha como estaba (antes) y como quedó (despues), para deshacer. */
    var eF = useState((p.esNueva && p.puesto) || null), puesto = eF[0], setPuesto = eF[1];
    var llegado = useRef((p.esNueva && p.llegado) || null);   /* la ficha como ha llegado de un enlace o de otra app, si no se ha escrito aquí */
    var yaLeidos = useRef([]);   /* los títulos que han salido de esa frase o de una sugerencia; null si se ha pedido dejar lo escrito como está */
    var elegida = useRef(p.sabida ? "sabida" : "");   /* si la categoría se ha elegido («tocada», con el título ya escrito: es de eso), o es la última que se usó */
    var conEjemplo = useState(function () { return !!p.esNueva && !p.inicial.titulo && !p.compartida && MR.local.leer("frase", 0) < VECES; })[0];
    var subidas = useRef([]);   /* imágenes subidas desde este formulario, para no dejar sueltas las que no se usen */
    var cat = MR.cat(f.categoria);
    var leyenda = MR.store.leyenda();
    var sug = useMemo(function () { return sugerencias(MR.store.activas(), f.categoria); }, [f.categoria, MR.store.estado.version]);
    /* Las notas por apartado se ven si esta ficha ya tiene, si las pones en esta categoría o si las pides; si no, son un botón. */
    var usaSubs = useMemo(function () {
      return MR.store.activas().some(function (x) { return x.categoria === f.categoria && !x.ejemplo && x.subnotas && Object.keys(x.subnotas).length > 0; });
    }, [f.categoria, MR.store.estado.version]);
    var verSubs = subsPedidas || usaSubs || Object.keys(f.subnotas || {}).length > 0;

    P.useLayoutEffect(function () {   /* antes de pintar: si no, lo primero que se escribe se pierde */
      /* (con el título ya puesto, en el móvil no se abre el teclado, que taparía lo demás) */
      if (p.esNueva && refTitulo.current && !(p.entero && p.inicial.titulo && conDedo())) refTitulo.current.focus();
      /* si se ha tocado un dato de la ficha, el formulario se abre en él */
      var el = p.campo && document.getElementById(p.campo);
      if (el) { (el.closest(".campo") || el).scrollIntoView({ block: "center" }); (el.querySelector(".opcion[aria-pressed='true']") || el).focus({ preventScroll: true }); }
    }, []);
    /* Borrador: lo escrito se conserva en este dispositivo hasta que se guarda o se descarta. */
    var ultimo = useRef(null);
    ultimo.current = { f: f, tocado: tocado, puesto: puesto };
    function apuntarBorrador() {
      var u = ultimo.current;
      if (u.tocado) MR.local.guardar("borrador", { ficha: u.f, esNueva: !!p.esNueva, rechazada: !!p.rechazada, puesto: u.puesto, llegado: llegado.current, cuando: Date.now() });
    }
    useEffect(function () {
      if (!tocado) return;
      var temporizador = setTimeout(apuntarBorrador, 350);
      return function () { clearTimeout(temporizador); };
    }, [f, tocado]);
    /* Si se cambia de app o se cierra la pestaña a media frase, se apunta en ese mismo momento. */
    useEffect(function () {
      function alOcultar() { if (document.visibilityState === "hidden") apuntarBorrador(); }
      document.addEventListener("visibilitychange", alOcultar);
      window.addEventListener("pagehide", apuntarBorrador);
      return function () { document.removeEventListener("visibilitychange", alOcultar); window.removeEventListener("pagehide", apuntarBorrador); };
    }, []);

    /* Un aviso de «falta esto» se quita o se cambia en cuanto se corrige, sin esperar a otro intento. */
    var deValidar = useRef(false);
    useEffect(function () {
      if (!deValidar.current) return;
      var fallo = validar(MR.prepararFicha(f));
      if (!fallo) deValidar.current = false;
      if (fallo !== error) setError(fallo);
    }, [f]);

    /* ---- Sugerencias al escribir el título ---- */
    var textoTitulo = String(f.titulo || "");
    /* Una frase en el título («Ayer vi Dune en HBO con Ana, un 9»): mientras se escribe se enseña lo que se entiende, y todo (las sugerencias,
       si ya la tienes) va con el título y la categoría de verdad. Al salir del campo, al elegir una sugerencia o al guardar, se pone en su sitio. */
    var leido = useMemo(function () { return p.esNueva && yaLeidos.current && yaLeidos.current.indexOf(textoTitulo) < 0 ? MR.leerTitulo(textoTitulo, f.categoria, elegida.current) : null; }, [textoTitulo, f.categoria, elegida.current, MR.store.estado.version]);
    var varias = !!leido && leido.titulos.length > 1, refLeido = useRef(null), refCaja = useRef(null);
    refLeido.current = varias ? null : leido; refCaja.current = caja;
    var dicho = refLeido.current ? MR.conLeido(f, leido) : f, suCat = MR.cat(dicho.categoria);
    var buscado = varias ? "" : refLeido.current && MR.sonSitios(dicho.categoria) ? [dicho.titulo, dicho.det.ciudad].filter(Boolean).join(", ") : String(dicho.titulo || "");
    var hayFuentes = MR.sugerencias.hay(dicho.categoria) && MR.store.estado.enLinea;
    var sugiere = hayFuentes && MR.sugerencias.activas();
    var claveBusqueda = dicho.categoria + "|" + buscado;
    /* → la ficha, con lo que decía la frase si la había. alSalir: como estaba al salir del título; lo que se haya tocado desde entonces, manda */
    function ponerLeido(alSalir) {
      var x = refLeido.current, antes = ultimo.current.f;
      if (!x || String(antes.titulo || "") !== x.texto) return antes;
      var despues = MR.conLeido(antes, x);
      if (alSalir) {
        conLoTocado(despues, alSalir, antes); conLoTocado(despues.det, alSalir.det || {}, antes.det || {});
        despues.estado = MR.estadoCompatible(MR.cat(despues.categoria), despues.estado);
      }
      yaLeidos.current.push(despues.titulo); refLeido.current = null;
      var y = { antes: antes, despues: despues, linea: x.linea, leido: x };
      ultimo.current = { f: despues, tocado: true, puesto: y };
      MR.local.guardar("frase", VECES);
      setTocado(true); setF(despues); setPuesto(y);
      return despues;
    }
    /* (si está claro qué obra es, también se rellena sola) */
    function alDejarElTitulo(alSalir) {
      if (!vivo.current || !refLeido.current) return;
      var c = refCaja.current, es = MR.completar.segura(ponerLeido(alSalir), c.cargando ? [] : c.lista);
      if (es) elegirSugerencia(es, false, c.lista); else entero.current = true;
    }
    P.useLayoutEffect(function () {
      if (p.entero && refLeido.current) { ponerLeido(); alAbrir.current = null; }   /* (cerrarla sin tocar nada no pregunta) */
      if (conEjemplo) MR.local.guardar("frase", MR.local.leer("frase", 0) + 1);
    }, []);
    ultimoTitulo.current = claveBusqueda;
    useEffect(function () { return function () { vivo.current = false; if (dejarCopia.current) dejarCopia.current(); if (dejarGaleria.current) dejarGaleria.current(); }; }, []);
    useEffect(function () {
      var elegido = refRelleno.current && !refRelleno.current.soloNombre && refRelleno.current.despues.titulo === textoTitulo;
      if (!sugiere || !tecleado.current || elegido || !MR.sugerencias.basta(dicho.categoria, buscado)) {
        setCaja(function (c) { return c.abierto || c.cargando || c.fallo || c.lista.length ? { abierto: false, lista: [], cargando: false } : c; });
        return;
      }
      var dejar = null, veces = 0, otraVez = false, puesta = "";
      function preguntar() {
        dejar = MR.sugerencias.buscar(dicho.categoria, buscado, function (r) {
          if (aMano.current === claveBusqueda) return;   /* (ya se ha buscado con el botón) */
          if (otraVez && r.cargando) return;             /* (al volver a preguntar, la lista que hay se queda hasta que llega la nueva entera) */
          /* Si la fuente principal no ha contestado (o no a todo) y la lista sale sin ella, se le vuelve a preguntar una vez, enseguida:
             mientras, sigue «buscando». Si tampoco contesta, o hay que esperar mucho, se dice al pie. */
          var repetir = !r.cargando && !!r.falta && !otraVez && r.espera <= 8000, es = null;
          if (entero.current && !r.cargando && !r.fallo && !repetir) { entero.current = false; es = MR.completar.segura(ultimo.current.f, r.lista); }
          if (es) { elegirSugerencia(es, conDedo(), r.lista); return; }
          setCaja({ abierto: r.lista.length > 0 && descartado.current !== claveBusqueda, lista: r.lista, cargando: r.cargando || repetir, fallo: r.fallo,
            nada: !r.cargando && !r.fallo && !r.lista.length, falta: r.cargando || repetir ? "" : r.falta || "" });
          /* (si llega la misma lista, o con algo más detrás, la que se tenía señalada con las flechas sigue señalada) */
          var esta = r.lista.map(function (s) { return s.clave; }).join("\n");
          if (!puesta || esta.indexOf(puesta) !== 0) setActivo(-1);
          puesta = esta;
          /* (si no contesta nadie, se vuelve a probar solo cuando se pueda, un par de veces) */
          if (r.fallo && veces++ < 2) reloj = setTimeout(preguntar, r.espera);
          else if (repetir) { otraVez = true; reloj = setTimeout(preguntar, r.espera); }
        });
      }
      var reloj = setTimeout(preguntar, 420);
      setCaja(function (c) { return c.cargando ? c : Object.assign({}, c, { cargando: true }); });
      return function () { clearTimeout(reloj); if (dejar) dejar(); };
    }, [buscado, dicho.categoria, sugiere]);
    /* El botón que pregunta una sola vez a quien no deja preguntar con cada letra (los sitios, si no salen solos). */
    var preguntarAMano = sugiere && (caja.fallo || caja.nada) && MR.sugerencias.aMano(dicho.categoria);
    function buscarAMano() {
      var clave = claveBusqueda;
      aMano.current = clave;
      setCaja({ abierto: false, lista: [], cargando: true, aMano: "buscando" });
      preguntarAMano(buscado.trim()).then(function (l) { return { abierto: l.length > 0, lista: l, cargando: false, aMano: l.length ? "" : "nada" }; },
        function () { return { abierto: false, lista: [], cargando: false, fallo: true, aMano: "fallo" }; })
        .then(function (c) { if (vivo.current && aMano.current === clave && ultimoTitulo.current === clave) { setCaja(c); setActivo(-1); } });
    }
    /* Se cierra al tocar fuera del campo del título. */
    useEffect(function () {
      if (!caja.abierto) return;
      function fuera(e) { if (refCampoTitulo.current && !refCampoTitulo.current.contains(e.target)) cerrarCaja(); }
      document.addEventListener("pointerdown", fuera);
      return function () { document.removeEventListener("pointerdown", fuera); };
    }, [caja.abierto, claveBusqueda]);
    function cerrarCaja() {
      descartado.current = claveBusqueda;
      setCaja(function (c) { return Object.assign({}, c, { abierto: false }); });
      setActivo(-1);
    }
    /* La imagen se copia reducida junto a las tuyas, para no depender de que siga en la otra web.
       Mientras tanto (y si no se puede copiar) la ficha lleva su dirección. */
    function copiarPortada(url, puesta) {
      var mio = ++turnoCopia.current;
      if (dejarCopia.current) dejarCopia.current();
      var control = new AbortController();
      dejarCopia.current = function () { control.abort(); };
      var tarea = MR.sugerencias.traerImagen(url, control.signal)
        .then(function (b) { return MR.prepararImagen(b); })
        .then(function (b) { return MR.store.subirImagen(b); })
        .then(function (id) {
          if (!vivo.current || mio !== turnoCopia.current || ultimo.current.f.portada !== puesta) { MR.store.borrarPortada(id); return null; }
          subidas.current.push(id);
          ponerDespues(MR.sugerencias.portadaCopiada(ultimo.current.f, puesta, id), function (rel) {
            return rel.despues.portada === puesta ? Object.assign({}, rel, { despues: MR.sugerencias.portadaCopiada(rel.despues, puesta, id) }) : rel;
          });
          return { id: id, puesta: puesta };
        }, function () { return null; })
        .then(function (r) { if (copia.current === tarea) copia.current = null; return r; });
      copia.current = tarea;
    }
    /* Lo que llega un momento después de elegir (la copia de la portada, los géneros) entra en la ficha y en lo
       apuntado para deshacer. Se deja también a mano en las referencias, por si llegan dos cosas seguidas antes de
       que el formulario se vuelva a pintar. */
    function cambiarRelleno(cambio) {
      var rel = refRelleno.current, r2 = rel ? cambio(rel) : rel;
      if (r2 !== rel) { refRelleno.current = r2; setRelleno(r2); }
    }
    function ponerDespues(ficha, cambio) {
      ultimo.current = { f: ficha, tocado: true };
      setF(ficha);
      cambiarRelleno(cambio);
    }
    /* sola: si se ha elegido sola, la lista en la que estaba */
    function elegirSugerencia(s, tocada, sola) {
      /* La ficha pasa a ser esa obra: título, portada y datos de la fuente. Lo que puso otra sugerencia antes se quita. */
      var antes = ponerLeido(), r = MR.sugerencias.aplicar(antes, s);
      var mio = ++turno.current;
      if (yaLeidos.current) yaLeidos.current.push(r.ficha.titulo);
      descartado.current = "";
      /* (de esta solo se sabía el nombre: se pregunta por él, ya entero, y si está claro cuál es se rellena sola; «Deshacer» lo deshace todo de una vez) */
      var previa = refRelleno.current;
      if (!(sola && previa && previa.soloNombre && previa.despues.titulo === antes.titulo)) previa = null;
      if (s.propia) { descartado.current = r.ficha.categoria + "|" + r.ficha.titulo; tecleado.current = entero.current = true; }
      setCaja({ abierto: false, lista: [], cargando: false }); setActivo(-1);
      setTocado(true);
      setF(r.ficha);
      ultimo.current = { f: r.ficha, tocado: true };
      var rel0 = { turno: mio, sola: previa ? null : sola, soloNombre: !!s.propia, antes: previa ? previa.antes : antes, despues: r.ficha, fuente: s.fuente, linea: s.linea || "", campos: r.campos, categoria: r.categoria || (previa && previa.categoria), sinPortada: r.portada === "falta" };
      refRelleno.current = rel0;
      setRelleno(rel0);
      /* La copia de la portada de una sugerencia anterior ya no hace falta. */
      turnoCopia.current++;
      if (dejarCopia.current) dejarCopia.current();
      midiendo.current = null;
      if (r.portada === "puesta") copiarPortada(MR.sugerencias.paraCopiar(r.imagen), r.ficha.sug.portada);
      else if (r.portada === "pendiente") {
        /* Solo se ponen portadas verticales: si la imagen aún no se ha visto cargar, se mira antes (y, si no vale
           y la sugerencia tiene otra, se prueba con esa). */
        var mirando = MR.sugerencias.elegirImagen(s).then(function (imagen) {
          if (midiendo.current === mirando) midiendo.current = null;
          var rel = refRelleno.current;
          if (!vivo.current || !rel || rel.turno !== mio) return;
          var r2 = imagen ? MR.sugerencias.ponerPortada(ultimo.current.f, s, imagen, rel.despues) : null;
          if (!r2) {
            if (!imagen) cambiarRelleno(function (rl) { return Object.assign({}, rl, { sinPortada: true }); });
            return;
          }
          ponerDespues(r2.ficha, function (rl) { return Object.assign({}, rl, { despues: r2.despues, campos: ["Portada"].concat(rl.campos) }); });
          copiarPortada(MR.sugerencias.paraCopiar(imagen), r2.ficha.sug.portada);
        });
        midiendo.current = mirando;
      }
      if (s.completar) {
        s.completar().then(function (det) {
          var rel = refRelleno.current;
          if (!vivo.current || !rel || rel.turno !== mio) return;
          var r2 = MR.sugerencias.anadir(ultimo.current.f, det, rel.despues);
          if (!r2.campos.length) return;
          ponerDespues(r2.ficha, function (rl) {
            var campos = rl.campos.concat(r2.campos.filter(function (c) { return rl.campos.indexOf(c) < 0; }));
            return Object.assign({}, rl, { despues: r2.despues, campos: campos });
          });
        }, function () {});
      }
      /* En el móvil se quita el teclado para que se vea el resto de la ficha. */
      if (tocada && refTitulo.current) refTitulo.current.blur();
    }
    function sinRelleno() { return MR.sugerencias.deshacer(f, relleno.antes, relleno.despues); }
    function quitarRelleno() {
      turno.current++; turnoCopia.current++;
      if (dejarCopia.current) dejarCopia.current();
      midiendo.current = null;
      setRelleno(null);
      return sinRelleno();
    }
    function deshacerSugerencia() {
      if (!relleno) return;
      var x = quitarRelleno();
      /* (si se había elegido sola, ahora sí se enseñan todas) */
      if (relleno.sola) setCaja({ abierto: true, lista: relleno.sola, cargando: false });
      else descartado.current = x.categoria + "|" + String(x.titulo || "");
      setF(x);
    }
    /* lo escrito, como estaba, y sin volver a leerlo */
    function deshacerFrase() {
      var x = MR.sugerencias.deshacer(relleno ? quitarRelleno() : f, puesto.antes, puesto.despues);
      yaLeidos.current = null; descartado.current = x.categoria + "|" + String(x.titulo || "");
      setPuesto(null); setF(x);
    }
    function teclasTitulo(e) {
      if (e.key === "Enter" && !e.ctrlKey && !e.metaKey && !(caja.abierto && activo >= 0) && refLeido.current) {
        e.preventDefault();
        alDejarElTitulo();
        if (conDedo()) refTitulo.current.blur();
        return;
      }
      if (!caja.abierto || !caja.lista.length) return;
      if (e.key === "ArrowDown") { e.preventDefault(); setActivo((activo + 1) % caja.lista.length); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActivo(activo <= 0 ? caja.lista.length - 1 : activo - 1); }
      else if (e.key === "Enter" && activo >= 0) { e.preventDefault(); elegirSugerencia(caja.lista[activo], false); }
      else if (e.key === "Escape") { e.stopPropagation(); cerrarCaja(); }
    }
    /* Botón «Buscar una portada»: las imágenes verticales que salen, de todas las fuentes, con el título que hay
       escrito. Van apareciendo según se comprueban. */
    function buscarPortada() {
      if (dejarGaleria.current) dejarGaleria.current();
      setGaleria({ cargando: true, lista: [] });
      dejarGaleria.current = MR.sugerencias.portadas(f.categoria, textoTitulo, function (r) {
        if (vivo.current) setGaleria({ cargando: r.cargando, lista: r.lista });
      });
    }
    function tomarPortada(x) {
      var puesta = x.imagen.ligera || x.imagen.portada;
      if (dejarGaleria.current) dejarGaleria.current();
      setGaleria(null); setErrorFoto("");
      cambiar({ portada: puesta });
      copiarPortada(MR.sugerencias.paraCopiar(x.imagen), puesta);
    }

    function cambiar(cambios) { setTocado(true); setF(function (a) { return Object.assign({}, a, cambios); }); }
    /* Un campo de «Más detalles». Si es el enlace de donde lo lees y se pega uno que dice en la propia dirección qué
       obra y qué capítulo es, se aprovecha para lo que esté vacío: el título, por dónde vas y el formato. */
    function cambiarDet(id, v) {
      var mas = {}, titulo = "", nota = "";
      var campo = MR.cat(ultimo.current.f.categoria).campos.find(function (c) { return c.id === id; });
      if (campo && campo.lectura && typeof v === "string") {
        var base = ultimo.current.f, antes = String((base.det || {})[id] || "");
        /* pegado de golpe (más de un carácter nuevo de una vez, aunque sustituya a otro enlace), no tecleado letra a letra */
        var ini = 0, fin = 0, tope = Math.min(antes.length, v.length);
        while (ini < tope && antes.charCodeAt(ini) === v.charCodeAt(ini)) ini++;
        while (fin < tope - ini && antes.charCodeAt(antes.length - 1 - fin) === v.charCodeAt(v.length - 1 - fin)) fin++;
        var leido = v.length - ini - fin > 1 ? MR.leerEnlaceLectura(v) : null;
        if (leido) {
          var pr = MR.campoProgreso(base.categoria), cap = 0;
          if (!String(base.titulo || "").trim()) titulo = leido.titulo;
          if (pr && pr.unidades && leido.capitulo && pr.unidades.indexOf("capitulo") >= 0 && (MR.enMarcha(base.estado) || base.estado === "abandonado")
            && !MR.progresoLimpio(pr, (base.det || {})[pr.id])) { mas[pr.id] = { n: leido.capitulo, u: "capitulo" }; cap = leido.capitulo; }
          var formato = MR.cat(base.categoria).campos.find(function (c) { return c.id === "formato" && c.tipo === "opcion"; });
          if (formato && !(base.det || {}).formato && formato.opciones.some(function (o) { return o[0] === "online"; })) mas.formato = "online";
          nota = titulo && cap ? t("He leído del enlace el título y por dónde vas (capítulo {n}). El título sale de la dirección: revísalo.", { n: cap })
            : titulo ? t("He leído del enlace el título. Sale de la dirección: revísalo.")
            : cap ? t("He leído del enlace por dónde vas: capítulo {n}.", { n: cap }) : "";
        }
        setNotaEnlace(nota);
      }
      setTocado(true);
      setF(function (a) {
        var d = Object.assign({}, a.det, mas); d[id] = v;
        return Object.assign({}, a, { det: d }, titulo && !String(a.titulo || "").trim() ? { titulo: titulo } : null);
      });
    }
    /* Lo que llega del bloque de ubicación, en un solo cambio: lo de «fijos» se pone tal cual (o se quita si viene
       vacío: el enlace y el punto); lo de «siVacios», solo donde no hay nada escrito (la ciudad y la dirección);
       «titulo» es el nombre del sitio que venía pegado con el enlace, y solo vale si la ficha aún no tiene título. */
    function rellenarDet(fijos, siVacios, titulo) {
      setTocado(true);
      setF(function (a) {
        var d = Object.assign({}, a.det);
        Object.keys(fijos || {}).forEach(function (k) {
          var v = fijos[k];
          if (v === null || v === undefined || v === "") delete d[k]; else d[k] = v;
        });
        Object.keys(siVacios || {}).forEach(function (k) {
          if (!(typeof d[k] === "string" && d[k].trim())) d[k] = siVacios[k];
        });
        if (titulo && typeof titulo === "string" && !String(a.titulo || "").trim()) return Object.assign({}, a, { det: d, titulo: titulo });
        return Object.assign({}, a, { det: d });
      });
    }
    function cambiarSub(id, v) { setTocado(true); setF(function (a) { var s = Object.assign({}, a.subnotas); if (v === null) delete s[id]; else s[id] = v; return Object.assign({}, a, { subnotas: s }); }); }
    function ponerCategoria(id) {
      var c = MR.cat(id), antes = null;
      elegida.current = textoTitulo.trim() ? "tocada" : "sabida";
      setTocado(true);
      setNotaEnlace("");   /* lo leído del enlace era del campo de la otra categoría */
      /* lo que se había rellenado solo era de la otra: se quita, y se busca en esta */
      if (id !== f.categoria && relleno && relleno.sola) { antes = quitarRelleno(); tecleado.current = entero.current = true; descartado.current = ""; }
      setF(function (a) {
        var x = Object.assign({}, antes || a, { categoria: id, estado: MR.estadoCompatible(c, a.estado) });
        return MR.alCambiarEstado(x, x.estado);
      });
    }
    function ponerEstado(e) { setTocado(true); setF(function (a) { return MR.alCambiarEstado(a, e); }); }
    function ponerNota(n) {
      setTocado(true);
      setF(function (a) { return MR.conNota(a, n); });
    }
    function ponerVeredicto(id) {
      setTocado(true);
      setF(function (a) { return MR.conVeredicto(a, id); });
    }

    /* Imagen de portada: se reduce y se sube en el momento; la ficha guarda solo su identificador. */
    async function ponerImagen(archivo) {
      if (subiendo) return;
      setErrorFoto(""); setSubiendo(true);
      try {
        var blob = await MR.prepararImagen(archivo);
        var id = await MR.store.subirImagen(blob);
        subidas.current.push(id);
        cambiar({ portada: id });
      } catch (e) {
        setErrorFoto((e && e.mensaje) || t("Ese archivo no es una imagen que pueda usar."));
      }
      setSubiendo(false);
    }
    /* Varias cosas de una vez: se sigue en la hoja de la lista, con la categoría y el estado puestos aquí. Una lista pegada en el título va allí sola. */
    var hayLista = p.esNueva && p.verLista, conLista = hayLista && !p.compartida && !p.recuperado && !p.sugerir;
    function irALista(texto) {
      MR.local.quitar("borrador");
      p.verLista({ categoria: f.categoria, elegida: !!elegida.current, estado: f.estado === "terminado" && p.inicial.estado === "terminado" ? null : f.estado, texto: texto });   /* (el estado, solo si se ha elegido) */
    }
    function alPegar(e) {
      var cd = e.clipboardData, pegado = p.esNueva && cd && e.target === refTitulo.current && !textoTitulo.trim() ? cd.getData("text").trim() : "";
      var x = pegado ? MR.conEnlace(f, pegado) : null;
      if (conLista && (x || pegado.split(/[\r\n]+/).length > 2) && MR.listaCompartida({ texto: pegado })) { e.preventDefault(); irALista(pegado); return; }
      if (x) {
        e.preventDefault();
        tecleado.current = entero.current = !x.det.mapa; descartado.current = ""; llegado.current = x;
        setTocado(true); setSinNombre(!x.titulo); setF(x);
        return;
      }
      if (!cd || !cd.files || !cd.files.length) return;
      var a = Array.prototype.find.call(cd.files, function (x) { return /^image\//.test(x.type); });
      if (!a) return;
      e.preventDefault();
      setAbierto(true);
      ponerImagen(a);
    }

    function validar(x) {
      if (!x.titulo) return t("Escribe un título.");
      if (x.inicio && x.fin) {
        var n = Math.min(x.inicio.length, x.fin.length);
        if (x.inicio.slice(0, n) > x.fin.slice(0, n)) return t("La fecha de fin es anterior a la de inicio.");
      }
      var malEnlace = cat.campos.find(function (c) { return c.tipo === "enlace" && x.det[c.id] && !/^https:\/\/\S+$/.test(x.det[c.id]); });
      if (malEnlace) return malEnlace.lectura ? t("El enlace para leerlo tiene que empezar por https://") : t("El enlace del mapa tiene que empezar por https://");
      return "";
    }
    async function guardar(aparte) {
      if (guardando || subiendo) return;
      if (varias && leido.frase && hayLista) { irALista(textoTitulo.trim()); return; }   /* («He visto Dune y Alien» no es ningún título) */
      if (enLaSuya && aparte !== true) { enLaSuya(); return; }
      setIntentado(true);
      alDejarElTitulo();
      entero.current = false;
      var lista = MR.prepararFicha(ultimo.current.f);
      var fallo = validar(lista);
      if (fallo) { deValidar.current = true; setError(fallo); if (!lista.titulo && refTitulo.current) refTitulo.current.focus(); return; }
      deValidar.current = false;
      setGuardando(true); setError("");
      /* Antes de intentarlo se apunta en este dispositivo, por si la página se cierra a medias. */
      ultimo.current.tocado = true; apuntarBorrador();
      /* Si de la portada elegida todavía se está mirando la forma o se está copiando, se le dan unos segundos;
         si la copia no llega, se guarda con su dirección. */
      function como(ms) { return new Promise(function (ok) { setTimeout(function () { ok(null); }, ms); }); }
      if (midiendo.current) await Promise.race([midiendo.current, como(4000)]);
      if (midiendo.current || copia.current) {
        var copiada = copia.current ? await Promise.race([copia.current, como(5000)]) : null;
        lista = MR.prepararFicha(ultimo.current.f);
        if (copiada) lista = MR.sugerencias.portadaCopiada(lista, copiada.puesta, copiada.id);
      }
      try {
        var guardada = await MR.store.guardar(MR.yaPropia(lista));
        MR.local.quitar("borrador");
        MR.local.guardar("ultima-categoria", lista.categoria);
        subidas.current.forEach(function (id) { if (id !== guardada.portada) MR.store.borrarPortada(id); });
        MR.avisar(MR.store.ultimaFueLocal() ? t("Guardada en este dispositivo. Se subirá cuando vuelva la conexión.")
          : p.esNueva ? t("Ficha guardada") : t("Cambios guardados"));
        p.alGuardar(guardada);
      } catch (e) {
        setError(((e && e.mensaje) || t("No se ha podido guardar. Vuelve a intentarlo.")) + " " + t("Lo que has escrito sigue aquí."));
        setGuardando(false);
      }
    }
    /* Solo se pregunta si hay algo que perder: en una ficha nueva, elegir categoría, estado o fechas no lo es. */
    function firma() {   /* (ni lo que se ha rellenado solo) */
      var x = relleno && relleno.sola ? sinRelleno() : f;
      return JSON.stringify(p.esNueva ? Object.assign({}, x, { categoria: "", estado: "", inicio: null, fin: null }) : x);
    }
    var alAbrir = useRef(null);
    if (alAbrir.current === null) alAbrir.current = firma();
    async function cerrar() {
      if (guardando) return;
      if (p.recuperado || firma() !== alAbrir.current) {
        var ok = await MR.descartar(!p.esNueva);
        if (!ok) return;
      }
      MR.local.quitar("borrador");
      subidas.current.forEach(function (id) { if (id !== p.inicial.portada) MR.store.borrarPortada(id); });
      p.alCerrar();
    }

    /* Título repetido: al apuntar una ficha nueva, si ya hay una de lo mismo se ofrece poner en ella lo que se ha escrito (por dónde vas, que ya
       la has terminado, la nota), añadirle una repetición o abrirla, en vez de duplicarla. */
    /* (otra: la categoría de una sugerencia que es de otra) */
    function yaTengo(titulo, det, otra) { return p.esNueva ? MR.laTuya({ categoria: otra || dicho.categoria, titulo: titulo, det: det }, f.id) : null; }
    var repetida = yaTengo(dicho.titulo, dicho.det);
    /* Lo que dice la frase, también cuando ya está puesta en su sitio (lo que se haya tocado desde entonces, manda), o lo que ha llegado de fuera. */
    function deLaFrase() {
      if (!refLeido.current && !puesto) return llegado.current && { ficha: llegado.current, frase: null };
      var x = refLeido.current || puesto.leido, campo = MR.campoProgreso(f.categoria), igual = !!campo && !!puesto && JSON.stringify((f.det || {})[campo.id]) === JSON.stringify(puesto.despues.det[campo.id]);
      if (!x || x === refLeido.current) return x;
      return Object.assign({}, x, { frase: Object.assign({}, x.frase, { suma: igual && x.frase ? x.frase.suma : null, supuesto: f.estado === puesto.despues.estado && (!x.frase || x.frase.supuesto) }) });
    }
    /* Lo que se puede hacer en la que ya tienes. Aquí no queda nada, ni las portadas subidas que no sean la suya. */
    function dejarlo(x) {
      MR.local.quitar("borrador");
      subidas.current.forEach(function (id) { if (!x || id !== x.portada) MR.store.borrarPortada(id); });
    }
    var enElla = { alGuardar: function (x) { dejarlo(x); p.alCerrar(); }, completar: function (x) { dejarlo(x); p.alCompletar(x); }, repetir: function (id, vez) { dejarlo(); p.alIrA(id, vez); }, abrir: abrirRepetida };
    async function abrirRepetida(id) {
      if (guardando) return;
      var x = ponerLeido(), y = MR.store.ficha(id) || {}, opinion = String(x.opinion || "").trim(), suya = (llegado.current || {}).opinion || "";
      /* la nota y la opinión escritas aquí, si no son las que ya tiene, se perderían: se pregunta antes */
      if (((opinion && opinion !== suya && String(y.opinion || "").indexOf(opinion) < 0) || (x.nota !== null && x.nota !== undefined && x.nota !== y.nota)) && !(await MR.descartar())) return;
      dejarlo(); p.alIrA(id, null);
    }
    var suFrase = repetida ? deLaFrase() : null, cambios = repetida ? MR.cambiosCon(repetida, MR.prepararFicha(dicho), suFrase) : [];
    /* «Guardar», con una frase o un enlace de algo que ya tienes («He visto dos capítulos de The Bear»), hace lo del primer botón: si no, quedaría
       dos veces. (Un viaje, sí: se puede ir dos veces al mismo sitio.) */
    var enLaSuya = !suFrase || dicho.categoria === "viajes" ? null : cambios.length ? function () {
      setGuardando(true);
      MR.ponerCambio(repetida, cambios[0], enElla).catch(function (e) { console.warn(e); setGuardando(false); MR.avisarFallo(e); });
    } : MR.esOtraVez(repetida, dicho, suFrase) ? function () { enElla.repetir(repetida.id, MR.vezCon(dicho)); } : !suFrase.frase || dicho.estado === repetida.estado || (dicho.estado !== "pendiente" && MR.enMarcha(repetida.estado)) ? function () { abrirRepetida(repetida.id); } : null;
    /* (con una frase, encima de las sugerencias, que si no la taparían; y sin salir del título al pulsar: si no, la frase se pondría en su sitio mientras se guarda) */
    var arriba = !!repetida && !!refLeido.current && caja.abierto, yaEsta = repetida && html`<${U.YaLaTienes} key=${repetida.id} ficha=${repetida} dicho=${dicho} cambios=${cambios} ...${enElla}
      aparte=${enLaSuya && function () { guardar(true); }} alPulsar=${function (e) { e.preventDefault(); }} />`;

    /* lo que se entiende de lo que se está escribiendo, con el título delante */
    var seEntiende = refLeido.current ? !repetida && html`<div class="sug-hecho" key="frase" data-frase="1"><p><b>${dicho.titulo}</b>${leido.linea}</p></div>`
      : varias && html`<div class="sug-hecho" key="frase" data-varias=${leido.titulos.length}><p><b>${t("Son {n} cosas", { n: leido.titulos.length })}</b>${leido.titulos.join(" · ")}</p>
        ${hayLista && html`<button type="button" class="boton secundario pequeno" data-accion="apuntar-varias" onClick=${function () { irALista(textoTitulo.trim()); }}>${t("Apuntarlas a la vez")}</button>`}</div>`;

    var sinNota = f.estado === "pendiente";
    /* al darlo por terminado (o dejarlo) solo se pide la nota, cuándo y qué te ha parecido: cuándo empezaste ya se sabe */
    var verInicio = !cat.fechaUnica && f.estado !== "pendiente" && (verQue || !p.inicial.inicio);
    var verFin = f.estado === "terminado" || f.estado === "abandonado";
    var etqFin = cat.fechaUnica ? (f.estado === "abandonado" ? t("Cuándo la dejé") : t("Fecha"))
      : f.estado === "abandonado" ? t("Cuándo lo dejé") : (f.categoria === "viajes" ? t("Vuelta") : t("Fin"));
    var etqInicio = f.categoria === "viajes" ? t("Salida") : t("Inicio");
    /* cuántos días dura el viaje, contando el de ida y el de vuelta: se ve enseguida si una fecha está mal */
    var diasFuera = f.categoria === "viajes" && verFin && String(f.inicio || "").length === 10 && String(f.fin || "").length === 10
      ? Math.round((Date.parse(f.fin) - Date.parse(f.inicio)) / 86400000) + 1 : 0;
    var faltaTitulo = intentado && !String(f.titulo || "").trim();
    var campoVoy = MR.campoProgreso(f.categoria);
    var verVoy = !!campoVoy && (MR.enMarcha(f.estado) || f.estado === "abandonado");

    var pie = html`
      ${error && html`<p class="error-campo mensaje" role="alert">${error}</p>`}
      <button type="button" class="boton secundario" onClick=${cerrar} disabled=${guardando}>${t("Cancelar")}</button>
      <button type="button" class="boton" data-guardar="1" aria-keyshortcuts="Control+Enter Meta+Enter" onClick=${guardar} disabled=${guardando || subiendo}>${guardando ? t("Guardando…") : t("Guardar")}
        ${!guardando && html`<kbd aria-hidden="true">${/Mac/.test(window.navigator.platform) ? "⌘" : "Ctrl"} ↵</kbd>`}</button>`;

    var progreso = verVoy && (campoVoy.progreso
      /* (las horas de un juego: el mismo campo de siempre, pero aquí arriba mientras se está jugando) */
      ? html`<${Campo} key=${cat.id + campoVoy.id} campo=${campoVoy} valor=${f.det ? f.det[campoVoy.id] : null} alCambiar=${cambiarDet} />`
      : html`<${CampoProgreso} campo=${campoVoy} ficha=${f} alCambiar=${cambiarDet} />`);
    var opinion = html`<div class="campo">
      <label for="f-opinion">${t("Opinión")}</label>
      <textarea id="f-opinion" value=${f.opinion || ""} placeholder=${f.estado === "pendiente" ? t("Lo que quieras recordar cuando llegue el momento") : MR.enMarcha(f.estado) ? t("Qué te está pareciendo, con tus palabras") : t("Qué te ha parecido, con tus palabras")}
        onInput=${function (e) { cambiar({ opinion: e.target.value }); }}></textarea>
    </div>`;
    /* la nota y el veredicto, juntos: el veredicto sale de la nota, y se puede cambiar o elegir solo */
    var enMarcha = MR.enMarcha(f.estado), deLaNota = f.veredictoManual && f.veredicto ? MR.veredictoDeNota(f.nota) : null;
    var valoracion = !sinNota && html`<div class="campo valoracion">
        <label for="f-nota">${t("Nota")}</label>
        <${U.ControlNota} id="f-nota" valor=${f.nota} leyenda=${leyenda} alCambiar=${ponerNota} sinPie=${true} />
        <${U.Veredictos} valor=${f.veredicto} estado=${f.estado} elegir=${ponerVeredicto} />
        ${deLaNota && deLaNota !== f.veredicto && html`<span class="ayuda" data-otro-veredicto=${deLaNota}>${t("Con un {n} suele ser «{veredicto}».", { n: MR.fmtNota(f.nota), veredicto: MR.nombreVeredicto(MR.veredicto(deLaNota), f.estado) })}</span>`}
        <div class="nota-pie">
          <button type="button" class="enlace" aria-expanded=${verLeyenda} onClick=${function () { setVerLeyenda(!verLeyenda); }}>
            ${verLeyenda ? t("Ocultar la escala") : t("¿Qué significa cada nota?")}</button>
          ${f.nota !== null && f.nota !== undefined && html`<button type="button" class="enlace" data-accion="quitar-nota" onClick=${function () { ponerNota(null); }}>${t("Quitar la nota")}</button>`}
        </div>
        ${verLeyenda && html`<div class="leyenda">
          ${[10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map(function (n) { return html`<b key=${"n" + n}>${n}</b><span key=${"t" + n}>${leyenda[String(n)]}</span>`; })}
        </div>`}
      </div>`;
    /* la estrella, en el mismo sitio que en la ficha */
    var favorito = html`<button type="button" class="boton-icono" data-favorito="1" aria-pressed=${!!f.favorito} aria-label=${f.favorito ? t("Quitar de favoritos") : t("Marcar como favorito")}
      onClick=${function () { cambiar({ favorito: !f.favorito }); }}><${Icono} n="estrella" /></button>`;
    return html`<${U.Hoja} titulo=${p.esNueva ? t("Nueva ficha") : verQue ? t("Editar ficha") : f.titulo} alCerrar=${cerrar} pie=${pie} acciones=${favorito} id="formulario-cuerpo" alPegar=${alPegar}
      alTeclear=${function (e) { if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !e.repeat && !e.isComposing) { e.preventDefault(); guardar(); } }}>
      ${p.compartida && !puesto && !repetida && html`<div class="banda" data-compartida="1"><p>${t("Esto es lo que has compartido. Revísalo y guarda.")}</p></div>`}
      ${p.recuperado && (p.rechazada
        ? html`<div class="banda aviso" data-rechazada="1"><p>${t("Esto lo apuntaste sin conexión y, al subirlo, la base de datos no lo ha aceptado. Está tal como lo dejaste: vuelve a guardarlo.")}</p></div>`
        : html`<div class="banda"><p>${t("He recuperado lo que estabas escribiendo y no llegó a guardarse.")}</p></div>`)}

      ${verQue && html`<div class="campo" ref=${refCampoTitulo}>
        <div class="campo-cab"><label for="f-titulo">${t("Título")}</label>
          ${conLista && !textoTitulo && html`<button type="button" class="enlace" data-accion="varias" onClick=${function () { irALista(""); }}>${t("Varias a la vez")}</button>`}</div>
        <div class=${"sug-ancla" + (caja.cargando ? " cargando" : "")}>
          <input class=${"entrada grande" + (faltaTitulo ? " mal" : "")} id="f-titulo" type="text" ref=${refTitulo} value=${f.titulo} autocomplete="off"
            placeholder=${t("¿Cómo se llama?")} aria-invalid=${faltaTitulo}
            role="combobox" aria-autocomplete="list" aria-expanded=${caja.abierto} aria-controls="f-sugerencias"
            aria-activedescendant=${caja.abierto && activo >= 0 ? "f-sug-" + activo : undefined}
            onKeyDown=${teclasTitulo}
            onBlur=${function () { if (refLeido.current && document.hasFocus()) trasElClic(function () { if (document.activeElement !== refTitulo.current) alDejarElTitulo(f); }); }}
            onInput=${function (e) { tecleado.current = true; entero.current = false; descartado.current = ""; if (!e.target.value) { yaLeidos.current = yaLeidos.current || []; if (elegida.current) elegida.current = "sabida"; } cambiar({ titulo: e.target.value }); }} />
          ${caja.abierto && html`<div class="sug-panel" id="f-sugerencias" data-sugerencias="1">
            ${seEntiende}${arriba && yaEsta}
            <div role="listbox" aria-label=${t("Sugerencias")}>
              ${caja.lista.map(function (s, i) {
                /* (la que es de otra categoría lo dice delante, con su sello: «Videojuego · 2022») */
                var suya = s.deOtra ? MR.cat(s.categoria) : suCat, trozos = s.deOtra ? String(s.linea).split(" · ") : [];
                return html`<div class="sug" role="option" id=${"f-sug-" + i} key=${s.clave} aria-selected=${i === activo} data-sug=${s.clave}
                  onPointerDown=${function (e) { e.preventDefault(); }} onClick=${function () { elegirSugerencia(s, true); }}>
                  <span class="sug-mini"><${Icono} n=${suya.icono} t=${18} /><${Miniatura} sugerencia=${s} /></span>
                  <span class="sug-texto"><b>${s.titulo}</b>${s.deOtra
                    ? html`<span class="sug-otra" data-otra=${s.categoria}><span class=${"sello c" + suya.slot}><${Icono} n=${suya.icono} t=${11} /></span><b>${trozos[0]}</b>${trozos.length > 1 ? " · " + trozos.slice(1).join(" · ") : ""}</span>`
                    : s.linea && html`<span>${s.linea}</span>`}
                    ${yaTengo(s.titulo, null, s.deOtra && s.categoria) && html`<span class="sug-ya" data-ya="1"><${Icono} n="hecho" t=${14} />${t("Ya está en tus fichas")}</span>`}</span>
                </div>`;
              })}
            </div>
            <div class="sug-pie">
              <span>${t("Fuente: {fuentes}", { fuentes: MR.sugerencias.deDonde(caja.lista, dicho.categoria, caja.falta) })}${caja.falta && html`<span class="sug-falta" data-falta="1">${t("Puede faltar algo: {fuente} no ha contestado del todo.", { fuente: caja.falta })}</span>`}</span>
              <button type="button" class="enlace" data-accion="cerrar-sugerencias" onClick=${cerrarCaja}>${t("Cerrar")}</button>
            </div>
          </div>`}
        </div>
        ${!caja.abierto && seEntiende}
        ${conEjemplo && !textoTitulo && !faltaTitulo && html`<span class="ayuda" data-ejemplo-frase="1">${t("También entiende una frase: «{frase}».", { frase: unaFrase(f.categoria) })}</span>`}
        ${preguntarAMano && html`<div class="acciones"><button type="button" class="boton secundario pequeno" data-accion="buscar-sitio" onClick=${buscarAMano}><${Icono} n="buscar" t=${15} />${caja.aMano === "fallo" ? t("No ha contestado: volver a buscar") : t("Buscar este sitio en el mapa")}</button></div>`}
        ${caja.aMano === "nada" && html`<span class="ayuda" role="status" data-sin-sitio="1">${t("No sale ningún sitio con ese nombre. Prueba a añadir la ciudad, o márcalo en «Ubicación».")}</span>`}
        ${caja.fallo && sugiere && !preguntarAMano && html`<span class="ayuda" role="status" data-sin-sugerencias="1">${t("{fuentes} no contesta ahora. Puedes escribirlo tú; en cuanto vuelva, saldrán las sugerencias.", { fuentes: MR.sugerencias.nombres(dicho.categoria)[0] })}</span>`}
        ${sinNombre && !textoTitulo && !faltaTitulo && html`<span class="ayuda" role="status" data-sin-nombre="1">${t("El enlace no dice cómo se llama: escríbelo tú.")}</span>`}
        ${faltaTitulo && html`<span class="error-campo">${t("Escribe un título para poder guardar.")}</span>`}
        ${puesto && html`<div class="sug-hecho" role="status" data-frase-puesta="1"><${Icono} n="terminado" t=${15} /><p>${t("Puesto en la ficha: {que}.", { que: puesto.linea })}</p>
          <button type="button" class="enlace" data-accion="deshacer-frase" onClick=${deshacerFrase}>${t("Deshacer")}</button></div>`}
        ${relleno && html`<div class="sug-hecho" role="status" data-relleno="1">
          ${f.portada ? html`<span class="lt-mini"><${U.Portada} ficha=${f} sinRotulo=${true} /></span>` : html`<${Icono} n="terminado" t=${15} />`}
          <p>${relleno.linea && html`<b>${relleno.linea}</b>`}${relleno.campos.length
            ? t("Rellenado con {fuente}: {campos}.", { fuente: relleno.fuente, campos: relleno.campos.map(function (c) { return MR.minus(t(c)); }).join(", ") })
            : t("Título puesto con {fuente}.", { fuente: relleno.fuente })}${relleno.categoria
            ? " " + t("La he pasado a {categoria}.", { categoria: t(MR.cat(relleno.categoria).nombre) }) : ""}${relleno.sinPortada && !f.portada
            ? " " + t("No he encontrado una portada vertical: puedes poner una tuya en «Más detalles».") : ""}</p>
          <button type="button" class="enlace" data-accion="deshacer-sugerencia" onClick=${deshacerSugerencia}>${t("Deshacer")}</button>
        </div>`}
        ${!arriba && yaEsta}
      </div>

      <${U.ElegirCategoria} valor=${f.categoria} plegada=${!p.esNueva} elegir=${ponerCategoria} />   <!-- (al corregir una ficha, la categoría casi nunca cambia) -->
      <${U.ElegirEstado} categoria=${cat.id} valor=${f.estado} elegir=${ponerEstado} />`}

      ${enMarcha ? progreso : valoracion}

      ${(verInicio || verFin) && html`<div class="dos-col">
        ${verInicio && html`<${U.EntradaFecha} id="f-inicio" etiqueta=${etqInicio} valor=${f.inicio} opcional=${true} alCambiar=${function (v) { cambiar(v && f.categoria === "viajes" && verFin && !vueltaMia.current ? { inicio: v, fin: v } : { inicio: v }); }} />`}
        ${verFin && html`<${U.EntradaFecha} id="f-fin" etiqueta=${etqFin} valor=${f.fin} opcional=${true} alCambiar=${function (v) { vueltaMia.current = true; cambiar({ fin: v }); }} />`}
        ${diasFuera > 0 && html`<span class="ayuda" data-dias-fuera=${diasFuera}>${MR.fmtMiles(diasFuera)} ${diasFuera === 1 ? t("día") : t("días")}</span>`}
      </div>`}

      ${!enMarcha && progreso}

      ${enMarcha && valoracion}   <!-- (de lo que se está haciendo, primero por dónde se va y desde cuándo) -->

      ${f.estado === "pendiente" && html`<div class="dos-col">
        <fieldset class="campo">
          <legend>${t("Prioridad")}</legend>
          <div class="opciones">
            ${MR.PRIORIDADES.map(function (x) {
              return html`<button type="button" class="opcion" key=${x.id} aria-pressed=${f.prioridad === x.id}
                onClick=${function () { cambiar({ prioridad: f.prioridad === x.id ? null : x.id }); }}>${t(x.nombre)}</button>`;
            })}
          </div>
        </fieldset>
        <div class="campo">
          <label for="f-recomendado">${t("Quién me lo recomendó")}</label>
          <input class="entrada" id="f-recomendado" type="text" value=${f.recomendado || ""} list="f-recomendado-lista" autocomplete="off"
            onInput=${function (e) { cambiar({ recomendado: e.target.value }); }} />
          <datalist id="f-recomendado-lista">${sug.personas.map(function (s) { return html`<option key=${s} value=${s}></option>`; })}</datalist>
        </div>
      </div>`}

      ${f.estado === "abandonado" && html`<div class="campo">
        <label for="f-motivo">${t("Por qué lo dejé")}</label>
        <input class="entrada" id="f-motivo" type="text" value=${f.motivo || ""} onInput=${function (e) { cambiar({ motivo: e.target.value }); }} />
      </div>`}

      ${!verQue && opinion}

      ${!verQue && html`<button type="button" class="enlace" data-accion="ver-que" onClick=${function () {
        setVerQue(true); var el = document.getElementById("formulario-cuerpo"); if (el) el.scrollTop = 0; }}>${t("Cambiar el título, la fecha de inicio o el estado")}</button>`}

      <details class="plegable" open=${abierto} onToggle=${function (e) { setAbierto(e.target.open); if (verQue) MR.local.guardar("mas-detalles", e.target.open); }}>
        <summary>${t("Más detalles")} <${Icono} n="abajo" /></summary>
        <div class="plegable-cuerpo">
          ${verQue && f.estado !== "pendiente" && opinion}

          <div class="dos-col campos">
            ${cat.campos.map(function (c) {
              if (c.tipo === "punto") {
                var deEnlace = cat.campos.find(function (x) { return x.id === c.enlace; }) || null;
                return html`<${U.CampoPunto} key=${cat.id + c.id} campo=${c} campoEnlace=${deEnlace} ficha=${f} alRellenar=${rellenarDet} buscarYa=${p.campo === "campo-punto"} />`;
              }
              /* lo que solo se sabe después (qué pedí, lo mejor…) no se pregunta antes de tiempo, si no hay nada escrito */
              if (c.hecho && (f.estado === "pendiente" || (c.hecho === "fin" && f.estado !== "terminado")) && (!f.det || f.det[c.id] === null || f.det[c.id] === undefined || f.det[c.id] === "")) return null;
              if (c.tipo === "progreso" || (verVoy && c === campoVoy)) return null;   /* va arriba, junto a las fechas, mientras se está en ello */
              /* el enlace que va dentro del bloque de ubicación no se pinta otra vez */
              if (cat.campos.some(function (x) { return x.tipo === "punto" && x.enlace === c.id; })) return null;
              return html`<${Campo} key=${cat.id + c.id} campo=${f.estado === "pendiente" && c.porHacer ? Object.assign({}, c, { etiqueta: c.porHacer }) : c} valor=${f.det ? f.det[c.id] : null} sugeridos=${sug.campos[c.id]} uso=${sug.uso[c.lista]} alCambiar=${cambiarDet}
                nota=${c.lectura ? notaEnlace : ""} />`;
            })}
          </div>

          ${f.estado === "pendiente" && opinion}   <!-- (antes de verlo, lo primero es lo de saber qué es y dónde está) -->

          ${!sinNota && cat.subnotas.length > 0 && !verSubs && html`<div class="acciones">
            <button type="button" class="boton secundario pequeno" data-accion="poner-subnotas" onClick=${function () { setSubsPedidas(true);
              window.setTimeout(function () { var el = document.getElementById("f-sub-" + cat.subnotas[0]); if (el) el.focus(); }, 0); }}><${Icono} n="mas" t=${15} />${t("Notas por apartado")}</button>
            <span class="ayuda">${cat.subnotas.map(function (k) { return t(MR.SUBNOTAS[k]); }).join(" · ")}</span>
          </div>`}
          ${!sinNota && cat.subnotas.length > 0 && verSubs && html`<fieldset class="campo">
            <legend>${t("Notas por apartado")}</legend>
            ${cat.subnotas.map(function (k) {
              var v = f.subnotas ? f.subnotas[k] : null;
              return html`<${U.ControlNota} key=${k} id=${"f-sub-" + k} compacta=${true} etiqueta=${t(MR.SUBNOTAS[k])}
                valor=${v === undefined ? null : v} alCambiar=${function (n) { cambiarSub(k, n); }} />`;
            })}
          </fieldset>`}

          <${U.EntradaChips} id="f-etiquetas" etiqueta=${t("Etiquetas")} valores=${f.etiquetas} sugerencias=${sug.etiquetas} propias=${sug.etiquetasPropias}
            marcador=${t("Separa con comas")} alCambiar=${function (v) { cambiar({ etiquetas: v }); }} />
          <div class=${f.estado !== "pendiente" ? "dos-col" : ""}>
          <${U.EntradaChips} id="f-con" etiqueta=${t("Con quién")} valores=${f.con} sugerencias=${sug.personas}
            marcador=${t("Separa con comas")} alCambiar=${function (v) { cambiar({ con: v }); }} />
          ${f.estado !== "pendiente" && html`<div class="campo">
            <label for="f-recomendado2">${t("Quién me lo recomendó")}</label>
            <input class="entrada" id="f-recomendado2" type="text" value=${f.recomendado || ""} list="f-recomendado2-lista" autocomplete="off"
              onInput=${function (e) { cambiar({ recomendado: e.target.value }); }} />
            <datalist id="f-recomendado2-lista">${sug.personas.map(function (s) { return html`<option key=${s} value=${s}></option>`; })}</datalist>
          </div>`}
          </div>

          <${CampoPortada} ficha=${f} subiendo=${subiendo} error=${errorFoto} alElegir=${ponerImagen}
            puedeBuscar=${hayFuentes && MR.sugerencias.hayPortadas(f.categoria) && MR.sugerencias.basta(f.categoria, textoTitulo)} galeria=${galeria}
            fuentes=${MR.sugerencias.nombres(f.categoria, true).join(", ")} alBuscar=${buscarPortada} alTomar=${tomarPortada}
            alQuitar=${function () { setErrorFoto(""); setGaleria(null); cambiar({ portada: null }); }} />
        </div>
      </details>
    <//>`;
  };
})();
