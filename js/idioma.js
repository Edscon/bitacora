/* Idioma: catalán por defecto y castellano como alternativa.
   Los textos del código están en castellano y hacen de clave: MR.t los pasa al idioma
   elegido con el diccionario de js/ca.js. Para añadir otro idioma basta otro diccionario. */
(function () {
  var MR = window.MR = window.MR || {};

  /* Guardado pequeño en este dispositivo (preferencias y borradores). Puede no existir. */
  MR.local = {
    leer: function (clave, defecto) {
      try { var v = window.localStorage.getItem("bitacora:" + clave); return v === null ? defecto : JSON.parse(v); } catch (e) { return defecto; }
    },
    guardar: function (clave, valor) {
      try { window.localStorage.setItem("bitacora:" + clave, JSON.stringify(valor)); } catch (e) {}
    },
    quitar: function (clave) { try { window.localStorage.removeItem("bitacora:" + clave); } catch (e) {} }
  };

  MR.IDIOMAS = [["ca", "Català"], ["es", "Castellano"]];
  MR.IDIOMA_DEFECTO = "ca";
  function valido(id) { return id === "ca" || id === "es"; }
  var guardado = MR.local.leer("idioma", null);
  MR.idioma = valido(guardado) ? guardado : MR.IDIOMA_DEFECTO;
  MR.CA = MR.CA || {};
  MR.faltan = null; /* en pruebas: un Set que recoge las claves sin traducir */

  MR.t = function (es, vars) {
    var s = es;
    if (MR.idioma === "ca") {
      var x = MR.CA[es];
      if (x !== undefined) s = x; else if (MR.faltan) MR.faltan.add(es);
    }
    if (vars) s = s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined ? vars[k] : m; });
    return s;
  };
  /* Para valores que pueden ser de una lista incluida (se traducen) o escritos a mano (se dejan igual). */
  MR.tOp = function (v) {
    if (MR.idioma === "ca" && typeof v === "string" && MR.CA[v] !== undefined) return MR.CA[v];
    return v;
  };

  var oyentes = [];
  MR.alCambiarIdioma = function (fn) { oyentes.push(fn); return function () { oyentes = oyentes.filter(function (x) { return x !== fn; }); }; };
  MR.ponerIdioma = function (id) {
    if (!valido(id) || MR.idioma === id) return;
    MR.idioma = id;
    MR.local.guardar("idioma", id);
    try { document.documentElement.lang = id; } catch (e) {}
    oyentes.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
  };
  try { document.documentElement.lang = MR.idioma; } catch (e) {}

  /* Meses y fechas en cada idioma */
  var MESES = {
    es: ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"],
    ca: ["gen", "febr", "març", "abr", "maig", "juny", "jul", "ag", "set", "oct", "nov", "des"]
  };
  var MESES_LARGOS = {
    es: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
    ca: ["gener", "febrer", "març", "abril", "maig", "juny", "juliol", "agost", "setembre", "octubre", "novembre", "desembre"]
  };
  MR.meses = function () { return MESES[MR.idioma]; };
  /* los dos nombres de un mes (1 a 12), para buscar */
  MR.nombresMes = function (n) { return Object.keys(MESES_LARGOS).map(function (i) { return MESES_LARGOS[i][n - 1]; }); };
  MR.mesesLargos = function () { return MESES_LARGOS[MR.idioma]; };
  function vocal(s) { return /^[aeiouàèéíòóú]/i.test(s); }

  /* "3 mar 2024", "mar 2024" o "2024" */
  MR.fmtFecha = function (f) {
    if (!f) return "";
    var p = f.split("-");
    if (p.length === 1) return p[0];
    var mes = MR.meses()[+p[1] - 1] || "";
    if (p.length === 2) return mes + " " + p[0];
    return +p[2] + " " + mes + " " + p[0];
  };
  /* "el 3 de marzo de 2024", "en marzo de 2024" o "en 2024" */
  MR.fmtFechaLarga = function (f) {
    if (!f) return "";
    var p = f.split("-");
    var mes = p.length > 1 ? (MR.mesesLargos()[+p[1] - 1] || "") : "";
    if (MR.idioma === "ca") {
      if (p.length === 1) return "el " + p[0];
      if (p.length === 2) return (vocal(mes) ? "l'" : "el ") + mes + " de " + p[0];
      var d = +p[2];
      return (d === 1 || d === 11 ? "l'" : "el ") + d + (vocal(mes) ? " d'" : " de ") + mes + " de " + p[0];
    }
    if (p.length === 1) return "en " + p[0];
    if (p.length === 2) return "en " + mes + " de " + p[0];
    return "el " + +p[2] + " de " + mes + " de " + p[0];
  };
  /* "sábado, 12 de diciembre" */
  MR.fechaLargaHoy = function () {
    var d = new Date();
    try { return new Intl.DateTimeFormat(MR.idioma, { weekday: "long", day: "numeric", month: "long" }).format(d); }
    catch (e) { return d.getDate() + " " + MR.mesesLargos()[d.getMonth()]; }
  };
  MR.comparar = function (a, b) { return String(a).localeCompare(String(b), MR.idioma, { sensitivity: "base" }); };
  MR.minus = function (s) { return String(s || "").toLocaleLowerCase(MR.idioma); };
})();
