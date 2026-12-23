/* Resumen: qué has hecho en un año, o en todos.
   Las cuentas van aparte y sin pantalla (MR.resumen), para poder probarlas solas. */
(function () {
  var MR = window.MR, U = MR.ui, V = MR.vistas;
  var P = MR.P, html = P.html, useState = P.useState, useMemo = P.useMemo;
  var Icono = U.Icono, t = MR.t;
  var R = MR.resumen = {};

  /* ======================= cuentas (sin pantalla) ======================= */
  function hayNumero(v) { return typeof v === "number" && isFinite(v) && v > 0; }
  function cuentan(fichas) {
    return fichas.filter(function (f) { return !f.borrado && f.estado !== "pendiente" && MR.entendida(f); });
  }
  /* Los años con algo que contar, del más nuevo al más antiguo. Lo que está en curso todavía no es de ningún año. */
  R.anios = function (fichas) {
    var a = {};
    cuentan(fichas).forEach(function (f) {
      if (!MR.enMarcha(f.estado) && MR.fechaPrincipal(f)) a[MR.anioDe(MR.fechaPrincipal(f))] = true;
      MR.vecesDe(f).forEach(function (v) { if (MR.fechaValida(v.fecha)) a[MR.anioDe(v.fecha)] = true; });
    });
    return Object.keys(a).sort().reverse();
  };
  /* Lo leído de una obra: { u: "pagina" | "capitulo" | "tomo", n } o null. Si está terminada vale su total; si no, por dónde se iba.
     El total del manga es un texto («27 tomos», «179 capítulos»): sin unidad escrita no se sabe qué cuenta, y no se usa. */
  R.leido = function (f) {
    var d = f.det || {}, pr = MR.progreso(f);
    if (!pr || pr.llano || f.categoria === "series") return null;
    if (f.estado === "terminado") {
      if (hayNumero(d.paginas)) return { u: "pagina", n: d.paginas };
      if (hayNumero(d.capitulos)) return { u: "capitulo", n: d.capitulos };
      var m = /^\s*(\d+)\s*([a-zà-ú]*)/i.exec(d.total === undefined || d.total === null ? "" : String(d.total));
      if (m && +m[1] > 0) {
        if (/^tom/i.test(m[2])) return { u: "tomo", n: +m[1] };
        if (/^cap/i.test(m[2]) || (!m[2] && f.categoria === "manhwa")) return { u: "capitulo", n: +m[1] };
      }
    }
    return hayNumero(pr.n) && pr.u !== "porcentaje" ? { u: pr.u, n: pr.n } : null;
  };
  /* Los días de un viaje, los dos extremos incluidos. Solo si se saben los días exactos; si no, 0. */
  R.diasDeViaje = function (f) {
    var a = f.inicio || f.fin, b = f.fin || f.inicio;
    if (!a || a.length < 10 || b.length < 10) return 0;
    return Math.max(1, MR.tiempo.deFecha(b) - MR.tiempo.deFecha(a) + 1);
  };
  function media(notas) { return notas.length ? notas.reduce(function (s, n) { return s + n; }, 0) / notas.length : null; }
  /* De más a menos veces; con las mismas, por orden alfabético. */
  function masRepetidos(textos) {
    var m = new Map();
    textos.forEach(function (x) { var k = MR.normalizar(x), o = m.get(k); if (o) o.n++; else m.set(k, { texto: x, n: 1, clave: k }); });
    return Array.from(m.values()).sort(function (a, b) { return b.n - a.n || MR.comparar(a.texto, b.texto); });
  }
  /* Las cuentas de un año («2024») o de todos (""). Una fecha aproximada cuenta en su año; una repetición, en el año en
     que pasó; y lo pendiente no cuenta. Lo que no tiene fecha solo sale en el total.
     Los «ids» dicen qué fichas hay detrás de cada cifra: son los que enseña la lista al tocarla. */
  R.cuentas = function (fichas, anio) {
    function toca(fecha) { return !anio || (!!fecha && MR.anioDe(fecha) === anio); }
    var r = { terminadas: 0, repeticiones: 0, abandonadas: 0, enCurso: 0, media: null, categorias: [], notas: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], idsNota: [[], [], [], [], [], [], [], [], [], [], []],
      mejores: [], idsMejores: [], horas: 0, juegos: 0, paginas: 0, capitulos: 0, tomos: 0, sitios: 0, cocina: null, gastoSitios: 0,
      viajes: 0, dias: 0, paises: 0, gastoViajes: 0, personas: [] };
    var porCat = {}, puntuadas = [], cocinas = [], paises = [], personas = [], idsPersona = {}, idsJuegos = [];   /* (una expansión es parte de su juego: no suma otro) */
    function apuntar(ids, id) { if (ids.indexOf(id) < 0) ids.push(id); }
    function cat(id) { return porCat[id] || (porCat[id] = { id: id, n: 0, repeticiones: 0, notas: [], ids: [] }); }
    function puntuar(f, nota, fecha) {
      if (nota === null || nota === undefined) return;
      cat(f.categoria).notas.push(nota);
      puntuadas.push({ ficha: f, nota: nota, fecha: fecha || "" });
    }
    cuentan(fichas).forEach(function (f) {
      var d = f.det || {}, marcha = MR.enMarcha(f.estado), fecha = MR.fechaPrincipal(f);
      MR.vecesDe(f).forEach(function (v) {
        if (!toca(v.fecha)) return;
        r.repeticiones++; cat(f.categoria).repeticiones++; apuntar(cat(f.categoria).ids, f.id);
        puntuar(f, v.nota, v.fecha);
      });
      if (marcha ? !!anio : !toca(fecha)) return;
      if (marcha) r.enCurso++;
      if (f.estado === "abandonado") r.abandonadas++;
      /* las horas y lo leído cuentan también si se dejó a medias (y, en el total, si aún está en curso) */
      if (f.categoria === "videojuegos" && hayNumero(d.horas)) { r.horas += d.horas; apuntar(idsJuegos, (MR.juegoDe(f, fichas) || f).id); }
      var l = R.leido(f);
      if (l) r[{ pagina: "paginas", capitulo: "capitulos", tomo: "tomos" }[l.u]] += l.n;
      if (f.estado !== "terminado") return;
      r.terminadas++; cat(f.categoria).n++; apuntar(cat(f.categoria).ids, f.id);
      puntuar(f, f.nota, fecha);
      personas = personas.concat(f.con || []);
      (f.con || []).forEach(function (x) { var k = MR.normalizar(x); apuntar(idsPersona[k] || (idsPersona[k] = []), f.id); });
      if (f.categoria === "comer") {
        r.sitios++; cocinas = cocinas.concat(MR.listaDe(d.cocina).map(String));
        if (hayNumero(d.gasto)) r.gastoSitios += d.gasto;
      } else if (f.categoria === "viajes") {
        r.viajes++; r.dias += R.diasDeViaje(f);
        if (typeof d.pais === "string" && d.pais.trim()) paises.push(d.pais.trim());
        if (hayNumero(d.gasto)) r.gastoViajes += d.gasto;
      }
    });
    r.categorias = MR.CATEGORIAS.filter(function (c) { return porCat[c.id]; }).map(function (c) {
      var x = porCat[c.id];
      return { id: c.id, n: x.n, repeticiones: x.repeticiones, media: media(x.notas), ids: x.ids };
    });
    r.juegos = idsJuegos.length;
    r.media = media(puntuadas.map(function (x) { return x.nota; }));
    puntuadas.forEach(function (x) { var i = Math.max(0, Math.min(10, Math.floor(x.nota))); r.notas[i]++; apuntar(r.idsNota[i], x.ficha.id); if (x.nota % 1) r.conMedios = true; });
    var vistas = {};
    r.mejores = puntuadas.sort(function (a, b) { return b.nota - a.nota || MR.claveFecha(b.fecha).localeCompare(MR.claveFecha(a.fecha)); })
      .filter(function (x) { if (vistas[x.ficha.id]) return false; vistas[x.ficha.id] = true; return true; });
    r.idsMejores = r.mejores.map(function (x) { return x.ficha.id; });
    r.mejores = r.mejores.slice(0, 5);
    r.cocina = masRepetidos(cocinas)[0] || null;
    r.paises = masRepetidos(paises).length;
    r.personas = masRepetidos(personas).slice(0, 5);
    r.personas.forEach(function (x) { x.ids = idsPersona[x.clave]; });
    return r;
  };

  /* ======================= pantalla ======================= */
  var numero = MR.fmtMiles;
  function decimal(n) { return (Math.round(n * 10) / 10).toFixed(1).replace(".", ","); }
  var elegido = null;   /* el año que se miraba, mientras la web está abierta */

  function Cifra(p) {
    return html`<div class="cifra-resumen" data-cifra=${p.id}><b>${p.valor}</b><span>${p.texto}</span>${p.detalle && html`<small>${p.detalle}</small>`}</div>`;
  }

  V.Resumen = function (p) {
    var anios = useMemo(function () { return R.anios(p.fichas); }, [p.fichas]);
    var actual = String(new Date().getFullYear());
    var est = useState(elegido), sel = est[0], setSel = est[1];
    /* de entrada, este año; si aún no hay nada, todos */
    var anio = sel !== null && (sel === "" || anios.indexOf(sel) >= 0) ? sel : anios.indexOf(actual) >= 0 ? actual : "";
    var r = useMemo(function () { return R.cuentas(p.fichas, anio); }, [p.fichas, anio]);
    function elegir(a) { elegido = a; setSel(a); }
    /* Tocar una cifra abre la lista con las fichas que hay detrás. */
    function ver(ruta, cuales, ids, orden) { p.verGrupo(ruta, { texto: cuales + " · " + (anio || t("Todo")), ids: ids, orden: orden }); }

    var cabecera = html`<div class="cabecera-pagina"><div><h1 class="titulo-pagina">${t("Resumen")}</h1></div>
      ${anio && html`<button type="button" class="boton secundario" data-accion="imagen" onClick=${function () { p.verImagen({ anio: anio, cuentas: r, cifras: cifras.filter(function (c) { return c.id !== "sitios" && c.id !== "viajes"; }) }); }}><${Icono} n="descargar" t=${16} />${t("Crear imagen")}</button>`}</div>`;
    if (!anios.length && !r.terminadas && !r.enCurso && !r.abandonadas) {
      return html`<div class="pagina">${cabecera}
        <${V.Vacio} titulo=${t("Todavía no hay nada que resumir")} anadir=${p.anadir} conEjemplos=${!p.fichas.length && !p.provisional} texto=${t("Cuando apuntes algo terminado o visitado, aquí verás cuánto has hecho cada año y qué te ha gustado más.")} />
      </div>`;
    }
    var maxCat = Math.max.apply(null, [1].concat(r.categorias.map(function (c) { return c.n + c.repeticiones; })));
    var maxNota = Math.max.apply(null, [1].concat(r.notas));
    /* El reparto empieza en el 5, o más abajo si hay alguna nota menor: lo vacío de la izquierda no dice nada. */
    var menor = r.notas.findIndex(function (n) { return n > 0; }), desdeNota = menor < 0 ? 5 : Math.min(5, menor);
    var maxPersona = r.personas.length ? r.personas[0].n : 1;
    var hayNotas = r.media !== null;
    /* con menos de cinco notas el reparto no dice nada que no diga ya «Lo mejor puntuado» */
    var conNota = r.notas.reduce(function (s, n) { return s + n; }, 0);
    /* Si es de una sola categoría y todo sale ya en «Lo mejor puntuado», repartirlo por categorías lo repite. */
    var repite = r.categorias.length === 1 && r.categorias[0].ids.every(function (id) { return r.mejores.some(function (x) { return x.ficha.id === id; }); });
    var cifras = [];
    if (r.horas) cifras.push({ id: "horas", valor: numero(r.horas), texto: t("horas jugadas"), detalle: MR.plural(r.juegos, "videojuego", "videojuegos") });
    if (r.paginas) cifras.push({ id: "paginas", valor: numero(r.paginas), texto: t("páginas leídas") });
    if (r.capitulos) cifras.push({ id: "capitulos", valor: numero(r.capitulos), texto: t("capítulos leídos") });
    if (r.tomos) cifras.push({ id: "tomos", valor: numero(r.tomos), texto: t("tomos leídos") });
    if (r.sitios) cifras.push({ id: "sitios", valor: numero(r.sitios), texto: r.sitios === 1 ? t("sitio de comer") : t("sitios de comer"),
      detalle: [r.gastoSitios ? numero(r.gastoSitios) + " €" : "", r.cocina ? t("Lo que más: {cocina}", { cocina: MR.tOp(r.cocina.texto) }) : ""].filter(Boolean).join(" · ") });
    if (r.viajes) cifras.push({ id: "viajes", valor: numero(r.viajes), texto: r.viajes === 1 ? t("viaje") : t("viajes"),
      detalle: [r.dias ? MR.plural(r.dias, "día", "días") : "", r.paises ? MR.plural(r.paises, "país", "países") : "", r.gastoViajes ? numero(r.gastoViajes) + " €" : ""].filter(Boolean).join(" · ") });

    return html`<div class="pagina" data-resumen-anio=${anio || "todo"}>
      ${cabecera}
      <div class="faceta" role="group" aria-label=${t("Año")}><div class="faceta-ops">
        <button type="button" class="opcion" data-anio="" aria-pressed=${!anio} onClick=${function () { elegir(""); }}>${t("Todo")}</button>
        ${anios.map(function (a) { return html`<button type="button" class="opcion" key=${a} data-anio=${a} aria-pressed=${anio === a} onClick=${function () { elegir(a); }}>${a}</button>`; })}
      </div></div>

      <div class="cifras-resumen principales">
        <${Cifra} id="terminadas" valor=${numero(r.terminadas)} texto=${r.terminadas === 1 ? t("terminada o visitada") : t("terminadas o visitadas")} />
        ${conNota > 1 && html`<${Cifra} id="media" valor=${decimal(r.media)} texto=${t("nota media")} />`}
        ${r.repeticiones > 0 && html`<${Cifra} id="repeticiones" valor=${numero(r.repeticiones)} texto=${r.repeticiones === 1 ? t("repetición") : t("repeticiones")} />`}
        ${r.abandonadas > 0 && html`<${Cifra} id="abandonadas" valor=${numero(r.abandonadas)} texto=${r.abandonadas === 1 ? t("abandonada") : t("abandonadas")} />`}
      </div>

      <div class="resumen-cols">
        ${r.categorias.length > 0 && !repite && html`<section class="seccion" data-seccion="categorias">
          <div class="seccion-cab"><h2>${t("Por categoría")}</h2>${hayNotas && html`<span class="cuenta">${t("cuántas y nota media")}</span>`}</div>
          <div class=${"barras-resumen" + (maxCat > 1 ? "" : " sin-barras")}>${r.categorias.map(function (c) {
            var x = MR.cat(c.id), n = c.n + c.repeticiones;
            return html`<button type="button" class=${"barra-resumen c" + x.slot} key=${c.id} data-cat-resumen=${c.id} onClick=${function () { ver(x.ruta, t(x.nombre), c.ids); }}>
              <${U.Sello} categoria=${c.id} /><span class="nombre">${t(x.nombre)}</span>
              <span class="pista" aria-hidden="true"><i style=${"width:" + n / maxCat * 100 + "%"}></i></span>
              <b>${n}</b><span class="nota-media">${c.media === null ? "–" : decimal(c.media)}</span>
            </button>`;
          })}</div>
          ${r.repeticiones > 0 && html`<p class="ayuda">${t("Aquí las repeticiones también suman.")}</p>`}
        </section>`}

        ${conNota >= 5 && html`<section class="seccion" data-seccion="notas">
          <div class="seccion-cab"><h2>${t("Tus notas")}</h2></div>
          <ol class="reparto">${r.notas.map(function (n, i) {
            if (i < desdeNota) return null;
            return html`<li key=${i} data-nota=${i} data-n=${n}><button type="button" disabled=${!n} aria-label=${t("Nota {nota}: {fichas}", { nota: i, fichas: MR.plural(n, "ficha", "fichas") })}
              onClick=${function () { ver("fichas", t("Nota {n}", { n: i }), r.idsNota[i]); }}>
              <span class="cuantas">${n || ""}</span><i style=${"--parte:" + n / maxNota}></i><span class="cual">${i}</span></button></li>`;
          })}</ol>
          ${r.conMedios && html`<p class="ayuda">${t("Los medios puntos van con su entero: un 8,5 está en el 8.")}</p>`}
        </section>`}

        ${r.mejores.length > 0 && html`<section class="seccion" data-seccion="mejores">
          <div class="seccion-cab"><h2>${t("Lo mejor puntuado")}</h2>
            ${r.idsMejores.length > r.mejores.length && html`<button type="button" class="enlace" data-accion="mejores-todas" onClick=${function () { ver("fichas", t("Lo mejor puntuado"), r.idsMejores, "nota_desc"); }}>${t("Ver todas")}</button>`}</div>
          <div class="lista">${r.mejores.map(function (x) {
            return html`<button type="button" class="fila lt-enlace" key=${x.ficha.id} onClick=${function () { p.abrir(x.ficha.id); }}>
              <span class="lt-mini"><${U.Portada} ficha=${x.ficha} sinRotulo=${true} /></span>
              <span class="fila-cuerpo"><span class="fila-titulo">${x.ficha.titulo}</span><span class="fila-sub"><span class=${"lt-cat c" + MR.cat(x.ficha.categoria).slot}><${Icono} n=${MR.cat(x.ficha.categoria).icono} t=${13} />${t(MR.cat(x.ficha.categoria).singular)}</span><span>${x.fecha ? MR.fmtFecha(x.fecha) : t("Sin fecha")}</span></span></span>
              <b class="nota-resumen">${MR.fmtNota(x.nota)}</b></button>`;
          })}</div>
        </section>`}

        ${r.personas.length > 0 && html`<section class="seccion" data-seccion="personas">
          <div class="seccion-cab"><h2>${t("Con quién")}</h2></div>
          <div class=${"barras-resumen" + (maxPersona > 1 ? "" : " sin-barras")}>${r.personas.map(function (x) {
            return html`<button type="button" class="barra-resumen persona" key=${x.clave} data-persona=${x.texto} onClick=${function () { ver("fichas", t("Con {quien}", { quien: x.texto }), x.ids); }}>
              <span class="nombre">${x.texto}</span><span class="pista" aria-hidden="true"><i style=${"width:" + x.n / maxPersona * 100 + "%"}></i></span><b>${x.n}</b></button>`;
          })}</div>
        </section>`}
      </div>

      ${cifras.length > 0 && html`<section class="seccion" data-seccion="cifras">
        <div class="seccion-cab"><h2>${t("En cifras")}</h2></div>
        <div class="cifras-resumen">${cifras.map(function (c) { return html`<${Cifra} key=${c.id} ...${c} />`; })}</div>
      </section>`}

      <p class="ayuda">${anio
        ? t("Cada cosa cuenta en el año en que la acabaste, la dejaste o fuiste. Lo que tienes en curso y lo que no tiene fecha solo sale en «Todo».")
        : t("Lo pendiente no cuenta. Las horas y lo leído incluyen también lo que tienes en curso.")}</p>
    </div>`;
  };
})();
