/* Las sagas más conocidas, en orden. Nadie dice «Dune: Parte Dos» ni «Harry Potter y el prisionero de Azkaban», sino «Dune 2», «la segunda
   de Dune» o «el tercero de Harry Potter»: aquí se sabe cuál es.
   Cada línea, una saga: sus nombres («Expediente Warren=The Conjuring») y sus títulos, del primero al último (con «~», otra manera de
   llamarlo; vacío, si ese número no se sabe). Si los títulos son el nombre y el número, basta con el último: «Toy Story 5», «Rocky V».
   Delante, «*» si están todos los que han salido (diciembre de 2026), para saber cuál es «la última»; y «#» si solo se sabe por el número:
   «Star Wars 5» es el episodio V, pero «la segunda de Star Wars» pueden ser dos. */
(function () {
  "use strict";
  var MR = window.MR, S = {
    peliculas: `*Harry Potter|Harry Potter y la piedra filosofal|Harry Potter y la cámara secreta|Harry Potter y el prisionero de Azkaban|Harry Potter y el cáliz de fuego|Harry Potter y la Orden del Fénix|Harry Potter y el misterio del príncipe|Harry Potter y las Reliquias de la Muerte - Parte 1|Harry Potter y las Reliquias de la Muerte - Parte 2
*El señor de los anillos=El senyor dels anells=The Lord of the Rings|El señor de los anillos: La comunidad del anillo|El señor de los anillos: Las dos torres|El señor de los anillos: El retorno del rey
*El hobbit|El hobbit: Un viaje inesperado|El hobbit: La desolación de Smaug|El hobbit: La batalla de los cinco ejércitos
#Star Wars=La guerra de las galaxias=La guerra de les galàxies|Star Wars: Episodio I - La amenaza fantasma|Star Wars: Episodio II - El ataque de los clones|Star Wars: Episodio III - La venganza de los Sith|La guerra de las galaxias~Star Wars: Episodio IV - Una nueva esperanza|El Imperio contraataca~Star Wars: Episodio V - El Imperio contraataca|El retorno del Jedi~Star Wars: Episodio VI - El retorno del Jedi|Star Wars: El despertar de la Fuerza~Star Wars: Episodio VII - El despertar de la Fuerza|Star Wars: Los últimos Jedi~Star Wars: Episodio VIII - Los últimos Jedi|Star Wars: El ascenso de Skywalker~Star Wars: Episodio IX - El ascenso de Skywalker
*Dune|Dune|Dune: Parte Dos|Dune: Parte Tres
*Avatar|Avatar|Avatar: El sentido del agua|Avatar: Fuego y ceniza
*Matrix=The Matrix|Matrix|Matrix Reloaded|Matrix Revolutions|Matrix Resurrections
*Terminator|Terminator|Terminator 2: El juicio final|Terminator 3: La rebelión de las máquinas|Terminator Salvation|Terminator Génesis|Terminator: Destino oscuro
Alien|Alien, el octavo pasajero|Aliens: El regreso|Alien 3|Alien: Resurrección
*Indiana Jones|En busca del arca perdida|Indiana Jones y el templo maldito|Indiana Jones y la última cruzada|Indiana Jones y el reino de la calavera de cristal|Indiana Jones y el dial del destino
*Parque Jurásico=Jurassic Park|Parque Jurásico|El mundo perdido: Jurassic Park|Parque Jurásico III|Jurassic World|Jurassic World: El reino caído|Jurassic World: Dominion|Jurassic World: El renacer
*Jurassic World|Jurassic World|Jurassic World: El reino caído|Jurassic World: Dominion|Jurassic World: El renacer
*Piratas del Caribe=Pirates del Carib|Piratas del Caribe: La maldición de la Perla Negra|Piratas del Caribe: El cofre del hombre muerto|Piratas del Caribe: En el fin del mundo|Piratas del Caribe: En mareas misteriosas|Piratas del Caribe: La venganza de Salazar
*Los juegos del hambre=Els jocs de la fam|Los juegos del hambre|Los juegos del hambre: En llamas|Los juegos del hambre: Sinsajo - Parte 1|Los juegos del hambre: Sinsajo - Parte 2|Los juegos del hambre: Balada de pájaros cantores y serpientes|Los juegos del hambre: Amanecer en la cosecha
*Crepúsculo|Crepúsculo|La saga Crepúsculo: Luna nueva|La saga Crepúsculo: Eclipse|La saga Crepúsculo: Amanecer - Parte 1|La saga Crepúsculo: Amanecer - Parte 2
*Los Vengadores=Vengadores=Els Venjadors=Avengers|Los Vengadores|Vengadores: La era de Ultrón|Vengadores: Infinity War|Vengadores: Endgame|Vengadores: Doomsday
*Capitán América|Capitán América: El primer vengador|Capitán América: El soldado de invierno|Capitán América: Civil War|Capitán América: Brave New World
*Thor|Thor|Thor: El mundo oscuro|Thor: Ragnarok|Thor: Love and Thunder
Iron Man 3
Spider-Man 3
*Ant-Man|Ant-Man|Ant-Man y la Avispa|Ant-Man y la Avispa: Quantumanía
*Doctor Strange|Doctor Strange|Doctor Strange en el multiverso de la locura
*Black Panther|Black Panther|Black Panther: Wakanda Forever
*Guardianes de la galaxia|Guardianes de la galaxia|Guardianes de la galaxia Vol. 2|Guardianes de la galaxia Vol. 3
*Deadpool|Deadpool|Deadpool 2|Deadpool y Lobezno
*Venom|Venom|Venom: Habrá matanza|Venom: El último baile
X-Men|X-Men|X-Men 2|X-Men: La decisión final
Blade|Blade|Blade II|Blade: Trinity
*Joker|Joker|Joker: Folie à Deux
*Wonder Woman|Wonder Woman|Wonder Woman 1984
*Aquaman|Aquaman|Aquaman y el reino perdido
*Escuadrón Suicida|Escuadrón Suicida|El Escuadrón Suicida
*¡Shazam!|¡Shazam!|¡Shazam! La furia de los dioses
Spider-Man: Un nuevo universo=Spider-Verse|Spider-Man: Un nuevo universo|Spider-Man: Cruzando el Multiverso
*John Wick|John Wick|John Wick: Pacto de sangre|John Wick: Capítulo 3 - Parabellum|John Wick 4
*Misión: Imposible=Missió: Impossible=Mission: Impossible|Misión: Imposible|Misión: Imposible 2|Misión: Imposible III|Misión: Imposible - Protocolo fantasma|Misión: Imposible - Nación secreta|Misión: Imposible - Fallout|Misión: Imposible - Sentencia mortal - Parte 1|Misión: Imposible - Sentencia final
*A todo gas=Fast & Furious|A todo gas|A todo gas 2|A todo gas: Tokyo Race|Fast & Furious: Aún más rápido|Fast & Furious 5|Fast & Furious 6|Fast & Furious 7|Fast & Furious 8|Fast & Furious 9|Fast X
Mad Max|Mad Max|Mad Max 2: El guerrero de la carretera|Mad Max: Más allá de la cúpula del trueno|Mad Max: Furia en la carretera
*Blade Runner|Blade Runner|Blade Runner 2049
*Kill Bill|Kill Bill: Volumen 1|Kill Bill: Volumen 2
*Top Gun|Top Gun|Top Gun: Maverick
*Gladiator|Gladiator|Gladiator II
*Wicked|Wicked|Wicked: Parte II
*El padrino|El padrino|El padrino. Parte II|El padrino. Parte III
*Regreso al futuro|Regreso al futuro|Regreso al futuro II|Regreso al futuro III
*Puñales por la espalda=Knives Out|Puñales por la espalda|Puñales por la espalda: El misterio de Glass Onion|Puñales por la espalda: De entre los muertos
*Kingsman|Kingsman: Servicio secreto|Kingsman: El círculo de oro|The King's Man: La primera misión
Un lugar tranquilo 2
*El corredor del laberinto|El corredor del laberinto|El corredor del laberinto: Las pruebas|El corredor del laberinto: La cura mortal
*Divergente|Divergente|La serie Divergente: Insurgente|La serie Divergente: Leal
*Animales fantásticos|Animales fantásticos y dónde encontrarlos|Animales fantásticos: Los crímenes de Grindelwald|Animales fantásticos: Los secretos de Dumbledore
Las crónicas de Narnia=Narnia|Las crónicas de Narnia: El león, la bruja y el armario|Las crónicas de Narnia: El príncipe Caspian|Las crónicas de Narnia: La travesía del Viajero del Alba
*Percy Jackson|Percy Jackson y el ladrón del rayo|Percy Jackson y el mar de los monstruos
*Bourne=Jason Bourne=El caso Bourne|El caso Bourne|El mito de Bourne|El ultimátum de Bourne|El legado de Bourne|Jason Bourne
Rocky|Rocky|Rocky II|Rocky III|Rocky IV|Rocky V|Rocky Balboa
*Creed|Creed: La leyenda de Rocky|Creed II: La leyenda de Rocky|Creed III
*Rambo|Acorralado (Rambo)|Rambo: Acorralado - Parte II|Rambo III|John Rambo|Rambo: Last Blood
*Jungla de cristal=La jungla de cristal=Die Hard|Jungla de cristal|La jungla 2: Alerta roja|Jungla de cristal: La venganza|La jungla 4.0|La jungla: Un buen día para morir
Arma letal 4
Depredador 2
RoboCop 3
Superman III
*Superdetective en Hollywood|Superdetective en Hollywood|Superdetective en Hollywood II|Superdetective en Hollywood III|Superdetective en Hollywood: Axel F.
Karate Kid|Karate Kid, el momento de la verdad|Karate Kid II, la historia continúa|Karate Kid III, el desafío final
Gremlins|Gremlins|Gremlins 2: La nueva generación
Solo en casa|Solo en casa|Solo en casa 2: Perdido en Nueva York
Los mercenarios 3
*Venganza|Venganza|Venganza: Conexión Estambul|V3nganza
The Equalizer 3
*Ahora me ves 3
Tyler Rake 2
*La vieja guardia 2
*La momia|La momia|El regreso de la momia|La momia: La tumba del emperador dragón
Resident Evil|Resident Evil|Resident Evil 2: Apocalipsis|Resident Evil 3: Extinción|Resident Evil 4: Ultratumba|Resident Evil 5: Venganza|Resident Evil: El capítulo final
*Pacific Rim|Pacific Rim|Pacific Rim: Insurrección
*Expediente Warren=The Conjuring=El conjuro|Expediente Warren: The Conjuring|Expediente Warren: El caso Enfield|Expediente Warren: Obligado por el demonio|Expediente Warren: El último rito
*Annabelle|Annabelle|Annabelle: Creation|Annabelle vuelve a casa
*La monja II
*It|It|It: Capítulo 2
Insidious|Insidious|Insidious: Capítulo 2|Insidious: Capítulo 3|Insidious: La última llave|Insidious: La puerta roja
Scream|Scream|Scream 2|Scream 3|Scream 4||Scream VI|Scream 7
Saw VI
*Destino final|Destino final|Destino final 2|Destino final 3|El destino final|Destino final 5|Destino final: Lazos de sangre
Paranormal Activity 4
Terrifier 3
*Smile 2
*Black Phone 2
*[REC]|[REC]|[REC] 2|[REC] 3: Génesis|[REC] 4: Apocalipsis
Scary Movie 5
*Toy Story 5
Shrek|Shrek|Shrek 2|Shrek Tercero|Shrek, felices para siempre
*El gato con botas|El gato con botas|El gato con botas: El último deseo
Ice Age|Ice Age: La edad de hielo|Ice Age 2: El deshielo|Ice Age 3: El origen de los dinosaurios|Ice Age 4: La formación de los continentes|Ice Age: El gran cataclismo
*Madagascar|Madagascar|Madagascar 2|Madagascar 3: De marcha por Europa
*Kung Fu Panda 4
*Cómo entrenar a tu dragón 3
*Gru, mi villano favorito=Gru=Mi villano favorito|Gru, mi villano favorito|Gru 2: Mi villano favorito|Gru 3: Mi villano favorito|Gru 4: Mi villano favorito
Los Minions=Minions|Los Minions|Minions: El origen de Gru
*Hotel Transilvania|Hotel Transilvania|Hotel Transilvania 2|Hotel Transilvania 3: Unas vacaciones monstruosas|Hotel Transilvania: Transformanía
*Frozen|Frozen: El reino del hielo|Frozen II
*Cars 3
*Buscando a Nemo|Buscando a Nemo|Buscando a Dory
*Monstruos, S.A.|Monstruos, S.A.|Monstruos University
*¡Rompe Ralph!|¡Rompe Ralph!|Ralph rompe Internet
*Trolls|Trolls|Trolls 2: Gira mundial|Trolls 3: Todos juntos
*Los Croods|Los Croods: Una aventura prehistórica|Los Croods: Una nueva era
*El bebé jefazo|El bebé jefazo|El bebé jefazo: Negocios de familia
*Maléfica|Maléfica|Maléfica: Maestra del mal
Mary Poppins|Mary Poppins|El regreso de Mary Poppins
*Space Jam|Space Jam|Space Jam: Nuevas leyendas
*Sonic|Sonic: La película|Sonic 2: La película|Sonic 3: La película
*Tadeo Jones=Las aventuras de Tadeo Jones|Las aventuras de Tadeo Jones|Tadeo Jones 2: El secreto del rey Midas|Tadeo Jones 3: La tabla esmeralda
*Paddington|Paddington|Paddington 2|Paddington: Aventura en la selva
*Ocho apellidos vascos=Ocho apellidos|Ocho apellidos vascos|Ocho apellidos catalanes|Ocho apellidos marroquís
*Padre no hay más que uno|Padre no hay más que uno|Padre no hay más que uno 2: La llegada de la suegra|Padre no hay más que uno 3|Padre no hay más que uno 4: Campanas de boda|Padre no hay más que uno 5: Nido repleto
*Torrente|Torrente, el brazo tonto de la ley|Torrente 2: Misión en Marbella|Torrente 3: El protector|Torrente 4: Lethal Crisis|Torrente 5: Operación Eurovegas|Torrente presidente
*Campeones|Campeones|CampeoneX
*Cincuenta sombras de Grey=Cincuenta sombras|Cincuenta sombras de Grey|Cincuenta sombras más oscuras|Cincuenta sombras liberadas
*Tres metros sobre el cielo=A tres metros sobre el cielo|Tres metros sobre el cielo|Tengo ganas de ti
*Culpa mía|Culpa mía|Culpa tuya|Culpa nuestra
*A través de mi ventana|A través de mi ventana|A través del mar|A través de tu mirada
*After|After: Aquí empieza todo|After: En mil pedazos|After: Almas perdidas|After: Amor infinito|After: Aquí acaba todo
*A todos los chicos de los que me enamoré|A todos los chicos de los que me enamoré|A todos los chicos: P.D. Todavía te quiero|A todos los chicos: Para siempre
*Mi primer beso 3
*El diario de Bridget Jones=Bridget Jones|El diario de Bridget Jones|Bridget Jones: Sobreviviré|Bridget Jones' Baby|Bridget Jones: Loca por él
*Sexo en Nueva York 2
*Dando la nota|Dando la nota|Dando la nota: Aún más alto|Dando la nota 3
*High School Musical|High School Musical|High School Musical 2|High School Musical 3: Fin de curso
*Sherlock Holmes|Sherlock Holmes|Sherlock Holmes: Juego de sombras
Enola Holmes 2
*Noche en el museo|Noche en el museo|Noche en el museo 2|Noche en el museo: El secreto del faraón
*Men in Black|Men in Black: Hombres de negro|Men in Black II|Men in Black 3|Men in Black: International
#El planeta de los simios|El origen del planeta de los simios|El amanecer del planeta de los simios|La guerra del planeta de los simios|El reino del planeta de los simios
Transformers|Transformers|Transformers: La venganza de los caídos|Transformers: El lado oscuro de la Luna|Transformers: La era de la extinción|Transformers: El último caballero
*Cazafantasmas=Los cazafantasmas|Cazafantasmas|Cazafantasmas 2|Cazafantasmas: Más allá|Cazafantasmas: Imperio helado
*Dos policías rebeldes=Bad Boys|Dos policías rebeldes|Dos policías rebeldes II|Bad Boys for Life|Bad Boys: Ride or Die
*28 días después|28 días después|28 semanas después|28 años después|28 años después: El templo de los huesos
*Zombieland|Zombieland|Zombieland: Mata y remata
*Sicario|Sicario|Sicario: El día del soldado
*Bitelchús=Beetlejuice|Bitelchús|Bitelchús Bitelchús
*Resacón en Las Vegas=Resacón|Resacón en Las Vegas|Resacón 2: ¡Ahora en Tailandia!|R3sacón
*American Pie|American Pie|American Pie 2|American Pie: ¡Menuda boda!|American Pie: El reencuentro
*Mamma Mia!|Mamma Mia!|Mamma Mia! Una y otra vez
*Tron|Tron|Tron: Legacy|Tron: Ares
*El código Da Vinci|El código Da Vinci|Ángeles y demonios|Inferno
*Ocean's Eleven=Ocean's|Ocean's Eleven. Hagan juego|Ocean's Twelve|Ocean's Thirteen
Jumanji|Jumanji|Jumanji: Bienvenidos a la jungla|Jumanji: Siguiente nivel
*Trainspotting|Trainspotting|T2: Trainspotting
*Antes del amanecer|Antes del amanecer|Antes del atardecer|Antes del anochecer`,
    libros: `*Harry Potter|Harry Potter y la piedra filosofal|Harry Potter y la cámara secreta|Harry Potter y el prisionero de Azkaban|Harry Potter y el cáliz de fuego|Harry Potter y la Orden del Fénix|Harry Potter y el misterio del príncipe|Harry Potter y las Reliquias de la Muerte
*El señor de los anillos=El senyor dels anells|La comunidad del anillo|Las dos torres|El retorno del rey
*Juego de tronos=Canción de hielo y fuego=Joc de trons=Cançó de gel i foc|Juego de tronos|Choque de reyes|Tormenta de espadas|Festín de cuervos|Danza de dragones
*Los juegos del hambre=Els jocs de la fam|Los juegos del hambre|En llamas|Sinsajo|Balada de pájaros cantores y serpientes|Amanecer en la cosecha
Crepúsculo|Crepúsculo|Luna nueva|Eclipse|Amanecer
Divergente|Divergente|Insurgente|Leal
El corredor del laberinto|El corredor del laberinto|Las pruebas|La cura mortal
*El nombre del viento=Crónica del asesino de reyes=El nom del vent|El nombre del viento|El temor de un hombre sabio
*El imperio final=Nacidos de la bruma=Mistborn|El imperio final|El pozo de la ascensión|El héroe de las eras|Aleación de ley|Sombras de identidad|Brazales de duelo|El metal perdido
*El camino de los reyes=El archivo de las tormentas|El camino de los reyes|Palabras radiantes|Juramentada|El ritmo de la guerra|Viento y verdad
*Dune|Dune|El mesías de Dune|Hijos de Dune|Dios emperador de Dune|Herejes de Dune|Casa Capitular~Casa Capitular Dune
Fundación|Fundación|Fundación e Imperio|Segunda Fundación|Los límites de la Fundación|Fundación y Tierra
*El problema de los tres cuerpos=Los tres cuerpos|El problema de los tres cuerpos|El bosque oscuro|El fin de la muerte
The Witcher=Geralt de Rivia=La saga de Geralt de Rivia|El último deseo|La espada del destino|La sangre de los elfos|Tiempo de odio|Bautismo de fuego|La torre de la golondrina|La dama del lago|Estación de tormentas
Los hombres que no amaban a las mujeres=Millennium|Los hombres que no amaban a las mujeres|La chica que soñaba con una cerilla y un bidón de gasolina|La reina en el palacio de las corrientes de aire
Alas de sangre=Empíreo|Alas de sangre|Alas de hierro|Alas de ónix
Una corte de rosas y espinas|Una corte de rosas y espinas|Una corte de niebla y furia|Una corte de alas y ruina|Una corte de hielo y estrellas|Una corte de llamas plateadas
*Trono de cristal|Trono de cristal|Corona de medianoche|Heredera de fuego|Reina de sombras|Imperio de tormentas|Torre del alba|Reino de cenizas
La asistenta|La asistenta|El secreto de la asistenta|La asistenta te vigila
*Percy Jackson|El ladrón del rayo|El mar de los monstruos|La maldición del titán|La batalla del laberinto|El último héroe del Olimpo|El cáliz de los dioses|La ira de la diosa triple
*La materia oscura|Luces del norte|La daga|El catalejo lacado
*Memorias de Idhún|Memorias de Idhún: La resistencia|Memorias de Idhún: Tríada|Memorias de Idhún: Panteón
*El guardián invisible=La trilogía del Baztán=Baztán|El guardián invisible|Legado en los huesos|Ofrenda a la tormenta
El silencio de la ciudad blanca=La ciudad blanca|El silencio de la ciudad blanca|Los ritos del agua|Los señores del tiempo|El libro negro de las horas|El ángel de la ciudad
*Reina roja|Reina roja|Loba negra|Rey blanco
*Todo arde|Todo arde|Todo vuelve|Todo muere
*La sombra del viento=El cementerio de los libros olvidados=L'ombra del vent|La sombra del viento|El juego del ángel|El prisionero del cielo|El laberinto de los espíritus
*Los pilares de la Tierra=Els pilars de la terra|Los pilares de la Tierra|Un mundo sin fin|Una columna de fuego|Las tinieblas y el alba|La armadura de la luz
*La caída de los gigantes|La caída de los gigantes|El invierno del mundo|El umbral de la eternidad
*La amiga estupenda=L'amiga genial=Dos amigas|La amiga estupenda|Un mal nombre|Las deudas del cuerpo|La niña perdida
Eragon|Eragon|Eldest|Brisingr|Legado
*Robert Langdon|Ángeles y demonios|El código Da Vinci|El símbolo perdido|Inferno|Origen|El último secreto
*Cincuenta sombras de Grey=Cincuenta sombras|Cincuenta sombras de Grey|Cincuenta sombras más oscuras|Cincuenta sombras liberadas
*Culpa mía|Culpa mía|Culpa tuya|Culpa nuestra
El juego de Ender=Ender|El juego de Ender|La voz de los muertos|Ender el xenocida|Hijos de la mente
*Hyperion|Hyperion|La caída de Hyperion|Endymion|El ascenso de Endymion
*La rueda del tiempo|El ojo del mundo|La gran cacería|El dragón renacido|El ascenso de la Sombra|Los fuegos del cielo|El señor del caos|La corona de espadas|El camino de dagas|El corazón del invierno|Encrucijada en el crepúsculo|Cuchillo de sueños|La tormenta|Torres de medianoche|Un recuerdo de luz
La primera ley|La voz de las espadas|Antes de que los cuelguen|El último argumento de los reyes
La Torre Oscura|El pistolero|La llegada de los tres|Las tierras baldías|Mago y cristal|Lobos del Calla|Canción de Susannah|La Torre Oscura
Guía del autoestopista galáctico|Guía del autoestopista galáctico|El restaurante del fin del mundo|La vida, el universo y todo lo demás|Hasta luego, y gracias por el pescado|Informe sobre la Tierra: fundamentalmente inofensiva
El club del crimen de los jueves|El club del crimen de los jueves|El jueves siguiente|La bala que falló
*Seis de cuervos|Seis de cuervos|Reino de ladrones
*Sombra y hueso|Sombra y hueso|Asedio y tormenta|Ruina y ascenso
De sangre y cenizas|De sangre y cenizas|Un reino de carne y fuego|Una corona de huesos dorados|La guerra de las dos reinas
*El príncipe cruel|El príncipe cruel|El rey malvado|La reina de nada
Cazadores de sombras|Ciudad de hueso|Ciudad de ceniza|Ciudad de cristal|Ciudad de los ángeles caídos|Ciudad de las almas perdidas|Ciudad del fuego celestial
Los Bridgerton=Bridgerton|El duque y yo|El vizconde que me amó|Te doy mi corazón|Seduciendo a Mr. Bridgerton|A Sir Phillip, con amor|El corazón de una Bridgerton|Por un beso|Buscando esposa
Outlander=Forastera|Forastera|Atrapada en el tiempo|Viajera|Tambores de otoño|La cruz ardiente|Viento y ceniza|Ecos del pasado|Escrito con la sangre de mi corazón
*Blackwater|Blackwater I: La riada|Blackwater II: El dique|Blackwater III: La casa|Blackwater IV: La guerra|Blackwater V: La fortuna|Blackwater VI: Lluvia
Twisted|Twisted Love|Twisted Games|Twisted Hate|Twisted Lies
La novia gitana|La novia gitana|La red púrpura|La nena|Las madres|El clan
*Africanus|Africanus: El hijo del cónsul~Africanus|Las legiones malditas|La traición de Roma
Roma soy yo|Roma soy yo|Maldita Roma|Los tres mundos
*Yo, Julia|Yo, Julia|Y Julia retó a los dioses
*La chica de nieve|La chica de nieve|El juego del alma
*El día que se perdió la cordura|El día que se perdió la cordura|El día que se perdió el amor
*En los zapatos de Valeria=Valeria|En los zapatos de Valeria|Valeria en el espejo|Valeria en blanco y negro|Valeria al desnudo
*Dímelo bajito|Dímelo bajito|Dímelo en secreto|Dímelo con besos
*Romper el círculo|Romper el círculo|Volver a empezar
*La guerra de la amapola|La guerra de la amapola|La república del dragón|El dios en llamas
*El médico|El médico|Chamán|La doctora Cole
*El psicoanalista|El psicoanalista|Jaque al psicoanalista|Jaque mate al psicoanalista
*Ready Player One|Ready Player One|Ready Player Two`,
    videojuegos: `*The Witcher|The Witcher|The Witcher 2: Assassins of Kings|The Witcher 3: Wild Hunt
*Red Dead Redemption=Red Dead|Red Dead Redemption|Red Dead Redemption 2
*The Last of Us|The Last of Us~The Last of Us Part I|The Last of Us Part II
*Grand Theft Auto=GTA|Grand Theft Auto|Grand Theft Auto 2|Grand Theft Auto III|Grand Theft Auto IV|Grand Theft Auto V|Grand Theft Auto VI
The Elder Scrolls|The Elder Scrolls: Arena|The Elder Scrolls II: Daggerfall|The Elder Scrolls III: Morrowind|The Elder Scrolls IV: Oblivion|The Elder Scrolls V: Skyrim
*Uncharted|Uncharted: El tesoro de Drake|Uncharted 2: El reino de los ladrones|Uncharted 3: La traición de Drake|Uncharted 4: El desenlace del ladrón
*Horizon Zero Dawn=Horizon|Horizon Zero Dawn|Horizon Forbidden West
*Ori and the Blind Forest=Ori|Ori and the Blind Forest|Ori and the Will of the Wisps
*Hollow Knight|Hollow Knight|Hollow Knight: Silksong
*Ghost of Tsushima|Ghost of Tsushima|Ghost of Yōtei
*Breath of the Wild|The Legend of Zelda: Breath of the Wild|The Legend of Zelda: Tears of the Kingdom
*God of War|God of War|God of War II|God of War III||God of War Ragnarök
*Star Wars Jedi|Star Wars Jedi: Fallen Order|Star Wars Jedi: Survivor
*Spider-Man=Marvel's Spider-Man|Marvel's Spider-Man|Marvel's Spider-Man 2
Batman: Arkham|Batman: Arkham Asylum|Batman: Arkham City|Batman: Arkham Knight
*Resident Evil|Resident Evil|Resident Evil 2|Resident Evil 3: Nemesis|Resident Evil 4|Resident Evil 5|Resident Evil 6|Resident Evil 7: Biohazard|Resident Evil Village|Resident Evil Requiem
Metal Gear Solid|Metal Gear Solid|Metal Gear Solid 2: Sons of Liberty|Metal Gear Solid 3: Snake Eater|Metal Gear Solid 4: Guns of the Patriots|Metal Gear Solid V: The Phantom Pain
Silent Hill|Silent Hill|Silent Hill 2|Silent Hill 3|Silent Hill 4: The Room
Final Fantasy XVI
Dark Souls III
Kingdom Hearts III
Dragon Age|Dragon Age: Origins|Dragon Age II|Dragon Age: Inquisition|Dragon Age: The Veilguard
Mass Effect 3
*BioShock|BioShock|BioShock 2|BioShock Infinite
Halo|Halo: Combat Evolved|Halo 2|Halo 3|Halo 4|Halo 5: Guardians|Halo Infinite
Gears of War|Gears of War|Gears of War 2|Gears of War 3|Gears of War 4|Gears 5
Assassin's Creed|Assassin's Creed|Assassin's Creed II|Assassin's Creed III|Assassin's Creed IV: Black Flag
Far Cry 6
Fallout 4
Borderlands 4
Diablo IV
Devil May Cry 5
*Metro 2033=Metro|Metro 2033|Metro: Last Light|Metro Exodus
Mafia III
Watch Dogs|Watch Dogs|Watch Dogs 2|Watch Dogs: Legion
Crash Bandicoot|Crash Bandicoot|Crash Bandicoot 2: Cortex Strikes Back|Crash Bandicoot 3: Warped|Crash Bandicoot 4: It's About Time
Monkey Island|The Secret of Monkey Island|Monkey Island 2: LeChuck's Revenge|The Curse of Monkey Island
El profesor Layton=Profesor Layton|El profesor Layton y la villa misteriosa|El profesor Layton y la caja de Pandora|El profesor Layton y el futuro perdido
Ni no Kuni|Ni no Kuni: La ira de la Bruja Blanca|Ni no Kuni II: El renacer de un reino
Little Nightmares III
Life is Strange 2
Luigi's Mansion 3
Splatoon 3
Pikmin 4
Bayonetta 3
Xenoblade Chronicles 3
Octopath Traveler II
Forza Horizon 6
Gran Turismo 7
Age of Empires IV
Cities: Skylines II
Plants vs. Zombies 2
Dragon's Dogma 2`
  };
  var ROMANOS = " I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI".split(" "), hechas = {};
  /* → [{ nombres, titulos: [[el suyo, y otras maneras de llamarlo]…] (vacío si no se sabe), todos, numero }] */
  MR.sagas = function (categoria) {
    return hechas[categoria] || (hechas[categoria] = (S[categoria] || "").split("\n").filter(Boolean).map(function (l) {
      var signo = /^[*#]/.test(l) ? l[0] : "", ps = l.slice(signo.length).split("|"), m = !ps[1] && /^(.+) (?:(\d+)|([IVX]+))$/.exec(ps[0]), t = ps.slice(1);
      if (m) for (var i = 1, n = m[2] ? +m[2] : ROMANOS.indexOf(m[3]); i <= n; i++) t.push(m[1] + (i < 2 ? "" : " " + (m[2] ? i : ROMANOS[i])));
      return { nombres: (m ? m[1] : ps[0]).split("="), titulos: t.map(function (x) { return x ? x.split("~") : []; }), todos: signo === "*", numero: signo === "#" };
    }));
  };
})();
