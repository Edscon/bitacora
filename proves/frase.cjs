/* Una frase, com es diu o es dicta: què se n'entén (en castellà i en català) i tot el camí, des d'escriure-la al títol fins a desar-la,
   desfer-la o fer-ne una llista; també des del cercador i des del que es comparteix. A mida de mòbil, i d'ordinador en fosc i castellà. */
const c = require("./comu.cjs");
const { ok } = c;
const CLAU = "clau-de-prova-1";
const amb = (o) => c.WEB + (c.WEB.endsWith("/") ? "" : "/") + "?" + new URLSearchParams(o);
const net = (x) => String(x || "").replace(/\s+/g, " ").trim();

/* Avui és divendres, 25 de desembre de 2026. [categoria on s'està, la frase, el que en surt: «categoria estat Títol | la resta», i « // » entre
   una cosa i l'altra] */
const FRASES = [
  /* el que s'ha fet: què, quan, on, amb qui i la nota */
  ["videojuegos", "he visto dune en hbo un nueve", "peliculas terminado Dune | nota=9 donde=HBO Max"],
  ["videojuegos", "Ayer vi Dune en HBO, un 9", "peliculas terminado Dune | nota=9 fin=2026-12-24 donde=HBO Max"],
  ["series", "He acabado Elden Ring en la Play 5, un 9", "videojuegos terminado Elden Ring | nota=9 plataforma=PS5"],
  ["videojuegos", "Me he pasado Hollow Knight, 40 horas, un 10", "videojuegos terminado Hollow Knight | nota=10 horas=40"],
  ["videojuegos", "Acabo de terminar de leer 1984", "libros terminado 1984"],
  ["videojuegos", "me he leído el nombre del viento y me ha gustado mucho", "libros terminado El nombre del viento | veredicto=gusto"],
  ["videojuegos", "Terminé Breaking Bad el mes pasado, nueve y medio", "series terminado Breaking Bad | nota=9.5 fin=2026-11"],
  ["videojuegos", "Hoy he visto en el cine Barbie con Laura", "peliculas terminado Barbie | fin=2026-12-25 con=Laura donde=Cine"],
  ["videojuegos", "El sábado vimos Alien con Marc y Júlia, un 8,5", "peliculas terminado Alien | nota=8.5 fin=2026-12-19 con=Marc+Júlia"],
  ["videojuegos", "Vi Interstellar hace dos semanas en Netflix", "peliculas terminado Interstellar | fin=2026-12 donde=Netflix"],
  ["videojuegos", "Ayer por la noche terminé The Last of Us en HBO Max", "series terminado The Last of Us | fin=2026-12-24 plataforma=HBO Max"],
  ["videojuegos", "Le pongo un 8 a Dune", "peliculas terminado Dune | nota=8"],
  ["videojuegos", "He visto Dune. Me ha encantado. Un 9.", "peliculas terminado Dune | nota=9"],
  ["videojuegos", "He visto la serie Fargo, 8 sobre 10", "series terminado Fargo | nota=8"],
  ["videojuegos", "He leído 1984 de George Orwell en el Kindle, un 10", "libros terminado 1984 | nota=10 formato=ebook autor=George Orwell"],
  ["videojuegos", "acabado hades en la switch", "videojuegos terminado Hades | plataforma=Switch"],
  ["videojuegos", "He completado al 100% Hollow Knight", "videojuegos terminado Hollow Knight | completo=true"],
  ["videojuegos", "En 2019 leí El imperio final", "libros terminado El imperio final | fin=2019"],
  ["videojuegos", "Leí El imperio final en marzo de 2024", "libros terminado El imperio final | fin=2024-03"],
  ["videojuegos", "Este verano he leído Patria", "libros terminado Patria | fin=2026"],
  ["videojuegos", "El 12 de marzo vi Dune", "peliculas terminado Dune | fin=2026-03-12"],
  ["videojuegos", "Anoche vimos Una cosa rara en Filmin con mis padres", "peliculas terminado Una cosa rara | fin=2026-12-24 con=Mis padres donde=Filmin"],
  ["videojuegos", "Terminado Death Note, vaya final", "manga terminado Death Note | opinion=Vaya final"],
  ["videojuegos", "Ahir vaig veure Dune a HBO, un 9", "peliculas terminado Dune | nota=9 fin=2026-12-24 donde=HBO Max"],
  ["series", "He acabat Elden Ring a la Play 5, un 9", "videojuegos terminado Elden Ring | nota=9 plataforma=PS5"],
  ["videojuegos", "M'he passat Hollow Knight, 40 hores, un 10", "videojuegos terminado Hollow Knight | nota=10 horas=40"],
  ["videojuegos", "He llegit El nom del vent, m'ha encantat", "libros terminado El nom del vent | veredicto=encanto"],
  ["videojuegos", "Vaig acabar Breaking Bad el mes passat, nou i mig", "series terminado Breaking Bad | nota=9.5 fin=2026-11"],
  ["videojuegos", "Avui he vist al cinema Barbie amb la Laura", "peliculas terminado Barbie | fin=2026-12-25 con=Laura donde=Cine"],
  ["videojuegos", "Dissabte vam veure Alien amb en Marc i la Júlia, un 8,5", "peliculas terminado Alien | nota=8.5 fin=2026-12-19 con=Marc+Júlia"],
  ["videojuegos", "he vist dune a hbo un nou", "peliculas terminado Dune | nota=9 donde=HBO Max"],
  ["videojuegos", "Hem vist Parásitos i ens ha encantat", "peliculas terminado Parásitos | veredicto=encanto"],
  ["videojuegos", "M'he llegit el llibre 1984, un vuit i mig", "libros terminado 1984 | nota=8.5"],
  ["videojuegos", "Fa dues setmanes vaig veure Interstellar", "peliculas terminado Interstellar | fin=2026-12"],
  /* el que està en marxa, i per on es va */
  ["videojuegos", "Estoy leyendo 1984, voy por la página 120", "libros en_curso 1984 | voy=120pagina"],
  ["videojuegos", "Estoy viendo The Bear, temporada 2 capítulo 5", "series en_curso The Bear | voy=2x5capitulo"],
  ["videojuegos", "Ayer empecé Severance", "series en_curso Severance | inicio=2026-12-24"],
  ["videojuegos", "Voy por el capítulo 1100 de One Piece", "manga en_curso One Piece | voy=1100capitulo"],
  ["videojuegos", "Voy por la página 120 de 1984", "libros en_curso 1984 | voy=120pagina"],
  ["videojuegos", "Voy por la temporada 3 de The Bear", "series en_curso The Bear | voy=3x1capitulo"],
  ["videojuegos", "Estoy jugando a Celeste en el móvil", "videojuegos en_curso Celeste | plataforma=Móvil"],
  ["videojuegos", "Estoy con Elden Ring, llevo 30 horas", "videojuegos en_curso Elden Ring | horas=30"],
  ["videojuegos", "Estic veient The Bear, temporada 2 capítol 5", "series en_curso The Bear | voy=2x5capitulo"],
  ["videojuegos", "Vaig pel capítol 1100 de One Piece", "manga en_curso One Piece | voy=1100capitulo"],
  ["videojuegos", "Ahir vaig començar Severance", "series en_curso Severance | inicio=2026-12-24"],
  ["videojuegos", "Estic jugant a Celeste al mòbil", "videojuegos en_curso Celeste | plataforma=Móvil"],
  ["videojuegos", "estoy por el capítulo 5 de the bear", "series en_curso The Bear | voy=5capitulo"],
  ["videojuegos", "Voy por el capítulo 5 de la temporada 2 de The Bear", "series en_curso The Bear | voy=2x5capitulo"],
  ["videojuegos", "Vaig pel capítol 5 de la segona temporada de The Bear", "series en_curso The Bear | voy=2x5capitulo"],
  ["videojuegos", "vaig per la meitat de Dune", "libros en_curso Dune | voy=50porcentaje"],
  ["videojuegos", "Llevo 20 horas a Zelda en la Switch", "videojuegos en_curso Zelda | plataforma=Switch horas=20"],
  ["videojuegos", "Porto 20 hores al Hades", "videojuegos en_curso Hades | horas=20"],
  ["videojuegos", "Naruto me está gustando mucho", "manga en_curso Naruto | veredicto=gusto"],
  ["videojuegos", "M'està agradant molt Arcane", "series en_curso Arcane | veredicto=gusto"],
  ["videojuegos", "Estoy enganchado a Arcane", "series en_curso Arcane"],
  ["series", "He visto el capítulo 5 de The Bear", "series en_curso The Bear | voy=5capitulo"],
  ["series", "Ayer vi dos capítulos de The Bear", "series en_curso The Bear | voy=2capitulo"],
  /* …i el que s'hi suma */
  ["videojuegos", "He vist dos capítols de The Bear", "series en_curso The Bear | voy=2capitulo"],
  ["videojuegos", "He visto otro capítulo de The Bear", "series en_curso The Bear | voy=1capitulo"],
  ["videojuegos", "Hoy he leído 30 páginas de 1984", "libros en_curso 1984 | voy=30pagina"],
  ["peliculas", "He jugado 3 horas a Elden Ring", "videojuegos en_curso Elden Ring | horas=3"],
  ["peliculas", "He jugat dues hores a l'Elden Ring", "videojuegos en_curso Elden Ring | horas=2"],
  ["videojuegos", "He leído cinco capítulos más de One Piece", "manga en_curso One Piece | voy=5capitulo"],
  ["series", "He visto dos temporadas de Dark", "series en_curso Dark | temporadas=2"],
  ["manga", "Voy por el tomo 5 de Hoja de otoño", "manga en_curso Hoja de otoño | voy=5tomo"],
  ["manga", "He leído hasta el capítulo 40 de Hoja de otoño", "manga en_curso Hoja de otoño | voy=40capitulo"],
  ["videojuegos", "Acabo de començar a llegir Dune", "libros en_curso Dune"],
  /* …sense dir de què és el número: un capítol si és una sèrie o un manga, una pàgina si és un llibre, i «la tercera» és la temporada */
  ["videojuegos", "Voy por el 6 de Severance", "series en_curso Severance | voy=6capitulo"],
  ["videojuegos", "Severance, vaig pel 6", "series en_curso Severance | voy=6capitulo"],
  ["videojuegos", "Voy por el 200 de Vinland Saga", "manga en_curso Vinland Saga | voy=200capitulo"],
  ["videojuegos", "Vaig per la 200 de El nombre del viento", "libros en_curso El nombre del viento | voy=200pagina"],
  ["videojuegos", "Leyendo Dune, voy por la 120 de 700", "libros en_curso Dune | voy=120pagina"],
  ["videojuegos", "Voy por la segunda de Severance", "series en_curso Severance | voy=2x1capitulo"],
  ["videojuegos", "Voy por la 3 de Juego de Tronos", "series en_curso Juego de Tronos | voy=3x1capitulo"],
  ["videojuegos", "Voy por la 300 de Juego de Tronos", "libros en_curso Juego de Tronos | voy=300pagina"],
  ["videojuegos", "Vaig per la 2a temporada de The Bear", "series en_curso The Bear | voy=2x1capitulo"],
  ["videojuegos", "Voy por la T2 de The Bear", "series en_curso The Bear | voy=2x1capitulo"],
  ["videojuegos", "Ahir vaig veure el 2x06 de The Bear amb l'Anna", "series en_curso The Bear | con=Anna voy=2x6capitulo"],
  ["videojuegos", "He visto dos de Severance", "series en_curso Severance | voy=2capitulo"],
  ["videojuegos", "He visto Severance hasta el 4", "series en_curso Severance | voy=4capitulo"],
  ["videojuegos", "He visto dos capis de The Bear", "series en_curso The Bear | voy=2capitulo"],
  ["videojuegos", "Llevo 40 a Elden Ring", "videojuegos en_curso Elden Ring | horas=40"],
  ["videojuegos", "Em queden dos de Severance", "series en_curso Severance | opinion=Em queden dos capítols"],
  ["videojuegos", "Voy por el 6 de Cosa Rara", "series en_curso Cosa Rara | voy=6capitulo"],
  ["videojuegos", "He visto la segunda de Fargo", "series terminado Fargo | temporadas=2"],
  ["videojuegos", "He leído el 3 de Harry Potter", "libros terminado Harry Potter y el prisionero de Azkaban"],
  ["videojuegos", "Me he puesto al día con One Piece", "manga al_dia One Piece"],
  /* les segones parts (js/sagas.js): pel número, pel lloc que fan o unes quantes de cop. D'una sèrie, «la segona» és la temporada; i el que no se sap quin és,
     «la segunda de Batman», es queda com s'ha dit */
  ["videojuegos", "He visto Dune 2", "peliculas terminado Dune: Parte Dos"],
  ["videojuegos", "He visto la segunda de Dune", "peliculas terminado Dune: Parte Dos"],
  ["videojuegos", "Ahir vaig veure la segona de Dune", "peliculas terminado Dune: Parte Dos | fin=2026-12-24"],
  ["videojuegos", "He visto Dune parte 2", "peliculas terminado Dune: Parte Dos"],
  ["videojuegos", "La segunda de Dune, un 8", "peliculas terminado Dune: Parte Dos | nota=8"],
  ["videojuegos", "la segona de dune, un 8", "peliculas terminado Dune: Parte Dos | nota=8"],
  ["videojuegos", "He visto la segunda parte de Gladiator", "peliculas terminado Gladiator II"],
  ["videojuegos", "He visto la primera del señor de los anillos", "peliculas terminado El señor de los anillos: La comunidad del anillo"],
  ["videojuegos", "la tercera dels Vengadores me ha encantado", "peliculas terminado Vengadores: Infinity War | veredicto=encanto"],
  ["videojuegos", "He visto la 3 de Toy Story", "peliculas terminado Toy Story 3"],
  ["videojuegos", "He visto El padrino 2", "peliculas terminado El padrino. Parte II"],
  ["videojuegos", "He visto Star Wars 5", "peliculas terminado El Imperio contraataca"],
  ["videojuegos", "He visto el episodio 5 de Star Wars", "peliculas terminado El Imperio contraataca"],
  ["videojuegos", "He visto la última de Misión imposible", "peliculas terminado Misión: Imposible - Sentencia final"],
  ["videojuegos", "Me falta por ver la tercera de Avatar", "peliculas pendiente Avatar: Fuego y ceniza"],
  ["videojuegos", "Me falta la tercera de Avatar", "peliculas pendiente Avatar: Fuego y ceniza"],
  ["videojuegos", "Quiero jugar a Red Dead 2", "videojuegos pendiente Red Dead Redemption 2"],
  ["videojuegos", "Estoy jugando al 2 de Red Dead Redemption", "videojuegos en_curso Red Dead Redemption 2"],
  ["videojuegos", "He acabado el 3 de The Witcher", "videojuegos terminado The Witcher 3: Wild Hunt"],
  ["videojuegos", "He acabado el segundo de Dune", "libros terminado El mesías de Dune"],
  ["videojuegos", "Voy por el tercero de Harry Potter", "libros en_curso Harry Potter y el prisionero de Azkaban"],
  ["videojuegos", "Voy por el 3 de Harry Potter", "libros en_curso Harry Potter y el prisionero de Azkaban"],
  ["videojuegos", "Voy por el 3 de Dune", "libros en_curso Dune | voy=3capitulo"],
  ["videojuegos", "Voy por la página 120 del tercero de Harry Potter", "libros en_curso Harry Potter y el prisionero de Azkaban | voy=120pagina"],
  ["videojuegos", "He leído 40 páginas del segundo de Harry Potter", "libros en_curso Harry Potter y la cámara secreta | voy=40pagina"],
  ["videojuegos", "Me quedan 50 páginas del tercero de Harry Potter", "libros en_curso Harry Potter y el prisionero de Azkaban | opinion=Me quedan 50 páginas"],
  ["videojuegos", "He leído Juego de tronos 2", "libros terminado Choque de reyes"],
  ["videojuegos", "Me he comprado el segundo de Nacidos de la bruma", "libros pendiente El pozo de la ascensión"],
  ["videojuegos", "He visto las dos de Dune con Ana", "peliculas terminado Dune | con=Ana // peliculas terminado Dune: Parte Dos | con=Ana"],
  ["videojuegos", "Ahir vaig veure la primera i la segona de Dune", "peliculas terminado Dune | fin=2026-12-24 // peliculas terminado Dune: Parte Dos | fin=2026-12-24"],
  ["videojuegos", "He visto la 1 y la 2 de Avatar, un 8", "peliculas terminado Avatar | nota=8 // peliculas terminado Avatar: El sentido del agua | nota=8"],
  ["videojuegos", "He visto Matrix 1, 2 y 3", "peliculas terminado Matrix // peliculas terminado Matrix Reloaded // peliculas terminado Matrix Revolutions"],
  ["videojuegos", "Dune 1 y 2", "peliculas pendiente Dune // peliculas pendiente Dune: Parte Dos"],
  ["videojuegos", "He leído la trilogía de Los juegos del hambre", "libros terminado Los juegos del hambre // libros terminado En llamas // libros terminado Sinsajo"],
  ["videojuegos", "He acabado la saga Uncharted", "videojuegos terminado Uncharted: El tesoro de Drake // videojuegos terminado Uncharted 2: El reino de los ladrones // videojuegos terminado Uncharted 3: La traición de Drake // videojuegos terminado Uncharted 4: El desenlace del ladrón"],
  ["videojuegos", "He visto todas las de Matrix", "peliculas terminado Matrix // peliculas terminado Matrix Reloaded // peliculas terminado Matrix Revolutions // peliculas terminado Matrix Resurrections"],
  ["videojuegos", "He visto el segundo de The Bear", "series en_curso The Bear | voy=2capitulo"],
  ["videojuegos", "He visto la primera y la segunda de The Bear", "series terminado The Bear | temporadas=2"],
  ["videojuegos", "Voy por el 5 de la segunda de The Bear", "series en_curso The Bear | voy=2x5capitulo"],
  ["videojuegos", "He visto 3 capítulos de la segunda temporada de Fargo", "series en_curso Fargo | voy=2x3capitulo"],
  ["videojuegos", "He visto todas las temporadas de The Bear", "series terminado The Bear"],
  ["videojuegos", "He visto la segunda de Batman", "peliculas terminado La segunda de Batman"],
  ["videojuegos", "He visto la última de Star Wars", "peliculas terminado La última de Star Wars"],
  /* el mateix nom pot ser la pel·lícula, el llibre o la temporada: el del formulari, si n'hi ha; si no, la pel·lícula o el joc, i d'un llibre que també és sèrie,
     la temporada, que es queda com s'ha dit */
  ["videojuegos", "Dune 2, un 9", "peliculas terminado Dune: Parte Dos | nota=9"],
  ["videojuegos", "The Witcher 2, un 8", "videojuegos terminado The Witcher 2: Assassins of Kings | nota=8"],
  ["videojuegos", "Crepúsculo 2, un 5", "peliculas terminado La saga Crepúsculo: Luna nueva | nota=5"],
  ["videojuegos", "Juego de tronos 2, un 9", "series terminado Juego de tronos 2 | nota=9"],
  ["series", "Juego de tronos 2, un 9", "series terminado Juego de tronos 2 | nota=9"],
  ["series", "Los Bridgerton 2, un 8", "series terminado Los Bridgerton 2 | nota=8"],
  ["series", "He visto Harry Potter 3", "peliculas terminado Harry Potter y el prisionero de Azkaban"],
  ["libros", "Juego de tronos 2, un 9", "libros terminado Choque de reyes | nota=9"],
  ["libros", "Dune 2, un 9", "libros terminado El mesías de Dune | nota=9"],
  ["libros", "He visto Dune 2", "peliculas terminado Dune: Parte Dos"],
  /* el que es vol fer i el que es deixa */
  ["videojuegos", "Quiero ver Parásitos", "peliculas pendiente Parásitos"],
  ["videojuegos", "Tengo que ver Severance en Apple TV", "series pendiente Severance | plataforma=Apple TV+"],
  ["videojuegos", "Ver The Bear", "series pendiente The Bear"],
  ["videojuegos", "Dark, me la ha recomendado Marta", "series pendiente Dark | recomendado=Marta"],
  ["videojuegos", "Marta me ha recomendado Dark", "series pendiente Dark | recomendado=Marta"],
  ["videojuegos", "Me han recomendado Dark", "series pendiente Dark"],
  ["videojuegos", "Quiero ir a Japón", "viajes pendiente Japón | pais=Japó"],
  ["videojuegos", "Quiero probar Casa Lucio en Madrid", "comer pendiente Casa Lucio | ciudad=Madrid"],
  ["videojuegos", "He de veure Severance", "series pendiente Severance"],
  ["videojuegos", "Dark, me l'ha recomanat la Marta", "series pendiente Dark | recomendado=Marta"],
  ["videojuegos", "Vull provar Can Roca a Girona", "comer pendiente Can Roca | ciudad=Girona"],
  ["videojuegos", "Quiero ir a Casa Lucio en Madrid", "comer pendiente Casa Lucio | ciudad=Madrid"],
  ["videojuegos", "Vam sopar a Can Roca a Girona amb la Marta", "comer terminado Can Roca | con=Marta ciudad=Girona"],
  ["videojuegos", "Fuimos a Disneyland en París", "viajes terminado Disneyland en París"],
  ["videojuegos", "Apunta Dune para ver", "peliculas pendiente Dune"],
  ["videojuegos", "No he visto Titanic", "peliculas pendiente Titanic"],
  ["videojuegos", "Mi hermana me ha recomendado Fleabag", "series pendiente Fleabag | recomendado=Mi hermana"],
  ["videojuegos", "Me gustaría leer Sapiens", "libros pendiente Sapiens"],
  ["videojuegos", "Hay que ver Arcane", "series pendiente Arcane"],
  ["videojuegos", "Voy a empezar Dark", "series pendiente Dark"],
  ["videojuegos", "Mañana voy a ver Dune", "peliculas pendiente Dune"],
  ["videojuegos", "He dejado de ver The Walking Dead", "series abandonado The Walking Dead"],
  ["videojuegos", "He abandonado Ulises en la página 50", "libros abandonado Ulises | voy=50pagina"],
  ["videojuegos", "Dejé Naruto a medias", "manga abandonado Naruto"],
  ["videojuegos", "He deixat de veure The Walking Dead", "series abandonado The Walking Dead"],
  ["videojuegos", "No he acabado Ulises", "libros abandonado Ulises"],
  ["videojuegos", "Abandoné Westworld en la temporada 3", "series abandonado Westworld | voy=3x1capitulo"],
  ["libros", "He dejado La ciudad sin mapas porque me aburría", "libros abandonado La ciudad sin mapas | opinion=Porque me aburría"],
  ["videojuegos", "Ho he deixat al 6 de Dark", "series abandonado Dark | voy=6capitulo"],
  ["videojuegos", "Quiero ver la tercera temporada de Dark", "series pendiente Dark | opinion=La tercera temporada"],
  ["videojuegos", "Encara no he vist la segona de Severance", "series pendiente Severance | opinion=La segona"],
  ["videojuegos", "Me he comprado el tomo 1 de Berserk", "manga pendiente Berserk | opinion=El tomo 1"],
  ["videojuegos", "Me voy a ver Dune", "peliculas pendiente Dune"],
  ["libros", "He deixat La ciutat sense mapes perquè m'avorria", "libros abandonado La ciutat sense mapes | opinion=Perquè m'avorria"],
  /* menjar fora i viatjar */
  ["videojuegos", "Cené ayer en Casa Lucio con Ana, un 8", "comer terminado Casa Lucio | nota=8 fin=2026-12-24 con=Ana"],
  ["videojuegos", "Ahir vam sopar a Casa Lucio amb l'Anna, un 8", "comer terminado Casa Lucio | nota=8 fin=2026-12-24 con=Anna"],
  ["videojuegos", "He dinat a Can Roca, a Girona", "comer terminado Can Roca | ciudad=Girona"],
  ["viajes", "Hemos estado en Roma del 3 al 7 de marzo", "viajes terminado Roma | inicio=2026-03-03 fin=2026-03-07"],
  ["videojuegos", "Hemos viajado a Roma con Ana en mayo", "viajes terminado Roma | fin=2026-05 con=Ana"],
  ["viajes", "Hem estat a Roma del 3 al 7 de març", "viajes terminado Roma | inicio=2026-03-03 fin=2026-03-07"],
  ["videojuegos", "ayer cenamos en el goiko con ana y luis un 7", "comer terminado Goiko | nota=7 fin=2026-12-24 con=Ana+Luis"],
  ["videojuegos", "Divendres a la nit vam sopar a Goiko, un 7", "comer terminado Goiko | nota=7 fin=2026-12-18"],
  ["videojuegos", "En agosto viajamos a Islandia con Ana", "viajes terminado Islandia | fin=2026-08 con=Ana pais=Islàndia"],
  ["videojuegos", "he comido un ramen buenísimo en ramen ya hiro", "comer terminado Ramen ya hiro | pedido=Un ramen buenísimo"],
  ["videojuegos", "Hoy hemos comido en Bar Cañete, muy bueno, un 9", "comer terminado Bar Cañete | nota=9 fin=2026-12-25 opinion=Muy bueno"],
  ["comer", "Ayer cenamos en Casa Paquita con Ana y Luis, un 7, pedimos paella", "comer terminado Casa Paquita | nota=7 fin=2026-12-24 con=Ana+Luis pedido=Paella"],
  ["comer", "He comido en un japonés que se llama Kibuka", "comer terminado Kibuka | cocina=Japonesa"],
  ["comer", "Tomamos unas tapas en La Pepita", "comer terminado La Pepita | pedido=Unas tapas"],
  ["viajes", "He pasado el fin de semana en Cuenca con mis padres", "viajes terminado Cuenca | fin=2026-12 con=Mis padres"],
  ["viajes", "Nos vamos a Lisboa en febrero", "viajes pendiente Lisboa | opinion=En febrero"],
  ["viajes", "Estic a Lisboa", "viajes en_curso Lisboa"],
  ["viajes", "Vam anar a Lisboa pel pont de desembre", "viajes terminado Lisboa | fin=2026-12"],
  ["viajes", "En el puente de mayo fuimos a Lisboa con Ana", "viajes terminado Lisboa | fin=2026-05 con=Ana"],
  ["comer", "Vam tornar a anar a Can Roca", "comer terminado Can Roca"],
  ["comer", "Volvimos a Goiko", "comer terminado Goiko"],
  ["viajes", "Hemos vuelto a Lisboa", "viajes terminado Lisboa"],
  ["videojuegos", "He vuelto a Roma", "viajes terminado Roma"],
  /* tornar a un joc no és cap viatge */
  ["peliculas", "He vuelto a Elden Ring", "videojuegos en_curso Elden Ring"],
  ["peliculas", "He tornat a l'Elden Ring", "videojuegos en_curso Elden Ring"],
  ["peliculas", "Quiero volver a Elden Ring", "videojuegos pendiente Elden Ring"],
  ["videojuegos", "He retomado Naruto", "manga en_curso Naruto"],
  /* la nota al davant, i de qui és el llibre */
  ["videojuegos", "Un 9 para Elden Ring", "videojuegos terminado Elden Ring | nota=9"],
  ["videojuegos", "Un 8 i mig a Dune", "peliculas terminado Dune | nota=8.5"],
  ["videojuegos", "He leído 1984 de Orwell, un 9", "libros terminado 1984 | nota=9 autor=Orwell"],
  ["videojuegos", "He visto Uno de los nuestros en Netflix, un 9", "peliculas terminado Uno de los nuestros | nota=9 donde=Netflix"],
  ["videojuegos", "He visto Nacido el 4 de julio", "peliculas terminado Nacido el 4 de julio"],
  /* com es parla: amb l'article al davant, «la de…», el platí, «la Play» i prou */
  ["videojuegos", "M’he passat l’Elden Ring a la Play 5, un 9", "videojuegos terminado Elden Ring | nota=9 plataforma=PS5"],
  ["peliculas", "Me he pasado el Elden Ring", "videojuegos terminado Elden Ring"],
  ["peliculas", "He deixat el Cyberpunk 2077 a mitges", "videojuegos abandonado Cyberpunk 2077"],
  ["peliculas", "Estic jugant a l'Elden Ring", "videojuegos en_curso Elden Ring"],
  ["peliculas", "Estic enganxat al Balatro", "videojuegos en_curso Balatro"],
  ["peliculas", "Tengo a medias el Hollow Knight", "videojuegos en_curso Hollow Knight"],
  ["peliculas", "Me he sacado el platino de Elden Ring", "videojuegos terminado Elden Ring | completo=true"],
  ["peliculas", "Tinc el platí de l'Elden Ring", "videojuegos terminado Elden Ring | completo=true"],
  ["videojuegos", "He visto la de Dune", "peliculas terminado Dune"],
  ["videojuegos", "He vist la de Barbie, un 7", "peliculas terminado Barbie | nota=7"],
  ["videojuegos", "A Barbie le doy un 7", "peliculas terminado Barbie | nota=7"],
  ["videojuegos", "A Barbie li poso un 7", "peliculas terminado Barbie | nota=7"],
  /* …l'article de «al» o «a la» pot ser del títol, o dir quina és o què és */
  ["videojuegos", "A la segona de Dune li poso un 8", "peliculas terminado Dune: Parte Dos | nota=8"],
  ["videojuegos", "Al segundo de Harry Potter le doy un 9", "libros terminado Harry Potter y la cámara secreta | nota=9"],
  ["videojuegos", "A la película Dune le doy un 8", "peliculas terminado Dune | nota=8"],
  ["videojuegos", "Li poso un 9 al llibre 1984", "libros terminado 1984 | nota=9"],
  ["videojuegos", "Le doy un 10 al Padrino", "peliculas terminado El Padrino | nota=10"],
  ["videojuegos", "A la casa de papel le doy un 6", "series terminado La casa de papel | nota=6"],
  ["videojuegos", "A La La Land le doy un 7", "peliculas terminado La La Land | nota=7"],
  ["videojuegos", "A Los Simpson les doy un 9", "series terminado Los Simpson | nota=9"],
  ["videojuegos", "A la segunda temporada de The Bear le doy un 7", "series terminado The Bear | nota=7 temporadas=2"],
  ["videojuegos", "Al bar Pepe le doy un 6", "videojuegos terminado Bar Pepe | nota=6"],
  ["videojuegos", "He visto el Joker", "peliculas terminado Joker"],
  ["videojuegos", "Me he visto la serie de The Bear entera", "series terminado The Bear"],
  ["videojuegos", "Me he leído el de Dune", "libros terminado Dune"],
  ["videojuegos", "Vaig pel capítol 1100 del One Piece", "manga en_curso One Piece | voy=1100capitulo"],
  ["peliculas", "He acabat l'Elden Ring a la Play", "videojuegos terminado Elden Ring | plataforma=PS5"],
  ["peliculas", "Estic jugant al Zelda a la Nintendo", "videojuegos en_curso Zelda | plataforma=Switch"],
  ["videojuegos", "Dilluns vaig començar The Last of Us 2 a la Play", "videojuegos en_curso The Last of Us Part II | inicio=2026-12-21 plataforma=PS5"],
  ["series", "He terminado la segunda temporada de The Bear", "series terminado The Bear | temporadas=2"],
  ["videojuegos", "Ayer con Marta vi Oppenheimer", "peliculas terminado Oppenheimer | fin=2026-12-24 con=Marta"],
  ["videojuegos", "Ayer en el cine vi Dune con Marta", "peliculas terminado Dune | fin=2026-12-24 con=Marta donde=Cine"],
  ["videojuegos", "Anoche en casa vimos Dune", "peliculas terminado Dune | fin=2026-12-24 opinion=En casa"],
  ["videojuegos", "He visto otra vez Origen", "peliculas terminado Origen | opinion=Otra vez"],
  ["videojuegos", "Estoy viendo Oppenheimer", "peliculas terminado Oppenheimer | fin=2026-12-25"],
  ["videojuegos", "He empezado Oppenheimer", "peliculas pendiente Oppenheimer | opinion=A mitges"],
  ["videojuegos", "Me quedan por ver Oppenheimer y Barbie", "peliculas pendiente Oppenheimer // peliculas pendiente Barbie"],
  /* dictat, tot arriba en minúscules */
  ["videojuegos", "esta tarde he terminado de ver breaking bad un diez", "series terminado Breaking Bad | nota=10 fin=2026-12-25"],
  ["videojuegos", "el domingo fuimos al cine a ver oppenheimer con marta", "peliculas terminado Oppenheimer | fin=2026-12-20 con=Marta donde=Cine"],
  ["videojuegos", "me he terminado el libro de dune y le doy un ocho y medio", "libros terminado Dune | nota=8.5"],
  ["videojuegos", "acabo de empezar severance", "series en_curso Severance"],
  ["videojuegos", "vimos parásitos anoche y nos encantó", "peliculas terminado Parásitos | fin=2026-12-24 veredicto=encanto"],
  ["videojuegos", "he visto la película de barbie en netflix y no me ha gustado nada un 3", "peliculas terminado Barbie | nota=3 donde=Netflix"],
  ["videojuegos", "he vist la pel·li de barbie a netflix i no m'ha agradat gens un 3", "peliculas terminado Barbie | nota=3 donde=Netflix"],
  ["videojuegos", "he acabado lonely harbor en la switch un ocho", "videojuegos terminado Lonely harbor | nota=8 plataforma=Switch"],
  /* amb un títol que no es coneix */
  ["peliculas", "He visto Vidas pasadas con Ana en el Cine Verdi, un 8", "peliculas terminado Vidas pasadas | nota=8 con=Ana donde=Cine opinion=En el Cine Verdi"],
  ["peliculas", "Ayer vi Perfect Strangers Forever en Filmin", "peliculas terminado Perfect Strangers Forever | fin=2026-12-24 donde=Filmin"],
  ["peliculas", "he visto el curioso caso de la ventana azul un siete", "peliculas terminado El curioso caso de la ventana azul | nota=7"],
  ["libros", "Estoy leyendo La ciudad sin mapas, voy por la página 80", "libros en_curso La ciudad sin mapas | voy=80pagina"],
  ["series", "Hemos empezado The Long Winter Road en Netflix", "series en_curso The Long Winter Road | plataforma=Netflix"],
  ["libros", "Terminé La ciudad sin mapas el sábado, me gustó", "libros terminado La ciudad sin mapas | fin=2026-12-19 veredicto=gusto"],
  /* com s'ha fet i què n'ha semblat */
  ["videojuegos", "He visto Dune y me ha parecido un poco lenta, un 7", "peliculas terminado Dune | nota=7 opinion=Me ha parecido un poco lenta"],
  ["videojuegos", "Barbie: divertida pero larga, un 7", "peliculas terminado Barbie | nota=7 opinion=Divertida pero larga"],
  ["videojuegos", "Hemos visto Dune en familia", "peliculas terminado Dune | opinion=En familia"],
  ["videojuegos", "En verano de 2019 leí Dune", "libros terminado Dune | fin=2019"],
  ["videojuegos", "Dune está muy bien, un 9", "peliculas terminado Dune | nota=9 opinion=Está muy bien"],
  ["videojuegos", "Ayer volví a ver Dune con Ana, un 8", "peliculas terminado Dune | nota=8 fin=2026-12-24 con=Ana"],
  ["videojuegos", "He tornat a jugar al Hades", "videojuegos terminado Hades"],
  ["videojuegos", "Dune, segunda vez", "peliculas terminado Dune | opinion=Segunda vez"],
  ["videojuegos", "He vist Dune a l'ordinador", "peliculas terminado Dune | opinion=A l'ordinador"],
  ["videojuegos", "He visto Dune en streaming", "peliculas terminado Dune | opinion=En streaming"],
  ["videojuegos", "He leído Berserk en papel", "manga terminado Berserk | opinion=Papel"],
  ["videojuegos", "Me he visto The Bear del tirón en Disney", "series terminado The Bear | plataforma=Disney+ opinion=Del tirón"],
  ["videojuegos", "He escuchado Sapiens en audiolibro", "libros terminado Sapiens | formato=audiolibro"],
  /* unes quantes de cop, i les que ho semblen i només en són una */
  ["peliculas", "He visto Dune y Alien", "peliculas terminado Dune // peliculas terminado Alien"],
  ["peliculas", "Ayer vi Dune y Alien con Ana", "peliculas terminado Dune | fin=2026-12-24 con=Ana // peliculas terminado Alien | fin=2026-12-24 con=Ana"],
  ["videojuegos", "He vist Dune, Alien i Barbie", "peliculas terminado Dune // peliculas terminado Alien // peliculas terminado Barbie"],
  ["videojuegos", "Quiero ver Severance y The Bear", "series pendiente Severance // series pendiente The Bear"],
  ["videojuegos", "He leído Orgullo y prejuicio", "libros terminado Orgullo y prejuicio"],
  ["videojuegos", "He visto Lilo y Stitch y Dune", "peliculas terminado Lilo y Stitch // peliculas terminado Dune"],
  ["peliculas", "He visto Vidas pasadas, La casa rara y Una de miedo", "peliculas terminado Vidas pasadas // peliculas terminado La casa rara // peliculas terminado Una de miedo"],
  ["peliculas", "He visto Todo, en todas partes y a la vez", "peliculas terminado Todo, en todas partes y a la vez"],
  ["libros", "He leído La sal, el agua y el pan", "libros terminado La sal, el agua y el pan"],
  ["peliculas", "Dune, Alien, Barbie, un 9", "peliculas terminado Dune | nota=9 // peliculas terminado Alien | nota=9 // peliculas terminado Barbie | nota=9"],
  ["peliculas", "He jugado al Elden Ring y al Hollow Knight", "videojuegos terminado Elden Ring // videojuegos terminado Hollow Knight"],
  ["videojuegos", "He visto la de Dune y la de Barbie", "peliculas terminado Dune // peliculas terminado Barbie"]
];
/* Títols de debò (o gairebé) que comencen com una frase, i frases que no diuen res que es pugui apuntar: es queden com s'han escrit */
const TITOLS = {
  peliculas: ["Quiero ser como Beckham", "Hoy empieza todo", "Ayer no termina nunca", "Jugar con fuego", "Voy a pasármelo bien", "He Got Game", "Vivir", "Ver, oír y callar", "Come, reza, ama", "Vi", "Bailando con lobos", "Hable con ella", "Vacaciones en Roma", "Me gustas cuando callas", "La noche del sábado", "Dos hombres y medio", "Un 32 de agosto en la tierra", "Me casé con un boludo", "Acabo de conocer a un hombre", "Barcelona, nit d'estiu", "Un domingo cualquiera", "Con Ana", "Vi al diablo", "La de Bringas", "Entera y sola", "El tinc a mitges", "El puente de los espías", "Los puentes de Madison", "En casa", "Volver", "Volver a empezar", "Volver al futuro", "Regreso al futuro", "La segunda vez", "Uno de los nuestros", "Otra ronda", "El último de los mohicanos", "Uno más de la familia", "Jugando con fuego", "Viendo a Kali", "Mirando al cielo", "Un 10 para todos",
    "El tercer hombre", "El primero de nosotros", "La última de la fila", "La segunda guerra mundial", "Todas las de la ley", "Los dos de siempre", "La saga Crepúsculo: Eclipse", "Otra vez tú", "La 2 de TVE"],
  libros: ["Leer Lolita en Teherán", "Comer, rezar, amar", "Voy", "El año que vivimos peligrosamente", "Un mundo feliz", "Vaig ser el primer", "Estic aquí", "Me llamo Rojo", "Jugar a ser Dios", "Quiero que me quieras", "Dejar de fumar es fácil si sabes cómo", "Para leer al Pato Donald", "Hacía tiempo que quería leer La ciudad sin mapas", "Mi madre me ha dejado La ciudad sin mapas", "Ficciones con ciencia", "Platino", "Porque sí", "Volver a casa", "Volver a los diecisiete", "Tornar a casa", "Otra vuelta de tuerca", "Leyendo entre líneas", "La trilogía de Nueva York", "El 2 de mayo", "Las dos torres", "El segundo sexo"],
  series: ["Estoy vivo", "No me gusta conducir", "Terminado", "Solos en casa"],
  manga: ["Quiero comerme tu páncreas"],
  videojuegos: ["Relectura de Dune", "Quedamos el viernes para ver Dune", "El Shaddai: Ascension of the Metatron"],
  viajes: ["Fin de semana en Cuenca"]
};
/* Al títol d'una fitxa nova, sense ser cap frase: només es toca si el que queda és un títol conegut i el que sobra no pot ser seu */
const FORMULARI = [
  ["videojuegos", "Dune (2021) 9/10", "Dune: Pel·lícula · Vista · 2021 · ★ 9"],
  ["peliculas", "Elden Ring (PS5)", "Elden Ring: Videojoc · PS5"],
  ["series", "The Bear T2 E5", "The Bear: Sèrie · En curs · Temporada 2, capítol 5"],
  ["manga", "One Piece 1100", "One Piece: Manga · En curs · Capítol 1100"],
  ["peliculas", "Dark en Netflix", "Dark: Sèrie · Netflix"],
  ["peliculas", "Dune, Alien, Barbie", "Dune + Alien + Barbie: Pel·lícula"],
  ...["Dune", "Dune: Parte Dos", "Blade Runner 2049", "Babel (1)", "Misión: Imposible - Fallout", "Birdman (La inesperada virtud)", "Hereditary, 7", "Una noche en el cine", "Rocky 2", "22/11/63", "50/50 Heroes"].map((x) => ["peliculas", x, ""]),
  ...["Sonic Prime", "The 100", "Area 88: Act I", "Una cosa rara en Netflix"].map((x) => ["series", x, ""]),
  ...["Emma, Jane Austen", "El león, la bruja y el armario", "Harry Potter - La piedra filosofal", "El imperio final (Mistborn, 1)", "Orgullo y prejuicio: edición ilustrada"].map((x) => ["libros", x, ""]),
  ...["Mob Psycho 100", "Eyeshield 21"].map((x) => ["manga", x, ""]), ...["Metroid Prime", "Kill Switch", "FIFA 23", "Persona 5 Royal"].map((x) => ["videojuegos", x, ""]),
  ...["Can Prova, Girona", "Casa Lucio 8"].map((x) => ["comer", x, ""]), ["viajes", "Lisboa 2019", ""]
];

