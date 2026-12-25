/* Configuración: categorías, estados, veredictos y escala.
   Para añadir una categoría nueva basta con añadir un objeto a MR.CATEGORIAS
   (y su color --cN en css/app.css). */
window.MR = window.MR || {};

MR.VERSION_ESQUEMA = 1;
MR.DIAS_PAPELERA = 30;

MR.ESTADOS = {
  pendiente:  { nombre: "Pendiente",  icono: "pendiente" },
  en_curso:   { nombre: "En curso",   icono: "empezar" },
  al_dia:     { nombre: "Al día",     icono: "reloj" },
  terminado:  { nombre: "Terminado",  icono: "terminado" },
  abandonado: { nombre: "Abandonado", icono: "bandera" }
};

/* nombre: cuando ya se ha terminado (o se dejó); presente: mientras todavía está en curso. */
MR.VEREDICTOS = [
  { id: "encanto", nombre: "Me encantó",   presente: "Me está encantando",  icono: "corazon" },
  { id: "gusto",   nombre: "Me gustó",     presente: "Me está gustando",    icono: "pulgar_arriba" },
  { id: "regular", nombre: "Ni fu ni fa",  presente: "Ni fu ni fa",         icono: "neutro" },
  { id: "no",      nombre: "No me gustó",  presente: "No me está gustando", icono: "pulgar_abajo" }
];

/* En qué se cuenta por dónde vas. Los textos van enteros para que se puedan traducir bien.
   tope: el máximo (un porcentaje no pasa de 100). */
MR.UNIDADES = {
  capitulo:   { nombre: "Capítulo",   en: "Capítulo {n}", de: "Capítulo {n} de {total}", corto: "Cap. {n}", mas: "Un capítulo más", menos: "Un capítulo menos" },
  pagina:     { nombre: "Página",     en: "Página {n}",   de: "Página {n} de {total}",   corto: "Pág. {n}", mas: "Una página más",  menos: "Una página menos" },
  tomo:       { nombre: "Tomo",       en: "Tomo {n}",     de: "Tomo {n} de {total}",     corto: "Tomo {n}", mas: "Un tomo más",     menos: "Un tomo menos" },
  porcentaje: { nombre: "Porcentaje", en: "{n} %",        de: "{n} %",                   corto: "{n} %",    mas: "Un 1 % más",      menos: "Un 1 % menos", tope: 100 },
  hora:       { nombre: "Horas",      en: "{n} h",        de: "{n} h",                   corto: "{n} h",    mas: "Una hora más",    menos: "Una hora menos" }
};

MR.LEYENDA_DEFECTO = {
  "10": "Obra maestra", "9": "Excelente", "8": "Muy bueno", "7": "Bueno",
  "6": "Pasable", "5": "Regular", "4": "Malo", "3": "Muy malo",
  "2": "Horrible", "1": "Insufrible", "0": "Lo peor que recuerdo"
};

MR.SUBNOTAS = {
  historia: "Historia", jugabilidad: "Jugabilidad", graficos: "Gráficos", musica: "Música",
  personajes: "Personajes", visual: "Apartado visual", estilo: "Estilo", dibujo: "Dibujo",
  comida: "Comida", servicio: "Servicio", ambiente: "Ambiente", calidad_precio: "Calidad-precio"
};

MR.PRIORIDADES = [
  { id: "alta", nombre: "Alta" }, { id: "media", nombre: "Media" }, { id: "baja", nombre: "Baja" }
];

/* Listas de opciones habituales, para elegir sin escribir. Se guarda el texto en castellano,
   que hace de clave, y al mostrarlo se traduce. Las que añade cada persona van en ajustes.opciones. */
