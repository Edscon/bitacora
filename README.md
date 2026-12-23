# Bitàcola

Un registre personal i privat de videojocs, pel·lícules, sèries, llibres, manga, manhwa, llocs per menjar i viatges: què he vist, jugat, llegit o visitat, quan, i què me n'ha semblat.

- **Privada.** Per veure o canviar res cal iniciar sessió. Les fitxes no són en aquest repositori: es guarden en una base de dades (Firestore) sota el compte de cada persona, i les regles només deixen llegir i escriure a qui n'és el propietari.
- **Les mateixes dades al mòbil i a l'ordinador**, sincronitzades al moment.
- **Funciona sense connexió.** El que apuntes sense cobertura es desa al dispositiu i es puja sol quan torna la connexió.
- **Instal·lable** com una app al mòbil i a l'ordinador.
- En català (per defecte) o en castellà.
- **Clara o fosca.** Segueix el dispositiu, o es tria a *Configuració → Aparença*.

## Com està feta

És una web estàtica, sense cap pas de construcció: el que hi ha al repositori és el que se serveix.

| Peça | Què fa |
|---|---|
| GitHub Pages | Serveix els fitxers d'aquest repositori. |
| Firebase Authentication | Inici de sessió amb Google o amb correu i contrasenya. |
| Cloud Firestore | Desa les fitxes, la configuració i les portades pujades, amb còpia local per treballar sense connexió. |
| `sw.js` | Guarda la web al dispositiu perquè s'obri sense connexió i porta les versions noves: si l'app s'acaba d'obrir i no s'ha tocat res, es posa al dia sola; si s'està fent servir, surt un avís que es queda fins que es prem. |
| OpenStreetMap | Dibuix dels mapes i cerca d'adreces, per ensenyar on és un lloc per menjar. |
| Open Library, [MangaBaka](https://mangabaka.org), AniList, TVmaze, Wikipedia | Suggeriments en escriure el títol: portada, gèneres i altres dades (vegeu més avall). |
| Wikidata | Diu quin número té un videojoc a Steam i com es diu a Twitch. Només rep els identificadors dels jocs suggerits. |
| Steam, Twitch | Només la imatge de la caràtula dels videojocs: Steam rep el número del joc i Twitch, el seu nom. |
| CheapShark, Microsoft Store, Apple Books | Més portades, només quan cap de les anteriors serveix o en prémer «Cerca una portada»: reben el títol d'aquella obra (i Apple Books, també l'autor). |

```
index.html              la pàgina
css/                    estils i tipografies
js/                     el codi de la web (identificadors en castellà)
  firebase-config.js    la configuració del projecte de Firebase
  nube.js, store.js     sessió i dades
  mapa.js               la ubicació d'un lloc: l'enllaç de Google Maps i el mapa
  fuentes.js            suggeriments en escriure el títol: què es demana a cada servei i com s'omple la fitxa
  tiempo.js             la línia temporal: el gràfic per carrils i la llista per mesos
  imagen.js             el resum d'un any en una imatge
  resumen.js            el resum per anys: les comptes i la pantalla
  idioma.js, ca.js      textos i traducció al català
  tema.js               l'aparença triada; es carrega a la capçalera, abans de pintar res
vendor/                 biblioteques de tercers, incloses al repositori
fonts/, icones/         tipografies i icones de l'app
firestore.rules         regles de seguretat de la base de dades
eines/                  eines de desenvolupament (no se serveixen)
proves/                 proves automàtiques (no se serveixen)
```

A la base de dades, tot penja de `usuarios/{uid}/`: `fichas`, `config/ajustes` i `portadas`.

Una fitxa amb un estat, una categoria o un format de dades (`v`) que la versió oberta no coneix es pot veure, però no canviar: així una versió antiga de la web, encara guardada en algun dispositiu, no fa malbé el que ha desat una de més nova.

## Per on vaig i repeticions