async function lectura(navegador) {
  console.log("\n== frase · què s'entén");
  const D = await c.dispositiu(navegador, c.MOBIL), p = D.pagina;
  await p.goto(c.WEB); await p.waitForFunction(() => window.MR && MR.leerTitulo && MR.sugerencias && MR.famosas);
  await p.evaluate(() => {
    const de = MR.hoy; MR.hoy = (d) => d ? de(d) : "2026-12-25";
    window.diu = (f) => { const v = (k, x) => k === "voy" ? (x.t ? x.t + "x" : "") + x.n + x.u : Array.isArray(x) ? x.join("+") : x;
      const mes = [...["nota", "inicio", "fin"].map((k) => f[k] === null ? "" : k + "=" + f[k]), f.nota === null && f.veredicto ? "veredicto=" + f.veredicto : "", f.con.length ? "con=" + f.con.join("+") : "",
        ...["donde", "plataforma", "formato", "autor", "ciudad", "pais", "voy", "temporadas", "horas", "completo", "cocina", "pedido", "gasto"].map((k) => f.det[k] === undefined ? "" : k + "=" + v(k, f.det[k])),
        f.recomendado && "recomendado=" + f.recomendado, f.opinion && "opinion=" + f.opinion].filter(Boolean).join(" ");
      return [f.categoria, f.estado, f.titulo].join(" ") + (mes ? " | " + mes : ""); };
  });
  const surt = await p.evaluate((l) => l.map(([cat, x]) => MR.leerLista([x], cat, "pendiente", "adivina").map((y) => diu(y.ficha)).join(" // ")), FRASES);
  FRASES.forEach(([cat, x, vol], i) => ok("«" + x + "»", surt[i] === vol, surt[i] + (surt[i] === vol ? "" : " / esperat: " + vol)));
  const igual = await p.evaluate((o) => Object.keys(o).flatMap((cat) => o[cat].map((x) => { const r = MR.leerLista([x], cat, "pendiente", "adivina"); return [cat, x, r.length === 1 && !r[0].frase && r[0].ficha.estado === "pendiente" ? r[0].ficha.titulo : JSON.stringify(r.map((y) => diu(y.ficha))), MR.leerTitulo(x, cat)]; })), TITOLS);
  igual.forEach(([cat, x, titol, leido]) => ok("es queda com s'ha escrit: «" + x + "»", titol === x && leido === null, titol + (leido ? " · " + leido.linea : "")));
  const form = await p.evaluate((l) => l.map(([cat, x]) => { const r = MR.leerTitulo(x, cat); return r ? r.titulos.join(" + ") + ": " + r.linea : ""; }), FORMULARI);
  FORMULARI.forEach(([cat, x, vol], i) => ok("al formulari, «" + x + "»" + (vol ? "" : " no es toca"), form[i] === vol, form[i]));
  /* si la categoria no l'ha triada ningú (és l'última que es va fer servir), val si el títol pot ser d'aquella tant com d'una altra */
  const sera = await p.evaluate(() => [["Dune", "series"], ["Dune", "libros"], ["Ayer vi Dune en HBO", "series"], ["He leído Dune", "series"], ["The Last of Us", "videojuegos"], ["The Last of Us", "series"], ["Dark", "peliculas"], ["Una cosa rara", "libros"], ["Can Prova", "comer"]].map(([x, c]) => x + "/" + c + "=" + MR.queSera(x, c)).join(" · "));
  ok("de què és un títol, si no s'ha triat la categoria", sera === "Dune/series=peliculas · Dune/libros=libros · Ayer vi Dune en HBO/series=peliculas · He leído Dune/series=libros · The Last of Us/videojuegos=videojuegos · The Last of Us/series=series · Dark/peliculas=series · Una cosa rara/libros=libros · Can Prova/comer=comer", sera);
  const triades = await p.evaluate(() => ["series", "libros"].map((c) => [false, true].map((y) => MR.leerTitulo("Dune, un 9", c, y).ficha.categoria).join("/")).join(" "));
  ok("…i si s'ha triat, mana", triades === "peliculas/series libros/libros", triades);
  /* L'exemple que ensenya cada categoria s'entén, en els dos idiomes, i és d'aquella categoria */
  const exemples = await p.evaluate(() => ["es", "ca"].flatMap((i) => ["He acabado Elden Ring en la PS5, un 9", "Ayer vi Dune en HBO con Ana, un 9", "Voy por el 6 de The Bear", "Voy por la 80 de Dune", "Voy por el 1100 de One Piece", "He empezado Solo Leveling", "Ayer cenamos en Can Roca con Ana, un 8", "En mayo fuimos a Roma con Ana"]
    .map((x, n) => { const y = i === "ca" ? MR.CA[x] : x, cat = MR.CATEGORIAS[n].id, r = y && MR.leerTitulo(y, "videojuegos" === cat ? "comer" : "videojuegos"); return y && r && r.frase && r.ficha.categoria === cat ? "" : i + ": " + y + " → " + (r ? r.linea : "res"); })).filter(Boolean));
  ok("l'exemple de cada categoria s'entén, en castellà i en català", exemples.length === 0, exemples.join(" | "));
  const temps = await p.evaluate(() => { const l = []; for (let i = 0; i < 500; i++) l.push("Ayer vi La película número " + i + " en Netflix con Ana, un " + (i % 10)); const a = performance.now(); const r = MR.leerLista(l.join("\n"), "videojuegos", "pendiente", "adivina"); return [r.filter((x) => x.ficha.nota !== null && x.ficha.con[0] === "Ana").length, Math.round(performance.now() - a)]; });
  ok("cinc-centes frases es llegeixen de seguida", temps[0] === 500 && temps[1] < 4000, temps.join(" · ") + " ms");
  ok("cap error", D.errors.length === 0, D.errors.join(" | "));
  await D.ctx.close();
}

