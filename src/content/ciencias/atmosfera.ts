/* Las capas de la atmósfera (spec §4.2): sus cinco capas, el cuento «El ascensor del cielo», la explicación modelo y el
   banco de preguntas. Texto original. Ciencia correcta a grandes rasgos para 4.º: el tiempo (nubes, lluvia, viento) está en
   la troposfera; la capa de ozono, en la estratosfera, y los aviones grandes vuelan por su parte baja; la mesosfera es la
   más fría y en ella se queman las estrellas fugaces (piedrecitas del espacio); la termosfera es muy caliente, con auroras y
   la Estación Espacial; en la exosfera van satélites y el aire se acaba poco a poco. Cada `why` explica el porqué con
   palabras de una niña de 8 años. */
import type { ScienceBank } from '@/engine/ciencias/bank'
import type { StoryLine, StoryScene } from '@/types'
import { cast, narrate, say, scene, story } from '../stories/dsl'
import { questionBuilders } from './builders'
import { asLabel, termLabels, type ScienceTerm, type ScienceTopicDef } from './model'

const TERMS: ScienceTerm[] = [
  { id: 'troposfera', name: 'troposfera', zone: 'troposfera', idea: 'La capa de abajo, donde vivimos: aquí está el aire que respiramos, con las nubes, la lluvia y el viento.' },
  { id: 'estratosfera', name: 'estratosfera', zone: 'estratosfera', idea: 'Aquí está la capa de ozono, que nos protege de los rayos del Sol. Por su parte baja vuelan los aviones grandes.' },
  { id: 'mesosfera', name: 'mesosfera', zone: 'mesosfera', idea: 'La capa de en medio y la más fría: aquí se queman las estrellas fugaces.' },
  { id: 'termosfera', name: 'termosfera', zone: 'termosfera', idea: 'Muy caliente: aquí se ven las auroras y da vueltas la Estación Espacial.' },
  { id: 'exosfera', name: 'exosfera', zone: 'exosfera', idea: 'La última capa: por ella van muchos satélites, y el aire se acaba poco a poco hasta el espacio.' },
]
const MNEMONIC = 'Tres Elefantes Miran Tus Estrellas'
/** Words `from`..`to` of the mnemonic («Tres Elefantes Miran»), for the explanations of the order. */
const phrase = (from: number, to: number) => MNEMONIC.split(' ').slice(from, to).join(' ')
const LABELS = termLabels({ terms: TERMS })
const [TRO, EST, MES, TER, EXO] = TERMS.map((t) => t.name)
const NAMES = [TRO, EST, MES, TER, EXO]
const UPPER = NAMES.map(asLabel)
const ZONES = TERMS.map((t) => t.zone)

// ---------------------------------------------------------------- the story

/** A scene on the drawing of the layers: the zones it lights and the names it shows. */
const drawn = (sc: StoryScene, show: string[] | 'all', names: string[] = []): StoryScene => ({
  ...sc,
  diagram: { art: 'atm', show, ...(names.length ? { labels: Object.fromEntries(names.map((z) => [z, LABELS[z]])) } : {}) },
})
const predict = (line: StoryLine, options: string[], answer: number, reveal: string): StoryLine => ({ ...line, predict: { options, answer, reveal } })
/** The Earth and the first `k` layers. */
const upTo = (k: number) => ['tierra', ...ZONES.slice(0, k)]
/** «Tres, con la T de troposfera»: each word of the mnemonic with the initial of its layer. */
const initial = (k: number) => `${MNEMONIC.split(' ')[k]}, con la ${NAMES[k][0].toUpperCase()} de ${NAMES[k]}`

