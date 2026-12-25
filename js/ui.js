/* Piezas de interfaz compartidas. */
(function () {
  var MR = window.MR;
  var P = window.htmPreact;
  var html = P.html, useState = P.useState, useEffect = P.useEffect, useLayoutEffect = P.useLayoutEffect, useRef = P.useRef;
  MR.P = P;
  var U = MR.ui = {};
  var t = MR.t;

  U.Icono = function (p) {
    var t = p.t || 20;
    return html`<svg class="icono" width=${t} height=${t} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"
      dangerouslySetInnerHTML=${{ __html: MR.ICONOS[p.n] || "" }}></svg>`;
  };
  var Icono = U.Icono;

  /* Portada generada: color de la categoría, un motivo que depende del título y el título en grande. */
  function tamanoTitulo(titulo) {
    var palabras = String(titulo || "").split(/\s+/);
    var larga = palabras.reduce(function (m, w) { return Math.max(m, w.length); }, 1);
    var total = String(titulo || "").length;
    var porTotal = total <= 8 ? 25 : total <= 16 ? 20 : total <= 28 ? 16 : total <= 44 ? 13 : total <= 70 ? 11 : 9.5;
    var porPalabra = 84 / (larga * 0.54);
    return Math.max(7.5, Math.min(porTotal, porPalabra));
  }
  U.Portada = function (p) {
    var f = p.ficha, c = MR.cat(f.categoria);
    var est = useState(null), rota = est[0], setRota = est[1];
    var e2 = useState(0), repintar = e2[1];
    var foto = p.foto !== undefined ? p.foto : f.portada;
    var subida = MR.store.esIdPortada(foto);
    /* Una imagen subida se guarda aparte de la ficha y se pide la primera vez que hace falta. */
    useEffect(function () {
      if (!subida || MR.store.portadaLista(foto) !== null) return;
      var vivo = true;
      MR.store.cargarPortada(foto).then(function () { if (vivo) repintar(function (n) { return n + 1; }); });
      return function () { vivo = false; };
    }, [foto]);
    var src = subida ? (MR.store.portadaLista(foto) || "") : MR.store.esEnlacePortada(foto) ? foto : "";
    if (src && rota !== foto) {
      return html`<span class=${"portada con-foto c" + c.slot}>
        <img src=${src} alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onError=${function () { setRota(foto); }} />
        ${!p.sinRotulo && html`<span class="foto-sello"><${Icono} n=${c.icono} t=${14} /></span>`}
        ${f.favorito && html`<span class="foto-fav"><${Icono} n="estrella" t=${14} /></span>`}
      </span>`;
    }
    var h = MR.hash(f.titulo);
    var anio = MR.anioDe(MR.ultimaFecha(f));
    return html`<span class=${"portada c" + c.slot + " m" + (h % 5)} style=${"--giro:" + (45 + (h >> 3) % 4 * 90) + "deg"}>
      <span class="portada-int">
        <span class="portada-arriba">
          <span><${Icono} n=${c.icono} /> ${p.sinRotulo ? "" : t(c.corto || c.singular)}</span>
          <span>${f.favorito && html`<${Icono} n="estrella" />`}<span class="anio-portada">${anio}</span></span>
        </span>
        <span class="portada-titulo" style=${"font-size:" + tamanoTitulo(f.titulo).toFixed(1) + "cqw"}>${f.titulo || t("Sin título")}</span>
      </span>
    </span>`;
  };

  /* Deja una imagen elegida por la persona lista para guardar: en JPEG y reducida hasta que pese poco
     (cabe de sobra en un documento de la base de datos y carga rápido en el móvil). */
  MR.prepararImagen = function (archivo) {
    return new Promise(function (ok, mal) {
      var url = URL.createObjectURL(archivo);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); ok(img); };
      img.onerror = function () { URL.revokeObjectURL(url); mal(new Error("no es una imagen")); };
      img.src = url;
    }).then(function (img) {
      var pasos = [[900, 0.85], [760, 0.8], [640, 0.76], [520, 0.7]];
      function aBlob(lado, calidad) {
        return new Promise(function (ok, mal) {
          try {
            var w = img.naturalWidth, h = img.naturalHeight;
            var k = Math.min(1, lado / Math.max(w, h));
            var lienzo = document.createElement("canvas");
            lienzo.width = Math.max(1, Math.round(w * k)); lienzo.height = Math.max(1, Math.round(h * k));
            var ctx = lienzo.getContext("2d");
            ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, lienzo.width, lienzo.height);
            ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height);
            lienzo.toBlob(function (b) { if (b) ok(b); else mal(new Error("sin imagen")); }, "image/jpeg", calidad);
          } catch (e) { mal(e); }
        });
      }
      function intento(i) {
        return aBlob(pasos[i][0], pasos[i][1]).then(function (b) {
          return b.size <= 480000 || i === pasos.length - 1 ? b : intento(i + 1);
        });
      }
      return intento(0);
    });
  };

  /* Baja un archivo hecho en el dispositivo */
  MR.descargar = function (blob, nombre) {
    var enlace = document.createElement("a"), dir = URL.createObjectURL(blob);
    enlace.href = dir; enlace.download = nombre;
    document.body.appendChild(enlace); enlace.click(); enlace.remove();
    setTimeout(function () { URL.revokeObjectURL(dir); }, 60000);
  };

  U.Sello = function (p) {
    var c = MR.cat(p.categoria);
    return html`<span class=${"sello c" + c.slot + (p.grande ? " grande" : "")}><${Icono} n=${c.icono} t=${p.grande ? 20 : 15} /></span>`;
  };

  /* La fila para elegir categoría, igual en todas las listas. elegidas: ids marcadas (ninguna: todas); elegir(id), o "" para todas.
     En el móvil se desliza: la marcada queda siempre a la vista. */
  U.Categorias = function (p) {
    var tira = useRef(null);
    useEffect(function () {
      var el = tira.current, b = el && el.querySelector("[aria-pressed='true']");
      if (b && p.elegidas.length < 2) el.scrollLeft = b.offsetLeft - el.offsetLeft - (el.clientWidth - b.offsetWidth) / 2;
    }, [p.elegidas.join(",")]);
    return html`<nav class="fichas-cats" aria-label=${t("Categorías")} ref=${tira}>
      <button type="button" class="ficha-cat todas" data-lista-cat="todas" aria-pressed=${!p.elegidas.length} onClick=${function () { p.elegir(""); }}>${p.todas || t("Todas")} <span class="cuenta">${p.total}</span></button>
      ${p.cats.map(function (c) {
        return html`<button type="button" class="ficha-cat" key=${c.id} data-lista-cat=${c.id} aria-pressed=${p.elegidas.indexOf(c.id) >= 0} onClick=${function () { p.elegir(c.id); }}>
          <${U.Sello} categoria=${c.id} />${t(c.nombre)} <span class="cuenta">${p.cuentas[c.id] || 0}</span></button>`;
      })}
    </nav>`;
  };

  /* Elegir la categoría y el estado de lo que se apunta. ElegirCategoria: valor, elegir(id), titulo, plegada (de entrada solo se ve la
     puesta) y plegar (se pliega al elegir). ElegirEstado: categoria, valor, elegir(id). */
  U.ElegirCategoria = function (p) {
    var e = useState(!p.plegada), abierta = e[0], abrir = e[1], cat = MR.cat(p.valor);
    return html`<fieldset class="campo"><legend>${p.titulo || t("Categoría")}</legend>
      ${!abierta ? html`<div class=${"cat-puesta c" + cat.slot}><span><${Icono} n=${cat.icono} t=${20} />${t(cat.nombre)}</span>
          <button type="button" class="enlace" data-accion="cambiar-categoria" onClick=${function () { abrir(true); }}>${t("Cambiar")}</button></div>`
        : html`<div class="cats-form">${MR.CATEGORIAS.map(function (c) {
            return html`<button type="button" key=${c.id} class=${"cat-opcion c" + c.slot} data-cat=${c.id} aria-pressed=${p.valor === c.id}
              onClick=${function () { if (p.plegar) abrir(false); p.elegir(c.id); }}><${Icono} n=${c.icono} t=${22} />${t(c.nombre)}</button>`; })}</div>`}
    </fieldset>`;
  };
  U.ElegirEstado = function (p) {
    return html`<fieldset class="campo"><legend>${t("Estado")}</legend>
      <div class="opciones">${MR.cat(p.categoria).estados.map(function (e) {
        return html`<button type="button" class="opcion" key=${e} data-estado=${e} aria-pressed=${p.valor === e} onClick=${function () { p.elegir(e); }}>
          <${Icono} n=${MR.ESTADOS[e].icono} t=${15} />${MR.nombreEstado(p.categoria, e)}</button>`; })}</div>
    </fieldset>`;
  };

  /* (la nota que se enseña es la de la última vez: si se ha repetido y vuelto a puntuar, esa) */
  U.Nota = function (p) {
    var f = p.ficha, n = MR.notaDe(f);
    if (n === null || n === undefined) return null;
    var v = MR.veredicto(MR.veredictoDe(f));
    return html`<span class="nota" title=${MR.nombreVeredicto(v, f.estado)}>${MR.fmtNota(n)}${v && html`<${Icono} n=${v.icono} t=${15} />`}</span>`;
  };

  U.Estado = function (p) {
    var f = p.ficha, e = MR.ESTADOS[f.estado];
    if (!e) return null;
    return html`<span class="pildora"><${Icono} n=${e.icono} t=${13} />${MR.nombreEstado(f.categoria, f.estado)}</span>`;
  };

  U.Tarjeta = function (p) {
    var f = p.ficha, laNota = MR.notaDe(f);
    var nota = laNota !== null && laNota !== undefined;
    var acabada = MR.ultimaFecha(f);   /* la fecha, como la nota, ya dice que está terminada */
    /* mientras se está en ello, por dónde vas: «Cap. 245», «T2 · Cap. 5», «12 h» */
    var pr = MR.enMarcha(f.estado) ? MR.progreso(f) : null;
    var voy = MR.textoProgreso(pr, true);
    var etiqueta = f.titulo + ", " + t(MR.cat(f.categoria).singular) + (nota ? ", " + t("nota {n}", { n: MR.fmtNota(laNota) }) : "") + ", " + MR.nombreEstado(f.categoria, f.estado)
      + (voy ? ", " + MR.minus(MR.textoProgreso(pr)) : "");
    /* p.elegida: solo mientras se eligen varias (true o false); entonces p.abrir la pone o la quita */
    var eligiendo = p.elegida !== undefined;
    return html`<button type="button" class=${"tarjeta" + (p.elegida ? " elegida" : "")} onClick=${function () { p.abrir(f.id); }} aria-label=${etiqueta}
      aria-pressed=${eligiendo ? p.elegida : undefined} disabled=${eligiendo && !MR.entendida(f)}>
      ${eligiendo && html`<span class="marca-elegir">${p.elegida && html`<${Icono} n="hecho" t=${16} />`}</span>`}
      <${U.Portada} ficha=${f} sinRotulo=${p.sinCategoria} />
      ${f.portada && html`<span class="tarjeta-titulo">${f.titulo}</span>`}
      <span class="tarjeta-pie">
        ${nota && html`<${U.Nota} ficha=${f} />`}
        ${(f.estado !== "terminado" || !(nota || acabada)) && !(voy && (nota || p.sinEstado)) && html`<${U.Estado} ficha=${f} />`}
        ${voy && html`<span class="voy" data-voy="1">${voy}</span>`}
        ${f.estado === "terminado" && acabada && html`<span class="fecha">${MR.fmtFecha(acabada)}</span>`}
      </span>
    </button>`;
  };

  /* Deslizador de nota (0 a 10, de medio en medio). valor puede ser null. */
  U.ControlNota = function (p) {
    var v = p.valor;
    var vacio = v === null || v === undefined;
    var mostrado = vacio ? 7 : v;
    function poner(n) { p.alCambiar(Math.max(0, Math.min(10, Math.round(n * 2) / 2))); }
    var deslizador = html`<input type="range" id=${p.id} class=${"deslizador" + (vacio ? " sin-valor" : "")} min="0" max="10" step="0.5"
      value=${mostrado} style=${"--lleno:" + (vacio ? 0 : mostrado * 10) + "%"}
      aria-label=${p.etiqueta || t("Nota")} aria-valuetext=${vacio ? t("Sin nota") : MR.fmtNota(v)}
      onInput=${function (e) { poner(parseFloat(e.target.value)); }}
      onPointerDown=${function () { if (vacio) poner(7); }} />`;
    if (p.compacta) {
      return html`<div class="nota-control compacta">
        <label class="sub-etq" for=${p.id}>${p.etiqueta}</label>
        ${deslizador}
        <span class="sub-valor">${vacio ? "–" : MR.fmtNota(v)}</span>
        <button type="button" class="boton-icono" aria-label=${t("Quitar la nota de {cosa}", { cosa: p.etiqueta })} disabled=${vacio}
          style=${vacio ? "visibility:hidden" : ""} onClick=${function () { p.alCambiar(null); }}><${Icono} n="cerrar" t=${16} /></button>
      </div>`;
    }
    return html`<div class="nota-control">
      <div class="nota-arriba">
        ${!vacio && html`<span class="nota-cifra">${MR.fmtNota(v)}</span>`}
        <span class="nota-texto">${vacio ? t("Sin nota todavía") : MR.textoLeyenda(p.leyenda || {}, v)}</span>
      </div>
      <div class="nota-fila">
        <button type="button" class="paso" aria-label=${t("Medio punto menos")} onClick=${function () { poner(vacio ? 7 : v - 0.5); }}>−</button>
        ${deslizador}
        <button type="button" class="paso" aria-label=${t("Medio punto más")} onClick=${function () { poner(vacio ? 7 : v + 0.5); }}>+</button>
      </div>
      ${!vacio && !p.sinPie && html`<div class="nota-pie"><button type="button" class="enlace" onClick=${function () { p.alCambiar(null); }}>${t("Quitar la nota")}</button></div>`}
    </div>`;
  };

  U.Veredictos = function (p) {
    return html`<fieldset>
      <legend class="solo-lector">${t("Veredicto")}</legend>
      <div class="opciones veredictos">
        ${MR.VEREDICTOS.map(function (v) {
          return html`<button type="button" class="opcion" key=${v.id} data-veredicto=${v.id} aria-pressed=${p.valor === v.id} onClick=${function () { p.elegir(v.id); }}>
            <${Icono} n=${v.icono} t=${15} />${MR.nombreVeredicto(v, p.estado)}</button>`;
        })}
      </div>
    </fieldset>`;
  };

  /* Fecha con tres precisiones: día exacto, mes y año, o solo año.
     Lo que se ve sale siempre de la fecha guardada; aparte solo se recuerda la precisión elegida mientras
     no hay fecha y el año que se está tecleando a medias. Así no hay nada que sincronizar con retraso. */
  U.EntradaFecha = function (p) {
    var valor = p.valor || "";
    var est = useState(MR.precision(valor) || "dia"), precElegida = est[0], setPrec = est[1];
    var estA = useState(null), medio = estA[0], setMedio = estA[1];   /* { txt, para }: año a medio escribir y sobre qué fecha */
    var prec = valor ? MR.precision(valor) : precElegida;
    var anioTxt = medio && medio.para === valor ? medio.txt : (valor ? valor.slice(0, 4) : "");
    var hoy = MR.hoy();
    function poner(v, precision) { setPrec(precision); setMedio(null); p.alCambiar(v); }
    function cambiarPrecision(nueva) {
      var base = valor || hoy;
      var v = nueva === "anio" ? base.slice(0, 4) : nueva === "mes" ? (base.length >= 7 ? base.slice(0, 7) : base.slice(0, 4) + "-01")
        : (base.length >= 10 ? base : base.length >= 7 ? base + "-01" : base + "-01-01");
      poner(v, nueva);
    }
    function ponerAnio(txt) {
      var v = /^\d{4}$/.test(txt) ? txt + (prec === "mes" ? "-" + ((valor && valor.slice(5, 7)) || hoy.slice(5, 7)) : "") : "";
      if (v && MR.fechaValida(v)) poner(v, prec);
      else setMedio({ txt: txt, para: valor });
    }
    function ponerMes(m) {
      var a = /^\d{4}$/.test(anioTxt) && MR.fechaValida(anioTxt + "-" + m) ? anioTxt : (valor ? valor.slice(0, 4) : hoy.slice(0, 4));
      poner(a + "-" + m, "mes");
    }
    var precisiones = [["dia", t("Día")], ["mes", t("Mes")], ["anio", t("Año")]];
    return html`<fieldset class="campo fecha-entrada">
      <legend>${p.etiqueta}</legend>
      <div class="precision" role="group" aria-label=${t("Precisión de la fecha: {cosa}", { cosa: p.etiqueta })}>
        ${precisiones.map(function (x) {
          return html`<button type="button" key=${x[0]} aria-pressed=${prec === x[0]} onClick=${function () { cambiarPrecision(x[0]); }}>${x[1]}</button>`;
        })}
      </div>
      <div class="fecha-fila">
        ${prec === "dia" && html`<input class="entrada" type="date" id=${p.id} aria-label=${p.etiqueta} value=${valor.length >= 10 ? valor : ""} min="1950-01-01" max="2100-12-31"
          onInput=${function (e) { var v = e.target.value; if (!v) poner(null, "dia"); else if (MR.fechaValida(v)) poner(v, "dia"); }} />`}
        ${prec === "mes" && html`<select id=${p.id} aria-label=${t("Mes: {cosa}", { cosa: p.etiqueta })} value=${valor.length >= 7 ? valor.slice(5, 7) : ""}
          onChange=${function (e) { if (e.target.value) ponerMes(e.target.value); }}>
          ${valor.length < 7 && html`<option value="">${t("Mes")}</option>`}
          ${MR.mesesLargos().map(function (m, i) { var n = (i < 9 ? "0" : "") + (i + 1); return html`<option key=${n} value=${n}>${m}</option>`; })}
        </select>`}
        ${prec !== "dia" && html`<input class="entrada" type="number" inputmode="numeric" id=${prec === "anio" ? p.id : p.id + "-anio"} aria-label=${t("Año: {cosa}", { cosa: p.etiqueta })}
          placeholder=${t("Año")} min="1950" max="2100" value=${anioTxt} onInput=${function (e) { ponerAnio(e.target.value); }} />`}
        ${valor !== hoy && (prec === "dia" || !valor) && html`<button type="button" class="boton secundario pequeno" onClick=${function () { poner(hoy, "dia"); }}>${t("Hoy")}</button>`}
        ${valor && p.opcional && html`<button type="button" class="boton secundario pequeno" onClick=${function () { poner(null, prec); }}>${t("Quitar")}</button>`}
      </div>
      ${valor && prec !== "dia" && html`<span class="ayuda">${t("Se guardará como fecha aproximada: {fecha}.", { fecha: MR.fmtFecha(valor) })}</span>`}
    </fieldset>`;
  };

  /* Lista de valores cortos (etiquetas, personas) con sugerencias de lo ya usado. */
  U.EntradaChips = function (p) {
    var est = useState(""), txt = est[0], setTxt = est[1];
    var valores = p.valores || [];
    function anadir(bruto) {
      var v = String(bruto || "").trim().replace(/,+$/, "").trim();
      setTxt("");
      if (!v) return;
      var existe = valores.some(function (x) { return MR.normalizar(x) === MR.normalizar(v); });
      if (!existe) p.alCambiar(valores.concat([v]));
    }
    function quitar(i) { p.alCambiar(valores.filter(function (_, j) { return j !== i; })); }
    var libres = (p.sugerencias || []).filter(function (s) {
      return !valores.some(function (x) { return MR.normalizar(x) === MR.normalizar(s); });
    });
    /* las de siempre, a un toque (con «propias», solo esas); al escribir, todas las que casan */
    var buscado = MR.normalizar(txt).trim();
    var aMano = libres.filter(function (s) { return buscado ? MR.normalizar(s).indexOf(buscado) >= 0 : !p.propias || p.propias.has(s); }).slice(0, 5);
    return html`<div class="campo">
      <label for=${p.id}>${p.etiqueta}</label>
      <div class="chips">
        ${valores.map(function (v, i) {
          return html`<span class="chip" key=${v}>${v}<button type="button" aria-label=${t("Quitar {cosa}", { cosa: v })} onClick=${function () { quitar(i); }}><${Icono} n="cerrar" t=${14} /></button></span>`;
        })}
        <input id=${p.id} type="text" value=${txt} placeholder=${valores.length ? "" : p.marcador || ""} list=${p.id + "-lista"} autocomplete="off" enterkeyhint="done"
          onInput=${function (e) { var v = e.target.value; if (/,\s*$/.test(v)) anadir(v); else setTxt(v); }}
          onKeyDown=${function (e) {
            if (e.key === "Enter") { e.preventDefault(); anadir(txt); }
            else if (e.key === "Backspace" && !txt && valores.length) quitar(valores.length - 1);
          }}
          onBlur=${function () { anadir(txt); }} />
        <datalist id=${p.id + "-lista"}>${libres.slice(0, 40).map(function (s) { return html`<option key=${s} value=${s}></option>`; })}</datalist>
      </div>
      ${aMano.length > 0 && html`<div class="opciones usadas" role="group" aria-label=${t("Las que más usas")}>
        ${aMano.map(function (s) {   /* (sin quitar el foco del campo: lo que hubiera a medio escribir era para buscarla) */
          return html`<button type="button" class="opcion" key=${s} data-usada=${s} onMouseDown=${function (e) { e.preventDefault(); }} onClick=${function () { anadir(s); }}><${Icono} n="mas" t=${13} />${s}</button>`;
        })}
      </div>`}
      ${p.ayuda && html`<span class="ayuda">${p.ayuda}</span>`}
    </div>`;
  };

  /* Capas: lo que está abierto encima de la página (una hoja o un diálogo), de abajo arriba.
     El botón atrás (del navegador o del móvil) y la tecla Escape cierran la de más arriba, con su «cerrar» de siempre.
     Para que «atrás» no cambie de sección, mientras hay algo abierto el historial lleva una entrada de más con la
     misma dirección, que es la que se gasta al ir atrás. Si se cierra de otra manera (la X, Escape, al guardar),
     esa entrada se retira sola: así el siguiente «atrás» lleva a la sección anterior y no reabre nada. */
  var capas = [], retirando = false, cita = 0, reloj = 0, enEspera = [], desde = "", destino = null;
  function hayEntrada() { var s = window.history.state; return !!(s && s.capa); }
  function ajustar() {
    clearTimeout(cita); cita = 0;
    if (retirando) return;   /* se ajusta cuando la entrada acabe de retirarse */
    try {
      if (capas.length && !hayEntrada()) window.history.pushState({ capa: true }, "");
      else if (!capas.length && hayEntrada()) {
        retirando = true; desde = window.location.hash;
        window.history.back();
        /* (si el navegador no llegara a ir atrás, no se queda esperando) */
        reloj = setTimeout(function () { try { window.history.replaceState(null, ""); } catch (e) {} retirada(); }, 1000);
        return;
      }
    } catch (e) { console.warn("historial", e); }
    if (destino !== null) { var d = destino; destino = null; if (window.location.hash !== d) window.location.hash = d; }
    var lista = enEspera; enEspera = [];
    lista.forEach(function (fn) { fn(); });
  }
  function retirada() { clearTimeout(reloj); retirando = false; ajustar(); }
  /* (se mira un instante después: al pasar de la ficha a su formulario una capa se va y otra llega a la vez) */
  function citar() { if (!cita) cita = setTimeout(ajustar, 0); }
  function cerrarLaDeArriba() { if (capas.length) capas[capas.length - 1].cerrar(); }
  /* Mientras hay una capa abierta, lo de detrás no se puede enfocar ni tocar, ni lo lee un lector de pantalla.
     Los avisos se libran: sus botones («Deshacer», «Actualizar») se tienen que poder pulsar siempre. */
  function aislar() {
    var arriba = capas.length ? capas[capas.length - 1].el : null;
    Array.prototype.forEach.call(document.querySelectorAll(".app > *"), function (el) {
      el.inert = !!arriba && el !== arriba && !el.classList.contains("avisos");
    });
  }
  window.addEventListener("popstate", function () {
    if (retirando) {
      /* Mientras la entrada se retira, la dirección puede cambiar por otro lado (escrita a mano, sin pasar por
         MR.capas.despues). El navegador deshace ese cambio al completar el «atrás»: se apunta y se rehace después. */
      if (window.location.hash !== desde) destino = window.location.hash; else retirada();
      return;
    }
    cerrarLaDeArriba();
    citar();   /* si sigue abierta (pregunta antes de descartar), la entrada vuelve a ponerse */
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") cerrarLaDeArriba(); });
  MR.capas = {
    hay: function () { return capas.length > 0; },
    /* capa: { cerrar, el } (el: su elemento, hijo directo de .app). Devuelve la función que la quita. */
    poner: function (capa) {
      capas.push(capa); aislar(); citar();
      return function () { capas = capas.filter(function (x) { return x !== capa; }); aislar(); citar(); };
    },
    /* Cambiar de sección espera a que el historial esté en su sitio (retirar la entrada tarda un instante). */
    despues: function (fn) {
      if (cita) ajustar();
      if (retirando) enEspera.push(fn); else fn();
    }
  };
  citar();   /* (una recarga con algo abierto deja la entrada de más: se retira) */

  /* Hoja: pantalla completa en móvil, ventana centrada en ordenador. */
  U.Hoja = function (p) {
    var ref = useRef(null);
    /* siempre el «cerrar» del último pintado, que es el que sabe si hay algo escrito */
    var cerrar = useRef(null);
    cerrar.current = p.alCerrar;
    useLayoutEffect(function () {
      var previo = document.activeElement;
      var quitar = MR.capas.poner({ cerrar: function () { cerrar.current(); }, el: ref.current.parentNode });
      if (!ref.current.contains(document.activeElement)) ref.current.focus();
      return function () {
        quitar();
        if (previo && previo.focus) { try { previo.focus(); } catch (e) {} }
      };
    }, []);
    return html`<div class="hoja-fondo" onPaste=${p.alPegar} onKeyDown=${p.alTeclear} onMouseDown=${function (e) { if (e.target === e.currentTarget && p.cierraFuera) p.alCerrar(); }}>
      <section class="hoja" role="dialog" aria-modal="true" aria-label=${p.titulo} tabindex="-1" ref=${ref}>
        <header class="hoja-cab">
          <button type="button" class="boton-icono" aria-label=${t("Cerrar")} onClick=${p.alCerrar}><${Icono} n=${p.iconoCerrar || "cerrar"} /></button>
          <h2>${p.titulo}</h2>
          ${p.acciones}
        </header>
        <div class="hoja-cuerpo" id=${p.id}>${p.children}</div>
        ${p.pie && html`<footer class="hoja-pie">${p.pie}</footer>`}
      </section>
    </div>`;
  };

  /* Red para los errores al pintar: si lo de dentro falla, en su sitio sale un mensaje con un botón para recargar
     y el resto de la web sigue viva. de: qué se está enseñando (al cambiar, se vuelve a intentar).
     Con alCerrar, el mensaje sale en una hoja que se puede cerrar. */
  U.Red = function (p) {
    var red = P.useErrorBoundary(function (e) { console.error("al pintar", e); }), fallo = red[0], reintentar = red[1];
    useEffect(function () { if (fallo) reintentar(); }, [p.de]);
    if (!fallo) return p.children;
    var mensaje = html`<div class="vacio" role="alert" data-fallo="1">
      ${!p.alCerrar && html`<h3>${t("Algo ha fallado")}</h3>`}
      <p>${t("Esto no se ha podido enseñar. El resto de la web sigue funcionando; si vuelve a pasar, recarga la página.")}</p>
      <button type="button" class="boton secundario" data-accion="recargar" onClick=${function () { window.location.reload(); }}><${Icono} n="recargar" t=${16} />${t("Recargar")}</button>
    </div>`;
    return p.alCerrar ? html`<${U.Hoja} titulo=${t("Algo ha fallado")} alCerrar=${p.alCerrar}>${mensaje}</${U.Hoja}>` : html`<div class="pagina">${mensaje}</div>`;
  };

  /* Avisos breves y diálogo de confirmación (los del navegador no funcionan dentro de la página). */
  var avisos = [], oyenteAvisos = null, sig = 1;
  /* opciones.fijo: el aviso no se va solo, se queda hasta que se pulsa su botón o se cierra.
     opciones.clave: no se repite un aviso que ya está a la vista. */
  MR.avisar = function (texto, opciones) {
    opciones = opciones || {};
    if (opciones.clave && avisos.some(function (x) { return x.clave === opciones.clave; })) return;
    var a = { id: sig++, texto: texto, error: !!opciones.error, accion: opciones.accion || null, fijo: !!opciones.fijo, clave: opciones.clave || "" };
    /* dos iguales a la vez no se distinguen, y menos con «Deshacer»: se queda el último */
    avisos = avisos.filter(function (x) { return x.fijo || x.texto !== a.texto; }).concat([a]);
    while (avisos.length > 3) {
      var sobra = avisos.findIndex(function (x) { return !x.fijo; });
      avisos = avisos.filter(function (x, i) { return i !== (sobra < 0 ? 0 : sobra); });
    }
    if (oyenteAvisos) oyenteAvisos(avisos);
    if (a.fijo) return;
    setTimeout(function () {
      avisos = avisos.filter(function (x) { return x.id !== a.id; });
      if (oyenteAvisos) oyenteAvisos(avisos);
    }, Math.max(opciones.accion ? 8000 : opciones.error ? 7000 : 3200, texto.length * 90));   /* los largos, el rato de leerlos */
  };
  /* Al abrir el formulario: lo que ya se ha dicho no le tapa los campos (los errores y los fijos se quedan). */
  MR.quitarAvisos = function () {
    avisos = avisos.filter(function (x) { return x.fijo || x.error; });
    if (oyenteAvisos) oyenteAvisos(avisos);
  };
  /* Algo no se ha podido hacer: por qué, si se sabe, y qué hacer. */
  MR.avisarFallo = function (e, yMas) {
    MR.avisar(((e && e.mensaje) || t("No se ha podido completar. Vuelve a intentarlo.")) + (yMas ? " " + yMas : ""), { error: true });
  };
  U.Avisos = function () {
    var est = useState(avisos), lista = est[0], setLista = est[1];
    useEffect(function () { oyenteAvisos = setLista; setLista(avisos); return function () { oyenteAvisos = null; }; }, []);
    function quitar(a) { avisos = avisos.filter(function (x) { return x.id !== a.id; }); setLista(avisos); }
    return html`<div class="avisos" role="status" aria-live="polite">
      ${lista.map(function (a) {
        return html`<div class=${"aviso" + (a.error ? " error" : "") + (a.fijo ? " fijo" : "")} key=${a.id} data-aviso=${a.clave || null}>
          <span>${a.texto}</span>
          ${a.accion && html`<button type="button" data-aviso-accion="1" onClick=${function () { quitar(a); a.accion.hacer(); }}>${a.accion.texto}</button>`}
          ${a.fijo && html`<button type="button" class="aviso-cerrar" aria-label=${t("Más tarde")} title=${t("Más tarde")}
            onClick=${function () { quitar(a); }}><${Icono} n="cerrar" t=${16} /></button>`}
        </div>`;
      })}
    </div>`;
  };

  var oyenteDialogo = null;
  MR.confirmar = function (opciones) {
    return new Promise(function (resolver) {
      if (!oyenteDialogo) return resolver(false);
      oyenteDialogo(Object.assign({}, opciones, { resolver: resolver }));
    });
  };
  /* la pregunta de antes de cerrar algo a medio escribir */
  MR.descartar = function (cambios) {
    return MR.confirmar({ titulo: cambios ? t("¿Descartar los cambios?") : t("¿Descartar lo que has escrito?"), texto: t("Si lo descartas no se puede recuperar."),
      aceptar: t("Descartar"), cancelar: t("Seguir editando"), peligro: true });
  };
  U.Dialogo = function () {
    var est = useState(null), d = est[0], setD = est[1];
    var ref = useRef(null);
    useEffect(function () { oyenteDialogo = setD; return function () { oyenteDialogo = null; }; }, []);
    function cerrar(valor) { setD(null); d.resolver(valor); }
    useLayoutEffect(function () {
      if (!d) return;
      var previo = document.activeElement;
      var quitar = MR.capas.poner({ cerrar: function () { cerrar(false); }, el: ref.current.closest(".dialogo-fondo") });
      ref.current.focus();
      return function () {
        quitar();
        if (previo && previo.focus) { try { previo.focus(); } catch (e) {} }
      };
    }, [d]);
    if (!d) return null;
    return html`<div class="dialogo-fondo">
      <div class="dialogo" role="alertdialog" aria-modal="true" aria-label=${d.titulo}>
        <h2>${d.titulo}</h2>
        ${d.texto && html`<p>${d.texto}</p>`}
        <div class="acciones">
          <button type="button" class="boton secundario" ref=${ref} onClick=${function () { cerrar(false); }}>${d.cancelar || t("Cancelar")}</button>
          <button type="button" class=${"boton" + (d.peligro ? " peligro" : "")} onClick=${function () { cerrar(true); }}>${d.aceptar || t("Aceptar")}</button>
        </div>
      </div>
    </div>`;
  };
})();
