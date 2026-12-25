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
| OpenStreetMap (i Photon) | Dibuix dels mapes i cerca de llocs i adreces. |
| Open Library, [MangaBaka](https://mangabaka.org), AniList, TVmaze, Wikipedia | Suggeriments en escriure el títol: portada, gèneres i altres dades (vegeu més avall). |
| Wikidata | Diu quin número té un videojoc a Steam, com es diu a Twitch i de quin gènere són els jocs portats de Steam. Només rep identificadors: els dels jocs suggerits i el número de Steam dels portats. |
| Steam, Twitch | Només la imatge de la caràtula dels videojocs: Steam rep el número del joc i Twitch, el seu nom. |
| CheapShark, Microsoft Store, Apple Books | Més portades, només quan cap de les anteriors serveix o en prémer «Cerca una portada»: reben el títol d'aquella obra (i Apple Books, també l'autor). |
| Microsoft Store, Apple Books | Els jocs i els llibres suggerits, només quan no contesta la font de sempre (la Wikipedia per als jocs, Open Library per als llibres): reben el text escrit al títol. |

```
index.html              la pàgina
css/                    estils i tipografies
js/                     el codi de la web (identificadors en castellà)
  firebase-config.js    la configuració del projecte de Firebase
  config.js             les categories, els seus camps i les opcions per triar, amb els altres noms que tenen
  nube.js, store.js     sessió i dades
  mapa.js               la ubicació d'un lloc: l'enllaç de Google Maps i el mapa
  sagas.js              les sagues de pel·lícules, llibres i jocs, amb els seus títols per ordre: «Dune 2» és «Dune: Parte Dos»
  famosas.js            títols molt coneguts, amb els noms que tenen aquí i com s'abreugen, per endevinar el que s'està escrivint
  fuentes.js            suggeriments en escriure el títol: què es demana a cada servei i com s'omple la fitxa
  tiempo.js             la línia temporal: el gràfic per carrils i la llista per mesos
  imagen.js             el resum d'un any en una imatge
  anilist.js            les llistes d'AniList
  repetidas.js          el que ja tens: posar-ho al dia amb el que se'n diu o se'n porta, i trobar les fitxes repetides i ajuntar-les
  titulos.js            pel·lícules i llibres coneguts que en castellà es diuen d'una altra manera
  archivo.js            els llibres de Goodreads, les pel·lícules de Letterboxd i els llocs de Google Maps, amb el fitxer que en donen
  frase.js              una frase, com es diu o es dicta («Ayer vi Dune en HBO, un 9»): què s'ha fet, quan, amb qui i què n'ha semblat
  leer.js               el que ve escrit de fora: què s'entén d'una línia, d'una pàgina (pel seu títol i la seva adreça) i del que comparteix una altra app
  lista.js              la pantalla d'una llista ja escrita
  traer.js              el que comparteixen les pantalles de portar coses: comparar amb el que ja hi ha, triar, desar, desfer i el que segueix
  completar.js          buscar sol, de fons, el que falta a les fitxes (portada i dades, o el punt al mapa), i triar entre els dubtosos
  steam.js              els jocs de Steam: portar-los amb un botó o llegir la llista enganxada, i triar-ne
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

## Què s'hi pot fer

- **Per on vaig.** Mentre una cosa està en curs, la fitxa porta el compte: temporada i capítol, capítol o tom, pàgina o percentatge, o hores jugades. Se suma i es resta amb un botó. Es comença amb la unitat que vas fer servir l'última vegada o, si no, amb la que té el total apuntat. Es desa a `det.voy` com `{ n, u }` (número i unitat; a les sèries, a més, `t`, la temporada); les hores d'un joc són a `det.horas`. En acabar una sèrie, les temporades vistes queden posades amb la temporada per on anaves.
- **Corregir una dada.** Tocar-la a la fitxa (la nota, la data, el títol, l'opinió, el director…) obre el formulari allà mateix; una vegada de l'historial, també. En editar, la categoria és una línia amb «Canvia-la».
- **Repeticions.** Tornar a jugar, veure o visitar no duplica la fitxa: s'hi afegeix una vegada amb la seva data, nota i comentari (`veces`, una llista de `{ id, fecha, nota, comentario }`). La primera vegada és la mateixa fitxa. L'última és la que surt a les targetes i la que compta en ordenar i filtrar.
- **En acabar o deixar una cosa**, el formulari comença per la nota i la data; la resta queda darrere d'un botó.
- **Escriure-ho o dictar-ho d'una vegada.** El títol d'una fitxa nova també entén una frase, en castellà o en català: «Ahir vaig veure Dune a HBO amb l'Anna, un 9», «Vaig per la 120 de 1984», «Vull veure Parásitos», «He deixat Naruto a mitges», «Vam sopar a Can Roca, un 8». Mentre s'escriu es veu què se n'entén i, en sortir del camp, en triar un suggeriment o en desar, cada cosa queda al seu lloc: la categoria, l'estat, la data, la nota o què t'ha semblat, per on vas, on ho has vist o a què hi has jugat, amb qui, qui ho recomana i, com a opinió, la resta. Si després toques una categoria o un estat, mana el que has tocat. «Desfés» torna el que s'havia escrit.
  - *Les paraules no surten de l'aparell*: s'entenen aquí mateix (`js/frase.js`) i als serveis de suggeriments només s'hi demana el títol.
  - *No cal dir de què és el número:* «vaig pel 6», «m'he quedat a la 120», «n'he vist un altre», «he començat la tercera». És un capítol si és una sèrie o un manga, una pàgina si és un llibre i, en una sèrie, «la tercera» és la temporada. El que encara no s'ha fet («Vull veure el 6», «M'he comprat el tom 3») no diu per on vas.
  - *Una segona part es diu com sempre:* «Dune 2», «la segona de Dune», «el tercer llibre de Harry Potter», «l'última de Misión imposible». La web sap com es titula (`js/sagas.js`) i, si el nom és d'una pel·lícula i d'un llibre, mana el verb («he llegit el segon de Dune» és «El mesías de Dune»); sense verb, la pel·lícula. D'una sèrie, «la segona de Fargo» és la temporada.
  - *Si parla d'unes quantes coses* («He vist Dune i Alien», «He vist les tres de Matrix»), se'n fa una llista.
  - *Un títol de debò no es toca*, encara que ho sembli («Ayer no termina nunca», «Vacaciones en Roma»). Si el títol no es coneix, cal que la frase ho digui clar: un verb al davant, o comes.
  - El mateix val per al cercador («Afegeix «…»»), per al que es comparteix des d'una altra app i per a cada línia d'una llista escrita.
- **El que ja tens, al dia amb una frase.** Si la frase parla d'una cosa que ja és a les teves fitxes, no se'n fa cap altra: surt què en tens i el botó amb el que s'hi posaria. Amb «Vaig pel 8 de The Bear», «Posa-hi temporada 2, capítol 8». Un toc, o «Desa», i ja hi és; l'avís diu què s'hi ha posat i es pot desfer.
  - *Què s'hi posa:* per on vas, l'estat, la nota (si en canvia una, ho diu: «★ 8 → ★ 9»), la data, amb qui, qui ho recomana, on ho veus i, si no hi eren, el punt al mapa i l'enllaç. Les hores i els capítols de més se sumen: «He jugat 3 hores a Elden Ring» passa de 30 a 33. I amb el que queda també n'hi ha prou: «Em queden 50 pàgines de 1984» hi posa la 276, si se sap que en té 326.
  - *Si pot ser dues coses*, es tria: «The Bear, un 8», quan encara hi ets, pot ser que l'hagis acabada o només la nota. Si ja constava acabat, s'ofereix com a repetició, amb aquella data i nota.
  - *Si és una altra cosa que es diu igual*, «Desa-la a part». Un altre any, un altre autor o una altra ciutat ja no es confonen.
  - *Val a tot arreu:* al títol, al cercador (sense obrir cap formulari), compartint-ho des d'una altra app i a una llista enganxada, on surt a part, «Ja els tens: es posen al dia».
- **Títol repetit.** La llista de suggeriments marca els que ja són a les teves fitxes. Si ja hi ha una fitxa amb el mateix títol i categoria (sense comptar majúscules ni signes, ni com s'escrigui: «Hades 2» és «Hades II», «It Takes 2», «It Takes Two», «Spiderman», «Spider-Man», i «Pau i Treva», «Pau & Treva»), el formulari ho avisa i ofereix afegir-hi una repetició o obrir-la; si estava pendent o a mitges, també passar-hi el que s'està escrivint.
- **Fitxes repetides.** Si una mateixa cosa és dues vegades (també amb el títol en l'altre idioma, «Squid Game» i «El juego del calamar», o escrit d'una altra manera, «Hades 2» i «Hades II»), l'inici ho diu. «Ajunta-les» en fa una de sola: les altres vegades que l'has acabada passen a repeticions, s'omple el que falta i no es perd cap nota ni opinió; les que sobren van a la paperera i es pot desfer. Si són coses diferents, no ho torna a dir en aquell aparell. Els viatges no compten.
- **Un avís cada vegada.** A l'inici no se n'acumulen: primer el de la còpia de seguretat, després el de les repetides i al final el dels exemples.
- **Cerca.** Mira el títol, l'opinió, les etiquetes, les persones, les dades, la categoria, l'estat, el mes i l'any, si és preferida i qui la recomana («juegos favoritos», «japonès de Madrid»), i entén les èpoques com es diuen («estiu 2025», «fa dos anys», «el mes passat», «dissabte», «del 3 al 7 de març»), sense accents i en els dos idiomes. Una plataforma es troba amb qualsevol dels seus noms («play 5», «disney plus»). Primer surten les fitxes que es diuen així (si no has triat un altre ordre). El títol val escrit d'una altra manera, amb les mateixes regles que les propostes: tot junt («spiderman» és «Spider-Man»), amb el número en xifres, en romanes o amb lletres («final fantasy 7» és «Final Fantasy VII», «8 apellidos», «Ocho apellidos vascos», i «hades dos», «Hades II»; un número amb lletres tot sol, «dos», és només aquesta paraula) i amb la «i» escrita o amb «&» («law and order» és «Law & Order»). Una segona part es troba com es diu («dune 2», «la segona de dune»). Busca primer a la llista on ets, i si allà no hi ha res ensenya el que tens a la resta, també el que amagava un filtre. Si res no coincideix, ensenya el que s'hi assembla (una lletra malament o una paraula de més) i ofereix apuntar-ho. Amb una frase («vaig pel capítol 8 de The Bear») troba la fitxa i ofereix posar-la al dia. Al mòbil, la lupa de dalt hi porta des de qualsevol pantalla. Es manté en passar d'una llista a una altra i es treu en anar a una altra pantalla.
- **Ordre.** Surt al costat de quantes fitxes hi ha, i es canvia allà mateix: per data, per nota o pel títol. Cada llista recorda el seu, a cada aparell. En una cerca van davant les que més hi encaixen; si allà se'n tria un altre, val fins que s'esborra la cerca.
- **Filtres.** Estat, nota, any, etiqueta, amb qui i el que toca a cada categoria (on la vas veure, plataforma, gènere…). Amb el tauler plegat es veu quins hi ha posats, i tocar-ne un el treu. El que no té res per triar no surt.
- **D'una fitxa a la següent.** Oberta des d'una llista, al final hi ha l'anterior i la següent, amb l'ordre i els filtres que hi hagi. També lliscant el dit o amb les fletxes del teclat.
- **Pendents.** Mentre una fitxa és pendent, «Més detalls» no pregunta el que només se sap després: què has demanat, què has gastat o què ha estat el millor. Si ja hi havia alguna cosa escrita, es continua veient. A la llista, cada pendent té un botó amb el que toca: començar-lo o, si és una pel·lícula o un lloc, posar-hi la nota. Quan n'hi ha més de dotze, s'hi pot buscar i cada categoria té el seu filtre (la plataforma, el gènere…); «Un a l'atzar» tria entre els que es veuen.
- **Dates d'un viatge.** En posar la sortida, la tornada comença el mateix dia (i no avui), i es veu quants dies són.
- **Notes per apartat.** Són un botó. Si en poses en una categoria, allà ja surten obertes.
- **Etiquetes i persones.** Prémer-ne una a la fitxa obre totes les que la tenen. Al formulari, les que més fas servir en aquella categoria són a un toc, sense les que ja es trien com a gènere o plataforma.
- **Diverses alhora.** «Tria'n diverses» les fa favorites, els posa o treu una etiqueta, els canvia l'estat o les envia a la paperera, i es pot desfer. En canviar l'estat, la data no es toca, i no surten els estats que esborrarien notes o dates.
- **Mapa dels llocs per menjar.** Visitats i pendents, amb la cerca i els filtres de la llista. Al mòbil, el tipus de cuina surt amb els filtres i el mapa hi cap sencer. Els punts que es taparien surten en un de sol amb quants són: en tocar-lo, el mapa s'hi acosta, i si són al mateix portal surt la llista. Un botó per zona (els llocs a menys de 25 km l'un de l'altre) hi porta el mapa; si n'hi ha a més de 300 km, s'obre per la de l'últim punt marcat. Qualsevol mapa es pot veure a tota la pantalla i va del món sencer al portal. En obrir-lo, els que no tenen punt es busquen sols, pel nom i la ciutat: el que és clar s'hi posa (es pot desfer), dels altres tries quin és i, si no surt perquè no té ciutat, s'escriu allà mateix. Els que no han sortit clars no es tornen a buscar fins que en canvia el nom o la ciutat. «Què tinc a prop» llista els cinc més propers; la ubicació no es desa.
- **Quan se'n porten moltes de cop**, en desar es tanca la pantalla i un avís diu què s'ha fet, amb «Desfés». Les portades es busquen soles; si tot són llocs, s'obre el mapa, que busca els que no tenen punt. Queden per ordre: primer, el que has tocat fa menys. A l'inici, «En curs» n'ensenya dotze i «Mostra-les totes» obre la llista sencera.
- **Jocs de Steam** (*Ajustos → Porta el que ja tens*, o des de l'inici i de cada categoria si encara no hi ha res). Amb la peça de [Steam amb un botó](#steam-amb-un-botó), s'inicia sessió a Steam i la llista ve sola. Sense ella, Steam no deixa que una altra web demani la teva llista: amb la teva [clau](https://steamcommunity.com/dev/apikey) i el número del teu compte la web prepara l'enllaç, i el text que surt s'enganxa amb un botó: els jocs apareixen sols. Si amb el mòbil el text arriba tallat, agafa els que hi ha i diu quants en falten. Tries quins jocs i en quin estat; es desen amb les hores, la caràtula, el dia que els vas començar i l'últim que hi vas jugar: a la línia temporal cada joc hi surt sencer. Sense la peça, el dia que els vas començar és en un altre text de Steam, que s'obre i s'enganxa igual; si falta en jocs que ja tens, la línia temporal ho diu i hi porta. El gènere, que Steam no diu, el posa la web sola: arriba amb els jocs que portes i, en obrir-la, als que ja hi eren; es pot desfer. Les betes i les parts que Steam llista a part («Open Beta», «Multiplayer») se sumen al seu joc, si també hi és. Si ho repeteixes, pugen les hores i es posa el dia de començar que falti. Els acabats que has tornat a jugar arriben fins a l'últim dia, si no els desmarques, i els «En curs» que fa més d'un mes que no toques surten a part, per donar-los per acabats. Els de menys d'una hora no surten. La clau no es desa enlloc.
- **Jocs d'altres botigues** (Epic, GOG, Rockstar, Ubisoft, EA, Xbox, PlayStation…). Cap no deixa que una altra web demani la teva llista. [Playnite](https://playnite.link), un programa gratuït per a Windows, les ajunta totes, i el seu complement *Playnite Library Exporter* en deixa un fitxer (`playnite-library.json`) que es tria aquí i es llegeix sense enviar-lo enlloc. El mateix joc a dues botigues és una sola fitxa. Els que no tenen hores, que moltes botigues no diuen, es demanen amb un botó.
- **Llistes d'AniList.** Amb el nom d'usuari n'hi ha prou, si la llista és pública: manga, manhwa, novel·les, sèries i pel·lícules d'anime, amb l'estat, el capítol, la nota i les dates, i amb el que AniList sap de cada obra (autor o director, any, gèneres, totals). En repetir-ho, el que ja hi ha es posa al dia, sempre endavant (el capítol, el que has començat o acabat, la nota que no hi era), i s'ofereix omplir el que falti. El nom només es recorda en aquest aparell.
- **Llibres de Goodreads i pel·lícules de Letterboxd.** Cada web deixa baixar un fitxer amb tot el que hi tens; es tria aquí (el `.zip` de Letterboxd, sense descomprimir) i es llegeix sense enviar-lo enlloc. Venen l'estat, la data, la nota (de 5 a 10), la crítica, l'autor i les pàgines; les vegades que has tornat a veure una pel·lícula, com a repeticions. El que tenies pendent i allà ja consta acabat passa a acabat, sense tocar la teva nota ni la teva opinió. Aquestes webs donen els títols en anglès: els més coneguts (`js/titulos.js`) surten en castellà, i no es dupliquen si ja els tens amb un nom o amb l'altre. També es troben amb qualsevol dels dos noms en cercar, i el formulari avisa si apuntes l'altre. El mateix val per a les sèries, els mangues, els manhwes i els jocs coneguts (`js/famosas.js`), també en portar-los d'AniList o de Steam: «Ataque a los titanes» i «Attack on Titan» són la mateixa fitxa.
- **Llocs de Google Maps.** Google no deixa que una altra web demani els teus llocs, però [Google Takeout](https://takeout.google.com/) te'n dona un fitxer. Es tria aquí tal com arriba i no s'envia enlloc. Els destacats i les teves ressenyes porten l'adreça, el punt, la nota i el text; de les llistes, Google només diu el nom, i el punt es busca sol en obrir el mapa. Google no diu què és cada lloc: surten marcats els que pel nom semblen de menjar o tenen nota teva, i la resta es marca a mà. Els que no has puntuat queden com a «Hi vull anar», o tots com a visitats amb un botó. Als que ja tenies apuntats només s'hi posa el que els falta: el punt, l'adreça, la ciutat o l'enllaç.
- **Una llista escrita.** La nota del mòbil, un missatge o unes files d'un full de càlcul: s'enganxa i surt una fitxa per línia, per triar-les abans de desar. Unes quantes línies de la mateixa cosa, com en un diari («Vaig pel 6 de The Bear», «He acabat The Bear, un 9»), en fan una de sola. No s'envia enlloc.
  - *Del costat del títol* s'entén la nota (`9/10`, `★★★★`, `8,5`), la data o l'any, per on vas (`T2 E5`, `cap. 1100`, `120/300`, `45%`), l'autor o el director, la ciutat i l'adreça, el país, el gènere, qui ho recomana, l'enllaç, les caselles marcades i la plataforma, el format o la cuina amb qualsevol dels seus noms («Disney Plus», «Play 5», «Kindle», «japonès»), també sense separar-la («Dark a Netflix»). També s'entén una frase («He acabat Elden Ring a la Play 5, un 9»). Un número sol al final és la nota si gairebé totes les línies n'hi porten, i el capítol en un manga (`One Piece 1100`). El que no s'entén es queda al títol.
  - *Si és barrejada*, cada títol conegut va a la seva categoria («Breaking Bad» a Sèries, «Elden Ring» a Videojocs), i el que ja tens apuntat, on el tens. Si no es coneix, ho pot dir on es mira o s'hi juga: «Una cosa (PS5)» és un videojoc. La resta va a la categoria de la majoria, o a l'última que has fet servir. Cada cosa diu la seva categoria i es canvia allà mateix; «Tot a Videojocs» ho ajunta. Si la llista s'obre des d'una categoria, o en tries una, tot hi va, i «Posar cada cosa a la seva categoria» ho reparteix.
  - *Una capçalera* («Pelis per veure:», «Llegits 2023:») diu de què són i en quin estat estan les de sota; amb «Per llegir:», «Dune» és el llibre. Un parèntesi, «Dune (llibre)», ho diu d'una sola. Una línia amb comes també es parteix.
  - *On és:* a *Ajustos → Porta el que ja tens*, a les categories buides, a «Unes quantes alhora» del formulari, i en enganxar al títol tres línies o més, o dos enllaços. El que s'ha escrit es queda en aquell aparell fins que es desa.
- **Portades que falten.** Després de portar una llista es busquen soles, de fons, mentre fas una altra cosa; a qualsevol llista, «Cerca portades» busca les que hi faltin. Es pregunta a les mateixes fonts que els suggeriments, d'una en una.
  - *Les que estan clares es posen soles:* l'única que es diu igual, la que casa amb l'any o l'autor de la fitxa, o la que és molt més coneguda que les altres. Arriben també les dades que la fitxa tingui buides (autor o director, any, gèneres, pàgines, capítols…). El que ja hi ha escrit no canvia; només un títol picat de pressa («breaking bad») passa a escriure's com allà.
  - *Les dubtoses es pregunten al final:* l'avís diu quantes n'hi ha i «Mostra» ensenya, de cada una, les que poden ser. Es toca la bona i ja està desada; si el títol tenia una errada, es corregeix.
  - *Les que no surten* es diuen a part, per corregir-ne el títol o posar-hi una foto. El que s'ha posat sol es pot desfer, i no canvia l'ordre d'«En curs».
- **Posar nota de pressa.** La fitxa acabada que no té nota porta «Posar nota»: es puntua allà mateix i «Desa i segueix» passa a la següent de la categoria. Per trobar-les, el filtre «Nota → Sense nota». En acabar de portar els jocs de Steam també s'ofereix.
- **Si una font no contesta** (la Wikipedia limita les consultes), es diu sota el títol i es torna a provar sol. Mentrestant surten els títols coneguts que ja porta la web (`js/famosas.js`), sense portada. Els jocs, mentrestant, surten de la botiga de Microsoft (no hi ha els de Nintendo), i els llibres, d'Apple Books; davant de tot, els coneguts que poden ser.
- **Fitxes d'exemple.** La que edites, puntues o repeteixes passa a ser teva: «Esborra els exemples» ja no se l'emporta.
- **Expansions (DLC).** Un videojoc amb el gènere «Expansió» surt a la fitxa del seu joc, i des d'ella s'hi torna. «Afegeix una expansió», a la fitxa del joc, l'obre amb el títol començat. El joc és el que té el títol pel qual comença el seu («Elden Ring: Shadow of the Erdtree» va amb «Elden Ring»); no es desa res de nou.
- **Teclat.** `n` obre una fitxa nova, `/` porta a la cerca, Ctrl+Intro (⌘+Intro al Mac) desa el formulari i el primer tabulador ensenya «Salta al contingut».
- **Compartir una pàgina o enganxar-ne l'enllaç.** De la pàgina d'una obra (IMDb, Filmaffinity, Letterboxd, Netflix, Steam, Goodreads, Casa del Libro, MyAnimeList, la Wikipedia…) s'entén com es diu, de quina categoria és i, si ho diu, on es mira o la plataforma: «Breaking Bad (Serie de TV 2008–2013) - IMDb» és la sèrie «Breaking Bad». La pàgina no es visita: només se'n llegeixen el títol i l'adreça.
  - *Com:* a Android, amb la web instal·lada, «Comparteix» i Bitàcola. A tot arreu (l'iPhone no deixa compartir amb una web), enganxant l'enllaç al títol d'una fitxa nova o al cercador; si en són uns quants, un per línia, a «Una llista escrita».
  - *Si està clar quina obra és*, la fitxa s'obre ja omplerta, amb la portada i l'any per comprovar-ho. «Desfés» ensenya les altres, i en canviar de categoria es torna a buscar allà. Si n'hi ha dues que es diuen igual, es tria. El mateix passa en afegir el que has cercat i no hi era.
  - *Si ja la tens*, no se'n fa cap altra: s'ofereix posar-hi el que la pàgina digui i no hi fos (el punt d'un restaurant, on es mira) o el capítol de wtr-lab on ets, amb el seu enllaç. Si no diu res de nou, «Desa» obre la seva fitxa.
  - *L'enllaç* es desa si és d'on es llegeix; si la pàgina només parla de l'obra, no cal; el de qualsevol altra queda a l'opinió. També s'entenen els llocs de Google Maps, Apple Maps i OpenStreetMap i els capítols de wtr-lab.
  - No es desa res fins que es prem *Desa*.

## Línia temporal

Ensenya què es feia a cada època: tot el que té data. Com a gràfic o com a llista per mesos; cada aparell recorda l'última triada, i el zoom.

- **Què és cada marca.** Un carril per categoria. El que dura és una barra; el d'un sol dia, un punt; el que està en curs, una barra oberta fins avui; una repetició, un punt buit. Els punts que cauen junts es fan un de sol, amb el comptador.
- **Cada cosa, la seva línia.** Cada barra té lloc per al seu nom, a dins o al costat (si a la vora només se'n veu el final, també), i les files van del que va començar abans al que va començar després. Tot el gràfic té 64 files al mòbil i 100 a l'ordinador (el doble amb una sola categoria). Si no n'hi ha prou, el carril més ple es queda sense els noms de fora; si tampoc, ajunta les barres curtes en un comptador i, la resta, en una marca, «18 més», que s'obre com a llista. En baixar, els anys i la categoria es queden a dalt; a «Any» i «Mes», cada carril ocupa només les files que es fan servir en aquelles dates.
- **Dates aproximades.** Si només se sap el mes o l'any, la fitxa l'ocupa tot, amb la vora de ratlles.
- **Viatges.** També són una franja de fons, si se'n sap almenys el mes i, amb el zoom que hi ha, no quedaria en una ratlla. I la fitxa d'un viatge amb dies exactes llista el que s'hi va fer.
- **Moure's.** Zoom de tot, d'un any o d'un mes, fletxes, arrossegar, salt a un any i «Avui». Per sota de 900 px tot és més gran i es llisca amb el dit.

Els càlculs són a `MR.tiempo`, sense pantalla, i es proven a part.

## Resum

Un any, o tots: fitxes i nota mitjana per categoria, repartiment de notes, el més ben puntuat, amb qui, hores, pàgines, capítols, llocs i viatges. Prémer una dada obre les fitxes que hi ha al darrere. El més ben puntuat n'ensenya cinc; «Mostra-les totes» obre la resta, de millor a pitjor.

- **A quin any va cada cosa.** Al de la data en què es va acabar, deixar o visitar; cada repetició, al seu. El que està en curs o no té data només surt a «Tot»; el que està pendent no compta.
- **El que s'ha llegit** és el total de l'obra si està acabada i, si no, per on s'anava. Un total de manga sense unitat no se suma.
- **L'any en una imatge.** «Crea una imatge» en fa un PNG al mateix dispositiu, sense enviar res. No hi surten ni les despeses ni les persones.

Les hores d'una expansió se sumen a les del seu joc, sense comptar-la com un joc més.

Els càlculs són a `MR.resumen`, sense pantalla, i es proven a part.

## Suggeriments en escriure el títol

En triar-ne un, s'omplen el títol, la portada i el que la font sap. La nota, l'opinió, les dates i les etiquetes no es toquen, i «Desfés» ho torna com estava. El que ha posat queda apuntat a la fitxa (`sug`), per treure-ho si un dia es tria una altra obra. Són serveis públics, sense clau ni compte.

| Categoria | D'on surt | Què omple |
|---|---|---|
| Llibres | Open Library, i [MangaBaka](https://mangabaka.org) per a novel·les web i lleugeres | portada, autor, pàgines o capítols, gènere |
| Manga i manhwa | AniList | portada, autor, gènere, capítols o toms, publicació, demografia; i canvia sola entre manga i manhwa |
| Sèries | TVmaze | portada, gènere, emissió, plataforma |
| Pel·lícules | Wikipedia en català, castellà i anglès | cartell, director, any, gènere |
| Llocs per menjar | OpenStreetMap, amb el cercador [Photon](https://github.com/komoot/photon) | punt al mapa, ciutat, adreça, tipus de cuina |
| Viatges | la mateixa font, per a ciutats, illes i regions; els països els diu el navegador | destinació, país |
| Videojocs | Wikipedia en anglès; la caràtula, de Steam, de la Wikipedia o de Twitch, per aquest ordre | caràtula, gènere |

- **Què s'envia.** Només el text del camp del títol, al servei de la categoria triada, a partir de tres lletres (o menys, si són el títol sencer d'una obra coneguda: «It», «Up», «24»). Si és un títol conegut d'una altra categoria, el nom d'aquell títol va també al servei de la seva. Per a les portades, a més, el nom dels jocs suggerits va a Twitch dins l'adreça de la imatge, i el títol de l'obra triada (i l'autor, als llibres) pot anar a les fonts de més portades. Cap altra dada, ni galetes, ni l'adreça de la pàgina; com amb qualsevol web, el servei veu l'adreça IP. Es poden desactivar a *Configuració*; llavors, *Cerca una portada* continua buscant quan el prems.
- **Primer, el més probable.** L'ordre surt de com s'assembla el títol i de com és de coneguda l'obra a cada font: amb «one», One Piece va davant d'un manga que es digui «One». Un article al davant no compta («padri» és «El Padrino»), ni l'apòstrof («assassins creed», «assassin creed»). Una xifra val per la romana («final fantasy 7» és «Final Fantasy VII», i «rocky 2», «Rocky II»), també per demanar a la font el títol conegut amb el seu nom. I el número amb lletres, en els tres idiomes: «8 apellidos vascos» és «Ocho apellidos vascos», «it takes 2», «It Takes Two», i «los cien», «Los 100» (en un títol d'una sola paraula no: «Seven» i «Once» es diuen així; i a mig escriure, la darrera paraula tampoc: «the set» pot ser «The Settlers»). Tampoc cal l'espai ni el guionet: «spiderman» és «Spider-Man» i «onepiece», «One Piece» (a mig escriure, quan arriba al final d'una paraula del títol, «xmen», o ja són sis lletres, «dragonb»). La «i» entre dues paraules val escrita, en l'idioma que sigui, o amb «&» («law and order» és «Law & Order», i «rick & morty», «Rick and Morty»), i «versus» o «v» és «vs». Amb una lletra malament també surt el títol conegut («one peice», «naruot», «atack on titan»: una lletra de més, de menys, canviada o dues de girades), demanat a la font pel seu nom, perquè n'hi ha que amb una errada no troben res; amb menys de set lletres, sense comptar l'article, ha de ser la paraula sencera («poter» és «Potter»), i una xifra no és cap errada («Persona 4» no és «Persona 5»). Els accents no compten, i a les fonts que no troben res si la pregunta en porta (AniList i la botiga de Microsoft: «pokémon», «röki») se'ls pregunta sense; tampoc l'apòstrof corbat que posen els mòbils («Boy’s Abyss»), que hi va recte. Entre dues sèries que es diuen igual, va primer la que és en castellà o en català («Crims», la de TV3 i no una d'anglesa), si no és molt menys vista. Als llibres, que venen de dues fonts, se n'agafa un de cada perquè cadascuna mesura la fama a la seva manera; però si el següent d'una porta l'escrit en paraules senceres («It Ends with Us», amb «it») i el de l'altra només hi comença («Itai no wa…»), va abans el primer. El que una font torna sense que s'assembli a l'escrit no surt, si n'hi ha que sí; tampoc un títol inacabable que només porta les paraules a dins, ni el mateix títol repetit sense cap més dada. Dels llibres, a més, cada font només en dona un per títol i autor (Open Library en té sovint diversos registres): un altre del mateix autor, o sense autor, es té per repetit; amb una altra firma és un altre llibre i surt.
- **Els títols coneguts** (`js/famosas.js` i `js/titulos.js`, uns quatre mil entre totes les categories). Si el que s'escriu és el començament d'un («naru», «break»), o d'una paraula de dins («calam»), es demana també aquell títol a la mateixa font, que sovint només busca paraules senceres, i va al davant. La llista sap com es diuen aquí i com s'abreugen: amb «el juego del cal» es pregunta per «Squid Game» i surt «El juego del calamar», amb el nom d'allà a sota; amb «lol», League of Legends (i «tlou», «bg3», «twd», «lcdp», «dbz», «lotr» o «esdla»); i els manga i manhwa més coneguts, que AniList només sap pel nom de fora, també pel d'aquí («el lector» és «El lector omnisciente»; «bola de dragon», «lamu» o «campeones», Dragon Ball, Urusei Yatsura i Captain Tsubasa). D'una obra que allà va per parts (JoJo), cada part surt també pel seu nom («stone ocean»), i amb «jojo» la primera va davant. De cada obra surt un sol nom, i si s'escriu sencera però d'una altra manera («boys abyss» per «Boy's Abyss») es demana també ben escrita. Una obra es reconeix per qualsevol dels noms que la font en sap (Open Library dona el de l'obra, «The Way of Kings», i el de l'edició d'aquí, sense la col·lecció del final). A Open Library se li demanen els tres coneguts més probables en una sola petició («har»: tres de Harry Potter, amb autor i portada), i els seus títols, que cada edició escriu a la seva manera («El Señor De Los Anillos», «HABITOS ATOMICOS»), surten escrits com a la llista; a les altres fonts, només els que van tots en majúscules («ELDEN RING»). Si la font no el té, o no contesta i en contesta una altra, surt igualment, només amb el nom. Quan la font principal no contesta del tot (ni el seu recanvi) i la llista surt sense ella, se li torna a preguntar sola al cap de tres segons, una vegada; si tampoc contesta, el peu de la llista diu que hi pot faltar alguna cosa. Les expansions (DLC) van darrere del seu joc i ho diuen.
- **Una saga, pel seu nom** (`js/sagas.js`: unes 150 de pel·lícules, 60 de llibres i 50 de jocs). Amb «Harry Potter» surten els seus títols, del primer a l'últim (els jocs, pel més conegut), i els que ja tens deixen el lloc al següent; «dune 2» o «kill bill 2» proposen el que es diu d'una altra manera. En tocar-ne un que només porta el nom, la font es torna a preguntar pel títol sencer i, si és clar quin és, la fitxa s'omple sola. «Cerca portades» també sap que la fitxa «Kill Bill 2» és «Kill Bill: Volumen 2».
- **Si és d'una altra categoria.** La fitxa nova s'obre en l'última categoria que s'ha fet servir. Si s'hi escriu un títol conegut d'una altra («elden ring» apuntant una sèrie) i aquí no n'hi ha cap que comenci així, es proposa el primer, dient què és i amb el seu color, i en triar-lo la fitxa hi passa («Desfés» la torna). Surt amb el títol sencer o des de cinc lletres. Si aquí hi ha obres que comencen igual («naruto» apuntant un joc: n'hi ha uns quants), va l'últim, i només amb el títol sencer; si també és un títol d'aquí, no surt. En completar fitxes ja desades no es mira: la fitxa ja diu què és.
- **Només portades verticals.** Cada imatge es comprova abans d'ensenyar-la. Si la del suggeriment no serveix, es prova la següent i, en triar-lo, dues fonts més: [CheapShark](https://apidocs.cheapshark.com/) (diu el número de Steam) i Microsoft Store per als jocs, i Apple Books per als llibres. Només s'accepta el que es diu igual i, als llibres, és del mateix autor.
- **Llocs per menjar.** Amb el nom s'envia també la zona de l'últim punt marcat, arrodonida a un quilòmetre, perquè surti primer el que hi ha a prop. Photon és un servei gratuït i sense garanties: si en 4,5 segons no contesta, o no troba res, el botó «Cerca aquest lloc al mapa» ho pregunta una vegada a Nominatim, que no admet consultes mentre s'escriu. En obrir el mapa, dels llocs sense punt se'n pregunten el nom i la ciutat: primer a Photon i, si no queda clar, a Nominatim. Amb els suggeriments desactivats, només en prémer el botó.
- **On es desen.** Es copien, reduïdes, a la base de dades pròpia quan el servei ho permet; si no, se'n desa l'adreça i, si deixa de carregar, es veu la portada de color.
- **wtr-lab.** No deixa que una altra web el consulti. En enganxar-ne l'enllaç, el títol i el capítol es llegeixen de la mateixa adreça.
- **Si un servei no respon**, se'l deixa tranquil una estona i el formulari funciona igual, a mà.
- **Llicències.** Les dades de MangaBaka són lliures per a ús personal, citant-lo ([condicions](https://mangabaka.org/developers/concepts/license-and-attribution)). Els cartells i les caràtules de la Wikipedia hi són sota ús legítim: no s'haurien de fer servir en una web pública.

## Mapes i enllaços de Google Maps

A part dels suggeriments, els mapes són l'única cosa que surt cap a un tercer, i només quan n'hi ha un a la vista o es busca un punt. A `tile.openstreetmap.org` se li demanen les imatges, i a `nominatim.openstreetmap.org` hi va el text que hi cerques (amb la zona que ensenya el mapa) o, si en falta la ciutat o l'adreça, les coordenades del punt. En triar un lloc pel nom, se li demana el tipus de cuina amb el número del lloc.

L'enllaç de Google Maps es desa tal qual i a Google no se li demana res:

- **Enllaç llarg:** les coordenades es llegeixen del mateix text.
- **Enllaç curt** (`maps.app.goo.gl/…`): no les porta. Si s'hi enganxa també el nom del lloc, es busca a OpenStreetMap; si no hi surt, el mapa va a la zona perquè hi toquis el punt.
- **Codi plus** (`C5M2+2G Barcelona`): posa el punt exacte. El sencer es calcula sense demanar res; el curt necessita la població o un mapa obert a la zona.

## Steam amb un botó

Steam només dona la llista de jocs a un servidor amb una clau. `eines/steam` és aquest servidor: un Worker gratuït de Cloudflare que comprova l'inici de sessió amb Steam i en torna els jocs a la web, amb el dia que es va començar cadascun (Steam només el diu del compte de qui és la clau). No desa res, i la clau només és allà.

1. Agafa la teva [clau de Steam](https://steamcommunity.com/dev/apikey) (si demana un domini, escriu `localhost`).
2. Prem el botó, entra a Cloudflare i enganxa la clau a `STEAM_KEY`. Cloudflare crea una còpia de la carpeta al teu GitHub.

   [![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/edscon/bitacora/tree/main/eines/steam)
3. Copia l'adreça que surt (`https://bitacola-steam.….workers.dev`) a `MR.STEAM_PUENTE`, a `js/config.js`.