const cuento = story('cie-atm-cuento', 'El ascensor del cielo', [
  drawn(scene('sky', [cast('lumi', 'happy', 'left'), cast('companion', 'happy', 'right')], [
    narrate('En el jardín de {child} ha aparecido un ascensor de cristal tan alto que llega hasta el cielo.'),
    say('lumi', 'Es el ascensor del cielo. Tiene cinco botones, uno por piso. Al final te enseño un truco para recordarlos.', 'happy'),
    say('companion', '¿Llega hasta las estrellas? ¡Yo quiero tocar una!', 'surprised'),
    say('lumi', 'Antes hay que subir cinco pisos de aire. El aire que rodea la Tierra se llama atmósfera.', 'talk'),
    say('lumi', 'Nos da el aire que respiramos y nos protege. Sus capas son como pisos.', 'talk'),
    narrate('¡Ding! Primer botón. El ascensor sube un poquito y la puerta se abre.'),
    say('companion', '¡Llueve dentro del ascensor! Y hay nubes, y un viento que me despeina.', 'surprised'),
    say('lumi', 'Este piso se llama troposfera. Aquí vivimos, y aquí están las nubes, la lluvia y el viento.', 'talk'),
    say('lumi', '¡Mira, es Gotita! Todo el ciclo del agua pasa en este piso.', 'happy'),
  ]), upTo(1), ZONES.slice(0, 1)),

  drawn(scene('sky', [cast('lumi', 'talk', 'left'), cast('companion', 'idle', 'right')], [
    narrate('¡Ding! Segundo botón. El ascensor sube por encima de las nubes y la puerta se abre.'),
    say('companion', '¡Qué sol tan fuerte! Y ahí arriba hay… ¡una sombrilla gigante!', 'surprised'),
    say('lumi', 'Esa sombrilla es la capa de ozono. Nos protege de los rayos del Sol que hacen daño.', 'talk'),
    say('lumi', 'Este piso se llama estratosfera.', 'happy'),
    narrate('De pronto, un avión enorme pasa zumbando junto a la puerta. ¡Fiuuu!'),
    say('lumi', 'Los aviones grandes vuelan por la parte de abajo de la estratosfera, por encima del mal tiempo.', 'talk'),
    say('companion', 'Sombrilla y aviones: ¡estratosfera! ¡Hola, piloto!', 'cheer'),
    say('lumi', 'Cuanto más subimos, más fino es el aire. Por eso los aviones van bien cerrados.', 'talk'),
    narrate('La puerta se cierra. Quedan tres botones por pulsar.'),
  ]), upTo(2), ZONES.slice(0, 2)),

  drawn(scene('sky', [cast('lumi', 'think', 'left'), cast('companion', 'idle', 'right')], [
    narrate('¡Ding! Tercer botón. El ascensor sube muy alto, pero la puerta todavía no se abre.'),
    predict(
      say('lumi', '¿Hará frío o calor aquí arriba?', 'think'),
      ['Mucho frío', 'Mucho calor'],
      0,
      '¡Muchísimo frío! Esta es la capa más fría de toda la atmósfera.',
    ),
    narrate('La puerta se abre y entra un frío que hiela la nariz.'),
    say('companion', '¡Brrr! ¡Me castañetean los dientes! Cierra, cierra, que me congelo.', 'worried'),
    say('lumi', 'Este piso se llama mesosfera. Es el más frío de todos.', 'talk'),
    say('lumi', 'Meso quiere decir «en medio»: está en medio de las cinco capas.', 'talk'),
    narrate('¡Mira! Una luz cruza el cielo y se deshace en chispas: es una estrella fugaz.'),
    say('lumi', 'No es una estrella: es una piedrecita del espacio que se quema al chocar con el aire.', 'talk'),
    say('companion', '¡Yo quería tocar una estrella… y era una piedrecita! Pido un deseo, {child}: una manta.', 'cheer'),
  ]), upTo(3), ZONES.slice(0, 3)),

  drawn(scene('sky', [cast('lumi', 'talk', 'left'), cast('companion', 'worried', 'right')], [
    narrate('¡Ding! Cuarto botón. El ascensor sigue subiendo, más alto que nunca.'),
    say('companion', 'Si allí hacía tanto frío, aquí arriba seremos cubitos de hielo.', 'worried'),
    predict(
      say('lumi', '¿Y aquí, más arriba todavía, hará más frío o calor?', 'think'),
      ['Más frío todavía', 'Mucho calor'],
      1,
      '¡Mucho calor! En esta capa el Sol calienta muchísimo el poco aire que hay.',
    ),
    narrate('La puerta se abre y… ¡uf, qué calor! A {pet} le sobra la bufanda.'),
    say('lumi', 'Este piso se llama termosfera. Aquí hace muchísimo calor.', 'happy'),
    say('lumi', 'Termo quiere decir «calor», como el termo que guarda la sopa calentita.', 'talk'),
    narrate('Fuera bailan unas cortinas de luz verde y morada: son las auroras.'),
    say('companion', '¡Y ahí pasa una casa con alas! ¿Quién vive ahí?', 'surprised'),
    say('lumi', 'Es la Estación Espacial. Allí viven y trabajan astronautas, dando vueltas a la Tierra.', 'talk'),
  ]), upTo(4), ZONES.slice(0, 4)),

  drawn(scene('sky', [cast('lumi', 'happy', 'left'), cast('companion', 'surprised', 'right')], [
    narrate('¡Ding! Quinto y último botón. La puerta se abre despacito.'),
    say('companion', 'Aquí casi no hay aire. Y arriba todo es negro y está lleno de estrellas.', 'surprised'),
    say('lumi', 'Este piso se llama exosfera. Es la última capa de la atmósfera.', 'talk'),
    say('lumi', 'Exo quiere decir «fuera». Después de la exosfera ya estamos fuera: empieza el espacio.', 'talk'),
    say('lumi', 'El aire no se acaba de golpe. Se va acabando poco a poco, cada vez más fino.', 'talk'),
    narrate('Un satélite pasa despacio, con sus paneles brillando al sol.'),
    say('lumi', 'Los satélites nos ayudan a saber el tiempo que hará y a hablar por teléfono.', 'talk'),
    say('companion', '¡Ahí están las estrellas de verdad! ¿Salgo a tocar una?', 'happy'),
    say('lumi', 'Están lejísimos, fuera de la atmósfera. Y sin traje de astronauta, ni hablar. Bajemos, que te enseño el truco.', 'happy'),
  ]), 'all', ZONES),

  drawn(scene('sky', [cast('lumi', 'happy', 'left'), cast('companion', 'happy', 'right')], [
    narrate('El ascensor baja despacio, piso a piso. Mientras baja, Lumi repasa los botones, del primero al quinto.'),
    say('lumi', `Para recordar las capas en orden hay una frase: «${MNEMONIC}».`, 'talk'),
    say('companion', '¿Elefantes en el cielo? ¡Esto se pone interesante!', 'surprised'),
    say('lumi', `Cada palabra empieza con la letra de una capa. ${initial(0)}.`, 'talk'),
    say('lumi', `${initial(1)}. ${initial(2)}.`, 'talk'),
    say('lumi', `${initial(3)}. Y ${initial(4)}.`, 'talk'),
    say('companion', `${MNEMONIC}. ¡Y al final, las estrellas! Ya no se me olvida, {child}.`, 'cheer'),
    narrate('¡Ding! Planta baja. Gotita los saluda desde una nube de la troposfera.'),
    say('lumi', 'Hemos subido los cinco pisos del cielo. ¡Hasta el próximo viaje!', 'cheer'),
  ]), 'all', ZONES),
])

