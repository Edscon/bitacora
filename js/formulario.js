/* Formulario de añadir y editar. Primero título y categoría; el resto se puede completar después. */
(function () {
  var MR = window.MR, U = MR.ui;
  var P = MR.P, html = P.html, useState = P.useState, useEffect = P.useEffect, useRef = P.useRef, useMemo = P.useMemo;
  var Icono = U.Icono;
  var t = MR.t;

  /* Valores ya usados, para sugerirlos. */
  function sugerencias(fichas, categoria) {
    var etiquetas = new Map(), personas = new Map(), campos = {};
    function sumar(mapa, v) { if (!v) return; var k = MR.normalizar(v); if (!mapa.has(k)) mapa.set(k, String(v)); }
    fichas.forEach(function (f) {
      (f.etiquetas || []).forEach(function (x) { sumar(etiquetas, x); });
      (f.con || []).forEach(function (x) { sumar(personas, x); });
      if (f.recomendado) sumar(personas, f.recomendado);
      if (f.categoria === categoria && f.det) {
        Object.keys(f.det).forEach(function (k) {
          if (typeof f.det[k] !== "string") return;
          campos[k] = campos[k] || new Map();
          sumar(campos[k], f.det[k]);
        });
      }
    });
    function lista(m) { return Array.from(m.values()).sort(MR.comparar); }
    var porCampo = {};
    MR.cat(categoria).campos.forEach(function (c) {
      if (!c.sugerir) return;
      porCampo[c.id] = lista(campos[c.id] || new Map());
    });
    return { etiquetas: lista(etiquetas), personas: lista(personas), campos: porCampo };
  }

  /* Elegir de una lista de opciones habituales, con un botón para añadir una propia. */
  function Eleccion(p) {
    var c = p.campo;
    var e1 = useState(false), anadiendo = e1[0], setAnadiendo = e1[1];
    var e2 = useState(""), txt = e2[0], setTxt = e2[1];
    var refNueva = useRef(null);
    var elegidos = MR.listaDe(p.valor);
    var opciones = MR.opcionesDe(c, elegidos);
    function esta(o) { return elegidos.some(function (x) { return MR.mismoTexto(x, o); }); }
    function alternar(o) {
      if (c.varias) p.alCambiar(c.id, esta(o) ? elegidos.filter(function (x) { return !MR.mismoTexto(x, o); }) : elegidos.concat([o]));
      else p.alCambiar(c.id, esta(o) ? null : o);
    }
    function anadir() {
      var v = txt.trim();
      setTxt(""); setAnadiendo(false);
      if (!v) return;
      /* Si ya existe (con otro uso de mayúsculas o en el otro idioma), se elige la que hay. */
      var existente = opciones.find(function (o) { return MR.mismoTexto(o, v) || MR.mismoTexto(MR.tOp(o), v); });
      var valor = existente || v;
      if (!existente) MR.store.anadirOpcion(c.lista, v).catch(function () {});
      if (!esta(valor)) p.alCambiar(c.id, c.varias ? elegidos.concat([valor]) : valor);
    }
    useEffect(function () { if (anadiendo && refNueva.current) refNueva.current.focus(); }, [anadiendo]);
    return html`<fieldset class="campo ancho">
      <legend>${t(c.etiqueta)}${c.varias && html` <span class="nota-legenda">${t("puedes elegir varias")}</span>`}</legend>
      <div class="opciones">
        ${opciones.map(function (o) {
          return html`<button type="button" class="opcion" key=${o} aria-pressed=${esta(o)} onClick=${function () { alternar(o); }}>${MR.tOp(o)}</button>`;
        })}
        ${!anadiendo && html`<button type="button" class="opcion nueva" data-anadir=${c.id} onClick=${function () { setAnadiendo(true); }}><${Icono} n="mas" t=${14} />${t("Otra")}</button>`}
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
    if (c.tipo === "eleccion") return html`<${Eleccion} campo=${c} valor=${v} alCambiar=${p.alCambiar} />`;
    if (c.tipo === "opcion" || c.tipo === "si_no") {
      var ops = c.tipo === "si_no" ? [[true, "Sí"], [false, "No"]] : c.opciones;
      return html`<fieldset class="campo">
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
      return html`<div class="campo"><label for=${id}>${t(c.etiqueta)}</label>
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

  /* Por dónde vas de una lectura: en qué se cuenta (si se puede elegir) y el número. */
  function CampoProgreso(p) {
    var c = p.campo, f = p.ficha;
    var bruto = (f.det && f.det[c.id] && typeof f.det[c.id] === "object") ? f.det[c.id] : {};
    var pr = MR.progreso(f), u = pr.u;
    var escrito = bruto.n === null || bruto.n === undefined ? "" : String(bruto.n);
    function poner(n, unidad) { p.alCambiar(c.id, { n: n, u: unidad }); }
    return html`<fieldset class="campo" data-campo=${c.id}>
      <legend>${f.estado === "abandonado" ? t("Hasta dónde llegué") : t(c.etiqueta)}</legend>
      <div class="progreso-form">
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
          ${pr.total !== null && html`<span>${t("de {total}", { total: MR.fmtNumero(pr.total) })}</span>`}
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
          ${g && !g.cargando && g.lista.length > 0 && html`<div class="galeria" role="group" aria-label=${t("Portadas encontradas")}>
            ${g.lista.map(function (s) {
              var nombre = s.titulo + (s.linea ? " · " + s.linea : "");
              return html`<button type="button" class="galeria-una" key=${s.clave} title=${nombre} aria-label=${nombre} onClick=${function () { p.alTomar(s); }}>
                <img src=${s.mini || s.portada} alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"
                  onError=${function (e) { e.target.parentNode.style.display = "none"; }} /></button>`;
            })}
          </div>
          <span class="ayuda">${t("Toca la que quieras. Fuente: {fuentes}", { fuentes: p.fuentes })}</span>`}
          ${g && !g.cargando && !g.lista.length && html`<span class="ayuda fuerte" data-galeria="vacia">${t("No he encontrado ninguna portada con ese título.")}</span>`}
          <span class="ayuda">${t("También puedes pegar aquí una imagen copiada o arrastrarla. Si no pones ninguna, se usa la portada de color con el título.")}</span>
        </div>
      </div>
    </fieldset>`;
  }

  U.Formulario = function (p) {
    var est = useState(function () { return MR.clonar(p.inicial); }), f = est[0], setF = est[1];
    var e2 = useState(false), guardando = e2[0], setGuardando = e2[1];
    var e3 = useState(""), error = e3[0], setError = e3[1];
    var e4 = useState(!!p.recuperado || !!p.modificada), tocado = e4[0], setTocado = e4[1];
    var e5 = useState(false), intentado = e5[0], setIntentado = e5[1];
    var e6 = useState(false), verLeyenda = e6[0], setVerLeyenda = e6[1];
    var e7 = useState(function () { return !p.esNueva || MR.local.leer("mas-detalles", false); }), abierto = e7[0], setAbierto = e7[1];
    var e8 = useState(false), subiendo = e8[0], setSubiendo = e8[1];
    var e9 = useState(""), errorFoto = e9[0], setErrorFoto = e9[1];
    var e10 = useState({ abierto: false, lista: [], cargando: false }), caja = e10[0], setCaja = e10[1];   /* sugerencias para el título */
    var e11 = useState(-1), activo = e11[0], setActivo = e11[1];
    var e12 = useState(null), relleno = e12[0], setRelleno = e12[1];   /* lo que ha puesto la última sugerencia elegida */
    var e13 = useState(null), galeria = e13[0], setGaleria = e13[1];   /* portadas encontradas con el botón de buscar */
    var refTitulo = useRef(null), refCampoTitulo = useRef(null);
    var tecleado = useRef(false), descartado = useRef(""), vivo = useRef(true);
    var turno = useRef(0), turnoCopia = useRef(0), copia = useRef(null), dejarCopia = useRef(null), dejarGaleria = useRef(null);
    var refRelleno = useRef(null);
    refRelleno.current = relleno;
    var subidas = useRef([]);   /* imágenes subidas desde este formulario, para no dejar sueltas las que no se usen */
    var cat = MR.cat(f.categoria);
    var leyenda = MR.store.leyenda();
    var sug = useMemo(function () { return sugerencias(MR.store.activas(), f.categoria); }, [f.categoria, MR.store.estado.version]);

    useEffect(function () {
      if (p.esNueva && refTitulo.current) refTitulo.current.focus();
    }, []);
    /* Borrador: lo escrito se conserva en este dispositivo hasta que se guarda o se descarta. */
    var ultimo = useRef(null);
    ultimo.current = { f: f, tocado: tocado };
    function apuntarBorrador() {
      var u = ultimo.current;
      if (u.tocado) MR.local.guardar("borrador", { ficha: u.f, esNueva: !!p.esNueva, rechazada: !!p.rechazada, cuando: Date.now() });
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
    var hayFuentes = MR.sugerencias.hay(f.categoria) && MR.store.estado.enLinea;
    var sugiere = hayFuentes && MR.sugerencias.activas();
    var claveBusqueda = f.categoria + "|" + textoTitulo;
    useEffect(function () { return function () { vivo.current = false; if (dejarCopia.current) dejarCopia.current(); if (dejarGaleria.current) dejarGaleria.current(); }; }, []);
    useEffect(function () {
      var elegido = refRelleno.current && refRelleno.current.puestos.titulo === textoTitulo;
      if (!sugiere || !tecleado.current || elegido || textoTitulo.trim().length < MR.sugerencias.MIN) {
        setCaja(function (c) { return c.abierto || c.cargando || c.lista.length ? { abierto: false, lista: [], cargando: false } : c; });
        return;
      }
      var dejar = null;
      var reloj = setTimeout(function () {
        dejar = MR.sugerencias.buscar(f.categoria, textoTitulo, function (r) {
          setCaja({ abierto: r.lista.length > 0 && descartado.current !== claveBusqueda, lista: r.lista, cargando: r.cargando });
          setActivo(-1);
        });
      }, 420);
      setCaja(function (c) { return c.cargando ? c : Object.assign({}, c, { cargando: true }); });
      return function () { clearTimeout(reloj); if (dejar) dejar(); };
    }, [textoTitulo, f.categoria, sugiere]);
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
          setF(Object.assign({}, ultimo.current.f, { portada: id }));
          var rel = refRelleno.current;
          if (rel && rel.puestos.portada === puesta) setRelleno(Object.assign({}, rel, { puestos: Object.assign({}, rel.puestos, { portada: id }) }));
          return { id: id, puesta: puesta };
        }, function () { return null; })
        .then(function (r) { if (copia.current === tarea) copia.current = null; return r; });
      copia.current = tarea;
    }
    function elegirSugerencia(s, conDedo) {
      /* Si ya se había elegido otra, primero se quita lo que puso; lo escrito a mano se queda. */
      var base = relleno ? MR.sugerencias.deshacer(f, relleno.antes, relleno.puestos) : f;
      var r = MR.sugerencias.aplicar(base, s);
      var mio = ++turno.current;
      descartado.current = "";
      setCaja({ abierto: false, lista: [], cargando: false }); setActivo(-1);
      setTocado(true);
      setF(r.ficha);
      setRelleno({ turno: mio, antes: base, fuente: s.fuente, campos: r.campos, puestos: r.puestos });
      if (r.puestos.portada) copiarPortada(s.portada, r.puestos.portada);
      if (s.completar) {
        s.completar().then(function (det) {
          var rel = refRelleno.current;
          if (!vivo.current || !rel || rel.turno !== mio) return;
          var r2 = MR.sugerencias.anadir(ultimo.current.f, det, rel.puestos);
          if (!r2.campos.length) return;
          setF(r2.ficha);
          setRelleno(Object.assign({}, rel, { puestos: r2.puestos, campos: rel.campos.concat(r2.campos) }));
        }, function () {});
      }
      /* En el móvil se quita el teclado para que se vea el resto de la ficha. */
      if (conDedo && refTitulo.current) refTitulo.current.blur();
    }
    function deshacerSugerencia() {
      if (!relleno) return;
      turno.current++; turnoCopia.current++;
      if (dejarCopia.current) dejarCopia.current();
      var x = MR.sugerencias.deshacer(f, relleno.antes, relleno.puestos);
      descartado.current = x.categoria + "|" + String(x.titulo || "");
      setF(x); setRelleno(null);
    }
    function teclasTitulo(e) {
      if (!caja.abierto || !caja.lista.length) return;
      if (e.key === "ArrowDown") { e.preventDefault(); setActivo((activo + 1) % caja.lista.length); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActivo(activo <= 0 ? caja.lista.length - 1 : activo - 1); }
      else if (e.key === "Enter" && activo >= 0) { e.preventDefault(); elegirSugerencia(caja.lista[activo], false); }
      else if (e.key === "Escape") { e.stopPropagation(); cerrarCaja(); }
    }
    /* Botón «Buscar una portada»: las imágenes que salen con el título que hay escrito. */
    function buscarPortada() {
      if (dejarGaleria.current) dejarGaleria.current();
      setGaleria({ cargando: true, lista: [] });
      dejarGaleria.current = MR.sugerencias.buscar(f.categoria, textoTitulo, function (r) {
        setGaleria({ cargando: r.cargando, lista: r.lista.filter(function (s) { return s.portada; }) });
      });
    }
    function tomarPortada(s) {
      var puesta = s.ligera || s.portada;
      setGaleria(null); setErrorFoto("");
      cambiar({ portada: puesta });
      copiarPortada(s.portada, puesta);
    }

    function cambiar(cambios) { setTocado(true); setF(function (a) { return Object.assign({}, a, cambios); }); }
    function cambiarDet(id, v) { setTocado(true); setF(function (a) { var d = Object.assign({}, a.det); d[id] = v; return Object.assign({}, a, { det: d }); }); }
    /* Lo que llega del bloque de ubicación, en un solo cambio: lo de «fijos» se pone tal cual (o se quita si viene
       vacío: el enlace y el punto); lo de «siVacios», solo donde no hay nada escrito (la ciudad y la dirección). */
    function rellenarDet(fijos, siVacios) {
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
        return Object.assign({}, a, { det: d });
      });
    }
    function cambiarSub(id, v) { setTocado(true); setF(function (a) { var s = Object.assign({}, a.subnotas); if (v === null) delete s[id]; else s[id] = v; return Object.assign({}, a, { subnotas: s }); }); }
    function ponerCategoria(id) {
      var c = MR.cat(id);
      setTocado(true);
      setF(function (a) {
        var x = Object.assign({}, a, { categoria: id, estado: MR.estadoCompatible(c, a.estado) });
        return MR.alCambiarEstado(x, x.estado);
      });
    }
    function ponerEstado(e) { setTocado(true); setF(function (a) { return MR.alCambiarEstado(a, e); }); }
    function ponerNota(n) {
      setTocado(true);
      setF(function (a) {
        var x = Object.assign({}, a, { nota: n });
        if (!a.veredictoManual) x.veredicto = MR.veredictoDeNota(n);
        return x;
      });
    }
    function ponerVeredicto(id) {
      setTocado(true);
      setF(function (a) {
        var auto = MR.veredictoDeNota(a.nota);
        if (a.veredicto === id && a.veredictoManual) return Object.assign({}, a, { veredicto: auto, veredictoManual: false });
        return Object.assign({}, a, { veredicto: id, veredictoManual: id !== auto });
      });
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
    function alPegar(e) {
      var cd = e.clipboardData;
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
    async function guardar() {
      if (guardando || subiendo) return;
      setIntentado(true);
      var lista = MR.prepararFicha(f);
      var fallo = validar(lista);
      if (fallo) { deValidar.current = true; setError(fallo); if (!lista.titulo && refTitulo.current) refTitulo.current.focus(); return; }
      deValidar.current = false;
      setGuardando(true); setError("");
      /* Antes de intentarlo se apunta en este dispositivo, por si la página se cierra a medias. */
      MR.local.guardar("borrador", { ficha: f, esNueva: !!p.esNueva, rechazada: !!p.rechazada, cuando: Date.now() });
      /* Si la portada elegida todavía se está copiando, se le dan unos segundos; si no llega, se guarda con su dirección. */
      if (copia.current) {
        var copiada = await Promise.race([copia.current, new Promise(function (ok) { setTimeout(function () { ok(null); }, 5000); })]);
        lista = MR.prepararFicha(ultimo.current.f);
        if (copiada && lista.portada === copiada.puesta) lista.portada = copiada.id;
      }
      try {
        var guardada = await MR.store.guardar(lista);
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
    async function cerrar() {
      if (guardando) return;
      if (tocado) {
        var ok = await MR.confirmar({ titulo: t("¿Descartar lo que has escrito?"), texto: t("Si lo descartas no se puede recuperar."), aceptar: t("Descartar"), cancelar: t("Seguir editando"), peligro: true });
        if (!ok) return;
      }
      MR.local.quitar("borrador");
      subidas.current.forEach(function (id) { if (id !== p.inicial.portada) MR.store.borrarPortada(id); });
      p.alCerrar();
    }

    var sinNota = f.estado === "pendiente";
    var verInicio = !cat.fechaUnica && f.estado !== "pendiente";
    var verFin = f.estado === "terminado" || f.estado === "abandonado";
    var etqFin = cat.fechaUnica ? (f.estado === "abandonado" ? t("Cuándo la dejé") : t("Fecha"))
      : f.estado === "abandonado" ? t("Cuándo lo dejé") : (f.categoria === "viajes" ? t("Vuelta") : t("Fin"));
    var etqInicio = f.categoria === "viajes" ? t("Salida") : t("Inicio");
    var faltaTitulo = intentado && !String(f.titulo || "").trim();
    var campoVoy = MR.campoProgreso(f.categoria);
    var verVoy = !!campoVoy && (MR.enMarcha(f.estado) || f.estado === "abandonado");

    var pie = html`
      ${error && html`<p class="error-campo mensaje" role="alert">${error}</p>`}
      <button type="button" class="boton secundario" onClick=${cerrar} disabled=${guardando}>${t("Cancelar")}</button>
      <button type="button" class="boton" data-guardar="1" onClick=${guardar} disabled=${guardando || subiendo}>${guardando ? t("Guardando…") : t("Guardar")}</button>`;

    return html`<${U.Hoja} titulo=${p.esNueva ? t("Nueva ficha") : t("Editar ficha")} alCerrar=${cerrar} pie=${pie} id="formulario-cuerpo" alPegar=${alPegar}>
      ${p.recuperado && (p.rechazada
        ? html`<div class="banda aviso" data-rechazada="1"><p>${t("Esto lo apuntaste sin conexión y, al subirlo, la base de datos no lo ha aceptado. Está tal como lo dejaste: vuelve a guardarlo.")}</p></div>`
        : html`<div class="banda"><p>${t("He recuperado lo que estabas escribiendo y no llegó a guardarse.")}</p></div>`)}

      <div class="campo" ref=${refCampoTitulo}>
        <label for="f-titulo">${t("Título")}</label>
        <div class=${"sug-ancla" + (caja.cargando ? " cargando" : "")}>
          <input class=${"entrada grande" + (faltaTitulo ? " mal" : "")} id="f-titulo" type="text" ref=${refTitulo} value=${f.titulo} autocomplete="off"
            placeholder=${t("¿Qué has jugado, visto, leído o visitado?")} aria-invalid=${faltaTitulo}
            role="combobox" aria-autocomplete="list" aria-expanded=${caja.abierto} aria-controls="f-sugerencias"
            aria-activedescendant=${caja.abierto && activo >= 0 ? "f-sug-" + activo : undefined}
            onKeyDown=${teclasTitulo}
            onInput=${function (e) { tecleado.current = true; descartado.current = ""; cambiar({ titulo: e.target.value }); }} />
          ${caja.abierto && html`<div class="sug-panel" id="f-sugerencias" data-sugerencias="1">
            <div role="listbox" aria-label=${t("Sugerencias")}>
              ${caja.lista.map(function (s, i) {
                return html`<div class="sug" role="option" id=${"f-sug-" + i} key=${s.clave} aria-selected=${i === activo} data-sug=${s.clave}
                  onPointerDown=${function (e) { e.preventDefault(); }} onClick=${function () { elegirSugerencia(s, true); }}>
                  <span class="sug-mini"><${Icono} n=${cat.icono} t=${18} />${s.mini
                    && html`<img key=${s.mini} src=${s.mini} alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onError=${function (e) { e.target.style.display = "none"; }} />`}</span>
                  <span class="sug-texto"><b>${s.titulo}</b>${s.linea && html`<span>${s.linea}</span>`}</span>
                </div>`;
              })}
            </div>
            <div class="sug-pie">
              <span>${t("Fuente: {fuentes}", { fuentes: MR.sugerencias.nombres(f.categoria).join(", ") })}</span>
              <button type="button" class="enlace" data-accion="cerrar-sugerencias" onClick=${cerrarCaja}>${t("Cerrar")}</button>
            </div>
          </div>`}
        </div>
        ${faltaTitulo && html`<span class="error-campo">${t("Escribe un título para poder guardar.")}</span>`}
        ${relleno && html`<p class="sug-hecho" role="status" data-relleno="1">
          <${Icono} n="terminado" t=${15} />
          <span>${relleno.campos.length
            ? t("Rellenado con {fuente}: {campos}.", { fuente: relleno.fuente, campos: relleno.campos.map(function (c) { return MR.minus(t(c)); }).join(", ") })
            : t("Título puesto con {fuente}.", { fuente: relleno.fuente })}${relleno.puestos.categoria
            ? " " + t("La he pasado a {categoria}.", { categoria: t(MR.cat(relleno.puestos.categoria).nombre) }) : ""}</span>
          <button type="button" class="enlace" data-accion="deshacer-sugerencia" onClick=${deshacerSugerencia}>${t("Deshacer")}</button>
        </p>`}
      </div>

      <fieldset class="campo">
        <legend>${t("Categoría")}</legend>
        <div class="cats-form">
          ${MR.CATEGORIAS.map(function (c) {
            return html`<button type="button" key=${c.id} class=${"cat-opcion c" + c.slot} data-cat=${c.id} aria-pressed=${f.categoria === c.id}
              onClick=${function () { ponerCategoria(c.id); }}><${Icono} n=${c.icono} t=${22} />${t(c.nombre)}</button>`;
          })}
        </div>
      </fieldset>

      <fieldset class="campo">
        <legend>${t("Estado")}</legend>
        <div class="opciones">
          ${cat.estados.map(function (e) {
            return html`<button type="button" class="opcion" key=${e} data-estado=${e} aria-pressed=${f.estado === e} onClick=${function () { ponerEstado(e); }}>
              <${Icono} n=${MR.ESTADOS[e].icono} t=${15} />${MR.nombreEstado(cat.id, e)}</button>`;
          })}
        </div>
      </fieldset>

      ${!sinNota && html`<div class="campo">
        <label for="f-nota">${t("Nota")}</label>
        <${U.ControlNota} id="f-nota" valor=${f.nota} leyenda=${leyenda} alCambiar=${ponerNota} />
        <div><button type="button" class="enlace" aria-expanded=${verLeyenda} onClick=${function () { setVerLeyenda(!verLeyenda); }}>
          ${verLeyenda ? t("Ocultar la escala") : t("¿Qué significa cada nota?")}</button></div>
        ${verLeyenda && html`<div class="leyenda">
          ${[10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map(function (n) { return html`<b key=${"n" + n}>${n}</b><span key=${"t" + n}>${leyenda[String(n)]}</span>`; })}
        </div>`}
      </div>

      <fieldset class="campo">
        <legend>${t("Veredicto")}</legend>
        <div class="opciones">
          ${MR.VEREDICTOS.map(function (v) {
            return html`<button type="button" class="opcion" key=${v.id} data-veredicto=${v.id} aria-pressed=${f.veredicto === v.id} onClick=${function () { ponerVeredicto(v.id); }}>
              <${Icono} n=${v.icono} t=${15} />${MR.nombreVeredicto(v, f.estado)}</button>`;
          })}
        </div>
        <span class="ayuda">${f.veredictoManual ? t("Lo has elegido a mano. Pulsa otra vez para que vuelva a seguir a la nota.") : t("Se propone solo según la nota; puedes cambiarlo.")}</span>
      </fieldset>`}

      ${(verInicio || verFin) && html`<div class="dos-col">
        ${verInicio && html`<${U.EntradaFecha} id="f-inicio" etiqueta=${etqInicio} valor=${f.inicio} opcional=${true} alCambiar=${function (v) { cambiar({ inicio: v }); }} />`}
        ${verFin && html`<${U.EntradaFecha} id="f-fin" etiqueta=${etqFin} valor=${f.fin} opcional=${true} alCambiar=${function (v) { cambiar({ fin: v }); }} />`}
      </div>`}

      ${verVoy && html`<${CampoProgreso} campo=${campoVoy} ficha=${f} alCambiar=${cambiarDet} />`}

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

      <details class="plegable" open=${abierto} onToggle=${function (e) { setAbierto(e.target.open); MR.local.guardar("mas-detalles", e.target.open); }}>
        <summary>${t("Más detalles")} <${Icono} n="abajo" /></summary>
        <div class="plegable-cuerpo">
          <div class="dos-col">
            ${cat.campos.map(function (c) {
              if (c.tipo === "punto") {
                var deEnlace = cat.campos.find(function (x) { return x.id === c.enlace; }) || null;
                return html`<${U.CampoPunto} key=${cat.id + c.id} campo=${c} campoEnlace=${deEnlace} ficha=${f} alRellenar=${rellenarDet} />`;
              }
              if (c.tipo === "progreso") return null;   /* va arriba, junto a las fechas, mientras se está en ello */
              /* el enlace que va dentro del bloque de ubicación no se pinta otra vez */
              if (cat.campos.some(function (x) { return x.tipo === "punto" && x.enlace === c.id; })) return null;
              return html`<${Campo} key=${cat.id + c.id} campo=${c} valor=${f.det ? f.det[c.id] : null} sugeridos=${sug.campos[c.id]} alCambiar=${cambiarDet} />`;
            })}
          </div>

          <div class="campo">
            <label for="f-opinion">${t("Opinión")}</label>
            <textarea id="f-opinion" value=${f.opinion || ""} placeholder=${MR.enMarcha(f.estado) ? t("Qué te está pareciendo, con tus palabras") : t("Qué te ha parecido, con tus palabras")}
              onInput=${function (e) { cambiar({ opinion: e.target.value }); }}></textarea>
          </div>

          ${!sinNota && cat.subnotas.length > 0 && html`<fieldset class="campo">
            <legend>${t("Notas por apartado (opcionales)")}</legend>
            ${cat.subnotas.map(function (k) {
              var v = f.subnotas ? f.subnotas[k] : null;
              return html`<${U.ControlNota} key=${k} id=${"f-sub-" + k} compacta=${true} etiqueta=${t(MR.SUBNOTAS[k])}
                valor=${v === undefined ? null : v} alCambiar=${function (n) { cambiarSub(k, n); }} />`;
            })}
          </fieldset>`}

          <${CampoPortada} ficha=${f} subiendo=${subiendo} error=${errorFoto} alElegir=${ponerImagen}
            puedeBuscar=${hayFuentes && textoTitulo.trim().length >= MR.sugerencias.MIN} galeria=${galeria}
            fuentes=${MR.sugerencias.nombres(f.categoria).join(", ")} alBuscar=${buscarPortada} alTomar=${tomarPortada}
            alQuitar=${function () { setErrorFoto(""); setGaleria(null); cambiar({ portada: null }); }} />

          <${U.EntradaChips} id="f-etiquetas" etiqueta=${t("Etiquetas")} valores=${f.etiquetas} sugerencias=${sug.etiquetas}
            marcador=${t("Escribe y pulsa Intro")} alCambiar=${function (v) { cambiar({ etiquetas: v }); }} />
          <${U.EntradaChips} id="f-con" etiqueta=${t("Con quién")} valores=${f.con} sugerencias=${sug.personas}
            marcador=${t("Nombres, separados por comas")} alCambiar=${function (v) { cambiar({ con: v }); }} />
          <fieldset class="campo">
            <legend>${t("Favorito")}</legend>
            <div class="opciones">
              <button type="button" class="opcion" aria-pressed=${!!f.favorito} onClick=${function () { cambiar({ favorito: !f.favorito }); }}>
                <${Icono} n="estrella" t=${15} />${f.favorito ? t("Es un favorito") : t("Marcar como favorito")}</button>
            </div>
          </fieldset>

          ${f.estado !== "pendiente" && html`<div class="campo">
            <label for="f-recomendado2">${t("Quién me lo recomendó")}</label>
            <input class="entrada" id="f-recomendado2" type="text" value=${f.recomendado || ""} list="f-recomendado2-lista" autocomplete="off"
              onInput=${function (e) { cambiar({ recomendado: e.target.value }); }} />
            <datalist id="f-recomendado2-lista">${sug.personas.map(function (s) { return html`<option key=${s} value=${s}></option>`; })}</datalist>
          </div>`}
        </div>
      </details>
    <//>`;
  };
})();
