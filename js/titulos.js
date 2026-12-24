/* Películas y libros muy conocidos que en España se llaman de otra manera que en inglés, que es como los dan Letterboxd y
   Goodreads. Películas: «inglés|año|castellano»; libros: «inglés|apellido|castellano». Lo que no está se queda como viene. */
(function () {
  "use strict";
  var P = `12 Angry Men|1957|12 hombres sin piedad
2001: A Space Odyssey|1968|2001: Una odisea del espacio
A Beautiful Mind|2001|Una mente maravillosa
A Bug's Life|1998|Bichos, una aventura en miniatura
A Clockwork Orange|1971|La naranja mecánica
A Quiet Place|2018|Un lugar tranquilo
All About My Mother|1999|Todo sobre mi madre
Alien|1979|Alien, el octavo pasajero
Anatomy of a Fall|2023|Anatomía de una caída
Arrival|2016|La llegada
Avengers: Endgame|2019|Vengadores: Endgame
Avengers: Infinity War|2018|Vengadores: Infinity War
Avengers: Age of Ultron|2015|Vengadores: La era de Ultrón
The Avengers|2012|Los Vengadores
Back to the Future|1985|Regreso al futuro
Back to the Future Part II|1989|Regreso al futuro II
Back to the Future Part III|1990|Regreso al futuro III
Beauty and the Beast|1991|La bella y la bestia
Before Sunrise|1995|Antes del amanecer
Before Sunset|2004|Antes del atardecer
Before Midnight|2013|Antes del anochecer
Black Swan|2010|Cisne negro
Brave|2012|Brave (Indomable)
Bridge to Terabithia|2007|Un puente hacia Terabithia
Bridesmaids|2011|La boda de mi mejor amiga
Captain America: Civil War|2016|Capitán América: Civil War
Captain America: The First Avenger|2011|Capitán América: El primer vengador
Captain America: The Winter Soldier|2014|Capitán América: El soldado de invierno
Catch Me If You Can|2002|Atrápame si puedes
Charlie and the Chocolate Factory|2005|Charlie y la fábrica de chocolate
Children of Men|2006|Hijos de los hombres
City Lights|1931|Luces de la ciudad
City of God|2002|Ciudad de Dios
Close Encounters of the Third Kind|1977|Encuentros en la tercera fase
Corpse Bride|2005|La novia cadáver
Dangerous Liaisons|1988|Las amistades peligrosas
Dead Poets Society|1989|El club de los poetas muertos
Despicable Me|2010|Gru, mi villano favorito
Die Hard|1988|Jungla de cristal
Dirty Harry|1971|Harry el sucio
Don't Look Up|2021|No mires arriba
Dr. Strangelove or: How I Learned to Stop Worrying and Love the Bomb|1964|¿Teléfono rojo? Volamos hacia Moscú
Dune: Part Two|2024|Dune: Parte Dos
Eastern Promises|2007|Promesas del Este
Edge of Tomorrow|2014|Al filo del mañana
Edward Scissorhands|1990|Eduardo Manostijeras
Eternal Sunshine of the Spotless Mind|2004|¡Olvídate de mí!
Everything Everywhere All at Once|2022|Todo a la vez en todas partes
Face/Off|1997|Cara a cara
Fantastic Mr. Fox|2009|Fantástico Sr. Fox
Fight Club|1999|El club de la lucha
Finding Dory|2016|Buscando a Dory
Finding Nemo|2003|Buscando a Nemo
Flow|2024|Flow, un mundo que salvar
Frozen|2013|Frozen: El reino del hielo
Full Metal Jacket|1987|La chaqueta metálica
Get Out|2017|Déjame salir
Ghostbusters|1984|Cazafantasmas
Girl, Interrupted|1999|Inocencia interrumpida
Gone Girl|2014|Perdida
Gone with the Wind|1939|Lo que el viento se llevó
Good Will Hunting|1997|El indomable Will Hunting
GoodFellas|1990|Uno de los nuestros
Grave of the Fireflies|1988|La tumba de las luciérnagas
Groundhog Day|1993|Atrapado en el tiempo
Guardians of the Galaxy|2014|Guardianes de la galaxia
Hacksaw Ridge|2016|Hasta el último hombre
Harry Potter and the Philosopher's Stone|2001|Harry Potter y la piedra filosofal
Harry Potter and the Sorcerer's Stone|2001|Harry Potter y la piedra filosofal
Harry Potter and the Chamber of Secrets|2002|Harry Potter y la cámara secreta
Harry Potter and the Prisoner of Azkaban|2004|Harry Potter y el prisionero de Azkaban
Harry Potter and the Goblet of Fire|2005|Harry Potter y el cáliz de fuego
Harry Potter and the Order of the Phoenix|2007|Harry Potter y la Orden del Fénix
Harry Potter and the Half-Blood Prince|2009|Harry Potter y el misterio del príncipe
Harry Potter and the Deathly Hallows: Part 1|2010|Harry Potter y las Reliquias de la Muerte - Parte 1
Harry Potter and the Deathly Hallows: Part 2|2011|Harry Potter y las Reliquias de la Muerte - Parte 2
High Noon|1952|Solo ante el peligro
Hidden Figures|2016|Figuras ocultas
Home Alone|1990|Solo en casa
Honey, I Shrunk the Kids|1989|Cariño, he encogido a los niños
Horrible Bosses|2011|Cómo acabar con tu jefe
Hot Fuzz|2007|Arma fatal
How to Train Your Dragon|2010|Cómo entrenar a tu dragón
How to Train Your Dragon|2025|Cómo entrenar a tu dragón
Howl's Moving Castle|2004|El castillo ambulante
I'm Still Here|2024|Aún estoy aquí
Inception|2010|Origen
Indiana Jones and the Last Crusade|1989|Indiana Jones y la última cruzada
Indiana Jones and the Temple of Doom|1984|Indiana Jones y el templo maldito
Inglourious Basterds|2009|Malditos bastardos
Inside Out|2015|Del revés (Inside Out)
Inside Out 2|2024|Del revés 2 (Inside Out 2)
Interview with the Vampire|1994|Entrevista con el vampiro
Into the Wild|2007|Hacia rutas salvajes
It's a Wonderful Life|1946|¡Qué bello es vivir!
Jaws|1975|Tiburón
Jurassic Park|1993|Parque Jurásico
Kiki's Delivery Service|1989|Nicky, la aprendiz de bruja
Knives Out|2019|Puñales por la espalda
Glass Onion|2022|Puñales por la espalda: El misterio de Glass Onion
Kung Fu Hustle|2004|Kung Fu Sion
La La Land|2016|La ciudad de las estrellas (La La Land)
Léon: The Professional|1994|El profesional (Léon)
Lady and the Tramp|1955|La dama y el vagabundo
Lethal Weapon|1987|Arma letal
Life Is Beautiful|1997|La vida es bella
Life of Pi|2012|La vida de Pi
Little Miss Sunshine|2006|Pequeña Miss Sunshine
Little Women|2019|Mujercitas
Mad Max: Fury Road|2015|Mad Max: Furia en la carretera
Manchester by the Sea|2016|Manchester frente al mar
Marriage Story|2019|Historia de un matrimonio
Mean Girls|2004|Chicas malas
Meet the Parents|2000|Los padres de ella
Moana|2016|Vaiana
Moana 2|2024|Vaiana 2
Modern Times|1936|Tiempos modernos
Monsters, Inc.|2001|Monstruos, S.A.
Monsters University|2013|Monstruos University
Monty Python and the Holy Grail|1975|Los caballeros de la mesa cuadrada
Monty Python's Life of Brian|1979|La vida de Brian
Life of Brian|1979|La vida de Brian
Mrs. Doubtfire|1993|Señora Doubtfire, papá de por vida
My Neighbor Totoro|1988|Mi vecino Totoro
My Neighbour Totoro|1988|Mi vecino Totoro
No Country for Old Men|2007|No es país para viejos
North by Northwest|1959|Con la muerte en los talones
Not One Less|1999|Ni uno menos
Now You See Me|2013|Ahora me ves...
Ocean's Eleven|2001|Ocean's Eleven. Hagan juego
Once Upon a Time in America|1984|Érase una vez en América
Once Upon a Time in the West|1968|Hasta que llegó su hora
Once Upon a Time… in Hollywood|2019|Érase una vez en... Hollywood
Once Upon a Time in Hollywood|2019|Érase una vez en... Hollywood
One Battle After Another|2025|Una batalla tras otra
One Flew Over the Cuckoo's Nest|1975|Alguien voló sobre el nido del cuco
Ordinary People|1980|Gente corriente
Pain and Glory|2019|Dolor y gloria
Pan's Labyrinth|2006|El laberinto del fauno
Paper Moon|1973|Luna de papel
Parasite|2019|Parásitos
Past Lives|2023|Vidas pasadas
Paths of Glory|1957|Senderos de gloria
Pirates of the Caribbean: The Curse of the Black Pearl|2003|Piratas del Caribe: La maldición de la Perla Negra
Pirates of the Caribbean: Dead Man's Chest|2006|Piratas del Caribe: El cofre del hombre muerto
Pirates of the Caribbean: At World's End|2007|Piratas del Caribe: En el fin del mundo
Planet of the Apes|1968|El planeta de los simios
Poor Things|2023|Pobres criaturas
Portrait of a Lady on Fire|2019|Retrato de una mujer en llamas
Pride & Prejudice|2005|Orgullo y prejuicio
Princess Mononoke|1997|La princesa Mononoke
Prisoners|2013|Prisioneros
Promising Young Woman|2020|Una joven prometedora
Puss in Boots: The Last Wish|2022|El gato con botas: El último deseo
Raging Bull|1980|Toro salvaje
Raiders of the Lost Ark|1981|En busca del arca perdida
Rear Window|1954|La ventana indiscreta
Requiem for a Dream|2000|Réquiem por un sueño
Rise of the Planet of the Apes|2011|El origen del planeta de los simios
Dawn of the Planet of the Apes|2014|El amanecer del planeta de los simios
War for the Planet of the Apes|2017|La guerra del planeta de los simios
Rogue One: A Star Wars Story|2016|Rogue One: Una historia de Star Wars
Room|2015|La habitación
Rosemary's Baby|1968|La semilla del diablo
Saving Private Ryan|1998|Salvar al soldado Ryan
Scarface|1983|El precio del poder
Scent of a Woman|1992|Esencia de mujer
Schindler's List|1993|La lista de Schindler
Sense and Sensibility|1995|Sentido y sensibilidad
Seven Samurai|1954|Los siete samuráis
Shaun of the Dead|2004|Zombies Party (Una noche... de muerte)
Silver Linings Playbook|2012|El lado bueno de las cosas
Singin' in the Rain|1952|Cantando bajo la lluvia
Sinners|2025|Los pecadores
Sleeping Beauty|1959|La bella durmiente
Snow White and the Seven Dwarfs|1937|Blancanieves y los siete enanitos
Society of the Snow|2023|La sociedad de la nieve
Some Like It Hot|1959|Con faldas y a lo loco
Spider-Man: Across the Spider-Verse|2023|Spider-Man: Cruzando el Multiverso
Spider-Man: Into the Spider-Verse|2018|Spider-Man: Un nuevo universo
Spider-Man: Far from Home|2019|Spider-Man: Lejos de casa
Spirited Away|2001|El viaje de Chihiro
Star Wars|1977|La guerra de las galaxias
The Empire Strikes Back|1980|El Imperio contraataca
Return of the Jedi|1983|El retorno del Jedi
Star Wars: Episode I – The Phantom Menace|1999|Star Wars: Episodio I - La amenaza fantasma
Star Wars: Episode II – Attack of the Clones|2002|Star Wars: Episodio II - El ataque de los clones
Star Wars: Episode III – Revenge of the Sith|2005|Star Wars: Episodio III - La venganza de los Sith
Star Wars: The Force Awakens|2015|Star Wars: El despertar de la Fuerza
Star Wars: The Last Jedi|2017|Star Wars: Los últimos Jedi
Star Wars: The Rise of Skywalker|2019|Star Wars: El ascenso de Skywalker
Superbad|2007|Supersalidos
Talk to Her|2002|Hable con ella
Tangled|2010|Enredados
Terminator 2: Judgment Day|1991|Terminator 2: El juicio final
The Apartment|1960|El apartamento
The Aristocats|1970|Los aristogatos
The Banshees of Inisherin|2022|Almas en pena de Inisherin
The Big Lebowski|1998|El gran Lebowski
The Big Short|2015|La gran apuesta
The Birds|1963|Los pájaros
The Boy and the Heron|2023|El chico y la garza
The Boy in the Striped Pajamas|2008|El niño con el pijama de rayas
The Bridge on the River Kwai|1957|El puente sobre el río Kwai
The Butterfly Effect|2004|El efecto mariposa
The Conjuring|2013|Expediente Warren: The Conjuring
The Curious Case of Benjamin Button|2008|El curioso caso de Benjamin Button
The Dark Knight|2008|El caballero oscuro
The Dark Knight Rises|2012|El caballero oscuro: La leyenda renace
The Deer Hunter|1978|El cazador
The Departed|2006|Infiltrados
The Devil Wears Prada|2006|El diablo viste de Prada
The Emperor's New Groove|2000|El emperador y sus locuras
The Exorcist|1973|El exorcista
The Father|2020|El padre
The Fifth Element|1997|El quinto elemento
The Godfather|1972|El padrino
The Godfather Part II|1974|El padrino. Parte II
The Godfather Part III|1990|El padrino. Parte III
The Good, the Bad and the Ugly|1966|El bueno, el feo y el malo
The Graduate|1967|El graduado
The Grand Budapest Hotel|2014|El gran hotel Budapest
The Great Dictator|1940|El gran dictador
The Great Gatsby|2013|El gran Gatsby
The Green Mile|1999|La milla verde
The Handmaiden|2016|La doncella
The Hangover|2009|Resacón en Las Vegas
The Hateful Eight|2015|Los odiosos ocho
The Hobbit: An Unexpected Journey|2012|El hobbit: Un viaje inesperado
The Hobbit: The Desolation of Smaug|2013|El hobbit: La desolación de Smaug
The Hobbit: The Battle of the Five Armies|2014|El hobbit: La batalla de los cinco ejércitos
The Holdovers|2023|Los que se quedan
The Hunchback of Notre Dame|1996|El jorobado de Notre Dame
The Hunger Games|2012|Los juegos del hambre
The Hunger Games: Catching Fire|2013|Los juegos del hambre: En llamas
The Hunt|2012|La caza
The Imitation Game|2014|The Imitation Game (Descifrando Enigma)
The Incredibles|2004|Los increíbles
Incredibles 2|2018|Los increíbles 2
The Intouchables|2011|Intocable
The Iron Giant|1999|El gigante de hierro
The Irishman|2019|El irlandés
The Jungle Book|1967|El libro de la selva
The King's Speech|2010|El discurso del rey
The Lion King|1994|El rey león
The Lion King|2019|El rey león
The Little Mermaid|1989|La sirenita
The Little Mermaid|2023|La sirenita
The Lives of Others|2006|La vida de los otros
The Lobster|2015|Langosta
The Lord of the Rings: The Fellowship of the Ring|2001|El señor de los anillos: La comunidad del anillo
The Lord of the Rings: The Two Towers|2002|El señor de los anillos: Las dos torres
The Lord of the Rings: The Return of the King|2003|El señor de los anillos: El retorno del rey
The Martian|2015|Marte (The Martian)
The Mask|1994|La máscara
The Menu|2022|El menú
The Mummy|1999|La momia
The Nightmare Before Christmas|1993|Pesadilla antes de Navidad
The Notebook|2004|El diario de Noa
The Orphanage|2007|El orfanato
The Others|2001|Los otros
The Perks of Being a Wallflower|2012|Las ventajas de ser un marginado
The Pianist|2002|El pianista
The Platform|2019|El hoyo
The Prestige|2006|El truco final (El prestigio)
The Prince of Egypt|1998|El príncipe de Egipto
The Princess Bride|1987|La princesa prometida
The Pursuit of Happyness|2006|En busca de la felicidad
The Revenant|2015|El renacido
The Ring|2002|The Ring (La señal)
The Secret in Their Eyes|2009|El secreto de sus ojos
The Secret World of Arrietty|2010|Arrietty y el mundo de los diminutos
The Seventh Seal|1957|El séptimo sello
The Shape of Water|2017|La forma del agua
The Shawshank Redemption|1994|Cadena perpetua
The Shining|1980|El resplandor
The Silence of the Lambs|1991|El silencio de los corderos
The Sixth Sense|1999|El sexto sentido
The Skin I Live In|2011|La piel que habito
The Social Network|2010|La red social
The Sound of Music|1965|Sonrisas y lágrimas
The Sting|1973|El golpe
The Substance|2024|La sustancia
The Sword in the Stone|1963|Merlín el encantador
The Tale of The Princess Kaguya|2013|El cuento de la princesa Kaguya
The Texas Chain Saw Massacre|1974|La matanza de Texas
The Theory of Everything|2014|La teoría del todo
The Thing|1982|La cosa
The Truman Show|1998|El show de Truman
The Usual Suspects|1995|Sospechosos habituales
The Village|2004|El bosque
The Wild Robot|2024|Robot salvaje
The Wind Rises|2013|El viento se levanta
The Wizard of Oz|1939|El mago de Oz
The Wolf of Wall Street|2013|El lobo de Wall Street
The Zone of Interest|2023|La zona de interés
There Will Be Blood|2007|Pozos de ambición
There's Something About Mary|1998|Algo pasa con Mary
Three Billboards Outside Ebbing, Missouri|2017|Tres anuncios en las afueras
To Kill a Mockingbird|1962|Matar a un ruiseñor
Twelve Monkeys|1995|Doce monos
12 Monkeys|1995|Doce monos
Unforgiven|1992|Sin perdón
V for Vendetta|2005|V de Vendetta
Vertigo|1958|Vértigo (De entre los muertos)
Weathering with You|2019|El tiempo contigo
When Harry Met Sally...|1989|Cuando Harry encontró a Sally
Where the Wild Things Are|2009|Donde viven los monstruos
Who Framed Roger Rabbit|1988|¿Quién engañó a Roger Rabbit?
Wild Strawberries|1957|Fresas salvajes
Wild Tales|2014|Relatos salvajes
Willy Wonka & the Chocolate Factory|1971|Un mundo de fantasía
Wings of Desire|1987|El cielo sobre Berlín
Women on the Verge of a Nervous Breakdown|1988|Mujeres al borde de un ataque de nervios
X-Men: Days of Future Past|2014|X-Men: Días del futuro pasado
Young Frankenstein|1974|El jovencito Frankenstein
Zootopia|2016|Zootrópolis
Zootopia 2|2025|Zootrópolis 2`;
  var B = `1984|Orwell|1984
Nineteen Eighty-Four|Orwell|1984
A Clash of Kings|Martin|Choque de reyes
A Dance with Dragons|Martin|Danza de dragones
A Feast for Crows|Martin|Festín de cuervos
A Game of Thrones|Martin|Juego de tronos
A Storm of Swords|Martin|Tormenta de espadas
A Wizard of Earthsea|Le Guin|Un mago de Terramar
Alice's Adventures in Wonderland|Carroll|Alicia en el país de las maravillas
And Then There Were None|Christie|Diez negritos
Animal Farm|Orwell|Rebelión en la granja
Anna Karenina|Tolstoy|Anna Karénina
Anxious People|Backman|Gente ansiosa
Brave New World|Huxley|Un mundo feliz
Catching Fire|Collins|En llamas
Childhood's End|Clarke|El fin de la infancia
Chronicle of a Death Foretold|Márquez|Crónica de una muerte anunciada
Crime and Punishment|Dostoevsky|Crimen y castigo
Crime and Punishment|Dostoyevsky|Crimen y castigo
Do Androids Dream of Electric Sheep?|Dick|¿Sueñan los androides con ovejas eléctricas?
Don Quixote|Cervantes|Don Quijote de la Mancha
Ender's Game|Card|El juego de Ender
For Whom the Bell Tolls|Hemingway|Por quién doblan las campanas
Fourth Wing|Yarros|Alas de sangre
Iron Flame|Yarros|Alas de hierro
Onyx Storm|Yarros|Alas de ónix
Foundation|Asimov|Fundación
Gone Girl|Flynn|Perdida
Good Omens: The Nice and Accurate Prophecies of Agnes Nutter, Witch|Pratchett|Buenos presagios
Great Expectations|Dickens|Grandes esperanzas
Harry Potter and the Philosopher's Stone|Rowling|Harry Potter y la piedra filosofal
Harry Potter and the Sorcerer's Stone|Rowling|Harry Potter y la piedra filosofal
Harry Potter and the Chamber of Secrets|Rowling|Harry Potter y la cámara secreta
Harry Potter and the Prisoner of Azkaban|Rowling|Harry Potter y el prisionero de Azkaban
Harry Potter and the Goblet of Fire|Rowling|Harry Potter y el cáliz de fuego
Harry Potter and the Order of the Phoenix|Rowling|Harry Potter y la Orden del Fénix
Harry Potter and the Half-Blood Prince|Rowling|Harry Potter y el misterio del príncipe
Harry Potter and the Deathly Hallows|Rowling|Harry Potter y las Reliquias de la Muerte
In Cold Blood|Capote|A sangre fría
Kafka on the Shore|Murakami|Kafka en la orilla
Little Women|Alcott|Mujercitas
Lord of the Flies|Golding|El señor de las moscas
Love in the Time of Cholera|Márquez|El amor en los tiempos del cólera
Man's Search for Meaning|Frankl|El hombre en busca de sentido
Mockingjay|Collins|Sinsajo
Murder on the Orient Express|Christie|Asesinato en el Orient Express
Norwegian Wood|Murakami|Tokio blues
Of Mice and Men|Steinbeck|De ratones y hombres
One Hundred Years of Solitude|Márquez|Cien años de soledad
Pride and Prejudice|Austen|Orgullo y prejuicio
Project Hail Mary|Weir|Proyecto Hail Mary
Sapiens: A Brief History of Humankind|Harari|Sapiens. De animales a dioses
Sense and Sensibility|Austen|Sentido y sensibilidad
Slaughterhouse-Five|Vonnegut|Matadero cinco
The Alchemist|Coelho|El alquimista
The Art of War|Sun|El arte de la guerra
The Blade Itself|Abercrombie|La voz de las espadas
The Book Thief|Zusak|La ladrona de libros
The Boy in the Striped Pajamas|Boyne|El niño con el pijama de rayas
The Brothers Karamazov|Dostoevsky|Los hermanos Karamázov
The Brothers Karamazov|Dostoyevsky|Los hermanos Karamázov
The Call of Cthulhu|Lovecraft|La llamada de Cthulhu
The Catcher in the Rye|Salinger|El guardián entre el centeno
The Count of Monte Cristo|Dumas|El conde de Montecristo
The Da Vinci Code|Brown|El código Da Vinci
The Dark Forest|Liu|El bosque oscuro
Death's End|Liu|El fin de la muerte
The Three-Body Problem|Liu|El problema de los tres cuerpos
The Eye of the World|Jordan|El ojo del mundo
The Fault in Our Stars|Green|Bajo la misma estrella
The Final Empire|Sanderson|El imperio final
Mistborn: The Final Empire|Sanderson|El imperio final
The Well of Ascension|Sanderson|El pozo de la ascensión
The Hero of Ages|Sanderson|El héroe de las eras
The Way of Kings|Sanderson|El camino de los reyes
Words of Radiance|Sanderson|Palabras radiantes
Oathbringer|Sanderson|Juramentada
Rhythm of War|Sanderson|El ritmo de la guerra
Wind and Truth|Sanderson|Viento y verdad
Warbreaker|Sanderson|El aliento de los dioses
The Girl on the Train|Hawkins|La chica del tren
The Girl with the Dragon Tattoo|Larsson|Los hombres que no amaban a las mujeres
The Great Gatsby|Fitzgerald|El gran Gatsby
The Handmaid's Tale|Atwood|El cuento de la criada
The Hitchhiker's Guide to the Galaxy|Adams|Guía del autoestopista galáctico
The Hobbit|Tolkien|El hobbit
The Hobbit, or There and Back Again|Tolkien|El hobbit
The Hound of the Baskervilles|Doyle|El sabueso de los Baskerville
The House of the Spirits|Allende|La casa de los espíritus
The Hunger Games|Collins|Los juegos del hambre
The Kite Runner|Hosseini|Cometas en el cielo
The Last Wish|Sapkowski|El último deseo
The Left Hand of Darkness|Le Guin|La mano izquierda de la oscuridad
The Lies of Locke Lamora|Lynch|Las mentiras de Locke Lamora
The Lightning Thief|Riordan|El ladrón del rayo
The Lion, the Witch and the Wardrobe|Lewis|El león, la bruja y el armario
The Little Prince|Saint-Exup|El principito
The Lord of the Rings|Tolkien|El señor de los anillos
The Fellowship of the Ring|Tolkien|La comunidad del anillo
The Two Towers|Tolkien|Las dos torres
The Return of the King|Tolkien|El retorno del rey
The Silmarillion|Tolkien|El Silmarillion
The Martian|Weir|El marciano
The Metamorphosis|Kafka|La metamorfosis
The Midnight Library|Haig|La biblioteca de la medianoche
The Name of the Rose|Eco|El nombre de la rosa
The Name of the Wind|Rothfuss|El nombre del viento
The Wise Man's Fear|Rothfuss|El temor de un hombre sabio
The Odyssey|Homer|Odisea
The Old Man and the Sea|Hemingway|El viejo y el mar
The Picture of Dorian Gray|Wilde|El retrato de Dorian Gray
The Pillars of the Earth|Follett|Los pilares de la Tierra
The Shadow of the Wind|Zaf|La sombra del viento
The Shining|King|El resplandor
The Silence of the Lambs|Harris|El silencio de los corderos
The Silent Patient|Michaelides|La paciente silenciosa
The Song of Achilles|Miller|La canción de Aquiles
The Stranger|Camus|El extranjero
The Time Machine|Wells|La máquina del tiempo
The Trial|Kafka|El proceso
The War of the Worlds|Wells|La guerra de los mundos
Things Fall Apart|Achebe|Todo se desmorona
To Kill a Mockingbird|Lee|Matar a un ruiseñor
Tomorrow, and Tomorrow, and Tomorrow|Zevin|Mañana, y mañana, y mañana
Treasure Island|Stevenson|La isla del tesoro
Twenty Thousand Leagues Under the Sea|Verne|Veinte mil leguas de viaje submarino
Twilight|Meyer|Crepúsculo
War and Peace|Tolstoy|Guerra y paz
Wuthering Heights|Bront|Cumbres borrascosas`;
  var por = null, alli = {};   /* por el título inglés, y por el castellano */
  function preparar() {
    por = {};
    [["peliculas", P], ["libros", B]].forEach(function (x) {
      x[1].split("\n").forEach(function (l) {
        var a = l.split("|"), k = x[0] + "|" + MR.claveTitulo(a[0]), al = x[0] + "|" + MR.claveTitulo(a[2]);
        (por[k] = por[k] || []).push({ de: a[1], es: a[2] });
        (alli[al] = alli[al] || []).push({ de: a[1], en: a[0] });
      });
    });
  }
  function casa(categoria, suyo, de) { return categoria === "peliculas" ? Math.abs(suyo - de) <= 1 : MR.normalizar(de || "").indexOf(MR.normalizar(suyo)) >= 0; }
  /* Los otros nombres que se le conocen a una ficha, en los dos sentidos. Si no tiene año o autor, basta con el título. */
  MR.otrosNombres = function (f) {
    if (f.categoria !== "peliculas" && f.categoria !== "libros") return [];
    if (!por) preparar();
    var d = f.det || {}, de = f.categoria === "peliculas" ? d.estreno : d.autor, k = f.categoria + "|" + MR.claveTitulo(f.titulo);
    return (por[k] || []).concat(alli[k] || []).filter(function (y) { return !de || casa(f.categoria, y.de, de); }).map(function (y) { return y.es || y.en; });
  };
  /* El título en castellano, o "" si no se conoce o es el mismo. de: el año (películas) o el autor (libros), que tiene que casar. */
  MR.tituloAqui = function (categoria, titulo, de) {
    if (!por) preparar();
    var x = (por[categoria + "|" + MR.claveTitulo(titulo)] || []).find(function (y) { return casa(categoria, y.de, de); });
    return x && MR.claveTitulo(x.es) !== MR.claveTitulo(titulo) ? x.es : "";
  };
})();