- **Per on vaig.** Mentre una fitxa està en curs porta el compte d'on ets: les sèries, la temporada i el capítol; el manga i el manhwa, el capítol o el tom; els llibres, el capítol, la pàgina o el percentatge; i els videojocs, les hores jugades. Les targetes (a l'inici i a les llistes) diuen per on vas, i a la fitxa hi ha els botons de sumar i restar un. Es desa a `det.voy` com `{ n, u }` (número i unitat; a les sèries, a més, `t`, la temporada); les hores d'un joc són el número de sempre, `det.horas`.
- **Repeticions.** Tornar a jugar, veure o llegir una cosa, o tornar a un lloc, no duplica la fitxa: s'hi afegeix una vegada més amb la seva data, nota i comentari. Es desen a `veces`, una llista de `{ id, fecha, nota, comentario }`; la primera vegada és la mateixa fitxa (la seva data, nota i opinió). La fitxa i les targetes ensenyen l'última nota i la data de l'última vegada, que són també les que compten en ordenar i filtrar; l'historial complet és a la fitxa.
- **Amb el teclat.** «N» apunta una fitxa nova, «/» va al cercador i Ctrl+Intro (⌘+Intro al Mac) desa el formulari.
- **En acabar o deixar una cosa** des de la seva fitxa, el formulari comença per la nota i la data; el títol, la categoria i l'estat surten amb «Canvia el títol, la categoria o l'estat».
- **Títol repetit.** En apuntar una fitxa nova, si ja n'hi ha una amb el mateix títol a la mateixa categoria, el formulari ho avisa i ofereix afegir-hi una repetició (amb la data, la nota i l'opinió ja escrites) o obrir-la. Si és una altra cosa que es diu igual, es pot desar igualment.

## Línia temporal

Ensenya què es feia a cada època. Hi surt tot el que té data; el que està pendent, no.

- **Un gràfic.** Un carril per categoria, amb el seu color i el nom escrit. El que dura (un joc, una sèrie, un viatge) és una barra de l'inici a la fi; el que és d'un dia (una pel·lícula, un sopar), un punt; el que encara està en curs, una barra oberta fins avui; i cada repetició, un punt buit el dia que es va repetir. Els punts que cauen junts es fan un de sol amb el comptador, que en prémer-lo desplega la llista.
- **Dates aproximades.** Si només se sap el mes o l'any, la fitxa ocupa tot aquell mes o any amb la vora de ratlles (i, si el període queda massa estret per al zoom, és un punt buit de puntets).
- **Viatges.** A més de la seva barra, són una franja de fons que creua tots els carrils. Només fan de franja els que tenen dies concrets (o, com a molt, un mes): un viatge del qual només se sap l'any taparia l'any sencer.
- **Dins d'un viatge.** La fitxa d'un viatge amb dies exactes llista el que s'hi va fer: el que té data d'un d'aquells dies (llocs, pel·lícules, llibres acabats, repeticions). Prémer-ne un l'obre, i en tancar-lo es torna al viatge.
- **Triar categories.** La primera que es prem es queda sola i les següents s'hi sumen; «Totes» les torna a ensenyar.
- **Moure's.** Zoom de tot, d'un any (el de sortida) i d'un mes; fletxes, arrossegar amb el ratolí o la barra de desplaçament; salt a un any; i el botó «Avui». A la vista de tot, prémer un any s'hi acosta; a la d'un any, prémer un mes.
- **Al mòbil, fet per al dit.** Per sota de 900 px d'amplada, les barres i els punts són més grans, de cada carril només hi ha la icona, i es llisca amb el dit; prémer una marca obre la fitxa. Amb el mòbil tombat, el gràfic ocupa gairebé tota la pantalla.
- **O una llista.** El botó del costat del títol canvia entre gràfic i llista, i cada aparell recorda l'última triada. A la llista surt el que està en curs ara mateix i, després, tot per anys i mesos del més nou al més antic (el que dura va al mes en què es va acabar, amb les dues dates).

