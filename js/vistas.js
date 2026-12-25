/* Pantallas: inicio, listas, ficha abierta, pendientes, ajustes y papelera. */
(function () {
  var MR = window.MR, U = MR.ui;
  var P = MR.P, html = P.html, useState = P.useState, useEffect = P.useEffect, useRef = P.useRef, useMemo = P.useMemo;
  var Icono = U.Icono;
  var t = MR.t;
  var V = MR.vistas = {};

  /* lo último apuntado; de lo que se apuntó a la vez (los juegos de Steam), lo más reciente */
  function porRecientes(a, b) { return (b.creado || 0) - (a.creado || 0) || MR.claveFecha(MR.ultimaFecha(b)).localeCompare(MR.claveFecha(MR.ultimaFecha(a))); }
  function contar(fichas) {
    var n = {};
    fichas.forEach(function (f) { n[f.categoria] = (n[f.categoria] || 0) + 1; });
    return n;
  }
  function BandaEjemplos(p) {
    var est = useState(false), ocupado = est[0], setOcupado = est[1];
    if (!p.cuantas) return null;
    async function borrar() {
      setOcupado(true);
      try { await MR.store.borrarEjemplos(); MR.avisar(t("Fichas de ejemplo borradas")); }
      catch (e) { MR.avisarFallo(e); }
      setOcupado(false);
    }
    return html`<div class="banda">
      <p>${p.propias ? t("Aún hay {fichas} de ejemplo, y cuentan en las listas y en el resumen. Al borrarlas no se tocan las tuyas.", { fichas: MR.plural(p.cuantas, "ficha", "fichas") })
        : t("Hay {fichas} de ejemplo para que veas cómo queda todo. Bórralas cuando quieras empezar con las tuyas.", { fichas: MR.plural(p.cuantas, "ficha", "fichas") })}</p>
      <button type="button" class="boton secundario pequeno" data-borrar-ejemplos="1" disabled=${ocupado} onClick=${borrar}>${ocupado ? t("Borrando…") : t("Borrar los ejemplos")}</button>
    </div>`;
  }

  /* Descarga la copia de seguridad y apunta cuándo. Devuelve el momento, o 0 si no se ha podido. */
  async function descargarCopia() {
    try {
      var copia = await MR.store.exportar();
      MR.descargar(new Blob([JSON.stringify(copia, null, 1)], { type: "application/json" }), "bitacola-" + MR.hoy() + ".json");
      var ahora = Date.now(); MR.local.guardar("ultima-copia", ahora);
      MR.avisar(t("Copia descargada con {fichas}.", { fichas: MR.plural(copia.fichas.length, "ficha", "fichas") }));
      return ahora;
    } catch (e) { console.warn(e); MR.avisar(t("No se ha podido preparar la copia. Vuelve a intentarlo."), { error: true }); return 0; }
  }
  /* ¿Toca recordar la copia? Con 20 fichas propias o más, si la última descargada en este dispositivo tiene más de 90
     días o, si no hay ninguna, cuando la primera ficha ya tiene un mes. «Más adelante» lo calla otros 30 días. */
  var DIA = 86400000;
  MR.tocaCopia = function (fichas, ultima, callada, ahora) {
    var propias = fichas.filter(function (f) { return !f.ejemplo; });
    if (propias.length < 20 || ahora - (callada || 0) < 30 * DIA) return false;
    if (ultima) return ahora - ultima > 90 * DIA;
    return propias.some(function (f) { return f.creado && ahora - f.creado > 30 * DIA; });
  };
  /* p: fichas, alCallar (ya no hace falta) */
  function BandaCopia(p) {
    var e1 = useState(false), ocupado = e1[0], setOcupado = e1[1];
    var ultima = MR.local.leer("ultima-copia", 0);
    async function bajar() { setOcupado(true); await descargarCopia(); setOcupado(false); p.alCallar(); }
    function callar() { MR.local.guardar("copia-callada", Date.now()); p.alCallar(); }
    return html`<div class="banda" data-banda-copia="1">
      <p><b>${t("Copia de seguridad")}.</b> ${ultima ? t("Última copia descargada en este dispositivo: {fecha}.", { fecha: MR.fmtFechaLarga(MR.hoy(new Date(ultima))) })
        : t("Todavía no has descargado ninguna copia en este dispositivo.")}</p>
      <div class="acciones">
        <button type="button" class="boton secundario pequeno" data-accion="copia-ahora" disabled=${ocupado} onClick=${bajar}><${Icono} n="descargar" t=${16} />${t("Descargar copia")}</button>
        <button type="button" class="enlace" data-accion="copia-luego" onClick=${callar}>${t("Más adelante")}</button>
      </div>
    </div>`;
  }

  function Vacio(p) {
    var est = useState(false), ocupado = est[0], setOcupado = est[1];
    async function ejemplos() {
      setOcupado(true);
      try { await MR.store.cargarEjemplos(); MR.avisar(t("Fichas de ejemplo creadas")); }
      catch (e) { MR.avisarFallo(e); }
      setOcupado(false);
    }
    return html`<div class="vacio">
      <h3>${p.titulo}</h3>
      <p>${p.texto}</p>
      <div class="acciones">
        <button type="button" class="boton" onClick=${function () { p.anadir(); }}><${Icono} n="mas" t=${18} />${p.boton || t("Añadir una ficha")}</button>
        ${p.conEjemplos && html`<button type="button" class="boton secundario" data-ejemplos="1" disabled=${ocupado} onClick=${ejemplos}>${ocupado ? t("Creando…") : t("Ver con fichas de ejemplo")}</button>`}
      </div>
      ${p.traer}
    </div>`;
  }

  V.Vacio = Vacio;

  /* ---------------- Inicio ---------------- */
  var EN_CARRIL = 12;   /* tarjetas en cada tira de Inicio */
  V.Inicio = function (p) {
    var estTal = useState(false), verTalDia = estTal[0], setVerTalDia = estTal[1];
    var fichas = p.fichas;
    var cuentas = contar(fichas);
    var repintar = useState(0)[1], distintas = MR.local.leer("repetidas-no", []) || [];
    var repetidas = useMemo(function () { return MR.repetidas(fichas); }, [fichas, distintas.length]);
    /* (por segundos: las que llegaron juntas siguen en su orden aunque a unas ya se les haya puesto la portada y a otras no) */
    function tocada(f) { return Math.floor((f.modificado || 0) / 1000); }
    var enCurso = fichas.filter(function (f) { return f.estado === "en_curso" || f.estado === "al_dia"; })
      .sort(function (a, b) { return tocada(b) - tocada(a) || (b.creado || 0) - (a.creado || 0); });
    /* lo que está en curso ya sale arriba: aquí, el resto */
    var recientes = fichas.filter(function (f) { return enCurso.indexOf(f) < 0; }).sort(porRecientes).slice(0, EN_CARRIL);
    var pendientes = fichas.filter(function (f) { return f.estado === "pendiente"; }).length;
    var ejemplos = fichas.filter(function (f) { return f.ejemplo; }).length;

    /* Tal día como hoy: mismo día (±3) de otros años, solo fichas con día exacto. */
    var hoy = new Date();
    var talDia = fichas.filter(function (f) {
      var fe = MR.fechaPrincipal(f);
      if (!fe || fe.length < 10) return false;
      var a = +fe.slice(0, 4);
      if (a >= hoy.getFullYear()) return false;
      var d = new Date(hoy.getFullYear(), +fe.slice(5, 7) - 1, +fe.slice(8, 10));
      return Math.abs(d - new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())) <= 3 * 86400000;
    }).sort(function (a, b) { return MR.fechaPrincipal(b).localeCompare(MR.fechaPrincipal(a)); });

    if (!fichas.length) {
      return html`<div class="pagina">
        <div class="cabecera-pagina"><div><h1 class="titulo-pagina">${t("Tu bitácora")}</h1><p class="subtitulo">${t("Hoy es {fecha}.", { fecha: MR.fechaLargaHoy() })}</p></div></div>
        ${p.provisional
          ? html`<div class="banda"><p>${t("Estoy comprobando si ya tienes fichas guardadas. Tarda unos segundos.")}</p></div>`
          : html`<${Vacio} titulo=${t("Aún no hay nada apuntado")} conEjemplos=${true} anadir=${p.anadir}
              texto=${t("Empieza con lo último que hayas jugado, visto, leído o visitado. Con el título y la categoría basta.")}
              traer=${html`<${U.Traer} ver=${p.verTraer} copia=${function () { p.ir("ajustes"); }} />`} />`}
      </div>`;
    }

    return html`<div class="pagina">
      <div class="cabecera-pagina">
        <div>
          <h1 class="titulo-pagina">${t("Tu bitácora")}</h1>
          <p class="subtitulo">${t("Hoy es {fecha}.", { fecha: MR.fechaLargaHoy() })}</p>
          <p class="inicio-cuentas"><button type="button" class="enlace" data-ir="fichas" onClick=${function () { p.ir("fichas"); }}>${MR.plural(fichas.length, "ficha", "fichas")}</button>
            ${pendientes > 0 && html`<button type="button" class="enlace" data-ir="pendientes" onClick=${function () { p.ir("pendientes"); }}>${MR.plural(pendientes, "pendiente", "pendientes")}</button>`}</p>
        </div>
      </div>

      <!-- un aviso cada vez: primero lo que protege tus datos -->
      ${MR.tocaCopia(fichas, MR.local.leer("ultima-copia", 0), MR.local.leer("copia-callada", 0), Date.now()) ? html`<${BandaCopia} fichas=${fichas} alCallar=${function () { repintar(function (n) { return n + 1; }); }} />`
        : repetidas.length ? html`<${U.BandaRepetidas} grupos=${repetidas} ver=${p.verRepetidas} />`
        : html`<${BandaEjemplos} cuantas=${ejemplos} propias=${ejemplos < fichas.length} />`}

      ${enCurso.length > 0 && html`<section class="seccion">
        <div class="seccion-cab"><h2>${t("En curso")}</h2><span class="cuenta">${enCurso.length}</span>
          ${enCurso.length > EN_CARRIL && html`<button type="button" class="enlace" data-accion="todo-en-curso" onClick=${function () { p.verGrupo("fichas", { titulo: t("En curso"), ids: enCurso.map(function (f) { return f.id; }) }); }}>${t("Ver todas")}</button>`}</div>
        <div class="carril">${enCurso.slice(0, EN_CARRIL).map(function (f) { return html`<${U.Tarjeta} key=${f.id} ficha=${f} abrir=${p.abrir} sinEstado=${true} />`; })}</div>
      </section>`}

      ${recientes.length > 0 && html`<section class="seccion" data-seccion="recientes">
        <div class="seccion-cab"><h2>${t("Lo último apuntado")}</h2>
          <button type="button" class="enlace" onClick=${function () { p.ir("fichas"); }}>${t("Ver todas")}</button></div>
        <div class="carril">${recientes.map(function (f) { return html`<${U.Tarjeta} key=${f.id} ficha=${f} abrir=${p.abrir} />`; })}</div>
      </section>`}

      ${talDia.length > 0 && html`<section class="seccion" data-seccion="tal-dia">
        <div class="seccion-cab"><h2>${t("Tal día como hoy")}</h2><span class="cuenta">${t("de otros años por estas fechas")}</span></div>
        <div class="lista">
          ${talDia.slice(0, verTalDia ? talDia.length : 3).map(function (f) {
            var anios = hoy.getFullYear() - +MR.fechaPrincipal(f).slice(0, 4);
            return html`<div class="fila" key=${f.id}>
              <span class="lt-mini"><${U.Portada} ficha=${f} sinRotulo=${true} /></span>
              <button type="button" class="fila-cuerpo" onClick=${function () { p.abrir(f.id); }}>
                <span class="fila-titulo">${f.titulo}</span>
                <span class="fila-sub"><span class=${"lt-cat c" + MR.cat(f.categoria).slot}><${Icono} n=${MR.cat(f.categoria).icono} t=${13} /><span class="solo-lector">${t(MR.cat(f.categoria).singular)}</span></span><span>${t("Hace {tiempo}", { tiempo: MR.plural(anios, "año", "años") })}</span><span>${MR.fmtFecha(MR.fechaPrincipal(f))}</span></span>
              </button>
              <${U.Nota} ficha=${f} />
            </div>`;
          })}
        </div>
        ${talDia.length > 3 && !verTalDia && html`<button type="button" class="enlace" data-accion="mas-tal-dia" onClick=${function () { setVerTalDia(true); }}>${t("Ver más ({n})", { n: talDia.length - 3 })}</button>`}
      </section>`}

      <!-- (en pantalla ancha ya están en la barra lateral) -->
      <section class="seccion solo-movil" data-seccion="categorias">
        <div class="seccion-cab"><h2>${t("Categorías")}</h2></div>
        <div class="cats">
          ${MR.CATEGORIAS.map(function (c) {
            return html`<button type="button" class="cat-boton" key=${c.id} onClick=${function () { p.ir(c.ruta); }}>
              <${U.Sello} categoria=${c.id} grande=${true} /><span class="nombre">${t(c.nombre)}</span><span class="cuenta">${cuentas[c.id] || 0}</span>
            </button>`;
          })}
        </div>
      </section>
    </div>`;
  };

  /* ---------------- Listas ---------------- */
  /* (propios: lo elegido en los filtros propios de una categoría, { genero: "Rol" }, y propiosDe, de qué categoría son) */
  /* (grupo: unas fichas concretas, { ruta, texto (o titulo, si no viene del resumen), ids, orden (si pide el suyo) }; vale solo en esa lista y se olvida al salir de ella) */
  var FILTROS_VACIOS = { estado: "", notaMin: "", anio: "", etiqueta: "", persona: "", favoritos: false, propios: {}, propiosDe: "", grupo: null };
  var memoria = { filtros: Object.assign({}, FILTROS_VACIOS), verFiltros: false };
  V.ponerGrupo = function (ruta, g) {
    var ids = {};
    g.ids.forEach(function (id) { ids[id] = true; });
    memoria.filtros = Object.assign({}, FILTROS_VACIOS, { grupo: { ruta: ruta, texto: g.texto, titulo: g.titulo, ids: ids, orden: g.orden } });
  };
  /* Todas las fichas de una persona o de una etiqueta, con los mismos filtros que se ponen a mano: { persona } o { etiqueta }. */
  V.ponerFiltro = function (c) { memoria.filtros = Object.assign({}, FILTROS_VACIOS, c); };
  var ORDENES = [
    ["fecha_desc", "Más recientes"], ["fecha_asc", "Más antiguas"], ["nota_desc", "Mejor nota"], ["nota_asc", "Peor nota"], ["titulo", "De la A a la Z"]
  ];
  /* Cada lista recuerda en este aparato el orden que se eligió en ella. */
  function ordenDe(ruta) {
    var o = MR.local.leer("orden-" + ruta, "");
    return ORDENES.some(function (x) { return x[0] === o; }) ? o : "fecha_desc";
  }

  function ordenar(lista, orden) {
    var l = lista.slice();
    function fecha(f) { return MR.claveFecha(MR.ultimaFecha(f)); }   /* si se ha repetido, cuenta la última vez */
    function nota(f) { var n = MR.notaDe(f); return n === null || n === undefined ? -1 : n; }
    if (orden === "titulo") l.sort(function (a, b) { return MR.comparar(a.titulo, b.titulo); });
    else if (orden === "nota_desc") l.sort(function (a, b) { return nota(b) - nota(a) || fecha(b).localeCompare(fecha(a)); });
    else if (orden === "nota_asc") l.sort(function (a, b) {
      var na = nota(a), nb = nota(b);
      if ((na < 0) !== (nb < 0)) return na < 0 ? 1 : -1;
      return na - nb || fecha(b).localeCompare(fecha(a));
    });
    else if (orden === "fecha_asc") l.sort(function (a, b) {
      var fa = fecha(a), fb = fecha(b);
      if (!fa !== !fb) return fa ? -1 : 1;
      return fa.localeCompare(fb) || (a.creado || 0) - (b.creado || 0);
    });
    else l.sort(function (a, b) { return fecha(b).localeCompare(fecha(a)) || (b.creado || 0) - (a.creado || 0); });
    return l;
  }

  /* Elegir varias fichas de una lista. elegidas: null, o { id: true }. Es una capa más: con «atrás» o Escape se deja de
     elegir; y también al cambiar de lista (de). */
  function usarVarias(de) {
    var est = useState(null), elegidas = est[0], poner = est[1], eligiendo = !!elegidas;
    function salir() { poner(null); }
    useEffect(function () { return salir; }, [de]);
    useEffect(function () { if (eligiendo) return MR.capas.poner({ cerrar: salir, el: null }); }, [eligiendo]);
    return {
      elegidas: elegidas, poner: poner, salir: salir,
      alternar: function (id) { poner(function (e) { if (!e) return e; var n = Object.assign({}, e); if (n[id]) delete n[id]; else n[id] = true; return n; }); },
      boton: html`<button type="button" class="enlace" data-accion="elegir" onClick=${function () { poner({}); }}>${t("Elegir varias")}</button>`,
      marca: function (id) { return html`<span class="marca-elegir">${elegidas[id] && html`<${Icono} n="hecho" t=${16} />`}</span>`; }
    };
  }
  /* Las etiquetas de unas fichas, sin repetir y con cuántas la llevan: [{ clave, texto, n }], por orden alfabético. */
  function etiquetasDe(fichas) {
    var m = new Map();
    fichas.forEach(function (f) { (f.etiquetas || []).forEach(function (x) { var k = MR.normalizar(x), o = m.get(k); if (o) o.n++; else m.set(k, { clave: k, texto: x, n: 1 }); }); });
    return Array.from(m.values()).sort(function (a, b) { return MR.comparar(a.texto, b.texto); });
  }
  /* Lo que se puede hacer con las fichas elegidas. Solo cuentan las que se ven: si un filtro esconde una, no se toca. */
  function BarraVarias(p) {
    var e1 = useState(false), ocupado = e1[0], setOcupado = e1[1];
    var e2 = useState(null), texto = e2[0], setTexto = e2[1];   /* la etiqueta que se escribe (null: no se está poniendo) */
    var e3 = useState(false), conEstados = e3[0], setConEstados = e3[1];
    var campo = useRef(null), poniendo = texto !== null, elegidas = p.varias.elegidas, salir = p.varias.salir;
    var posibles = p.lista.filter(MR.entendida), suyas = posibles.filter(function (f) { return elegidas[f.id]; });
    var todasLasEtiquetas = useMemo(function () { return poniendo ? etiquetasDe(MR.store.activas()) : []; }, [poniendo]);
    var todas = suyas.length === posibles.length, nada = ocupado || !suyas.length;
    var yaFavoritas = suyas.length > 0 && suyas.every(function (f) { return f.favorito; });
    P.useLayoutEffect(function () { if (poniendo && campo.current) campo.current.focus(); }, [poniendo]);   /* antes de pintar: si no, lo primero que se escribe se pierde */

    /* cambiar(ficha) cambia la copia que recibe, o devuelve false si no hay nada que cambiar en ella */
    async function hacer(cambiar, aviso) {
      var antes = new Map(), nuevas = [];
      suyas.forEach(function (f) { var x = MR.clonar(f); if (cambiar(x) !== false) { antes.set(f.id, f); nuevas.push(x); } });
      if (!nuevas.length) { salir(); return; }
      setOcupado(true);
      var hechas;
      try { hechas = await MR.store.guardarVarias(nuevas); }
      catch (e) { hechas = (e && e.guardadas) || []; MR.avisarFallo(e); setOcupado(false); if (!hechas.length) return; }
      MR.avisar(aviso(hechas.length), { accion: { texto: t("Deshacer"), hacer: function () {
        /* solo las que nadie ha vuelto a tocar desde entonces */
        var vuelta = hechas.filter(function (d) { var a = MR.store.ficha(d.id); return a && a.modificado === d.modificado; }).map(function (d) { return antes.get(d.id); });
        MR.store.guardarVarias(vuelta).catch(MR.avisarFallo);
      } } });
      salir();
    }
    function cambiadas(n) { return MR.plural(n, "ficha cambiada", "fichas cambiadas"); }
    function favoritas() { hacer(function (x) { if (!!x.favorito === !yaFavoritas) return false; x.favorito = !yaFavoritas; }, cambiadas); }
    function aPapelera() { var ahora = Date.now(); hacer(function (x) { x.borrado = ahora; }, function (n) { return MR.plural(n, "ficha enviada a la papelera", "fichas enviadas a la papelera"); }); }
    /* Estados que cambian algo y valen para todas las elegidas sin borrarles nada: «pendiente» quitaría notas y fechas, y volver a
       «en curso», la fecha de fin. No se pone la de hoy: serían muchas fichas acabadas el mismo día, y no es verdad. */
    var categorias = Array.from(new Set(suyas.map(function (f) { return f.categoria; })));
    var estados = Object.keys(MR.ESTADOS).filter(function (e) {
      return e !== "pendiente" && !suyas.every(function (f) { return f.estado === e; }) && categorias.every(function (c) { return MR.cat(c).estados.indexOf(e) >= 0; })
        && ((e !== "en_curso" && e !== "al_dia") || !suyas.some(function (f) { return f.fin; }));
    });
    function nombreDe(e) { return categorias.length === 1 ? MR.nombreEstado(categorias[0], e) : t(MR.ESTADOS[e].nombre); }
    function ponerEstado(e) {
      hacer(function (x) { if (x.estado === e) return false; x.estado = e; Object.assign(x, MR.prepararFicha(x)); }, cambiadas);
    }
    function etiquetar(e) {
      e.preventDefault();
      var nueva = (texto || "").trim();
      if (!nueva || nada) return;
      /* si ya existe con otras mayúsculas o acentos, se usa la que hay */
      var igual = todasLasEtiquetas.find(function (x) { return x.clave === MR.normalizar(nueva); });
      if (igual) nueva = igual.texto;
      hacer(function (x) {
        if ((x.etiquetas || []).some(function (y) { return MR.normalizar(y) === MR.normalizar(nueva); })) return false;
        x.etiquetas = (x.etiquetas || []).concat([nueva]);
      }, cambiadas);
    }
    function quitarEtiqueta(clave) {
      hacer(function (x) {
        var quedan = (x.etiquetas || []).filter(function (y) { return MR.normalizar(y) !== clave; });
        if (quedan.length === (x.etiquetas || []).length) return false;
        x.etiquetas = quedan;
      }, cambiadas);
    }
    var puestas = poniendo ? etiquetasDe(suyas) : [];
    return html`<section class="barra-varias" aria-label=${t("Fichas elegidas")} data-varias="1">
      <div class="varias-cab">
        <b aria-live="polite">${MR.plural(suyas.length, "elegida", "elegidas")}</b>
        <button type="button" class="enlace" data-accion="elegir-todas" onClick=${function () { var n = {}; if (!todas) posibles.forEach(function (f) { n[f.id] = true; }); p.varias.poner(n); }}>${todas ? t("Ninguna") : t("Todas")}</button>
        <button type="button" class="boton-icono" data-accion="dejar" aria-label=${t("Dejar de elegir")} onClick=${salir}><${Icono} n="cerrar" /></button>
      </div>
      ${puestas.length > 0 && html`<div class="varias-puestas" role="group" aria-label=${t("Quitar una etiqueta")}>${puestas.map(function (x) {
        return html`<button type="button" class="opcion" key=${x.clave} data-quitar=${x.texto} disabled=${ocupado} aria-label=${t("Quitar {cosa}", { cosa: x.texto }) + ", " + MR.plural(x.n, "ficha", "fichas")} onClick=${function () { quitarEtiqueta(x.clave); }}>${x.texto}<${Icono} n="cerrar" t=${14} /></button>`;
      })}</div>`}
      ${conEstados && suyas.length > 0 ? html`<div class="varias-estados" role="group" aria-label=${t("Estado")}>
        ${estados.map(function (e) { return html`<button type="button" class="opcion" key=${e} data-poner-estado=${e} disabled=${ocupado} onClick=${function () { ponerEstado(e); }}><${Icono} n=${MR.ESTADOS[e].icono} t=${15} />${nombreDe(e)}</button>`; })}
        <button type="button" class="boton-icono" aria-label=${t("Cancelar")} onClick=${function () { setConEstados(false); }}><${Icono} n="atras" /></button>
        <p class="ayuda">${t("La fecha no se toca: si quieres, ponla en cada ficha.")}</p>
      </div>` : !poniendo ? html`<div class="acciones varias-acciones">
        <button type="button" class="boton secundario pequeno" data-accion="varias-estado" disabled=${nada || !estados.length} onClick=${function () { setConEstados(true); }}><${Icono} n="hecho" t=${15} />${t("Estado")}</button>
        <button type="button" class="boton secundario pequeno" data-accion="varias-favorito" disabled=${nada} onClick=${favoritas}><${Icono} n="estrella" t=${15} />${yaFavoritas ? t("Quitar") : t("Favorito")}</button>
        <button type="button" class="boton secundario pequeno" data-accion="varias-etiqueta" disabled=${nada} onClick=${function () { setTexto(""); }}><${Icono} n="etiqueta" t=${15} />${t("Etiqueta")}</button>
        <button type="button" class="boton secundario pequeno" data-accion="varias-papelera" disabled=${nada} onClick=${aPapelera}><${Icono} n="papelera" t=${15} />${t("Papelera")}</button>
      </div>` : html`<form class="acciones" onSubmit=${etiquetar}>
        <input class="entrada" ref=${campo} list="varias-etiquetas" maxlength="60" autocomplete="off" aria-label=${t("Etiqueta")} placeholder=${t("Etiqueta")} value=${texto} onInput=${function (e) { setTexto(e.target.value); }} />
        <datalist id="varias-etiquetas">${todasLasEtiquetas.map(function (x) { return html`<option key=${x.clave} value=${x.texto}></option>`; })}</datalist>
        <button type="submit" class="boton pequeno" data-accion="poner-etiqueta" disabled=${nada || !texto.trim()}>${t("Poner")}</button>
        <button type="button" class="boton-icono" aria-label=${t("Cancelar")} onClick=${function () { setTexto(null); }}><${Icono} n="atras" /></button>
      </form>`}
    </section>`;
  }

  /* ---------------- Los filtros propios de cada categoría (la plataforma, el género, el tipo de cocina…) ---------------- */
  function camposPropios(cat) { return cat ? (cat.filtros || [cat.faceta]).map(function (id) { return cat.campos.find(function (c) { return c.id === id; }); }) : []; }
  function conValor(fichas, campo, valor) {
    return !valor ? fichas : fichas.filter(function (f) { return MR.listaDe(f.det && f.det[campo.id]).some(function (v) { return MR.mismoTexto(v, valor); }); });
  }
  /* Los valores que llevan a alguna de estas fichas, primero los que más: [{ valor, n }]. El puesto sale siempre. */
  function valoresDe(fichas, campo, puesto) {
    var usados = new Map();
    fichas.forEach(function (f) {
      MR.listaDe(f.det && f.det[campo.id]).forEach(function (v) {
        var k = MR.normalizar(v), o = usados.get(k);
        if (o) o.n++; else usados.set(k, { valor: v, n: 1 });
      });
    });
    if (puesto && !usados.has(MR.normalizar(puesto))) usados.set(MR.normalizar(puesto), { valor: puesto, n: 0 });
    return Array.from(usados.values()).sort(function (a, b) { return b.n - a.n || MR.comparar(MR.tOp(a.valor), MR.tOp(b.valor)); });
  }
  function Faceta(p) {
    return html`<div class=${"faceta " + (p.clase || "")} role="group" aria-label=${t(p.campo.etiqueta)} data-faceta=${p.campo.id}>
      <span class="faceta-etq">${t(p.campo.etiqueta)}</span>
      <div class="faceta-ops">
        <button type="button" class="opcion" data-faceta-valor="" aria-pressed=${!p.puesto} onClick=${function () { p.poner(""); }}>${p.todas}</button>
        ${p.valores.map(function (o) {
          var puesta = !!p.puesto && MR.mismoTexto(o.valor, p.puesto);
          return html`<button type="button" class="opcion" key=${MR.normalizar(o.valor)} data-faceta-valor=${o.valor} aria-pressed=${puesta}
            onClick=${function () { p.poner(puesta ? "" : o.valor); }}>${MR.tOp(o.valor)} <span class="cuenta">${o.n}</span></button>`;
        })}
      </div>
    </div>`;
  }

  /* ---------------- Buscar ---------------- */
  /* Lo que encaja con lo buscado (q, normalizado) entre unas fichas: { halladas, cerca: Map(ficha → lo cerca que está),
     parecidas: true si nada coincide y es solo lo que más se parece }. */
  function buscarEn(fichas, q) {
    var palabras = q.split(/\s+/), r = fichas.filter(function (f) { return MR.encaja(f, palabras, true); });
    /* «verano 2025», «viajes de hace dos años»: lo de entonces, detrás de lo que se llame o lo diga así */
    var epoca = MR.epocaDe(palabras.join(" ")), deEntonces = [], casi = [];
    if (epoca && !(epoca.suelta && r.length)) {
      var resto = fichas.filter(function (f) { return MR.encaja(f, epoca.resto); });
      deEntonces = resto.filter(function (f) { return r.indexOf(f) < 0 && MR.esDeEpoca(f, epoca); });
      var justas = deEntonces.filter(function (f) { return MR.encaja(f, epoca.resto, true); });   /* «viajes» no es «El viaje de Chihiro» */
      if (justas.length) deEntonces = justas;
      r = r.concat(deEntonces);
      if (!r.length) casi = epoca.resto.length ? resto : [];   /* «zelda ayer», y fue anteayer */
    }
    /* «aquel japonés de Madrid», «pelis favoritas»: sin las palabras pequeñas, y con otro plural o género */
    if (!r.length && !epoca) { palabras = MR.sinPequenas(palabras); r = fichas.filter(function (f) { return MR.encaja(f, palabras); }); }
    /* «disney plus», «juegos de play 5»: lo que se ve o se juega ahí, aunque aquí se llame de otra manera */
    var conOtras = MR.conOpciones(palabras), deAhi = !conOtras ? [] : fichas.filter(function (f) { return r.indexOf(f) < 0 && MR.encaja(f, MR.sinPequenas(conOtras)); });
    r = r.concat(deAhi);
    /* Lo que solo sale dentro de una palabra de la opinión o de otro dato, si no hay nada mejor. */
    var cerca = new Map(r.map(function (f) { return [f, deAhi.indexOf(f) >= 0 ? 2 : deEntonces.indexOf(f) >= 0 || MR.encajaSinTexto(f, palabras) ? 3 : MR.cercania(f, palabras.join(" "))]; })), buenas = r.filter(function (f) { return cerca.get(f) < 4; });
    if (buenas.length) r = buenas;
    /* Si nada coincide, puede que haya una letra mal: se enseña lo que más se parece, y se dice. */
    var parecidas = r.length ? [] : epoca ? casi : fichas.filter(function (f) { return palabras.every(function (w) { return MR.seParece(f, w); }); });
    /* Y si tampoco, puede que sobre una palabra («zelda remake»): las fichas en que salen más de las largas. */
    if (!r.length && !epoca && !parecidas.length && palabras.length > 1) {
      var largas = palabras.filter(function (w) { return w.length >= 4; });
      var salen = fichas.map(function (f) { return largas.filter(function (w) { return MR.seParece(f, w); }).length; }), mas = Math.max.apply(null, [0].concat(salen));
      if (mas) parecidas = fichas.filter(function (f, i) { return salen[i] === mas; });
    }
    return { halladas: r.length ? r : parecidas, cerca: cerca, parecidas: parecidas.length > 0 };
  }
  /* Primero donde se está (unas, que son de todas); si ahí no hay nada, en todas: { …, fuera: true }.
     mas: las que hay además fuera de ahí, en otra lista o escondidas por un filtro. */
  function buscarDesde(unas, todas, q) {
    function hayBuenas(x) { return !x.parecidas && x.halladas.some(function (f) { return x.cerca.get(f) < 4; }); }
    var r = buscarEn(unas, q);
    if (unas.length === todas.length) return r;
    var o = buscarEn(todas, q);
    if (!hayBuenas(r) && (hayBuenas(o) || !r.halladas.length)) return Object.assign(o, { fuera: o.halladas.length > 0 });
    var aqui = new Set(r.halladas);
    r.mas = o.parecidas || r.parecidas ? 0 : o.halladas.filter(function (f) { return !aqui.has(f); }).length;
    return r;
  }
  /* «Voy por el capítulo 8 de The Bear», de algo que ya tienes: si con eso no sale nada, se busca por su título, y encima sale lo que se puede hacer.
     p: lo que recibe la vista; categoria: la de la lista. → { buscar(unas): lo que da buscarDesde, banda } */
  function usarBusqueda(p, categoria, q) {
    var d = useMemo(function () {
      var x = q ? MR.leerTitulo(p.busqueda, categoria || MR.local.leer("ultima-categoria", "videojuegos")) : null;
      if (!x || x.titulos.length > 1) return null;
      var n = MR.prepararFicha(MR.conLeido(MR.fichaNueva(x.ficha.categoria), x)), f = MR.laTuya(n);
      return f && { ficha: f, dicho: n, cambios: MR.cambiosCon(f, n, x), otraVez: MR.esOtraVez(f, n, x) };
    }, [p.fichas, p.busqueda, categoria]);
    return {
      buscar: function (unas) {
        var b = buscarDesde(unas, p.fichas, q);
        return d && (b.parecidas || !b.halladas.length) ? buscarDesde(unas, p.fichas, MR.normalizar(d.ficha.titulo).trim()) : b;
      },
      banda: d && (d.cambios.length > 0 || d.otraVez) && html`<${U.YaLaTienes} key=${d.ficha.id} ficha=${d.ficha} dicho=${d.dicho} cambios=${d.cambios} alGuardar=${function (f) { p.buscar(f.titulo); }} completar=${p.completar} repetir=${p.repetir} />`
    };
  }
  /* Delante, las que se llaman así: por eso se busca. */
  function porEncaje(lista, b) {
    var grupos = [[], [], [], [], []];
    lista.forEach(function (f) { grupos[b.cerca.get(f) || 0].push(f); });
    return [].concat.apply([], grupos);
  }
  /* El buscador de una lista (en el ordenador es el de la barra de arriba). */
  function Buscador(p) {
    return html`<label class="busqueda">
      <${Icono} n="buscar" t=${18} />
      <span class="solo-lector">${t("Buscar por título, etiqueta, persona, año…")}</span>
      <input type="search" id="buscar-lista" placeholder=${p.texto} value=${p.busqueda} onInput=${function (e) { p.buscar(e.target.value); }} />
      ${p.busqueda && html`<button type="button" aria-label=${t("Borrar búsqueda")} onClick=${function () { p.buscar(""); }}><${Icono} n="cerrar" t=${16} /></button>`}
    </label>`;
  }
  /* Lo que se busca y no está se puede apuntar ahí mismo. clase: "boton" o "enlace" */
  function anadirBuscada(busqueda, clase, hacer) {
    var texto = busqueda.trim();
    return html`<button type="button" class=${clase} data-accion="anadir-buscada" onClick=${function () { hacer(texto); }}>
      ${clase === "boton" && html`<${Icono} n="mas" t=${18} />`}${t("Añadir «{texto}»", { texto: texto.length > 30 ? texto.slice(0, 29) + "…" : texto })}</button>`;
  }
  /* Qué es lo que sale, si no es lo que se buscaba en esta lista: lo de las otras, o lo que más se parece. anadir: el enlace para apuntarlo */
  function avisoBusqueda(b, busqueda, anadir) {
    if (!b.parecidas && !b.fuera) return null;
    var texto = { texto: busqueda.trim() };
    return html`<div class="aviso-busqueda" data-parecidas=${b.parecidas ? "1" : undefined} data-fuera=${b.parecidas ? undefined : "1"}>
      <p class="ayuda" role="status">${b.parecidas ? t("Nada coincide con «{texto}».", texto) : t("Aquí no hay nada con «{texto}».", texto)}</p>${anadir}
      <h2>${b.parecidas ? t("Lo que más se parece") : t("En tus otras fichas")}</h2></div>`;
  }
  function nadaCoincide(texto, botones) { return html`<div class="vacio"><h3>${t("Nada coincide")}</h3><p>${texto}</p><div class="acciones">${botones}</div></div>`; }
  function nadaCon(busqueda, anadir, buscar) {
    return nadaCoincide(t("No tienes nada con «{texto}».", { texto: busqueda.trim() }),
      html`${anadir}<button type="button" class="boton secundario" onClick=${function () { buscar(""); }}>${t("Borrar búsqueda")}</button>`);
  }
  function enOtras(b, ver) {
    return b.mas > 0 && html`<button type="button" class="enlace en-otras" data-accion="en-otras" onClick=${ver}>${t("Ver también {n} en tus otras fichas", { n: b.mas })}</button>`;
  }

  /* Con miles de fichas, primero se pintan pocas (la lista sale enseguida) y, al bajar, las demás de 60 en 60.
     cuantas: las que hay. de: cuando cambia, se vuelve a empezar. */
  var DE_ENTRADA = 24;   /* llenan la primera pantalla, también en el ordenador */
  function usarTope(cuantas, de) {
    var est = useState(DE_ENTRADA), tope = est[0], setTope = est[1], centinela = useRef(null), quedan = cuantas - tope;
    useEffect(function () { setTope(DE_ENTRADA); }, de);
    useEffect(function () {
      var el = centinela.current;
      if (!el || !("IntersectionObserver" in window)) return;
      var obs = new IntersectionObserver(function (entradas) {
        if (entradas[0].isIntersecting) setTope(function (t) { return t + 60; });
      }, { root: document.getElementById("principal"), rootMargin: "600px" });
      obs.observe(el);
      return function () { obs.disconnect(); };
    }, [quedan > 0].concat(de));
    return { n: tope, empezar: function () { setTope(DE_ENTRADA); },
      mas: quedan > 0 && html`<div ref=${centinela}><button type="button" class="boton secundario" onClick=${function () { setTope(tope + 60); }}>${t("Mostrar más (quedan {n})", { n: quedan })}</button></div>` };
  }

  V.Fichas = function (p) {
    var cat = p.categoria ? MR.cat(p.categoria) : null;
    var e1 = useState(memoria.filtros), filtros = e1[0], setFiltrosE = e1[1];
    var e2 = useState({}), elegidos = e2[0], setElegidos = e2[1];   /* el orden: { ruta: el de esa lista, "": el de esta búsqueda } */
    var e3 = useState(function () { return MR.local.leer("vista", "rejilla"); }), vista = e3[0], setVistaE = e3[1];
    var e4 = useState(memoria.verFiltros), verFiltros = e4[0], setVerFiltrosE = e4[1];

    function setFiltros(c) { var n = Object.assign({}, filtros, c); memoria.filtros = n; setFiltrosE(n); tope.empezar(); }
    var ruta = cat ? cat.ruta : "fichas";
    var grupo = filtros.grupo && filtros.grupo.ruta === ruta ? filtros.grupo : null;
    /* Al buscar va delante lo que mejor encaja, aunque la lista tenga otro orden; el que se elija ahí se olvida al borrar la búsqueda. */
    var q = MR.normalizar(p.busqueda).trim();
    var orden = grupo && grupo.orden || (q ? elegidos[""] || "encaje" : elegidos[ruta] || ordenDe(ruta));
    useEffect(function () { if (!q && elegidos[""]) ponerOrden("", ""); }, [!q]);
    useEffect(function () {
      return function () { if (memoria.filtros.grupo && memoria.filtros.grupo.ruta === ruta) { memoria.filtros = Object.assign({}, memoria.filtros, { grupo: null }); setFiltrosE(memoria.filtros); } };
    }, [ruta]);
    var varias = usarVarias(ruta), elegidas = varias.elegidas, eligiendo = !!elegidas, dejarDeElegir = varias.salir, alternar = varias.alternar;

    function ponerOrden(donde, o) { var n = Object.assign({}, elegidos); n[donde] = o; setElegidos(n); }
    function setOrden(o) {
      if (grupo && grupo.orden) return setFiltros({ grupo: Object.assign({}, grupo, { orden: o }) });   /* (el suyo se olvida con él) */
      if (!q) MR.local.guardar("orden-" + ruta, o);
      ponerOrden(q ? "" : ruta, o); tope.empezar();
    }
    var ordenes = q && !(grupo && grupo.orden) ? [["encaje", "Más relevantes"]].concat(ORDENES) : ORDENES;
    /* El mapa solo existe donde hay puntos (los sitios de comer): se recuerda aparte, y las demás listas siguen como estaban. */
    /* (MR.mapa.alAbrir: se viene a ver el mapa, aunque la lista no se deje así) */
    var e6 = useState(function () { var ya = MR.mapa.alAbrir; MR.mapa.alAbrir = false; return ya || MR.local.leer("vista-mapa", false) === true; }), quiereMapa = e6[0], setQuiereMapa = e6[1];
    var tieneMapa = !!cat && cat.campos.some(function (c) { return c.tipo === "punto"; });
    function ponerMapa(si) { if (si !== quiereMapa) { MR.local.guardar("vista-mapa", si); setQuiereMapa(si); } }
    function setVista(v) { MR.local.guardar("vista", v); setVistaE(v); if (tieneMapa) ponerMapa(false); }
    function setVerFiltros(v) { memoria.verFiltros = v; setVerFiltrosE(v); }

    var todas = p.fichas;
    var cuentas = useMemo(function () { return contar(todas); }, [todas]);
    var base = useMemo(function () { return cat ? todas.filter(function (f) { return f.categoria === cat.id; }) : todas; }, [todas, p.categoria]);
    /* Los filtros propios de la categoría (el tipo de cocina en los sitios de comer): solo cuentan dentro de ella. */
    var campos = useMemo(function () { return camposPropios(cat); }, [p.categoria]), aLaVista = !!cat && !!cat.faceta;
    var propios = cat && filtros.propiosDe === cat.id ? filtros.propios : FILTROS_VACIOS.propios, puestosPropios = campos.filter(function (c) { return propios[c.id]; });
    /* (si todos los juegos son de PC, elegir la plataforma no serviría de nada: ese filtro no sale) */
    var sirven = useMemo(function () { return campos.filter(function (c) { return valoresDe(base, c).some(function (o) { return o.n < base.length; }); }); }, [base, campos]);
    function propiosCon(id, v) { var x = Object.assign({}, propios); if (v) x[id] = v; else delete x[id]; return { propios: x, propiosDe: cat.id }; }

    var opciones = useMemo(function () {
      var anios = new Set(), etiquetas = new Map(), personas = new Map(), estados = new Set();
      base.forEach(function (f) {
        MR.fechasDe(f).forEach(function (x) { anios.add(MR.anioDe(x)); });   /* también los años en que se repitió */
        (f.etiquetas || []).forEach(function (t) { etiquetas.set(MR.normalizar(t), t); });
        (f.con || []).forEach(function (t) { personas.set(MR.normalizar(t), t); });
        estados.add(f.estado);
      });
      function al(m) { return Array.from(m.values()).sort(MR.comparar); }
      return {
        anios: Array.from(anios).sort().reverse(), etiquetas: al(etiquetas), personas: al(personas),
        estados: Object.keys(MR.ESTADOS).filter(function (e) { return estados.has(e); })
      };
    }, [base]);

    var dicho = usarBusqueda(p, p.categoria, q);
    var activos = ["estado", "notaMin", "anio", "etiqueta", "persona"].filter(function (k) { return filtros[k] !== ""; }).length + (filtros.favoritos ? 1 : 0) + puestosPropios.length;
    var encontradas = useMemo(function () {
      var filtradas = base.filter(function (f) {
        if (grupo && !grupo.ids[f.id]) return false;
        if (filtros.estado && f.estado !== filtros.estado) return false;
        if (filtros.favoritos && !f.favorito) return false;
        if (filtros.notaMin === "sin") { if (!MR.sinValorar(f)) return false; }
        else if (filtros.notaMin !== "" && !(MR.notaDe(f) !== null && MR.notaDe(f) >= +filtros.notaMin)) return false;
        if (filtros.anio && !MR.fechasDe(f).some(function (x) { return MR.anioDe(x) === filtros.anio; })) return false;
        if (filtros.etiqueta && !(f.etiquetas || []).some(function (t) { return MR.normalizar(t) === MR.normalizar(filtros.etiqueta); })) return false;
        if (filtros.persona && !(f.con || []).some(function (t) { return MR.normalizar(t) === MR.normalizar(filtros.persona); })) return false;
        return true;
      });
      /* (los propios, después: los valores de cada uno se cuentan con la búsqueda y los demás filtros puestos) */
      function conPropios(l, menos) { return campos.reduce(function (r, c) { return c === menos ? r : conValor(r, c, propios[c.id]); }, l); }
      function valores(l) { var r = {}; campos.forEach(function (c) { r[c.id] = valoresDe(conPropios(l, c), c, propios[c.id]); }); return r; }
      if (!q) return { lista: ordenar(conPropios(filtradas), orden), valores: valores(filtradas) };
      var b = dicho.buscar(filtradas), aqui = b.fuera ? [] : conPropios(b.halladas), fuera = b.halladas.length > 0 && !aqui.length;
      var salida = ordenar(fuera ? b.halladas : aqui, orden);
      return { lista: orden === "encaje" ? porEncaje(salida, b) : salida, parecidas: b.parecidas, fuera: fuera,
        mas: fuera ? 0 : (b.mas || 0) + b.halladas.length - aqui.length, valores: valores(b.fuera ? [] : b.halladas) };
    }, [base, todas, filtros, campos, orden, q]);
    var lista = encontradas.lista, aproximada = !!(encontradas.parecidas || encontradas.fuera), deUna = !!cat && !encontradas.fuera;   /* (deUna: todas las que salen son de esta categoría) */
    var enMapa = tieneMapa && quiereMapa && !encontradas.fuera;
    useEffect(function () { if (enMapa) dejarDeElegir(); }, [enMapa]);
    var sinFoto = useMemo(function () { return MR.completar.sinPortada(lista); }, [lista]);
    var conOrden = lista.length > 1 && !aproximada && !enMapa, conPortadas = MR.store.estado.enLinea && sinFoto.length > 0 && !aproximada && !enMapa && !eligiendo;

    /* los que solo salen si hay algo que elegir */
    var losPropios = campos.filter(function (c) { return propios[c.id] || (sirven.indexOf(c) >= 0 && (!aLaVista || encontradas.valores[c.id].length > 0)); }), conEtiqueta = opciones.etiquetas.length > 0 || !!filtros.etiqueta, conPersona = opciones.personas.length > 0 || !!filtros.persona;
    /* [clave, cómo se dice, lo que lo quita] (el que ya se ve encendido encima de la lista no se repite) */
    var puestos = [
      filtros.favoritos && ["favoritos", t("Favoritos"), { favoritos: false }],
      filtros.estado && ["estado", cat ? MR.nombreEstado(cat.id, filtros.estado) : t(MR.ESTADOS[filtros.estado].nombre), { estado: "" }],
      filtros.notaMin && ["notaMin", filtros.notaMin === "sin" ? t("Sin nota") : t("Nota") + ": " + (filtros.notaMin === "10" ? "10" : t("{n} o más", { n: filtros.notaMin })), { notaMin: "" }],
      filtros.anio && ["anio", filtros.anio, { anio: "" }],
      filtros.etiqueta && ["etiqueta", t("Etiqueta") + ": " + filtros.etiqueta, { etiqueta: "" }],
      filtros.persona && ["persona", t("Con quién") + ": " + filtros.persona, { persona: "" }]
    ].concat(aLaVista ? [] : puestosPropios.map(function (c) { return [c.id, MR.tOp(propios[c.id]), propiosCon(c.id, "")]; })).filter(Boolean);

    function anadirla(clase) { return anadirBuscada(p.busqueda, clase, function (texto) { p.anadir(cat ? cat.id : null, null, texto); }); }

    var tope = usarTope(enMapa ? 0 : lista.length, [p.categoria, q, vista]), visibles = lista.slice(0, tope.n);
    function abrir(id) { p.abrir(id, lista.map(function (f) { return f.id; })); }
    var titulo = cat ? t(cat.nombre) : t("Todas las fichas");
    var cosa = cat ? MR.minus(t(cat.singular)) : "";

    return html`<div class="pagina de-lista">
      <div class="cabecera-pagina">
        <div><h1 class="titulo-pagina">${titulo}</h1></div>
        ${cat && html`<button type="button" class="boton solo-ancho" onClick=${function () { p.anadir(cat.id); }}><${Icono} n="mas" t=${18} />${t("Añadir {cosa}", { cosa: cosa })}</button>`}
      </div>

      <!-- (en pantalla ancha ya están en la barra lateral) -->
      ${todas.length > 0 && html`<div class="solo-movil"><${U.Categorias} cats=${MR.CATEGORIAS.filter(function (c) { return cuentas[c.id] || c === cat; })} cuentas=${cuentas} total=${todas.length} elegidas=${cat ? [cat.id] : []}
        elegir=${function (id) { p.ir(id ? MR.cat(id).ruta : "fichas"); }} /></div>`}

      <div class="seccion">
        ${todas.length > 0 && html`<div class="herramientas">
          <${Buscador} texto=${t("Buscar fichas")} busqueda=${p.busqueda} buscar=${p.buscar} />
          <button type="button" class="boton secundario pequeno" data-filtros="1" aria-label=${t("Filtros") + (activos ? " (" + activos + ")" : "")} aria-expanded=${verFiltros} onClick=${function () { setVerFiltros(!verFiltros); }}>
            <${Icono} n="filtros" t=${16} /><span class="solo-ancho">${t("Filtros")}</span>${activos ? " (" + activos + ")" : ""}</button>
          ${base.length > 0 && html`<div class=${"cuenta-lista" + (lista.length && !aproximada ? (!conOrden && !conPortadas && lista.length === base.length ? " solo-ancho" : "") : " solo-lector")}><p class=${"ayuda" + (lista.length === base.length ? " repetida" : "")} aria-live="polite">${MR.plural(lista.length, "ficha", "fichas")}${lista.length !== base.length ? " " + t("de {n}", { n: base.length }) : ""}</p>
            ${conOrden && html`<label class="orden"><span class="solo-lector">${t("Orden")}</span><${Icono} n="orden" t=${15} /><span aria-hidden="true">${t(ordenes.find(function (o) { return o[0] === orden; })[1])}</span>
              <select id="fl-orden" value=${orden} onChange=${function (e) { setOrden(e.target.value); }}>
                ${ordenes.map(function (o) { return html`<option key=${o[0]} value=${o[0]}>${t(o[1])}</option>`; })}</select></label>`}
            ${conOrden && !eligiendo && varias.boton}
            ${conPortadas && html`<${U.Faltan} fichas=${sinFoto} ver=${p.verFaltan} />`}</div>`}
          <div class="conmutador" role="group" aria-label=${t("Forma de ver la lista")}>
            <button type="button" data-vista="rejilla" aria-pressed=${!enMapa && vista === "rejilla"} aria-label=${t("Portadas")} onClick=${function () { setVista("rejilla"); }}><${Icono} n="rejilla" t=${17} /></button>
            <button type="button" data-vista="tabla" aria-pressed=${!enMapa && vista === "tabla"} aria-label=${t("Tabla compacta")} onClick=${function () { setVista("tabla"); }}><${Icono} n="lista" t=${17} /></button>
            ${tieneMapa && html`<button type="button" data-vista="mapa" aria-pressed=${enMapa} aria-label=${t("Mapa")} onClick=${function () { ponerMapa(true); }}><${Icono} n="lugar" t=${17} /></button>`}
          </div>
        </div>`}

        <!-- (en el móvil, con el mapa, sale con los demás filtros: si no, el mapa queda debajo de la pantalla) -->
        ${aLaVista && losPropios.map(function (c) { return html`<${Faceta} key=${c.id} campo=${c} valores=${encontradas.valores[c.id]} puesto=${propios[c.id]} poner=${function (v) { setFiltros(propiosCon(c.id, v)); }} todas=${t("Todas")} clase=${enMapa && !verFiltros && !puestosPropios.length ? "solo-ancho" : ""} />`; })}

        ${verFiltros && html`<div class="filtros" data-cuantos=${4 + (aLaVista ? 0 : losPropios.length) + (conEtiqueta ? 1 : 0) + (conPersona ? 1 : 0)}>
          <div class=${"campo estado" + (filtros.estado ? " puesto" : "")}><label class="solo-lector" for="fl-estado">${t("Estado")}</label>
            <select id="fl-estado" value=${filtros.estado} onChange=${function (e) { setFiltros({ estado: e.target.value }); }}>
              <option value="">${t("Estado")}</option>
              ${opciones.estados.map(function (e) { return html`<option key=${e} value=${e}>${cat ? MR.nombreEstado(cat.id, e) : t(MR.ESTADOS[e].nombre)}</option>`; })}</select></div>
          <div class=${"campo" + (filtros.notaMin ? " puesto" : "")}><label class="solo-lector" for="fl-nota">${t("Nota mínima")}</label>
            <select id="fl-nota" value=${filtros.notaMin} onChange=${function (e) { setFiltros({ notaMin: e.target.value }); }}>
              <option value="">${t("Nota")}</option>
              ${[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map(function (n) { return html`<option key=${n} value=${String(n)}>${n === 10 ? "10" : t("{n} o más", { n: n })}</option>`; })}
              <option value="sin">${t("Sin nota")}</option></select></div>
          <div class=${"campo" + (filtros.anio ? " puesto" : "")}><label class="solo-lector" for="fl-anio">${t("Año")}</label>
            <select id="fl-anio" value=${filtros.anio} onChange=${function (e) { setFiltros({ anio: e.target.value }); }}>
              <option value="">${t("Año")}</option>
              ${opciones.anios.map(function (a) { return html`<option key=${a} value=${a}>${a}</option>`; })}</select></div>
          ${!aLaVista && losPropios.map(function (c) { return html`<div class=${"campo medio propio" + (propios[c.id] ? " puesto" : "")} key=${c.id}><label class="solo-lector" for=${"fl-" + c.id}>${t(c.etiqueta)}</label>
            <select id=${"fl-" + c.id} value=${propios[c.id] || ""} onChange=${function (e) { setFiltros(propiosCon(c.id, e.target.value)); }}>
              <option value="">${t(c.etiqueta)}</option>
              ${encontradas.valores[c.id].map(function (o) { return html`<option key=${o.valor} value=${o.valor}>${MR.tOp(o.valor) + " (" + o.n + ")"}</option>`; })}</select></div>`; })}
          ${conEtiqueta && html`<div class=${"campo medio etiqueta" + (filtros.etiqueta ? " puesto" : "")}><label class="solo-lector" for="fl-etiqueta">${t("Etiqueta")}</label>
            <select id="fl-etiqueta" value=${filtros.etiqueta} onChange=${function (e) { setFiltros({ etiqueta: e.target.value }); }}>
              <option value="">${t("Etiqueta")}</option>
              ${opciones.etiquetas.map(function (a) { return html`<option key=${a} value=${a}>${a}</option>`; })}</select></div>`}
          ${conPersona && html`<div class=${"campo medio persona" + (filtros.persona ? " puesto" : "")}><label class="solo-lector" for="fl-persona">${t("Con quién")}</label>
            <select id="fl-persona" value=${filtros.persona} onChange=${function (e) { setFiltros({ persona: e.target.value }); }}>
              <option value="">${t("Con quién")}</option>
              ${opciones.personas.map(function (a) { return html`<option key=${a} value=${a}>${a}</option>`; })}</select></div>`}
          <button type="button" class="opcion medio" aria-pressed=${filtros.favoritos} onClick=${function () { setFiltros({ favoritos: !filtros.favoritos }); }}><${Icono} n="estrella" t=${15} />${t("Favoritos")}</button>
          ${activos > 0 && html`<button type="button" class="enlace" onClick=${function () { setFiltros(FILTROS_VACIOS); }}>${t("Quitar los filtros")}</button>`}
        </div>`}

        ${grupo && html`<div class="banda" data-grupo="1"><p>${grupo.titulo || t("Del resumen: {cuales}", { cuales: grupo.texto })}</p>
          <button type="button" class="boton secundario pequeno" data-accion="quitar-grupo" onClick=${function () { setFiltros({ grupo: null }); }}>${t("Ver todas")}</button></div>`}

        <!-- con los filtros plegados, cuáles hay puestos; tocar uno lo quita -->
        ${!verFiltros && puestos.length > 0 && html`<div class="filtros-puestos" data-filtro-puesto="1">
          ${puestos.map(function (x) { return html`<button type="button" class="opcion" key=${x[0]} data-quitar-filtro=${x[0]} aria-label=${t("Quitar {cosa}", { cosa: x[1] })} onClick=${function () { setFiltros(x[2]); }}>${x[1]}<${Icono} n="cerrar" t=${14} /></button>`; })}
          ${puestos.length > 1 && html`<button type="button" class="enlace" data-accion="quitar-filtro" onClick=${function () { setFiltros(FILTROS_VACIOS); }}>${t("Quitar los filtros")}</button>`}</div>`}

        ${dicho.banda}
        ${avisoBusqueda(encontradas, p.busqueda, anadirla("enlace"))}

        ${lista.length === 0 && (q ? nadaCon(p.busqueda, anadirla("boton"), p.buscar) : base.length === 0
          ? html`<${Vacio} titulo=${cat ? t("Sin {cosas} todavía", { cosas: MR.minus(t(cat.nombre)) }) : t("Aún no hay fichas")} anadir=${function () { p.anadir(cat ? cat.id : null); }}
              boton=${cat ? t("Añadir {cosa}", { cosa: cosa }) : t("Añadir una ficha")} conEjemplos=${todas.length === 0 && !p.provisional}
              texto=${cat ? t("Aquí aparecerá cada {cosa} que apuntes.", { cosa: cosa })
                : t("Aquí aparecerá todo lo que apuntes.")} traer=${cat && html`<${U.Traer} ver=${p.verTraer} categoria=${cat.id} />`} />`
          : nadaCoincide(t("Ninguna ficha cumple los filtros que has puesto."), html`<button type="button" class="boton secundario" onClick=${function () { setFiltros(FILTROS_VACIOS); }}>${t("Quitar los filtros")}</button>`))}

        ${lista.length > 0 && enMapa && html`<${U.MapaSitios} fichas=${lista} categoria=${cat.id} abrir=${abrir} verFaltan=${p.verFaltan} />`}

        ${lista.length > 0 && !enMapa && vista === "rejilla" && html`<div class="rejilla">
          ${visibles.map(function (f) { return html`<${U.Tarjeta} key=${f.id} ficha=${f} sinCategoria=${deUna} abrir=${eligiendo ? alternar : abrir} elegida=${eligiendo ? !!elegidas[f.id] : undefined} />`; })}
        </div>`}

        ${lista.length > 0 && !enMapa && vista === "tabla" && html`<div class="tabla-caja"><table class=${"tabla" + (deUna ? " con-portadas" : "")}>
          <thead><tr><th>${t("Título")}</th><th>${t("Estado")}</th><th class="der">${t("Nota")}</th><th class="der">${t("Fecha")}</th></tr></thead>
          <tbody>
            ${visibles.map(function (f) {
              var esta = eligiendo && !!elegidas[f.id], vale = !eligiendo || MR.entendida(f);
              function tocar(e) { e.stopPropagation(); if (vale) (eligiendo ? alternar : abrir)(f.id); }
              return html`<tr key=${f.id} data-de=${f.estado} class=${esta ? "elegida" : ""} onClick=${tocar}>
                <td class="t-titulo"><button type="button" onClick=${tocar} disabled=${!vale} aria-pressed=${eligiendo ? esta : undefined}>
                  ${eligiendo && varias.marca(f.id)}${deUna ? html`<span class="lt-mini" aria-hidden="true"><${U.Portada} ficha=${f} sinRotulo=${true} /></span>` : html`<${U.Sello} categoria=${f.categoria} />`}${f.titulo}${f.favorito && html`<${Icono} n="estrella" t=${14} />`}</button></td>
                <td class="t-estado"><${U.Estado} ficha=${f} />${MR.enMarcha(f.estado) && MR.progreso(f) && MR.progreso(f).n !== null && html` <span class="ayuda" data-voy="1">${MR.textoProgreso(MR.progreso(f), true)}</span>`}</td>
                <td class="der t-nota"><${U.Nota} ficha=${f} /></td>
                <td class="der t-fecha">${MR.vecesDe(f).length ? MR.fmtFecha(MR.ultimaFecha(f)) : MR.textoFechas(f)}</td>
              </tr>`;
            })}
          </tbody>
        </table></div>`}

        ${tope.mas}
        ${enOtras(encontradas, function () { setFiltros(FILTROS_VACIOS); p.ir("fichas"); })}
      </div>
      ${eligiendo && html`<${BarraVarias} lista=${lista} varias=${varias} />`}
    </div>`;
  };

  /* ---------------- Ficha abierta ---------------- */
  function nombrePrioridad(id) {
    var x = MR.PRIORIDADES.find(function (y) { return y.id === id; });
    return x ? x.nombre : id;
  }

  /* Por dónde vas (capítulo, página, horas… y, en las series, la temporada), con botones para sumar o restar uno
     sin abrir el formulario. p: ficha, progreso (lo que devuelve MR.progreso), fin (el botón de darlo por terminado, si toca) */
  function Progreso(p) {
    var pr = p.progreso, conTemporada = !!pr.campo.temporada;
    var e1 = useState(null), tecleado = e1[0], setTecleado = e1[1];   /* { cual: "n" | "t", texto }: lo que se escribe y aún no se ha guardado */
    var e2 = useState(0), repintar = e2[1];
    var ultimo = useRef(p); ultimo.current = p;
    var vivo = useRef(true);
    useEffect(function () { return function () { vivo.current = false; }; }, []);
    /* A dónde se va. Mientras hay guardados en camino manda lo último que pulsaste (si no, al pulsar varias veces
       seguidas el número bailaría con cada respuesta); cuando acaban, manda lo guardado. */
    var meta = useRef({ n: pr.n, t: pr.t }), enCamino = useRef(0);
    if (enCamino.current === 0) meta.current = { n: pr.n, t: pr.t };

    function guardar(cambio) {
      var nuevo = Object.assign({}, meta.current, cambio);
      if (nuevo.n === null && nuevo.t !== null) nuevo.n = 1;   /* una temporada empieza por su primer capítulo */
      meta.current = nuevo; enCamino.current++;
      MR.store.guardar(MR.conProgreso(ultimo.current.ficha, nuevo))
        .catch(MR.avisarFallo)
        .then(function () { enCamino.current--; if (vivo.current) repintar(Date.now()); });
    }
    /* si aún no hay nada apuntado pero se sabe cuántas temporadas has visto, toca la siguiente */
    var vistas = conTemporada && pr.n === null && pr.t === null ? Number((p.ficha.det || {}).temporadas) : 0;
    var toca = vistas >= 1 ? Math.min(999, Math.floor(vistas) + 1) : null;
    function paso(d) {
      setTecleado(null);
      var cambio = { n: MR.pasoProgreso(pr, meta.current.n, d) };
      if (toca && meta.current.n === null && meta.current.t === null) cambio.t = toca;
      guardar(cambio);
    }
    /* Temporada siguiente: se empieza por su primer capítulo. Al volver atrás (una corrección) el capítulo no se toca. */
    function pasoTemporada(d) {
      setTecleado(null);
      var te = meta.current.t;
      if (d > 0) guardar(te === null ? { t: meta.current.n === null && toca || 1 } : { t: Math.min(999, te + 1), n: 1 });
      else if (te !== null && te > 1) guardar({ t: te - 1 });
    }
    function leer(texto, cual) {
      if (pr.llano) return MR.progresoLimpio(pr.campo, texto);
      var v = MR.progresoLimpio(pr.campo, cual === "t" ? { n: 1, u: pr.u, t: texto } : { n: texto, u: pr.u });
      return !v ? null : cual === "t" ? (v.t === undefined ? null : v.t) : v.n;
    }
    function terminarDeEscribir(cual) {
      if (!tecleado || tecleado.cual !== cual) return;
      var txt = tecleado.texto.trim();
      setTecleado(null);
      var cambio = {};
      if (txt === "") { if (meta.current[cual] === null) return; cambio[cual] = null; if (cual === "n") cambio.t = null; }
      else { var v = leer(txt, cual); if (v === null || v === meta.current[cual]) return; cambio[cual] = v; }
      if (cual === "n" && cambio.n && toca && meta.current.t === null) cambio.t = toca;
      guardar(cambio);
    }
    function valorDe(cual) {
      if (tecleado && tecleado.cual === cual) return tecleado.texto;
      return meta.current[cual] === null ? "" : String(meta.current[cual]);
    }
    function entrada(cual, id, nombre) {
      return html`<label class="progreso-numero">
        <span class=${pr.campo.progreso ? "solo-lector" : ""}>${nombre}</span>   <!-- (las horas ya las dice el rótulo de arriba) -->
        <input class="entrada" id=${id} type="number" inputmode=${cual === "t" ? "numeric" : "decimal"} min="0" step="any" value=${valorDe(cual)} placeholder=${cual === "t" && toca ? String(toca) : "–"}
          onInput=${function (e) { setTecleado({ cual: cual, texto: e.target.value }); }} onChange=${function () { terminarDeEscribir(cual); }}
          onKeyDown=${function (e) { if (e.key === "Enter") { e.preventDefault(); e.target.blur(); } }} />
      </label>`;
    }
    var n = meta.current.n, te = meta.current.t;
    var lleno = pr.total !== null && n !== null ? Math.max(0, Math.min(100, n / pr.total * 100)) : null;
    var alTope = !!pr.unidad.tope && n !== null && n >= pr.unidad.tope;
    return html`<div class="bloque" data-bloque="progreso"><h4>${t(pr.campo.etiqueta)}</h4>
      <div class="progreso">
        ${conTemporada && html`<div class="progreso-grupo" data-grupo="temporada">
          <button type="button" class="paso" data-accion="menos-temporada" aria-label=${t("Una temporada menos")} disabled=${te === null || te <= 1} onClick=${function () { pasoTemporada(-1); }}><${Icono} n="menos" t=${18} /></button>
          ${entrada("t", "progreso-t", t("Temporada"))}
          <button type="button" class="paso" data-accion="mas-temporada" aria-label=${t("Temporada siguiente")} onClick=${function () { pasoTemporada(1); }}><${Icono} n="mas" t=${18} /></button>
        </div>`}
        <div class="progreso-grupo">
          <button type="button" class="paso" data-accion="menos" aria-label=${t(pr.unidad.menos)} disabled=${n === null || n <= 0} onClick=${function () { paso(-1); }}><${Icono} n="menos" t=${18} /></button>
          ${entrada("n", "progreso-n", t(pr.unidad.nombre))}
          <button type="button" class="paso lleno" data-accion="mas" aria-label=${t(pr.unidad.mas)} disabled=${alTope} onClick=${function () { paso(1); }}><${Icono} n="mas" t=${18} /></button>
          ${pr.total !== null && !pr.unidad.tope && html`<span class="progreso-de">${t("de {total}", { total: MR.fmtNumero(pr.total) })}</span>`}
        </div>
      </div>
      ${lleno !== null && html`<span class="pista" role="presentation"><i style=${"width:" + lleno + "%"}></i></span>`}
      ${p.fin && html`<div class="progreso-fin"><span>${t("Has llegado al final.")}</span>${p.fin}</div>`}
    </div>`;
  }

  /* Apuntar (o corregir) una repetición: cuándo, qué nota y un comentario. Lo escrito se queda aquí hasta que se
     guarda bien. p: vez, leyenda, guardando, alGuardar(vez), alCancelar, alTocar */
  function FormVez(p) {
    var e1 = useState(p.vez), v = e1[0], setV = e1[1];
    var e2 = useState(false), sinFecha = e2[0], setSinFecha = e2[1];
    function cambiar(k, x) { var n = Object.assign({}, v); n[k] = x; setV(n); if (p.alTocar) p.alTocar(n); }
    function enviar(ev) {
      ev.preventDefault();
      if (!v.fecha) { setSinFecha(true); return; }
      p.alGuardar(v);
    }
    /* se pinta arriba: si se ha abierto desde el historial, que se vea */
    var refForm = useRef(null);
    useEffect(function () { refForm.current.parentNode.scrollIntoView({ block: "nearest" }); }, []);
    return html`<form class="vez-form" ref=${refForm} data-vez-form=${p.vez.id} onSubmit=${enviar}>
      <fieldset class="campo">
        <legend>${t("Nota de esta vez")}</legend>
        <${U.ControlNota} id="vez-nota" valor=${v.nota} leyenda=${p.leyenda} alCambiar=${function (x) { cambiar("nota", x); }} />
      </fieldset>
      <${U.EntradaFecha} id="vez-fecha" etiqueta=${t("Cuándo")} valor=${v.fecha} alCambiar=${function (x) { setSinFecha(false); cambiar("fecha", x); }} />
      ${sinFecha && html`<span class="error-campo" role="alert">${t("Pon la fecha; puede ser solo el año.")}</span>`}
      <div class="campo"><label for="vez-comentario">${t("Comentario")}</label>
        <textarea id="vez-comentario" placeholder=${p.categoria === "comer" ? t("Qué pedí, con quién, qué tal") : t("Qué te ha parecido esta vez")} value=${v.comentario} onInput=${function (e) { cambiar("comentario", e.target.value); }}></textarea></div>
      <div class="acciones">
        <button type="submit" class="boton pequeno" data-accion="guardar-vez" disabled=${p.guardando}>${p.guardando ? t("Guardando…") : t("Guardar")}</button>
        <button type="button" class="boton secundario pequeno" data-accion="cancelar-vez" disabled=${p.guardando} onClick=${p.alCancelar}>${t("Cancelar")}</button>
      </div>
    </form>`;
  }

  /* Poner la nota sin abrir el formulario. Si quedan más sin valorar en la categoría, se pasa a la siguiente. */
  function Puntuar(p) {
    var e1 = useState(p.ficha), x = e1[0], setX = e1[1];
    var e2 = useState(false), guardando = e2[0], setGuardando = e2[1];
    var hay = (x.nota !== null && x.nota !== undefined) || !!x.veredicto, quedan = p.siguientes.length;
    function poner(n) { setX(n); p.alTocar(n); }
    async function guardar(seguir) {
      setGuardando(true);
      p.alTocar(null);   /* (antes: la ficha ya sale con la nota mientras se guarda, y cerrarla no ha de preguntar nada) */
      try { await MR.store.guardar(MR.yaPropia(MR.prepararFicha(MR.clonar(x)))); }
      catch (e) { p.alTocar(x); MR.avisarFallo(e, t("Lo que has escrito sigue aquí.")); setGuardando(false); return; }
      if (seguir) p.pasarA(p.siguientes[0].id); else p.alAcabar();
    }
    return html`<div class="bloque valoracion" data-bloque="puntuar">
      <h4>${t("Nota")}</h4>
      <${U.ControlNota} id="puntuar-nota" valor=${x.nota} leyenda=${p.leyenda} sinPie=${true} alCambiar=${function (n) { poner(MR.conNota(x, n)); }} />
      <${U.Veredictos} valor=${x.veredicto} estado=${x.estado} elegir=${function (id) { poner(MR.conVeredicto(x, id)); }} />
      <div class="acciones">
        ${quedan > 0 && html`<button type="button" class="boton pequeno" data-accion="puntuar-seguir" disabled=${!hay || guardando} onClick=${function () { guardar(true); }}>${t("Guardar y seguir")}</button>`}
        <button type="button" class=${"boton pequeno" + (quedan ? " secundario" : "")} data-accion="puntuar-guardar" disabled=${!hay || guardando} onClick=${function () { guardar(false); }}>${guardando ? t("Guardando…") : t("Guardar")}</button>
        ${quedan > 0 && html`<button type="button" class="enlace" data-accion="puntuar-saltar" disabled=${guardando} onClick=${function () { p.alTocar(null); p.pasarA(p.siguientes[0].id); }}>${t("Saltar")}</button>`}
      </div>
      ${quedan > 0 && html`<span class="ayuda">${t("Después quedan {n} sin nota.", { n: quedan })}</span>`}
    </div>`;
  }

  /* Empezar algo pendiente o volver a lo que se dejó. De lo segundo, el porqué pasa a la opinión: no se pierde lo escrito. */
  async function empezar(f) {
    var x = MR.alCambiarEstado(f, "en_curso");
    if (f.motivo) x.opinion = (f.opinion ? f.opinion + "\n" : "") + t("Por qué lo dejé") + ": " + f.motivo;
    x = MR.prepararFicha(x);
    try { var hecha = await MR.store.guardar(x); MR.avisar(t("Marcada como {estado}", { estado: MR.minus(MR.nombreEstado(f.categoria, "en_curso")) }), { accion: { texto: t("Deshacer"), hacer: function () {
      var a = MR.store.ficha(f.id);   /* vuelve también su prioridad; si se ha tocado después, se deja como está */
      if (a && !a.borrado && a.modificado === hecha.modificado) MR.store.guardar(f).catch(MR.avisarFallo);
    } } }); }
    catch (e) { MR.avisarFallo(e); }
  }
  function puedeEmpezarse(f) { return MR.entendida(f) && (f.estado === "pendiente" || f.estado === "abandonado") && MR.cat(f.categoria).estados.indexOf("en_curso") >= 0; }
  function textoEmpezar(f) { return f.estado === "abandonado" ? t("Retomar") : f.categoria === "viajes" ? t("Estoy de viaje") : t("Empezar hoy"); }

  V.FichaAbierta = function (p) {
    var f = p.ficha, cat = MR.cat(f.categoria);
    var leyenda = MR.store.leyenda();
    /* La nota que se enseña es la de la última vez (la de la ficha, si no se ha repetido o no se volvió a puntuar). */
    var un = MR.ultimaNota(f);
    var ver = MR.veredicto(MR.veredictoDe(f));
    var tieneNota = un.nota !== null && un.nota !== undefined;
    /* Una ficha que esta versión no entiende (la guardó una más nueva) se enseña, pero no se deja cambiar. */
    var entendida = MR.entendida(f);
    var puedeRepetir = entendida && f.estado === "terminado";
    var historial = MR.vecesDe(f).length ? MR.historial(f) : [];
    /* La repetición que se está apuntando o corrigiendo (null: ninguna). Puede venir ya empezada del formulario de
       ficha nueva, cuando avisa de que el título ya existe. */
    var eV = useState(function () { return p.repetir && puedeRepetir ? Object.assign(vezNueva(), p.repetir) : null; }), vezForm = eV[0], setVezForm = eV[1];
    var eG = useState(false), guardandoVez = eG[0], setGuardandoVez = eG[1];
    /* lo que hay escrito en ese formulario, para no cerrarlo sin preguntar */
    var escrito = useRef(p.repetir && puedeRepetir ? Object.assign({ nota: null, comentario: "" }, p.repetir) : null);
    function vezNueva() { return { id: MR.nuevoId(), fecha: MR.hoy(), nota: null, comentario: "" }; }
    function abrirVez(v) { escrito.current = null; setVezForm(v ? MR.clonar(v) : vezNueva()); }
    async function guardarVez(v) {
      var antes = MR.vecesDe(f).find(function (x) { return x.id === v.id; });
      setGuardandoVez(true);
      try {
        await MR.store.guardar(MR.yaPropia(MR.conVez(f, v)));
        escrito.current = null; setVezForm(null);
        MR.avisar(t("Apuntado en el historial"), { accion: { texto: t("Deshacer"), hacer: function () {
          var actual = MR.store.ficha(f.id);
          if (actual && !actual.borrado) MR.store.guardar(antes ? MR.conVez(actual, antes) : MR.sinVez(actual, v.id)).catch(MR.avisarFallo);
        } } });
      } catch (e) {
        MR.avisarFallo(e, t("Lo que has escrito sigue aquí."));
      }
      setGuardandoVez(false);
    }
    function quitarVez(v) {
      MR.store.guardar(MR.sinVez(f, v.id)).then(function () {
        MR.avisar(t("Quitada del historial"), { accion: { texto: t("Deshacer"), hacer: function () {
          var actual = MR.store.ficha(f.id);
          if (actual && !actual.borrado) MR.store.guardar(MR.conVez(actual, v)).catch(MR.avisarFallo);
        } } });
      }, MR.avisarFallo);
    }
    /* Ponerle nota aquí mismo; las que le siguen son las demás sin valorar de su categoría, de la más reciente a la más antigua. */
    var eP = useState(!!p.puntuando), puntuando = eP[0], setPuntuando = eP[1];
    var sinValorar = MR.sinValorar(f), siguientes = [];
    if (sinValorar && puntuando) {
      siguientes = ordenar(MR.store.activas().filter(function (x) { return x.categoria === f.categoria && MR.sinValorar(x); }), "fecha_desc");
      var aqui = siguientes.findIndex(function (x) { return x.id === f.id; });
      siguientes = siguientes.slice(aqui + 1).concat(siguientes.slice(0, aqui));
    }
    /* ¿Se puede salir de la ficha? (si hay algo escrito, lo pregunta) */
    async function salir() {
      var e = escrito.current;
      if (e && (String(e.comentario || "").trim() || (e.nota !== null && e.nota !== undefined))) {
        var ok = await MR.descartar();
        if (!ok) return false;
      }
      return true;
    }
    async function cerrar() { if (await salir()) p.alCerrar(); }
    /* Tocar un dato lo corrige: el formulario se abre ya en él. Con el teclado está «Editar». Si se estaba seleccionando texto
       o se ha tocado un enlace, no. */
    function corrige(campo) {
      return !entendida ? null : async function (e) {
        if (e.target.closest("a") || String(window.getSelection())) return;
        if (await salir()) p.editar(f, false, campo);
      };
    }
    /* La anterior o la siguiente de la lista: con su botón, con las flechas del teclado o deslizando el dedo. */
    var pasa = useRef(null);
    pasa.current = async function (cual) { var x = p.serie && p.serie[cual]; if (x && !vezForm && await salir()) p.pasar(x.id); };
    P.useLayoutEffect(function () {
      if (!p.serie) return;
      var cuerpo = document.getElementById("ficha-cuerpo"), toque = null;
      /* donde el dedo o las flechas ya hacen otra cosa: escribir, un mapa, un control, algo que se desplaza de lado */
      function ocupado(el) {
        for (; el && el !== cuerpo && el.nodeType === 1; el = el.parentNode) {
          if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.classList.contains("leaflet-container") || (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(window.getComputedStyle(el).overflowX))) return true;
        }
        return false;
      }
      function tecla(e) {
        if ((e.key !== "ArrowLeft" && e.key !== "ArrowRight") || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || ocupado(e.target) || document.querySelector(".dialogo")) return;
        pasa.current(e.key === "ArrowLeft" ? "antes" : "despues");
      }
      function empieza(e) {
        var d = e.touches[0];
        toque = e.touches.length === 1 && d.clientX > 24 && d.clientX < window.innerWidth - 24 && !ocupado(e.target) ? { x: d.clientX, y: d.clientY, t: Date.now() } : null;   /* (los bordes son del «atrás» del móvil) */
      }
      function acaba(e) {
        if (!toque) return;
        var d = e.changedTouches[0], dx = d.clientX - toque.x, dy = Math.abs(d.clientY - toque.y), t = Date.now() - toque.t;
        toque = null;
        if (Math.abs(dx) > 70 && dy < Math.abs(dx) / 2 && t < 700 && !String(window.getSelection())) pasa.current(dx > 0 ? "antes" : "despues");
      }
      document.addEventListener("keydown", tecla);
      cuerpo.addEventListener("touchstart", empieza, { passive: true });
      cuerpo.addEventListener("touchend", acaba, { passive: true });
      return function () { document.removeEventListener("keydown", tecla); cuerpo.removeEventListener("touchstart", empieza); cuerpo.removeEventListener("touchend", acaba); };
    }, [!!p.serie]);
    /* lo mismo con una de las veces: se corrige en la propia ficha (la primera es la ficha misma) */
    function corrigeVez(id) {
      if (id === null) return corrige("f-nota");
      return !entendida || vezForm ? null : function (e) {
        if (e.target.closest("a") || String(window.getSelection())) return;
        abrirVez(MR.vecesDe(f).find(function (v) { return v.id === id; }));
      };
    }
    async function verTodas(filtro) { if (await salir()) p.verFiltro(filtro); }
    var durante = f.categoria === "viajes" ? MR.tiempo.duranteViaje(f, MR.store.activas(), MR.hoy()) : [];
    var subs = (cat.subnotas || []).filter(function (k) { return f.subnotas && f.subnotas[k] !== undefined && f.subnotas[k] !== null; });
    var mapa = MR.enlaceMapa(f);
    var enMarcha = MR.enMarcha(f.estado);
    var pr = MR.progreso(f);
    var lectura = MR.enlaceLectura(f);
    /* (las horas de un juego en curso y el total de páginas o capítulos ya se ven arriba, con sus botones) */
    var totalVisto = pr && pr.total !== null && !pr.unidad.tope && pr.campo.totales ? pr.campo.totales[pr.u] : null;
    if (totalVisto && !/^\s*\d+\s*$/.test(String(f.det[totalVisto]))) totalVisto = null;   /* («120 capítulos, en publicación» dice más que el contador) */
    var datos = cat.campos.filter(function (c) { return c.tipo !== "enlace" && c.tipo !== "punto" && c.tipo !== "progreso" && !(enMarcha && pr && (c === pr.campo || c.id === totalVisto)); })
      .map(function (c) { return [c, MR.textoCampo(c, f.det ? f.det[c.id] : null)]; })
      .filter(function (x) { return x[1] !== null && !/^https:\/\//.test(x[1]); });

    /* Sin un punto guardado, el mapa solo busca lo escrito: el enlace va con la dirección o el destino, sin apartado propio. */
    var datoConMapa = mapa && !mapa.exacto && ["direccion", "ciudad", "destino", "pais"].reduce(function (ya, id) {
      return ya || datos.find(function (x) { return x[0].id === id; }); }, null);
    /* Con mapa propio, la dirección y la ciudad van con él y no en la lista de datos. La ciudad no se repite si ya está en la dirección. */
    var donde = [];
    if (mapa && !datoConMapa) {
      donde = datos.filter(function (x) { return x[0].id === "direccion" || x[0].id === "ciudad"; });
      datos = datos.filter(function (x) { return donde.indexOf(x) < 0; });
      donde.sort(function (a, b) { return a[0].id === "direccion" ? -1 : b[0].id === "direccion" ? 1 : 0; });
      if (donde.length === 2 && MR.normalizar(donde[0][1]).indexOf(MR.normalizar(donde[1][1])) >= 0) donde.pop();
    }
    var aMaps = mapa && html`<a class=${datoConMapa ? "enlace a-maps" : "boton secundario pequeno"} href=${mapa.url} target="_blank" rel="noopener noreferrer"><${Icono} n="lugar" t=${15} />${t("Abrir en Google Maps")}</a>`;

    var bloqueMapa = mapa && !datoConMapa && html`<div class="bloque" data-bloque="mapa"><h4>${t("Ubicación")}</h4>
        ${mapa.punto && html`<${U.MapaPunto} key=${f.id} punto=${mapa.punto} titulo=${f.titulo} />`}
        ${donde.length > 0 && html`<p class="mapa-donde">${donde.map(function (x, i) { return html`<span key=${x[0].id} data-dato=${x[0].id}>${(i ? " · " : "") + x[1]}</span>`; })}</p>`}
        <div class="acciones">${aMaps}</div>
      </div>`;

    /* un juego enseña sus expansiones, y una expansión, su juego */
    var suJuego = MR.juegoDe(f, MR.store.activas()), suyas = suJuego ? [suJuego] : MR.expansionesDe(f, MR.store.activas());
    var masExpansiones = f.categoria === "videojuegos" && f.estado !== "pendiente" && entendida && !MR.esExpansion(f)
      && html`<div><button type="button" class="enlace" data-accion="anadir-expansion" onClick=${async function () { if (await salir()) p.anadirExpansion(f); }}>${t("Añadir una expansión")}</button></div>`;
    function horasDe(x) { return Number(x.det && x.det.horas) || 0; }
    var horasJuntas = !suJuego && horasDe(f) && suyas.some(horasDe) ? suyas.reduce(function (n, x) { return n + horasDe(x); }, horasDe(f)) : 0;
    function filaDe(x, linea, nota, clave) {
      return html`<button type="button" class="fila lt-enlace" key=${clave} onClick=${function () { p.abrirOtra(x.id); }}>
        <${U.Sello} categoria=${x.categoria} grande=${true} />
        <span class="fila-cuerpo"><span class="fila-titulo">${x.titulo}</span><span class="fila-sub">${linea}</span></span>
        ${nota !== null && html`<b class="nota-resumen">${MR.fmtNota(nota)}</b>`}</button>`;
    }

    async function favorito() {
      var x = MR.clonar(f); x.favorito = !f.favorito;
      try { await MR.store.guardar(x); }
      catch (e) { MR.avisarFallo(e); }
    }
    async function borrar() {
      p.alCerrar();
      try {
        await MR.store.aPapelera(f.id);
        MR.avisar(t("Enviada a la papelera"), { accion: { texto: t("Deshacer"), hacer: function () {
          MR.store.restaurar(f.id).catch(MR.avisarFallo);
        } } });
      } catch (e) { MR.avisarFallo(e); }
    }
    /* en el último capítulo o la última página, lo que toca es darlo por terminado: ese botón sube al lado de la cuenta
       (si estás «al día», llegar al final no es acabar) */
    var alFinal = !!pr && f.estado === "en_curso" && pr.total !== null && pr.n !== null && pr.n >= pr.total;
    function terminar(estado) { p.editar(MR.alCambiarEstado(f, estado), true); }

    var notaToca = entendida && !(vezForm && !un.propia);   /* (mientras se corrige debajo, no) */
    var puedeEmpezar = puedeEmpezarse(f);
    var puedeTerminar = entendida && f.estado !== "terminado";
    var puedeAbandonar = entendida && (f.estado === "en_curso" || f.estado === "al_dia") && cat.estados.indexOf("abandonado") >= 0;

    var acciones = entendida && html`
      <button type="button" class="boton-icono" aria-pressed=${!!f.favorito} data-accion="favorito" aria-label=${f.favorito ? t("Quitar de favoritos") : t("Marcar como favorito")} onClick=${favorito}><${Icono} n="estrella" /></button>
      <button type="button" class="boton-icono" data-accion="papelera" aria-label=${t("Enviar a la papelera")} onClick=${borrar}><${Icono} n="papelera" /></button>
      <button type="button" class="boton pequeno" data-accion="editar" onClick=${function () { p.editar(f); }}><${Icono} n="editar" t=${16} />${t("Editar")}</button>`;

    var botonTerminar = puedeTerminar && html`<button type="button" class=${"boton pequeno" + (alFinal || (f.estado === "pendiente" && !puedeEmpezar) ? "" : " secundario")} data-accion="terminar" onClick=${function () { terminar("terminado"); }}><${Icono} n="terminado" t=${15} />${t("Marcar como {estado}", { estado: MR.minus(MR.nombreEstado(f.categoria, "terminado")) })}</button>`;

    return html`<${U.Hoja} titulo=${t(cat.singular)} alCerrar=${cerrar} cierraFuera=${!vezForm} acciones=${acciones} id="ficha-cuerpo">
      ${!entendida && html`<div class="banda aviso" data-no-entendida="1"><${Icono} n="aviso" />
        <p>${t("Esta ficha tiene algo que esta versión de la web no entiende. Aquí se puede ver, pero no cambiar: si hay una versión más nueva de la web, actualízala.")}</p></div>`}
      <div class="ficha-cabeza">
        <${U.Portada} ficha=${f} sinRotulo=${true} />
        <div>
          <h3 data-corrige="f-titulo" onClick=${corrige("f-titulo")}>${f.titulo}</h3>
          <div class="ficha-meta">
            <span class="pildora llena">${MR.ESTADOS[f.estado] && html`<${Icono} n=${MR.ESTADOS[f.estado].icono} t=${13} />`}${MR.nombreEstado(f.categoria, f.estado)}</span>
            ${f.prioridad && html`<span class="pildora">${t("Prioridad {nivel}", { nivel: MR.minus(t(nombrePrioridad(f.prioridad))) })}</span>`}
            ${f.ejemplo && html`<span class="pildora ejemplo">${t("Ejemplo")}</span>`}
          </div>
          <p class="ficha-fechas" data-corrige=${f.estado === "pendiente" ? undefined : "f-fin"} onClick=${f.estado === "pendiente" ? null : corrige(f.fin || !f.inicio ? "f-fin" : "f-inicio")}>
            ${f.estado === "pendiente" ? t("Sin fecha todavía")
              : f.inicio && f.fin ? t("Del {inicio} al {fin}", { inicio: MR.fmtFecha(f.inicio), fin: MR.fmtFecha(f.fin) })
              : f.fin ? MR.fmtFechaLarga(f.fin).replace(/^./, function (c) { return c.toUpperCase(); })
              : f.inicio ? t("Desde {fecha}", { fecha: MR.fmtFecha(f.inicio) }) : t("Sin fecha")}
          </p>
          ${MR.vecesDe(f).length > 0 && MR.ultimaFecha(f) !== MR.fechaPrincipal(f) && html`<p class="ficha-fechas" data-ultima-vez="1" data-corrige=${entendida && !vezForm ? "vez" : undefined} onClick=${corrigeVez(historial[0].id)}>${t("Última vez: {fecha}", { fecha: MR.fmtFecha(MR.ultimaFecha(f)) })}</p>`}
        </div>
      </div>

      <!-- Lo primero, lo que más se usa: por dónde vas, o la nota. Después, los botones. -->
      <div class="ficha-resto">
      ${pr && enMarcha && entendida && html`<${Progreso} key=${f.id} ficha=${f} progreso=${pr} fin=${alFinal && botonTerminar} />`}
      <!-- (con su clave: al pasar de botón a bloque, no se rehace el formulario de debajo) -->
      ${tieneNota && html`<${notaToca ? "button" : "div"} key="nota" type=${notaToca ? "button" : undefined} class="ficha-nota" data-corrige=${!notaToca ? undefined : un.propia ? "f-nota" : "vez-nota"} onClick=${un.propia ? corrige("f-nota") : corrigeVez(un.vez)}>
        <span class="cifra">${MR.fmtNota(un.nota)}<small> /10</small></span>
        <span class="texto">
          ${ver && html`<span class="veredicto"><${Icono} n=${ver.icono} t=${18} />${MR.nombreVeredicto(ver, f.estado)}</span>`}
          <span class="ayuda">${MR.textoLeyenda(leyenda, un.nota)}</span>
          ${!un.propia && html`<span class="ayuda" data-nota-de="ultima">${t("Es la nota de la última vez.")}</span>`}
        </span>
        ${notaToca && html`<${Icono} n="editar" t=${16} />`}
      <//>`}
      ${sinValorar && puntuando && html`<${Puntuar} key=${f.id} ficha=${f} leyenda=${leyenda} siguientes=${siguientes} pasarA=${p.pasarA}
        alTocar=${function (x) { escrito.current = x && { nota: x.nota === null || x.nota === undefined ? x.veredicto : x.nota }; }} alAcabar=${function () { setPuntuando(false); }} />`}
      ${!tieneNota && ver && html`<div class="ficha-nota"><span class="veredicto"><${Icono} n=${ver.icono} t=${18} />${MR.nombreVeredicto(ver, f.estado)}</span></div>`}

      ${(lectura || puedeEmpezar || (puedeTerminar && !alFinal) || puedeAbandonar || (puedeRepetir && !vezForm)) && !(sinValorar && puntuando) && html`<div class="acciones">
        ${sinValorar && !vezForm && html`<button type="button" class="boton pequeno" data-accion="puntuar" onClick=${function () { setPuntuando(true); }}><${Icono} n=${MR.veredicto("gusto").icono} t=${15} />${t("Poner nota")}</button>`}
        ${lectura && html`<a class=${"boton pequeno" + (enMarcha && !alFinal ? "" : " secundario")} data-accion="leer" href=${lectura} target="_blank" rel="noopener noreferrer"><${Icono} n="fuera" t=${15} />${
          enMarcha ? t("Seguir leyendo") : f.estado === "pendiente" ? t("Abrir para leerlo") : t("Abrir donde lo leí")}</a>`}
        ${puedeEmpezar && html`<button type="button" class="boton pequeno" data-accion="empezar" onClick=${function () { empezar(f); }}><${Icono} n="empezar" t=${15} />${textoEmpezar(f)}</button>`}
        ${!alFinal && botonTerminar}
        ${puedeAbandonar && html`<button type="button" class="boton secundario pequeno" data-accion="abandonar" onClick=${function () { terminar("abandonado"); }}><${Icono} n="bandera" t=${15} />${t("Lo dejo")}</button>`}
        ${puedeRepetir && !vezForm && html`<button type="button" class="boton secundario pequeno" data-accion="repetir" onClick=${function () { abrirVez(null); }}><${Icono} n="repetir" t=${15} />${t(cat.repetir)}</button>`}
      </div>`}

      ${vezForm && html`<div class="bloque" key="vez" data-bloque="vez">
        <h4>${MR.vecesDe(f).some(function (v) { return v.id === vezForm.id; }) ? t("Corregir esta vez") : t(cat.repetir)}</h4>
        <${FormVez} key=${vezForm.id} categoria=${f.categoria} vez=${vezForm} leyenda=${leyenda} guardando=${guardandoVez} alGuardar=${guardarVez}
          alTocar=${function (v) { escrito.current = v; }} alCancelar=${function () { escrito.current = null; setVezForm(null); }} />
      </div>`}

      ${pr && !pr.llano && pr.n !== null && f.estado === "abandonado" && html`<div class="bloque" data-bloque="progreso"><h4>${t("Hasta dónde llegué")}</h4><p class="opinion">${MR.textoProgreso(pr)}</p></div>`}

      ${subs.length > 0 && html`<div class="bloque"><h4>${t("Por apartado")}</h4>
        <div class="barras">
          ${subs.map(function (k) {
            return html`<span key=${k + "a"}>${t(MR.SUBNOTAS[k])}</span><span class="pista" key=${k + "b"}><i style=${"width:" + f.subnotas[k] * 10 + "%"}></i></span><b key=${k + "c"}>${MR.fmtNota(f.subnotas[k])}</b>`;
          })}
        </div></div>`}

      ${f.opinion && html`<div class="bloque"><h4>${t("Opinión")}</h4><p class="opinion" data-corrige="f-opinion" onClick=${corrige("f-opinion")}>${f.opinion}</p></div>`}
      ${f.estado === "abandonado" && f.motivo && html`<div class="bloque"><h4>${t("Por qué lo dejé")}</h4><p class="opinion">${f.motivo}</p></div>`}

      ${historial.length > 0 && html`<div class="bloque" data-bloque="historial">
        <h4>${t("Historial")} · ${MR.plural(historial.length, "vez", "veces")}</h4>
        <ul class="veces">
          ${historial.map(function (v) {
            if (vezForm && v.id && vezForm.id === v.id) return null;   /* se está corrigiendo arriba */
            var vv = v.nota === null || v.nota === undefined ? null : MR.veredicto(v.id === null ? f.veredicto : MR.veredictoDeNota(v.nota));
            return html`<li key=${v.id || "ficha"} data-vez=${v.id || "ficha"} data-corrige=${entendida && !vezForm ? "vez" : undefined} onClick=${vezForm ? null : corrigeVez(v.id)}>
              <div class="vez-cab">
                <b>${v.fecha ? MR.fmtFecha(v.fecha) : t("Sin fecha")}</b>
                ${v.primera && html`<span class="pildora">${t("Primera vez")}</span>`}
                ${v.nota !== null && v.nota !== undefined && html`<span class="nota">${MR.fmtNota(v.nota)}${vv && html`<${Icono} n=${vv.icono} t=${15} />`}</span>`}
                ${v.id && entendida && html`<span class="vez-acciones" onClick=${function (e) { e.stopPropagation(); }}>
                  <button type="button" class="boton-icono" data-accion="editar-vez" aria-label=${t("Corregir esta vez")} disabled=${!!vezForm} onClick=${function () { abrirVez(v); }}><${Icono} n="editar" t=${16} /></button>
                  <button type="button" class="boton-icono" data-accion="quitar-vez" aria-label=${t("Quitar esta vez del historial")} disabled=${!!vezForm} onClick=${function () { quitarVez(v); }}><${Icono} n="papelera" t=${16} /></button>
                </span>`}
              </div>
              ${v.comentario && html`<p class="opinion">${v.comentario}</p>`}
              ${v.id === null && f.opinion && html`<span class="ayuda">${t("Su opinión es la de la ficha, más arriba.")}</span>`}
            </li>`;
          })}
        </ul>
      </div>`}

      ${suyas.length > 0 && html`<div class="bloque" data-bloque="expansiones">
        <h4>${suJuego ? t("Es una expansión de") : t("Expansiones")}</h4>
        <div class="lista">${suyas.map(function (x) { return filaDe(x, MR.nombreEstado(x.categoria, x.estado), MR.notaDe(x), x.id); })}</div>
        ${suJuego ? null : masExpansiones}
        ${horasJuntas > 0 && html`<span class="ayuda" data-horas-juntas="1">${t("Con el juego, {n} h en total.", { n: MR.fmtMiles(horasJuntas) })}</span>`}
      </div>`}

      ${durante.length > 0 && html`<div class="bloque" data-bloque="viaje">
        <h4>${t("Durante este viaje")} · ${durante.length}</h4>
        <div class="lista">${durante.map(function (x) {
          return filaDe(x.ficha, MR.fmtFecha(x.fecha) + (x.repeticion ? " · " + t("Repetición") : ""), x.nota, x.ficha.id + x.fecha + x.repeticion);
        })}</div>
      </div>`}

      ${f.estado === "pendiente" && bloqueMapa}   <!-- (antes de ir, lo primero es dónde está; después, qué tal fue) -->

      ${(datos.length > 0 || f.recomendado) && html`<div class="bloque"><h4>${t("Datos")}</h4>
        <dl class="datos">
          ${datos.map(function (x) {
            var c = x[0];
            return html`<dt key=${c.id + "t"}>${t((f.estado === "pendiente" && c.porHacer) || c.etiqueta)}</dt><dd key=${c.id + "d"} data-dato=${c.id} data-corrige=${"campo-" + c.id} onClick=${corrige("campo-" + c.id)}>${x[1]}${x === datoConMapa && aMaps}</dd>`;
          })}
          ${f.recomendado && html`<dt>${t("Me lo recomendó")}</dt><dd data-corrige="f-recomendado" onClick=${corrige(f.estado === "pendiente" ? "f-recomendado" : "f-recomendado2")}>${f.recomendado}</dd>`}
        </dl></div>`}

      ${f.estado !== "pendiente" && bloqueMapa}

      ${(f.con || []).length > 0 && html`<div class="bloque"><h4>${t("Con quién")}</h4>
        <div class="opciones">${f.con.map(function (x) {
          return html`<button type="button" class="opcion" key=${x} data-persona=${x} aria-label=${t("Ver las fichas con {quien}", { quien: x })} onClick=${function () { verTodas({ persona: x }); }}>${x}</button>`; })}</div></div>`}
      ${(f.etiquetas || []).length > 0 && html`<div class="bloque"><h4>${t("Etiquetas")}</h4>
        <div class="opciones">${f.etiquetas.map(function (x) {
          return html`<button type="button" class="opcion" key=${x} data-etiqueta=${x} aria-label=${t("Ver las fichas con la etiqueta {etiqueta}", { etiqueta: x })} onClick=${function () { verTodas({ etiqueta: x }); }}>${x}</button>`; })}</div></div>`}
      ${!suyas.length && masExpansiones}
      ${p.serie && !vezForm && html`<nav class="ficha-pasar" key="pasar" aria-label=${t("Las demás de la lista")}>
        ${["antes", "despues"].map(function (k) {
          var x = p.serie[k];
          return html`<button type="button" class="boton secundario" key=${k} data-pasar=${k} disabled=${!x} aria-label=${(k === "antes" ? t("Anterior") : t("Siguiente")) + (x ? ": " + x.titulo : "")} onClick=${function () { pasa.current(k); }}>
            ${k === "antes" && html`<${Icono} n="izquierda" t=${17} />`}<span>${x ? x.titulo : ""}</span>${k === "despues" && html`<${Icono} n="derecha" t=${17} />`}</button>`;
        })}
        <span class="ayuda">${t("{n} de {total}", { n: p.serie.n, total: p.serie.total })}</span>
      </nav>`}
      </div>
    <//>`;
  };

  /* ---------------- Pendientes ---------------- */
  /* Lo que toca con un pendiente, sin abrir la ficha: empezarlo o, si es de una sentada (una película, un sitio), la nota */
  function SiguientePaso(p) {
    var f = p.ficha, empieza = puedeEmpezarse(f);
    var texto = empieza ? textoEmpezar(f) : t("Marcar como {estado}", { estado: MR.minus(MR.nombreEstado(f.categoria, "terminado")) });
    return html`<button type="button" class="boton-icono paso-siguiente" data-accion=${empieza ? "fila-empezar" : "fila-terminar"} aria-label=${texto + ": " + f.titulo} title=${texto}
      onClick=${function () { if (empieza) empezar(f); else p.terminar(f); }}><${Icono} n=${empieza ? "empezar" : "terminado"} t=${20} /></button>`;
  }
  var MUCHOS = 12;   /* con más pendientes que estos hay buscador en el móvil, y el filtro propio de la categoría: menos se ven casi de un vistazo */
  V.Pendientes = function (p) {
    var e1 = useState(""), elegido = e1[0], setFiltro = e1[1];
    var e2 = useState(null), elegida = e2[0], setElegida = e2[1];
    var e3 = useState(""), valor = e3[0], setValor = e3[1];
    var pendientes = useMemo(function () { return p.fichas.filter(function (f) { return f.estado === "pendiente"; }); }, [p.fichas]);
    var cuentas = contar(pendientes), filtro = cuentas[elegido] ? elegido : "";   /* (si era el último de su categoría, todos) */
    var campo = filtro ? camposPropios(MR.cat(filtro))[0] : null;   /* (aquí basta con el primero: se elige de un vistazo) */
    var deCategoria = useMemo(function () {
      var peso = { alta: 0, media: 1, baja: 2 };
      return pendientes.filter(function (f) { return !filtro || f.categoria === filtro; }).sort(function (a, b) {
        var pa = a.prioridad in peso ? peso[a.prioridad] : 3, pb = b.prioridad in peso ? peso[b.prioridad] : 3;
        return pa - pb || (b.creado || 0) - (a.creado || 0);
      });
    }, [pendientes, filtro]);
    var valores = useMemo(function () { return campo && deCategoria.length > MUCHOS ? valoresDe(deCategoria, campo) : []; }, [deCategoria]);
    var faceta = valores.some(function (v) { return MR.mismoTexto(v.valor, valor); }) ? valor : "";
    var deEsta = useMemo(function () { return conValor(deCategoria, campo, faceta); }, [deCategoria, faceta]);
    var q = MR.normalizar(p.busqueda).trim();
    var dicho = usarBusqueda(p, filtro, q), b = useMemo(function () { return q ? dicho.buscar(deEsta) : { halladas: deEsta }; }, [deEsta, p.fichas, q]);
    var salen = q ? porEncaje(b.halladas, b) : deEsta, lista = b.fuera ? [] : salen;
    var tope = usarTope(salen.length, [filtro, faceta, q]);
    function azar() {
      if (!lista.length) return;
      var otras = lista.filter(function (f) { return f.id !== elegida; });
      var grupo = otras.length ? otras : lista;
      setElegida(grupo[Math.floor(Math.random() * grupo.length)].id);
    }
    function abrir(id) { p.abrir(id, salen.map(function (f) { return f.id; })); }
    function anadirla(clase) { return anadirBuscada(p.busqueda, clase, function (texto) { p.anadir(filtro || null, "pendiente", texto); }); }
    var varias = usarVarias("pendientes"), eligiendo = !!varias.elegidas;
    var laElegida = elegida && lista.find(function (f) { return f.id === elegida; });

    V.pendientesDe = filtro;   /* el «+» de la barra del móvil añade en la categoría que se está mirando */
    return html`<div class="pagina de-lista">
      <div class="cabecera-pagina">
        <div><h1 class="titulo-pagina">${t("Pendientes")}</h1></div>
        <button type="button" class="boton solo-ancho" onClick=${function () { p.anadir(filtro || null, "pendiente"); }}><${Icono} n="mas" t=${18} />${t("Añadir pendiente")}</button>
      </div>

      ${pendientes.length === 0 && !q
        ? html`<${Vacio} titulo=${t("Nada pendiente")} boton=${t("Añadir un pendiente")} anadir=${function () { p.anadir(null, "pendiente"); }}
            texto=${t("Apunta lo que te recomienden o lo que quieras hacer más adelante.")}
            traer=${html`<p class="vacio-traer"><span>${t("¿Ya lo tienes en otro sitio?")}</span>
              <button type="button" class="enlace" data-traer="lista" onClick=${function () { p.verTraer("lista", { categoria: filtro || undefined, estado: "pendiente" }); }}>${t("Una lista escrita")}</button></p>`} />`
        : html`<div class="seccion">
          <div class="pend-cab">
          ${pendientes.length > 0 && html`<${U.Categorias} cats=${MR.CATEGORIAS.filter(function (c) { return cuentas[c.id]; })} cuentas=${cuentas} total=${pendientes.length} todas=${t("Todos")}
            elegidas=${filtro ? [filtro] : []} elegir=${function (id) { setFiltro(id); setValor(""); }} />`}
          ${(pendientes.length > MUCHOS || q) && html`<${Buscador} texto=${t("Buscar pendientes")} busqueda=${p.busqueda} buscar=${p.buscar} />`}
          <!-- (cuántos hay ya se lee en las categorías: aquí solo se anuncia al cambiar de una a otra) -->
          <div class=${"cuenta-lista" + (lista.length > 1 && !eligiendo ? "" : " solo-lector")}><p class="solo-lector" aria-live="polite">${MR.plural(lista.length, "pendiente", "pendientes")}</p>
            ${lista.length > 1 && !eligiendo && html`<button type="button" class="boton secundario pequeno" data-accion="azar" onClick=${azar}><${Icono} n="azar" t=${16} />${laElegida ? t("Otro") : t("Uno al azar")}</button>${varias.boton}`}</div></div>

          ${valores.length > 1 && html`<${Faceta} campo=${campo} valores=${valores} puesto=${faceta} poner=${setValor} todas=${t("Todos")} />`}

          ${laElegida && !eligiendo && html`<button type="button" class="tocado" data-tocado=${laElegida.id} onClick=${function () { abrir(laElegida.id); }}>
            <span class="lt-mini"><${U.Portada} ficha=${laElegida} sinRotulo=${true} /></span>
            <span class="fila-cuerpo" role="status"><span class="fila-sub">${t("Te ha tocado esto.")}</span><span class="fila-titulo">${laElegida.titulo}</span></span><${Icono} n="derecha" t=${18} /></button>`}

          ${dicho.banda}
          ${avisoBusqueda(b, p.busqueda, anadirla("enlace"))}
          ${q && !salen.length && nadaCon(p.busqueda, anadirla("boton"), p.buscar)}

          ${b.fuera && html`<div class="rejilla">${salen.slice(0, tope.n).map(function (f) { return html`<${U.Tarjeta} key=${f.id} ficha=${f} abrir=${abrir} />`; })}</div>`}
          ${lista.length > 0 && html`<div class="lista">
            ${lista.slice(0, tope.n).map(function (f) {
              var esta = eligiendo && !!varias.elegidas[f.id], c = MR.cat(f.categoria);
              var cual = filtro ? MR.listaDe(f.det && f.det[campo.id]).map(MR.tOp).join(", ") : t(c.singular);   /* (dentro de una categoría no se repite su nombre) */
              return html`<div class=${"fila" + (esta ? " elegida" : "")} key=${f.id} onClick=${eligiendo && MR.entendida(f) ? function () { varias.alternar(f.id); } : undefined}>
                ${eligiendo && varias.marca(f.id)}
                <span class="lt-mini"><${U.Portada} ficha=${f} sinRotulo=${true} /></span>
                <button type="button" class="fila-cuerpo" aria-pressed=${eligiendo ? esta : undefined} disabled=${eligiendo && !MR.entendida(f)} onClick=${eligiendo ? undefined : function () { abrir(f.id); }}>
                  <span class="fila-titulo">${f.titulo}</span>
                  <span class="fila-sub">
                    ${cual && html`<span class=${"lt-cat c" + c.slot}><${Icono} n=${c.icono} t=${13} />${cual}</span>`}
                    ${f.prioridad && html`<span class=${"pildora" + (f.prioridad === "alta" ? " llena" : "")}>${t("Prioridad {nivel}", { nivel: MR.minus(t(nombrePrioridad(f.prioridad))) })}</span>`}
                    ${f.recomendado && html`<span>${t("Recomendado por {quien}", { quien: f.recomendado })}</span>`}
                  </span>
                </button>
                ${!eligiendo && MR.entendida(f) && html`<${SiguientePaso} ficha=${f} terminar=${p.terminar} />`}
              </div>`;
            })}
          </div>`}
          ${tope.mas}
          ${enOtras(b, function () { V.ponerFiltro({}); p.ir("fichas"); })}
        </div>
        ${eligiendo && html`<${BarraVarias} lista=${lista} varias=${varias} />`}`}
    </div>`;
  };

  /* ---------------- Ajustes: cuenta, copia de seguridad e instalación ---------------- */
  function PanelCuenta() {
    var S = MR.store.estado, u = S.usuario || {};
    var e1 = useState(false), abierto = e1[0], setAbierto = e1[1];
    var e2 = useState({ actual: "", nueva: "", repetida: "" }), c = e2[0], setC = e2[1];
    var e3 = useState(false), ocupado = e3[0], setOcupado = e3[1];
    var e4 = useState(""), error = e4[0], setError = e4[1];
    function poner(k) { return function (e) { var x = Object.assign({}, c); x[k] = e.target.value; setC(x); }; }
    async function guardarClave(ev) {
      ev.preventDefault();
      if (c.nueva.length < 8) { setError(t("La contraseña es demasiado corta: usa al menos 8 caracteres.")); return; }
      if (c.nueva !== c.repetida) { setError(t("Las dos contraseñas no coinciden.")); return; }
      setOcupado(true); setError("");
      try {
        await MR.nube.ponerClave(c.nueva, c.actual);
        MR.store.refrescarUsuario();
        setAbierto(false); setC({ actual: "", nueva: "", repetida: "" });
        MR.avisar(t("Contraseña guardada"));
      } catch (e) {
        console.warn("contraseña", e);
        var cod = e && e.code;
        setError(u.conClave && (cod === "auth/invalid-credential" || cod === "auth/wrong-password" || cod === "auth/missing-password")
          ? t("La contraseña actual no es correcta.")
          : (MR.mensajeSesion(e) || t("No se ha completado. Vuelve a intentarlo.")));
      }
      setOcupado(false);
    }
    async function salir() {
      var pendientes = S.sinSubir > 0 || S.guardando > 0;
      var ok = await MR.confirmar(pendientes
        ? { titulo: t("¿Cerrar la sesión con cambios sin subir?"), aceptar: t("Cerrar sesión"),
            texto: t("Hay cambios guardados solo en este dispositivo. No se pierden: se subirán cuando vuelvas a entrar aquí con esta cuenta y haya conexión.") }
        : { titulo: t("¿Cerrar la sesión?"), aceptar: t("Cerrar sesión"),
            texto: t("Se quitará de este dispositivo la copia de tus fichas. En tu cuenta siguen guardadas: vuelve a entrar para verlas.") });
      if (!ok) return;
      try { await MR.nube.salir(!pendientes); }
      catch (e) { console.warn(e); MR.avisar(t("No se ha podido cerrar la sesión. Vuelve a intentarlo."), { error: true }); }
    }
    var formas = u.conGoogle && u.conClave ? t("Puedes entrar con Google o con correo y contraseña.")
      : u.conGoogle ? t("Entras con Google.") : t("Entras con correo y contraseña.");
    return html`<section class="panel" data-panel="cuenta">
      <h3>${t("Tu cuenta")}</h3>
      <p><span class="cuenta-correo"><${Icono} n="usuario" t=${17} /><b data-correo="1">${u.correo || u.nombre || t("Sesión iniciada")}</b></span> ${formas}</p>
      ${!u.conClave && !abierto && html`<p class="ayuda">${t("Ponle también una contraseña: así podrás entrar con correo y contraseña donde Google no se abra, como en la app instalada de algunos móviles.")}</p>`}
      ${abierto && html`<form class="clave-form" onSubmit=${guardarClave}>
        ${u.conClave && html`<div class="campo"><label for="c-actual">${t("Contraseña actual")}</label>
          <input class="entrada" id="c-actual" type="password" autocomplete="current-password" required value=${c.actual} onInput=${poner("actual")} /></div>`}
        <div class="campo"><label for="c-nueva">${t("Contraseña nueva")}</label>
          <input class="entrada" id="c-nueva" type="password" autocomplete="new-password" required minlength="8" value=${c.nueva} onInput=${poner("nueva")} />
          <span class="ayuda">${t("Al menos 8 caracteres.")}</span></div>
        <div class="campo"><label for="c-repetida">${t("Repite la contraseña nueva")}</label>
          <input class="entrada" id="c-repetida" type="password" autocomplete="new-password" required value=${c.repetida} onInput=${poner("repetida")} /></div>
        ${error && html`<p class="error-campo" role="alert">${error}</p>`}
        <div class="acciones">
          <button type="submit" class="boton" data-accion="guardar-clave" disabled=${ocupado}>${ocupado ? t("Guardando…") : t("Guardar la contraseña")}</button>
          <button type="button" class="boton secundario" disabled=${ocupado} onClick=${function () { setAbierto(false); setError(""); }}>${t("Cancelar")}</button>
        </div>
      </form>`}
      <div class="acciones">
        ${!abierto && html`<button type="button" class="boton secundario" data-accion="clave" onClick=${function () { setAbierto(true); }}><${Icono} n="llave" t=${17} />${u.conClave ? t("Cambiar la contraseña") : t("Poner una contraseña")}</button>`}
        <button type="button" class="boton secundario" data-accion="salir" onClick=${salir}><${Icono} n="salir" t=${17} />${t("Cerrar sesión")}</button>
      </div>
    </section>`;
  }

  /* Una explicación larga, plegada: a la vista queda solo lo que se toca. */
  function Explicacion(p) {
    return html`<details class="explicacion"><summary>${p.texto}<${Icono} n="abajo" t=${16} /></summary><div>${p.children}</div></details>`;
  }

  function PanelDatos(p) {
    var S = MR.store.estado;
    var e1 = useState(""), ocupado = e1[0], setOcupado = e1[1];
    var eI = useState(null), van = eI[0], setVan = eI[1];   /* por dónde va la importación */
    var e2 = useState(MR.local.leer("ultima-copia", 0)), ultima = e2[0], setUltima = e2[1];
    var archivo = useRef(null);
    async function descargar() {
      setOcupado("bajar");
      var cuando = await descargarCopia();
      if (cuando) setUltima(cuando);
      setOcupado("");
    }
    async function importar(ev) {
      var f = ev.target.files && ev.target.files[0];
      ev.target.value = "";
      if (!f) return;
      setOcupado("subir");
      try {
        var copia;
        try { copia = JSON.parse(await f.text()); } catch (e) { throw { mensaje: t("Ese archivo no es una copia de Bitácora.") }; }
        var r = await MR.store.importar(copia, function (n, total) { if (total > n) setVan({ n: n, total: total }); });
        MR.avisar(t("Copia importada: {nuevas} nuevas, {actualizadas} actualizadas y {iguales} que ya estaban.", { nuevas: r.nuevas, actualizadas: r.actualizadas, iguales: r.iguales })
          + (r.descartadas ? " " + t("{n} no se han podido leer.", { n: r.descartadas }) : ""));
      } catch (e) { console.warn(e); MR.avisarFallo(e); }
      setOcupado(""); setVan(null);
    }
    return html`<section class="panel" data-panel="datos">
      <h3>${t("Tus datos")}</h3>
      ${!MR.nube.persistente && html`<div class="banda aviso"><${Icono} n="aviso" /><p>${t("Este navegador no deja guardar una copia en el dispositivo (suele pasar en modo privado). Sin conexión no se podrá apuntar nada.")}</p></div>`}
      <p class="ayuda" data-resumen="1">${MR.plural(p.fichas.length, "ficha guardada", "fichas guardadas")}${S.sinSubir > 0 ? " · " + MR.plural(S.sinSubir, "cambio sin subir", "cambios sin subir") : ""}</p>
      <${Explicacion} texto=${t("Dónde se guardan")}>
        <p>${t("Las fichas se guardan en tu base de datos privada, ligada a tu cuenta: nadie puede leerlas sin iniciar sesión como tú. Son las mismas en el móvil y en el ordenador.")}</p>
        ${MR.nube.persistente && html`<p>${t("Cada dispositivo guarda además una copia para abrir la web y apuntar cosas sin conexión. Lo apuntado se sube solo cuando la conexión vuelve.")}</p>`}
        ${MR.nube.persistente && S.protegida !== null && html`<p data-copia-protegida=${S.protegida ? "si" : "no"}>${S.protegida
          ? t("La copia de este dispositivo está protegida: el navegador no la borrará para hacer sitio.")
          : t("El navegador podría borrar la copia de este dispositivo si se queda sin sitio. Lo que ya está subido no se pierde, e instalar la web como app ayuda a protegerla.")}</p>`}
      </${Explicacion}>
      <h3>${t("Copia de seguridad")}</h3>
      <p>${t("Un archivo con todo, para recuperarlo o llevarlo a otra cuenta. Al importarlo no se duplica nada.")}</p>
      <p class="ayuda" data-ultima-copia="1">${ultima ? t("Última copia descargada en este dispositivo: {fecha}.", { fecha: MR.fmtFechaLarga(MR.hoy(new Date(ultima))) }) : t("Todavía no has descargado ninguna copia en este dispositivo.")}</p>
      <div class="acciones">
        <button type="button" class="boton secundario" data-accion="descargar-copia" disabled=${!!ocupado} onClick=${descargar}><${Icono} n="descargar" t=${17} />${ocupado === "bajar" ? t("Preparando…") : t("Descargar")}</button>
        <button type="button" class="boton secundario" data-accion="importar-copia" disabled=${!!ocupado} onClick=${function () { if (archivo.current) archivo.current.click(); }}><${Icono} n="subir" t=${17} />${ocupado === "subir" ? (van ? t("Importando… {n} de {total}", van) : t("Importando…")) : t("Importar")}</button>
        <input type="file" accept="application/json,.json" class="solo-lector" tabindex="-1" aria-hidden="true" data-archivo-copia="1" ref=${archivo} onChange=${importar} />
      </div>
    </section>`;
  }

  function PanelInstalar() {
    var e1 = useState(0), repintar = e1[1];
    useEffect(function () {
      function f() { repintar(function (v) { return v + 1; }); }
      window.addEventListener("bitacola-instalable", f);
      return function () { window.removeEventListener("bitacola-instalable", f); };
    }, []);
    var I = MR.instalacion || {};
    var nav = window.navigator;
    var instalada = I.hecha || nav.standalone === true || (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
    var ios = /iPad|iPhone|iPod/.test(nav.userAgent) || (nav.platform === "MacIntel" && nav.maxTouchPoints > 1);
    async function instalar() {
      var ev = I.evento;
      if (!ev) return;
      try {
        ev.prompt();
        var r = await ev.userChoice;
        if (r && r.outcome === "accepted") { I.evento = null; I.hecha = true; }
      } catch (e) { console.warn(e); }
      repintar(function (v) { return v + 1; });
    }
    if (instalada) return null;
    return html`<section class="panel" data-panel="instalar">
      <h3>${t("Instalar como app")}</h3>
      <p>${t("Se abre desde su propio icono, a pantalla completa y también sin conexión.")}</p>
          ${I.evento
            ? html`<div class="acciones"><button type="button" class="boton" data-accion="instalar" onClick=${instalar}><${Icono} n="movil" t=${17} />${t("Instalar Bitácora")}</button></div>`
            : ios
              ? html`<p class="ayuda">${t("En el iPhone o el iPad: abre esta página en Safari, pulsa Compartir y elige «Añadir a pantalla de inicio».")}</p>`
              : html`<p class="ayuda">${window.matchMedia("(pointer: coarse)").matches
                ? t("En Chrome: menú ⋮ y «Añadir a pantalla de inicio» o «Instalar aplicación».")
                : t("En Chrome o Edge: icono de instalar, a la derecha de la barra de direcciones.")}</p>`}
    </section>`;
  }

  /* ---------------- Ajustes ---------------- */
  V.Ajustes = function (p) {
    var actual = MR.store.leyenda();
    var e1 = useState(null), borrador = e1[0], setBorrador = e1[1];
    var e2 = useState(false), ocupado = e2[0], setOcupado = e2[1];
    var e3 = useState(MR.tema), tema = e3[0], setTema = e3[1];
    var leyenda = borrador || actual;
    var ejemplos = p.fichas.filter(function (f) { return f.ejemplo; }).length;
    var propias = Object.keys(MR.LISTAS).map(function (l) { return [l, MR.store.opcionesPropias(l)]; }).filter(function (x) { return x[1].length; });

    /* Solo se guarda lo que cambias; el resto sigue a la escala original del idioma elegido. */
    async function guardarLeyenda() {
      setOcupado(true);
      var original = MR.store.leyendaOriginal(), propia = {};
      Object.keys(leyenda).forEach(function (k) {
        var v = String(leyenda[k] || "").trim();
        if (v && v !== original[k]) propia[k] = v;
      });
      try { await MR.store.guardarAjustes({ leyenda: propia }); setBorrador(null); MR.avisar(t("Escala guardada")); }
      catch (e) { MR.avisarFallo(e); }
      setOcupado(false);
    }
    async function ejemplosAccion(crear) {
      setOcupado(true);
      try {
        if (crear) { await MR.store.cargarEjemplos(); MR.avisar(t("Fichas de ejemplo creadas")); }
        else { await MR.store.borrarEjemplos(); MR.avisar(t("Fichas de ejemplo borradas")); }
      } catch (e) { MR.avisarFallo(e); }
      setOcupado(false);
    }
    function idioma(id) {
      if (id === MR.idioma) return;
      setBorrador(null);
      MR.store.elegirIdioma(id).catch(function () {
        MR.avisar(t("El idioma se ha cambiado aquí, pero no se ha podido guardar para tus otros dispositivos."), { error: true });
      });
    }
    function sugerencias(valor) {
      if (MR.sugerencias.activas() === valor) return;
      MR.store.guardarAjustes({ sugerencias: valor }).catch(MR.avisarFallo);
    }
    function quitarOpcion(lista, valor) {
      MR.store.quitarOpcion(lista, valor).then(function () { MR.avisar(t("Opción quitada"), { accion: { texto: t("Deshacer"), hacer: function () { MR.store.anadirOpcion(lista, valor).catch(MR.avisarFallo); } } }); },
        MR.avisarFallo);
    }

    return html`<div class="pagina">
      <div class="cabecera-pagina"><div><h1 class="titulo-pagina">${t("Ajustes")}</h1></div></div>

      <div class="ajustes-cols">
      <div>   <!-- lo que se usa a menudo, primero: en el móvil las dos columnas van una detrás de otra -->
      <${PanelDatos} fichas=${p.fichas} />
      <section class="panel" data-panel="steam">
        <h3>${t("Traer lo que ya tienes")}</h3>
        <p>${t("Eliges qué guardar. Repetirlo no duplica.")}</p>
        <${U.Traer} botones=${true} ver=${p.verTraer} />
      </section>

      </div>

      <div>
      <section class="panel" data-panel="apariencia">
        <h3>${t("Apariencia")}</h3>
        <p>${t("Solo para este dispositivo.")}</p>
        <div class="opciones" role="group" aria-label=${t("Apariencia")}>
          ${[["sistema", t("Sistema")], ["claro", t("Clara")], ["oscuro", t("Oscura")]].map(function (x) {
            return html`<button type="button" class="opcion" key=${x[0]} data-tema=${x[0]} aria-pressed=${tema === x[0]} onClick=${function () { MR.ponerTema(x[0]); setTema(MR.tema); }}>${x[1]}</button>`;
          })}
        </div>
        <h3>${t("Idioma")}</h3>
        <p>${t("Lo que escribes tú no se traduce.")}</p>
        <div class="opciones" role="group" aria-label=${t("Idioma")}>
          ${MR.IDIOMAS.map(function (x) {
            return html`<button type="button" class="opcion" key=${x[0]} data-idioma=${x[0]} lang=${x[0]} aria-pressed=${MR.idioma === x[0]} onClick=${function () { idioma(x[0]); }}>${x[1]}</button>`;
          })}
        </div>
      </section>

      <section class="panel" data-panel="escala">
        <h3>${t("Qué significa cada nota")}</h3>
        <p>${t("Del 10, «{alto}», al 0, «{bajo}».", { alto: actual["10"], bajo: actual["0"] })}</p>
        <${Explicacion} texto=${t("Ver y cambiar la escala")}>
        <p>${t("Esta escala aparece al puntuar, para que un 7 de hoy signifique lo mismo que un 7 de dentro de tres años. Cámbiala a tu gusto.")}</p>
        <div class="leyenda-editar">
          ${[10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map(function (n) {
            var k = String(n);
            return html`<b key=${"b" + k}>${n}</b><input key=${"i" + k} class="entrada" type="text" id=${"leyenda-" + k} aria-label=${t("Significado del {n}", { n: n })} value=${leyenda[k] || ""} maxlength="60"
              onInput=${function (e) { var x = Object.assign({}, leyenda); x[k] = e.target.value; setBorrador(x); }} />`;
          })}
        </div>
        <div class="acciones">
          <button type="button" class="boton" data-accion="guardar-escala" disabled=${!borrador || ocupado} onClick=${guardarLeyenda}>${t("Guardar la escala")}</button>
          ${borrador && html`<button type="button" class="boton secundario" onClick=${function () { setBorrador(null); }}>${t("Deshacer cambios")}</button>`}
          <button type="button" class="boton secundario" disabled=${ocupado} onClick=${function () { setBorrador(MR.store.leyendaOriginal()); }}>${t("Volver a la original")}</button>
        </div>
        </${Explicacion}>
      </section>

      <section class="panel" data-panel="sugerencias">
        <h3>${t("Sugerencias al escribir el título")}</h3>
        <p>${t("La web busca la obra y rellena la ficha. Para eso, el título que escribes se envía a otros servicios.")}</p>
        <div class="opciones" role="group" aria-label=${t("Sugerencias al escribir el título")}>
          <button type="button" class="opcion" data-ajuste-sug="si" aria-pressed=${MR.sugerencias.activas()} onClick=${function () { sugerencias(true); }}>${t("Activadas")}</button>
          <button type="button" class="opcion" data-ajuste-sug="no" aria-pressed=${!MR.sugerencias.activas()} onClick=${function () { sugerencias(false); }}>${t("Desactivadas")}</button>
        </div>
        <${Explicacion} texto=${t("Qué se envía y a quién")}>
          <p>${t("Al elegir una sugerencia se ponen el título, la portada, los géneros y otros datos de esa obra. Tu nota, tu opinión, las fechas y las etiquetas no se tocan, y se puede deshacer.")}</p>
          <p>${t("Para buscarlas, lo que escribes en el título se envía a {fuentes}. Si Wikipedia no contesta, el de un videojuego se envía también a Microsoft Store; y si no contesta Open Library, el de un libro, a Apple Books. Para los sitios de comer se envía además por qué zona cae el último punto que marcaste; y al abrir el mapa se busca así, con su ciudad, dónde están los que aún no salen en él. No se envía nada más de tus fichas; esos servicios ven tu dirección IP, como cualquier web que visitas.", { fuentes: MR.sugerencias.todas().join(", ") })}</p>
          <p>${t("Solo se ponen portadas verticales. La carátula de los videojuegos se pide a Steam, a Wikipedia y a Twitch, por ese orden: Steam recibe el número del juego (que se pregunta a Wikidata) y Twitch, su nombre. Si ninguna sirve, o cuando pulsas «Buscar una portada», el título de esa obra se envía también a {fuentes}. El género de los juegos que traes de Steam se pregunta a Wikidata, solo con el número de cada uno.", { fuentes: MR.sugerencias.deMas().join(", ") })}</p>
        </${Explicacion}>
      </section>

      ${propias.length > 0 && html`<section class="panel" data-panel="opciones">
        <h3>${t("Opciones que has añadido")}</h3>
        <p>${t("Quitar una no cambia las fichas que ya la usan.")}</p>
        ${propias.map(function (x) {
          return html`<div class="campo" key=${x[0]}>
            <span class="etq">${t(MR.NOMBRES_LISTA[x[0]] || x[0])}</span>
            <div class="opciones">
              ${x[1].map(function (v) {
                return html`<span class="chip" key=${v}>${v}<button type="button" aria-label=${t("Quitar {cosa}", { cosa: v })} onClick=${function () { quitarOpcion(x[0], v); }}><${Icono} n="cerrar" t=${14} /></button></span>`;
              })}
            </div>
          </div>`;
        })}
      </section>`}
      <${PanelCuenta} />
      <${PanelInstalar} />
      ${(ejemplos > 0 || !p.fichas.length) && html`<section class="panel" data-panel="ejemplos">   <!-- con fichas tuyas y ninguna de ejemplo, ya no hace falta -->
        <h3>${t("Fichas de ejemplo")}</h3>
        <p>${ejemplos ? t("Hay {fichas} de ejemplo. Al borrarlas no se tocan las tuyas.", { fichas: MR.plural(ejemplos, "ficha", "fichas") })
          : t("Puedes crear unas cuantas fichas de ejemplo de cada categoría para ver cómo queda la web con contenido.")}</p>
        <div class="acciones">
          ${ejemplos > 0
            ? html`<button type="button" class="boton secundario" data-accion="borrar-ejemplos" disabled=${ocupado} onClick=${function () { ejemplosAccion(false); }}>${t("Borrar todas las fichas de ejemplo")}</button>`
            : html`<button type="button" class="boton secundario" data-accion="crear-ejemplos" disabled=${ocupado} onClick=${function () { ejemplosAccion(true); }}>${t("Crear fichas de ejemplo")}</button>`}
        </div>
      </section>`}
      </div>
      </div>
    </div>`;
  };

  /* ---------------- Papelera ---------------- */
  var PRONTO = 7;   /* días: hasta entonces basta con lo que dice arriba, que se guarda un mes */
  V.Papelera = function (p) {
    var lista = MR.store.papelera().slice().sort(function (a, b) { return (b.borrado || 0) - (a.borrado || 0); });
    async function restaurar(f) {
      try { await MR.store.restaurar(f.id); MR.avisar(t("Ficha recuperada")); }
      catch (e) { MR.avisarFallo(e); }
    }
    async function eliminar(f) {
      var ok = await MR.confirmar({ titulo: t("¿Borrar para siempre?"), texto: t("«{titulo}» no se podrá recuperar.", { titulo: f.titulo }), aceptar: t("Borrar para siempre"), peligro: true });
      if (!ok) return;
      try { await MR.store.eliminar(f.id); MR.avisar(t("Ficha borrada para siempre")); }
      catch (e) { MR.avisarFallo(e); }
    }
    async function vaciar() {
      var ok = await MR.confirmar({ titulo: t("¿Vaciar la papelera?"), texto: MR.plural(lista.length, "ficha se borrará para siempre.", "fichas se borrarán para siempre."), aceptar: t("Vaciar la papelera"), peligro: true });
      if (!ok) return;
      try { await MR.store.eliminarVarias(lista.map(function (f) { return f.id; })); MR.avisar(t("Papelera vacía")); }
      catch (e) { MR.avisarFallo(e); }
    }
    return html`<div class="pagina">
      <div class="cabecera-pagina">
        <div><h1 class="titulo-pagina">${t("Papelera")}</h1>${lista.length > 0 && html`<p class="subtitulo">${t("Lo borrado se conserva {n} días y después desaparece.", { n: MR.DIAS_PAPELERA })}</p>`}</div>
        ${lista.length > 0 && html`<button type="button" class="boton secundario" onClick=${vaciar}>${t("Vaciar la papelera")}</button>`}
      </div>
      ${lista.length === 0
        ? html`<div class="vacio"><h3>${t("La papelera está vacía")}</h3><p>${t("Lo que borres se queda aquí {n} días, por si lo quieres recuperar.", { n: MR.DIAS_PAPELERA })}</p></div>`
        : html`<div class="lista">
            ${lista.map(function (f) {
              var quedan = Math.max(0, MR.DIAS_PAPELERA - MR.diasDesde(f.borrado));
              return html`<div class="fila" key=${f.id}>
                <${U.Sello} categoria=${f.categoria} grande=${true} />
                <div class="fila-cuerpo borrada">
                  <span class="fila-titulo">${f.titulo}</span>
                  <span class="fila-sub"><span class=${quedan <= PRONTO ? "solo-ancho" : ""}>${t(MR.cat(f.categoria).singular)}</span>${quedan <= PRONTO && html`<span class="pronto">${quedan ? t("se borra en {tiempo}", { tiempo: MR.plural(quedan, "día", "días") }) : t("se borra hoy")}</span>`}</span>
                </div>
                <div class="fila-acciones">
                  <button type="button" class="boton secundario pequeno" data-accion="recuperar" onClick=${function () { restaurar(f); }}><${Icono} n="restaurar" t=${15} />${t("Recuperar")}</button>
                  <button type="button" class="boton-icono" aria-label=${t("Borrar para siempre: {titulo}", { titulo: f.titulo })} onClick=${function () { eliminar(f); }}><${Icono} n="papelera" t=${18} /></button>
                </div>
              </div>`;
            })}
          </div>`}
    </div>`;
  };
})();
