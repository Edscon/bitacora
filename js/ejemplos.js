/* Fichas de ejemplo: sirven para ver cómo queda la web. Todas llevan ejemplo: true
   y se borran de golpe desde Inicio o Ajustes. */
(function () {
  var MR = window.MR;

  function hace(dias) { var d = new Date(); d.setDate(d.getDate() - dias); return MR.hoy(d); }
  function haceAnios(n) { var d = new Date(); d.setFullYear(d.getFullYear() - n); return MR.hoy(d); }

  MR.fichasDeEjemplo = function () {
    var base = [
      { id: "ej01", categoria: "videojuegos", titulo: "The Legend of Zelda: Breath of the Wild", estado: "terminado", inicio: "2019-03", fin: "2019-06", nota: 10,
        opinion: "El mundo abierto que más ganas me ha dado de perderme. Cada colina esconde algo.", etiquetas: ["mundo abierto", "aventura"], favorito: true,
        det: { plataforma: "Switch", genero: ["Aventura", "Mundo abierto"], horas: 120, completo: false }, subnotas: { historia: 8, jugabilidad: 10, graficos: 9, musica: 9 } },
      { id: "ej02", categoria: "videojuegos", titulo: "Hollow Knight", estado: "terminado", fin: "2021", nota: 9,
        opinion: "Difícil pero justo. No recuerdo el mes exacto en que lo acabé.", etiquetas: ["metroidvania", "indie"],
        det: { plataforma: "PC", genero: ["Metroidvania", "Indie"], horas: 45 }, subnotas: { jugabilidad: 9.5, musica: 10 } },
      { id: "ej03", categoria: "videojuegos", titulo: "Elden Ring", estado: "en_curso", inicio: hace(20),
        etiquetas: ["rol"], det: { plataforma: "PS5", genero: ["Rol", "Soulslike"], horas: 30 } },

      { id: "ej04", categoria: "peliculas", titulo: "Dune: Parte Dos", estado: "terminado", fin: "2024-03-02", nota: 8.5,
        opinion: "Verla en pantalla grande merece la pena solo por el sonido.", con: ["Laura"], etiquetas: ["ciencia ficción"],
        det: { director: "Denis Villeneuve", estreno: 2024, donde: "Cine", genero: ["Ciencia ficción"] }, subnotas: { historia: 8, personajes: 8, visual: 10 } },
      { id: "ej05", categoria: "peliculas", titulo: "El viaje de Chihiro", estado: "terminado", fin: haceAnios(3), nota: 9.5, favorito: true,
        opinion: "La vi tal día como hoy hace tres años. Cada vez encuentro un detalle nuevo.", etiquetas: ["animación"],
        det: { director: "Hayao Miyazaki", estreno: 2001, donde: "Filmin", genero: ["Animación", "Fantasía"] }, subnotas: { historia: 9, personajes: 9.5, visual: 10 } },
      { id: "ej06", categoria: "peliculas", titulo: "Los siete samuráis", estado: "pendiente", prioridad: "alta", recomendado: "Pablo",
        det: { director: "Akira Kurosawa", estreno: 1954 } },

      { id: "ej07", categoria: "series", titulo: "Breaking Bad", estado: "terminado", inicio: "2020-01", fin: "2020-04", nota: 10, favorito: true,
        opinion: "De las pocas series que mejoran en cada temporada.", etiquetas: ["drama"],
        det: { plataforma: "Netflix", emision: "finalizada", temporadas: 5, genero: ["Drama", "Crimen"] }, subnotas: { historia: 10, personajes: 10, visual: 9 } },
      { id: "ej08", categoria: "series", titulo: "Separación", estado: "al_dia", inicio: "2025-02", nota: 9,
        opinion: "Voy al día y esperando la siguiente temporada.", etiquetas: ["ciencia ficción", "misterio"],
        det: { plataforma: "Apple TV+", emision: "en_emision", temporadas: 2, genero: ["Ciencia ficción", "Misterio"] } },
      { id: "ej09", categoria: "series", titulo: "The Bear", estado: "abandonado", inicio: "2024-07", fin: "2024-08", nota: 5,
        motivo: "Me estresaba más que entretenerme.", det: { plataforma: "Disney+", emision: "en_emision", temporadas: 1, genero: ["Drama"] } },

      { id: "ej10", categoria: "libros", titulo: "El nombre del viento", estado: "terminado", inicio: "2022-07-01", fin: "2022-07-20", nota: 8,
        opinion: "Se lee solo, aunque el final se queda a medias.", etiquetas: ["fantasía"],
        det: { autor: "Patrick Rothfuss", paginas: 872, formato: "papel", genero: ["Fantasía"] }, subnotas: { historia: 8, personajes: 8.5, estilo: 9 } },
      { id: "ej11", categoria: "libros", titulo: "Proyecto Hail Mary", estado: "en_curso", inicio: hace(9),
        etiquetas: ["ciencia ficción"], recomendado: "Laura", det: { autor: "Andy Weir", paginas: 496, formato: "ebook", genero: ["Ciencia ficción"], voy: { n: 212, u: "pagina" } } },
      { id: "ej12", categoria: "libros", titulo: "Dune", estado: "pendiente", prioridad: "media", det: { autor: "Frank Herbert", formato: "papel" } },

      { id: "ej13", categoria: "manga", titulo: "Fullmetal Alchemist", estado: "terminado", fin: "2020", nota: 9.5, favorito: true,
        opinion: "Cierra todas las tramas. Lo leí durante 2020, no sé decir cuándo.", etiquetas: ["shonen"],
        det: { autor: "Hiromu Arakawa", total: "27 tomos", publicacion: "finalizado", demografia: "Shonen", genero: ["Aventura", "Fantasía"] }, subnotas: { historia: 10, personajes: 9.5, dibujo: 9 } },
      { id: "ej14", categoria: "manga", titulo: "One Piece", estado: "al_dia", inicio: "2018", nota: 9,
        etiquetas: ["shonen", "aventura"], det: { autor: "Eiichiro Oda", publicacion: "en_publicacion", demografia: "Shonen", genero: ["Aventura", "Comedia"] } },
      { id: "ej15", categoria: "manga", titulo: "Berserk", estado: "en_curso", inicio: hace(40),
        etiquetas: ["seinen"], det: { autor: "Kentaro Miura", publicacion: "en_publicacion", demografia: "Seinen", genero: ["Fantasía", "Terror"], voy: { n: 28, u: "tomo" } } },

      { id: "ej16", categoria: "manhwa", titulo: "Solo Leveling", estado: "terminado", inicio: "2023-09", fin: "2023-11", nota: 8,
        opinion: "El dibujo de las peleas es lo mejor. La historia va a menos.", etiquetas: ["acción"],
        det: { autor: "Chugong", total: "179 capítulos", publicacion: "finalizado", genero: ["Acción", "Fantasía"] }, subnotas: { historia: 6.5, personajes: 7, dibujo: 10 } },
      { id: "ej17", categoria: "manhwa", titulo: "Omniscient Reader", estado: "al_dia", inicio: "2024-05", nota: 8.5,
        etiquetas: ["fantasía"], det: { autor: "Sing Shong", publicacion: "en_publicacion", genero: ["Fantasía", "Acción"], voy: { n: 245, u: "capitulo" } } },

      { id: "ej18", categoria: "comer", titulo: "Ramen Kumo", estado: "terminado", fin: haceAnios(2), nota: 8.5,
        opinion: "Caldo muy potente. Hay cola, mejor ir pronto.", con: ["Laura", "Pablo"], etiquetas: ["ramen"],
        det: { ciudad: "Madrid", direccion: "Calle del Pez, 12", cocina: ["Japonesa", "Ramen"], precio: "2", gasto: 32, pedido: "Tonkotsu y gyozas", volveria: true },
        subnotas: { comida: 9, servicio: 7.5, ambiente: 8, calidad_precio: 8 } },
      { id: "ej19", categoria: "comer", titulo: "La Tasca del Puerto", estado: "terminado", fin: "2025-08-14", nota: 7,
        opinion: "Buen pescado, ruidoso.", con: ["Familia"],
        det: { ciudad: "Valencia", cocina: ["Tapas", "Marisco"], precio: "2", gasto: 48, pedido: "Sepia, tellinas y arroz", volveria: true },
        subnotas: { comida: 8, servicio: 6, ambiente: 6.5, calidad_precio: 7 } },
      { id: "ej20", categoria: "comer", titulo: "Asador El Roble", estado: "pendiente", prioridad: "alta", recomendado: "Laura",
        det: { ciudad: "Segovia", cocina: ["Asador"], precio: "3" } },

      { id: "ej21", categoria: "viajes", titulo: "Japón en primavera", estado: "terminado", inicio: "2023-04-03", fin: "2023-04-17", nota: 10, favorito: true,
        opinion: "Dos semanas que se quedaron cortas.", con: ["Laura"], etiquetas: ["cerezos"],
        det: { destino: "Tokio, Kioto y Osaka", pais: "Japón", tipo: ["Ciudad"], gasto: 2800, mejor: "Kioto al amanecer, sin gente.", peor: "El desfase horario de los primeros días." } },
      { id: "ej22", categoria: "viajes", titulo: "Escapada a Lisboa", estado: "terminado", fin: "2025-06", nota: 8,
        con: ["Pablo"], det: { destino: "Lisboa", pais: "Portugal", tipo: ["Ciudad", "Escapada"], gasto: 420, mejor: "Los miradores al atardecer." } },
      { id: "ej23", categoria: "viajes", titulo: "Islandia en coche", estado: "pendiente", prioridad: "media",
        det: { destino: "Carretera de circunvalación", pais: "Islandia", tipo: ["Ruta en coche", "Naturaleza"] } }
    ];
    var ahora = Date.now();
    /* Los textos de ejemplo se crean en el idioma elegido; lo elegido de una lista se guarda tal cual. */
    var tr = MR.tOp;
    return base.map(function (b, i) {
      var f = Object.assign(MR.fichaNueva(b.categoria), { inicio: null, fin: null }, MR.clonar(b), { ejemplo: true });
      ["titulo", "opinion", "motivo"].forEach(function (k) { if (f[k]) f[k] = tr(f[k]); });
      f.etiquetas = (f.etiquetas || []).map(tr);
      f.con = (f.con || []).map(tr);
      MR.cat(f.categoria).campos.forEach(function (c) {
        if ((c.tipo === "texto" || c.tipo === "largo") && typeof f.det[c.id] === "string") f.det[c.id] = tr(f.det[c.id]);
      });
      f = MR.prepararFicha(f);
      f.creado = ahora - (base.length - i) * 60000;
      return f;
    });
  };
})();