Les comptes (quin dia és cada cosa, en quina fila va, què s'agrupa) són a `MR.tiempo`, sense pantalla, i es proven a part.

## Resum

Quant s'ha fet en un any, o en tots: quantes fitxes acabades per categoria i la seva nota mitjana, el repartiment de les notes, el més ben puntuat, amb qui, les hores jugades, les pàgines i els capítols llegits, i els llocs i els viatges amb els seus dies i la despesa. Prémer una categoria, una nota o una persona obre la llista amb les fitxes que hi ha al darrere. A l'ordinador és a la columna de l'esquerra; al mòbil, dins de *Més*.

- **A quin any va cada cosa.** Al de la data en què es va acabar, deixar o visitar; una data aproximada compta al seu any, i cada repetició, l'any en què va passar. El que està pendent no compta; el que està en curs i el que no té data només surt a «Tot».
- **El que s'ha llegit** és el total de l'obra si està acabada i, si no, per on s'anava. Un total de manga sense unitat («27») no se suma, perquè no diu si són capítols o toms.

- **L'any en una imatge.** Amb un any triat, «Crea una imatge» en fa un PNG amb les categories, la nota mitjana i el més ben puntuat, per baixar-lo o compartir-lo. Es dibuixa al dispositiu i no s'envia enlloc. S'ajusta al que hi ha: de 864 a 1350 d'alt. No hi surten ni les despeses ni les persones.

Les comptes són a `MR.resumen`, sense pantalla, i es proven a part.

## Etiquetes i persones

A la fitxa, prémer una etiqueta o una persona obre la llista amb totes les seves fitxes, de qualsevol categoria. A sobre es veu què s'hi està filtrant, amb un botó per tornar-les a veure totes.

## Opcions del formulari

A les llistes llargues (gèneres, on ho has vist, tipus de cuina) es veuen primer les vuit que més fas servir i les que ja has triat; la resta és a «Mostra'n més».

## Teclat

A l'ordinador, `/` porta al camp de cerca i `n` obre una fitxa nova. No fan res mentre s'escriu ni amb una fitxa oberta. El primer tabulador ensenya «Salta al contingut», per no passar per tot el menú.

## Cerca

Busca al títol, l'opinió, les etiquetes, les persones, les dades de la fitxa, la categoria i els anys, sense mirar accents i en els dos idiomes. Si res no coincideix, ensenya els títols i les persones que s'assemblen al que s'ha escrit (una lletra de més, de menys o canviada) i ho diu.

## Canviar diverses fitxes alhora

Si el que es busca no hi és, un botó ho apunta amb aquell títol ja posat.

A qualsevol llista, «Tria'n diverses» deixa marcar-ne tantes com calgui (o totes les que surten amb la cerca i els filtres posats) i fer-les favorites, posar-los o treure'ls una etiqueta o enviar-les a la paperera d'una vegada. A «Pendents» també es pot. «Desfés» ho torna tot com estava, menys el que s'hagi tornat a canviar després.

## Mapa dels llocs per menjar

A *Llocs per menjar*, la llista es pot veure com a portades, com a taula o com a mapa: tots els llocs amb punt marcat, amb un color per als visitats i un altre per als que es volen visitar. La cerca i els filtres de la llista també valen al mapa, i prémer un punt obre la fitxa. Els llocs sense punt surten comptats a sota. «Què tinc a prop» demana la ubicació, la marca al mapa i llista els cinc llocs més propers amb la distància en línia recta; la ubicació no es desa. La vista triada es recorda en aquell dispositiu.

## Compartir cap a la web

Al mòbil Android, amb la web instal·lada, *Bitàcola* surt entre les opcions de «Compartir» de les altres apps. El que s'hi envia obre una fitxa nova a mig omplir, com a pendent, i no es desa fins que es prem *Desa*:

| El que es comparteix | La fitxa que s'obre |
|---|---|
| Un lloc de Google Maps, Apple Maps o OpenStreetMap | Lloc per menjar, amb el nom i l'enllaç (i el punt, si l'enllaç el porta) |
| Un capítol de wtr-lab | Llibre, llegint, amb el títol, el capítol i l'enllaç |
| Qualsevol altra cosa | El títol, a l'última categoria feta servir; l'enllaç, a l'opinió |

A l'iPhone no hi és: el sistema no deixa que una web rebi el que es comparteix.

## Suggeriments en escriure el títol

Mentre escrius el títol surten coincidències amb la portada al costat. En triar-ne una, la fitxa passa a ser aquella obra: s'hi posen el títol, la portada i el que la font sap (gèneres, autor o director, any, capítols…), en lloc del que hi hagués; la nota, l'opinió, les dates, les etiquetes i els camps que la font no coneix no es toquen. «Desfés» torna la fitxa a com estava. El que ha posat un suggeriment queda apuntat a la fitxa (`sug`), de manera que si un dia se'n tria una altra obra es treu el que era de l'anterior. No cal cap clau ni cap compte: són serveis públics que es poden consultar directament des del navegador.

