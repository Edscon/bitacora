/* El año en una imagen: un PNG de 1080 de ancho, y de 864 a 1350 de alto según lo que haya, con lo que dice el resumen, para guardarlo o compartirlo.
   Se dibuja en el dispositivo y no se envía a ningún sitio. No salen ni los gastos ni las personas. */
(function () {
  var MR = window.MR, U = MR.ui;
  var P = MR.P, html = P.html, useState = P.useState, useEffect = P.useEffect;
  var Icono = U.Icono, t = MR.t;
  var ANCHO = 1080, MARGEN = 80, UTIL = ANCHO - 2 * MARGEN;
  var TITULO = '"Big Shoulders Display", "Arial Narrow", Impact, sans-serif', TEXTO = '"Schibsted Grotesk", system-ui, sans-serif';

  /* El icono de una categoría, listo para dibujar. Si no se puede, se queda sin él. */
  function icono(nombre, color, lado) {
    return new Promise(function (ok) {
      var img = new Image();
      img.onload = function () { ok(img); };
      img.onerror = function () { ok(null); };
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + lado + '" height="' + lado + '" viewBox="0 0 24 24" fill="none" stroke="' + color
        + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + MR.ICONOS[nombre] + "</svg>");
    });
  }

  /* r: lo que devuelve MR.resumen.cuentas; cifras: [{ valor, texto }]. Devuelve el lienzo ya dibujado. */
  MR.imagenDelAnio = async function (anio, r, cifras) {
    var estilo = getComputedStyle(document.documentElement);
    function color(n) { return estilo.getPropertyValue("--" + n).trim(); }
    var cats = r.categorias.filter(function (c) { return c.n + c.repeticiones > 0; });
    /* Con pocas categorías caben más títulos */
    var mejores = r.mejores.slice(0, cats.length > 6 ? 3 : 5);
    var letras = "0123456789" + t("Lo mejor puntuado") + mejores.map(function (x) { return x.ficha.titulo; }).join("");
    await Promise.all(["800 40px " + TITULO, "500 30px " + TEXTO, "700 30px " + TEXTO].map(function (f) { return document.fonts.load(f, letras).catch(function () {}); }));
    var iconos = await Promise.all(cats.map(function (c) { var x = MR.cat(c.id); return icono(x.icono, color(x.slot === 4 ? "sobre-c4" : "sobre-claro"), 30); }));

    /* Cada fila mide lo mismo: si son pocas se ensanchan, y si no caben todas en 1350, se estrechan */
    var ARRIBA = 392, filas = cats.length + mejores.length, titulos = mejores.length ? 100 : 0, pie = cifras.length ? 72 : 0;
    var fijo = ARRIBA + titulos + pie + MARGEN - 16;
    var alto = Math.min(filas < 6 ? 104 : 82, (1350 - fijo) / Math.max(1, filas));
    var ALTO = Math.max(864, Math.round(fijo + alto * filas));

    var lienzo = document.createElement("canvas");
    lienzo.width = ANCHO; lienzo.height = ALTO;
    var ctx = lienzo.getContext("2d");
    ctx.fillStyle = color("fondo"); ctx.fillRect(0, 0, ANCHO, ALTO);
    ctx.textBaseline = "alphabetic";
    /* Escribe un texto y devuelve lo que ocupa. Si no cabe en «hueco», lo acorta con puntos suspensivos. */
    function escribir(texto, x, y, fuente, tono, lado, hueco) {
      ctx.font = fuente; ctx.fillStyle = color(tono); ctx.textAlign = lado || "left";
      var s = String(texto), letra = Array.from(s);
      while (hueco && letra.length > 1 && ctx.measureText(s).width > hueco) { letra.pop(); s = letra.join("").trim() + "…"; }
      ctx.fillText(s, x, y);
      return ctx.measureText(s).width;
    }
    function caja(x, y, w, h, radio, fondo) {
      ctx.fillStyle = fondo; ctx.beginPath();
      ctx.moveTo(x + radio, y); ctx.arcTo(x + w, y, x + w, y + h, radio); ctx.arcTo(x + w, y + h, x, y + h, radio);
      ctx.arcTo(x, y + h, x, y, radio); ctx.arcTo(x, y, x + w, y, radio); ctx.fill();
    }

    escribir(t("Bitácora").toUpperCase(), MARGEN, 116, "800 48px " + TITULO, "tinta-2");
    escribir(anio, MARGEN - 5, 324, "900 218px " + TITULO, "tinta");
    /* a la derecha del año, cuántas y la nota media */
    function grande(valor, texto, y) {
      escribir(valor, ANCHO - MARGEN, y, "800 82px " + TITULO, "tinta", "right");
      escribir(texto, ANCHO - MARGEN, y + 40, "500 27px " + TEXTO, "tinta-2", "right", 420);
    }
    var hechas = r.terminadas + r.repeticiones;
    grande(MR.fmtNumero(hechas), hechas === 1 ? t("terminada o visitada") : t("terminadas o visitadas"), 146);
    if (r.media !== null) grande((Math.round(r.media * 10) / 10).toFixed(1).replace(".", ","), t("nota media"), 284);

    var y = ARRIBA, max = Math.max.apply(null, [1].concat(cats.map(function (c) { return c.n + c.repeticiones; })));
    cats.forEach(function (c, i) {
      var x = MR.cat(c.id), n = c.n + c.repeticiones, medio = y + alto / 2;
      caja(MARGEN, medio - 24, 48, 48, 10, color("c" + x.slot));
      if (iconos[i]) ctx.drawImage(iconos[i], MARGEN + 9, medio - 15, 30, 30);
      escribir(t(x.nombre), MARGEN + 68, medio + 11, "700 31px " + TEXTO, "tinta", "left", 262);
      caja(MARGEN + 344, medio - 11, Math.max(22, (UTIL - 344 - 90) * n / max), 22, 6, color("c" + x.slot));
      escribir(MR.fmtNumero(n), ANCHO - MARGEN, medio + 15, "800 44px " + TITULO, "tinta", "right");
      y += alto;
    });
    if (mejores.length) {
      escribir(t("Lo mejor puntuado").toUpperCase(), MARGEN, y + 74, "800 46px " + TITULO, "tinta");
      y += titulos;
      mejores.forEach(function (m) {
        var medio = y + alto / 2;
        caja(MARGEN, medio - 9, 18, 18, 9, color("c" + MR.cat(m.ficha.categoria).slot));
        escribir(m.ficha.titulo || t("Sin título"), MARGEN + 38, medio + 11, "500 33px " + TEXTO, "tinta", "left", UTIL - 38 - 130);
        escribir(MR.fmtNota(m.nota), ANCHO - MARGEN, medio + 15, "800 44px " + TITULO, "tinta", "right");
        y += alto;
      });
    }
    /* Abajo, las cifras que quepan en una línea */
    if (cifras.length) {
      var frase = "";
      ctx.font = "500 28px " + TEXTO;
      cifras.forEach(function (c) { var s = (frase ? frase + "  ·  " : "") + c.valor + " " + c.texto; if (ctx.measureText(s).width <= UTIL) frase = s; });
      escribir(frase, MARGEN, ALTO - MARGEN + 8, "500 28px " + TEXTO, "tinta-2");
    }
    return lienzo;
  };

  /* La hoja con la imagen y lo que se puede hacer con ella. p: anio, cuentas, cifras, alCerrar */
  U.ImagenDelAnio = function (p) {
    var est = useState(null), hecha = est[0], setHecha = est[1];   /* { archivo, url }, o { fallo: true } */
    useEffect(function () {
      var viva = true, url = "";
      MR.imagenDelAnio(p.anio, p.cuentas, p.cifras).then(function (lienzo) {
        return new Promise(function (ok, mal) { lienzo.toBlob(function (b) { if (b) ok(b); else mal(new Error("sin imagen")); }, "image/png"); });
      }).then(function (b) {
        if (!viva) return;
        url = URL.createObjectURL(b);
        setHecha({ archivo: new File([b], "bitacola-" + p.anio + ".png", { type: "image/png" }), url: url });
      }).catch(function (e) { console.warn(e); if (viva) setHecha({ fallo: true }); });
      return function () { viva = false; if (url) URL.revokeObjectURL(url); };
    }, []);
    var datos = hecha && hecha.archivo ? { files: [hecha.archivo] } : null;
    var sePuede = false;
    try { sePuede = !!datos && !!navigator.share && !!navigator.canShare && navigator.canShare(datos); } catch (e) {}
    function compartir() {
      navigator.share(datos).catch(function (e) { if (!e || e.name !== "AbortError") MR.avisar(t("No se ha podido compartir. Puedes descargar la imagen."), { error: true }); });
    }
    var pie = datos && html`
      <button type="button" class=${"boton" + (sePuede ? " secundario" : "")} data-accion="descargar-imagen" onClick=${function () { MR.descargar(hecha.archivo, hecha.archivo.name); }}><${Icono} n="descargar" t=${16} />${t("Descargar")}</button>
      ${sePuede && html`<button type="button" class="boton" data-accion="compartir-imagen" onClick=${compartir}>${t("Compartir")}</button>`}`;
    return html`<${U.Hoja} titulo=${t("{anio} en una imagen", { anio: p.anio })} alCerrar=${p.alCerrar} cierraFuera=${true} pie=${pie}>
      ${!hecha ? html`<p class="ayuda" role="status">${t("Preparando la imagen…")}</p>`
        : hecha.fallo ? html`<p role="alert">${t("No se ha podido crear la imagen.")}</p>`
        : html`<img class="imagen-anio" src=${hecha.url} alt=${t("Lo que has hecho en {anio}: cuántas fichas por categoría, la nota media y lo mejor puntuado.", { anio: p.anio })} />`}
      <p class="ayuda">${t("Se crea en tu dispositivo. No salen los gastos ni con quién has ido.")}</p>
    </${U.Hoja}>`;
  };
})();
