/* El ciclo del agua (spec §4.1): sus cuatro pasos, el cuento «El viaje de Gotita», la explicación modelo y el banco de
   preguntas. Texto original. Ciencia sin trampas: el vapor no se ve, las nubes son gotitas (o cristalitos de hielo), el
   agua no se gasta ni se crea y el Sol es el motor. Cada `why` explica el porqué con palabras de una niña de 8 años. */
import type { ScienceBank, ScienceQuestion } from '@/engine/ciencias/bank'
import type { Rung, SkillKey, StoryLine, StoryScene } from '@/types'
import { cast, narrate, say, scene, story } from '../stories/dsl'
import { termLabels, type ScienceTerm, type ScienceTopicDef } from './model'

const TERMS: ScienceTerm[] = [
  { id: 'evaporacion', name: 'evaporación', zone: 'evaporacion', idea: 'El Sol calienta el agua, que se vuelve vapor (no se ve) y sube.' },
  { id: 'condensacion', name: 'condensación', zone: 'condensacion', idea: 'Arriba hace frío: el vapor se vuelve gotitas que se juntan y forman las nubes.' },
  { id: 'precipitacion', name: 'precipitación', zone: 'precipitacion', idea: 'Las gotas pesan mucho y caen de las nubes como lluvia, nieve o granizo.' },
  { id: 'recogida', name: 'recogida', zone: 'recogida', idea: 'El agua baja por los ríos o bajo tierra y vuelve al mar. Y vuelta a empezar.' },
]
const LABELS = termLabels({ terms: TERMS })
const [EVA, CON, PRE, REC] = TERMS.map((t) => t.name)
const NAMES = [EVA, CON, PRE, REC]
const UPPER = Object.values(LABELS)
const ZONES = TERMS.map((t) => t.zone)

// ---------------------------------------------------------------- the story

/** A scene on the drawing of the cycle: the zones it lights and the names it shows. */
const drawn = (sc: StoryScene, show: string[] | 'all', names: string[] = []): StoryScene => ({
  ...sc,
  diagram: { art: 'agua', show, ...(names.length ? { labels: Object.fromEntries(names.map((z) => [z, LABELS[z]])) } : {}) },
})
const predict = (line: StoryLine, options: string[], answer: number, reveal: string): StoryLine => ({ ...line, predict: { options, answer, reveal } })

const SEA = ['sol', 'mar']
const UP = [...SEA, 'evaporacion']
const CLOUD = [...UP, 'condensacion']
const RAIN = [...CLOUD, 'montana', 'precipitacion']