/* Una sèrie inventada a TVmaze, i res més */
const BOIRA = [{ score: 0.9, show: { id: 501, name: "Boira Baixa", type: "Scripted", genres: ["Drama"], status: "Ended", premiered: "2021-03-04", network: null, webChannel: { name: "Netflix" }, image: null } }];

async function recorregut(navegador, nom, mida, opcions) {
  opcions = opcions || {};
  const es = opcions.idioma === "es", diu = (ca, cas) => (es ? cas : ca);
  console.log("\n== frase · " + nom);
  await c.netejar(); await c.nouUsuari("anna@example.com", CLAU);
  const D = await c.dispositiu(navegador, mida, opcions), p = D.pagina, preguntes = [];
  p.setDefaultTimeout(10000);
  await D.ctx.route((u) => u.hostname === "api.tvmaze.com", (r) => { const q = new URL(r.request().url()).searchParams.get("q") || ""; preguntes.push(q);
    return r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(/^boira/i.test(q) ? BOIRA : []) }); });
  const llest = () => p.waitForFunction(() => window.MR && MR.store.estado.fase === "listo", null, { timeout: 20000 });
  const mirar = async (n) => { await p.waitForTimeout(250); const x = await c.desbordaments(p); ok("sense desbordaments: " + n, x.length === 0, x.join(" | ")); await c.captura(p, "frase-" + n + "-" + nom); };
  const nova = async () => { await p.click(mida.width < 900 ? ".nav-mas" : ".lateral .boton"); await p.waitForSelector("#f-titulo"); };
  const triada = (cat) => p.click("[data-cat='" + cat + "']");
  const tancada = () => p.waitForFunction(() => !document.querySelector("#f-titulo"));
  const quieta = async () => { await p.waitForFunction(() => MR.store.estado.guardando === 0 && MR.store.estado.sinSubir === 0); await p.waitForTimeout(150); };
  const desa = async () => { await p.click("[data-guardar]"); await tancada(); await quieta(); };
  /* tancar sense desar: pregunta si es vol descartar */
  const fora = async () => { await p.keyboard.press("Escape"); await p.waitForTimeout(150); if (await p.locator("#f-sugerencias").count()) await p.keyboard.press("Escape"); await p.waitForTimeout(150);
    if (await p.locator(".dialogo").count()) await p.click(".dialogo .boton:not(.secundario)"); await tancada(); };
  const ahir = await (await p.goto(c.WEB), p.waitForFunction(() => window.MR && MR.hoy), p.evaluate(() => MR.hoy(new Date(Date.now() - 864e5))));
  /* el que hi ha posat al formulari: el títol, la categoria, l'estat i la nota */
  const posat = () => p.evaluate(() => { const k = document.querySelector("[data-cat][aria-pressed='true']"), e = document.querySelector(".hoja [data-estado][aria-pressed='true']"), n = document.querySelector("#f-nota"); return [document.querySelector("#f-titulo").value, k && k.dataset.cat, e && e.dataset.estado, n && n.closest(".campo, div") && MR ? (document.querySelector(".hoja .nota-cifra") || { textContent: "" }).textContent.trim() : ""].join(" · "); });
  const una = (titol) => p.evaluate((x) => { const f = MR.store.activas().find((y) => y.titulo === x); return f ? { cat: f.categoria, estat: f.estado, nota: f.nota, inici: f.inicio, fi: f.fin, amb: f.con.join(), det: f.det, opinio: f.opinion, de: f.recomendado, veces: f.veces || [] } : null; }, titol);
  await c.entrar(p, "anna@example.com", CLAU); await llest();

  /* mentre s'escriu es veu què se n'entén; en sortir del camp, cada cosa queda al seu lloc */
  await nova();
  ok("en una fitxa nova hi ha un exemple de frase", net(await p.textContent("[data-ejemplo-frase]")) === diu("També entén una frase: «He acabat Elden Ring a la PS5, un 9».", "También entiende una frase: «He acabado Elden Ring en la PS5, un 9»."), net(await p.textContent("[data-ejemplo-frase]")));
  await triada("libros");
  ok("…de la categoria triada", /Dune/.test(await p.textContent("[data-ejemplo-frase]")));
  await triada("videojuegos");
  await mirar("exemple");
  await p.fill("#f-titulo", diu("Ahir vaig veure Dune a HBO amb l'Anna, un 9", "Ayer vi Dune en HBO con Ana, un 9"));
  await p.waitForSelector("[data-frase]");
  const linia = net(await p.textContent("[data-frase]"));
  ok("mentre s'escriu es veu què se n'entén", linia.startsWith(diu("DunePel·lícula · Vista", "DunePelícula · Vista")) && /HBO Max/.test(linia) && /★ 9/.test(linia) && linia.includes(diu("amb Anna", "con Ana")), linia);
  ok("…i encara no s'ha tocat res", (await posat()).startsWith(diu("Ahir vaig", "Ayer vi")) && /· videojuegos ·/.test(await posat()) && (await p.locator("[data-ejemplo-frase]").count()) === 0, await posat());
  await mirar("escrivint");
  await p.locator("#f-titulo").blur(); await p.waitForSelector("[data-frase-puesta]");
  ok("en sortir del títol, cada cosa és al seu lloc", (await posat()) === "Dune · peliculas · terminado · 9", await posat());
  ok("…i es diu, amb «Desfés»", net(await p.textContent("[data-frase-puesta]")).includes(diu("Posat a la fitxa:", "Puesto en la ficha:")) && net(await p.textContent("[data-accion='deshacer-frase']")) === diu("Desfés", "Deshacer"));
  await mirar("posada");
  await desa();
  let f = await una("Dune");
  ok("es desa com si s'hagués posat a mà", f && f.cat === "peliculas" && f.estat === "terminado" && f.nota === 9 && f.fi === ahir && f.amb === diu("Anna", "Ana") && f.det.donde === "HBO Max" && f.opinio === "", JSON.stringify(f));
  await nova();
  ok("un cop feta servir, l'exemple ja no surt", (await p.locator("[data-ejemplo-frase]").count()) === 0);

  /* «Desfés»: torna el que s'havia escrit, i no es torna a llegir */
  const llarga = diu("He acabat Hollow Knight al PC, un 10", "He acabado Hollow Knight en el PC, un 10");
  await triada("peliculas"); await p.fill("#f-titulo", llarga); await p.keyboard.press("Enter"); await p.waitForSelector("[data-frase-puesta]");
  ok("amb Retorn també es posa", (await posat()) === "Hollow Knight · videojuegos · terminado · 10", await posat());
  await p.click("[data-accion='deshacer-frase']"); await p.waitForSelector("[data-frase-puesta]", { state: "detached" });
  ok("«Desfés» deixa la fitxa com estava", (await posat()).startsWith(llarga + " · peliculas ·") && !/ 10$/.test(await posat()), await posat());
  await p.click("#f-titulo"); await p.locator("#f-titulo").blur(); await p.waitForTimeout(400);
  ok("…i ja no es torna a llegir", (await p.locator("[data-frase], [data-frase-puesta]").count()) === 0 && (await p.inputValue("#f-titulo")) === llarga);
  await fora();

  /* el que es toca just després d'escriure-la, mana */
  await nova(); await triada("videojuegos"); await p.fill("#f-titulo", llarga); await p.waitForSelector("[data-frase]");
  await p.click(".hoja [data-estado='en_curso']"); await p.waitForSelector("[data-frase-puesta]");
  ok("si tot seguit es toca un estat, val el que s'ha tocat i la resta es posa igualment", (await posat()).startsWith("Hollow Knight · videojuegos · en_curso"), await posat());
  await fora();
  await nova(); await p.fill("#f-titulo", "1984, un 9"); await p.waitForSelector("[data-frase]");
  await triada("peliculas"); await p.waitForSelector("[data-frase-puesta]");
  ok("…i si es toca una categoria, també, encara que ja fos la que hi havia posada", (await posat()) === "1984 · peliculas · terminado · 9", await posat());
  await fora();

  /* desar sense haver sortit del camp */
  await nova(); await p.fill("#f-titulo", diu("Vaig per la pàgina 120 de 1984", "Voy por la página 120 de 1984")); await desa();
  f = await una("1984");
  ok("en desar de seguida també es posa: 1984, llibre, llegint, pàgina 120", f && f.cat === "libros" && f.estat === "en_curso" && f.det.voy.n === 120 && f.det.voy.u === "pagina" && !f.fi, JSON.stringify(f));

  /* els suggeriments es demanen amb el títol, no amb la frase sencera, i triar-ne un ho posa tot */
  await nova(); await p.click("#f-titulo"); await p.keyboard.type(diu("Vaig per la temporada 2 de Boira Baixa", "Voy por la temporada 2 de Boira Baixa"), { delay: 15 });
  await p.waitForSelector("[data-sug]");
  ok("els suggeriments es busquen amb el títol net i a la seva categoria", preguntes[preguntes.length - 1] === "Boira Baixa" && !preguntes.some((q) => /temporada 2/.test(q)), preguntes.slice(-3).join(" | "));
  ok("dins del mateix desplegable es veu què se n'entén", /^Boira Baixa/.test(net(await p.textContent(".sug-panel [data-frase]"))), net(await p.textContent(".sug-panel [data-frase]")));
  await mirar("suggeriments");
  await p.click("[data-sug]"); await p.waitForSelector("[data-relleno]");
  await desa(); f = await una("Boira Baixa");
  ok("en triar el suggeriment hi ha el que deia la frase i el que en sap la font", f && f.cat === "series" && f.estat === "en_curso" && f.det.voy.t === 2 && f.det.voy.n === 1 && f.det.plataforma === "Netflix" && String(f.det.genero) === "Drama", JSON.stringify(f));

  /* si ja la tinc, ho diu amb el títol de debò, i s'hi afegeix una repetició */
  await nova(); await p.fill("#f-titulo", diu("Avui he tornat a veure Dune amb en Pol, un 8", "Hoy he vuelto a ver Dune con Pol, un 8")); await p.waitForSelector("[data-duplicado]");
  ok("si ja la tinc, ho diu abans i tot de sortir del camp", (await p.locator("[data-accion='duplicado-repetir']").count()) === 1);
  await p.click("[data-accion='duplicado-repetir']"); await p.waitForSelector("[data-vez-form]");
  ok("…i la repetició ja ve amb la data, la nota i amb qui", (await p.inputValue("#vez-fecha")) === (await p.evaluate(() => MR.hoy())) && net(await p.textContent("[data-vez-form] .nota-cifra")) === "8" && (await p.inputValue("#vez-comentario")) === diu("amb Pol", "con Pol"), await p.inputValue("#vez-comentario"));
  await p.click("[data-accion='guardar-vez']"); await p.waitForFunction(() => !document.querySelector("[data-vez-form]")); await quieta();
  f = await una("Dune");
  ok("la repetició queda a la mateixa fitxa", f && f.veces.length === 1 && f.veces[0].nota === 8 && f.nota === 9, JSON.stringify(f && f.veces));
  await p.keyboard.press("Escape"); await p.waitForFunction(() => !document.querySelector(".hoja"));

  /* unes quantes de cop: són una llista */
  await nova(); await p.fill("#f-titulo", diu("He vist Alien, Barbie i Matrix amb la Marta", "He visto Alien, Barbie y Matrix con Marta")); await p.waitForSelector("[data-varias]");
  ok("si parla de tres coses, ho diu", (await p.getAttribute("[data-varias]", "data-varias")) === "3" && net(await p.textContent("[data-varias]")).includes("Alien · Barbie · Matrix"), net(await p.textContent("[data-varias]")));
  await mirar("unes-quantes");
  await p.click("[data-accion='apuntar-varias']"); await p.waitForSelector("[data-lista-escrita]"); await p.waitForSelector("[data-de='Matrix']");
  ok("«Apunta-les alhora» en fa una llista, ja repartida", (await p.locator("[data-lista-escrita] [data-de]").count()) === 3);
  await p.click("[data-accion='lista-guardar']"); await p.waitForSelector("[data-lista-escrita]", { state: "detached" }); await quieta();
  f = await una("Barbie");
  ok("…i es desen totes amb el que deia la frase", f && f.cat === "peliculas" && f.estat === "terminado" && f.amb === "Marta" && !!(await una("Alien")) && !!(await una("Matrix")), JSON.stringify(f));
  await nova(); await p.fill("#f-titulo", diu("Vull veure Oppenheimer i Interstellar", "Quiero ver Oppenheimer y Interstellar")); await p.waitForSelector("[data-varias]"); await p.click("[data-guardar]"); await p.waitForSelector("[data-lista-escrita]");
  ok("i si es prem «Desa», també", (await p.locator("[data-lista-escrita] [data-de]").count()) === 2);
  await p.keyboard.press("Escape"); await p.waitForTimeout(200); if (await p.locator(".dialogo").count()) await p.click(".dialogo .boton:not(.secundario)"); await p.waitForFunction(() => !document.querySelector(".hoja"));

  /* des del cercador: buscar una frase i afegir-la */
  await p.evaluate(() => { location.hash = "fichas"; }); await p.waitForTimeout(300);
  await p.fill(mida.width < 900 ? "#buscar-lista" : "#buscar-global", diu("Ahir vaig acabar Celeste al PC", "Ayer acabé Celeste en el PC")); await p.waitForSelector("[data-accion='anadir-buscada']");
  await p.click("[data-accion='anadir-buscada']"); await p.waitForSelector("[data-frase-puesta]");
  ok("des del cercador, la fitxa s'obre ja feta", (await posat()).startsWith("Celeste · videojuegos · terminado"), await posat());
  await desa(); f = await una("Celeste");
  ok("…amb la data i la plataforma", f && f.fi === ahir && f.det.plataforma === "PC", JSON.stringify(f));

  /* el que es comparteix des d'una altra aplicació, o es dicta a una nota */
  await p.goto(amb({ texto: diu("Ahir vam sopar a Can Prova amb la Marta, un 7", "Ayer cenamos en Can Prova con Marta, un 7") })); await llest(); await p.waitForSelector("[data-frase-puesta]");
  ok("una frase compartida obre la fitxa ja feta", (await posat()) === "Can Prova · comer · terminado · 7", await posat());
  await desa(); f = await una("Can Prova");
  ok("…amb qui i quan", f && f.fi === ahir && f.amb === "Marta", JSON.stringify(f));
  await p.goto(amb({ texto: diu("Vull veure Severance i The Bear", "Quiero ver Severance y The Bear") })); await llest(); await p.waitForSelector("[data-lista-escrita]"); await p.waitForSelector("[data-de='The Bear']");
  ok("i si en diu dues, obre la llista", (await p.locator("[data-lista-escrita] [data-de]").count()) === 2);

  const falten = await p.evaluate(() => Array.from(MR.faltan || []));
  ok("cap text sense traduir", falten.length === 0, falten.slice(0, 5).join(" | "));
  ok("sense errors a la consola", D.errors.length === 0, D.errors.slice(0, 4).join(" || "));
  await D.ctx.close();
}

(async () => {
  const navegador = await c.chromium.launch();
  await lectura(navegador);
  await recorregut(navegador, "mobil", c.MOBIL);
  await recorregut(navegador, "ordinador-fosc-castella", c.ORDINADOR, { tema: "dark", idioma: "es" });
  await navegador.close();
  process.exit(c.resum() ? 1 : 0);
})().catch((e) => { console.error("ERROR DE PROVA:", e.message.split("\n").slice(0, 8).join("\n")); c.resum(); process.exit(2); });
