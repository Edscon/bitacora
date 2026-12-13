/* Comprova que tots els textos de la web tenen traducció al català (js/ca.js).
   Ús: node eines/traduccions.cjs faltan */
const fs = require("fs"), path = require("path"), vm = require("vm");
const DIR = path.join(__dirname, "..", "js");
const claves = new Map(); // clave -> origen
function suma(k, origen) { if (typeof k === "string" && k && !claves.has(k)) claves.set(k, origen); }
function literales(src, archivo) {
  // t("…"[, …]) y MR.t("…")
  const re = /(?:^|[^A-Za-z0-9_$.])(?:MR\.)?t\(\s*"((?:[^"\\]|\\.)*)"/g;
  let m; while ((m = re.exec(src))) suma(JSON.parse('"' + m[1] + '"'), archivo);
  const rp = /MR\.plural\([^,]+,\s*"((?:[^"\\]|\\.)*)"\s*,\s*"((?:[^"\\]|\\.)*)"\)/g;
  while ((m = rp.exec(src))) { suma(JSON.parse('"' + m[1] + '"'), archivo + " (plural)"); suma(JSON.parse('"' + m[2] + '"'), archivo + " (plural)"); }
}
for (const f of ["util.js", "store.js", "ui.js", "mapa.js", "fuentes.js", "formulario.js", "vistas.js", "tiempo.js", "app.js"]) literales(fs.readFileSync(path.join(DIR, f), "utf8"), f);
["Más recientes primero","Más antiguas primero","Mejor nota primero","Peor nota primero","Título, de la A a la Z"].forEach(k => suma(k, "vistas.js orden"));
// configuración
const ctx = { window: {}, document: { documentElement: {} }, console };
ctx.window.window = ctx.window; ctx.window.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
vm.createContext(ctx);
for (const f of ["idioma.js", "config.js", "util.js"]) vm.runInContext("var MR = window.MR; " + fs.readFileSync(path.join(DIR, f), "utf8") + "\n;window.MR = window.MR || MR;", ctx, { filename: f });
const MR = ctx.window.MR;
Object.values(MR.ESTADOS).forEach(e => suma(e.nombre, "config estados"));
MR.VEREDICTOS.forEach(v => { suma(v.nombre, "config veredictos"); suma(v.presente, "config veredictos"); });
Object.values(MR.UNIDADES).forEach(u => Object.values(u).forEach(v => suma(v, "config unidades")));
Object.values(MR.LEYENDA_DEFECTO).forEach(v => suma(v, "config leyenda"));
Object.values(MR.SUBNOTAS).forEach(v => suma(v, "config subnotas"));
MR.PRIORIDADES.forEach(v => suma(v.nombre, "config prioridades"));
suma("Sí", "config"); suma("No", "config");
MR.CATEGORIAS.forEach(c => {
  suma(c.nombre, "config categoría"); suma(c.singular, "config categoría");
  if (c.repetir) suma(c.repetir, "config categoría");
  Object.values(c.nombresEstado || {}).forEach(v => suma(v, "config estado de " + c.id));
  c.campos.forEach(k => {
    suma(k.etiqueta, "config campo"); if (k.ayuda) suma(k.ayuda, "config ayuda");
    (k.opciones || []).forEach(o => suma(o[1], "config opción")); (k.antes || []).forEach(o => suma(o, "config lista"));
  });
});
Object.entries(MR.LISTAS).forEach(([l, v]) => v.forEach(o => suma(o, "lista " + l)));
Object.values(MR.NOMBRES_LISTA).forEach(v => suma(v, "config nombre de lista"));
// ejemplos (textos libres)
const ej = fs.readFileSync(path.join(DIR, "ejemplos.js"), "utf8");
vm.runInContext("var MR = window.MR; " + ej, ctx);
const base = MR.fichasDeEjemplo();
base.forEach(f => {
  ["titulo", "opinion", "motivo"].forEach(k => suma(f[k], "ejemplo"));
  (f.etiquetas || []).concat(f.con || []).forEach(v => suma(v, "ejemplo"));
  MR.cat(f.categoria).campos.forEach(c => { if ((c.tipo === "texto" || c.tipo === "largo") && typeof f.det[c.id] === "string") suma(f.det[c.id], "ejemplo det"); });
});
module.exports = claves;
if (require.main === module) {
  const modo = process.argv[2];
  if (modo === "faltan") {
    ctx.window.MR.CA = {};
    vm.runInContext("var MR = window.MR; " + fs.readFileSync(path.join(DIR, "ca.js"), "utf8"), ctx);
    const CA = ctx.window.MR.CA; let n = 0;
    for (const [k, o] of claves) if (CA[k] === undefined) { n++; console.log("FALTA [" + o + "] " + JSON.stringify(k)); }
    const sobran = Object.keys(CA).filter(k => !claves.has(k));
    console.log(claves.size + " claves, " + n + " sin traducir, " + sobran.length + " de más en el diccionario");
    sobran.slice(0, 40).forEach(k => console.log("  de más: " + JSON.stringify(k)));
    // variables {x} que no coinciden
    for (const [k] of claves) { const a = (k.match(/\{\w+\}/g) || []).sort().join(), b = ((CA[k] || k).match(/\{\w+\}/g) || []).sort().join(); if (a !== b) console.log("VARIABLES DISTINTAS " + JSON.stringify(k)); }
  } else for (const [k, o] of claves) console.log(JSON.stringify(k) + "   // " + o);
}