Si la web és en una altra adreça, canvia `WEB` a `eines/steam/wrangler.jsonc`: és l'única que pot llegir els jocs. Qualsevol que hi iniciï sessió només hi veu els seus.

## Posar-la en marxa amb un projecte propi

1. **Firebase.** Crea un projecte a la [consola de Firebase](https://console.firebase.google.com/) i afegeix-hi una app **web** (no cal Firebase Hosting).
2. **Authentication → Sign-in method:** activa *Google* i *Correu electrònic/contrasenya*. A *Settings → Authorized domains*, afegeix el domini de GitHub Pages (`el-teu-usuari.github.io`).
3. **Firestore Database:** crea la base de dades en mode de producció i enganxa-hi el contingut de [`firestore.rules`](firestore.rules) a la pestanya *Rules*.
4. Copia el bloc `firebaseConfig` de l'app web a [`js/firebase-config.js`](js/firebase-config.js).
5. Executa `node eines/preparar.mjs`, puja els canvis i activa **Pages** al repositori (*Settings → Pages → Deploy from a branch → `main` / root*).

La configuració de Firebase que hi ha a `js/firebase-config.js` no és cap secret: identifica el projecte, però no dona accés a les dades. L'accés el decideixen l'inici de sessió i les regles de Firestore.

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
npm test               # totes les proves (uns 5 minuts)
```

```bash
npm test -- sessio pwa # només algunes
```

`npm test` executa fins a quatre proves alhora (tantes com nuclis tingui l'ordinador), cadascuna amb els seus emuladors en uns ports propis (a partir del 9200): els que tinguis engegats no es toquen. Les més llargues van partides en dues, mòbil i ordinador, i es fan alhora. En acabar en fa el resum i ho atura tot, i surt amb error si alguna prova falla. Si una s'encalla, s'atura al cap de vuit minuts i s'ensenya el que portava escrit. Amb `npm test -- --carrils=1` van una darrere l'altra.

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
| `llocs` | tots els llocs per menjar en un mapa, i buscar sols els que no tenen punt (amb Photon i OpenStreetMap simulats) |
| `compartir` | el que arriba compartit des d'una altra app o enganxat al títol: què s'entén de cada web i la fitxa que s'omple sola |
| `copia` | recuperar una còpia de centenars de fitxes i buidar una paperera gran |
| `llistes` | les capçaleres de les llistes al mòbil i el «+» de cada secció |
| `contrast` | que tots els textos es llegeixin bé (contrast de 4,5 a 1), en clar i en fosc |
| `diverses` | triar diverses fitxes i canviar-les alhora, i desfer-ho |
| `etiquetes` | les etiquetes i les persones d'una fitxa porten a totes les seves |
| `anilist` | portar les llistes d'AniList amb el nom d'usuari (AniList simulat), repetir-ho, omplir el que falta a les que ja hi són i desfer-ho; i d'on s'ofereix portar coses |
| `arxius` | portar el CSV de Goodreads, el `.zip` de Letterboxd i el de Google Maps, el que ja era pendent, repetir-ho, desfer-ho i els fitxers equivocats |
| `escrita` | una llista ja escrita: què s'entén de cada línia, el que ja hi era, desar-la, desfer-ho i no perdre-la en tancar |
| `frase` | una frase al títol, al cercador o compartida: què se n'entén, en castellà i en català, els títols que ho semblen i no ho són, i tot el camí fins a desar-la, desfer-la o fer-ne una llista |
| `aldia` | el que ja tens, al dia amb una frase o un enllaç: què hi canvia cadascuna, quina de les teves és, i tot el camí des del formulari, el cercador, una altra app i una llista fins a desfer-ho |
| `repetides` | trobar les fitxes repetides, ajuntar-les sense perdre res, desfer-ho i dir que són diferents |
| `portades` | buscar soles les portades i les dades que falten (amb TVmaze, Wikipedia i Open Library simulades): què es posa sol, què es pregunta, triar-ne una, desfer-ho i què passa si deixen de contestar |
| `steam` | les expansions dins del seu joc, posar nota sense obrir el formulari i portar els jocs de Steam: el botó de connectar (amb el Worker de debò i Steam simulat), el text enganxat (també tallat o repetit), el dia que es va començar cada joc i l'últim que s'hi ha jugat, el gènere, les parts sumades al seu joc, el fitxer de Playnite, què és nou, què es desa, repetir-ho i desfer-ho |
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