// ---------------------------------------------------------------- the model explanation («Cuéntaselo a {pet}»)

const explicacion = story('cie-atm-explicacion', 'Las capas de la atmósfera, bien contadas', [
  drawn(scene('sky', [cast('lumi', 'talk', 'left'), cast('companion', 'idle', 'right')], [
    say('lumi', 'Así lo contaría yo. La atmósfera es la capa de aire que rodea la Tierra.', 'talk'),
    say('lumi', 'Nos da el aire que respiramos y nos protege de los rayos del Sol.', 'talk'),
    say('lumi', `Tiene cinco capas. De abajo arriba: ${MNEMONIC}.`, 'happy'),
    say('lumi', 'Primera, la troposfera: vivimos en ella, y en ella están las nubes, la lluvia y el viento.', 'talk'),
    say('lumi', 'Segunda, la estratosfera: allí está la capa de ozono, y vuelan los aviones grandes.', 'talk'),
  ]), 'all', ZONES.slice(0, 2)),
  drawn(scene('sky', [cast('lumi', 'talk', 'left'), cast('companion', 'idle', 'right')], [
    say('lumi', 'Tercera, la mesosfera: es la más fría, y en ella se queman las estrellas fugaces.', 'talk'),
    say('lumi', 'Cuarta, la termosfera: es muy caliente, y en ella hay auroras y está la Estación Espacial.', 'talk'),
    say('lumi', 'Quinta, la exosfera: la última. Por ella van satélites, y el aire se acaba poco a poco.', 'talk'),
    say('lumi', 'Después de la exosfera empieza el espacio.', 'happy'),
  ]), 'all', ZONES),
  drawn(scene('sky', [cast('lumi', 'happy', 'left'), cast('companion', 'cheer', 'right')], [
    say('lumi', 'Y las pistas están en los nombres: meso es «en medio», termo es «calor» y exo es «fuera».', 'happy'),
    say('companion', `¡${MNEMONIC}! Ya me sé los cinco pisos, {child}.`, 'cheer'),
  ]), 'all', ZONES),
])

// ---------------------------------------------------------------- the bank