const cuento = story('cie-agua-cuento', 'El viaje de Gotita', [
  drawn(scene('sky', [cast('lumi', 'happy', 'left'), cast('companion', 'happy', 'right')], [
    narrate('En el mar, entre olas y peces, vive una gota de agua muy curiosa. Se llama Gotita.'),
    say('lumi', 'Hola, {child}. Hoy vamos a seguir a Gotita en un viaje muy largo. ¡Y sin maleta!', 'happy'),
    say('companion', '¿Sin maleta? Yo no voy ni al parque sin mi merienda.', 'surprised'),
    narrate('Gotita salta de ola en ola. Aquí abajo es agua líquida: moja, salpica y hace burbujas.'),
    say('lumi', 'Su viaje tiene cuatro pasos. Y hay una canción para no olvidarlos nunca.', 'talk'),
    say('lumi', '«Sube, se junta, cae y vuelve». Repítelo conmigo, {pet}.', 'happy'),
    say('companion', 'Sube, se junta, cae y vuelve. ¡Se me ha pegado como un chicle!', 'cheer'),
    narrate('Arriba, el Sol se despierta, se estira y sonríe al mar. Gotita nota algo calentito…'),
  ]), SEA),

  drawn(scene('sky', [cast('lumi', 'talk', 'left'), cast('companion', 'idle', 'right')], [
    narrate('El Sol calienta el mar, y a Gotita le hace cosquillas. «¡Ji, ji! ¡Para, Sol, que me río!»'),
    narrate('Con el calor, poco a poco, Gotita se vuelve vapor de agua: tan ligerita y fina que no se ve.'),
    say('companion', '¿Dónde está Gotita? ¡Se ha hecho invisible, como un fantasma!', 'surprised'),
    say('lumi', 'Sigue ahí, {pet}. El vapor de agua no se ve, pero sube y sube por el aire.', 'talk'),
    say('lumi', 'El agua se calienta, se hace vapor y sube. Esto se llama evaporación.', 'happy'),
    say('companion', 'Evaporación: ¡Gotita sube al cielo sin ascensor y sin escalera!', 'cheer'),
    say('lumi', 'Y quien la empuja es el Sol. El Sol es el motor de todo el viaje.', 'talk'),
    narrate('Sube, se junta, cae y vuelve. Gotita ya ha hecho lo primero: subir. Pero allá arriba…'),
    predict(
      say('lumi', '¿Qué crees que le pasa a Gotita cuando llega arriba, donde hace frío?', 'think'),
      ['Se vuelve gotitas y forma una nube', 'Se calienta todavía más', 'Se queda invisible para siempre'],
      0,
      'Con el frío, el vapor vuelve a ser agua en gotitas muy pequeñas, y se juntan con otras.',
    ),
  ]), UP, ['evaporacion']),

  drawn(scene('sky', [cast('lumi', 'idle', 'left'), cast('companion', 'happy', 'right')], [
    narrate('Arriba hace frío. ¡Brrr! Gotita tirita y deja de ser vapor: vuelve a ser una gotita de agua, chiquitita.'),
    narrate('A su lado hay miles de gotitas tiritando. «¡Un abrazo, que hace frío!», dicen. Y se juntan todas.'),
    say('companion', '¡Mira, {child}! Tantas gotitas juntas forman… ¡una nube!', 'cheer'),
    say('lumi', 'Eso es. Una nube no es humo ni algodón: son muchísimas gotitas de agua juntas.', 'happy'),
    say('lumi', 'Cuando el vapor se enfría y se vuelve gotitas, se llama condensación.', 'talk'),
    say('lumi', 'Si hace muchísimo frío, en la nube también hay cristalitos de hielo.', 'talk'),
    say('companion', 'Condensación: frío, abrazo y nube. Como yo en invierno, debajo de la manta.', 'happy'),
    narrate('Sube, se junta, cae y vuelve. Gotita ya ha subido y ya se ha juntado. La nube engorda y engorda.'),
    predict(
      say('lumi', 'La nube tiene tantas gotas que pesa muchísimo. ¿Qué crees que va a pasar ahora?', 'think'),
      ['Las gotas caen', 'La nube sube hasta el Sol', 'La nube se seca'],
      0,
      'Las gotas pesan tanto que el aire ya no las sostiene, y caen.',
    ),
  ]), CLOUD, ['evaporacion', 'condensacion']),

  drawn(scene('sky', [cast('lumi', 'happy', 'left'), cast('companion', 'surprised', 'right')], [
    narrate('¡Plof! Gotita pesa demasiado y se tira de la nube como por un tobogán. «¡Allá voooy!»'),
    say('companion', '¡Está lloviendo! Lumi, ¿me dejas tu cuerno de paraguas?', 'surprised'),
    say('lumi', 'Cuando el agua cae de las nubes, se llama precipitación. Y no solo es lluvia.', 'talk'),
    narrate('En la montaña hace más frío, y su prima Copito cae como nieve: blandita y blanca.'),
    say('lumi', 'A veces el agua cae en bolitas de hielo duro, que rebotan: es el granizo.', 'talk'),
    say('lumi', 'Lluvia, nieve o granizo: las tres son precipitación. Es el agua que cae de las nubes.', 'happy'),
    say('lumi', 'El agua cambia de estado: líquida en el mar, gas en el vapor y sólida en la nieve.', 'talk'),
    say('companion', '¡Gotita se disfraza más que yo en carnaval!', 'cheer'),
    narrate('Sube, se junta, cae y vuelve. Gotita aterriza en lo alto de la montaña. ¿Adónde irá ahora?'),
  ]), RAIN, ['evaporacion', 'condensacion', 'precipitacion']),

  drawn(scene('sky', [cast('lumi', 'happy', 'left'), cast('companion', 'happy', 'right')], [
    narrate('Gotita resbala por la montaña hasta un río. ¡Qué rápido corre cuesta abajo!'),
    narrate('Su amigo Gotón se cuela bajo el suelo, despacito: son las aguas subterráneas.'),
    say('companion', '¡Gotón se ha ido por un túnel secreto! ¿Se ha perdido?', 'worried'),
    say('lumi', 'No, {pet}. El agua de debajo de la tierra también llega al mar.', 'talk'),
    say('lumi', 'Cuando el agua llega a ríos, lagos y aguas subterráneas, y vuelve al mar, se llama recogida.', 'talk'),
    say('companion', 'Recogida: ¡el mar recoge a Gotita como yo recojo mis juguetes!', 'cheer'),
    narrate('¡Chof! Gotita llega al mar y saluda a los peces. El Sol le sonríe. «¿Otra vez? ¡Otra vez!»'),
    say('lumi', 'Por eso es un ciclo: una vuelta que empieza otra vez, sin parar.', 'happy'),
    say('lumi', 'Y el agua no se gasta ni se fabrica nueva. Es siempre la misma, dando vueltas.', 'talk'),
    say('companion', '¿Entonces el agua de mi cuenco pudo bebérsela un dinosaurio?', 'surprised'),
    say('lumi', '¡Pudo ser! Sube, se junta, cae y vuelve: evaporación, condensación, precipitación y recogida.', 'cheer'),
  ]), 'all', ['evaporacion', 'condensacion', 'precipitacion', 'recogida']),
])

