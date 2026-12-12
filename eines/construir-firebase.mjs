/* Empaqueta el SDK de Firebase en un solo archivo que la web carga sin más pasos. */
import { build } from "esbuild";
import { readFileSync } from "node:fs";
const version = JSON.parse(readFileSync(new URL("./node_modules/firebase/package.json", import.meta.url))).version;
await build({
  entryPoints: [new URL("./firebase-entrada.mjs", import.meta.url).pathname],
  bundle: true, minify: true, format: "iife", target: ["es2019"], legalComments: "none",
  banner: { js: "/* Firebase JS SDK " + version + " (app, auth, firestore). Apache-2.0. https://github.com/firebase/firebase-js-sdk */" },
  outfile: new URL("../vendor/firebase.js", import.meta.url).pathname
});
console.log("vendor/firebase.js listo (Firebase " + version + ")");
