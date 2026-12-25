/* Películas y libros muy conocidos que en España se llaman de otra manera que en inglés, que es como los dan Letterboxd y
   Goodreads. Películas: «inglés|año|castellano»; libros: «inglés|apellido|castellano». Lo que no está se queda como viene.
   (De las series, los cómics y los juegos, los dos nombres están en famosas.js.) */
(function () {
  "use strict";
  var P = `10 Things I Hate About You|1999|10 razones para odiarte
12 Angry Men|1957|12 hombres sin piedad
127 Hours|2010|127 horas
2001: A Space Odyssey|1968|2001: Una odisea del espacio
21 Grams|2003|21 gramos
28 Days Later|2002|28 días después
28 Weeks Later|2007|28 semanas después
28 Years Later|2025|28 años después
50 First Dates|2004|50 primeras citas
(500) Days of Summer|2009|(500) días juntos
A Beautiful Mind|2001|Una mente maravillosa
A Bug's Life|1998|Bichos, una aventura en miniatura
A Clockwork Orange|1971|La naranja mecánica
A Few Good Men|1992|Algunos hombres buenos
A Fistful of Dollars|1964|Por un puñado de dólares
A History of Violence|2005|Una historia de violencia
A.I. Artificial Intelligence|2001|A.I. Inteligencia Artificial
A Man Called Otto|2022|El peor vecino del mundo
A Minecraft Movie|2025|Una película de Minecraft
A Monster Calls|2016|Un monstruo viene a verme
A Nightmare on Elm Street|1984|Pesadilla en Elm Street
A Quiet Place|2018|Un lugar tranquilo
A Separation|2011|Nader y Simin, una separación
A Star Is Born|2018|Ha nacido una estrella
A Streetcar Named Desire|1951|Un tranvía llamado deseo
A Walk to Remember|2002|Un paseo para recordar
About Time|2013|Una cuestión de tiempo
Airplane!|1980|Aterriza como puedas
All About My Mother|1999|Todo sobre mi madre
Alien|1979|Alien, el octavo pasajero
All Quiet on the Western Front|2022|Sin novedad en el frente
All the President's Men|1976|Todos los hombres del presidente
An American Werewolf in London|1981|Un hombre lobo americano en Londres
Anatomy of a Fall|2023|Anatomía de una caída
Ant-Man and the Wasp|2018|Ant-Man y la Avispa
Arrival|2016|La llegada
As Good as It Gets|1997|Mejor... imposible
Avatar: Fire and Ash|2025|Avatar: Fuego y ceniza
Avatar: The Way of Water|2022|Avatar: El sentido del agua
Avengers: Endgame|2019|Vengadores: Endgame
Avengers: Infinity War|2018|Vengadores: Infinity War
Avengers: Age of Ultron|2015|Vengadores: La era de Ultrón
Awakenings|1990|Despertares
Basic Instinct|1992|Instinto básico
Batman v Superman: Dawn of Justice|2016|Batman v Superman: El amanecer de la justicia
Bicycle Thieves|1948|Ladrón de bicicletas
Bird Box|2018|A ciegas
Black Hawk Down|2001|Black Hawk derribado
Black Widow|2021|Viuda Negra
Blue Is the Warmest Colour|2013|La vida de Adèle
Blue Velvet|1986|Terciopelo azul
Breakfast at Tiffany's|1961|Desayuno con diamantes
Breathless|1960|Al final de la escapada
Bridge of Spies|2015|El puente de los espías
Bruce Almighty|2003|Como Dios
Burn After Reading|2008|Quemar después de leer
Captain Marvel|2019|Capitana Marvel
Cast Away|2000|Náufrago
Challengers|2024|Rivales
Chicken Run|2000|Chicken Run: Evasión en la granja
Citizen Kane|1941|Ciudadano Kane
Cloud Atlas|2012|El atlas de las nubes
Cloudy with a Chance of Meatballs|2009|Lluvia de albóndigas
Contagion|2011|Contagio
Coraline|2009|Los mundos de Coraline
Crimson Peak|2015|La cumbre escarlata
Crouching Tiger, Hidden Dragon|2000|Tigre y dragón
Dances with Wolves|1990|Bailando con lobos
Dawn of the Dead|2004|Amanecer de los muertos
Deadpool & Wolverine|2024|Deadpool y Lobezno
Death on the Nile|2022|Muerte en el Nilo
Demon Slayer: Kimetsu no Yaiba Infinity Castle|2025|Guardianes de la Noche: La fortaleza infinita
Demon Slayer: Kimetsu no Yaiba – The Movie: Mugen Train|2020|Guardianes de la Noche: Tren infinito
Doctor Strange in the Multiverse of Madness|2022|Doctor Strange en el multiverso de la locura
Dog Day Afternoon|1975|Tarde de perros
Doubt|2008|La duda
Dumb and Dumber|1994|Dos tontos muy tontos
E.T. the Extra-Terrestrial|1982|E.T., el extraterrestre
Enemy at the Gates|2001|Enemigo a las puertas
Falling Down|1993|Un día de furia
Fantastic Beasts and Where to Find Them|2016|Animales fantásticos y dónde encontrarlos
Fear and Loathing in Las Vegas|1998|Miedo y asco en Las Vegas
Ferris Bueller's Day Off|1986|Todo en un día
Final Destination|2000|Destino final
Finding Neverland|2004|Descubriendo Nunca Jamás
First Blood|1982|Acorralado (Rambo)
For a Few Dollars More|1965|La muerte tenía un precio
Ford v Ferrari|2019|Le Mans '66
Four Weddings and a Funeral|1994|Cuatro bodas y un funeral
Freaky Friday|2003|Ponte en mi lugar
Friday the 13th|1980|Viernes 13
Fried Green Tomatoes|1991|Tomates verdes fritos
From Dusk Till Dawn|1996|Abierto hasta el amanecer
Furiosa: A Mad Max Saga|2024|Furiosa: De la saga Mad Max
Guardians of the Galaxy Vol. 2|2017|Guardianes de la galaxia Vol. 2
Guardians of the Galaxy Vol. 3|2023|Guardianes de la galaxia Vol. 3
How the Grinch Stole Christmas|2000|El Grinch
Hugo|2011|La invención de Hugo
I Am Legend|2007|Soy leyenda
I, Robot|2004|Yo, robot
I, Tonya|2017|Yo, Tonya
Ice Age|2002|Ice Age: La edad de hielo
Ikiru|1952|Vivir
In Bruges|2008|Escondidos en Brujas
In the Mood for Love|2000|Deseando amar
In the Name of the Father|1993|En el nombre del padre
Indiana Jones and the Dial of Destiny|2023|Indiana Jones y el dial del destino
Indiana Jones and the Kingdom of the Crystal Skull|2008|Indiana Jones y el reino de la calavera de cristal
Jurassic World Rebirth|2025|Jurassic World: El renacer
Justice League|2017|Liga de la Justicia
Killers of the Flower Moon|2023|Los asesinos de la luna
Kingdom of Heaven|2005|El reino de los cielos
Kingdom of the Planet of the Apes|2024|El reino del planeta de los simios
Kingsman: The Secret Service|2014|Kingsman: Servicio secreto
Kramer vs. Kramer|1979|Kramer contra Kramer
Kubo and the Two Strings|2016|Kubo y las dos cuerdas mágicas
Labyrinth|1986|Dentro del laberinto
Legally Blonde|2001|Una rubia muy legal
Les Misérables|2012|Los miserables
Letters from Iwo Jima|2006|Cartas desde Iwo Jima
Liar Liar|1997|Mentiroso compulsivo
Lord of War|2005|El señor de la guerra
Lost Highway|1997|Carretera perdida
Man of Steel|2013|El hombre de acero
Miller's Crossing|1990|Muerte entre las flores
Murder on the Orient Express|2017|Asesinato en el Orient Express
Natural Born Killers|1994|Asesinos natos
Nightmare Alley|2021|El callejón de las almas perdidas
No Time to Die|2021|Sin tiempo para morir
O Brother, Where Art Thou?|2000|O Brother!
One Hundred and One Dalmatians|1961|101 dálmatas
Out of Africa|1985|Memorias de África
Phantom Thread|2017|El hilo invisible
Pinocchio|1940|Pinocho
Point Break|1991|Le llaman Bodhi
Ponyo|2008|Ponyo en el acantilado
Predator|1987|Depredador
Psycho|1960|Psicosis
Puss in Boots|2011|El gato con botas
Rebecca|1940|Rebeca
Rebel Without a Cause|1955|Rebelde sin causa
Red Dragon|2002|El dragón rojo
Roman Holiday|1953|Vacaciones en Roma
School of Rock|2003|Escuela de rock
Sentimental Value|2025|Valor sentimental
Seven Pounds|2008|Siete almas
Shakespeare in Love|1998|Shakespeare enamorado
Shang-Chi and the Legend of the Ten Rings|2021|Shang-Chi y la leyenda de los Diez Anillos
Shoplifters|2018|Un asunto de familia
Silence|2016|Silencio
Sleepless in Seattle|1993|Algo para recordar
Snatch|2000|Snatch: Cerdos y diamantes
Snow White|2025|Blancanieves
Snowpiercer|2013|Snowpiercer (Rompenieves)
Sonic the Hedgehog|2020|Sonic: La película
Source Code|2011|Código fuente
Speed|1994|Speed: Máxima potencia
Stand by Me|1986|Cuenta conmigo
Step Brothers|2008|Hermanos por pelotas
Strangers on a Train|1951|Extraños en un tren
Suicide Squad|2016|Escuadrón Suicida
Sunset Boulevard|1950|El crepúsculo de los dioses
Taken|2008|Venganza
Talk to Me|2023|Háblame
Terms of Endearment|1983|La fuerza del cariño
The Age of Innocence|1993|La edad de la inocencia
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
The Aviator|2004|El aviador
The Blair Witch Project|1999|El proyecto de la bruja de Blair
The Blues Brothers|1980|Granujas a todo ritmo
The Bourne Identity|2002|El caso Bourne
The Bourne Supremacy|2004|El mito de Bourne
The Bourne Ultimatum|2007|El ultimátum de Bourne
The Breakfast Club|1985|El club de los cinco
The Bridges of Madison County|1995|Los puentes de Madison
The Bucket List|2007|Ahora o nunca
The Cabin in the Woods|2011|La cabaña en el bosque
The Chronicles of Narnia: The Lion, the Witch and the Wardrobe|2005|Las crónicas de Narnia: El león, la bruja y el armario
The Da Vinci Code|2006|El código Da Vinci
The Day After Tomorrow|2004|El día de mañana
The Descendants|2011|Los descendientes
The Devil's Advocate|1997|Pactar con el diablo
The Devil Wears Prada 2|2026|El diablo viste de Prada 2
The Dreamers|2003|Soñadores
The Elephant Man|1980|El hombre elefante
The English Patient|1996|El paciente inglés
The Fabelmans|2022|Los Fabelman
The Fantastic Four: First Steps|2025|Los 4 Fantásticos: Primeros pasos
The Fast and the Furious|2001|A todo gas
The Favourite|2018|La favorita
The Fly|1986|La mosca
The Fugitive|1993|El fugitivo
The Girl Who Leapt Through Time|2006|La chica que saltaba a través del tiempo
The Girl with the Dragon Tattoo|2011|Millennium: Los hombres que no amaban a las mujeres
The Gold Rush|1925|La quimera del oro
The Goonies|1985|Los Goonies
The Great Escape|1963|La gran evasión
The Greatest Showman|2017|El gran showman
The Help|2011|Criadas y señoras
The Hours|2002|Las horas
The Illusionist|2006|El ilusionista
The Invisible Man|2020|El hombre invisible
The Kid|1921|El chico
The King of Comedy|1982|El rey de la comedia
The Last Emperor|1987|El último emperador
The Last of the Mohicans|1992|El último mohicano
The Last Samurai|2003|El último samurái
The Last Temptation of Christ|1988|La última tentación de Cristo
The Lego Movie|2014|La LEGO película
The Lighthouse|2019|El faro
The Lost Daughter|2021|La hija oscura
The Machinist|2004|El maquinista
The Magnificent Seven|1960|Los siete magníficos
The Maltese Falcon|1941|El halcón maltés
The Maze Runner|2014|El corredor del laberinto
The Mist|2007|La niebla de Stephen King
The Mitchells vs. the Machines|2021|Los Mitchell contra las máquinas
The Naked Gun|1988|Agárralo como puedas
The Naked Gun|2025|Agárralo como puedas
The NeverEnding Story|1984|La historia interminable
The Northman|2022|El hombre del norte
The Odyssey|2026|La Odisea
The Omen|1976|La profecía
The Parent Trap|1998|Tú a Londres y yo a California
The Passion of the Christ|2004|La Pasión de Cristo
The Phantom of the Opera|2004|El fantasma de la ópera
The Place Beyond the Pines|2012|Cruce de caminos
The Power of the Dog|2021|El poder del perro
The Princess and the Frog|2009|Tiana y el sapo
The Princess Diaries|2001|Princesa por sorpresa
The Proposal|2009|La proposición
The Reader|2008|El lector
The Remains of the Day|1993|Lo que queda del día
The Rescuers|1977|Los rescatadores
The Rock|1996|La roca
The Royal Tenenbaums|2001|Los Tenenbaums: Una familia de genios
The Searchers|1956|Centauros del desierto
The Secret Life of Walter Mitty|2013|La vida secreta de Walter Mitty
The Suicide Squad|2021|El Escuadrón Suicida
The Super Mario Bros. Movie|2023|Super Mario Bros.: La película
The Super Mario Galaxy Movie|2026|Super Mario Galaxy: La película
The Terminal|2004|La terminal
The Thin Red Line|1998|La delgada línea roja
The Tree of Life|2011|El árbol de la vida
The Trial of the Chicago 7|2020|El juicio de los 7 de Chicago
The Two Popes|2019|Los dos papas
The Untouchables|1987|Los intocables de Eliot Ness
The Virgin Suicides|1999|Las vírgenes suicidas
The Whale|2022|La ballena (The Whale)
The Wild Bunch|1969|Grupo salvaje
The Witch|2015|La bruja
The Worst Person in the World|2021|La peor persona del mundo
The Wrestler|2008|El luchador
Tinker Tailor Soldier Spy|2011|El topo
To Be or Not to Be|1942|Ser o no ser
Trading Places|1983|Entre pillos anda el juego
Treasure Planet|2002|El planeta del tesoro
Triangle of Sadness|2022|El triángulo de la tristeza
Troy|2004|Troya
True Grit|2010|Valor de ley
True Romance|1993|Amor a quemarropa
Turning Red|2022|Red
Uncut Gems|2019|Diamantes en bruto
Us|2019|Nosotros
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
We Need to Talk About Kevin|2011|Tenemos que hablar de Kevin
Weathering with You|2019|El tiempo contigo
What's Eating Gilbert Grape|1993|¿A quién ama Gilbert Grape?
What We Do in the Shadows|2014|Lo que hacemos en las sombras
When Harry Met Sally...|1989|Cuando Harry encontró a Sally
When Marnie Was There|2014|El recuerdo de Marnie
Where the Wild Things Are|2009|Donde viven los monstruos
Whisper of the Heart|1995|Susurros del corazón
White Chicks|2004|Dos rubias de pelo en pecho
Who Framed Roger Rabbit|1988|¿Quién engañó a Roger Rabbit?
Wicked: For Good|2025|Wicked: Parte II
Wild Strawberries|1957|Fresas salvajes
Wild Tales|2014|Relatos salvajes
Willy Wonka & the Chocolate Factory|1971|Un mundo de fantasía
Wings of Desire|1987|El cielo sobre Berlín
Wolf Children|2012|Wolf Children: Los niños lobo
Women on the Verge of a Nervous Breakdown|1988|Mujeres al borde de un ataque de nervios
Working Girl|1988|Armas de mujer
World War Z|2013|Guerra Mundial Z
Wreck-It Ralph|2012|¡Rompe Ralph!
X-Men: Days of Future Past|2014|X-Men: Días del futuro pasado
You've Got Mail|1998|Tienes un e-mail
Young Frankenstein|1974|El jovencito Frankenstein
Zootopia|2016|Zootrópolis
Zootopia 2|2025|Zootrópolis 2`;
  var B = `1984|Orwell|1984
A Court of Mist and Fury|Maas|Una corte de niebla y furia
A Court of Silver Flames|Maas|Una corte de llamas plateadas
A Court of Wings and Ruin|Maas|Una corte de alas y ruina
A Little Life|Yanagihara|Tan poca vida
Angels & Demons|Brown|Ángeles y demonios
Before the Coffee Gets Cold|Kawaguchi|Antes de que se enfríe el café
Children of Dune|Herbert|Hijos de Dune
Children of Time|Tchaikovsky|Hijos del tiempo
Convenience Store Woman|Murata|La dependienta
Conversations with Friends|Rooney|Conversaciones entre amigos
Death on the Nile|Christie|Muerte en el Nilo
Doctor Sleep|King|Doctor Sueño
Dune Messiah|Herbert|El mesías de Dune
From Blood and Ash|Armentrout|De sangre y cenizas
House of Earth and Blood|Maas|Casa de tierra y sangre
Human Acts|Kang|Actos humanos
I, Robot|Asimov|Yo, robot
Icebreaker|Grace|Rompiendo el hielo
It Ends with Us|Hoover|Romper el círculo
It Starts with Us|Hoover|Volver a empezar
Klara and the Sun|Ishiguro|Klara y el Sol
Lessons in Chemistry|Garmus|Lecciones de química
Never Let Me Go|Ishiguro|Nunca me abandones
Never Lie|McFadden|Nunca mientas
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
No Longer Human|Dazai|Indigno de ser humano
Normal People|Rooney|Gente normal
On Writing|King|Mientras escribo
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
Pet Sematary|King|Cementerio de animales
Pride and Prejudice|Austen|Orgullo y prejuicio
Project Hail Mary|Weir|Proyecto Hail Mary
Red, White & Royal Blue|McQuiston|Rojo, blanco y sangre azul
Sapiens: A Brief History of Humankind|Harari|Sapiens. De animales a dioses
Sense and Sensibility|Austen|Sentido y sensibilidad
Shadow and Bone|Bardugo|Sombra y hueso
Sharp Objects|Flynn|Heridas abiertas
Six of Crows|Bardugo|Seis de cuervos
Skyward|Sanderson|Escuadrón
Slaughterhouse-Five|Vonnegut|Matadero cinco
The Alchemist|Coelho|El alquimista
The Art of War|Sun|El arte de la guerra
The Big Sleep|Chandler|El sueño eterno
The Blade Itself|Abercrombie|La voz de las espadas
The Book Thief|Zusak|La ladrona de libros
The Boy in the Striped Pajamas|Boyne|El niño con el pijama de rayas
The Brothers Karamazov|Dostoevsky|Los hermanos Karamázov
The Brothers Karamazov|Dostoyevsky|Los hermanos Karamázov
The Call of Cthulhu|Lovecraft|La llamada de Cthulhu
The Catcher in the Rye|Salinger|El guardián entre el centeno
The Count of Monte Cristo|Dumas|El conde de Montecristo
The Cruel Prince|Black|El príncipe cruel
The Da Vinci Code|Brown|El código Da Vinci
The Dark Forest|Liu|El bosque oscuro
Death's End|Liu|El fin de la muerte
The Dispossessed|Le Guin|Los desposeídos
The Girl Who Kicked the Hornet's Nest|Larsson|La reina en el palacio de las corrientes de aire
The Girl Who Played with Fire|Larsson|La chica que soñaba con una cerilla y un bidón de gasolina
The Goldfinch|Tartt|El jilguero
The Green Mile|King|La milla verde
The Housemaid Is Watching|McFadden|La asistenta te vigila
The Housemaid's Secret|McFadden|El secreto de la asistenta
The Institute|King|El Instituto
The Invisible Life of Addie LaRue|Schwab|La vida invisible de Addie LaRue
The Lost Symbol|Brown|El símbolo perdido
The Love Hypothesis|Hazelwood|La hipótesis del amor
The Man Who Died Twice|Osman|El jueves siguiente
The Martian Chronicles|Bradbury|Crónicas marcianas
The Murder of Roger Ackroyd|Christie|El asesinato de Roger Ackroyd
The Outsider|King|El visitante
The Poppy War|Kuang|La guerra de la amapola
The Priory of the Orange Tree|Shannon|El priorato del naranjo
The Psychology of Money|Housel|La psicología del dinero
The Remains of the Day|Ishiguro|Los restos del día
The Secret History|Tartt|El secreto
The Secret of Secrets|Brown|El último secreto
The Seven Husbands of Evelyn Hugo|Reid|Los siete maridos de Evelyn Hugo
The Snowman|Nesb|El muñeco de nieve
The Stand|King|Apocalipsis
The Subtle Art of Not Giving a F*ck|Manson|El sutil arte de que (casi todo) te importe una mierda
The Sunlit Man|Sanderson|El hombre iluminado
The Teacher|McFadden|La profesora
The Three-Body Problem|Liu|El problema de los tres cuerpos
The Eye of the World|Jordan|El ojo del mundo
The Fault in Our Stars|Green|Bajo la misma estrella
The Final Empire|Sanderson|El imperio final
Mistborn: The Final Empire|Sanderson|El imperio final
The Thursday Murder Club|Osman|El club del crimen de los jueves
The Truth About the Harry Quebert Affair|Dicker|La verdad sobre el caso Harry Quebert
The Vegetarian|Kang|La vegetariana
The Well of Ascension|Sanderson|El pozo de la ascensión
The Hero of Ages|Sanderson|El héroe de las eras
The Way of Kings|Sanderson|El camino de los reyes
They Both Die at the End|Silvera|Al final mueren los dos
Throne of Glass|Maas|Trono de cristal
Tress of the Emerald Sea|Sanderson|Trenza del mar Esmeralda
Where the Crawdads Sing|Owens|La chica salvaje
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
Wuthering Heights|Bront|Cumbres borrascosas
Yumi and the Nightmare Painter|Sanderson|Yumi y el pintor de pesadillas`;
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
  /* → [[castellano, inglés]…] */
  MR.parejas = function (categoria) {
    var l = { peliculas: P, libros: B }[categoria];
    return l ? l.split("\n").map(function (x) { var a = x.split("|"); return [a[2], a[0]]; }) : [];
  };
  /* Los otros nombres que se le conocen a una ficha, en los dos sentidos. Si no tiene año o autor, basta con el título. (Y los de sagas.js:
     «Dune: Parte Dos» es «Dune 2».) */
  MR.otrosNombres = function (f) {
    if (f.categoria !== "peliculas" && f.categoria !== "libros") return MR.nombresDe(f.categoria, f.titulo);
    if (!por) preparar();
    var d = f.det || {}, de = f.categoria === "peliculas" ? d.estreno : d.autor, k = f.categoria + "|" + MR.claveTitulo(f.titulo);
    return (por[k] || []).concat(alli[k] || []).filter(function (y) { return !de || casa(f.categoria, y.de, de); }).map(function (y) { return y.es || y.en; })
      .concat(MR.nombresDe(f.categoria, f.titulo, true));
  };
  /* El título en castellano, o "" si no se conoce o es el mismo. de: el año (películas) o el autor (libros), que tiene que casar. */
  MR.tituloAqui = function (categoria, titulo, de) {
    if (!por) preparar();
    var x = (por[categoria + "|" + MR.claveTitulo(titulo)] || []).find(function (y) { return casa(categoria, y.de, de); });
    return x && MR.claveTitulo(x.es) !== MR.claveTitulo(titulo) ? x.es : "";
  };
})();