// ---------------------------------------------------------------- the model explanation («Cuéntaselo a {pet}»)

const explicacion = story('cie-agua-explicacion', 'El ciclo del agua, bien contado', [
  drawn(scene('sky', [cast('lumi', 'talk', 'left'), cast('companion', 'idle', 'right')], [
    say('lumi', 'Así lo contaría yo. El ciclo del agua tiene cuatro pasos: sube, se junta, cae y vuelve.', 'talk'),
    say('lumi', 'Primero, la evaporación. El Sol calienta el agua del mar, que se hace vapor y sube.', 'talk'),
    say('lumi', 'El vapor de agua no se ve, pero está ahí.', 'talk'),
    say('lumi', 'Segundo, la condensación. Arriba hace frío, y el vapor se vuelve gotitas muy pequeñas.', 'talk'),
    say('lumi', 'Muchas gotitas juntas forman las nubes.', 'happy'),
  ]), 'all', ['evaporacion', 'condensacion']),
  drawn(scene('sky', [cast('lumi', 'talk', 'left'), cast('companion', 'idle', 'right')], [
    say('lumi', 'Tercero, la precipitación. Las gotas pesan mucho y caen como lluvia, nieve o granizo.', 'talk'),
    say('lumi', 'Cuarto, la recogida. El agua baja por los ríos o por debajo de la tierra, y vuelve al mar.', 'talk'),
  ]), 'all', ['evaporacion', 'condensacion', 'precipitacion', 'recogida']),
  drawn(scene('sky', [cast('lumi', 'happy', 'left'), cast('companion', 'cheer', 'right')], [
    say('lumi', 'Y vuelta a empezar: por eso es un ciclo. El Sol es el motor que lo mueve todo.', 'happy'),
    say('lumi', 'El agua no se gasta: es siempre la misma, que cambia de estado. Líquida, gas o sólida.', 'talk'),
    say('companion', '¡Sube, se junta, cae y vuelve! Así ya no se me olvida, {child}.', 'cheer'),
  ]), 'all', ['evaporacion', 'condensacion', 'precipitacion', 'recogida']),
])

// ---------------------------------------------------------------- the bank

const TF = ['Verdadero', 'Falso']
/** `focus` overrides the zone of the skill (null: none, for a question about several steps). */
type Extra = { hint?: string; focus?: string | null }