| Categoria | D'on surt | Què omple |
|---|---|---|
| Llibres | Open Library, i [MangaBaka](https://mangabaka.org) per a novel·les web i novel·les lleugeres | portada, autor, pàgines o capítols totals, gènere |
| Manga i manhwa | AniList | portada, autor, gènere, capítols o toms, publicació, demografia; i canvia sola entre manga i manhwa |
| Sèries | TVmaze | portada, gènere, emissió, plataforma |
| Pel·lícules | Wikipedia en català, castellà i anglès | cartell, director, any, gènere |
| Videojocs | Wikipedia en anglès; la caràtula, de Steam, de la Wikipedia o de Twitch, per aquest ordre | caràtula, gènere |

Els llocs per menjar i els viatges no en tenen.

- **Què s'envia.** Només el text que escrius al camp del títol, al servei de la categoria triada, i no abans de tres lletres. Per a les portades, a més, el nom dels jocs suggerits va a Twitch dins l'adreça de la imatge, i el títol de l'obra que tries pot anar a les fonts de més portades (més avall). No s'hi envia cap altra dada de les fitxes, ni galetes, ni l'adreça de la pàgina. Com amb qualsevol web, el servei veu l'adreça IP de qui pregunta. Es poden desactivar a *Configuració → Suggeriments en escriure el títol*; el botó *Cerca una portada* del formulari continua funcionant perquè només busca quan el prems.
- **Només es posen portades verticals.** El marc de les portades és vertical, i una imatge apaïsada o quadrada s'hi veuria retallada: si la del suggeriment no ho és, es prova la següent que tingui i, si no n'hi ha cap, la fitxa es queda sense i ho diu. Cada imatge es comprova (que carrega i que és vertical) abans d'ensenyar-la.
- **D'on surten les caràtules dels jocs**, per ordre: de Steam (la de la biblioteca, 600×900; el número del joc a Steam el diu Wikidata), de la Wikipedia si és vertical, i de Twitch, que té una caràtula 3:4 de gairebé tots els jocs —també els de consola que no són a Steam— i la dona pel nom del joc (quan no el té porta a una imatge de farciment, que es detecta i es descarta).
- **Si cap no serveix**, en triar el suggeriment es pregunta pel títol a dues fonts més: [CheapShark](https://apidocs.cheapshark.com/), que diu quin joc és a Steam quan Wikidata no ho sap, i el catàleg de la botiga de Microsoft, que té un pòster 2:3 dels jocs de Xbox i PC. Per als llibres sense coberta (o amb la coberta apaïsada), es busca a Apple Books amb el títol i l'autor, que té les edicions en castellà i en català. Només s'accepta el que es diu igual (o n'és una edició) i, als llibres, és del mateix autor. El botó *Cerca una portada* ensenya totes les verticals trobades a totes aquestes fonts.
- **Novel·les web.** MangaBaka és un catàleg obert que ajunta els de MangaUpdates, MyAnimeList, AniList i Kitsu; hi ha les novel·les web xineses, coreanes i japoneses més conegudes, amb els capítols totals. Les seves dades són d'ús lliure per a coses personals, citant-lo ([condicions](https://mangabaka.org/developers/concepts/license-and-attribution)). Les novel·les que només existeixen en webs de traducció automàtica com wtr-lab no hi són, i aquestes webs no deixen que una altra web les consulti. Per a aquestes, en enganxar l'enllaç de wtr-lab a «Enllaç per llegir-lo», el títol i el capítol es llegeixen de la mateixa adreça (sense demanar res a wtr-lab) i s'omplen si eren buits.
- **Les portades** es copien a la base de dades pròpia (reduïdes) quan el servei ho permet; si no, es desa l'adreça de la imatge i, si mai deixa de carregar, es veu la portada de color.
- **Si un servei no respon** o demana anar més a poc a poc, se'l deixa tranquil una estona i el formulari funciona com sempre, escrivint-ho a mà.
- Els cartells de pel·lícules i les caràtules de jocs que ofereix la Wikipedia hi són sota ús legítim, no amb llicència lliure. Per a un registre privat no és cap problema, però no s'haurien de fer servir en una web pública.

## Posar-la en marxa amb un projecte propi

1. **Firebase.** Crea un projecte a la [consola de Firebase](https://console.firebase.google.com/) i afegeix-hi una app **web** (no cal Firebase Hosting).
2. **Authentication → Sign-in method:** activa *Google* i *Correu electrònic/contrasenya*. A *Settings → Authorized domains*, afegeix el domini de GitHub Pages (`el-teu-usuari.github.io`).
3. **Firestore Database:** crea la base de dades en mode de producció i enganxa-hi el contingut de [`firestore.rules`](firestore.rules) a la pestanya *Rules*.
4. Copia el bloc `firebaseConfig` de l'app web a [`js/firebase-config.js`](js/firebase-config.js).
5. Executa `node eines/preparar.mjs`, puja els canvis i activa **Pages** al repositori (*Settings → Pages → Deploy from a branch → `main` / root*).

La configuració de Firebase que hi ha a `js/firebase-config.js` no és cap secret: identifica el projecte, però no dona accés a les dades. L'accés el decideixen l'inici de sessió i les regles de Firestore.

A part dels suggeriments, els mapes són l'única cosa que surt cap a un tercer: quan es veu un mapa, el navegador demana les imatges a `tile.openstreetmap.org`; quan hi cerques un lloc, el text de la cerca (i, si n'hi ha, la zona que ensenya el mapa, perquè surti primer el que és a prop) va a `nominatim.openstreetmap.org`; i quan el punt arriba d'un enllaç, d'unes coordenades o de la ubicació del mòbil i encara falta la ciutat o l'adreça, hi van les coordenades per saber quina adreça hi correspon. Fins que no hi ha un mapa a la vista no es demana res.

L'enllaç de Google Maps que enganxes es desa tal qual i a Google no se li demana res: si l'enllaç porta les coordenades escrites (els llargs, els de la barra d'adreces), la web les llegeix del mateix text. Els enllaços curts (`maps.app.goo.gl/…`) no les porten, i una web sense servidor no pot seguir-los per saber on van. Per posar igualment el punt:

- **El codi plus.** A Google Maps, la fitxa de cada lloc porta un «codi plus» (`C5M2+2G Barcelona`). Enganxat al camp de l'enllaç o al cercador del mapa, posa el punt exacte: el codi sencer es calcula sense demanar res, i al curt només li cal saber on és la població (una consulta a OpenStreetMap). Un codi curt sense població només es compta des de la zona que ensenya el mapa obert, i avisa que ho comprovis; amb el mapa tancat, demana la població.
- **El nom.** Si amb l'enllaç s'enganxa també el nom del lloc (com ho comparteix el mòbil), el nom va al títol si era buit. La cerca dona preferència a la zona que ensenya el mapa o a l'últim punt marcat. OpenStreetMap no té tots els llocs: si el nom no hi surt, es torna a provar sense el nom (l'adreça i la ciutat, i després només la ciutat) i el mapa hi va perquè hi toquis el lloc; en aquest cas no es posa cap punt sol, per no desar-ne un que no és.

La web no té pantalla de registre. Si vols que només hi pugui entrar una persona, a la consola de Firebase es pot desactivar la creació de comptes nous (*Authentication → Settings → User actions*) un cop creat el teu.

## Desenvolupament

Cal Node 20 o posterior (i Java per als emuladors de Firebase). Les ordres d'aquest apartat s'executen des de la carpeta `eines/`.

```bash
npm install
```

```bash
npx playwright install chromium   # el navegador de les proves; només el primer cop
```

### Veure la web a l'ordinador

```bash
npm run emuladors      # emuladors locals d'Authentication i Firestore
```

```bash
npm run servidor       # serveix la web a http://localhost:8765
```

### Proves

```bash
npm test               # totes les proves (uns 4 minuts)
```

```bash
npm test -- sessio pwa # només algunes
```

`npm test` executa fins a quatre proves alhora (tantes com nuclis tingui l'ordinador), cadascuna amb els seus emuladors en uns ports propis (a partir del 9200): els que tinguis engegats no es toquen. En acabar en fa el resum i ho atura tot, i surt amb error si alguna prova falla. Si una s'encalla, s'atura al cap de vuit minuts i s'ensenya el que portava escrit. Amb `npm test -- --carrils=1` van una darrere l'altra.

Les proves obren la web en un navegador a mida de mòbil (390×844) i d'ordinador (1366×860) contra els emuladors, amb dades inventades. Fan servir [Playwright](https://playwright.dev/): el que ja tingui l'ordinador o, si no, el d'`eines/`.

| Prova | Què comprova |
|---|---|
| `sessio` | inici de sessió, privacitat i comptes |
| `dades` | desar, sincronitzar, sense connexió, portades, còpies de seguretat |
| `pwa` | instal·lació, ús sense connexió i versions noves |
| `general` | recorregut per totes les pantalles, en castellà i en català |
| `fulls` | el que s'obre a sobre de la pàgina (fitxa, formulari, preguntes): el botó enrere, Escape i el focus del teclat |
| `imprevistos` | fitxes amb valors que aquesta versió no coneix i pantalles que fallen en pintar-se: res no es bloqueja |
| `dispositiu` | el que és de cada dispositiu: l'aparença (clara, fosca o la del sistema) i la protecció de la còpia local |
| `mapa` | la ubicació dels llocs per menjar: enllaç i mapa (amb OpenStreetMap simulat) |
| `lectura` | lectures: enllaç d'on es llegeix, per on vas i veredicte en present |
| `suggeriments` | suggeriments en escriure el títol (amb els serveis simulats) |
| `fase2` | per on vas (sèries, llibres, jocs), repeticions i títol repetit |
| `temps` | la línia temporal: el gràfic, a l'ordinador i al mòbil, i la llista per mesos |
| `llocs` | tots els llocs per menjar en un mapa |
| `compartir` | el que arriba compartit des d'una altra app |
| `copia` | recuperar una còpia de centenars de fitxes i buidar una paperera gran |
| `llistes` | les capçaleres de les llistes al mòbil i el «+» de cada secció |
| `contrast` | que tots els textos es llegeixin bé (contrast de 4,5 a 1), en clar i en fosc |
| `diverses` | triar diverses fitxes i canviar-les alhora, i desfer-ho |
| `etiquetes` | les etiquetes i les persones d'una fitxa porten a totes les seves |
| `viatges` | què es va fer durant cada viatge, a la seva fitxa |
| `resum` | el resum per anys: les comptes, a part, i la pantalla |

Cada prova és un fitxer de `proves/` i també es pot executar sola, amb els emuladors i el servidor engegats: `node ../proves/sessio.cjs`.

Cap prova pregunta res als serveis de suggeriments de debò: `proves/comu.cjs` els respon «cap resultat» i `proves/suggeriments.cjs` hi posa respostes inventades.

### Abans de publicar qualsevol canvi

```bash
node preparar.mjs
```

Actualitza a `sw.js` la llista de fitxers i la versió; sense això, qui ja té la web oberta o instal·lada no rebria els canvis. `node preparar.mjs --comprova` diu si està al dia.

```bash
node traduccions.cjs faltan
```

Comprova que cap text de la web s'hagi quedat sense traducció al català. Ha de sortir a zero; els textos que s'escriuen igual en els dos idiomes (noms propis, «Drama», «Sushi»…) s'apunten a la llista `IGUALS` del mateix fitxer.

### Proves automàtiques a GitHub

A cada `push`, GitHub Actions ([`.github/workflows/proves.yml`](.github/workflows/proves.yml)) repeteix aquestes tres comprovacions: `sw.js` al dia, traduccions a zero i totes les proves. El resultat surt a la pestanya *Actions* del repositori i al costat de cada commit.

### Altres eines

`construir-firebase.mjs` torna a generar `vendor/firebase.js` i `icones.cjs` torna a dibuixar les icones.

## Còpies de seguretat

A *Configuració → Les teves dades* es pot baixar una còpia de totes les fitxes i portades en un fitxer i tornar-la a importar (també en un altre compte). Una còpia gran es puja per grups, i el botó diu per on va. Amb vint fitxes o més, l'inici ho recorda si en aquell dispositiu no se n'ha baixat cap en 90 dies; «Més endavant» ho fa callar un mes.

La còpia que cada dispositiu desa per treballar sense connexió és una altra cosa: en entrar, la web demana al navegador que no l'esborri quan li falti lloc, i el mateix tauler diu si ha quedat protegida.

## Programari de tercers

Vegeu [LLICENCIES.md](LLICENCIES.md).