MR.LISTAS = {
  consolas: ["PC", "PS5", "PS4", "Switch", "Switch 2", "Xbox Series", "Xbox One", "Steam Deck", "Móvil", "Realidad virtual"],
  generos_juego: ["Acción", "Aventura", "Rol", "Plataformas", "Metroidvania", "Soulslike", "Roguelike", "Shooter", "Estrategia",
    "Puzles", "Simulación", "Deportes", "Carreras", "Lucha", "Terror", "Supervivencia", "Mundo abierto", "Sigilo", "Novela visual", "Indie", "Expansión"],
  video: ["Netflix", "Prime Video", "Disney+", "HBO Max", "Apple TV+", "Movistar Plus+", "Filmin", "SkyShowtime", "Crunchyroll",
    "3Cat", "YouTube", "Televisión", "Blu-ray o DVD"],
  generos_video: ["Acción", "Aventura", "Animación", "Anime", "Ciencia ficción", "Comedia", "Crimen", "Documental", "Drama", "Fantasía",
    "Histórico", "Misterio", "Musical", "Romance", "Suspense", "Terror", "Bélico", "Superhéroes", "Familiar"],
  generos_libro: ["Novela", "Fantasía", "Ciencia ficción", "Misterio", "Suspense", "Romántica", "Histórica", "Terror", "Ensayo",
    "Biografía", "Divulgación", "Desarrollo personal", "Poesía", "Cómic", "Juvenil", "Clásico", "Relatos"],
  generos_comic: ["Acción", "Aventura", "Comedia", "Drama", "Fantasía", "Romance", "Ciencia ficción", "Terror", "Misterio", "Deportes",
    "Sobrenatural", "Isekai", "Psicológico", "Histórico", "Artes marciales", "Vida cotidiana"],
  demografias: ["Shonen", "Seinen", "Shojo", "Josei"],
  cocinas: ["Española", "Catalana", "Tapas", "Mediterránea", "Arrocería", "Asador", "Marisco", "Italiana", "Pizzería", "Japonesa", "Sushi",
    "Ramen", "China", "Coreana", "Tailandesa", "India", "Mexicana", "Peruana", "Árabe", "Kebab", "Hamburguesas", "Vegetariana",
    "Cafetería", "Brunch", "Postres", "Bar"],
  tipos_viaje: ["Ciudad", "Playa", "Montaña", "Naturaleza", "Rural", "Ruta en coche", "Escapada", "Nieve", "Festival", "En familia"]
};
/* Con qué otros nombres se escriben (sin acentos ni signos, como los deja MR.claveTitulo): [opción, los que son lo mismo, lo que también va ahí
   —una tienda, un aparato, un plato—]. Los entiende MR.opcionDe. Si algo tiene varias (un juego de Playnite), vale la que va antes aquí. */