/** The builders of the questions of one skill (the topic, and the zone a mistake points at, filled in). */
function questionsOf(idea: string, focus?: string) {
  const skill: SkillKey = `cie:agua:${idea}`
  const base = (qid: string, rung: Rung, why: string, { focus: own, ...extra }: Extra = {}) => {
    const zone = own === undefined ? focus : own ?? undefined
    return { qid, skill, topic: 'agua' as const, rung, why, ...(zone ? { focus: zone } : {}), ...extra }
  }
  return {
    skill,
    choice: (qid: string, question: string, options: string[], answer: number, why: string, extra?: Extra): ScienceQuestion =>
      ({ ...base(qid, 1, why, extra), kind: 'sci-choice', question, options, answer }),
    /** True or false: `right` says whether the statement is true. */
    tf: (qid: string, statement: string, right: boolean, why: string, extra?: Extra): ScienceQuestion =>
      ({ ...base(qid, 1, why, extra), kind: 'sci-choice', question: statement, options: TF, answer: right ? 0 : 1 }),
    /** Pairs in their right order (`left[i]` goes with `right[i]`); the engine shuffles them. */
    match: (qid: string, left: string[], right: string[], why: string, extra?: Extra): ScienceQuestion =>
      ({ ...base(qid, 1, why, extra), kind: 'sci-match', left, right, answer: right.map((_, i) => i) }),
    /** Cards in their right order; the engine shuffles them. */
    order: (qid: string, prompt: string, cards: string[], why: string, extra?: Extra): ScienceQuestion =>
      ({ ...base(qid, 2, why, extra), kind: 'sci-order', prompt, cards, answer: cards.map((_, i) => i) }),
    /** Names on the drawing: with a bank (rung 2) or written (rung 3, `bank` null). */
    label: (qid: string, zones: string[], bank: string[] | null, why: string, extra?: Extra): ScienceQuestion =>
      ({ ...base(qid, bank ? 2 : 3, why, extra), kind: 'sci-label', zones, bank, answer: zones.map((z) => TERMS.find((t) => t.zone === z)!.name) }),
    /** A sentence with «___»: chosen from `options` (rung 2) or written (rung 3, `options` null). */
    complete: (qid: string, sentence: string, answer: string, options: string[] | null, why: string, extra: Extra & { alts?: string[] } = {}): ScienceQuestion => {
      const { alts = [], ...rest } = extra
      return { ...base(qid, options ? 2 : 3, why, rest), kind: 'sci-complete', sentence, options, answer, alts }
    },
  }
}

const ev = questionsOf('evaporacion', 'evaporacion')
const co = questionsOf('condensacion', 'condensacion')
const pr = questionsOf('precipitacion', 'precipitacion')
const re = questionsOf('recogida', 'recogida')
const or = questionsOf('orden')
const id = questionsOf('ideas')

const SUN_HINT = 'Piensa en las cosquillas que el Sol le hizo a Gotita.'
const COLD_HINT = 'Acuérdate del frío de arriba y del abrazo de las gotitas.'
const FALL_HINT = 'Acuérdate del tobogán de Gotita y de su prima Copito.'
const BACK_HINT = 'Acuérdate de por dónde volvieron Gotita y su amigo Gotón.'
const WHO_HINT = 'Piensa en quién le hizo cosquillas a Gotita al principio del cuento.'
const TRIP_HINT = 'Cierra los ojos y acompaña a Gotita en su viaje, escena a escena.'

