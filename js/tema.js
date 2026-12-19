/* Apariencia: la del sistema (por defecto), clara u oscura. Se guarda en este dispositivo.
   Este archivo se carga en la cabecera de la página, antes de pintar nada, para que la web no parpadee al abrirse. */
(function () {
  var MR = window.MR = window.MR || {};
  var CLAVE = "bitacora:tema", COLOR = { claro: "#ffffff", oscuro: "#191919" };
  function valido(x) { return x === "claro" || x === "oscuro" ? x : "sistema"; }
  function aplicar(tema) {
    var raiz = document.documentElement;
    if (tema === "sistema") raiz.removeAttribute("data-theme");
    else raiz.setAttribute("data-theme", tema === "claro" ? "light" : "dark");
    /* el color de la barra del navegador sigue a la apariencia elegida */
    Array.prototype.forEach.call(document.querySelectorAll('meta[name="theme-color"]'), function (m) {
      var suyo = /dark/.test(m.getAttribute("media") || "") ? COLOR.oscuro : COLOR.claro;
      m.setAttribute("content", tema === "sistema" ? suyo : COLOR[tema]);
    });
  }
  var guardado = null;
  try { guardado = JSON.parse(window.localStorage.getItem(CLAVE)); } catch (e) {}
  MR.tema = valido(guardado);
  MR.ponerTema = function (tema) {
    MR.tema = valido(tema);
    try { window.localStorage.setItem(CLAVE, JSON.stringify(MR.tema)); } catch (e) {}
    aplicar(MR.tema);
  };
  aplicar(MR.tema);
})();