MR.OTROS_NOMBRES = {
  consolas: [
    ["Switch 2", /^(?:nintendo )?(?:switch|nsw) ?2$/],
    ["Switch", /^(?:nintendo )?(?:switch|nsw)(?: 1)?$/, /^(?:nintendo )?switch (?:oled|lite)$/],
    ["PS5", /^(?:sony )?(?:ps|play|play ?station) ?5$/, /^(?:sony )?(?:ps|play|play ?station) ?5 (?:pro|slim|digital)$/],
    ["PS4", /^(?:sony )?(?:ps|play|play ?station) ?4$/, /^(?:sony )?(?:ps|play|play ?station) ?4 (?:pro|slim)$/],
    ["Xbox Series", /^(?:microsoft )?xbox (?:series )?[xs](?: [xs])?$|^microsoft xbox series$|^xs[xs]$/, /^xbox$/],
    ["Xbox One", /^(?:microsoft )?xbox ?one$/, /^xbox one [xs]$/],
    ["Steam Deck", /^(?:steam ?)?deck$/],
    ["Realidad virtual", /^[vr][rv]$/, /^(?:(?:ps|play ?station) ?vr ?2?|(?:meta |oculus )?quest(?: ?\d[a-z]?| pro)?|oculus)$/],
    ["Móvil", /^(?:telefono|telefon|smartphone)$/, /^(?:android|ios|iphone|ipad|tablet|tableta|tauleta)$/],
    ["PC", /^(?:ordenador|ordinador|portatil|computer)$/, /^(?:pc (?:windows|linux|dos|steam|game pass)|windows(?: \d+)?|mac(?: ?os|intosh)?|linux|steam(?: key)?|epic(?: games)?(?: store)?|gog(?: com)?|battle ?net|ubisoft connect|itch(?: io)?)$/]
  ],
  video: [
    ["Prime Video", /^(?:amazon )?prime(?: ?video)?$|^amazon(?: video)?$/, /^amazon (?:freevee|kids)$/],
    ["Disney+", /^disney ?plus$/, /^disney hotstar$/],
    ["HBO Max", /^hbo(?:max)?$|^max$/, /^hbo (?:go|espana|spain|asia|europe|nordic|latino|latin america|canada)$/],
    ["Apple TV+", /^apple ?tv(?: ?plus)?$/, /^apple$/],
    ["Movistar Plus+", /^movistar$/, /^movistar (?:tv|series|cine|lite)$/],
    ["SkyShowtime", /^sky showtime$/],
    ["Crunchyroll", /^crunchy ?roll$/, /^crunchy$/],
    ["3Cat", /^(?:3 cat|tv ?3)$/, /^(?:tv ?3 a la carta|sx3|super ?3)$/],
    ["YouTube", /^(?:you tube|yt)$/, /^youtube premium$/],
    ["Televisión", /^tele$/],
    ["Blu-ray o DVD", /^(?:blu ?ray|dvd)s?$/]
  ],
  formato: [
    ["papel", /^(?:fisic[oa]?|impres[oa]?)$/, /^(?:tapa (?:dura|blanda|tova)|bolsillo|butxaca|rustica|hardcover|paperback)$/],
    ["ebook", /^(?:e book|electronic[oa]?|digital)$/, /^(?:kindle(?: unlimited)?|kobo|epub)$/],
    ["audiolibro", /^audio ?(?:libro|llibre|book)$/, /^(?:audible|storytel)$/],
    ["online", /^(?:web|online|internet)$/]
  ],
  cocinas: [
    ["Española", /^(?:espanol|espanyola?)$/], ["Catalana", /^catalan?$/], ["Tapas", null, /^(?:tapeo|pintxos?|pinchos?|montaditos?)$/], ["Mediterránea", /^mediterran(?:eo|i)$/],
    ["Arrocería", /^(?:arroz|arroces|arros|arrossos)$/, /^paellas?$/], ["Asador", /^(?:asados?|brasa|parrilla|graella|grill)$/, /^(?:carne?s?|barbacoa)$/], ["Marisco", /^(?:marisqueria|mariscos)$/, /^(?:pescados?|peix)$/],
    ["Italiana", /^italian?o?$/, /^(?:pasta|trattoria)$/], ["Pizzería", /^pizz[ae]s?$/], ["Japonesa", /^japones$/], ["China", /^(?:chino|xines)$/], ["Coreana", /^corea(?:no)?$/], ["Tailandesa", /^(?:tailandes|thai)$/],
    ["India", /^(?:indio?|hindu)$/], ["Mexicana", /^me[xj]ican?o?$/, /^(?:tacos?|taqueria|tex mex)$/], ["Peruana", /^peruan?o?$/], ["Árabe", /^arab$/, /^(?:libanes|libanesa|marroqui(?:na)?|sirio|siria)$/], ["Kebab", /^kebabs$/, /^(?:doner|durum)$/],
    ["Hamburguesas", /^(?:hamburguesa|hamburgues?eria|hamburguesas?|burgers?)$/], ["Vegetariana", /^vegetaria(?:no)?$/, /^vega(?:na?|no)?$/], ["Cafetería", /^cafes?$/], ["Brunch", null, /^(?:desayunos?|esmorzars?)$/],
    ["Postres", /^postre$/, /^(?:heladeria|helados?|gelateria|gelats?|pasteleria|pastisseria|creperia)$/], ["Bar", /^(?:bares|bars)$/, /^(?:cerveceria|cerveseria|vermuteria|pub)$/]
  ]
};
/* La dirección del Worker de eines/steam, sin barra final, para el botón «Conectar con Steam». Vacía: se pega la lista a mano. */
MR.STEAM_PUENTE = "";
MR.NOMBRES_LISTA = {
  consolas: "Plataformas de juego", generos_juego: "Géneros de videojuegos", video: "Dónde ver películas y series",
  generos_video: "Géneros de películas y series", generos_libro: "Géneros de libros", generos_comic: "Géneros de manga y manhwa",
  demografias: "Demografías de manga", cocinas: "Tipos de cocina", tipos_viaje: "Tipos de viaje"
};