const bank: ScienceBank = {
  [ev.skill]: [
    ev.choice('ev-1', '¿Cómo se llama el paso en el que el Sol calienta el agua y esta sube como vapor?', UPPER, 0,
      'Cuando el Sol calienta el agua, se vuelve vapor y sube al cielo. Ese paso es la evaporación.', { hint: SUN_HINT }),
    ev.tf('ev-2', 'En la evaporación, el agua sube al cielo convertida en vapor, que no se ve.', true,
      'El calor del Sol convierte el agua en vapor. El vapor es tan fino que no lo vemos, pero sube.'),
    ev.tf('ev-3', 'El vapor de agua que sube del mar se ve como un humo blanco.', false,
      'El vapor de agua no se ve: lo blanco que sale de una olla, o las nubes del cielo, son gotitas de agua, no vapor.'),
    ev.choice('ev-4', '¿Qué necesita el agua del mar para evaporarse?', ['El calor del Sol', 'El frío de arriba', 'Que llueva mucho'], 0,
      'El agua se evapora cuando se calienta, y quien la calienta es el Sol. El frío hace lo contrario: forma gotitas.', { hint: '¿Qué notó Gotita en el mar justo antes de subir?' }),
    ev.complete('ev-5', 'Cuando el Sol calienta el agua del mar y esta sube como vapor, ocurre la ___.', EVA, [EVA, CON, PRE],
      'El agua sube porque el Sol la calienta: eso es la evaporación. La condensación pasa arriba, con el frío.', { hint: SUN_HINT }),
    ev.label('ev-6', ['evaporacion', 'condensacion'], [EVA, CON, PRE],
      'La flecha que sale del mar hacia arriba es el agua que sube como vapor: evaporación. Arriba, donde se forma la nube, es la condensación.'),
    ev.complete('ev-7', 'El agua del mar se calienta con el Sol y sube como vapor. Este paso se llama ___.', EVA, null,
      'El agua sube porque el calor del Sol la convierte en vapor. Eso es la evaporación, el primer paso.', { hint: SUN_HINT }),
    ev.label('ev-8', ['evaporacion'], null,
      'Esa flecha sale del agua y va hacia arriba: es el agua que sube como vapor con el calor del Sol.', { hint: 'Mira de dónde sale la flecha y hacia dónde va.' }),
    ev.complete('ev-9', 'Con el calor del Sol, el agua líquida se convierte en ___ de agua, que no se ve.', 'vapor', null,
      'El agua caliente se vuelve vapor de agua. El vapor es agua hecha gas: no se ve, pero sube.', { hint: 'Acuérdate de cuando Gotita se hizo invisible.' }),
  ],

  [co.skill]: [
    co.choice('co-1', '¿De qué están hechas las nubes?', ['De gotitas de agua muy pequeñas', 'De vapor de agua', 'De humo', 'De algodón'], 0,
      'El vapor no se ve, y las nubes sí. Arriba el vapor se enfría y se vuelve gotitas, y muchas gotitas juntas son una nube.', { hint: 'Acuérdate de lo que había dentro de la nube del cuento.' }),
    co.tf('co-2', 'Las nubes están hechas de vapor de agua.', false,
      'El vapor no se ve, pero las nubes sí se ven. Las nubes son muchísimas gotitas de agua juntas, o cristalitos de hielo.'),
    co.choice('co-3', '¿Qué le pasa al vapor de agua cuando llega arriba, donde hace frío?', ['Se enfría y se vuelve gotitas', 'Se calienta y sube más', 'Se queda invisible para siempre'], 0,
      'Arriba hace frío, y con el frío el vapor vuelve a ser agua líquida en gotitas pequeñitas.', { hint: '¿Qué pasa allá arriba, donde todos tiritan de frío?' }),
    co.match('co-4', UPPER.slice(0, 3), ['El agua sube como vapor', 'El vapor se enfría y forma nubes', 'El agua cae de las nubes'],
      'Primero el agua sube como vapor (evaporación); arriba se enfría y forma nubes (condensación); y luego cae (precipitación).', { focus: null }),
    co.complete('co-5', 'Arriba hace frío: el vapor se enfría, se vuelve gotitas y forma las nubes. Esto es la ___.', CON, [CON, EVA, PRE],
      'Cuando el vapor se enfría y se hace gotitas, es la condensación. La evaporación es cuando sube con el calor.', { hint: COLD_HINT }),
    co.label('co-6', ['condensacion', 'precipitacion'], [CON, PRE, EVA],
      'Donde se forma la nube es la condensación: allí el vapor se enfría y se hace gotitas. Donde caen las gotas es la precipitación.'),
    co.complete('co-7', 'Cuando el vapor de agua se enfría y se convierte en gotitas, ocurre la ___.', CON, null,
      'El vapor se enfría arriba y se vuelve gotitas que forman las nubes: eso es la condensación.', { hint: COLD_HINT }),
    co.label('co-8', ['condensacion'], null,
      'Ahí, donde está la nube, el vapor se enfría y se junta en gotitas: es la condensación.', { hint: COLD_HINT }),
    co.complete('co-9', 'Las nubes están formadas por muchísimas ___ de agua muy pequeñas.', 'gotitas', ['gotitas', 'burbujas', 'chispas'],
      'Una nube es un montón de gotitas de agua tan pequeñas y ligeras que se quedan en el aire.', { hint: 'Acuérdate del abrazo de arriba, con miles de amigas tiritando.' }),
  ],

  [pr.skill]: [
    pr.choice('pr-1', '¿Cómo puede caer el agua de las nubes?', ['Como lluvia, nieve o granizo', 'Solo como lluvia', 'Solo como nieve'], 0,
      'Si hace frío puede caer nieve o granizo, y si no, lluvia. Las tres son precipitación.', { hint: FALL_HINT }),
    pr.tf('pr-2', 'La nieve y el granizo también son precipitación.', true,
      'Precipitación es toda el agua que cae de las nubes: lluvia, nieve o granizo.'),
    pr.choice('pr-3', '¿Por qué caen las gotas de una nube?', ['Porque pesan demasiado', 'Porque el Sol las empuja', 'Porque la nube se rompe'], 0,
      'Las gotitas se juntan y se hacen más grandes. Cuando pesan demasiado, el aire ya no las sostiene y caen.', { hint: FALL_HINT }),
    pr.tf('pr-4', 'Precipitación quiere decir solo lluvia.', false,
      'También son precipitación la nieve y el granizo: toda el agua que cae de las nubes.'),
    pr.complete('pr-5', 'El agua cae de las nubes como lluvia, nieve o granizo. Esto es la ___.', PRE, [PRE, CON, REC],
      'Cuando el agua cae de las nubes, sea como sea, es la precipitación. La condensación es cuando se forma la nube.', { hint: FALL_HINT }),
    pr.label('pr-6', ['precipitacion', 'recogida'], [PRE, REC, CON],
      'Las gotas que caen de la nube son la precipitación. La flecha de abajo, que lleva el agua al mar, es la recogida.'),
    pr.complete('pr-7', 'Cuando el agua cae de las nubes, sea lluvia, nieve o granizo, el paso se llama ___.', PRE, null,
      'Todo lo que cae de las nubes, lluvia, nieve o granizo, es precipitación.', { hint: FALL_HINT }),
    pr.label('pr-8', ['precipitacion'], null,
      'Ahí las gotas caen de la nube porque pesan mucho: es la precipitación.', { hint: FALL_HINT }),
    pr.complete('pr-9', 'La lluvia, la ___ y el granizo son precipitación.', 'nieve', null,
      'El agua cae de las nubes de tres formas: lluvia, nieve o granizo. La nieve son copos blancos, como la prima Copito.', { hint: 'Acuérdate de la prima de Gotita en la montaña.', alts: ['nevada'] }),
  ],

  [re.skill]: [
    re.choice('re-1', '¿Adónde va el agua de la lluvia después de caer?', ['Baja por los ríos o bajo tierra hasta el mar', 'Desaparece para siempre', 'Sube enseguida a la nube'], 0,
      'El agua que cae no se pierde: baja por los ríos o se cuela bajo tierra, y llega al mar.', { hint: BACK_HINT }),
    re.tf('re-2', 'Una parte del agua de lluvia se cuela bajo la tierra: son las aguas subterráneas.', true,
      'El agua se mete en la tierra y viaja por debajo del suelo, despacito. Son las aguas subterráneas, y también llegan al mar.'),
    re.tf('re-3', 'El agua que cae en la montaña se queda allí para siempre.', false,
      'El agua va cuesta abajo: baja por la montaña y, por los ríos, llega hasta el mar.'),
    re.match('re-4', ['Río', 'Aguas subterráneas', 'Mar'], ['Agua que baja por la montaña', 'Agua que viaja bajo la tierra', 'Adonde llega el agua al final'],
      'El río baja por la montaña, las aguas subterráneas van por debajo de la tierra, y las dos llegan al mar.'),
    re.complete('re-5', 'El agua corre por los ríos, se guarda en lagos o bajo tierra, y vuelve al mar. Este paso es la ___.', REC, [REC, EVA, CON],
      'Cuando el agua se recoge en ríos, lagos y bajo tierra y vuelve al mar, es la recogida.', { hint: BACK_HINT }),
    re.label('re-6', ['evaporacion', 'recogida'], [EVA, REC, PRE],
      'La flecha de abajo lleva el agua por la tierra de vuelta al mar: es la recogida. La que sube del mar es la evaporación.'),
    re.complete('re-7', 'El agua de la lluvia baja por los ríos y por debajo de la tierra hasta el mar. Este paso se llama ___.', REC, null,
      'El agua se recoge en ríos, lagos y bajo tierra, y vuelve al mar: eso es la recogida.', { hint: BACK_HINT }),
    re.label('re-8', ['recogida'], null,
      'Esa flecha lleva el agua desde la tierra hasta el mar: es la recogida, el último paso.', { hint: BACK_HINT }),
    re.complete('re-9', 'El agua que viaja por debajo de la tierra forma las aguas ___.', 'subterráneas', null,
      '«Subterráneo» quiere decir «debajo de la tierra». Por eso son aguas subterráneas.', { hint: 'Acuérdate del túnel secreto de Gotón.' }),
  ],

  [or.skill]: [
    or.choice('or-1', '¿Cuál es el primer paso del ciclo del agua?', UPPER, 0,
      'Todo empieza cuando el Sol calienta el agua y la hace subir. Sin subir, no hay nubes ni lluvia.', { hint: TRIP_HINT }),
    or.choice('or-2', '¿Qué paso viene justo después de la condensación?', [UPPER[0], UPPER[2], UPPER[3]], 1,
      'Primero se forman las nubes; cuando sus gotas pesan mucho, caen. Por eso después viene la precipitación.', { hint: TRIP_HINT }),
    or.tf('or-3', 'Primero llueve y después se forman las nubes.', false,
      'Para que llueva tiene que haber nubes con gotas. Primero se forman las nubes, y luego llueve.'),
    or.match('or-4', ['Primer paso', 'Segundo paso', 'Tercer paso', 'Cuarto paso'], UPPER,
      'Sube, se junta, cae y vuelve: evaporación, condensación, precipitación y recogida.'),
    or.order('or-5', 'Ordena los pasos del ciclo del agua, empezando cuando el Sol calienta el mar.', UPPER,
      'El agua sube (evaporación), se junta en nubes (condensación), cae (precipitación) y vuelve al mar (recogida).', { hint: TRIP_HINT }),
    or.order('or-6', 'Ordena lo que le pasa al agua.', ['El Sol calienta el agua del mar y sube como vapor', 'El vapor se enfría y forma nubes', 'Las gotas caen como lluvia', 'El agua baja por el río hasta el mar'],
      'Sin calor no hay vapor, sin vapor no hay nubes, y sin nubes no hay lluvia. Después, el agua vuelve al mar.', { hint: TRIP_HINT }),
    or.order('or-7', 'Ordena el viaje de Gotita.', ['Gotita se hace invisible', 'Gotita se abraza a otras gotas', 'Gotita se tira en tobogán', 'Gotita baja por el río'],
      'Gotita sube invisible como vapor, arriba se junta con otras en una nube, cae y vuelve al mar por el río.', { hint: TRIP_HINT }),
    or.label('or-8', ZONES, [...NAMES],
      'Las flechas van en orden: sube, se junta, cae y vuelve. Evaporación, condensación, precipitación y recogida.'),
    or.label('or-9', ZONES, null,
      'Sigue las flechas desde el mar: el agua sube, se junta en la nube, cae y vuelve. Evaporación, condensación, precipitación y recogida.'),
    or.complete('or-10', 'Después de la condensación viene la ___.', PRE, null,
      'Primero se forma la nube; cuando sus gotas pesan mucho, caen. Eso es la precipitación.', { hint: TRIP_HINT }),
    or.complete('or-11', 'El primer paso del ciclo del agua es la ___.', EVA, null,
      'Todo empieza con el calor del Sol, que hace subir el agua como vapor: la evaporación.', { hint: TRIP_HINT }),
  ],

  [id.skill]: [
    id.choice('id-1', '¿Qué hace funcionar el ciclo del agua?', ['El Sol', 'El viento', 'Las nubes', 'La Luna'], 0,
      'El calor del Sol hace subir el agua. El viento y las nubes mueven el agua, pero sin Sol no subiría y no habría nubes ni lluvia.', { hint: WHO_HINT, focus: 'sol' }),
    id.tf('id-2', 'El agua del planeta se gasta y cada vez hay menos.', false,
      'El agua no se gasta ni se fabrica nueva. Es siempre la misma, dando vueltas por el ciclo.'),
    id.tf('id-3', 'Cuando el agua vuelve al mar, el ciclo empieza otra vez.', true,
      'Cuando el agua vuelve al mar, el Sol la calienta otra vez y sube. Por eso es un ciclo.'),
    id.match('id-4', ['El agua del mar', 'El vapor de agua', 'La nieve y el granizo'], ['Líquido', 'Gas', 'Sólido'],
      'El agua cambia de estado: es líquida en el mar, gas cuando es vapor y sólida cuando es hielo o nieve.'),
    id.choice('id-5', '¿Por qué decimos que es un ciclo?', ['Porque vuelve a empezar una y otra vez', 'Porque solo pasa una vez', 'Porque solo pasa en invierno'], 0,
      'Un ciclo es una vuelta que se repite. El agua sube, cae, vuelve al mar y empieza otra vez.'),
    id.complete('id-6', 'El ___ es el motor del ciclo del agua: calienta el agua y la hace subir.', 'Sol', ['Sol', 'viento', 'mar'],
      'Sin el calor del Sol, el agua no se evaporaría. Por eso el Sol es el motor del ciclo.', { hint: WHO_HINT, focus: 'sol' }),
    id.complete('id-7', 'El vapor de agua no se ve porque es agua convertida en ___.', 'gas', ['gas', 'hielo', 'nube'],
      'El agua puede ser líquida, sólida como el hielo o gas como el vapor. El vapor es un gas y no se ve.'),
    id.complete('id-8', 'El agua sube, se junta, cae, vuelve al mar y empieza otra vez. Todo ese viaje se llama ___ del agua.', 'ciclo', ['ciclo', 'estado', 'vapor'],
      'Un ciclo es un viaje que da la vuelta y vuelve a empezar, como el de Gotita. El estado es cómo está el agua: líquida, gas o sólida.'),
    id.complete('id-9', 'Lo que calienta el agua y mueve todo el ciclo del agua es el ___.', 'Sol', null,
      'El Sol calienta el agua y la hace subir. Sin él, el ciclo se pararía.', { hint: WHO_HINT, focus: 'sol', alts: ['calor del Sol'] }),
    id.complete('id-10', 'El agua sube, cae y vuelve a empezar sin parar: por eso decimos que es un ___.', 'ciclo', null,
      'Una vuelta que se repite una y otra vez se llama ciclo.', { hint: 'Acuérdate de lo que dijo Gotita al llegar al mar: «¿Otra vez? ¡Otra vez!».' }),
    id.complete('id-11', 'El agua del mar es líquida, y la nieve y el hielo son agua en estado ___.', 'sólido', null,
      'El agua cambia de estado: líquida en el mar, gas en el vapor y sólida en el hielo y la nieve.', { hint: 'Piensa en cómo es un cubito de hielo: ¿se puede coger con la mano?' }),
  ],
}

export const AGUA: ScienceTopicDef = {
  id: 'cie-agua',
  topic: 'agua',
  title: 'El ciclo del agua',
  art: 'agua',
  terms: TERMS,
  mnemonic: 'Sube, se junta, cae y vuelve',
  story: cuento,
  explain: explicacion,
  retell: 'Cuéntale a {pet} el viaje de Gotita con tus palabras.',
  bank,
}
