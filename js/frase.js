/* Una frase, como se dice o se dicta al teclado: «Ayer vi Dune en HBO con Ana, un 9», «Vaig per la pàgina 120 de 1984», «Quiero ver
   Parásitos». Aquí se saca de ella qué se ha hecho, cuándo, con quién y qué ha parecido, y lo demás se deja escrito como en una lista
   («Dune | HBO Max | 9/10»), que es lo que entiende js/leer.js. No se envía a ningún sitio.
   Se mira en llano (sin acentos ni mayúsculas, y con espacios donde haya un apóstrofo o un guion), que es como llega lo dictado; así, cada
   letra sigue en su sitio y el título se corta del original. */
(function () {
  "use strict";
  function llana(x) { return MR.normalizar(x).replace(/['’·-]/g, " "); }
  function sinPuntos(x) { return x.replace(/^[\s,;:.…!¡¿("“«]+|[\s,;:.…!?)"”»]+$/g, ""); }
  function mayuscula(x) { return x.charAt(0).toUpperCase() + x.slice(1); }

  /* Los verbos, por sus formas: { de: de qué puede ser lo que se hace, que: lo que dice del estado, forma } */
  var VERBOS = {}, ESTADO = { hecho: "terminado", acaba: "terminado", platina: "terminado", empieza: "en_curso", deja: "abandonado", compra: "pendiente" };
  [["peliculas series", "hecho", "ver veure mirar", "visto vista vist mirado mirat", "viendo veient mirando mirant", "vi vimos"],
    ["libros manga manhwa", "hecho", "leer llegir releer rellegir", "leido leida llegit llegida releido rellegit", "leyendo llegint releyendo rellegint", "lei leimos relei"],
    ["libros", "hecho", "escuchar escoltar", "escuchado escoltat", "escuchando escoltant", "escuche"],
    ["videojuegos", "hecho", "jugar rejugar", "jugado jugat rejugado rejugat", "jugando jugant rejugando rejugant", "jugue"],
    ["comer", "hecho", "comer cenar desayunar almorzar merendar tomar dinar sopar esmorzar berenar menjar", "comido cenado desayunado almorzado merendado tomado dinat sopat esmorzat berenat menjat", "comiendo cenando dinant sopant", "comi comimos cene cenamos desayune desayunamos almorce almorzamos merende merendamos tome tomamos"],
    ["viajes comer", "hecho", "ir anar viajar viatjar visitar volver tornar", "ido estado viajado anat estat viatjat visitado visitat vuelto tornat", "", "fui fuimos estuve estuvimos viaje viajamos visite visitamos volvi volvimos"],
    ["comer videojuegos", "hecho", "probar provar", "probado provat", "probando provant", "probe probamos"],
    ["", "acaba", "acabar terminar completar finalizar", "acabado acabada terminado terminada completado completada finalizado finalizada acabat completat enllestit", "acabando terminando acabant", "acabe acabamos termine terminamos complete completamos"],
    ["videojuegos", "acaba", "", "pasado passat", "", "pase pasamos"],   /* («me lo he pasado») */
    ["videojuegos", "platina", "platinar", "platinado platinat", "platinando platinant", "platine platinamos"],
    ["", "empieza", "empezar comenzar comencar iniciar", "empezado empezada comenzado comenzada comencat comencada iniciado iniciat", "empezando comenzando comencant", "empece empezamos comence comenzamos empiezo comienzo comenco comencem"],
    ["", "empieza", "retomar reprendre", "retomado retomada repres represa", "retomando reprenent", "retome retomamos retomo reprenc"],
    ["", "deja", "dejar deixar abandonar", "dejado dejada abandonado abandonada deixat deixada abandonat", "dejando deixant", "deje dejamos abandone abandonamos"],
    ["", "compra", "comprar pillar conseguir aconseguir", "comprado comprada comprat pillado conseguido aconseguit", "", "compre compramos pille consegui"]
  ].forEach(function (x) {
    ["inf", "part", "ger", "pas"].forEach(function (forma, i) {
      x[i + 2].split(" ").forEach(function (w) { if (w) VERBOS[w] = { de: x[0].split(" ").filter(Boolean), que: x[1], forma: forma }; });
    });
  });
  var QUIERO = "quiero|queremos|querria|querriamos|vull|volem|voldria|voldriem|(?:me|nos) gustaria|(?:m|ens) agradaria|tengo que|tenemos que|hay que|(?:he|hem|hemos|(?:s )?ha|haig) de|cal|caldria|toca|(?:voy|vamos|vaig|anem) a"
    + "|(?:(?:tengo|tenemos|tinc|tenim) )?gan(?:as|es) de|(?:(?:tengo|tinc) )?(?:pendiente|pendent)(?: de)?|(?:me|nos|em|m|ens) (?:faltan?|falten|quedan?|queden)(?: (?:por|per))?|a ver si|a veure si";
  var ME_FALTA = /^(?:(?:ya|ja|solo|nomes) )*(?:me|nos|em|m|ens) (?:faltan?|falten|quedan?|queden) (?!(?:por|per) )(?=\S)/, APUNTA = /^(?:(?:pon|posa) que|(?:apunta|anota|anade|afegeix)(?:me| me| m)?(?: que)?) (?=\S)/, A_LA_LISTA = /^(?:a (?:la lista|la llista|pendientes|pendents)(?: de \S+)?|pendiente|pendent)$/, A_MEDIAS = /^(?:(?:la|lo|l) (?:tengo|tinc) )?(?:a medias|a mitges)$/;
  /* Una cosa dicha por su nombre: «la serie Fargo», «el llibre 1984» */
  var COSAS = [["peliculas", "pelicula|peli|pel licula|pel li|film|documental"], ["series", "serie"], ["libros", "libro|llibre|novela|novel la"], ["videojuegos", "juego|videojuego|joc|videojoc"],
    ["manga", "manga"], ["manhwa", "manhwa|webtoon"], ["comer", "restaurante|restaurant"]], COSA = COSAS.map(function (x) { return x[1]; }).join("|");
  var ES_COSA = new RegExp("^(?:tod[oa] |tota? )?(?:la|el|l|els|les) (" + COSA + ") (?:de |d )?(?=\\S)"), SE_LLAMA = new RegExp("^(?:un|una) (?:(" + COSA + ") ?)?(.*?)(?:que se llama|que es diu|llamad[oa]|anomenad[oa]|anomenat|titulad[oa]|titulat) (?=\\S)");
  /* …o como se dice al hablar: «el Elden Ring», «la de Dune», «entera The Bear» */
  var ADORNO = /^(?:(?:enter[oa]|complet[oa]?|sencera?|tod[oa]|tota?) )?(?:(?:al?|el|la|los|las|els|les|l) )?(?:de |d )?(?=\S)/, ENTERA = /^(?:enter[oa]|complet[oa]?|sencera?|del todo|del tot)$/;

  var CIFRA = "(?:\\d{1,4}(?:[.,]\\d{1,2})?|cero|zero|uno?|una|dos|dues|tres|cuatro|quatre|cinco|cinc|seis|sis|siete|set|ocho|vuit|nueve|nou|diez|deu)", MEDIO = "(?: y medio| i mig| con cinco| coma cinco| amb cinc| coma cinc)?";
  var PONGO = "(?:(?:he|hemos|hem) )?(?:puesto|dado|posat|donat|pongo|doy|poso|dono|puse|di)", Y = "(?:(?:y|i|pero|que) )*";
  var NOTA = new RegExp("^" + Y + "(?:(?:(?:les?|li|els|lo|la|l) )?(?:" + PONGO + "|merece|mereix) |(?:se merece|es mereix|(?:mi|la meva|de)? ?nota(?: es| de)?) )?(un )?(" + CIFRA + ")(" + MEDIO + ")( ?\\/ ?10| (?:sobre|de) (?:10|diez|deu)| de nota)?$");
  var DOY = new RegExp("^(?:(?:(?:les?|li|els) " + PONGO + "|ponle|dale|posa li|dona li) (?:un )?|(un) )(" + CIFRA + ")(" + MEDIO + ") (?:als?|a|para|per(?: als?| a)?) (?=\\S)"), A_ESO = new RegExp("^(?:als?|a) (?=\\S.* (?:les?|li|els) " + PONGO + " (?:un )?" + CIFRA + MEDIO + "(?: de nota)?$)"), ESTRELLAS = new RegExp("^" + Y + "(?:(?:le|li) )?(?:" + PONGO + " )?(" + CIFRA + ") (?:estrellas|estrelles|estrella)$");
  /* Lo que ha parecido, dicho sin nota: detrás del título o delante */
  var PARECE = [
    ["no", "no (?:me|nos|m|ens|em) (?:ha |han |va )?(?:gustado|gusto|gustaron|agradat|agradar)(?: (?:nada|gens|mucho|gaire|molt))?|(?:me|nos|m|ens) (?:ha |va )?(?:decepcionado|decepciono|decepcionat|decepcionar)"],
    ["encanto", "(?:me|nos|m|ens|em) (?:ha |han |va |esta )?(?:encantado|encanto|encanta|encantando|encantat|encantar|encantant|flipado|flipo|flipat|enamorado|enamoro|enamorat)"],
    ["gusto", "(?:me|nos|m|ens|em) (?:ha |han |va |esta )?(?:gustado|gusto|gustaron|gustando|agradat|agradar|agradant)(?: (?:mucho|bastante|molt|forca|bastant))?"],
    ["regular", "ni fu ni fa|(?:me|m|nos|ens) (?:ha )?(?:dejado frio|deixat fred)"]
  ].map(function (x) { return { id: x[0], detras: new RegExp("^" + Y + "(?:" + x[1] + ")$"), delante: new RegExp("^(?:" + x[1] + ") (?=\\S)") }; });
  var RECOMIENDA = "(?:ha recomendado|recomendo|recomienda|ha recomanat|va recomanar|recomana)";
  var RECOMENDADA = new RegExp("^" + Y + "(?:(?:me|nos|m|ens|em) )?(?:(?:lo|la|l|ho|el) )?" + RECOMIENDA + " (.+)$|^(?:recomendad[oa]|recomanad[oa]|recomanat|recomendacion|recomanacio) (?:por|per|de) (.+)$");
  var RECOMIENDAN = new RegExp("^(?:(.{2,40}?) )?(?:me|nos|m|ens|em) (?:han recomendado|han recomanat|" + RECOMIENDA + ") (?:que (?:vea|lea|juegue a|miri|vegi|llegeixi|jugui a) )?(?:(ver|veure|mirar|leer|llegir|jugar) (?:a |al )?)?(?=\\S)");

  /* Por dónde se va: «capítulo 5», «temporada 2 capítulo 5», «la segunda temporada», «página 80 de 300», «45 %», «la mitad», «30 horas» */
  var UNIDADES = "temporada|temp|t|s|capitulos?|capitols?|capi|cap|episodios?|episodis?|epi|ep|e|paginas?|pagines|pagina|pag|tomos?|toms?|volumen|volum|vol", ORDEN = "primera segunda,segona tercera cuarta,quarta quinta,cinquena sexta,sisena septima,setena octava,vuitena novena decima,desena".split(" ").map(function (x) { return x.split(","); });
  var ORDINAL = "(?:" + ORDEN.join("|").replace(/,/g, "|") + "|\\d{1,2} ?[aª]?) temporada", UNA = "(?:" + UNIDADES + ")(?: |(?=\\d))" + CIFRA;
  var AVANCE = "(?:(?:el |la |l )?(?:" + UNA + "(?:,? (?:(?:de la|del?|d|y|i) )?(?:" + UNA + "|" + ORDINAL + ")| (?:de|d) \\d{1,4}(?= |$))?|" + ORDINAL + "(?:,? " + UNA + ")?)|(?:el |al |un )?\\d{1,3} ?%|(?:la )?(?:mitad|meitat))";
  var VOY = "(?:(?:ya|ja) )?(?:voy|vamos|vaig|anem|ando|sigo|segueixo|estoy|estic|estamos|estem|me he quedado|m he quedat|he llegado|he arribat|llegue|me quede|me quedo) (?:(?:ya|ja) )?";
  var POR_DONDE = new RegExp("^" + Y + "(?:" + VOY + ")?(?:(?:por|per|pel|en|al?|hasta|fins(?: al?)?) )?(" + AVANCE + ")$"), VOY_YA = new RegExp("^" + Y + VOY), VOY_POR = new RegExp("^(?:" + VOY + "(?:por|per|pel|en|al?|hasta|fins(?: al?)?)|(?:(?:ya|ja) )?(?:llevo|llevamos|porto|portem)) (" + AVANCE + ") (?:de |d |del )(?=\\S)");
  var DIA = "(?:al dia|al corriente|al corrent)", AL_DIA = new RegExp("^(?:(?:voy|vamos|vaig|anem|estoy|estic|estamos|estem|ya|ja|(?:me|nos|m|ens) (?:he|hemos|hem) (?:puesto|posat)|me puse|nos pusimos) )*" + DIA + "(?: (?:con|de|en|amb) (?=\\S)|$)");
  var HORAS = /^(?:(?:y|i|ya|ja|en|con|amb|solo|nomes|tras|llevo|llevamos|porto|portem|despues de|despres de|unas|unes) )*(\d{1,4}(?:[.,]\d)?) (?:h|horas|hores)(?: (?:jugadas|jugades|de juego|de joc))?$/;
  /* Lo que se ha hecho a trozos: «el capítulo 5 de», «las tres temporadas de», «dos capítulos más de», «otra hora a» */
  var CUANTOS = "(?:(?:solo|nomes) )?(?:(?:unos|unas|uns|unes|varios|varias|diversos|algunos|algunas|alguns|algunes)(?: cuantos| cuantas| quants| quantes)?|(un par de|un parell de|otr[oa]|una? altr[ea]|p?el (?:siguiente|seguent)|el primer|(?:(?:mas de|mes de|otr[oa]s|un[eo]?s|unas|un[ae]s altres) )?" + CIFRA + "))";
  var DE_TROZO = "(capitulos?|capitols?|capis?|episodios?|episodis?|epis?|tomos?|toms?|volums?|volumen|volumenes|paginas?|pagines|horas?|hores|h)(?: (mas|mes))?";
  var TROZO = new RegExp("^(?:(?:hasta|fins)(?: al?)? |" + VOY + "(?:(?:por|per) )?(?=p?el s))?(?:(" + AVANCE + ")|(?:(las|les) )?(" + CIFRA + ") (?:primeras |primeres )?temporad(?:as?|es)|" + CUANTOS + " " + DE_TROZO + ") (?:de|d|del) (?=\\S)");
  var HORAS_A = new RegExp("^" + CUANTOS + " (h|horas?|hores)(?: (mas|mes))? (?:a la|al?|con|amb|en|de) (?=\\S)"), TROZOS_MAS = new RegExp("^" + Y + CUANTOS + " " + DE_TROZO + "$"), EL_ULTIMO = /^(?:el ultimo|l ultim) (?:capitulo|capitol|episodio|episodi) (?:de|d|del) (?=\S)/;
  /* «He vuelto a Elden Ring» es seguir con él; a uno de estos, que también son títulos, se va */
  var VUELVO = new RegExp("^(?:(?:y|i|ya|ja|por fin|per fi) )*(?:(" + QUIERO + ") (?:volver|tornar)|(?:he|hemos|hem) (?:vuelto|tornat)|vuelvo|volvemos|volvi|volvimos|torno|tornem) (?:al?|con|amb) (?=\\S)");
  var LUGAR = /^(?:atlanta|berlin|chernobil|chernobyl|colombo|dallas|detroit|fargo|fez|las vegas|orlando|ozark|phoenix|rom[ae]|terra alta|versailles|versalles|victoria|yellowstone)$/;
  /* «Tengo a medias el…», «Me he sacado el platino de…» */
  var A_MEDIAS_YA = /^(?:(?:ya|ja) )?(?:tengo|tenemos|tinc|tenim) (?:a medias|a mitges|a la mitad|a la meitat|empezad[oa]|comencat|comencada) (?=\S)/;
  var PLATINO = /^((?:(?:me|nos|m|ens) )?(?:he|hemos|hem) (?:sacado|conseguido|tret|aconseguit) |(?:(?:ya|ja) )?(?:tengo|tenemos|tinc|tenim) )?(?:el |un )?plati(?:no)? (?:de|d|del|en|a|al) (?=\S)/;
  var LLEVO = /^(?:(?:ya|ja) )?(?:llevo|llevamos|porto|portem|van|(?:voy|vamos|vaig|anem|estoy|estic) (?:por|per|en|a)) (?:(?:ya|ja|unas|unos|unes|uns|las|los|les|els) )*(\d{1,4}) (h|horas|hores|capitulos|capitols|episodios|episodis|paginas|pagines)(?: (?:vistos|leidos|leidas|jugadas|vistes|llegits|llegides|jugades))? (?:(?:jugando|jugant) )?(?:a la|al?|con|en|amb|de|del) (?=\S)/;
  /* Lo que queda: «me quedan 50 páginas de 1984», «… para acabar 1984», y detrás del título */
  var FALTAN = "((?:(?:ya|ja|solo|nomes) )*(?:me|nos|em|m|ens) (?:quedan?|queden|faltan?|falten) (?:(?:solo|nomes) )?(un par de|un parell de|" + CIFRA + ") (capitulos?|capitols?|capis?|episodios?|episodis?|epis?|tomos?|toms?|volums?|volumen|volumenes|paginas?|pagines|temporadas?|temporades))", PARA_ACABAR = "(?:para|per|de|d)(?: a)? (?:acabar|terminar)(?: ?(?:me|nos))?(?: ?(?:lo|la|l|el))?";
  var QUEDAN = new RegExp("^" + FALTAN + " (?:" + PARA_ACABAR + "|(?:(?:por|per) (?:ver|leer|veure|llegir) )?(?:de|d|del)) (?=\\S)"), QUEDAN_FIN = new RegExp("^" + Y + FALTAN + "(?: " + PARA_ACABAR + "| (?:por|per) (?:ver|leer|veure|llegir))?$");

  /* Con quién: un nombre, alguien de casa o alguien que ya sale en tus fichas */
  var DE_CASA = /^(?:(?:mis?|els meus|les meves|el meu|la meva|els|les|los|las|unos|unas|uns|unes|la|el) )?(?:padres?|madre|pares?|mare|herman[oa]s?|german[as]?|germans|germanes|hij[oa]s?|fill[as]?|fills|filles|prim[oa]s?|cosins?|cosin[ae]s?|abuel[oa]s?|avis?|avia|ti[oa]s?|oncles?|tieta|sobrin[oa]s?|nebots?|amig[oa]s?|amics?|amigues|companer[oa]s?|companys?|familia|pareja|parella|novi[oa]|nuvia|xicota?|marido|marit|mujer|dona|chic[oa]s?|nin[oa]s|nens)$/;
  /* Con qué empieza un «cuándo» («Cuentos de verano» no lo es); lo que no da ninguna fecha, y lo que aún no ha llegado */
  var CUANDO = /^(?:hoy|avui|ayer|ahir|anteayer|antes|abans|despus|anoche|anit|enguany|hace|fa|el|la|l|en|al|a|este|esta|aquest|aquesta|del|dilluns|dimarts|dimecres|dijous|divendres|dissabte|diumenge)(?: |$)/;
  var ALGUN_DIA = /^(?:el otro dia|l altre dia|hace (?:poco|mucho|bastante|tiempo|anos)(?: tiempo)?|fa (?:poc|molt|bastant|temps|anys)(?: de temps| temps)?|un dia|una vez|una vegada|recientemente|recentment|ultimamente|ultimament|darrerament)$/;
  var LUEGO = /^(?:pasado manana|manana|dema(?: passat)?|(?:la|el|l) \S+ que (?:viene|ve)|(?:la|el) proxim[oa] \S+|(?:la|el) proper[a]? \S+)$/, CON_FECHA = /\d|(?:^| )(?:ener|gener|febr|mar[cz]|abril|mayo|maig|juni|juny|juli|agost|septi|setembr|octub|noviem|novembr|dicie|desembr|veran|estiu|invier|hivern|primaver|oton|tardor|navidad|nadal|semana santa|setmana santa|puente|pont)/;
  /* Cómo se ha hecho, que se apunta como un comentario; lo segundo, solo detrás de un título conocido («Mi vida en casa») */
  var COMO = new RegExp("^(?:" + Y + "(?:otra vez|de nuevo|una altra vegada|un altre cop|de nou|(?:por|per) \\S+ (?:vez|cop|vegada)|(?:la )?(?:segunda|segona|tercera|cuarta|quarta|quinta|cinquena) (?:vez|vegada)|en familia|del tiron|de una sentada|d una tirada|de (?:pequen[oa]|nin[oa]|cri[oa]|joven|petita?|jove)|en (?:v ?o ?s?e?|version original|versio original)(?: .{3,20})?"
    + "|(?:en|amb) (?:solo |nomes )?(?:una?|pocos|pocs|menos de una?|" + CIFRA + ") (?:dias?|dies|tardes?|noches?|nits?|semanas?|setman(?:a|es)|meses|mesos|mes|ratos?|sentadas?|tirada)))$");
  var COMO_YA = /^(?:(?:y|i) )?(?:(?:cuando|quan) .{3,40}|sol[oa]?|(?:en|a) casa(?: (?:del?|d|con|amb) .{2,25})?|en (?:ingles|angles|castellano|castella|catalan|catala|espanol|espanyol|japones|frances|frances)|doblad[ao]|subtitulad[ao]|en (?:digital|streaming|directo)|en (?:el |la )?(?:avion|tren|movil|sofa|ordenador|portatil|tablet)|a l (?:avio|ordinador)|al (?:tren|mobil|sofa|portatil)|a la tauleta)$/;
  /* …o lo que se opina de ella: «…, muy buena», «…y me ha parecido lenta» */
  var OPINA = /^(?:(?:y|i|pero) )?(?:muy|mucho|un poco|un pel|una mica|bastante|bastant|demasiado|massa|molt|forca|que|me|nos|m|ens|em|no|es|era|esta|son|tiene|te|genial|brutal|obra maestra|buen\S*|bon[as]?|gran|increible|increib\S*|divertid[oa]|diverti\S*|lent[oa]?|larg[oa]|llarg[oa]?|aburrid[oa]|avorrid[oa]|precios[oa]|bonit[oa]|rar[oa]|flipante|recomendable|recomanable|caro|cara|barato|barata|pero|perque|porque|aunque|encara)(?: |$|,)/;
  var GASTO = /^(?:(?:por|per|a|(?:nos |me |ens |em )?(?:gastamos|gaste|costo|salio por|salio|va costar|va sortir per|pagamos|pague|vam pagar|vaig pagar)) )?(?:(?:unos|uns|solo|nomes) )?(\d{1,5}(?:[.,]\d{1,2})?) ?(?:euros?|€)(?: (?:por|per) (?:persona|cabeza|barba|cap))?$/, PEDIMOS = /^(?:pedimos|pedi|(?:hemos|he) pedido|(?:vam|vaig) demanar|(?:hem|he) demanat) (?=\S)/;
  /* sin verbo, si no hay ninguna de estas no es una frase (se mira antes que nada: una lista puede tener mil líneas) */
  var ALGO = /(?:^| )(?:un|nota|sobre|de (?:10|diez|deu)|estrell\S+|con|amb|me|nos|m|ens|em|ni|recom\S+|hoy|avui|ayer|ahir|anteayer|anoche|anit|hace|fa|el|este|esta|aquest|aquesta|dilluns|dimarts|dimecres|dijous|divendres|dissabte|diumenge|en|para|per|pendiente|pendent|voy|vaig|llevo|porto|al dia|vez|vegada|cop|lo|la|l|vist[oa]?|mas|mes|(?:cap[ií]t\S+|episodi\S*|tomo?s?|pagin\S+|h|horas?|hores) (?:del?|d|al?)|\S+(?:[aei]d[oa]|[aei]t))(?= |[,.;:]|$)/;

  /* «en la Play», «a la Nintendo», sin decir cuál: la que más sale en tus fichas y, si no hay ninguna, la más corriente */
  function consola(k) {
    var m = /^en (?:(?:la|mi|la meva) )?(?:(play(?: ?station)?)|nintendo)$/.exec(k), r = m ? m[1] ? "PS5" : "Switch" : "", cuantas = {};
    if (r) MR.store.activas().forEach(function (f) {
      MR.listaDe(f.det && f.det.plataforma).forEach(function (x) { if (x.slice(0, 2) !== r.slice(0, 2)) return; cuantas[x] = (cuantas[x] || 0) + 1; if (cuantas[x] > (cuantas[r] || 0)) r = x; });
    });
    return r;
  }
  function numero(w, medio) { return (/^\d/.test(w) ? Number(w.replace(",", ".")) : /^[cz]ero$/.test(w) ? 0 : /^una?$/.test(w) ? 1 : w === "dues" ? 2 : Number(MR.conCifras(["", w])[1])) + (medio ? 0.5 : 0); }
  function enDecimos(n) { return String(n).replace(".", ",") + "/10"; }
  /* La época que dicen unas palabras → [desde, hasta], como se guardan las fechas (el día, o el mes o el año si no se sabe más); "luego" si
     aún no ha llegado; null si no dicen ninguna */
  function cuando(x, hoy) {
    var k = llana(sinPuntos(x)).trim().replace(/^(?:(?:en|el|al|por|pel|per) )*(?:puente|pont) (?:del?|d) (?=mayo|maig|dici|desem)/, "en "), anio = /^(?:en|el|al) (?:(?:el|l|ano|any) )*((?:19|20)\d\d)$/.exec(k), e, a, b;
    if (anio) return anio[1] <= hoy.slice(0, 4) ? [anio[1], anio[1]] : "luego";
    if (LUEGO.test(k)) return "luego";
    if (!CUANDO.test(k) || /^del? \d{4}$/.test(k) || /(?:^|\s)marc(?:\s|$)/i.test(x)) return null;   /* (Marc es alguien; el mes es «març») */
    e = MR.epocaDe(k, hoy);
    if (!e || e.suelta) e = MR.epocaDe("este " + k.replace(/^(?:(?:en|al?|el|la|l|del) )+/, ""), hoy);
    if (!e || e.resto.length) return null;
    a = e.tramos[0][0]; b = e.tramos[0][1];
    if (a > hoy) return "luego";
    if (/\d .*\d/.test(k) || a === b) return [a, b];
    a = a.slice(0, 7) === b.slice(0, 7) ? a.slice(0, 7) : a.slice(0, 4) === b.slice(0, 4) ? a.slice(0, 4) : "";
    return a ? [a, a] : null;
  }
  /* «temporada 2 capítulo 5», «capítulo 5 de la segunda temporada», «la mitad» → como se escribe en una lista: «T2 E5», «50 %» */
  function avance(x) {
    var t = Number((/(\d+) ?[aª]? temporada/.exec(x) || [])[1]) || ORDEN.findIndex(function (o) { return o.some(function (w) { return x.indexOf(w + " temporada") >= 0; }); }) + 1, u = null, de = / (?:de|d) (\d{1,4})$/.exec(x);
    Array.from(x.matchAll(new RegExp("(?:^| )(" + UNIDADES + ") ?(" + CIFRA + ")(?= |,|$)", "g"))).forEach(function (y) { if (/^(?:te|t$|s$)/.test(y[1])) t = numero(y[2]); else u = y; });
    if (/%$/.test(x)) return x.replace(/^\D+/, "");
    if (/(?:mitad|meitat)$/.test(x)) return "50 %";
    if (t) return "T" + t + (u ? " E" + numero(u[2]) : "");
    return (/^p/.test(u[1]) ? "pág. " : /^(?:to|vo)/.test(u[1]) ? "tomo " : "cap. ") + numero(u[2]) + (de ? "/" + de[1] : "");
  }

  /* Lo que se ha avanzado («dos capítulos más», «otra hora»), que se suma a lo que ya hubiera → como se escribe en una lista, para lo que empieza
     ahora: «cap. 2». "" si no dice cuánto («unos capítulos»); «el primero» no se suma */
  function trozos(cuantos, de, mas, o) {
    var n = !cuantos ? 0 : /^un (?:par|parell)/.test(cuantos) ? 2 : /^(?:otr[oa]|una? altr[ea]|p?el \S+)$/.test(cuantos) ? 1 : numero(cuantos.split(" ").pop()), u = /^p/.test(de) ? "pagina" : /^[tv]/.test(de) ? "tomo" : /^h/.test(de) ? "hora" : "capitulo";
    if (n && cuantos !== "el primer") o.suma = { n: n, u: u, mas: !!mas || /otr|altr/.test(cuantos) };
    return !n ? "" : u === "hora" ? n + " h" : { pagina: "pág. ", tomo: "tomo ", capitulo: "cap. " }[u] + n;
  }
  /* «me quedan 50 páginas»: m, lo de QUEDAN; x, el texto desde ahí */
  function quedan(m, x, o) {
    o.quedan = { n: /^un par/.test(m[2]) ? 2 : numero(m[2]), u: /^p/.test(m[3]) ? "pagina" : /^(?:to|v)/.test(m[3]) ? "tomo" : /^te/.test(m[3]) ? "temporada" : "capitulo", dicho: mayuscula(x.slice(0, m[1].length)) };
    o.comentarios.push(o.quedan.dicho); o.nunca = true;
  }

  /* Al hablar no se dice de qué es el número: «voy por el 6 de The Bear», «1984, voy por la 120», «he visto otro de Naruto», «me quedan dos» */
  var N = "(\\d{1,4}|un[oa]?|dos|dues|tres|cuatro|quatre|cinco|cinc|seis|sis|siete|set|ocho|vuit|nueve|nou|diez|deu)", DE_N = "( (?:de|d) \\d{1,4})?", OTROS = "(?:otr[oa]s|un[ae]s altres)";
  var VA = "(?:" + VOY + "(?:(?:por|per|en|al?|hasta|fins(?: al?)?) )?|(?:por|per|hasta|fins(?: al?)?) )", LLEVA = "(?:(?:ya|ja) )?(?:llevo|llevamos|porto|portem) ", QUEDA = "(?:(?:ya|ja|solo|nomes) )*(?:me|nos|em|m|ens) (?:quedan?|queden|faltan?|falten) (?:(?:solo|nomes) )?";
  /* una temporada, sin decirlo: «la segunda», «la 2» */
  var UNA_TANDA = "(?:" + ORDEN.join("|").replace(/,/g, "|") + "|\\d{1,2}(?: ?[aª])?|una|dos|dues|tres)";
  function tanda(x) { return ORDEN.findIndex(function (o) { return o.indexOf(x) >= 0; }) + 1 || numero(x.replace(/ ?[aª]$/, "")); }
  /* [las palabras, cómo se diría: la función recibe lo que casa, de qué puede ser el título (es) y lo que llevan delante (tras: "va", «voy por»;
     "lleva", «llevo»; "queda", «me quedan»; "hecho", «he visto»; o "")] */
  var CALLADO = [
    ["(?:(el|al|l|la|pel) )?(?:t ?)?(\\d{1,2})(?: ?x ?|,? ?e ?)(\\d{1,3})", function (m, es) { return es("series") && (m[0] === "pel" ? "per " : m[0] === "al" ? "a " : "") + "la temporada " + m[1] + " capítulo " + m[2]; }],
    ["(?:(el|al|l|pel) )?(?:(?:capitulo|capitol|episodio|episodi) )?" + N + " (?:de|d) la (" + UNA_TANDA + ")", function (m, es) {   /* «el 5 de la segunda» */
      return es("series") && (m[0] === "pel" ? "per " : m[0] === "al" ? "a " : "") + "la temporada " + tanda(m[2]) + " capítulo " + m[1];
    }],
    ["la (" + ORDEN.join("|").replace(/,/g, "|") + ")", function (m, es) { return es.serie && "la " + m[0] + " temporada"; }],
    ["la " + N + "(?: ?[aª])?" + DE_N, function (m, es, tras) { return tras && (es.serie && numero(m[0]) <= 30 ? "la temporada " + m[0] : es("libros") && "la página " + m[0] + (m[1] || "")); }],
    ["(?:las|les) (?:(?:primeras|primeres) " + N + "|" + N + "(?: (?:primeras|primeres))?)|la " + UNA_TANDA + "(?:(?: ?, ?| (?:y|i) )la " + UNA_TANDA + ")*(?: ?, ?| (?:y|i) )la (" + UNA_TANDA + ")", function (m, es, tras) {   /* «las dos primeras», «la 1, la 2 y la 3» */
      return tras === "hecho" && es.serie && "las " + (m[0] || m[1] || tanda(m[2])) + " temporadas";
    }],
    ["(el|al|l|pel) " + N + DE_N, function (m, es, tras) { return (tras === "va" ? es.serial || es("libros") : tras === "hecho" && es.serial) && (tras === "va" ? m[0] : "el") + " capítulo " + m[1] + (m[2] || ""); }],
    ["(el|al|l|pel) (primero?|segundo|segon|tercero?|cuarto|quart|quinto|cinque|sexto|sise|septimo|sete|octavo|vuite)", function (m, es) { return es.serial && (m[0] === "pel" ? "pel" : "el") + " capítulo " + (["pri", "seg", "ter", "cua qua", "qui cin", "sex sis", "sep set", "oct vui"].findIndex(function (x) { return x.indexOf(m[1].slice(0, 3)) >= 0; }) + 1); }],
    ["(?:otr[oa]|una? altr[ea])(?: (?:mas|mes))?", function (m, es) { return es.serial && "otro capítulo"; }],
    ["(?:" + OTROS + " )?" + N + " (?:mas|mes)|" + OTROS + " " + N, function (m, es) { return es.serial && (m[0] || m[1]) + " capítulos más"; }],
    ["(el|pel) (?:siguiente|seguent)", function (m, es) { return es.serial && m[0] + " siguiente capítulo"; }],
    ["(?:el ultimo|l ultim)", function (m, es, tras) { return tras === "hecho" && es.serial && "el último capítulo"; }],
    ["(?:los|els) (?:(?:primeros|primers) " + N + "|" + N + " (?:primeros|primers))", function (m, es, tras) { return tras === "hecho" && es.serial && "hasta el capítulo " + (m[0] || m[1]); }],
    [N, function (m, es, tras, ca) {
      var una = numero(m[0]) === 1;
      if (tras === "lleva" && es("videojuegos")) return m[0] + " horas";
      return (tras === "lleva" || tras === "queda" || tras === "hecho") && (es.serial ? m[0] + (ca ? " capítol" : " capítulo") + (una ? "" : "s") : tras !== "hecho" && es("libros") && m[0] + (ca ? una ? " pàgina" : " pàgines" : una ? " página" : " páginas"));
    }]
  ].map(function (x) { return { es: new RegExp("^(" + Y + "(?:(" + VA + ")|(" + LLEVA + ")|(" + QUEDA + "))?)(?:" + x[0] + ")$"), decir: x[1] }; });
  var LA_TANDA = new RegExp("^la " + UNA_TANDA + " (?:de|d|del) (?=\\S)"), LA_SAGA = /^((?:tod[oa] |tota )?la (?:saga|trilogia)) (?!(?:de|d|dels?) )(?=\S)/, TODAS = /^(?:tod[oa]s l[oa]s|tot[ae]?s (?:els|les))(?: (?:temporad[ae]s|capitulos|capitols|episodios|episodis|tomos|toms))? (?:de|d|dels?) (?=\S)/, DE_NUEVO = /^(?:otra vez|de nuevo|una altra vegada|un altre cop|de nou)$/;
  /* Unas palabras como esas, diciendo de qué es el número, para leerlas como las demás («voy por el capítulo 6»); "" si no lo son o el título no
     va a trozos. v: el verbo que llevaban delante. deQue(): de qué es el título, o null si no se conoce (entonces, solo «voy por el 6» está claro) */
  function conUnidad(x, v, o, deQue) {
    for (var k = llana(x), i = 0, m, son, tras, r; i < CALLADO.length; i++) {
      if (!(m = CALLADO[i].es.exec(k))) continue;
      son = son === undefined ? deQue() : son; tras = m[2] ? "va" : m[3] ? "lleva" : m[4] ? "queda" : v ? "hecho" : "";
      if (!son && tras !== "va") return "";
      var es = function (c) { return !son || (son.indexOf(c) >= 0 && (!v || !v.de.length || v.de.indexOf(c) >= 0)); };
      es.serial = es("series") || es("manga") || es("manhwa");
      es.serie = es("series") && (tras === "va" || (v && v.que === "empieza") || !/peliculas.*series/.test(son));   /* («la segunda de Dune» es otra película) */
      if (!(r = CALLADO[i].decir(m.slice(5), es, tras, /(?:^| )(?:em|m|ens) /.test(m[1])))) continue;
      o.sinUnidad = !/temporada|página/.test(r);
      return x.slice(0, m[1].length) + r;
    }
    return "";
  }

  /* De una saga no se dice el título, sino cuál es (js/sagas.js): «la segunda de Dune», «el tercer libro de Harry Potter», «las tres de Matrix» */
  var SITIO = "primer[oa]? segund[oa]|segona? tercer[oa]? cuart[oa]|quarta? quint[oa]|cinque|cinquena sext[oa]|sise|sisena septim[oa]|sete|setena octav[oa]|vuite|vuitena noven[oa]|nove|novena decim[oa]|dese|desena".split(" ").map(function (x) { return new RegExp("^(?:" + x + ")$"); });
  var OBRAS = [["peliculas", "peli(?:cula)?s?|pel li(?:s|cul(?:a|es))?|films?"], ["libros", "libros?|llibres?|novelas?|novel l(?:a|es)"], ["videojuegos", "(?:video)?(?:juegos?|jocs?)"], ["", "partes?|parts?|entreg(?:as?|ues)"]].map(function (x) { return { c: x[0], es: new RegExp("^(?:" + x[1] + ")$"), re: x[1] }; });
  var OBRA = "(" + OBRAS.map(function (x) { return x.re; }).join("|") + ")", CUAL_N = "(\\d{1,2}|[ivx]+|un[oa]?|dos|dues|tres|cuatro|quatre|cinco|cinc|seis|sis|siete|set|ocho|vuit|nueve|nou|diez|deu)", CUAL_SITIO = "(" + SITIO.map(function (x) { return x.source.slice(4, -2); }).join("|") + "|ultim[oa]?)";
  var CUAL = new RegExp("^(?:(el|la|l|al|pel) )?(?:" + CUAL_SITIO + "(?: " + OBRA + ")?|" + CUAL_N + "(?: ?(?:[aªoº]|er|[rnt]))?(?: " + OBRA + ")?|" + OBRA + " (?:" + CUAL_N + "|" + CUAL_SITIO + ")|(episodio?) " + CUAL_N + ")$");
  var PRIMERAS = "(?:primer[oa]s|primers|primeres)", CUANTAS = new RegExp("^(tod[oa]s |tot[ae]?s )?(?:las|los|les|els)(?: " + PRIMERAS + ")?(?: " + CUAL_N + ")?(?: " + PRIMERAS + ")?(?: " + OBRA + ")?$|^(?:tod[oa] |tota )?la (trilogia|saga)(?: (?:entera|completa|sencera))?$");
  function cualEs(w) { return /^ultim/.test(w) ? 0 : /^[ivx]+$/.test(w) ? w === "i" ? 1 : Number(MR.conCifras(["", w])[1]) : SITIO.findIndex(function (x) { return x.test(w); }) + 1 || numero(w); }
  /* → { ns: qué números (0: la última), hasta: o cuántas, desde la primera (0: todas), c: de qué son, si lo dice, parte: dice que es una parte o qué
     es, ella: en femenino, solo: es solo un número («el 3»), porNumero: «el episodio 5» }; null si no es eso. k: lo de delante del «de», en llano;
     suelta: sin artículo también vale */
  function cuales(k, suelta) {
    var m = CUANTAS.exec(k), r, obra = function (x) { var y = x && OBRAS.find(function (z) { return z.es.test(x); }); return y ? y.c : ""; };
    if (m) return !m[1] && !m[2] && !m[3] && !m[4] || (m[2] && cualEs(m[2]) < 2) ? null : { hasta: m[2] ? cualEs(m[2]) : m[4] === "trilogia" ? 3 : 0, c: obra(m[3]), ella: /^(?:\S+ )?(?:las|les|la) /.test(k + " ") };
    r = { ns: [], c: "", parte: false, ella: false, solo: false, porNumero: false };
    return k.split(/ ?, (?:(?:y|i|e) )?| (?:y|i|e) /).every(function (x) {
      m = CUAL.exec(x);
      if (!m || (!m[1] && !m[3] && !m[5] && !m[6] && !m[9] && !suelta)) return false;
      r.ns.push(cualEs(m[2] || m[4] || m[7] || m[8] || m[10])); r.c = r.c || obra(m[3] || m[5] || m[6]); r.parte = r.parte || !!(m[3] || m[5] || m[6]); r.porNumero = !!m[9]; r.solo = !!m[4] && !m[5];
      r.ella = m[1] === "la" || /^(?:pel|part|entr|nov)/.test(m[3] || m[5] || m[6] || "") || /a$/.test(m[2] || m[8] || "");
      return true;
    }) ? r : null;
  }

  /* Qué se ha hecho, si las palabras empiezan por ahí. → { n: cuántas letras ocupa, estado, de, que, flojo }, o null.
     flojo: así, sin nada más, también puede empezar un título («Ver», «Terminado», «Vi», «Viaje»; no «vimos» ni «viajé») */
  function verbo(l, k) {
    var v = null, r = null, i = /^(?:(?:y|i|yo|jo|ya|ja|que|pero|por fin|per fi|finalmente|finalment|como|com a) )*/.exec(k)[0].length, x, me;
    function sigue(re) { var x = new RegExp("^(?:" + re + ")(?= |$) ?").exec(k.slice(i)); if (x) i += x[0].length; return x; }
    function es(formas) {   /* (también «verla», «terminarme») */
      var w = /^\S*/.exec(k.slice(i))[0], corta = sinPuntos(w), y = VERBOS[corta] || VERBOS[corta.replace(/(?:me|nos|l[aeo]s?)$/, "")];
      if (!y || formas.split(" ").indexOf(y.forma) < 0 || (y !== VERBOS[corta] && y.forma !== "inf")) return null;
      i += w.length + 1;
      return y;
    }
    function dice(estado, flojo) { r = { estado: estado || ESTADO[v.que], de: v.de, que: v.que, flojo: !!flojo, pasado: v.forma === "pas" }; }
    var no = sigue("(?:(?:encara|todavia|aun) )?no");
    if ((x = sigue(QUIERO + "|por|per|para|a"))) {
      if ((v = es("inf"))) dice("pendiente", /^(?:por|per|para|a) $/.test(x[0]));
      else if (/^(?:vo|va|an)\S* a $/.test(x[0]) && (/^\p{Lu}/u.test(l.slice(i)) || MR.nombrePais(l.slice(i)))) return { n: i, estado: "pendiente", de: ["viajes", "comer"], que: "" };   /* «Voy a Lisboa» */
      else return null;
    } else {
      if (sigue("(?:nos|me) (?:voy|vamos) a|(?:m|ens) en (?:vaig|anem) a")) if ((v = es("inf")) && v.de[0] !== "viajes") { dice("pendiente"); return Object.assign(r, { n: i }); } else return { n: i, estado: "pendiente", de: ["viajes", "comer"], que: "" };
      me = sigue("(?:me|nos|m|em|ens|se|s)(?: (?:lo|la|l|els|les|ho))?|lo|la|l|ho");
      if (sigue("he|hemos|hem|ha|han")) {
        sigue("ya|ja|por fin|per fi");
        if ((v = es("part")) && /(?:estado|estat) $/.test(k.slice(0, i)) && (x = es("ger"))) { v = x; dice("en_curso"); }
      }
      else if (sigue("vaig|vam|varem")) v = es("inf");
      else if (sigue("(?:acabo|acabamos|acabem) de")) v = es("inf");
      else if (sigue("estoy|estamos|estic|estem|sigo|seguimos|segueixo|seguim|continuo|continuamos|continuem")) {
        if ((v = es("ger"))) dice("en_curso");
        else if (sigue("(?:enganchad[oa]s?|enganxats?|enganxad[ae]s?) (?:als?|a|con|amb)|con|amb")) return { n: i, estado: "en_curso", de: [], que: "" };
        else if (sigue("(?:de (?:viaje|viatge) )?(?:en|a|por|per)") && (/^\p{Lu}/u.test(l.slice(i)) || MR.nombrePais(l.slice(i)))) return { n: i, estado: "en_curso", de: ["viajes"], que: "" };
      }
      else if (!sigue("(?:estado|estat|ido|anat|pasado|pasat|vuelto|tornat|tomado|tomar)") && (v = es("pas part inf ger"))) dice(v.forma === "inf" ? "pendiente" : v.forma === "ger" ? "en_curso" : "", !me && !(v.forma === "pas" && /(?:mos|[éí])\s*$/.test(l.slice(0, i))));
      if (!v) return null;
      if (!r) dice();
      /* «He pasado el fin de semana en Cuenca» (y «Me he pasado Elden Ring») */
      if (/^pas/.test(k.slice(0, i).trim().split(" ").pop()) && !me) {
        if (!(x = /^((?:\S+ ){1,5}?)(?:en|a|al|por|per) (?=\S)/.exec(k.slice(i)))) return null;
        return { n: i + x[0].length, estado: "terminado", de: ["viajes"], que: "hecho", rato: l.slice(i, i + x[1].length).trim() };
      }
    }
    if (no) { if (r.estado !== "terminado") return null; r.estado = r.que === "acaba" ? "abandonado" : "pendiente"; }
    /* «he terminado de leer», «he empezado a ver», «he vuelto a ver», «he ido a cenar», «he ido al cine a ver» */
    var alCine = r.de[0] === "viajes" && sigue("al cine|al cinema"), fin = i;
    while (sigue("de|a|d") && (v = es("inf"))) { if (v.de.length) r.de = v.de; if (v.que === "empieza" && r.estado === "terminado") r.estado = "en_curso"; fin = i; }
    i = fin;
    if (alCine) { if (r.de[0] === "viajes") return null; r.en = "Cine"; }
    if (/escuch|escolt/.test(k.slice(0, i))) r.en = "audiolibro";
    if (r.que === "empieza") sigue("con|amb"); else if (r.que === "deja") sigue("a medias|a mitges|a la mitad|a la meitat|en|a");
    if (r.de[0] === "videojuegos") sigue("a la|a|al|als");
    if (/^(?:viajes|comer)$/.test(r.de[0])) r.lugar = !!sigue("en|a|al|de");
    if (r.de[0] === "viajes" && !r.lugar && !/visit/.test(k.slice(0, i)) && !/(?:^| )(?:en|a|al|de) \S/.test(k.slice(i))) return null;   /* se va «a» un sitio */
    r.n = i;
    return r;
  }

  /* Cuándo, con quién, dónde o cómo. x: unas palabras de delante o de detrás del título; o: lo que se va sabiendo. → true si dicen algo de eso */
  function circunstancia(x, o) {
    var limpio = sinPuntos(x), k = llana(limpio), m, r, n;
    function va(de) { return !o.de.length || o.de.some(function (c) { return de.indexOf(c) >= 0; }); }   /* (una película se puede ver «en el ordenador», pero no es su plataforma) */
    if (/^\p{Ll}/u.test(limpio) || o.delante) if ((m = /^(?:y |i )?(?:con|amb) (?=\S)/.exec(k)) && (n = quienes(limpio.slice(m[0].length), o))) { o.con = n.concat(o.con); return true; }
    if (!o.cuando && (r = cuando(limpio, o.hoy))) { if (r !== "luego") o.cuando = r; else o.luego = true; o.dia = limpio; return true; }
    if (ALGUN_DIA.test(k)) return (o.nunca = true);
    m = /^(?:(?:(?:que )?(?:esta|es|disponible|la tienen|la tenen|la dan|la fan) )?(?:en|a|al|per|por|para)|con|amb) (?=\S)/.exec(k);
    if (m) {
      n = "en " + limpio.slice(m[0].length);
      r = (va("peliculas series") && MR.opcionDe("video", n)) || (va("videojuegos") && (MR.opcionDe("consolas", n) || consola(llana(n))))
        || (va("libros manga manhwa") && MR.opcionDe(MR.cat("libros").campos.find(function (c) { return c.id === "formato"; }), n));
      if (!r && (m = /^en (?:els? |l |la |los )?(?:cines?|cinemes|cinema)(?: |$)/.exec(llana(n) + " ")) && (n = n.slice(m[0].length), !n || (/^\p{Lu}[^,;]*$/u.test(n) && !o.delante))) { r = "Cine"; if (n) o.comentarios.unshift(mayuscula(limpio)); }
      if (r) { o.piezas.push(r); return true; }
      if ((o.de[0] === "comer" || (o.de[1] === "comer" && o.deSitio(o.antes))) && /^(?:en|a) (?!.* (?:con|amb) )/.test(k) && /^\S+ (?!(?:El|La|Los|Las|Els|Les) )\p{Lu}[^\d,]+$/u.test(limpio) && limpio.split(" ").length < 6) { o.piezas.push(limpio.replace(/^\S+\s/, "")); return true; }
    }
    if (COMO.test(k) || (o.atrevido && COMO_YA.test(k))) { o.ya = o.ya || / (?:vez|cop|vegada|nuevo|nou)$/.test(" " + k); o.comentarios.unshift(mayuscula(limpio.replace(/^(?:y|i)\s/i, ""))); return true; }
    return false;
  }
  /* Por dónde se va, detrás del título: «voy por el capítulo 6», «dos capítulos más», «me quedan 50 páginas». v: el verbo que llevan delante */
  function porDonde(x, v, o) {
    if (o.deja) x = x.replace(/^(?:(?:en|a) (?=(?:el|la) |l['’])|a(?=l ))/i, "hasta ");   /* «He dejado The Bear en el 6» */
    x = conUnidad(x, v, o, function () { return o.sabe(o.antes); }) || x;
    var k = llana(x), m, y;
    if ((m = POR_DONDE.exec(k))) { o.piezas.push(y = avance(m[1])); o.va = o.va || (!o.deja && (VOY_YA.test(k) || (/^(?:\S+ )?(?:hasta|fins) /.test(k) && !/^T\d+$/.test(y)))); }
    else if ((m = TROZOS_MAS.exec(k)) && (v || m[3] || /otr|altr|sig|seg/.test(m[1])) && !o.suma) o.piezas.push(trozos(m[1], m[2], true, o));
    else if ((m = QUEDAN_FIN.exec(k))) quedan(m, x.slice(k.indexOf(m[1])), o);
    else return false;
    return true;
  }
  /* …o cualquier otra cosa que se diga detrás del título: la nota, qué ha parecido, quién lo recomienda, por dónde se va, qué se ha hecho */
  function entender(x, o) {
    var limpio = sinPuntos(x), k = llana(limpio), m, r, n;
    if (!k) return false;
    if ((m = NOTA.exec(k)) && (m[1] || m[3] || m[4] || /nota|po[ns]|do[yn]|put|dad|mere/.test(k))) {
      n = numero(m[2], m[3]);
      if (o.nota !== null || !(n >= 0 && n <= 10)) return false;
      o.nota = n; o.piezas.push(enDecimos(n)); return true;
    }
    if ((m = ESTRELLAS.exec(k)) && o.nota === null && (n = numero(m[1])) <= 5) { o.nota = n * 2; o.piezas.push(enDecimos(o.nota)); return true; }
    if ((r = PARECE.find(function (y) { return y.detras.test(k); }))) { if (o.veredicto) return false; o.veredicto = r.id; if (/ esta /.test(" " + k)) o.verbo = { estado: "en_curso", de: [] }; return true; }
    if ((m = RECOMENDADA.exec(k)) && (n = quienes(limpio.slice(limpio.length - (m[1] || m[2]).length), o, true))) { o.recomendado = n.join(", "); return true; }
    if (circunstancia(x, o)) return true;
    if (A_MEDIAS.test(k)) return (o.medias = true);
    if (o.atrevido && ENTERA.test(k)) return true;
    if (porDonde(limpio, null, o)) return true;
    if ((m = HORAS.exec(k))) { o.piezas.push(m[1] + " h"); if (/llev|port/.test(k)) o.lleva = true; else o.suma = o.suma || { n: numero(m[1]), u: "hora" }; return true; }
    if ((m = GASTO.exec(k))) { o.gasto = Number(m[1].replace(",", ".")); o.costo = mayuscula(limpio); return true; }
    if (o.de[0] === "comer" && (m = PEDIMOS.exec(k))) { o.pedido = mayuscula(limpio.slice(m[0].length)); return true; }
    if (AL_DIA.test(k) && AL_DIA.exec(k)[0].length === k.length) { o.verbo = { estado: "al_dia", de: [] }; return true; }
    /* «…, vista», «…, ja llegit», «… para ver», «… y no lo he acabado» */
    if ((r = verbo(limpio, k)) && r.n >= k.length) { o.verbo = o.verbo || r; return true; }
    if (r && r.que === "hecho" && porDonde(limpio.slice(r.n), r, o)) { o.va = true; return true; }   /* «…, he visto hasta el 6» */
    if (A_LA_LISTA.test(k)) { o.verbo = o.verbo || { estado: "pendiente", de: [] }; return true; }
    return false;
  }
  /* «Ana», «l'Anna i en Pere», «mis padres» → sus nombres; null si no parecen personas. suelto: basta con un nombre */
  function quienes(x, o, suelto) {
    var ya = o.personas(), cualquiera = (o.atrevido && (o.delante || o.dicho)) || (o.minusculas && (suelto || /^(?:comer|viajes)$/.test(o.de[0])));
    var l = x.split(/\s*,\s*|\s+(?:y|i|e)\s+/).filter(Boolean).map(function (y) {
      var sin = y.replace(/^(?:l['’]|(?:la|el|en|na)\s)(?=\S)/i, ""), k = llana(y), es = ya.find(function (z) { return llana(z) === k || llana(z) === llana(sin); });
      if (es) return es;
      if (DE_CASA.test(k)) return mayuscula(y);
      return /^\p{Lu}[\p{L}'’-]*(?:\s\p{Lu}[\p{L}'’.-]*){0,2}$/u.test(sin) ? sin : cualquiera && /^\p{L}{2,}$/u.test(sin) ? mayuscula(sin) : "";
    });
    return l.length && l.length < 8 && l.every(Boolean) ? l : null;
  }

  /* atrevido: se entiende todo lo que se pueda, y solo vale si lo que queda es un título conocido. Si no, se va con más cuidado: lo que se
     quita tiene que ser seguro, y sin verbo tiene que ir separado por una coma («Una noche con Marta» puede ser un título) */
  function leer(l, sabe, hoy, atrevido) {
    var k = llana(l), v = null, cosa = "", algo = false, m, i, x;
    var o = { hoy: hoy, atrevido: atrevido, piezas: [], con: [], de: [], comentarios: [], nota: null, minusculas: l.slice(1) === l.slice(1).toLowerCase(),
      personas: function () { var p = {}; MR.store.activas().forEach(function (f) { (f.con || []).forEach(function (x) { p[x] = true; }); }); return Object.keys(p); },
      /* ¿es de comer, por el nombre o porque ya lo tienes? */
      antes: "",
      /* de qué es un título, o null si no se conoce; empieza: basta con que x empiece por él */
      sabe: function (x, empieza) {
        for (var ps = x.split(" "), n = Math.min(ps.length, 10), son = []; n > 0 && !son.length && (empieza || n === ps.length); n--) son = sabe(suTitulo(ps.slice(0, n).join(" ")));
        return son.length ? son : null;
      },
      deSitio: function (x) { return (MR.deComer(x) || /^(?:can|cal|ca l['’]|ca la) ?\S/i.test(x) || /^[Cc]asa \p{Lu}/u.test(x) || sabe(x).indexOf("comer") >= 0) && !MR.nombrePais(x); } };
    function quitar(n) { l = l.slice(n).replace(/^[\s,;:.]+/, ""); k = llana(l); }
    /* un título, sin lo que se le pone delante al hablar («el Elden Ring», «la de Dune»), salvo que sea suyo («el Padrino») */
    function suTitulo(x) {
      x = sinPuntos(x);
      if ((!v && !algo) || !/^\p{Ll}/u.test(x) || /^(?:comer|viajes)$/.test(o.de[0]) || sabe(x).length) return x;
      var y = x.slice(ADORNO.exec(llana(x))[0].length);
      return sabe(y).some(function (c) { return !o.de.length || o.de.indexOf(c) >= 0; }) || (/^\p{Lu}/u.test(y) && (o.eso || o.de.join() === "videojuegos" || /^\S+ de /.test(x))) || (o.eso && MR.deComer(y)) ? y : x;
    }
    function conocido(x) { return sabe(suTitulo(x)).length > 0; }
    /* «Dune, Alien y Barbie»: sus títulos, si se ve que son varios; si no, null («El bueno, el feo y el malo») */
    function sueltos() {
      var ps = l.split(/(\s*,\s*(?:(?:y|i|e)\s+)?|\s+(?:y|i|e)\s+)/), r = [], sabidos = 0, i, j;
      for (i = 0; i < ps.length; i = j + 2) {   /* (el más largo que se conozca: «Lilo y Stitch y Dune») */
        for (j = ps.length - 1; j > i && !conocido(ps.slice(i, j + 1).join(""));) j -= 2;
        r.push(suTitulo(ps.slice(i, j + 1).join("")));
        if (sabe(r[r.length - 1]).length) sabidos++;
      }
      return r.length > 1 && (sabidos === r.length || (sabidos > 1 && sabidos * 2 >= r.length)
        || (!atrevido && v && !v.flojo && o.de[0] !== "libros" && r.length > 2 && (o.minusculas || r.every(function (x) { return /^[\p{Lu}\d]/u.test(x); })))) ? r : null;
    }
    /* cuándo, dónde o con quién, si va delante («Ayer con Ana vimos…») y otra vez detrás del verbo («Cené ayer en…», pero «He leído 1984») */
    function delante(tras) {
      for (var ps = l.split(" "), n = Math.min(7, ps.length - 1); n > 0; n--) {
        var x = ps.slice(0, n).join(" "), kx = llana(sinPuntos(x)), sitio = /^(?:en|a|al) /.test(kx);
        /* («He visto otra vez Dune»; pero «Otra vez tú» es una película) */
        if (tras && DE_NUEVO.test(kx) && (o.minusculas ? conocido(l.slice(x.length + 1).replace(/^(?:la|el|las|los|les|els) .*? d(?:e|els?) (?=\S)/i, "")) : /^\p{Ll}/u.test(x))) { circunstancia(x, o); quitar(x.length + 1); return true; }
        if (/^\d+$|\s(?:con|amb|en|al?|del?|els?|las?|los|les|l|una?|y|i|e|por|per)$/.test(kx) || !(CUANDO.test(kx) || LUEGO.test(kx) || ALGUN_DIA.test(kx) || /^(?:con|amb|de) /.test(kx))) continue;
        if (tras && ((sitio && (/^(?:comer|viajes)$/.test(o.de[0]) || cuando(x, hoy))) || /^del? /.test(kx) || conocido(l))) continue;
        o.delante = true;
        if (circunstancia(x, o)) { quitar(x.length + 1); delante(tras); o.delante = false; return true; }
        o.delante = false;
      }
      return false;
    }
    if ((m = APUNTA.exec(k))) quitar(m[0].length);
    var apunta = !!m, antes = !AL_DIA.test(k) && delante(false), titulos = null, saga = null;
    function sinSaber() { return !saga && !conocido(l); }

    /* «la segunda de Dune» es «Dune: Parte Dos»: x, lo de delante del «de»; del: iba con artículo («del Padrino»); resto, el nombre y lo que siga;
       v, el verbo que ya se ha quitado; detras: los números iban detrás del nombre. → { c: de qué es, titulos, va: es por donde se va, resto: lo que sigue al nombre }; null si no se sabe */
    function deSaga(x, del, resto, v, detras) {
      var kx = llana(x), va = new RegExp("^" + Y + "(" + VA + ")?").exec(kx), q = cuales(kx.slice(va[0].length), detras || (v && (v.de[0] === "videojuegos" || v.que === "hecho" || o.piezas.length || o.quedan))), ps = resto.split(" "), n, i;
      if (!q || (va[1] && (!q.ns || q.ns.length > 1))) return null;
      for (n = Math.min(ps.length, 10); n > 0; n--) {
        var trozo = ps.slice(0, n).join(" "), nombre = [sinPuntos(trozo)].concat(del ? "El " + sinPuntos(trozo) : []).find(function (y) { return sabe(y).length; });
        if (!nombre) continue;
        var son = sabe(nombre).filter(function (c) { return !v || !v.de.length || v.de.indexOf(c) >= 0; }), no = son.filter(function (c) { return c !== "peliculas"; }), porTrozos = /^(?:series|manga|manhwa)$/.test(no[0]);
        /* (o es una temporada, un capítulo o una página: «la segunda de Fargo», «el 6 de The Bear», «voy por el 3 de Dune», que también es el
           primero; pero «voy por el 3 de Harry Potter» es el libro, y «he acabado el 3 de The Witcher», el juego) */
        if (q.ns && !q.parte && !q.porNumero) {
          if (q.ella || detras ? son.indexOf("series") >= 0 && (!/peliculas.*series/.test(son) || (va[1] && MR.escritoAqui("series", nombre))) : porTrozos && (va[1] || (v && v.de.length) || son.indexOf("videojuegos") < 0)) return null;
          if (va[1] && q.solo && /series|libros|man/.test(no) && MR.claveTitulo(MR.sugerencias.deLaSaga(no[0], nombre, 1)) === MR.claveTitulo(nombre)) return null;
        }
        /* (si el verbo no lo dice, «la segunda» es una película, y «el segundo» o lo que está a medias, no) */
        var cs = son.filter(function (c) { return !/^(?:series|manhwa|comer|viajes)$/.test(c) && (!q.c || c === q.c); }), peli = cs.indexOf("peliculas");
        if (peli >= 0 && !detras && !(v && v.de.length)) { cs.splice(peli, 1); cs.splice(q.ella && !va[1] && !(v && v.estado === "en_curso") ? 0 : cs.length, 0, "peliculas"); }
        for (i = 0; i < cs.length; i++) {
          var t = q.ns ? q.ns.map(function (y) { return MR.sugerencias.deLaSaga(cs[i], nombre, y, q.porNumero); }) : MR.sugerencias.lasDe(cs[i], nombre, q.hasta);
          if (t.length && t.every(Boolean)) return { c: cs[i], titulos: t, va: !!va[1], resto: trozo.slice(trozo.lastIndexOf(sinPuntos(trozo)) + sinPuntos(trozo).length) + resto.slice(trozo.length) };
        }
        return null;
      }
      return null;
    }
    /* «el 6 de The Bear» es «el capítulo 6 de The Bear»: v, el verbo que ya se ha quitado */
    function decirUnidad(v) {
      var re = / (?:de|d|dels?|en|con|amb|a|al) (?=\S)/g, m, x, resto;
      /* «la saga Crepúsculo», «Matrix 1, 2 y 3» */
      if ((m = LA_SAGA.exec(k)) && l.indexOf(":") < 0) saga = deSaga(m[1], false, l.slice(m[0].length), v);
      else if ((m = /^(\S.*?) (\d{1,2}(?: ?, ?\d{1,2})*(?: ?,)? (?:y|i|e) \d{1,2})(?=$|[ ,;.])/.exec(k))) saga = deSaga(m[2], false, l.slice(0, m[1].length) + l.slice(m[0].length), v, true);
      if (saga) { l = saga.titulos[0] + saga.resto; k = llana(l); return; }
      while ((m = re.exec(k))) {
        resto = l.slice(m.index + m[0].length);
        if ((x = LA_TANDA.exec(llana(resto))) && (o.sabe(resto.slice(x[0].length), true) || []).indexOf("series") >= 0) continue;   /* («el 5 de la segunda de The Bear»: se mira todo junto) */
        if (/^(?:\d{1,4} (?:de|d|del) \S|(?:ener|gener|febr|mar[cz]|abril|mayo|maig|jun|jul|agost|sept|setem|octu|nov|dic|des))/.test(llana(resto))) continue;   /* («el 3 de 8 de…», «el 6 de enero») */
        if (/^ d/.test(m[0]) && (saga = deSaga(l.slice(0, m.index), /l $/.test(m[0]), resto, v))) { l = saga.titulos[0] + saga.resto; k = llana(l); return; }
        if ((x = conUnidad(l.slice(0, m.index), v, o, function () { return o.sabe(resto, true); }))) { o.tal = l.slice(0, m.index); l = x + " de " + resto; k = llana(l); return; }
      }
    }
    decirUnidad(null);
    /* …y lo que va delante del título, detrás del verbo: «el capítulo 6 de», «dos capítulos de», «3 horas a» */
    function sinUnidades(v) {
      var m, x;
      if (sinSaber() && (m = /^(?:al )?(\d{1,3} ?%) (?=\S)/.exec(k))) { o.piezas.push(m[1]); quitar(m[0].length); }
      /* lo que aún no se ha hecho no dice por dónde se va: «Quiero ver la tercera temporada», «Me he comprado el tomo 3» */
      else if (sinSaber() && v.estado === "pendiente" && (m = TROZO.exec(k) || HORAS_A.exec(k))) { o.comentarios.push(mayuscula(o.tal || l.slice(0, m[0].length).replace(/\s(?:del?|al?|en|con|amb|d['’])\s?$/i, ""))); quitar(m[0].length); }
      else if (sinSaber() && (m = HORAS_A.exec(k)) && o.de[0] === "videojuegos") { o.piezas.push(trozos(m[1], m[2], m[3], o)); quitar(m[0].length); }
      else if (sinSaber() && (m = EL_ULTIMO.exec(k))) { if (v.que === "hecho") v.estado = "al_dia"; o.nunca = v.estado === "al_dia"; quitar(m[0].length); }
      else if (sinSaber() && (m = TROZO.exec(k))) {
        x = m[1] ? avance(m[1]) : m[3] ? numero(m[3]) + " temporadas" : trozos(m[4], m[5], m[6], o);
        if (x) o.piezas.push(x);
        if (v.estado === "terminado" && !(/^T\d+$/.test(x) || (m[3] && (m[2] || v.que !== "hecho")))) v.estado = "en_curso";
        if (v.estado === "en_curso" && (o.suma || !/^(?:T1|cap\. 1|tomo 1)$/.test(x))) o.nunca = true;   /* (la fecha es la de ese trozo, no la del principio) */
        quitar(m[0].length);
      }
      /* «He visto todas las temporadas de The Bear» */
      else if (sinSaber() && (m = TODAS.exec(k)) && o.sabe(l.slice(m[0].length), true)) quitar(m[0].length);
    }

    /* «le doy un 9 al Padrino», «al segundo de Dune», «a la película Dune»: el artículo puede ser suyo, o decir qué es */
    function conEl(m) { var al = /(?:^| )al(s?) $/.exec(m[0]); l = (al ? "el" + al[1] + " " : "") + l.slice(m[0].length); k = llana(l); o.eso = true; return [""]; }
    /* Lo que va delante del título */
    if (saga) { m = null; algo = true; if (saga.va) v = { estado: "en_curso", de: [] }; }
    else if ((m = VOY_POR.exec(k)) || (atrevido && (m = TROZO.exec(k)) && m[1])) { v = { estado: "en_curso", de: [] }; o.piezas.push(avance(m[1])); }
    else if (atrevido && ((m = TROZO.exec(k)) || (m = HORAS_A.exec(k))) && (x = m[4] ? trozos(m[4], m[5], m[6], o) : m[3] ? "" : trozos(m[1], m[2], m[3], o))) { v = { estado: "en_curso", de: m[4] ? [] : ["videojuegos"] }; o.piezas.push(x); }   /* «Dos capítulos de The Bear», «3 horas a Hades» */
    else if ((m = LLEVO.exec(k))) { v = { estado: "en_curso", de: /^h/.test(m[2]) ? ["videojuegos"] : [] }; o.piezas.push(/^h/.test(m[2]) ? m[1] + " h" : (/^p/.test(m[2]) ? "pág. " : "cap. ") + m[1]); }
    else if ((m = QUEDAN.exec(k))) { v = { estado: "en_curso", de: [] }; quedan(m, l, o); }
    else if (atrevido && (m = ME_FALTA.exec(k)) && !VERBOS[/^\S*/.exec(k.slice(m[0].length))[0]]) v = { estado: "pendiente", de: [] };
    else if ((m = AL_DIA.exec(k))) v = { estado: "al_dia", de: [] };
    else if ((m = A_MEDIAS_YA.exec(k))) v = { estado: "en_curso", de: [] };
    else if ((m = PLATINO.exec(k)) && (m[1] || atrevido)) v = { estado: "terminado", de: ["videojuegos"], que: "platina" };
    else if ((m = A_ESO.exec(k))) { v = { estado: "terminado", de: [] }; m = conEl(m); }
    else if (atrevido && (m = VUELVO.exec(k)) && !VERBOS[/^\S*/.exec(k.slice(m[0].length))[0]]) { v = { estado: m[1] ? "pendiente" : "en_curso", de: [], vuelve: true }; o.nunca = true; }
    else if ((m = DOY.exec(k)) && (atrevido || !m[1]) && numero(m[2], m[3]) <= 10) { v = { estado: "terminado", de: [] }; o.nota = numero(m[2], m[3]); o.piezas.push(enDecimos(o.nota)); m = conEl(m); }
    else if ((x = PARECE.find(function (x) { return x.delante.test(k); })) && !/^(?:\S+ ){1,2}(?:encanta|gusta) /.test(k)) {
      m = x.delante.exec(k); o.veredicto = x.id; v = { estado: / esta /.test(" " + m[0]) ? "en_curso" : "terminado", de: [] };
    }
    else if ((m = RECOMIENDAN.exec(k)) && (!m[1] || (x = quienes(l.slice(0, m[1].length), o, true)))) { v = { estado: "pendiente", de: m[2] ? VERBOS[m[2]].de : [] }; if (m[1]) o.recomendado = x.join(", "); }
    else m = null;
    if (m) quitar(m[0].length);
    else if (!saga && (v = verbo(l, k))) { if (/(?:^| )(?:retom|repre)/.test(k.slice(0, v.n))) o.nunca = true; quitar(v.n); if (v.en) o.piezas.push(v.en); if (v.rato && !circunstancia(v.rato, o)) o.comentarios.push(mayuscula(v.rato)); }
    if (!/[\p{L}\p{N}]/u.test(l) || (!v && !saga && (o.luego || (!apunta && !ALGO.test(k))))) return null;
    o.dicho = !!v || apunta;
    if (v) {
      o.de = v.de; o.deja = v.que === "deja";
      if (v.que === "platina" && v.estado === "terminado") o.piezas.push("100 %");
      if (!saga) delante(true);
      if (sinSaber() || LA_SAGA.test(k)) decirUnidad(v);
      x = l; sinUnidades(v);
      if (l !== x && sinSaber()) { decirUnidad(v); sinUnidades(v); }   /* «40 páginas del segundo de Harry Potter», «3 capítulos de la segunda temporada de Fargo» */
      /* «un documental en Netflix que se llama…», «un japonés que se llama…», «la serie Fargo», «el libro 1984» */
      if (!saga && (m = SE_LLAMA.exec(k))) { cosa = m[1] || ""; x = sinPuntos(l.slice(m[0].indexOf(m[2]), m[0].indexOf(m[2]) + m[2].length)); if (x && !circunstancia(x, o) && MR.opcionDe("cocinas", x)) o.piezas.push(x); quitar(m[0].length); }
      else if ((m = ES_COSA.exec(k)) && sinSaber()) { cosa = m[1]; quitar(m[0].length); }
      if (o.de[0] === "comer" || o.de[0] === "viajes") {
        /* «un ramen buenísimo en…» es lo que se ha pedido; «una semana en…» o «muy bien en…», un comentario; y el artículo de «en el bar Pepe» sobra */
        if (!v.lugar && (m = /^(?!(?:el|la|l|en|a|al) )(\S.*?) (?:en|a|al) (?=\S)/.exec(k)) && (/^un/.test(m[1]) || (o.de.length === 1 && /^\p{Ll}/u.test(l)))) {
          x = mayuscula(l.slice(0, m[1].length));
          if (o.de[0] === "comer" && !/^(?:muy|molt|bien|be|mal|genial|fatal|super|de) ?/.test(m[1])) o.pedido = x; else o.comentarios.push(x);
          quitar(m[0].length);
        }
        if ((m = /^(?:(?:en|a|al) )?(?:(?:el|la) )?(?:restaurante?) (?=\S)|^(?:en|a|al) (?:(?:el|la) (?=\p{Ll}))?(?=\S)|^(?:el|la) (?=\p{Ll}|(?:Bar|Caf[eé]|Tabern|Tavern|Pizzer))/u.exec(l))) quitar(m[0].length);
      }
    } else if (!saga && (m = ES_COSA.exec(k)) && atrevido) { cosa = m[1]; quitar(m[0].length); algo = true; }
    cosa = saga ? saga.c : cosa && COSAS.find(function (x) { return x[1].split("|").indexOf(cosa) >= 0; })[0];

    /* Lo que va detrás, de atrás hacia delante, mientras se entienda */
    for (var seguir = true; seguir && !conocido(l);) {
      var ps = l.split(" ");
      seguir = false;
      for (i = Math.min(10, ps.length - 1); i > 0 && !seguir; i--) {
        if (/[\p{L}\p{N}]/u.test(ps[0]) && (v || apunta || atrevido || /[,;.:!?…]$/.test(ps[ps.length - i - 1])) && (o.antes = ps.slice(0, -i).join(" "), entender(ps.slice(-i).join(" "), o))) { l = ps.slice(0, -i).join(" ").replace(/[\s,;:]+$|\s+(?:y|i)$/g, ""); seguir = algo = o.dicho = true; }
      }
    }
    if (!v && !algo && !apunta) return null;
    /* «He jugado 3 horas a Elden Ring» no es haberlo acabado (y ese día es el de la partida); «Jugué 120 horas a Skyrim», sí */
    if (o.suma && !v) v = { estado: "en_curso", de: [] };
    else if (o.va || (!v && (o.lleva || o.quedan))) v = { estado: "en_curso", de: v ? v.de : o.lleva ? ["videojuegos"] : [] };
    else if (o.suma && o.suma.u === "hora" && v.que === "hecho" && v.estado === "terminado" && o.nota === null && !o.veredicto && (!v.pasado || o.cuando || o.suma.mas)) { v.estado = "en_curso"; o.nunca = true; }
    if (o.suma) { if (v.estado !== "en_curso") o.suma = null; else if (o.cuando) o.suma.mas = true; }
    l = suTitulo(l);
    /* …y lo que se opina, detrás de un título conocido o que se nota que lo es */
    for (ps = l.split(" "), i = ps.length - 1; i > 0 && !conocido(l); i--) {
      var suyo = ps.slice(0, i).join(" "), resto = ps.slice(i).join(" "), corte = /[,;.:]$/.test(suyo), opina = OPINA.test(llana(resto));
      if (atrevido ? conocido(suyo) && (opina || (corte && !/^\p{Lu}/u.test(resto))) : v && ((corte && opina && o.de[0] === "comer") || /^(?:porque|perque) /.test(llana(resto)))) { l = sinPuntos(suyo); o.comentarios.push(mayuscula(resto.replace(/^(?:y|i|pero|però)\s+/i, ""))); }
    }
    if (saga) titulos = saga.titulos;
    else if (!conocido(l) && !/^(?:comer|viajes)$/.test(o.de[0])) titulos = sueltos();
    if (atrevido && !conocido(l) && !titulos) return null;
    if (v && v.vuelve && (titulos || LUGAR.test(llana(l)) || MR.nombrePais(l) || !sabe(l).some(function (c) { return !MR.sonSitios(c) && c !== "peliculas"; }))) return null;
    /* («Vi», «Ver», «Terminado», «Hoy»: solo si lo de detrás es un título de eso, o si hay algo más que lo diga) */
    if (!cosa && ((v && v.flojo && !(algo && v.estado !== "pendiente") && !antes && !sabe(l).some(function (c) { return !v.de.length || v.de.indexOf(c) >= 0; }) && !(v.de[0] === "viajes" && MR.nombrePais(l))) || (!v && antes && !conocido(l)))) return null;
    /* «Empecé Dark y la he dejado»: vale lo último */
    if (o.verbo) v = { estado: o.verbo.estado, de: o.verbo.de.length ? o.verbo.de : v ? v.de : [] };
    else if (!v && o.medias) v = { estado: "en_curso", de: [] };
    if (v) o.de = v.de;
    /* de qué es, si lo que se hace vale para dos cosas: «probar» un juego o un restaurante, «ir a» un sitio de comer o de viaje */
    if (o.de[1] && (o.de[0] === "comer" || o.de[0] === "viajes")) o.de = o.de[1] === "videojuegos" && sabe(l).indexOf("videojuegos") >= 0 ? ["videojuegos"] : o.de[0] === "comer" || o.deSitio(l) ? ["comer"] : o.de;
    /* el autor: «1984 de George Orwell» */
    if (!conocido(l) && (m = /^(.+) (?:de|del|d['’]) ?(\p{Lu}[\p{L}'’.-]*(?: \p{Lu}[\p{L}'’.-]*){0,3})$/u.exec(l)) && (o.de[0] === "libros" || / /.test(m[2])) && sabe(m[1]).indexOf("libros") >= 0) { l = m[1]; o.piezas.push(m[2]); }
    /* (dictado, todo va en minúsculas) */
    function suNombre(x) { return (!saga && conocido(x) && (x === x.toLowerCase() || x === x.toUpperCase()) && MR.sugerencias.seLlama(x)) || x; }
    l = suNombre(l);
    /* una película no se queda en curso: «Estoy viendo Oppenheimer» es verla hoy, y «He empezado Oppenheimer», tenerla pendiente */
    if (v && v.estado === "en_curso" && !o.piezas.length && (cosa ? cosa === "peliculas" : sabe(l).indexOf("peliculas") >= 0 && sabe(l).every(function (c) { return c === "peliculas" || (o.de.length && o.de.indexOf(c) < 0) || !MR.escritoAqui(c, l); }))) {
      cosa = "peliculas"; o.nunca = false;
      if (v.que === "hecho") { v = Object.assign({}, v, { estado: "terminado" }); o.cuando = o.cuando || [hoy, hoy]; } else { v = Object.assign({}, v, { estado: "pendiente" }); o.cuando = null; o.comentarios.unshift(MR.t("A medias")); }
    }
    /* «3 capítulos de la segunda»: el capítulo y la temporada se han dicho por separado */
    if ((i = o.piezas.findIndex(function (y) { return /^T\d+$/.test(y); })) >= 0 && (m = o.piezas.findIndex(function (y) { return /^cap\. \d+$/.test(y); })) >= 0) { o.piezas[i] += " E" + o.piezas[m].slice(5); o.piezas.splice(m, 1); }
    var estado = v ? v.estado : o.recomendado ? "pendiente" : o.veredicto || o.nota !== null || o.cuando || o.ya ? "terminado" : apunta ? "pendiente" : "", piezas = o.piezas.join(" "), enMarcha = estado === "en_curso" || estado === "al_dia";
    var caben = /T\d|temporadas/.test(piezas) ? ["series"] : /pág\./.test(piezas) ? ["libros", "manga", "manhwa"] : o.de.length ? o.de : /cap\.|tomo/.test(piezas) && sabe(l).indexOf("videojuegos") < 0 ? ["series", "libros", "manga", "manhwa"] : enMarcha ? ["series", "libros", "manga", "manhwa", "videojuegos"] : [];
    if (estado === "pendiente" && o.dia && CON_FECHA.test(llana(o.dia))) o.comentarios.push(mayuscula(o.dia));
    return { titulos: (titulos || [l]).map(suNombre), piezas: o.piezas, estado: estado, categoria: cosa || "", caben: caben.length ? caben.filter(function (c) { return !enMarcha || c !== "peliculas"; }) : null, cuando: o.nunca ? null : o.cuando || null, sinFecha: !!o.nunca || (enMarcha && !o.cuando && o.piezas.length > 0), con: o.con,
      supuesto: estado === "terminado" && !(v && v.que) && !o.verbo && !o.cuando && !o.ya,
      veredicto: o.nota === null ? o.veredicto || "" : "", recomendado: o.recomendado || "", pedido: o.pedido || "", gasto: o.gasto || 0, costo: o.costo || "", suma: o.suma || null, quedan: o.quedan || null, sinUnidad: !!o.sinUnidad, opinion: o.comentarios.join(". ") };
  }
  /* texto: una línea. sabe(título): de qué es, si se conoce ([categoría…]). hoy: el día en que se dijo.
     → null si no es una frase, o { titulos: de lo que habla (casi siempre, uno), piezas: lo que se entiende como en una lista («HBO Max»,
     «9/10»), y lo que dice ella: estado, categoria (si la nombra), caben (de qué puede ser por lo que se ha hecho), cuando (sinFecha: ese día
     no se sabe, «el otro día»), con, veredicto, recomendado, pedido, gasto (costo: sus palabras), opinion, supuesto: solo ha dicho qué le parece,
     no que lo haya terminado («Dune, un 9»), suma: lo avanzado, si se dice así («dos capítulos más», { n, u: como en MR.UNIDADES, mas: si es
     seguro que es de más }), quedan: lo que falta («me quedan 50 páginas», { n, u, dicho: esas palabras, que también van en la opinión }),
     sinUnidad: el número no decía de qué era («voy por el 6»), y puede ser un capítulo o un tomo } */
  MR.frase = function (texto, sabe, hoy) {
    var l = String(texto || "").normalize("NFC").replace(/\s+/g, " ").replace(/^[\s¡¿]+|\s+$/g, "").replace(/^est(?:oy|ic|amos|em) a (?=\S+ \S+ d(?:e |['’])(?:acabar|terminar))/i, "Me quedan ");
    if (l.length > 300 || llana(l).length !== l.length || !/ /.test(l) || sabe(l).length) return null;
    return leer(l, sabe, hoy || MR.hoy(), true) || leer(l, sabe, hoy || MR.hoy(), false);
  };
})();
