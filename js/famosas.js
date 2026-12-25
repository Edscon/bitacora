/* Títulos muy conocidos de cada categoría, de más a menos probable: si lo escrito es el principio de uno de estos, es lo primero que se
   propone (ver «completar» en fuentes.js), también cuando la fuente solo busca palabras enteras («naru», «break») o no sabe cómo se
   llama aquí. No hace falta que estén todos: solo ayuda, no quita nada.

     Squid Game=El juego del calamar   dos nombres suyos: se pregunta por el primero y se enseña el que casa con lo escrito
     League of Legends~lol             cómo se abrevia: se enseña con su nombre

   Las películas y los libros que en inglés se llaman de otra manera están en titulos.js. */
(function () {
  "use strict";
  var MR = window.MR, L = {
    manga: `One Piece|One-Punch Man~opm|Naruto|Berserk|Dragon Ball=Bola de Drac=Bola de Dragón~dbz|Attack on Titan=Ataque a los titanes=Shingeki no Kyojin~aot~snk
Demon Slayer: Kimetsu no Yaiba=Kimetsu no Yaiba=Guardianes de la noche=Guardians de la nit~kny|Death Note|Jujutsu Kaisen~jjk|Chainsaw Man~csm|My Hero Academia=Boku no Hero Academia~mha~bnha
Hunter x Hunter~hxh|Bleach|Fullmetal Alchemist=Hagane no Renkinjutsushi~fma|Tokyo Ghoul|Vagabond|Vinland Saga|Monster|Spy x Family~sxf|Haikyu!!=Haikyuu!!|Slam Dunk|Kaguya-sama: Love is War
Blue Lock|JoJo's Bizarre Adventure Part 1: Phantom Blood=JoJo's Bizarre Adventure=Phantom Blood~jjba|Goodnight Punpun=Oyasumi Punpun=Buenas noches, Punpun|20th Century Boys|Akira|Fairy Tail
Black Clover|The Promised Neverland=Yakusoku no Neverland~tpn|Dr. Stone=Doctor Stone|Tokyo Revengers|Frieren: Beyond Journey's End=Sousou no Frieren|Kingdom|Made in Abyss|Mob Psycho 100|Gintama
Nana|Oshi no Ko~onk|Dandadan=Dan Da Dan|Sakamoto Days|Kaiju No. 8=Kaiju 8|Blue Period|Blue Exorcist=Ao no Exorcist|Blue Box=Ao no Hako|Fire Force|Fire Punch|Fruits Basket|Horimiya
Komi Can't Communicate=Komi-san no puede comunicarse|Inuyasha|Ranma 1/2|Detective Conan=Detectiu Conan=Case Closed|Sailor Moon
Cardcaptor Sakura=Sakura, cazadora de cartas=Sakura, la caçadora de cartes|Neon Genesis Evangelion|Ghost in the Shell|Hellsing|Trigun|Claymore|Soul Eater|D.Gray-man|Assassination Classroom
Food Wars!: Shokugeki no Soma=Shokugeki no Soma=Shokugeki no Souma|Parasyte=Kiseijuu|Pluto|Dorohedoro|Golden Kamuy|Gantz|Uzumaki|Tomie|A Silent Voice=Una voz silenciosa=Koe no Katachi
Your Lie in April=Shigatsu wa Kimi no Uso|The Seven Deadly Sins=Los siete pecados capitales=Nanatsu no Taizai|The Apothecary Diaries=Los diarios de la boticaria=Kusuriya no Hitorigoto
The Summer Hikaru Died=El verano en que Hikaru murió|Delicious in Dungeon=Tragones y mazmorras=Dungeon Meshi|Witch Hat Atelier=Atelier of Witch Hat
That Time I Got Reincarnated as a Slime=Aquella vez que me convertí en slime=Tensei Shitara Slime Datta Ken~tensura|Re:Zero|Sword Art Online~sao|Overlord|Mushoku Tensei|Boruto
Saint Seiya=Los Caballeros del Zodiaco|Rurouni Kenshin|City Hunter|Doraemon|Captain Tsubasa=Oliver y Benji=Capitán Tsubasa=Campeones: Oliver y Benji|Shaman King|Yu Yu Hakusho|Yu-Gi-Oh!|Astro Boy
Lone Wolf and Cub=El lobo solitario y su cachorro|Look Back|Goodbye, Eri=Adiós, Eri|Hell's Paradise=Jigokuraku|Kagurabachi|Choujin X|Undead Unluck|Mashle|Magi|Noragami|Black Butler=Kuroshitsuji
Ao Haru Ride|Kimi ni Todoke=Llegando a ti|Skip Beat|Yona of the Dawn=Akatsuki no Yona|Ouran High School Host Club|The Quintessential Quintuplets=Las quintillizas=Go-toubun no Hanayome
Rent-a-Girlfriend|Toilet-bound Hanako-kun|Bungo Stray Dogs|Beastars|Zom 100|Record of Ragnarok=Shuumatsu no Valkyrie|Baki|Hajime no Ippo=Espíritu de lucha|Ashita no Joe|Initial D
GTO: Great Teacher Onizuka=Great Teacher Onizuka|Usogui|Homunculus|I Am a Hero|The Climber|Real|Planetes|Nausicaä of the Valley of the Wind=Nausicaä del Valle del Viento|Dragon Ball Super
Tokyo Ghoul:re|My Dress-Up Darling=Sono Bisque Doll wa Koi wo Suru|Gachiakuta|Ichi the Witch|Centuria|The Fragrant Flower Blooms With Dignity=Kaoru Hana wa Rin to Saku
Land of the Lustrous=El país de las gemas|Three Days of Happiness=Tres días de felicidad|Don't Toy With Me, Miss Nagatoro|The Flowers of Evil=Las flores del mal
Blood on the Tracks=Rastros de sangre|Grand Blue Dreaming|The Way of the Househusband=Gokushufudo: Yakuza amo de casa|BLAME!|Call of the Night=Yofukashi no Uta|Bloom Into You|Wotakoi|Ajin
Yotsuba&!|Boy's Abyss|Pandora Hearts|Nisekoi|ReLIFE|Solanin|Deadman Wonderland|Girls' Last Tour|To Your Eternity|Onani Master Kurosawa|Akame ga Kill!|The Eminence in Shadow|All You Need Is Kill
The Girl From the Other Side=La pequeña forastera|Tomo-chan is a Girl!|Smoking Behind the Supermarket with You|Mieruko-chan|Seraph of the End=Owari no Seraph|Bakuman|Happiness|Tomodachi Game
Domestic Girlfriend|Sun-Ken Rock|Alice in Borderland|Dead Dead Demon's Dededede Destruction|Given|Blue Flag|Billy Bat|The 100 Girlfriends Who Really, Really, Really, Really, Really Love You|orange
Welcome to Demon School! Iruma-kun|More Than a Married Couple, but Not Lovers|Prison School|21st Century Boys|My Lesbian Experience With Loneliness=Mi experiencia lesbiana con la soledad
Maid-sama!=Kaichou wa Maid-sama!|Yokohama Kaidashi Kikou|A Sign of Affection|The Dangers in My Heart|The Case Study of Vanitas=Vanitas no Carte|Innocent|The Rising of the Shield Hero|RuriDragon
March Comes in Like a Lion=El león de marzo=3-gatsu no Lion|Yamada-kun and the Seven Witches|Liar Game|Beck|Skip and Loafer|Citrus|Blade of the Immortal=La espada del inmortal
Insomniacs After School|Inside Mari|Holyland|Takopi's Original Sin=El pecado original de Takopi|The Fable|Goblin Slayer|Battle Angel Alita=Alita, ángel de combate=Gunnm
A Bride's Story=Bride Stories|Banana Fish|So I'm a Spider, So What?|Mushishi|Erased=Desaparecido=Boku dake ga Inai Machi|The Ancient Magus' Bride|Reborn!|Dai Dark|Kengan Ashura
Heavenly Delusion=Tengoku Daimakyo|Inuyashiki|Aoashi|Devilman|Monthly Girls' Nozaki-kun|Gyo|Akane-banashi|Platinum End|Kakegurui|Mission: Yozakura Family|xxxHOLiC|Tsubasa: Reservoir Chronicle
High-Rise Invasion|Kamisama Kiss|Twin Star Exorcists|Summertime Rendering=Summer Time Rendering|A Couple of Cuckoos|Beelzebub|Shangri-La Frontier|Hinamatsuri|Shadows House|Chihayafuru
Rosario+Vampire|Future Diary=Mirai Nikki|I Want to Eat Your Pancreas=Quiero comerme tu páncreas|Paradise Kiss|Wind Breaker|Eyeshield 21|Moriarty the Patriot|Gleipnir|Bakemonogatari
My Hero Academia: Vigilantes|Btooom!|Monster Musume|Darling in the Franxx|Darwin's Game|Black Lagoon|Marriage Toxin|Bocchi the Rock!|Elfen Lied|World Trigger|Spirit Circle|Kowloon Generic Romance
Medalist|Witch Watch|The Elusive Samurai|Wistoria: Wand and Sword|Kindergarten Wars|Rooster Fighter|Keep Your Hands Off Eizouken!|Ushijima, the Loan Shark=Ushijima, el usurero
Fist of the North Star=El puño de la Estrella del Norte=Hokuto no Ken|The Rose of Versailles=La rosa de Versalles|Dr. Slump=Doctor Slump|Maison Ikkoku|Urusei Yatsura=Lamu|Cat's Eye|Mazinger Z
Kinnikuman=Musculman|Lupin III|Black Jack|Phoenix=Fénix|Buddha|Adolf|Barefoot Gen=Pies descalzos|A Distant Neighborhood=Barrio lejano|The Summit of the Gods=La cumbre de los dioses
The Walking Man=El caminante|Crayon Shin-chan=Shin Chan|5 Centimeters per Second=5 centímetros por segundo|Your Name.|Tokyo Mew Mew|Pokémon Adventures|Marmalade Boy=La familia crece|Video Girl Ai
I"s|Rave Master|Get Backers|Bastard!!|3x3 Eyes|Appleseed|Magic Knight Rayearth=Las guerreras mágicas|Chobits|X|Clover|Zatch Bell!|Air Gear|Afro Samurai|Biomega|Knights of Sidonia
Eden: It's an Endless World!|Dragon Quest: The Adventure of Dai=Dragon Quest: Las aventuras de Dai|Kekkaishi|Medaka Box|Hayate the Combat Butler|Love Hina|Negima!|School Rumble|Toradora!
Lucky☆Star=Lucky Star|K-On!|Azumanga Daioh|Non Non Biyori|Kuroko's Basketball=Kuroko no Basket|The Prince of Tennis=El príncipe del tenis|Inazuma Eleven|Vampire Knight
Ranking of Kings=Ousama Ranking|Ichi the Killer|Space Brothers=Uchuu Kyoudai|Lovely Complex|Boys Over Flowers=Hana Yori Dango|Toriko|Shugo Chara!
Battle Tendency=JoJo's Bizarre Adventure Part 2: Battle Tendency|Stardust Crusaders=JoJo's Bizarre Adventure Part 3: Stardust Crusaders
Diamond is Unbreakable=JoJo's Bizarre Adventure Part 4: Diamond is Unbreakable|Golden Wind=JoJo's Bizarre Adventure Part 5: Golden Wind|Stone Ocean=JoJo's Bizarre Adventure Part 6: Stone Ocean
Steel Ball Run=JoJo's Bizarre Adventure: Part 7–Steel Ball Run|JoJolion=JoJo's Bizarre Adventure: Part 8—JoJolion`,
    manhwa: `Solo Leveling|Omniscient Reader's Viewpoint=El lector omnisciente=El punto de vista del lector omnisciente~orv|Tower of God=Torre de Dios~tog
The Beginning After the End=El comienzo después del final~tbate|Lookism|The God of High School|Noblesse|Sweet Home|True Beauty=Belleza verdadera|Bastard|Eleceed|Wind Breaker|The Breaker
Return of the Mount Hua Sect=Return of the Blossoming Blade=El regreso de la secta del Monte Hua|Second Life Ranker=Ranker Who Lives a Second Time~slr|SSS-Class Revival Hunter
The Remarried Empress=La emperatriz divorciada|Who Made Me a Princess|Villains Are Destined to Die|What's Wrong with Secretary Kim=¿Qué le pasa a la secretaria Kim?|Painter of the Night
Killing Stalking|Nano Machine|The Legend of the Northern Blade=Legend of the Northern Blade=La leyenda de la espada del norte|Mercenary Enrollment=Teenage Mercenary|Weak Hero=Héroe débil
Viral Hit=How to Fight|Questism|Overgeared|The World After the Fall|The Boxer|The Horizon|Pick Me Up|Solo Max-Level Newbie=I'm the Max-Level Newbie|Leveling with the Gods=Level Up with the Gods
A Returner's Magic Should Be Special=La magia de un retornado debe ser especial|Reaper of the Drifting Moon|Murim Login|Dungeon Reset|Hardcore Leveling Warrior|Kill the Hero|Kubera|UnOrdinary
Lore Olympus|My Dear Cold-Blooded King|Your Throne|Under the Oak Tree=Bajo el roble|The Greatest Estate Developer
Trash of the Count's Family=Lout of Count's Family=La basura de la familia del conde~tcf|Doom Breaker|Chronicles of Heavenly Demon=Crónicas del demonio celestial|Martial Peak
Tales of Demons and Gods=Cuentos de demonios y dioses|The King's Avatar=El avatar del rey|Jungle Juice|Juvenile Prison|Peerless Dad|Mystic Prince|Infinite Mage|The Novel's Extra
Regressor Instruction Manual|Swordmaster's Youngest Son|Eternally Regressing Knight|Surviving the Game as a Barbarian|Itaewon Class|Cheese in the Trap Season 1=Cheese in the Trap
Solo Leveling: Ragnarok|Revenge of the Baskerville Bloodhound|The Archmage Returns After 4000 Years|My Blasted Reincarnated Life|Tomb Raider King|Latna Saga: Survival of a Sword King
The Lazy Lord Masters the Sword|The Player Who Can't Level Up|The Stellar Swordmaster|The Extra's Academy Survival Guide|After Ten Millennia in Hell|The Max Level Hero Strikes Back!
The Academy's Genius Swordsman|The Knight Only Lives Today|The Reason Why Raeliana Ended Up at the Duke's Mansion=¿Por qué Raeliana acabó en la mansión del duque?|Return of the Mad Demon
The Return of the 8th Class Mage|The Regressed Mercenary Has a Plan|The Frozen Player Returns|Beware the Villainess!|Mythic Item Obtained|66,666 Years: Advent of the Dark Mage
I Shall Master this Family!|The Skeleton Soldier Failed to Defend the Dungeon|Unholy Blood|How to Use a Returner|The Advanced Player of the Tutorial Tower|I Killed the Main Player
FFF-Class Trashero|Blink Master of the Magic Academy|The 100th Regression of the Max-Level Player|Dungeon Odyssey|The Villainess Turns the Hourglass|Villain to Kill|My S-Class Hunters|Leviathan
Girls of the Wild's|Absolute Regression|Shotgun Boy|The Gamer|The Sound of Magic: Annarasumanara|A Stepmother's Märchen|Seasons of Blossom|Return to Player
Doctor Elise: The Royal Lady with the Lamp|Positively Yours|I Am the Sorcerer King|Reality Quest|The Tutorial Is Too Tough!|Study Group|Absolute Sword Sense|Pigpen|The Legendary Moonlight Sculptor
Operation: True Love|Kill the Villainess|Hero Killer|See You in My 19th Life|The Lone Necromancer|DICE|Descent of the Demon Master|Get Schooled|The Villainess is a Marionette
The Second Coming of Gluttony|I Am the Real One|The Top Dungeon Farmer|My Daughter Is the Final Boss|Gosu|Lost in the Cloud|Killer Peter|Surviving Romance|Seoul Station's Necromancer
Marriage of Convenience|MEMORIZE|A Business Proposal|Heaven Official's Blessing|Grandmaster of Demonic Cultivation: Mo Dao Zu Shi=Mo Dao Zu Shi|Here U Are|Battle Through the Heavens|Soul Land
Versatile Mage|Release that Witch|Reverend Insanity|Lord of the Mysteries|I Am the Fated Villain|The Ravages of Time|Spare Me, Great Lord!|Hellbound=Rumbo al infierno|Bloodhounds|Pyramid Game
Navillera|Boyfriends.|Let's Play|Freaking Romance|Love Alarm|Orange Marmalade|The Uncanny Counter|A Good Day to Be a Dog|Semantic Error`,
    series: `Breaking Bad|Game of Thrones=Juego de tronos=Joc de trons~got|The Boys|The Bear|The Office|The Last of Us~tlou|The Walking Dead~twd|The Big Bang Theory~tbbt|The Sopranos=Los Soprano|The Wire
The Crown|The Mandalorian|The Witcher|The White Lotus|The Simpsons=Los Simpson|The Good Place|The Good Doctor|The Handmaid's Tale=El cuento de la criada=El conte de la serventa
The Queen's Gambit=Gambito de dama|The Umbrella Academy|The Pitt|The Penguin=El pingüino|The Studio|The Vampire Diaries=Crónicas vampíricas~tvd|One Piece|Stranger Things|Friends
Better Call Saul~bcs|La casa de papel=Money Heist~lcdp|House of the Dragon=La casa del dragón~hotd|House of Cards|House|How I Met Your Mother=Cómo conocí a vuestra madre~himym|Peaky Blinders
Black Mirror|Severance=Separación|Succession|Chernobyl|Dark|Lost=Perdidos|Sherlock|True Detective|Fargo|Mad Men|Narcos|Vikings=Vikingos|Dexter|Prison Break|Suits|Squid Game=El juego del calamar
Arcane|Andor|Wednesday=Miércoles|Bridgerton=Los Bridgerton|La que se avecina~lqsa|Aquí no hay quien viva~anhqv|Cuéntame cómo pasó|El Ministerio del Tiempo|Élite|Merlí|Ted Lasso
Brooklyn Nine-Nine~b99|Modern Family|Grey's Anatomy=Anatomía de Grey|Rick and Morty=Rick y Morty|South Park|Family Guy=Padre de familia|Futurama
Avatar: The Last Airbender=Avatar: La leyenda de Aang~atla|Attack on Titan=Ataque a los titanes=Shingeki no Kyojin~aot~snk|Death Note|Naruto
Demon Slayer=Guardianes de la noche=Kimetsu no Yaiba=Guardians de la nit|Jujutsu Kaisen~jjk|Fullmetal Alchemist: Brotherhood~fmab|Cowboy Bebop|Neon Genesis Evangelion|Hunter x Hunter~hxh
Dragon Ball=Bola de Drac|Dragon Ball Z=Bola de Drac Z|Chainsaw Man|Frieren|Spy x Family|Fallout|Shogun|Westworld|Mindhunter|Ozark|Homeland|Fleabag|Euphoria|Sex Education|Normal People
Band of Brothers=Hermanos de sangre|Rome=Roma|Outlander|Yellowstone|Yellowjackets|Slow Horses|Silo|Foundation=Fundación|For All Mankind=Para toda la humanidad|Invincible=Invencible|Reacher|Loki
WandaVision=Bruja Escarlata y Visión|Marvel's Daredevil=Daredevil|Gotham|The Flash|Arrow|Supernatural=Sobrenatural|Doctor Who|Twin Peaks|The X-Files=Expediente X|Seinfeld|Frasier|Scrubs|Community
Parks and Recreation|Gilmore Girls=Las chicas Gilmore|Desperate Housewives=Mujeres desesperadas|Emily in Paris=Emily en París|You|Lupin|Heartstopper|Baby Reindeer=Mi reno de peluche
Adolescence=Adolescencia|Ripley|Only Murders in the Building=Solo asesinatos en el edificio|Abbott Elementary=Colegio Abbott|Mr. Robot|Orange Is the New Black~oitnb|The Expanse
Battlestar Galactica|Firefly|Alice in Borderland|Kingdom|Crash Landing on You=Aterrizaje de emergencia en tu corazón|Pluribus
The Lord of the Rings: The Rings of Power=El señor de los anillos: Los anillos de poder=Los anillos de poder=The Rings of Power|A Knight of the Seven Kingdoms=El caballero de los Siete Reinos
3 Body Problem=El problema de los 3 cuerpos|Dune: Prophecy=Dune: La profecía|Alien: Earth=Alien: Planeta Tierra|IT: Welcome to Derry=IT: Bienvenidos a Derry|Cobra Kai|Paradise|Dept. Q
The Gentlemen|The Day of the Jackal=Chacal|The Diplomat=La diplomática|The Night Agent=El agente nocturno|Daredevil: Born Again|Dexter: Resurrection|Dexter: New Blood|Black Doves|Landman|MobLand
Shrinking|Hacks|Task|The Morning Show|Presumed Innocent=Presunto inocente|Dark Matter|Ahsoka|Gen V|Peacemaker=El pacificador|Watchmen|The Sandman|Good Omens=Buenos presagios|Lucifer
American Horror Story~ahs|The Haunting of Hill House=La maldición de Hill House|The Haunting of Bly Manor=La maldición de Bly Manor|Midnight Mass=Misa de medianoche
The Fall of the House of Usher=La caída de la Casa Usher|When They See Us=Así nos ven|Unbelievable=Creedme|Maid=La asistenta|Unorthodox|Big Little Lies|Sharp Objects=Heridas abiertas
Mare of Easttown|The Night Of|The Leftovers|Station Eleven=Estación Once|Dopesick|The Undoing|One Day=Siempre el mismo día|Nobody Wants This=Nadie quiere esto
A Man on the Inside=Un hombre infiltrado|I May Destroy You=Podría destruirte|Russian Doll=Muñeca rusa|Dead to Me=Muertos para mí|Never Have I Ever=Yo nunca|Atypical|Ginny & Georgia=Ginny y Georgia
The Summer I Turned Pretty=El verano en que me enamoré|Outer Banks|The End of the F***ing World|Skins|Misfits|Shameless|Riverdale|Gossip Girl|Pretty Little Liars=Pequeñas mentirosas~pll
13 Reasons Why=Por trece razones~13 razones~trece razones|Teen Wolf|The Originals=Los originales|The 100=Los 100|Once Upon a Time=Érase una vez|Smallville
Buffy the Vampire Slayer=Buffy, cazavampiros|Charmed=Embrujadas|Dawson's Creek=Dawson crece|The O.C.|One Tree Hill|Beverly Hills, 90210=Sensación de vivir|Sex and the City=Sexo en Nueva York~satc
And Just Like That...|Heroes|Fringe|Person of Interest|The Mentalist=El mentalista|Castle|Bones|Criminal Minds=Mentes criminales|CSI: Crime Scene Investigation=CSI: Las Vegas|CSI: Miami
CSI: NY=CSI: Nueva York|NCIS=Navy: Investigación criminal|Law & Order: Special Victims Unit=Ley y orden: Unidad de Víctimas Especiales~svu|Law & Order=Ley y orden|Hawaii Five-0=Hawái 5.0|24|Alias
Monk|Columbo=Colombo|Murder, She Wrote=Se ha escrito un crimen|How to Get Away with Murder=Cómo defender a un asesino~htgawm|Scandal|This Is Us|ER=Urgencias|The Good Wife|The Good Fight|Billions
Boardwalk Empire|The Americans|Sons of Anarchy=Hijos de la anarquía|Justified|Deadwood|Oz|Hannibal|Bates Motel|Penny Dreadful|True Blood|Orphan Black|Altered Carbon|The OA|Sense8|Black Sails
Spartacus|The Tudors=Los Tudor|The Borgias=Los Borgia|The Last Kingdom|Versailles=Versalles|Downton Abbey|Broadchurch|Luther|Line of Duty|Happy Valley|Bodyguard
Call the Midwife=¡Llama a la comadrona!|Bosch|The Lincoln Lawyer=El abogado del Lincoln|The Terminal List=La lista final|Tom Clancy's Jack Ryan=Jack Ryan|1883|1923|Tulsa King|Lioness|The Rookie
Chicago Fire|9-1-1|Station 19=Estación 19|Blue Bloods|The Blacklist|From|Manifest|Virgin River=Un lugar para soñar|Halo|The Pacific|Masters of the Air=Los amos del aire|Generation Kill
The Newsroom|Veep|Silicon Valley|Curb Your Enthusiasm=El show de Larry David|It's Always Sunny in Philadelphia=Colgados en Filadelfia~iasip|Arrested Development|30 Rock=Rockefeller Plaza
What We Do in the Shadows=Lo que hacemos en las sombras|Schitt's Creek|New Girl|2 Broke Girls=Dos chicas sin blanca|Two and a Half Men=Dos hombres y medio|Young Sheldon=El joven Sheldon
That '70s Show=Aquellos maravillosos 70|The Wonder Years=Aquellos maravillosos años|Malcolm in the Middle|Everybody Hates Chris=Todo el mundo odia a Chris
Everybody Loves Raymond=Todo el mundo quiere a Raymond|The Fresh Prince of Bel-Air=El príncipe de Bel-Air|Full House=Padres forzosos|Family Matters=Cosas de casa
Saved by the Bell=Salvados por la campana|The Nanny=La niñera|Married... with Children=Matrimonio con hijos|ALF|Cheers|The Golden Girls=Las chicas de oro|The IT Crowd=Los informáticos
Fawlty Towers=Hotel Fawlty|Yes Minister=Sí, ministro=Sí, ministre|'Allo 'Allo!|Mr. Bean|Red Dwarf=Enano Rojo=El nan roig|Knight Rider=El coche fantástico|The A-Team=El equipo A|MacGyver
Baywatch=Los vigilantes de la playa|Little House on the Prairie=La casa de la pradera|Miami Vice=Corrupción en Miami|Star Trek|Star Trek: The Next Generation=Star Trek: La nueva generación~tng
Star Trek: Strange New Worlds|Stargate SG-1|Black Books|The Book of Boba Fett=El libro de Boba Fett|Obi-Wan Kenobi|Star Wars: The Clone Wars=The Clone Wars=Las guerras clon|Star Wars Rebels
Star Wars: The Bad Batch=La remesa mala|Star Wars: Skeleton Crew|The Acolyte|Moon Knight=Caballero Luna|Hawkeye=Ojo de Halcón|The Falcon and the Winter Soldier=Falcon y el Soldado de Invierno
What If...?|She-Hulk: Attorney at Law=She-Hulk: Abogada Hulka|Ms. Marvel|Agatha All Along=Agatha, ¿quién si no?|Marvel's The Punisher=The Punisher|Marvel's Jessica Jones=Jessica Jones
Marvel's Luke Cage=Luke Cage|Marvel's Iron Fist=Iron Fist|Marvel's The Defenders=The Defenders|Marvel's Agents of S.H.I.E.L.D.=Agents of S.H.I.E.L.D.=Agentes de S.H.I.E.L.D.
Secret Invasion=Invasión secreta|X-Men '97|Titans|Doom Patrol|Supergirl|DC's Legends of Tomorrow=Legends of Tomorrow|Superman & Lois
Percy Jackson and the Olympians=Percy Jackson y los dioses del Olimpo|His Dark Materials=La materia oscura|The Wheel of Time=La rueda del tiempo|Shadow and Bone=Sombra y hueso|Locke & Key
A Series of Unfortunate Events=Una serie de catastróficas desdichas|Chilling Adventures of Sabrina=Las escalofriantes aventuras de Sabrina
Anne Rice's Interview with the Vampire=Interview with the Vampire=Entrevista con el vampiro|The Legend of Vox Machina=La leyenda de Vox Machina|Castlevania|Cyberpunk: Edgerunners|Blue Eye Samurai
Love, Death & Robots|Secret Level|BoJack Horseman|Big Mouth|American Dad!=Padre made in USA|Bob's Burgers|King of the Hill=El rey de la colina|Adventure Time=Hora de aventuras
Regular Show=Historias corrientes|Gravity Falls|Steven Universe|The Amazing World of Gumball=El asombroso mundo de Gumball|SpongeBob SquarePants=Bob Esponja|The Powerpuff Girls=Las Supernenas
Dexter's Laboratory=El laboratorio de Dexter|Courage the Cowardly Dog=Agallas, el perro cobarde|Phineas and Ferb=Phineas y Ferb|The Fairly OddParents=Los padrinos mágicos
The Legend of Korra=La leyenda de Korra~tlok|Batman: The Animated Series=Batman: La serie animada|Teen Titans|Ben 10|Bluey|Paw Patrol=La Patrulla Canina|Peppa Pig|Dragon Ball Super|Dragon Ball GT
Dragon Ball Kai|Dragon Ball Daima|Naruto: Shippuden|Boruto: Naruto Next Generations|My Hero Academia=Boku no Hero Academia~mha~bnha|One-Punch Man~opm|Bleach|Tokyo Ghoul|Vinland Saga|Blue Lock
Solo Leveling|Dandadan|Oshi no Ko|Haikyuu!!=Haikyu!!|Mob Psycho 100|Fullmetal Alchemist|Code Geass|Steins;Gate|Sword Art Online~sao|Re:Zero|Made in Abyss|Fairy Tail|Black Clover|Fire Force
The Seven Deadly Sins=Los siete pecados capitales=Nanatsu no Taizai|The Promised Neverland|Dr. Stone|Tokyo Revengers|Kaiju No. 8|Sakamoto Days|Gachiakuta
The Apothecary Diaries=Los diarios de la boticaria|Delicious in Dungeon=Tragones y mazmorras|JoJo's Bizarre Adventure|Berserk|Monster|Samurai Champloo|Gintama|Hellsing Ultimate
Kiseijuu: Sei no Kakuritsu=Parasyte|Psycho-Pass|Violet Evergarden|Shigatsu wa Kimi no Uso=Your Lie in April|Clannad|Toradora!|Boku Dake ga Inai Machi=Erased|Dororo|Beastars|Horimiya
Kaguya-sama: Love Is War|Mushoku Tensei|Overlord|That Time I Got Reincarnated as a Slime|Konosuba|No Game No Life|Bocchi the Rock!|Slam Dunk|Yu Yu Hakusho|Yu-Gi-Oh!|Inuyasha|Ranma ½=Ranma 1/2
Bishoujo Senshi Sailor Moon=Sailor Moon|Cardcaptor Sakura=Sakura, cazadora de cartas=Sakura, la caçadora de cartes|Captain Tsubasa=Oliver y Benji|Saint Seiya=Los Caballeros del Zodiaco
Detective Conan=Detectiu Conan|Doraemon|Crayon Shin-chan=Shin Chan|Pokémon|Digimon Adventure|Lupin III|Dr. Slump|Great Teacher Onizuka|Extraordinary Attorney Woo=Woo, una abogada extraordinaria
The Glory=La gloria|All of Us Are Dead=Estamos muertos|Vincenzo|Itaewon Class|Sweet Home|Hometown Cha-Cha-Cha|Business Proposal=Propuesta laboral|Queen of Tears=La reina de las lágrimas
When Life Gives You Tangerines=Si la vida te da mandarinas|Answer Me 1988=Reply 1988|Gomorra|My Brilliant Friend=La amiga estupenda|The Young Pope|Suburra|Dix pour cent=Call My Agent!
Le Bureau des Légendes=Oficina de infiltrados|Borgen|Bron / Broen=El puente|The Rain|1899|Barbarians=Bárbaros|Maxton Hall|Narcos: México|El Chapo|La casa de las flores|Rebelde|El Eternauta
El marginal|El encargado|Berlín|El internado|El internado: Las Cumbres|Vis a vis|Las chicas del cable|Gran Hotel|Velvet|Los Serrano|Los hombres de Paco|Física o química|Un paso adelante|Isabel
Águila Roja|El Príncipe|El tiempo entre costuras|Sin tetas no hay paraíso|Médico de familia|Compañeros|Periodistas|Farmacia de guardia|Verano azul|7 vidas|Aída|Hospital Central|El comisario
El barco|Los misterios de Laura|Allí abajo|Antidisturbios|Patria|Veneno|30 monedas|Hierro|La peste|La unidad|La mesías|Fariña|Entrevías|Valeria|Sky Rojo|Toy Boy|Machos alfa|El embarcadero
La catedral del mar|La novia gitana|Reina Roja|El caso Asunta|El cuerpo en llamas|Bienvenidos a Edén|Paquita Salas|Vota Juan|Nacho|Querer|Los años nuevos|Celeste|Poquita fe|Crims
Polseres vermelles=Pulseras rojas|Plats bruts|Nit i dia|La Riera|Ventdelplà|El cor de la ciutat|Com si fos ahir|Benvinguts a la família|Les de l'hoquei|Merlí: Sapere Aude
The Night Manager=El infiltrado|Death in Paradise=Crimen en el paraíso|The Gilded Age=La edad dorada|Mayor of Kingstown|Chicago P.D.|Chicago Med|The Orville|High Potential|Murderbot|Tracker
The Terror|Under the Dome=La cúpula|Survivor|Ghosts|Saturday Night Live|Stargate Atlantis|Banshee|Veronica Mars|Grimm|Babylon 5|Elementary|Taboo|Chuck|White Collar=Ladrón de guante blanco
Terminator: The Sarah Connor Chronicles=Terminator: Las crónicas de Sarah Connor|Clarkson's Farm=La granja de Clarkson|The Traitors|The Middle|Ray Donovan|Angel|Psych
The Man in the High Castle=El hombre en el castillo|Into the Badlands|Heated Rivalry=Más que rivales|Marvel's Agent Carter=Agent Carter=Agente Carter|Snowfall|Limitless|Preacher|Weeds
Midsomer Murders=Los asesinatos de Midsomer|Carnival Row|Revenge|Nikita|iZombie|Resident Alien|Numb3rs|Father Brown=El padre Brown
Murdoch Mysteries=Los misterios de Murdoch=Els misteris d'en Murdoch|SEAL Team|Gangs of London|The Recruit|Fear the Walking Dead|The Last Ship|American Gods|Mythic Quest|Legion|The Gifted
The Resident|Ratched|Monarch: Legacy of Monsters=Monarch: El legado de los monstruos|Will & Grace=Will y Grace|Kitchen Nightmares=Pesadilla en la cocina|Evil|Untamed=Indomable|Superstore
Magnum P.I.|S.W.A.T.|The Testaments=Los testamentos|The Following|BEEF=Bronca|Bodies|Twisted Metal|Bad Sisters|Atlanta|Girls|Citadel|Nine Perfect Strangers|Mr. & Mrs. Smith=Sr. y Sra. Smith
Resident Evil|The Chosen|Industry|The Stand|Empire|Marvel Zombies|Echo|Ironheart|Wonder Man|Lanterns|Harry Potter|Blade Runner 2099|Jupiter's Legacy|Kaos|Zero Day=Día cero
The Residence=La residencia|Sirens=Sirenas|Dying for Sex|Say Nothing=No digas nada|Disclaimer|Lady in the Lake|Harlan Coben's Fool Me Once=Fool Me Once=Engaños
The Perfect Couple=La pareja perfecta|Monsters: The Lyle and Erik Menendez Story|Dahmer - Monster: The Jeffrey Dahmer Story=Dahmer|Inventing Anna=¿Quién es Anna?|The Watcher=Vigilante|Clickbait
Behind Her Eyes=Detrás de sus ojos|Harlan Coben's The Stranger=The Stranger=No hables con extraños|The Outsider=El visitante|Warrior Nun=La monja guerrera|The King of Queens=El rey de Queens
The Sinner|Manhunt|Making a Murderer|Tiger King|The Last Dance=El último baile|Formula 1: Drive to Survive=Drive to Survive|Chef's Table|Planet Earth=Planeta Tierra|Cosmos
The Kominsky Method=El método Kominsky|Grace and Frankie=Grace y Frankie|Derry Girls|Please Like Me|Looking|It's a Sin|Pose|Queer as Folk|The L Word|Skam|Skam France|Young Royals|Control Z|Glee
Victorious|iCarly|Hannah Montana|Wizards of Waverly Place=Los magos de Waverly Place|Violetta|Soy Luna|H2O: Just Add Water|Bonanza|Dallas|Dynasty=Dinastía
The Twilight Zone=La dimensión desconocida|Alfred Hitchcock Presents=Alfred Hitchcock presenta|Tales from the Crypt=Historias de la cripta|Xena: Warrior Princess=Xena, la princesa guerrera
Sabrina, the Teenage Witch=Sabrina, cosas de brujas|Sister, Sister=Cosas de hermanas|Step by Step=Paso a paso|Home Improvement=Un chapuzas en casa|Mad About You=Loco por ti|Ally McBeal|Nip/Tuck
Six Feet Under=A dos metros bajo tierra|The Shield|The Killing|Forbrydelsen|Wallander|Kastanjemanden=El caso Hartung|Ragnarok|Deutschland|Babylon Berlin
Unsere Mütter, unsere Väter=Hijos del Tercer Reich|Vikings: Valhalla=Vikingos: Valhalla|Marco Polo|The Great|The Serpent Queen|Wolf Hall|Poldark|Pride and Prejudice=Orgullo y prejuicio
Anne with an E|Heartland|The Americas|Physical: 100=Fuerza bruta: 100|Devil May Cry|Tomb Raider: The Legend of Lara Croft=Tomb Raider: La leyenda de Lara Croft
The Cuphead Show!=¡El show de Cuphead!~cuphead|DOTA: Dragon's Blood=DOTA: Sangre de dragón|Splinter Cell: Deathwatch|Sonic Prime`,
    peliculas: `El Padrino|El señor de los anillos~esdla|El caballero oscuro|El viaje de Chihiro|El club de la lucha|El rey león|El silencio de los corderos|El laberinto del fauno|El show de Truman
El gran Lebowski|El resplandor|El castillo ambulante|El hoyo|Interstellar|Inception|Origen|Dune|Oppenheimer|Barbie|Pulp Fiction|The Matrix=Matrix|The Godfather|The Dark Knight
The Lord of the Rings~lotr|The Shawshank Redemption|The Truman Show|The Shining|The Substance|The Batman|Star Wars|Star Trek|Harry Potter|Titanic|Avatar|Avengers: Endgame|Vengadores: Endgame
Spider-Man|Spirited Away|Parasite|Parásitos|Gladiator|Joker|Fight Club|Forrest Gump|Goodfellas|Uno de los nuestros|Whiplash|La La Land|La lista de Schindler|La vida es bella|La princesa Mononoke
La sociedad de la nieve|La sustancia|La naranja mecánica|La milla verde|La cosa|Los juegos del hambre|Los intocables|Malditos bastardos|Django desencadenado|Kill Bill|Reservoir Dogs|Seven|Se7en
Shutter Island|Memento|Tenet|Dunkerque|Mad Max: Fury Road|Blade Runner|Alien|Aliens|Terminator|Jurassic Park|Parque Jurásico|Indiana Jones|Regreso al futuro|Back to the Future|Toy Story|Coco|Up
Ratatouille|WALL-E|Buscando a Nemo|Inside Out|Del revés|Shrek|Frozen|Encanto|Your Name|Akira|Mi vecino Totoro|Oldboy|Amélie|Volver|Todo sobre mi madre|Mar adentro|Ocho apellidos vascos|Campeones
As bestas|Her|Hereditary|Midsommar|Get Out|Déjame salir|Nope|Top Gun: Maverick|John Wick|Mission: Impossible|Misión: Imposible|Casino Royale|Skyfall|No es país para viejos|There Will Be Blood
El pianista|Psicosis|Vértigo|Casablanca|Ciudadano Kane|2001: A Space Odyssey|2001: Una odisea del espacio|Apocalypse Now|Taxi Driver|Scarface|Heat|Drive|Everything Everywhere All at Once
Todo a la vez en todas partes|Poor Things|Pobres criaturas|Anora|Cónclave|Past Lives|Vidas pasadas|Aftersun|Knives Out|Puñales por la espalda|Deadpool|Black Panther|Iron Man
Guardianes de la galaxia|Guardians of the Galaxy|Logan|Wicked|Moana|Vaiana|KPop Demon Hunters|Sinners|Los pecadores|Blade Runner 2049|Prometheus|Alien: Romulus|Alien: Covenant|Predator: Badlands
RoboCop|Rocky|Creed|Rambo|Grease|Dirty Dancing|Pretty Woman|Notting Hill|Love Actually|El diario de Bridget Jones|Moulin Rouge|Chicago|Cabaret|Mamma Mia!|West Side Story|Saltburn|Babylon|Tár|Elvis
Bohemian Rhapsody|Rocketman|A Complete Unknown|Maestro|Ferrari|Rush|F1: La película|Gran Turismo|Civil War|Mad Max|Gladiator II|Napoleón|Casino|Gangs of New York|Zodiac|Mank|Jackie Brown
Death Proof|Trainspotting|Fargo|Barton Fink|Magnolia|Boogie Nights|The Master|Licorice Pizza|Birdman|Babel|Amores perros|Roma|Gravity|Y tu mamá también|Frankenstein|Hellboy|Pacific Rim
El espinazo del diablo|Cronos|Doctor Strange|Thor|Thor: Ragnarok|Thor: Love and Thunder|Ant-Man|Eternals|The Marvels|Thunderbolts*|Black Panther: Wakanda Forever|Vengadores: Doomsday|Venom|X-Men
Spider-Man: No Way Home|Spider-Man: Homecoming|Spider-Man: Brand New Day|The Amazing Spider-Man|Batman Begins|Batman|Superman|Supergirl|Wonder Woman|Aquaman|The Flash|Shazam!|Joker: Folie à Deux
Watchmen|300|Sin City|Cars|Soul|Luca|Elemental|Lightyear|Onward|Elio|Hoppers|Big Hero 6|Hércules|Mulán|Aladdín|Pocahontas|Peter Pan|Dumbo|Bambi|Fantasía|Lilo & Stitch|Madagascar|Kung Fu Panda
Los Minions|Canta|Mascotas|Trolls|Hotel Transilvania|Wallace y Gromit: La maldición de las verduras|Perfect Blue|Paprika|Suzume|Una voz silenciosa|A Silent Voice|El niño y la bestia|Belle
Mirai, mi hermana pequeña|Porco Rosso|Dragon Ball Super: Broly|One Piece Film: Red|Jujutsu Kaisen 0|Chainsaw Man: La película. El arco de Reze|The First Slam Dunk|Look Back|It|It: Capítulo 2
Annabelle|Insidious|Sinister|Saw|Scream|Halloween|Posesión infernal|Paranormal Activity|Smile|Barbarian|Longlegs|Weapons|Pearl|Nosferatu|Train to Busan|Zombieland|Terrifier|M3GAN
Five Nights at Freddy's|Babadook|It Follows|Cube|Hellraiser|Poltergeist|Suspiria|Amadeus|Braveheart|Alejandro Magno|Lawrence de Arabia|Ben-Hur|Espartaco|Cleopatra|Doctor Zhivago|Gandhi
Philadelphia|Nacido el 4 de julio|American Beauty|American History X|American Psycho|American Pie|American Gangster|Apolo 13|1917|Platoon|Múnich|Lincoln|Argo|Spotlight|Moneyball|Steve Jobs|Moonlight|Nomadland|CODA
Green Book|Belfast|Jojo Rabbit|Drive My Car|Perfect Days|Monstruo|Burning|Decision to Leave|Memories of Murder|The Host|Okja|Mickey 17|Lady Bird|Barbarella|Call Me by Your Name|Carol
Brokeback Mountain|Close|Hamnet|Marty Supreme|Bugonia|Emilia Pérez|The Brutalist|A Real Pain|El agente secreto|Fast & Furious|Fast X|Transformers|Jurassic World|Crepúsculo|Divergente
Torrente, el brazo tonto de la ley|Torrente presidente|Ace Ventura|Zoolander|Borat|Ted|Scary Movie|Gremlins|Karate Kid|Independence Day|Armageddon|Twister|Twisters|2012|Con Air|Kick-Ass
Baby Driver|Nobody|Bullet Train|Oblivion|Elysium|District 9|Ex Machina|Moon|Sunshine|Gattaca|Minority Report|Desafío total|Predestination|Looper|Donnie Darko|Stalker|Solaris|Metrópolis|Persona
Fanny y Alexander|Ran|Rashomon|Yojimbo|Cuentos de Tokio|La dolce vita|Ocho y medio|Cinema Paradiso|La gran belleza|Los cuatrocientos golpes|Jules y Jim|El odio|Delicatessen
Bienvenidos a Belleville|Intacto|Thelma y Louise|Lost in Translation|Match Point|Midnight in Paris|Annie Hall|Manhattan|Vicky Cristina Barcelona|Mystic River|Million Dollar Baby|Gran Torino
El francotirador|Sully|Training Day|Collateral|Ali|Nightcrawler|Sicario|Wind River|Prisioneros|Enemy|Incendies|Hell or High Water|Sound of Metal|Juno|Superman Returns|King Kong|Godzilla
Godzilla Minus One|Godzilla y Kong: El nuevo imperio|Warcraft: El origen|Tomb Raider|Resident Evil|Uncharted|Five Nights at Freddy's 2|Los Croods|Los Pitufos|Astérix y Obélix: Misión Cleopatra
Las aventuras de Tintín: El secreto del unicornio|Zipi y Zape y el club de la canica|Mortadelo y Filemón contra Jimmy el Cachondo|REC|Tesis|Abre los ojos|Ágora|Celda 211|La isla mínima
Tarde para la ira|El reino|Que Dios nos perdone|Modelo 77|Contratiempo|El cuerpo|Durante la tormenta|Perfectos desconocidos|Truman|Carmina o revienta|Verano 1993|Estiu 1993|Alcarràs
La trinchera infinita|Handia|Mientras dure la guerra|El buen patrón|Los lunes al sol|Barrio|Princesas|Cinco lobitos|20.000 especies de abejas|Robot Dreams|La estrella azul|El 47|Casa en flames
Casa en llamas|La infiltrada|Soy Nevenka|Segundo premio|Sirāt|Los domingos|Romería|Sorda|La cena|El día de la bestia|La comunidad|Airbag|Amanece, que no es poco|El verdugo|Plácido
Bienvenido, Míster Marshall|La vaquilla|Los santos inocentes|El espíritu de la colmena|Cría cuervos|Belle Époque|¡Átame!|La mala educación|Los abrazos rotos|Julieta|Madres paralelas
La habitación de al lado|Padre no hay más que uno|Pa negre|Pan negro|Eva|Palmeras en la nieve|Tres metros sobre el cielo|Lo imposible|Diecisiete|La boda de Rosa|Las niñas|Creatura|Saben aquell
Cerrar los ojos|La virgen roja|El maestro que prometió el mar|El mestre que va prometre el mar|Mamífera|Ocho apellidos catalanes|Superlópez|El secreto de Vera Drake|La llamada
Kiki, el amor se hace|Fe de etarras|El bar|Las brujas de Zugarramurdi|Balada triste de trompeta|Salvador (Puig Antich)|El Bola|Te doy mis ojos|Solas|Los amantes del Círculo Polar|Lucía y el sexo
Vacas|La ardilla roja|Jamón, jamón|Nueve reinas|El hijo de la novia|Luna de Avellaneda|Argentina, 1985|El clan|Kamchatka|Plata quemada|Whisky|La teta asustada|Una mujer fantástica|El club|Ema
Roma, ciudad abierta|Silent Hill|Assassin's Creed|Borderlands|Doom|Max Payne|Hitman|Tetris|Predator: La presa=Prey|The Room|Control|Mortal Kombat|Street Fighter: La última batalla=Street Fighter
Monster Hunter|Need for Speed|Until Dawn|Angry Birds: La película=The Angry Birds Movie|Prince of Persia: Las arenas del tiempo=Prince of Persia: The Sands of Time
Pokémon: Detective Pikachu=Detective Pikachu|Una película de Minecraft=A Minecraft Movie~minecraft`,
    videojuegos: `Elden Ring|The Legend of Zelda: Breath of the Wild~botw|The Legend of Zelda: Tears of the Kingdom~totk|The Legend of Zelda: Ocarina of Time~oot|The Witcher 3: Wild Hunt|The Last of Us~tlou
The Last of Us Part II~tlou2|The Elder Scrolls V: Skyrim~Skyrim|Red Dead Redemption 2~rdr2~rdr|Red Dead Redemption~rdr|Grand Theft Auto V~GTA V~GTA 5|Grand Theft Auto VI~GTA VI~GTA 6
Grand Theft Auto: San Andreas~GTA San Andreas|Grand Theft Auto: Vice City~GTA Vice City|Grand Theft Auto IV~GTA IV~GTA 4|God of War~gow|God of War Ragnarök|Dark Souls~ds1|Dark Souls II~ds2
Dark Souls III~ds3|Bloodborne|Sekiro: Shadows Die Twice|Demon's Souls|Elden Ring Nightreign|Hollow Knight|Hollow Knight: Silksong|Hades|Hades II|Celeste|Stardew Valley|Minecraft|Terraria
Baldur's Gate 3~bg3|Cyberpunk 2077|Portal|Portal 2|Half-Life|Half-Life 2~hl2|Half-Life: Alyx|Super Mario Odyssey|Super Mario Bros.|Super Mario Bros. Wonder|Super Mario Galaxy|Super Mario Galaxy 2
Super Mario 64|Super Mario World|Super Mario Sunshine|Super Mario Maker 2|Super Mario RPG|Paper Mario|Mario Kart 8 Deluxe~mk8|Mario Kart World|Mario Kart Wii|Mario Party Superstars
Luigi's Mansion 3|Animal Crossing: New Horizons~acnh|Animal Crossing: New Leaf|Pokémon Red and Blue=Pokémon Rojo y Azul|Pokémon Yellow=Pokémon Amarillo|Pokémon Gold and Silver=Pokémon Oro y Plata
Pokémon Ruby and Sapphire=Pokémon Rubí y Zafiro|Pokémon Emerald=Pokémon Esmeralda|Pokémon FireRed and LeafGreen=Pokémon Rojo Fuego y Verde Hoja|Pokémon Diamond and Pearl=Pokémon Diamante y Perla
Pokémon Platinum=Pokémon Platino|Pokémon HeartGold and SoulSilver=Pokémon Oro HeartGold y Plata SoulSilver|Pokémon Black and White=Pokémon Negro y Blanco|Pokémon X and Y=Pokémon X e Y
Pokémon Sun and Moon=Pokémon Sol y Luna|Pokémon Sword and Shield=Pokémon Espada y Escudo|Pokémon Scarlet and Violet=Pokémon Escarlata y Púrpura|Pokémon Legends: Arceus=Leyendas Pokémon: Arceus
Pokémon Legends: Z-A=Leyendas Pokémon: Z-A|Pokémon Go|Metroid Dread|Metroid Prime|Super Metroid|Super Smash Bros. Ultimate~ssbu|Super Smash Bros. Melee|Splatoon 3|Fire Emblem: Three Houses~fe3h
Fire Emblem Awakening|Xenoblade Chronicles|Final Fantasy VII~ff7~ffvii|Final Fantasy VII Remake|Final Fantasy VII Rebirth|Final Fantasy VIII|Final Fantasy IX|Final Fantasy X~ffx~ff10
Final Fantasy XII|Final Fantasy XIII|Final Fantasy XIV~ff14~ffxiv|Final Fantasy XV~ff15~ffxv|Final Fantasy XVI~ff16~ffxvi|Kingdom Hearts|Kingdom Hearts II~kh2|Kingdom Hearts III|Persona 5
Persona 5 Royal~p5r|Persona 4 Golden|Persona 3 Reload|Metaphor: ReFantazio|Shin Megami Tensei V|NieR: Automata|NieR Replicant|Chrono Trigger|Dragon Quest XI|Dragon Quest VIII|Octopath Traveler
Resident Evil|Resident Evil 2~re2|Resident Evil 3: Nemesis|Resident Evil 4~re4|Resident Evil 5|Resident Evil 7: Biohazard|Resident Evil Village~re8|Resident Evil Requiem|Silent Hill|Silent Hill 2
Silent Hill f|Metal Gear Solid~mgs|Metal Gear Solid 2: Sons of Liberty|Metal Gear Solid 3: Snake Eater|Metal Gear Solid V: The Phantom Pain~mgsv|Metal Gear Rising: Revengeance|Death Stranding
Death Stranding 2: On the Beach|Horizon Zero Dawn|Horizon Forbidden West|Ghost of Tsushima|Ghost of Yōtei|Marvel's Spider-Man|Marvel's Spider-Man 2|Marvel's Spider-Man: Miles Morales
Marvel's Wolverine|Marvel Rivals|Uncharted: Drake's Fortune=Uncharted: El tesoro de Drake|Uncharted 2: Among Thieves=Uncharted 2: El reino de los ladrones
Uncharted 4: A Thief's End=Uncharted 4: El desenlace del ladrón|Astro Bot|Ratchet & Clank|Jak and Daxter|Crash Bandicoot|Spyro the Dragon|Returnal|Days Gone|Detroit: Become Human|Heavy Rain
BioShock|BioShock 2|BioShock Infinite|Mass Effect|Mass Effect 2~me2|Mass Effect 3|Dragon Age: Origins|Dragon Age: Inquisition|Star Wars Jedi: Fallen Order|Star Wars Jedi: Survivor
Star Wars Battlefront II|Star Wars: Knights of the Old Republic~kotor|Fallout: New Vegas|Fallout 3|Fallout 4|The Elder Scrolls IV: Oblivion~Oblivion|The Elder Scrolls III: Morrowind~Morrowind
The Elder Scrolls Online|Starfield|Doom|Doom Eternal|Doom: The Dark Ages|Quake|Wolfenstein: The New Order|Dishonored|Dishonored 2|Prey|Deathloop|Halo: Combat Evolved|Halo 3|Halo: Reach
Halo Infinite|Gears of War|Forza Horizon 5|Forza Horizon 6|Gran Turismo 7|Assetto Corsa|F1 25|Trackmania|TrackMania Nations Forever|Mirror's Edge|Need for Speed: Most Wanted
Need for Speed: Underground 2|Burnout Paradise|Assassin's Creed|Assassin's Creed II|Assassin's Creed: Brotherhood|Assassin's Creed IV: Black Flag|Assassin's Creed Origins|Assassin's Creed Odyssey
Assassin's Creed Valhalla|Assassin's Creed Shadows|Far Cry 3|Far Cry 5|Tom Clancy's Rainbow Six Siege~Rainbow Six Siege|Watch Dogs
Prince of Persia: The Sands of Time=Prince of Persia: Las arenas del tiempo|Prince of Persia: The Lost Crown|Rayman Legends|Call of Duty: Modern Warfare|Call of Duty 4: Modern Warfare
Call of Duty: Modern Warfare 2|Call of Duty: Black Ops|Call of Duty: Black Ops 6|Call of Duty: Warzone~Warzone|Battlefield 1|Battlefield 4|Battlefield 6|Titanfall 2|Counter-Strike 2~cs2
Counter-Strike: Global Offensive~csgo|Counter-Strike|League of Legends~lol|Teamfight Tactics~tft|Dota 2|Valorant|Overwatch|Overwatch 2|Team Fortress 2~tf2|Fortnite|Apex Legends|PUBG: Battlegrounds
Rocket League|Among Us|Fall Guys|Roblox|Genshin Impact|Honkai: Star Rail~hsr|Zenless Zone Zero~zzz|Wuthering Waves|World of Warcraft~wow|Hearthstone|Diablo II|Diablo III|Diablo IV
Path of Exile~poe|Path of Exile 2|StarCraft|StarCraft II|Warcraft III|Clash Royale|Clash of Clans|Brawl Stars|Candy Crush Saga|Angry Birds|Plants vs. Zombies|Age of Empires|Age of Empires II
Age of Empires IV|Age of Mythology|Civilization V|Civilization VI|Civilization VII|Crusader Kings III|Europa Universalis IV|Europa Universalis V|Hearts of Iron IV|Stellaris|Victoria 3
Total War: Warhammer III|Total War: Rome II|XCOM: Enemy Unknown|XCOM 2|Company of Heroes|Commandos: Behind Enemy Lines|Commandos 2: Men of Courage|The Sims|The Sims 2=Los Sims 2
The Sims 3=Los Sims 3|The Sims 4=Los Sims 4|SimCity|Cities: Skylines|RollerCoaster Tycoon|Planet Coaster|Theme Hospital|Two Point Hospital|Football Manager|EA Sports FC 26|EA Sports FC 25|FIFA 23
Pro Evolution Soccer|NBA 2K26|Tony Hawk's Pro Skater 1 + 2|Wii Sports|Factorio|Satisfactory|Dyson Sphere Program|RimWorld|Oxygen Not Included|Subnautica|Subnautica: Below Zero|Subnautica 2
No Man's Sky|Valheim|Rust|ARK: Survival Evolved|The Forest|Sons of the Forest|Grounded|Raft|Don't Starve|Don't Starve Together|Project Zomboid|7 Days to Die|DayZ|Dying Light|Dying Light 2
Dead Island 2|Left 4 Dead|Left 4 Dead 2~l4d2|Garry's Mod|Outer Wilds|Disco Elysium|Undertale|Deltarune|Cuphead|Ori and the Blind Forest|Ori and the Will of the Wisps|Inside|Limbo|Little Nightmares
Little Nightmares II|Firewatch|Journey|Shadow of the Colossus|Ico|The Last Guardian|Okami|What Remains of Edith Finch|Return of the Obra Dinn|Papers, Please|To the Moon|Life Is Strange
The Walking Dead|The Wolf Among Us|Stray|Slay the Spire|Slay the Spire 2|Balatro|Vampire Survivors|Dead Cells|The Binding of Isaac|The Binding of Isaac: Rebirth|Risk of Rain 2|Enter the Gungeon
Hotline Miami|Katana Zero|Spelunky|Spelunky 2|Noita|FTL: Faster Than Light|Into the Breach|Darkest Dungeon|Cult of the Lamb|Dredge|Dave the Diver|Slime Rancher|Overcooked|Overcooked! 2|Unrailed!
Human: Fall Flat|Gang Beasts|Stick Fight: The Game|It Takes Two|Split Fiction|A Way Out|Clair Obscur: Expedition 33~Expedition 33|Black Myth: Wukong|Lies of P|Nioh 2|Monster Hunter: World~mhw
Monster Hunter Rise|Monster Hunter Wilds|Devil May Cry|Devil May Cry 5|Bayonetta|Street Fighter II|Street Fighter 6|Tekken 7|Tekken 8|Mortal Kombat 11|Mortal Kombat 1|Dragon Ball FighterZ
Dragon Ball Z: Kakarot|Dragon Ball Z: Budokai Tenkaichi 3|Dragon Ball: Sparking! Zero|Dragon Ball Xenoverse 2|Naruto Shippuden: Ultimate Ninja Storm 4|One Piece Odyssey|Alan Wake|Alan Wake 2
Control|Max Payne|L.A. Noire|Bully|Mafia|Mafia II|Mafia: The Old Country|Sleeping Dogs|Just Cause 3|Saints Row IV|Batman: Arkham Asylum|Batman: Arkham City|Batman: Arkham Knight
Middle-earth: Shadow of Mordor=La Tierra Media: Sombras de Mordor|Tomb Raider|Rise of the Tomb Raider|Shadow of the Tomb Raider|Indiana Jones and the Great Circle=Indiana Jones y el Gran Círculo
Hitman|Hitman 3|Metro 2033|Metro Exodus|S.T.A.L.K.E.R.: Shadow of Chernobyl|S.T.A.L.K.E.R. 2: Heart of Chornobyl|Borderlands|Borderlands 2|Borderlands 3|Borderlands 4|Helldivers 2
Deep Rock Galactic|Warframe|Destiny 2|Payday 2|Palworld|Lethal Company|Phasmophobia|R.E.P.O.|Peak|Schedule I|Content Warning|Dead by Daylight|Five Nights at Freddy's~fnaf|Outlast
Amnesia: The Dark Descent|SOMA|Alien: Isolation|Dead Space|The Evil Within|Hogwarts Legacy|Sea of Thieves|Skull and Bones|Donkey Kong Bananza|Donkey Kong Country
Donkey Kong Country: Tropical Freeze|Kirby and the Forgotten Land=Kirby y la tierra olvidada|Kirby Air Riders|Pikmin 4|Bowser's Fury|Captain Toad: Treasure Tracker
The Legend of Zelda: The Wind Waker|The Legend of Zelda: Twilight Princess|The Legend of Zelda: Majora's Mask|The Legend of Zelda: A Link to the Past|The Legend of Zelda: Link's Awakening
The Legend of Zelda: Skyward Sword|The Legend of Zelda: Echoes of Wisdom|Tetris|Tetris Effect|Pac-Man|Space Invaders|Sonic the Hedgehog|Sonic Mania|Sonic Frontiers
Castlevania: Symphony of the Night|Contra|Metal Slug|Monkey Island 2: LeChuck's Revenge|The Secret of Monkey Island|Return to Monkey Island|Day of the Tentacle|Grim Fandango|Broken Sword
Professor Layton and the Curious Village=El profesor Layton y la villa misteriosa|Phoenix Wright: Ace Attorney|Danganronpa: Trigger Happy Havoc|Doki Doki Literature Club!|Blue Prince|Animal Well
Tunic|Inscryption|Pizza Tower|Blasphemous|Blasphemous 2|Gris|Neva|Nine Sols|Signalis|Omori|Citizen Sleeper|Kentucky Route Zero|Untitled Goose Game|A Short Hike|Unpacking|PowerWash Simulator
Euro Truck Simulator 2|Microsoft Flight Simulator|Farming Simulator 25|Goat Simulator|Kerbal Space Program|Beat Saber|Pistol Whip|Just Dance 2026|Guitar Hero III: Legends of Rock|Rock Band
Dispatch|Kingdom Come: Deliverance|Kingdom Come: Deliverance II|Avowed|Divinity: Original Sin II|Pillars of Eternity|Pentiment|Planescape: Torment|Neverwinter Nights|Gothic
Mount & Blade II: Bannerlord|For Honor|Chivalry 2|Hunt: Showdown|Escape from Tarkov|Arc Raiders|The Finals|Smite|Paladins|Brawlhalla|MultiVersus|Yakuza: Like a Dragon|Yakuza 0
Like a Dragon: Infinite Wealth|Judgment|Shenmue|Sifu|Hi-Fi Rush|Psychonauts 2|Pathologic 2|Scorn|Stellar Blade|The First Berserker: Khazan|Crimson Desert|Pragmata|007 First Light|The Outer Worlds
The Outer Worlds 2|Atomic Heart|A Plague Tale: Innocence|A Plague Tale: Requiem|Hellblade: Senua's Sacrifice|Senua's Saga: Hellblade II|Ryse: Son of Rome|Sunset Overdrive|Quantum Break|Cocoon
Viewfinder|The Talos Principle|The Witness|Braid|Fez|Baba Is You|Super Meat Boy|Geometry Dash|Shovel Knight|Axiom Verge|Guacamelee!|Owlboy|Eastward|Sea of Stars|Chained Echoes|Moonlighter
Graveyard Keeper|My Time at Portia|Coral Island|Spiritfarer|Potion Craft|Dome Keeper|Core Keeper|V Rising|Enshrouded|Once Human|Abiotic Factor|Manor Lords|Frostpunk|Frostpunk 2|This War of Mine
Anno 1800|Banished|Against the Storm|Northgard|They Are Billions|Bloons TD 6|Kingdom Rush|Super Auto Pets|Marvel Snap|Magic: The Gathering Arena|Yu-Gi-Oh! Master Duel|Gwent|Monopoly Go!|Wordle
BeamNG.drive|American Truck Simulator|Totally Accurate Battle Simulator|Teardown|Mount & Blade: Warband|Castle Crashers|Brotato|South Park: The Stick of Truth=South Park: La vara de la verdad
South Park: The Fractured but Whole=South Park: Retaguardia en peligro|A Hat in Time|Medieval II: Total War|Bastion|Dorfromantik|Lego Star Wars: The Complete Saga=LEGO Star Wars: La saga completa
Lego Star Wars: The Skywalker Saga=LEGO Star Wars: La saga Skywalker|The Room|Chants of Sennaar|Neon White|Deus Ex|Deus Ex: Human Revolution|Psychonauts|Broforce|Killing Floor|Slay the Princess
The Case of the Golden Idol|Stronghold Crusader|Steins;Gate|Cookie Clicker|Kenshi|Mouthwashing|Ultimate Chicken Horse|Keep Talking and Nobody Explodes|Two Point Museum|My Friend Pedro`,
    libros: `Harry Potter y la piedra filosofal|El nombre del viento|El señor de los anillos~esdla|El hobbit|El principito|El código Da Vinci|El alquimista|El problema de los tres cuerpos|El imperio final
El camino de los reyes|El cuento de la criada|El Quijote|El juego de Ender|El psicoanalista|El infinito en un junco|El temor de un hombre sabio|Don Quijote de la Mancha|Dune|1984|Un mundo feliz
Fahrenheit 451|Cien años de soledad|Crónica de una muerte anunciada|Rebelión en la granja|La sombra del viento|La ladrona de libros|La carretera|La comunidad del anillo|La metamorfosis
La casa de los espíritus|La asistenta|La catedral del mar|La paciente silenciosa|Los pilares de la Tierra|Los juegos del hambre|Los hombres que no amaban a las mujeres|Los miserables
Juego de tronos|Orgullo y prejuicio|Crimen y castigo|Matar a un ruiseñor|It|Carrie|Misery|Drácula|Frankenstein|Proyecto Hail Mary|El marciano|Fundación|Neuromante|Hyperion|Sapiens|Hábitos atómicos
Pensar rápido, pensar despacio|Atomic Habits|Mistborn|The Way of Kings|The Name of the Wind|The Lord of the Rings~lotr|The Hobbit|The Hunger Games|The Great Gatsby|The Martian|The Housemaid
The Silent Patient|Project Hail Mary|Percy Jackson|Alas de sangre|Fourth Wing|Una corte de rosas y espinas|A Court of Thorns and Roses|Tokio blues|Kafka en la orilla|Patria|Reina roja
La reina roja|Nada|Invisible|Mirall trencat|La plaça del Diamant|Canto jo i la muntanya balla|Solitud|Terra baixa|Tirant lo Blanc|Lord of the Mysteries|Reverend Insanity|Shadow Slave
Ready Player One|American Gods|Good Omens|Neverwhere|Coraline|Eragon|Crepúsculo|Divergente|Bajo la misma estrella|Romeo y Julieta|Hamlet|La Odisea=Odisea|La Ilíada|Meditaciones
El arte de la guerra|El hombre en busca de sentido|Loba negra|Rey blanco|Todo arde|Todo vuelve|Todo muere|Mentira|El paciente|Cicatriz|La chica de nieve|El juego del alma
El día que se perdió la cordura|El día que se perdió el amor|El cuco de cristal|La grieta del silencio|Todo lo que sucedió con Miranda Huff|El guardián invisible|Legado en los huesos
Ofrenda a la tormenta|Todo esto te daré|Esperando al diluvio|El silencio de la ciudad blanca|Los ritos del agua|Los señores del tiempo|La novia gitana|La red púrpura|La nena|Las madres|El clan
La bestia|El Infierno|El tiempo entre costuras|La templanza|Sira|Palmeras en la nieve|El prisionero del cielo|El juego del ángel|El laberinto de los espíritus|Marina|El príncipe de la niebla
Los herederos de la tierra|La mano de Fátima|El médico|Un mundo sin fin|Una columna de fuego|Las tinieblas y el alba|La armadura de la luz|La caída de los gigantes|El invierno del mundo
El umbral de la eternidad|La isla de la mujer dormida|El capitán Alatriste|La tabla de Flandes|El club Dumas|La reina del sur|Línea de fuego|El pintor de batallas|Soldados de Salamina
Anatomía de un instante|Terra Alta|El hereje|El camino|Los santos inocentes|Cinco horas con Mario|La colmena|La familia de Pascual Duarte|La Regenta|Fortunata y Jacinta|Luces de bohemia
La casa de Bernarda Alba|Bodas de sangre|Romancero gitano|Campos de Castilla|Niebla|San Manuel Bueno, mártir|El árbol de la ciencia|La vida es sueño|Fuenteovejuna|La Celestina|Lazarillo de Tormes
Rimas y leyendas|Platero y yo|El amor en los tiempos del cólera|El coronel no tiene quien le escriba|Del amor y otros demonios|La hojarasca|Rayuela|Ficciones|El Aleph|Pedro Páramo
La ciudad y los perros|La fiesta del Chivo|Conversación en La Catedral|Como agua para chocolate|Los detectives salvajes|2666|El túnel|Sobre héroes y tumbas|La tregua
Las venas abiertas de América Latina|Paula|Eva Luna|Largo pétalo de mar|Violeta|La ciudad de las bestias|Santa Evita|Distancia de rescate|Nuestra parte de noche|Las cosas que perdimos en el fuego
La mala costumbre|Panza de burro|Lectura fácil|Los asquerosos|Ordesa|Feria|La buena letra|Crematorio|En la orilla|El dolor de los demás|Las malas|Simón|La península de las casas vacías|Maite
El barón rampante|Si una noche de invierno un viajero|Las ciudades invisibles|El nombre de la rosa|El péndulo de Foucault|La amiga estupenda|Un mal nombre|Los días del abandono|Seda|Novecento
Océano mar|Suave es la noche|El gran Gatsby|El guardián entre el centeno|En el camino|Trampa 22|Lolita|Pálido fuego|La campana de cristal|Beloved|El color púrpura|Las uvas de la ira
Al este del Edén|El ruido y la furia|Mientras agonizo|El viejo y el mar|Fiesta|París era una fiesta|Moby Dick|Bartleby, el escribiente|La letra escarlata|Las aventuras de Tom Sawyer
Las aventuras de Huckleberry Finn|La llamada de lo salvaje|Colmillo Blanco|Walden|Jane Eyre|Emma|Persuasión|Oliver Twist|David Copperfield|Cuento de Navidad|Historia de dos ciudades|Middlemarch
El corazón de las tinieblas|Otra vuelta de tuerca|La señora Dalloway|Al faro|Orlando|Una habitación propia|Ulises|Dublineses|Retrato del artista adolescente|Esperando a Godot|Macbeth|Otelo
El rey Lear|El sueño de una noche de verano|La tempestad|La Divina Comedia|El príncipe|Decamerón|Fausto|Las penas del joven Werther|Así habló Zaratustra|El lobo estepario|Siddhartha|Demian
La montaña mágica|Muerte en Venecia|El tambor de hojalata|El perfume|Momo|La historia interminable|Sin novedad en el frente|Carta de una desconocida|Novela de ajedrez|El mundo de ayer
El hombre sin atributos|En busca del tiempo perdido|Madame Bovary|Rojo y negro|El extranjero|La peste|La náusea|El segundo sexo|Nana|Germinal|Nuestra Señora de París|Los tres mosqueteros
Cyrano de Bergerac|Viaje al centro de la Tierra|La vuelta al mundo en ochenta días|El Horla|Bella del Señor|Los hermanos Karamázov|El idiota|El jugador|Noches blancas|Memorias del subsuelo
La muerte de Iván Ilich|El maestro y Margarita|Doctor Zhivago|Archipiélago Gulag|Un día en la vida de Iván Denísovich|La insoportable levedad del ser|La broma|El proceso|El castillo|Harry Potter
El color de la magia|Mort|Guardias, ¡guardias!|Canción de hielo y fuego|Elantris|Trenza del mar Esmeralda|Yumi y el pintor de pesadillas|El hombre iluminado|Escuadrón|Skyward|Steelheart
Los jardines de la Luna|Las crónicas de Narnia|La materia oscura|Luces del norte|Memorias de Idhún|La emperatriz de los Etéreos|Todas las hadas del reino|El libro de los portales
Donde los árboles cantan|Finis Mundi|La puerta de los tres cerrojos|Trono de cristal|Una corte de niebla y furia|Una corte de alas y ruina|Una corte de llamas plateadas|Casa de tierra y sangre
Alas de hierro|Alas de ónix|De sangre y cenizas|El príncipe cruel|El rey malvado|La reina de nada|Seis de cuervos|Sombra y hueso|El puente de los asesinos|Powerless|Un cuento perfecto
La vida invisible de Addie LaRue|Una magia más oscura|Una obsesión perversa|Babel|Yellowface=Amarilla|La guerra de la amapola|El priorato del naranjo|Circe|La canción de Aquiles
El club del crimen de los jueves|El jueves siguiente|Asesinato en el Orient Express|Muerte en el Nilo|Diez negritos|Y no quedó ninguno|El asesinato de Roger Ackroyd|Estudio en escarlata
El perro de los Baskerville|El signo de los cuatro|El sueño eterno|El largo adiós|El halcón maltés|A sangre fría|El talento de Mr. Ripley|Extraños en un tren|El silencio de los corderos
El dragón rojo|Perdida|La chica del tren|Heridas abiertas|La chica que soñaba con una cerilla y un bidón de gasolina|La reina en el palacio de las corrientes de aire|El muñeco de nieve
La verdad sobre el caso Harry Quebert|El enigma de la habitación 622|Un animal salvaje|El caso Alaska Sanders|El libro de los Baltimore|El secreto de la asistenta|La asistenta te vigila
El profesor|La profesora|Nunca mientas|Ángeles y demonios|Inferno|Origen|El símbolo perdido|El último secreto|El resplandor|Cementerio de animales|Doctor Sueño|El visitante|La milla verde|22/11/63
Apocalipsis|Mientras escribo|El Instituto|Holly|Billy Summers|El misterio de Salem's Lot|La zona muerta|Cujo|En las montañas de la locura|La llamada de Cthulhu|El horror de Dunwich|Soy leyenda
La máquina del tiempo|La guerra de los mundos|El hombre invisible|La isla del doctor Moreau|Yo, robot|Los propios dioses|El fin de la eternidad|Crónicas marcianas|El hombre ilustrado
2001: Una odisea espacial|Cita con Rama|Solaris|Ubik|El hombre en el castillo|¿Sueñan los androides con ovejas eléctricas?|Snow Crash|Contacto|Cosmos|El bosque oscuro|El fin de la muerte|Artemis
Hijos del tiempo|La mano izquierda de la oscuridad|Los desposeídos|Kindred|La parábola del sembrador|Proyecto Silverview|El mesías de Dune|Hijos de Dune|La naranja mecánica|El señor de las moscas
El club de la lucha|American Psycho|Trainspotting|Alta fidelidad|Matadero cinco|La broma infinita|Libertad|Las correcciones|Meridiano de sangre|No es país para viejos|Todos los hermosos caballos
Tan poca vida|El secreto|El jilguero|Stoner|Klara y el Sol|Nunca me abandones|Los restos del día|1Q84|Crónica del pájaro que da cuerda al mundo|La ciudad y sus muros inciertos
El fin del mundo y un despiadado país de las maravillas|Al sur de la frontera, al oeste del sol|After Dark|De qué hablo cuando hablo de correr|Indigno de ser humano|Kokoro|Soy un gato
El rumor del oleaje|Confesiones de una máscara|País de nieve|La dependienta|La vegetariana|Actos humanos|Imposible decir adiós|Pachinko|Antes de que se enfríe el café
La biblioteca de la medianoche|La vida contada por un sapiens a un neandertal|El hombre que amaba a los perros|Gente normal|Conversaciones entre amigos|Intermezzo|Dónde estás, mundo bello
Los siete maridos de Evelyn Hugo|Todos quieren a Daisy Jones|Lecciones de química|La chica salvaje|La delicadeza|La elegancia del erizo|Una educación|El castillo de cristal|Cometas en el cielo
Mil soles espléndidos|El niño con el pijama de rayas|El diario de Ana Frank|La lista de Schindler|El tatuador de Auschwitz|Si esto es un hombre|El lector|Maus|Persépolis|Romper el círculo|Verity
Volver a empezar|Confesiones|La hipótesis del amor|Rompiendo el hielo|A dos metros de ti|Tres metros sobre el cielo|After|A través de mi ventana|Culpa mía|Culpa tuya|Culpa nuestra|Heartstopper
Boulevard|Nosotros en la luna|Todo lo que nunca fuimos|Valeria|Cincuenta sombras de Grey|Twisted Love|Rojo, blanco y sangre azul|Aristóteles y Dante descubren los secretos del universo
Con amor, Simon|Al final mueren los dos|Las ventajas de ser un marginado|La lección de August|Matilda|Charlie y la fábrica de chocolate|Las brujas|El grúfalo|Donde viven los monstruos
La isla del tesoro|Peter Pan|Pinocho|Alicia en el país de las maravillas|El libro de la selva|El jardín secreto|Ana de las Tejas Verdes|Mujercitas|Heidi|Manolito Gafotas|Diario de Greg
Los futbolísimos|Las aventuras del capitán Calzoncillos|El poder del ahora|Los cuatro acuerdos|El monje que vendió su Ferrari|Padre rico, padre pobre|Cómo ganar amigos e influir sobre las personas
Los siete hábitos de la gente altamente efectiva|El sutil arte de que (casi todo) te importe una mierda|El club de las 5 de la mañana|Piense y hágase rico|La psicología del dinero
Las 48 leyes del poder|Cómo hacer que te pasen cosas buenas|Encuentra tu persona vitamina|Inteligencia emocional|El cuerpo lleva la cuenta|Mindset|Ikigai|Invicto|Homo Deus
21 lecciones para el siglo XXI|Nexus|Breve historia del tiempo|El gen egoísta|El origen de las especies|El mundo y sus demonios|Armas, gérmenes y acero|Una breve historia de casi todo|Factfulness
La doctrina del shock|El capital|Manifiesto comunista|El contrato social|Vigilar y castigar|La sociedad del cansancio|El mito de Sísifo|Más allá del bien y del mal|El Anticristo
Apología de Sócrates|La República|Ética a Nicómaco|Cartas a Lucilio|De la brevedad de la vida|SPQR|Yo, Julia|Y Julia retó a los dioses|Africanus|Roma soy yo|Maldita Roma|Los tres mundos
Yo, Claudio|Memorias de Adriano|Sinuhé el egipcio|Mecanoscrit del segon origen|Aloma|La mort i la primavera|Quanta, quanta guerra…|El quadern gris|Incerta glòria|Bearn o la sala de les nines
Camí de sirga|Pedra de tartera|Jo confesso|Les veus del Pamano|Consumits pel foc|La pell freda|Pandora al Congo|Victus|Permagel|Boulder|Mamut|Et vaig donar ulls i vas mirar les tenebres
El perquè de tot plegat|Vuitanta-sis contes|Cròniques de la veritat oculta|La pregària a Santa Clara|Els sots feréstecs|Josafat|Laura a la ciutat dels sants|Vida privada|La bogeria
L'auca del senyor Esteve|Mar i cel|L'Atlàntida|Canigó|Llibre d'Evast e Blanquerna|Curial e Güelfa|Lo somni|Mort de dama|El mar|El carrer de les Camèlies|La salvatge|Olor de colònia
Els jugadors de whist|La casa de foc|Crim de sang|El cafè de la Marina|Nocilla Dream|El petit príncep=El principito|El vigilant en el camp de sègol=El guardián entre el centeno
Joc de trons=Juego de tronos|El nom del vent=El nombre del viento|Els pilars de la terra=Los pilares de la Tierra|El conte de la serventa=El cuento de la criada
Els jocs de la fam=Los juegos del hambre|Harry Potter i la pedra filosofal=Harry Potter y la piedra filosofal|El senyor dels anells=El señor de los anillos|L'ombra del vent=La sombra del viento
L'amiga genial=La amiga estupenda|Pilar Prim|La filla del mar|Maria Rosa`
  };

  /* → [{ n: nombre, k: su clave, k2: la clave sin la «s» de «Assassin's» (si la tiene), pide: por cuál se pregunta, corto: es una abreviatura,
     saga: se llama así por su saga («Dune 2», «Star Wars: Episodio V»), obra: [todos sus nombres] }], de la obra más conocida a la menos, con los nombres de cada una seguidos */
  var hechas = {}, obras = {};   /* obras: categoría|clave → los nombres de esa */
  MR.famosas = function (categoria) {
    if (hechas[categoria]) return hechas[categoria];
    var l = hechas[categoria] = [], puesto = 0;
    function apuntar(nombres, cortos, pide, saga) {
      /* (si alguno de sus nombres ya estaba, es la misma obra: se juntan, y los demás se le añaden) */
      var todos = nombres.concat(cortos), obra = null;
      todos.forEach(function (n) {
        var o = obras[categoria + "|" + MR.claveTitulo(n)];
        if (!o || o === obra) return;
        if (!obra) { obra = o; return; }
        obra.puesto = Math.min(obra.puesto, o.puesto);
        o.forEach(function (x) { x.obra = obra; obra.push(x); obras[categoria + "|" + x.k] = obra; });
      });
      if (!obra) { obra = []; obra.puesto = puesto++; }
      todos.forEach(function (n, i) {
        var k = MR.claveTitulo(n), k2 = MR.claveTitulo(MR.sinPosesivo(n)), x = { n: n, k: k, k2: k2 !== k ? k2 : "", pide: pide || n, corto: i >= nombres.length, saga: !!saga && i > 0, obra: obra };
        if (obras[categoria + "|" + k]) return;
        obras[categoria + "|" + k] = obra;
        obra.push(x); l.push(x);
      });
    }
    (L[categoria] || "").split(/[|\n]/).filter(Boolean).forEach(function (x) {
      var cortos = x.split("~"), nombres = cortos.shift().split("=");
      apuntar(nombres, cortos, nombres[0]);
    });
    /* detrás, las de titulos.js: Wikipedia y Open Library saben los dos nombres, así que se pregunta por el que se escriba */
    MR.parejas(categoria).forEach(function (dos) { apuntar(dos, []); });
    /* y las de sagas.js: «Dune 2» es como se abrevia «Dune: Parte Dos» (y «Toy Story 2» no abrevia nada) */
    MR.sagas(categoria).forEach(function (s) {
      s.titulos.forEach(function (t, i) {
        if (t[0]) apuntar(t, s.nombres.map(function (n) { return n + " " + (i + 1); }).filter(function (n) { return MR.claveObra(n) !== MR.claveObra(t[0]); }), t[0], true);
      });
    });
    /* (un nombre que se ha sabido después, «Brave New World», va con su obra: tan arriba como ella) */
    l.sort(function (a, b) { return a.obra.puesto - b.obra.puesto; });
    return l;
  };
  /* Cómo se escribe aquí el título de una obra conocida que llega con esas mismas letras («EL SEÑOR DE LOS ANILLOS», «Habitos atomicos»);
     "" si no es ninguna. */
  MR.escritoAqui = function (categoria, titulo) {
    var k = MR.claveTitulo(titulo);
    MR.famosas(categoria);
    var x = (obras[categoria + "|" + k] || []).filter(function (y) { return y.k === k && !y.corto; })[0];
    return x ? x.n : "";
  };
  /* Los demás nombres de una obra conocida: «Squid Game» → «El juego del calamar», y al revés. deSaga: solo los que tiene por su número
     («Dune: Parte Dos» → «Dune 2»), o todos si ese es uno de ellos. */
  MR.nombresDe = function (categoria, titulo, deSaga) {
    var k = MR.claveTitulo(titulo);
    MR.famosas(categoria);
    var l = obras[categoria + "|" + k] || [], todos = !deSaga || l.some(function (x) { return x.k === k && x.saga; });
    return l.filter(function (x) { return x.k !== k && (todos || x.saga); }).map(function (x) { return x.n; });
  };
})();
