# Bitàcola

Registre personal i privat de videojocs, pel·lícules, sèries, llibres, manga, manhwa, llocs per menjar i viatges.
Web estàtica sense pas de construcció (Preact + htm, Firebase Auth + Firestore, PWA), publicada a GitHub Pages des de `main`.
El detall és a [README.md](README.md).

## Principis

- **Simple.** Sense frameworks, sense pas de construcció i sense dependències noves a la web: el que hi ha al repositori és el que se serveix.
- **Les dades desades no canvien de forma** (fitxes, configuració, portades) sense preguntar abans.

## Convencions

| Què | Idioma |
|---|---|
| Identificadors i comentaris de `js/` i `css/` | castellà |
| Textos de pantalla | castellà dins de `MR.t("…")`, amb la traducció al català a `js/ca.js` |
| README, `eines/`, `proves/` i missatges de commit | català |

## Ordres

Des d'`eines/`:

| Ordre | Què fa |
|---|---|
| `npm test` | totes les proves (uns 8 minuts); `npm test -- sessio pwa` per a algunes |
| `node preparar.mjs` | posa `sw.js` al dia |
| `node traduccions.cjs faltan` | comprova les traduccions; ha de sortir a zero |
| `npm run emuladors` i `npm run servidor` | la web a http://localhost:8765 amb dades de prova |

## Abans de cada commit

1. Cada canvi de comportament porta la seva comprovació a `proves/`, amb l'estil de les que hi ha: mòbil 390×844 i ordinador 1366×860, i en fosc si canvia alguna cosa que es veu.
2. `npm test` en verd.
3. `node traduccions.cjs faltan` a zero.
4. `node preparar.mjs` executat: sense això, qui té la web instal·lada no rep la versió nova.
5. `README.md` al dia amb el que canviï per a qui fa servir o desenvolupa la web.

A cada `push`, GitHub Actions (`.github/workflows/proves.yml`) repeteix els punts 2, 3 i 4.
