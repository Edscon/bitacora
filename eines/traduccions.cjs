/* Comprova que tots els textos de la web tenen traducció al català (js/ca.js).
   Ús: node eines/traduccions.cjs faltan
   Ha de sortir a zero: si falta alguna traducció, en sobra alguna o les variables {x} no coincideixen, surt amb error. */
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
for (const f of ["util.js", "store.js", "ui.js", "mapa.js", "fuentes.js", "formulario.js", "traer.js", "portadas.js", "steam.js", "anilist.js", "archivo.js", "repetidas.js", "vistas.js", "tiempo.js", "imagen.js", "resumen.js", "app.js"]) literales(fs.readFileSync(path.join(DIR, f), "utf8"), f);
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
  suma(c.nombre, "config categoría"); suma(c.singular, "config categoría"); if (c.corto) suma(c.corto, "config categoría");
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
/* Textos que s'escriuen igual en català i en castellà (noms propis, estrangerismes i paraules que coincideixen).
   No cal traduir-los: s'apunten aquí perquè «faltan» només avisi del que falta de debò. */
const IGUALS = [
  // plataformes de joc i llocs on veure pel·lícules i sèries
  "PC", "PS5", "PS4", "Switch", "Switch 2", "Xbox Series", "Xbox One", "Steam Deck",
  "Netflix", "Prime Video", "Disney+", "HBO Max", "Apple TV+", "Movistar Plus+", "Filmin", "SkyShowtime", "Crunchyroll", "3Cat", "YouTube", "Blu-ray o DVD",
  // gèneres i demografies
  "Aventura", "Rol", "Metroidvania", "Soulslike", "Roguelike", "Shooter", "Puzles", "Terror", "Indie",
  "Anime", "Documental", "Drama", "Musical", "Familiar", "Juvenil", "Sobrenatural", "Isekai", "Manhua",
  "Shonen", "Seinen", "Shojo", "Josei",
  // tipus de cuina i de viatge
  "Catalana", "Italiana", "Japonesa", "Sushi", "Ramen", "Coreana", "Tailandesa", "Mexicana", "Peruana", "Kebab", "Vegetariana", "Brunch", "Postres", "Bar",
  "Rural", "Escapada", "Festival",
  // fitxes d'exemple: títols, persones, llocs i etiquetes
  "The Legend of Zelda: Breath of the Wild", "Hollow Knight", "Elden Ring", "Breaking Bad", "The Bear", "Dune", "Fullmetal Alchemist", "One Piece",
  "Berserk", "Solo Leveling", "Omniscient Reader", "Ramen Kumo", "Escapada a Lisboa",
  "Denis Villeneuve", "Hayao Miyazaki", "Akira Kurosawa", "Patrick Rothfuss", "Andy Weir", "Frank Herbert", "Hiromu Arakawa", "Eiichiro Oda",
  "Kentaro Miura", "Chugong", "Sing Shong", "Laura", "Pablo", "Madrid", "Calle del Pez, 12", "Lisboa", "Portugal",
  "aventura", "metroidvania", "indie", "rol", "drama", "shonen", "seinen", "ramen"
];
module.exports = claves;
if (require.main === module) {
  const modo = process.argv[2];
  if (modo === "faltan") {
    ctx.window.MR.CA = {};
    vm.runInContext("var MR = window.MR; " + fs.readFileSync(path.join(DIR, "ca.js"), "utf8"), ctx);
    const CA = ctx.window.MR.CA; let n = 0, errores = 0;
    const iguales = new Set(IGUALS);
    for (const [k, o] of claves) if (CA[k] === undefined && !iguales.has(k)) { n++; console.log("FALTA [" + o + "] " + JSON.stringify(k)); }
    const sobran = Object.keys(CA).filter(k => !claves.has(k));
    console.log(claves.size + " claves, " + n + " sin traducir, " + iguales.size + " iguales a propósito, " + sobran.length + " de más en el diccionario");
    sobran.slice(0, 40).forEach(k => console.log("  de más: " + JSON.stringify(k)));
    errores += n + sobran.length;
    // la lista de iguales, al día: sin textos que ya no existen ni textos que ahora sí tienen traducción
    for (const k of iguales) {
      if (!claves.has(k)) { errores++; console.log("IGUAL QUE YA NO EXISTE (quítalo de IGUALS) " + JSON.stringify(k)); }
      else if (CA[k] !== undefined) { errores++; console.log("IGUAL QUE YA TIENE TRADUCCIÓN (quítalo de IGUALS) " + JSON.stringify(k)); }
    }
    // variables {x} que no coinciden
    for (const [k] of claves) { const a = (k.match(/\{\w+\}/g) || []).sort().join(), b = ((CA[k] || k).match(/\{\w+\}/g) || []).sort().join(); if (a !== b) { errores++; console.log("VARIABLES DISTINTAS " + JSON.stringify(k)); } }
    if (errores) { console.error("Hay " + errores + " cosas que arreglar en las traducciones."); process.exit(1); }
  } else for (const [k, o] of claves) console.log(JSON.stringify(k) + "   // " + o);
}