/* tipo de campo: texto | largo | numero | opcion | si_no | eleccion | enlace | punto (un sitio marcado en el mapa)
     | progreso (por dónde vas: un número y su unidad; totales dice qué otro campo guarda el total de cada unidad;
       temporada: lleva además el número de temporada)
   progreso (en un campo numérico): ese número es el avance de la ficha mientras está en curso, contado en esa unidad
   (el orden: primero lo tuyo, que solo sabes tú; después lo de la obra, que casi siempre lo rellena la sugerencia)
   hecho: solo se sabe después; mientras está pendiente no se pregunta ("fin": hasta que se termina)
   porHacer: cómo se llama mientras está pendiente
   medio: es corto; en el móvil comparte fila con el siguiente
   sugerir: ofrece los valores que ya has usado en otras fichas
   lectura: el enlace es el de la página donde se lee; la ficha lo abre con un botón
   eleccion: se elige de una lista de MR.LISTAS (varias: true permite más de una) y se pueden añadir opciones propias
   repetir (en la categoría): cómo se dice que se ha repetido (vuelto a jugar, a ver, a leer o a ir) */
MR.CATEGORIAS = [
  {
    id: "videojuegos", ruta: "videojuegos", nombre: "Videojuegos", singular: "Videojuego", slot: 1, icono: "juegos",
    repetir: "Lo he vuelto a jugar",
    estados: ["pendiente", "en_curso", "terminado", "abandonado"],
    filtros: ["plataforma", "genero"],
    campos: [
      { id: "plataforma", etiqueta: "Plataforma", tipo: "eleccion", lista: "consolas" },
      { id: "horas", etiqueta: "Horas jugadas", tipo: "numero", sufijo: "h", progreso: "hora", hecho: true, medio: true },
      { id: "completo", etiqueta: "Completado al 100 %", tipo: "si_no", hecho: "fin", medio: true },
      { id: "genero", etiqueta: "Género", tipo: "eleccion", lista: "generos_juego", varias: true }
    ],
    subnotas: ["historia", "jugabilidad", "graficos", "musica"]
  },
  {
    id: "peliculas", ruta: "peliculas", nombre: "Películas", singular: "Película", slot: 2, icono: "pelis",
    repetir: "La he vuelto a ver",
    estados: ["pendiente", "terminado", "abandonado"], fechaUnica: true,
    nombresEstado: { terminado: "Vista", abandonado: "Abandonada" },
    filtros: ["donde", "genero"],
    campos: [
      { id: "donde", etiqueta: "Dónde la vi", porHacer: "Dónde verla", tipo: "eleccion", lista: "video", antes: ["Cine"] },
      { id: "director", etiqueta: "Director", tipo: "texto", sugerir: true },
      { id: "estreno", etiqueta: "Año de estreno", tipo: "numero" },
      { id: "genero", etiqueta: "Género", tipo: "eleccion", lista: "generos_video", varias: true }
    ],
    subnotas: ["historia", "personajes", "visual"]
  },
  {
    id: "series", ruta: "series", nombre: "Series", singular: "Serie", slot: 3, icono: "series",
    repetir: "La he vuelto a ver",
    estados: ["pendiente", "en_curso", "al_dia", "terminado", "abandonado"],
    nombresEstado: { terminado: "Terminada", abandonado: "Abandonada" },
    filtros: ["plataforma", "genero"],
    campos: [
      { id: "voy", etiqueta: "Por dónde voy", tipo: "progreso", unidades: ["capitulo"], temporada: true },
      { id: "plataforma", etiqueta: "Plataforma", tipo: "eleccion", lista: "video" },
      { id: "temporadas", etiqueta: "Temporadas vistas", tipo: "numero", hecho: "fin" },
      { id: "emision", etiqueta: "Emisión", tipo: "opcion", opciones: [["finalizada", "Finalizada"], ["en_emision", "En emisión"]] },
      { id: "genero", etiqueta: "Género", tipo: "eleccion", lista: "generos_video", varias: true }
    ],
    subnotas: ["historia", "personajes", "visual"]
  },
  {
    id: "libros", ruta: "libros", nombre: "Libros", singular: "Libro", slot: 4, icono: "libros",
    repetir: "Lo he vuelto a leer",
    estados: ["pendiente", "en_curso", "terminado", "abandonado"],
    filtros: ["genero"],
    campos: [
      { id: "voy", etiqueta: "Por dónde voy", tipo: "progreso", unidades: ["capitulo", "pagina", "porcentaje"], totales: { capitulo: "capitulos", pagina: "paginas" } },
      { id: "formato", etiqueta: "Formato", tipo: "opcion", opciones: [["papel", "Papel"], ["ebook", "Ebook"], ["audiolibro", "Audiolibro"], ["online", "En la web"]] },
      { id: "enlace", etiqueta: "Enlace para leerlo", tipo: "enlace", lectura: true,
        ayuda: "Pega la dirección de la web y la ficha tendrá un botón para seguir leyendo." },
      { id: "autor", etiqueta: "Autor", tipo: "texto", sugerir: true },
      { id: "capitulos", etiqueta: "Capítulos totales", tipo: "numero", medio: true },
      { id: "paginas", etiqueta: "Páginas", tipo: "numero", medio: true },
      { id: "genero", etiqueta: "Género", tipo: "eleccion", lista: "generos_libro", varias: true }
    ],
    subnotas: ["historia", "personajes", "estilo"]
  },
  {
    id: "manga", ruta: "manga", nombre: "Manga", singular: "Manga", slot: 5, icono: "manga",
    repetir: "Lo he vuelto a leer",
    estados: ["pendiente", "en_curso", "al_dia", "terminado", "abandonado"],
    filtros: ["genero"],
    campos: [
      { id: "voy", etiqueta: "Por dónde voy", tipo: "progreso", unidades: ["capitulo", "tomo"] },
      { id: "enlace", etiqueta: "Enlace para leerlo", tipo: "enlace", lectura: true,
        ayuda: "Pega la dirección de la web y la ficha tendrá un botón para seguir leyendo." },
      { id: "autor", etiqueta: "Autor", tipo: "texto", sugerir: true },
      { id: "total", etiqueta: "Capítulos o tomos totales", tipo: "texto" },
      { id: "publicacion", etiqueta: "Publicación", tipo: "opcion", opciones: [["finalizado", "Finalizado"], ["en_publicacion", "En publicación"]] },
      { id: "demografia", etiqueta: "Demografía", tipo: "eleccion", lista: "demografias" },
      { id: "genero", etiqueta: "Género", tipo: "eleccion", lista: "generos_comic", varias: true }
    ],
    subnotas: ["historia", "personajes", "dibujo"]
  },
  {
    id: "manhwa", ruta: "manhwa", nombre: "Manhwa", singular: "Manhwa", slot: 6, icono: "manhwa",
    repetir: "Lo he vuelto a leer",
    estados: ["pendiente", "en_curso", "al_dia", "terminado", "abandonado"],
    filtros: ["genero"],
    campos: [
      { id: "voy", etiqueta: "Por dónde voy", tipo: "progreso", unidades: ["capitulo"], totales: { capitulo: "total" } },
      { id: "enlace", etiqueta: "Enlace para leerlo", tipo: "enlace", lectura: true,
        ayuda: "Pega la dirección de la web y la ficha tendrá un botón para seguir leyendo." },
      { id: "autor", etiqueta: "Autor", tipo: "texto", sugerir: true },
      { id: "total", etiqueta: "Capítulos totales", tipo: "texto" },
      { id: "publicacion", etiqueta: "Publicación", tipo: "opcion", opciones: [["finalizado", "Finalizado"], ["en_publicacion", "En publicación"]] },
      { id: "genero", etiqueta: "Género", tipo: "eleccion", lista: "generos_comic", varias: true }
    ],
    subnotas: ["historia", "personajes", "dibujo"]
  },
  {
    id: "comer", ruta: "sitios-de-comer", nombre: "Sitios de comer", singular: "Sitio de comer", corto: "Sitio", slot: 7, icono: "comer",
    repetir: "He vuelto",
    estados: ["pendiente", "terminado"], fechaUnica: true,
    nombresEstado: { pendiente: "Quiero ir", terminado: "Visitado" },
    /* el campo por el que se filtra a un toque en la lista de la categoría (en las demás son «filtros», y van con los de todas) */
    faceta: "cocina",
    campos: [
      { id: "pedido", etiqueta: "Qué pedí", tipo: "largo", hecho: true },
      { id: "volveria", etiqueta: "Volvería", tipo: "si_no", hecho: true, medio: true },
      { id: "gasto", etiqueta: "Lo que gasté", tipo: "numero", sufijo: "€", hecho: true, medio: true },
      { id: "precio", etiqueta: "Nivel de precio", tipo: "opcion", opciones: [["1", "€"], ["2", "€€"], ["3", "€€€"], ["4", "€€€€"]] },
      { id: "cocina", etiqueta: "Tipo de cocina", tipo: "eleccion", lista: "cocinas", varias: true },
      /* La ubicación es un solo bloque: el enlace de Google Maps (campo "mapa") y, debajo, el punto en el mapa. */
      { id: "punto", etiqueta: "Ubicación", tipo: "punto", enlace: "mapa" },
      { id: "mapa", etiqueta: "Enlace de Google Maps", tipo: "enlace" },
      { id: "ciudad", etiqueta: "Ciudad", tipo: "texto", sugerir: true },
      { id: "direccion", etiqueta: "Dirección", tipo: "texto" }
    ],
    subnotas: ["comida", "servicio", "ambiente", "calidad_precio"]
  },
  {
    id: "viajes", ruta: "viajes", nombre: "Viajes", singular: "Viaje", slot: 8, icono: "viajes",
    repetir: "He vuelto",
    estados: ["pendiente", "en_curso", "terminado"],
    nombresEstado: { pendiente: "Quiero ir", en_curso: "De viaje", terminado: "Visitado" },
    filtros: ["tipo"],
    campos: [
      { id: "destino", etiqueta: "Destino", tipo: "texto", sugerir: true },
      { id: "pais", etiqueta: "País", tipo: "texto", sugerir: true },
      { id: "tipo", etiqueta: "Tipo de viaje", tipo: "eleccion", lista: "tipos_viaje", varias: true },
      { id: "gasto", etiqueta: "Gasto aproximado", tipo: "numero", sufijo: "€", hecho: true },
      { id: "mejor", etiqueta: "Lo mejor", tipo: "largo", hecho: true },
      { id: "peor", etiqueta: "Lo peor", tipo: "largo", hecho: true }
    ],
    subnotas: []
  }
];

MR.cat = function (id) {
  return MR.CATEGORIAS.find(function (c) { return c.id === id; }) || MR.CATEGORIAS[0];
};
MR.catPorRuta = function (ruta) {
  return MR.CATEGORIAS.find(function (c) { return c.ruta === ruta; }) || null;
};
/* Todavía se está en ello: lo que se opina va en presente. */
MR.enMarcha = function (estado) { return estado === "en_curso" || estado === "al_dia"; };
MR.nombreVeredicto = function (v, estado) {
  return v ? MR.t(MR.enMarcha(estado) && v.presente ? v.presente : v.nombre) : "";
};
MR.nombreEstado = function (categoria, estado) {
  var c = MR.cat(categoria);
  var nombre = (c.nombresEstado && c.nombresEstado[estado]) || (MR.ESTADOS[estado] && MR.ESTADOS[estado].nombre);
  return nombre ? MR.t(nombre) : estado;   /* (un estado que esta versión no conoce se enseña tal como viene) */
};
