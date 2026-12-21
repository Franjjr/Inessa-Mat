export type Shelf = 'language' | 'english' | 'science' | 'history'
export type Letter = { title: string; tip: string; transfer: string; pairs: string[][] }
function card(title: string, tip: string, transfer: string, rows: string): Letter {
  return { title, tip, transfer, pairs: rows.split('|').map((p) => p.split('=')) }
}
const c = card
// Each shelf is indexed by school year. Every collection can be played in both directions.
export const shelves: Record<Shelf, Letter[][]> = {
  language: [
    [
      c(
        'El sonido inicial',
        'Di la palabra muy despacio. Escucha cómo empieza.',
        '¿Qué otra palabra empieza como luna?',
        'sol=S|luna=L|mano=M|pato=P',
      ),
      c(
        'Cada dibujo con su palabra',
        'Nombra el dibujo y busca su primera letra.',
        'Dibuja algo que empiece por la misma letra que sol.',
        '🐱=gato|🐶=perro|🌙=luna|☀️=sol',
      ),
    ],
    [
      c(
        'El tren de las sílabas',
        'Da una palmada por cada sílaba.',
        'Da palmadas al decir tu nombre. ¿Cuántas sílabas tiene?',
        'sol=1 sílaba|mesa=2 sílabas|pelota=3 sílabas|mariposa=4 sílabas',
      ),
      c(
        'El bosque al revés',
        'Imagina que todo cambia a lo contrario.',
        '¿Cómo dirías lo contrario de «la caja está abierta»?',
        'alto=bajo|frío=caliente|dentro=fuera|lejos=cerca',
      ),
      c(
        'Una y muchas',
        'Escucha el final. ¿Añades s o es? En pez, la z cambia a c.',
        'Si tengo dos lápices y regalo uno, ¿cómo digo lo que me queda?',
        'flor=flores|gato=gatos|pez=peces|reloj=relojes',
      ),
      c(
        'La carta de los sonidos',
        'Para que suene fuerte entre vocales se escriben dos erres.',
        'Di «pero» y «perro». ¿Qué cambia en el sonido y en el significado?',
        'Una fruta con semillas=pera|Un animal que ladra=perro|Vale mucho dinero=caro|Tiene ruedas y se tira de él=carro',
      ),
    ],
    [
      c(
        'El reloj de los verbos',
        'Busca la pista de tiempo en la terminación.',
        'Cuenta algo que hiciste ayer. ¿Cómo lo dirías si fuera mañana?',
        'ayer=nadé|ahora mismo=estoy nadando|mañana=nadaré|todos los lunes suelo=nadar',
      ),
      c(
        'La pandilla de palabras',
        'Busca qué nombra, qué describe y qué indica acción.',
        'Describe un animal con un nombre, un adjetivo y un verbo.',
        'bosque=nombre|verde=adjetivo|saltar=verbo|los=artículo',
      ),
      c(
        'Vecinos de significado',
        'Busca otra manera de decir lo mismo.',
        'Di «El perro es veloz» sin usar la palabra veloz.',
        'veloz=rápido|alegre=contento|sencillo=fácil|enorme=gigante',
      ),
    ],
    [
      c(
        'El golpe de voz',
        'Di cada palabra con fuerza en su sílaba tónica.',
        'Di «canto» y «cantó». ¿Cómo cambia la historia al mover el golpe de voz?',
        'camión=aguda|árbol=llana|pájaro=esdrújula|cuéntamelo=sobresdrújula',
      ),
      c(
        'Piezas de palabras',
        'Busca la palabra que queda si quitas el prefijo.',
        'Inventa una frase en la que alguien tenga que rehacer algo.',
        'deshacer=des-|releer=re-|imposible=im-|submarino=sub-',
      ),
      c(
        'El teatro de los pronombres',
        '¿Quién habla, a quién habla y de quién habla?',
        'Cuenta lo que hiciste con otra persona. ¿Qué pronombre usarías para las dos?',
        'tú=segunda persona singular|ellas=tercera persona plural|nosotros=primera persona plural|yo=primera persona singular',
      ),
    ],
    [
      c(
        'El taller del verbo',
        'Busca quién realiza la acción y cuándo.',
        '¿Cómo contarías en pasado algo que hoy haces con tu clase?',
        'cantábamos=nosotros, pasado|cantaréis=vosotros, futuro|cantas=tú, presente|cantarán=ellos, futuro',
      ),
      c(
        'El puente entre frases',
        'Piensa si unes, eliges, explicas una causa o marcas un contraste.',
        'Une «Quiero salir» y «Está lloviendo» de dos maneras. ¿Cambia el sentido?',
        'y=suma|o=alternativa|pero=contraste|porque=causa',
      ),
    ],
    [
      c(
        'El buzón de las figuras',
        'Piensa qué recurso da vida, exagera, identifica o compara.',
        'Describe el río como si fuera una persona. ¿Qué diría?',
        'El viento me susurra=personificación|Esperé mil años=hipérbole|Sus ojos son luceros=metáfora|Brilla como el sol=comparación',
      ),
      c(
        'Mensajes con intención',
        'Distingue lo que se pide de lo que se afirma, desea o pregunta.',
        'Convierte «Hay sitio» en una pregunta y después en un deseo.',
        'Cierra la ventana.=orden|Ojalá nieve.=deseo|¿Vendrás?=pregunta|Está nevando.=afirmación',
      ),
    ],
  ],
  english: [
    [
      c(
        'My pets',
        'Mira el animal y recuerda cómo se llama.',
        'Imita un animal. ¿Quién adivina su nombre en inglés?',
        '🐶=dog|🐱=cat|🐟=fish|🐰=rabbit',
      ),
      c(
        'Colours',
        'Busca el nombre del color.',
        'Elige un color en inglés y busca dos cosas de ese color.',
        '🔴=red|🟢=green|🔵=blue|🟡=yellow',
      ),
    ],
    [
      c(
        'At school',
        'Imagina que preparas tu mochila.',
        '¿Qué llevas hoy en la mochila? Nombra dos cosas en inglés.',
        'lápiz=pencil|libro=book|regla=ruler|goma=eraser',
      ),
      c(
        'Picnic',
        'Di en inglés qué llevarías para merendar.',
        'Prepara una merienda imaginaria y pide algo en inglés.',
        '🍎=apple|🍌=banana|🥛=milk|🍞=bread',
      ),
      c(
        'My body',
        'Señala en tu cuerpo lo que nombramos.',
        'Di en inglés una parte del cuerpo para que otra persona la señale.',
        'ojo=eye|mano=hand|nariz=nose|pie=foot',
      ),
      c(
        'Hello!',
        'Piensa en qué momento dirías cada frase.',
        'Imagina que llegas a clase y te prestan un lápiz. ¿Qué dos cosas dirías en inglés?',
        'Buenos días=Good morning|Gracias=Thank you|Hasta luego=See you later|Buenas noches al dormir=Good night',
      ),
    ],
    [
      c(
        'Where is it?',
        'Imagina una pelota y una caja.',
        'Esconde un lápiz cerca de una caja. Da una pista en inglés para encontrarlo.',
        'debajo de=under|encima de, en contacto=on|dentro de=in|detrás de=behind',
      ),
      c(
        'Can you?',
        'Fíjate en la acción y en la palabra que indica si puedes.',
        'Pregunta en inglés si tu compañero sabe nadar. ¿Qué podría responder?',
        'Sé nadar=I can swim|No sé volar=I cannot fly|¿Sabes saltar?=Can you jump?|Sé correr=I can run',
      ),
      c(
        'The weather',
        'Mira por la ventana e imagina el tiempo.',
        'Mira por la ventana. ¿Cómo explicarías en inglés el tiempo de hoy?',
        'Hace sol=It is sunny|Llueve=It is raining|Nieva=It is snowing|Hace viento=It is windy',
      ),
    ],
    [
      c(
        'At the station',
        'Fíjate en si necesitas saber el lugar, la hora, el precio o quién viene.',
        'Necesitas comprar un billete. ¿Qué preguntarías en inglés para saber su precio?',
        '¿Dónde?=Where?|¿Cuándo?=When?|¿Cuánto cuesta?=How much is it?|¿Quién?=Who?',
      ),
      c(
        'Right now',
        'Busca quién realiza la acción y qué está haciendo.',
        'Representa una acción y pide que la describan en inglés mientras la haces.',
        'Estoy leyendo=I am reading|Ella corre ahora=She is running|Están jugando=They are playing|Estamos comiendo=We are eating',
      ),
      c(
        'My day',
        'Piensa en el orden de un día de colegio.',
        'Cuenta en inglés dos cosas que haces al levantarte.',
        'Me despierto=I wake up|Desayuno=I have breakfast|Voy al colegio=I go to school|Me acuesto=I go to bed',
      ),
    ],
    [
      c(
        'Yesterday',
        'Busca la forma del pasado de cada verbo.',
        'Elige dos verbos y cuenta en inglés algo que pasó ayer.',
        'go=went|eat=ate|see=saw|take=took',
      ),
      c(
        'Comparing tracks',
        'Algunos comparativos cambian por completo.',
        'Compara dos cosas de tu habitación en inglés.',
        'big=bigger|small=smaller|good=better|bad=worse',
      ),
    ],
    [
      c(
        'The trip',
        'Piensa si la acción ya pasó, ocurre ahora o está planeada.',
        'Cuenta un viaje en inglés como si ya hubiera ocurrido y después como un plan.',
        'Fui=I went|Estoy yendo=I am going|Iré=I will go|Ya he ido=I have already gone',
      ),
      c(
        'The rule book',
        'Distingue consejo, permiso, obligación y prohibición.',
        'Inventa una norma para la biblioteca en inglés. ¿Es una sugerencia o una obligación?',
        'Deberías descansar=You should rest|Puedes entrar=You may enter|Debes esperar=You must wait|No debes tocarlo=You must not touch it',
      ),
    ],
  ],
  science: [
    [
      c(
        'Los cinco sentidos',
        'Imagina qué parte del cuerpo utilizas.',
        '¿Qué sentidos puedes usar para reconocer una naranja?',
        'ver=ojos|oler=nariz|oír=oídos|saborear=lengua',
      ),
      c(
        '¿Quién deja la pista?',
        'Piensa en la voz de cada animal.',
        'Imita a un animal. ¿Qué pista darías si no pudieras hacer ruido?',
        '🐶=ladra|🐱=maúlla|🐮=muge|🐸=croa',
      ),
    ],
    [
      c(
        'El huerto de Rana',
        'Recorre la planta desde la tierra hasta la flor.',
        'Si una planta pierde todas las hojas, ¿qué trabajo le costará hacer?',
        'raíz=absorbe agua del suelo|tallo=sostiene las hojas|hoja=capta luz para fabricar alimento|fruto=protege las semillas',
      ),
      c(
        'El equipaje animal',
        'Fíjate en lo que cubre su cuerpo.',
        'Una gallina no vuela muy lejos. ¿Qué pista da su cuerpo para saber que es un ave?',
        'gorrión=plumas|gato=pelo|sardina=escamas|rana=piel desnuda y húmeda',
      ),
      c(
        'La bolsa de materiales',
        'Piensa de qué está hecha cada cosa.',
        'Busca algo de metal y algo de madera. ¿Qué cambiaría si intercambiaran sus materiales?',
        'jersey de oveja=lana|ventana transparente de cristal=vidrio|mesa de pino=madera|lata de aluminio=metal',
      ),
      c(
        'La vuelta al año',
        'Imagina las estaciones del año en España.',
        'Si hoy empieza el otoño, ¿qué estación acaba de terminar?',
        'Después del invierno=primavera|Después de la primavera=verano|Después del verano=otoño|Después del otoño=invierno',
      ),
    ],
    [
      c(
        'Viaje de una gota',
        'Sigue al agua cuando gana o pierde calor.',
        '¿Por qué aparecen gotitas por fuera de un vaso muy frío?',
        'hielo a agua líquida=fusión|agua líquida a hielo=solidificación|vapor a gotas=condensación|agua líquida a vapor en la superficie=evaporación',
      ),
      c(
        'El refugio de animales',
        'Busca la familia de cada vertebrado.',
        '¿Un animal que vive en el agua siempre es un pez? Busca un ejemplo.',
        'delfín=mamífero|lagarto=reptil|salamandra=anfibio|pingüino=ave',
      ),
      c(
        'El cuerpo en marcha',
        'Relaciona cada órgano con su trabajo.',
        'Después de correr, ¿qué notas en tu respiración y en tu corazón?',
        'corazón=bombea sangre|pulmones=intercambian gases|estómago=mezcla y digiere alimentos|cerebro=coordina acciones',
      ),
    ],
    [
      c(
        'La cadena del bosque',
        'Sigue la energía desde la planta hasta sus consumidores.',
        '¿Qué podría pasar con los conejos si faltara hierba en el bosque?',
        'hierba=productor|conejo que come hierba=consumidor primario|zorro que come al conejo=consumidor secundario|hongo que descompone restos=descomponedor',
      ),
      c(
        'Máquinas de la cabaña',
        'Imagina el movimiento y el punto de apoyo.',
        '¿Cómo subirías una caja con ruedas a un escalón sin levantarla?',
        'balancín=palanca|rampa=plano inclinado|rueda con cuerda para izar=polea|cilindro con rosca en espiral=tornillo',
      ),
      c(
        'El mapa del río',
        'Sigue el agua desde que nace hasta que llega al mar.',
        '¿Dónde buscarías el nacimiento de un río si estás junto a su desembocadura?',
        'donde empieza=nacimiento|terreno por donde corre=cauce|río que desemboca en otro=afluente|donde termina=desembocadura',
      ),
    ],
    [
      c(
        'El laboratorio',
        'Distingue cómo separar cada mezcla.',
        '¿Cómo separarías arena y sal mezcladas usando también agua?',
        'arena y agua=filtración|sal disuelta para recuperar la sal=evaporación|aceite y agua en dos capas=decantación|hierro y arena=imantación',
      ),
      c(
        'Energía del paisaje',
        '¿Qué recurso mueve cada instalación?',
        'Elige entre un lugar con viento y otro soleado. ¿Qué instalación construirías allí?',
        'viento=eólica|luz del sol=solar fotovoltaica|agua de un embalse=hidráulica|calor interno terrestre=geotérmica',
      ),
    ],
    [
      c(
        'Una célula vegetal',
        'Piensa en la tarea de cada estructura.',
        'Si una célula pierde sus cloroplastos, ¿qué función ya no podría realizar?',
        'núcleo=contiene la mayor parte del ADN|cloroplasto=realiza la fotosíntesis|membrana=regula la entrada y salida|pared celular=aporta rigidez externa',
      ),
      c(
        'El circuito',
        'Sigue el camino de la corriente.',
        'Una bombilla no se enciende. ¿Qué partes del dibujo de un circuito revisarías?',
        'pila=aporta energía eléctrica|cable=conduce la corriente entre piezas|interruptor=abre o cierra el circuito|bombilla=produce luz',
      ),
    ],
  ],
  history: [
    [
      c(
        'El álbum de mi vida',
        'Imagina el paso del tiempo en una persona.',
        '¿Qué sabes hacer ahora que no podías hacer de bebé?',
        'al nacer=bebé|etapa de primaria=infancia|entre infancia y edad adulta=adolescencia|después de la edad adulta=vejez',
      ),
      c(
        'El calendario',
        'Piensa en el día en el que estás.',
        'Si mañana es martes, ¿qué día fue ayer?',
        'día anterior=ayer|este día=hoy|día siguiente=mañana|dos días después de hoy=pasado mañana',
      ),
    ],
    [
      c(
        'El baúl de los recuerdos',
        '¿Qué pista usarías para averiguar cada cosa?',
        '¿Qué guardarías en una caja para enseñar cómo es tu colegio dentro de diez años?',
        'ver una cara del pasado=fotografía|escuchar una voz antigua=grabación de sonido|leer un mensaje enviado en papel=carta|ver una calle desde arriba en un plano=mapa',
      ),
      c(
        'Antes y ahora',
        'Busca dos objetos con un uso parecido.',
        '¿Cómo enviarías un mensaje a alguien de otra ciudad si no hubiera teléfonos?',
        'vela=bombilla|carro de caballos=coche|pluma para escribir=bolígrafo|reloj de arena=cronómetro digital',
      ),
      c(
        'La familia de Ana',
        'Dibuja los parentescos empezando por Ana.',
        'Dibuja un árbol familiar inventado. ¿Quiénes son primos entre sí?',
        'madre de su padre=abuela|hermano de su madre=tío|hija de su tía=prima|padre de su abuelo=bisabuelo',
      ),
      c(
        '¿Cuánto tiempo pasó?',
        'Piensa en el calendario y agrupa los días.',
        'Si una foto tiene dos décadas, ¿cuántos años tiene?',
        '7 días=semana|12 meses=año|10 años=década|100 años=siglo',
      ),
    ],
    [
      c(
        'El museo de las fuentes',
        '¿Es un relato hablado, un objeto, una imagen o un texto?',
        '¿Cómo comprobarías un recuerdo de alguien de tu barrio con otra fuente?',
        'entrevista hablada=oral|diario escrito=escrita|dibujo de una ciudad=gráfica|vasija=material',
      ),
      c(
        'Medimos el pasado',
        'Cuenta cuántos años reúne cada unidad.',
        '¿En qué unidad medirías la edad de una casa antigua? ¿Y la de una civilización?',
        '10 años=década|100 años=siglo|1000 años=milenio|5 años=lustro',
      ),
      c(
        'La aldea antigua',
        'Piensa qué oficio hace falta en cada tarea.',
        'Una aldea necesita guardar grano en vasijas. ¿Qué oficios colaborarían?',
        'dar forma al barro=alfarería|cultivar trigo=agricultura|criar ovejas=ganadería|hacer telas=tejido',
      ),
    ],
    [
      c(
        'Viaje por las edades',
        'Relaciona cada pista con su época en la historia europea.',
        'Ordena una fábrica de vapor, un castillo feudal y una calzada romana por su época.',
        'primeros agricultores del Neolítico=Prehistoria|Imperio romano de Occidente=Edad Antigua|castillos feudales=Edad Media|Revolución industrial=Edad Contemporánea',
      ),
      c(
        'Una ciudad romana',
        '¿Para qué se usaba cada construcción?',
        'Si una ciudad romana crecía lejos de un río, ¿cómo podía recibir agua?',
        'acueducto=llevar agua|termas=baños públicos|calzada=viajar por tierra|anfiteatro=espectáculos en la arena',
      ),
      c(
        'La villa medieval',
        'Imagina qué lugar visitarías para cada tarea.',
        'Sigue el viaje del trigo desde el campo hasta un puesto de pan. ¿Por dónde pasa?',
        'moler grano=molino|intercambiar mercancías=mercado|defender la población=muralla|trabajar el hierro=fragua',
      ),
    ],
    [
      c(
        'Del año al siglo',
        'Los siglos empiezan en un año acabado en 01 y terminan en 00.',
        '¿Pertenecen 1800 y 1801 al mismo siglo? Explica por qué.',
        '1492=XV|1600=XVI|1789=XVIII|1812=XIX',
      ),
      c(
        'Taller de exploración',
        'Piensa para qué se usaba cada objeto.',
        'Si dos viajeros llevan una brújula y una carta náutica, ¿para qué sirve cada una?',
        'brújula=orientarse al norte|imprenta=reproducir textos|catalejo=ver a lo lejos|carta náutica=trazar una ruta por mar',
      ),
    ],
    [
      c(
        'Huellas del cambio',
        'Identifica qué transformación describe cada pista.',
        '¿Qué cambios esperarías en una ciudad al abrir muchas fábricas?',
        'producción en fábricas=industrialización|traslado del campo a la ciudad=éxodo rural|derecho a votar=sufragio|crecimiento de las ciudades=urbanización',
      ),
      c(
        'El archivo municipal',
        'Elige la fuente más directa para cada pregunta.',
        '¿Cómo investigarías si tu calle tenía otro nombre hace cien años?',
        'habitantes registrados=padrón|trazado de las calles=plano urbano|noticias de un día=periódico|acuerdos de una reunión=acta',
      ),
    ],
  ],
}