const questionsOf = questionBuilders('atm', TERMS)

const tr = questionsOf('troposfera', 'troposfera')
const es = questionsOf('estratosfera', 'estratosfera')
const me = questionsOf('mesosfera', 'mesosfera')
const te = questionsOf('termosfera', 'termosfera')
const ex = questionsOf('exosfera', 'exosfera')
const or = questionsOf('orden')
const id = questionsOf('ideas')

const ALL = { focus: null }
const RAIN_HINT = 'Acuérdate del primer piso, donde llovía dentro del ascensor.'
const UMBRELLA_HINT = 'Acuérdate del piso de la sombrilla gigante y del avión.'
const COLD_HINT = 'Acuérdate del piso donde hacía un frío que helaba la nariz.'
const HOT_HINT = 'Acuérdate del cuarto piso, donde a {pet} le sobraba la bufanda.'
const LAST_HINT = 'Acuérdate del quinto botón, el último del ascensor.'
const PHRASE_HINT = 'Recuerda la frase de los elefantes.'
const AIR_HINT = 'Piensa en lo que respiramos.'
const LIFT_HINT = 'Acuérdate de lo que contó Lumi al subir al ascensor.'

const bank: ScienceBank = {
  [tr.skill]: [
    tr.choice('tr-1', '¿En qué capa de la atmósfera vivimos las personas?', [UPPER[0], UPPER[1], UPPER[4]], 0,
      'Vivimos en la troposfera, la capa de abajo, pegada al suelo. En ella está el aire que respiramos.', { hint: RAIN_HINT }),
    tr.tf('tr-2', 'Las nubes, la lluvia y el viento están en la troposfera.', true,
      'El tiempo que hace, con sus nubes, su lluvia y su viento, pasa en la troposfera, la capa de abajo.'),
    tr.tf('tr-3', 'El ciclo del agua, con sus nubes y su lluvia, ocurre en la exosfera.', false,
      'El ciclo del agua ocurre en la troposfera, la capa de abajo, donde vive Gotita. La exosfera es la última capa, casi sin aire.'),
    tr.match('tr-4', UPPER.slice(0, 3), ['Nubes y lluvia', 'Capa de ozono', 'Estrellas fugaces'],
      'En la troposfera están las nubes y la lluvia; en la estratosfera, la capa de ozono; y en la mesosfera se queman las estrellas fugaces.', ALL),
    tr.complete('tr-5', 'Vivimos en la ___, la capa de la atmósfera que está pegada al suelo.', TRO, [TRO, EST, EXO],
      'La capa de abajo, donde vivimos y respiramos, es la troposfera. La exosfera es la de más arriba.', { hint: RAIN_HINT }),
    tr.label('tr-6', ['troposfera', 'estratosfera'], [TRO, EST, MES],
      'Abajo, pegada a la Tierra, está la troposfera, con las nubes. Encima, la estratosfera, con la capa de ozono y los aviones.'),
    tr.complete('tr-7', 'En la troposfera están las nubes, el viento y la ___.', 'lluvia', ['lluvia', 'aurora', 'capa de ozono'],
      'La lluvia cae de las nubes, y las nubes están en la troposfera. Allí pasa todo el tiempo que hace.', { hint: 'Acuérdate de lo que pasaba dentro del ascensor en el primer piso.' }),
    tr.label('tr-8', ['troposfera'], null,
      'La capa de abajo, pegada al suelo, es la troposfera: aquí vivimos y aquí llueve.', { hint: 'Es la capa donde vive Gotita.' }),
    tr.complete('tr-9', 'La capa de la atmósfera donde vivimos y donde llueve se llama ___.', TRO, null,
      'Es la troposfera, la primera capa, pegada al suelo.', { hint: 'Acuérdate del piso donde vive Gotita.' }),
  ],

  [es.skill]: [
    es.choice('es-1', '¿En qué capa vuelan los aviones grandes?', [UPPER[1], UPPER[2], UPPER[4]], 0,
      'Los aviones grandes vuelan por la parte de abajo de la estratosfera, por encima de las nubes y del mal tiempo.', { hint: 'Acuérdate del piso de la sombrilla gigante.' }),
    es.tf('es-2', 'La capa de ozono está en la troposfera.', false,
      'La capa de ozono está más arriba, en la estratosfera. Es como una sombrilla que nos protege de los rayos del Sol que hacen daño.'),
    es.choice('es-3', '¿Para qué sirve la capa de ozono?', ['Nos protege de los rayos del Sol que hacen daño', 'Hace que llueva', 'Da calor a las auroras'], 0,
      'La capa de ozono es como una sombrilla: frena los rayos del Sol que hacen daño a la piel y a los ojos.', { hint: 'Acuérdate de la sombrilla gigante del segundo piso.' }),
    es.match('es-4', UPPER.slice(1, 4), ['Aviones grandes', 'La capa más fría', 'Auroras'],
      'En la estratosfera vuelan los aviones grandes; la mesosfera es la más fría; y en la termosfera se ven las auroras.', ALL),
    es.complete('es-5', 'La capa de ozono, la sombrilla que nos protege del Sol, está en la ___.', EST, [EST, TRO, MES],
      'La capa de ozono está en la estratosfera, la segunda capa, justo encima de donde vivimos. La mesosfera está más arriba.', { hint: 'Acuérdate del segundo botón del ascensor.' }),
    es.label('es-6', ['estratosfera', 'mesosfera'], [EST, MES, TER],
      'La estratosfera, con la sombrilla de ozono, está debajo; encima viene la mesosfera, la más fría, con las estrellas fugaces.'),
    es.order('es-7', 'Ordena de abajo arriba: ¿dónde está cada cosa?', ['La nube de Gotita', 'El avión', 'La estrella fugaz'],
      'Las nubes están en la troposfera, abajo; el avión vuela más arriba, en la estratosfera; y las estrellas fugaces se queman en la mesosfera, más arriba todavía.', ALL),
    es.label('es-8', ['estratosfera'], null,
      'La segunda capa, encima de la troposfera, es la estratosfera: la de la capa de ozono y los aviones.', { hint: 'Es la capa de la sombrilla gigante.' }),
    es.complete('es-9', 'La capa de la atmósfera donde está la capa de ozono se llama ___.', EST, null,
      'La capa de ozono está en la estratosfera, la segunda capa empezando por abajo.', { hint: UMBRELLA_HINT }),
    es.complete('es-10', 'La capa de ozono nos protege de los rayos del ___ que hacen daño.', 'Sol', null,
      'La capa de ozono frena los rayos del Sol que hacen daño, como una sombrilla gigante.', { hint: 'Piensa en qué nos tapa una sombrilla en la playa.' }),
  ],

  [me.skill]: [
    me.choice('me-1', '¿Cuál es la capa más fría de la atmósfera?', [UPPER[2], UPPER[1], UPPER[3]], 0,
      'La mesosfera es la capa más fría de todas. En cambio, más arriba, en la termosfera, hace muchísimo calor.', { hint: COLD_HINT }),
    me.tf('me-2', 'Las estrellas fugaces se queman en la mesosfera.', true,
      'Las estrellas fugaces son piedrecitas del espacio. Al chocar con el aire de la mesosfera, se calientan tanto que se queman.'),
    me.tf('me-3', 'Una estrella fugaz es una estrella de verdad que se cae del cielo.', false,
      'No es una estrella: es una piedrecita del espacio que se quema al chocar con el aire de la mesosfera.'),
    me.match('me-4', [UPPER[0], UPPER[2], UPPER[4]], ['Donde vivimos', 'Donde se queman las estrellas fugaces', 'La última capa'],
      'Vivimos en la troposfera; las estrellas fugaces se queman en la mesosfera; y la exosfera es la última capa.', ALL),
    me.complete('me-5', 'Las estrellas fugaces se queman en la ___.', MES, [MES, EST, TRO],
      'Las estrellas fugaces se queman en la mesosfera, la capa de en medio. La estratosfera está debajo, con la capa de ozono.', { hint: COLD_HINT }),
    me.label('me-6', ['mesosfera', 'termosfera'], [MES, TER, EST],
      'En medio está la mesosfera, la más fría. Encima, la termosfera, que es muy caliente.'),
    me.order('me-7', 'Ordena estas capas de abajo arriba.', UPPER.slice(1, 4),
      'La mesosfera está en medio: debajo tiene la estratosfera y encima, la termosfera.', ALL),
    me.label('me-8', ['mesosfera'], null,
      'La tercera capa, la de en medio, es la mesosfera: la más fría, donde se queman las estrellas fugaces.', { hint: 'Es la capa de en medio de las cinco.' }),
    me.complete('me-9', 'La capa de la atmósfera donde se queman las estrellas fugaces se llama ___.', MES, null,
      'Las estrellas fugaces se queman en la mesosfera, la capa más fría.', { hint: 'Acuérdate del frío del tercer piso.' }),
    me.complete('me-10', 'La palabra «meso» quiere decir «en ___».', 'medio', null,
      'Meso quiere decir «en medio»: la mesosfera es la tercera de las cinco capas, justo en medio.', { hint: 'Piensa en dónde está esa capa: ni abajo del todo ni arriba del todo.', alts: ['en medio'] }),
  ],

  [te.skill]: [
    te.tf('te-1', 'La termosfera es muy fría porque está muy alta.', false,
      'Estar más alto no siempre es estar más frío. La termosfera es muy caliente: el Sol calienta mucho el poco aire que hay.'),
    te.choice('te-2', '¿En qué capa se forman las auroras, esas cortinas de luz de colores?', [UPPER[3], UPPER[0], UPPER[2]], 0,
      'Las auroras se forman en la termosfera, muy arriba. Desde el suelo las vemos como cortinas de luz verde y morada.', { hint: HOT_HINT }),
    te.choice('te-3', '¿En qué capa da vueltas a la Tierra la Estación Espacial?', [UPPER[3], UPPER[1], UPPER[0]], 0,
      'La Estación Espacial da vueltas a la Tierra en la termosfera, muy por encima de los aviones.', { hint: 'Acuérdate de la casa con alas del cuarto piso.' }),
    te.match('te-4', [UPPER[1], UPPER[3], UPPER[4]], ['Capa de ozono', 'Auroras', 'Satélites'],
      'La capa de ozono está en la estratosfera; las auroras, en la termosfera; y por la exosfera van muchos satélites.', ALL),
    te.complete('te-5', 'La capa donde hace muchísimo calor y se ven las auroras es la ___.', TER, [TER, MES, EXO],
      'Es la termosfera: «termo» quiere decir «calor». La mesosfera, justo debajo, es la más fría.', { hint: HOT_HINT }),
    te.label('te-6', ['termosfera', 'exosfera'], [TER, EXO, MES],
      'La cuarta capa, muy caliente, es la termosfera; y la última, por donde van los satélites, es la exosfera.'),
    te.order('te-7', 'Ordena de abajo arriba: ¿dónde está cada cosa?', ['El avión', 'La estrella fugaz', 'La aurora', 'El satélite'],
      'El avión vuela en la estratosfera; la estrella fugaz se quema en la mesosfera; la aurora brilla en la termosfera; y el satélite va por la exosfera.', ALL),
    te.label('te-8', ['termosfera'], null,
      'La cuarta capa es la termosfera: muy caliente, con auroras y la Estación Espacial.', { hint: 'Es la capa de las auroras.' }),
    te.complete('te-9', 'La palabra «termo» quiere decir ___.', 'calor', null,
      'Termo quiere decir calor. Por eso la termosfera es la capa caliente, y un termo guarda la sopa calentita.', { hint: 'Acuérdate de cómo estaba el cuarto piso al abrir la puerta.', alts: ['caliente'] }),
    te.complete('te-10', 'La capa de la atmósfera donde se ven las auroras se llama ___.', TER, null,
      'Las auroras se ven en la termosfera, la cuarta capa, que es muy caliente.', { hint: 'Acuérdate del piso de las cortinas de luz.' }),
  ],

  [ex.skill]: [
    ex.choice('ex-1', '¿Cuál es la última capa de la atmósfera, la de más arriba?', [UPPER[4], UPPER[3], UPPER[2]], 0,
      'La exosfera es la quinta y última capa. «Exo» quiere decir «fuera»: después ya estamos fuera, en el espacio.', { hint: LAST_HINT }),
    ex.tf('ex-2', 'En la exosfera el aire se acaba de golpe, como si hubiera una pared.', false,
      'El aire de la exosfera se va acabando poco a poco, cada vez más fino, hasta que empieza el espacio.'),
    ex.tf('ex-3', 'Muchos satélites dan vueltas a la Tierra por la exosfera.', true,
      'Por la exosfera, la última capa, van muchos satélites. Nos ayudan a saber el tiempo que hará y a hablar por teléfono.'),
    ex.match('ex-4', [UPPER[0], UPPER[3], UPPER[4]], ['Lluvia y viento', 'Estación Espacial', 'El aire se acaba'],
      'La lluvia y el viento están en la troposfera; la Estación Espacial, en la termosfera; y en la exosfera el aire se acaba poco a poco.', ALL),
    ex.complete('ex-5', 'Después de la ___ ya empieza el espacio.', EXO, [EXO, TER, EST],
      'La exosfera es la última capa. Cuando se acaba, ya estamos en el espacio.', { hint: 'Acuérdate del último piso, donde todo era negro y con estrellas.' }),
    ex.label('ex-6', ['troposfera', 'exosfera'], [TRO, EXO, TER],
      'Abajo del todo, pegada a la Tierra, la troposfera; arriba del todo, la exosfera, donde el aire se acaba.'),
    ex.complete('ex-7', 'Cuanto más subimos, el aire es más ___, hasta que en la exosfera se acaba poco a poco.', 'fino', ['fino', 'espeso', 'mojado'],
      'Abajo, junto al suelo, hay mucho aire. Cuanto más subimos, más fino es, y en la exosfera se va acabando poco a poco.', { hint: 'Acuérdate de por qué los aviones van bien cerrados.' }),
    ex.label('ex-8', ['exosfera'], null,
      'La quinta capa, la última, es la exosfera. Después empieza el espacio.', { hint: 'Es la última capa antes del espacio.' }),
    ex.complete('ex-9', 'La capa de la atmósfera por donde van muchos satélites se llama ___.', EXO, null,
      'Por la exosfera, la última capa, van muchos satélites. La Estación Espacial va más abajo, en la termosfera.', { hint: LAST_HINT }),
    ex.complete('ex-10', 'La palabra «exo» quiere decir ___.', 'fuera', null,
      'Exo quiere decir fuera: después de la exosfera ya estamos fuera de la atmósfera, en el espacio.', { hint: 'Piensa en dónde estamos al pasar la última capa.', alts: ['afuera'] }),
  ],

  [or.skill]: [
    or.choice('or-1', '¿Cuál es la primera capa, la de abajo del todo?', [UPPER[0], UPPER[1], UPPER[2], UPPER[4]], 0,
      'La primera capa, pegada a la Tierra, es la troposfera. Después vienen la estratosfera, la mesosfera, la termosfera y la exosfera.', { hint: 'Piensa en dónde vivimos tú y yo.' }),
    or.choice('or-2', '¿Qué capa está justo encima de la estratosfera?', [UPPER[2], UPPER[0], UPPER[3]], 0,
      `${phrase(0, 3)}: troposfera, estratosfera y luego la mesosfera, la capa de en medio.`, { hint: PHRASE_HINT }),
    or.tf('or-3', 'La termosfera está debajo de la mesosfera.', false,
      `Es al revés: la mesosfera es la tercera capa y la termosfera, la cuarta. ${MNEMONIC}.`),
    or.match('or-4', ['Primera capa', 'Segunda capa', 'Tercera capa', 'Cuarta capa', 'Quinta capa'], UPPER,
      `De abajo arriba: ${MNEMONIC}. Troposfera, estratosfera, mesosfera, termosfera y exosfera.`),
    or.order('or-5', 'Ordena las capas de la atmósfera, de abajo arriba.', UPPER,
      `De abajo arriba: troposfera, estratosfera, mesosfera, termosfera y exosfera. ${MNEMONIC}.`),
    or.order('or-6', 'Ordena los pisos del ascensor del cielo, de abajo arriba.', ['Llueve dentro', 'Una sombrilla gigante', 'Un frío que hiela', 'Calor y luces de colores', 'Ya se ve el espacio'],
      'Piso 1, troposfera: lluvia. Piso 2, estratosfera: la sombrilla de ozono. Piso 3, mesosfera: frío. Piso 4, termosfera: calor y auroras. Piso 5, exosfera: el espacio.'),
    or.label('or-7', ZONES, [...NAMES],
      `De abajo arriba: troposfera, estratosfera, mesosfera, termosfera y exosfera. ${MNEMONIC}.`),
    or.complete('or-8', 'De abajo arriba, después de la mesosfera viene la ___.', TER, [TER, EST, EXO],
      `${phrase(0, 4)}: después de la mesosfera viene la termosfera, la capa caliente.`, { hint: PHRASE_HINT }),
    or.label('or-9', ZONES, null,
      'Empieza abajo, donde vivimos, y sube: troposfera, estratosfera, mesosfera, termosfera y exosfera.', { hint: PHRASE_HINT }),
    or.label('or-10', ZONES.slice(1, 4), null,
      `Encima de la troposfera van la estratosfera, la mesosfera y la termosfera. ${phrase(0, 4)}.`, { hint: PHRASE_HINT }),
    or.complete('or-11', 'La capa que está justo encima de la troposfera es la ___.', EST, null,
      `${phrase(0, 2)}: después de la troposfera viene la estratosfera, la de la capa de ozono.`, { hint: PHRASE_HINT }),
    or.complete('or-12', 'La capa que está justo debajo de la exosfera es la ___.', TER, null,
      `${phrase(3, 5)}: la cuarta capa es la termosfera, y encima está la exosfera, la última.`, { hint: PHRASE_HINT }),
  ],

  [id.skill]: [
    id.choice('id-1', '¿Qué es la atmósfera?', ['La capa de aire que rodea la Tierra', 'Una nube muy grande', 'El agua de los mares'], 0,
      'La atmósfera es la capa de aire que envuelve la Tierra, como una manta. Tiene cinco capas.', { hint: LIFT_HINT }),
    id.tf('id-2', 'La atmósfera nos da el aire que respiramos y nos protege.', true,
      'Sin la atmósfera no tendríamos aire, y nos llegarían los rayos del Sol que hacen daño y muchas más piedras del espacio.'),
    id.choice('id-3', '¿Cuántas capas tiene la atmósfera?', ['Cinco', 'Tres', 'Siete'], 0,
      'La atmósfera tiene cinco capas: troposfera, estratosfera, mesosfera, termosfera y exosfera. Una por cada botón del ascensor.', { hint: 'Cuenta los botones del ascensor del cielo.' }),
    id.tf('id-4', 'Cuanto más subimos, más fino es el aire.', true,
      'Abajo, cerca del suelo, hay más aire. Arriba es cada vez más fino, hasta que se acaba en el espacio.'),
    id.match('id-5', ['Capa de ozono', 'Estrellas fugaces', 'Auroras'], ['Nos protege del Sol', 'Piedrecitas que se queman', 'Cortinas de luz de colores'],
      'La capa de ozono nos protege del Sol; las estrellas fugaces son piedrecitas que se queman; y las auroras son cortinas de luz de colores.'),
    id.complete('id-6', 'La atmósfera es la capa de ___ que rodea la Tierra.', 'aire', ['aire', 'agua', 'roca'],
      'La atmósfera es aire: el que respiramos, que envuelve toda la Tierra.', { hint: AIR_HINT }),
    id.complete('id-7', 'Las estrellas fugaces no son estrellas: son ___ del espacio que se queman.', 'piedrecitas', ['piedrecitas', 'gotitas', 'nubes'],
      'Una estrella fugaz es una piedrecita del espacio que se calienta tanto al chocar con el aire que se quema.', { hint: 'Acuérdate de lo que se deshacía en chispas en el tercer piso.', focus: 'mesosfera', alts: ['piedras', 'rocas'] }),
    id.order('id-8', 'Ordena de más cerca del suelo a más lejos.', ['Una nube', 'Un avión', 'Una estrella fugaz', 'La Estación Espacial'],
      'La nube está en la troposfera; el avión, en la estratosfera; la estrella fugaz se quema en la mesosfera; y la Estación Espacial va por la termosfera.'),
    id.complete('id-9', 'La capa de aire que rodea la Tierra se llama ___.', 'atmósfera', null,
      'La atmósfera es la capa de aire que rodea la Tierra. Nos da aire y nos protege.', { hint: LIFT_HINT }),
    id.complete('id-10', 'La atmósfera nos da el ___ que respiramos.', 'aire', null,
      'Respiramos el aire de la atmósfera. Sin ella no podríamos vivir.', { hint: 'Piensa en lo que entra por tu nariz.', alts: ['oxígeno'] }),
    id.complete('id-11', 'Las cortinas de luz de colores que a veces se ven en el cielo de los países muy fríos se llaman ___.', 'auroras', null,
      'Son las auroras. Se forman muy arriba, en la termosfera, y se ven cerca de los polos.', { hint: 'Acuérdate de las luces verdes y moradas del cuarto piso.', focus: 'termosfera', alts: ['aurora', 'auroras boreales', 'aurora boreal', 'auroras australes', 'aurora austral', 'auroras polares', 'aurora polar'] }),
  ],
}

export const ATMOSFERA: ScienceTopicDef = {
  id: 'cie-atm',
  topic: 'atm',
  title: 'Las capas de la atmósfera',
  art: 'atm',
  terms: TERMS,
  mnemonic: MNEMONIC,
  story: cuento,
  explain: explicacion,
  retell: 'Cuéntale a {pet} el viaje en el ascensor del cielo, piso a piso.',
  bank,
}
