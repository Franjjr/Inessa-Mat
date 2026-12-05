/* Informe del adulto (docs/curriculum/PLAN_DOCENTE.md §6): where the child is in the temario, what the mistakes say
   (grouped by kind, with what to do at home) and how the tests went (each prueba inicial and the recall of what was
   learnt weeks ago). Pure: reads the mastery map and the attempts (newest first), no React, no I/O. */
import type { AttemptRecord, EnglishTheme, ErrorType, MasteryMap, ProgressState, SkillKey, SubjectId } from '@/types'
import { isTopicMastered, MASTERED_BOX, stageOfTopic, topicProgress, type Syllabus } from '@/content/syllabus'
import { PLACEMENT_ACTIVITY, PLACEMENT_BLOCKS, PLACEMENT_COUNT, placementBlockOf } from './placement'
import { LENGUA_PLACEMENT_ACTIVITY, LENGUA_PLACEMENT_BLOCKS, LENGUA_PLACEMENT_COUNT, lenguaPlacementBlockOf } from './lengua/placement'
import { ENGLISH_PLACEMENT_ACTIVITY, ENGLISH_PLACEMENT_BLOCKS, ENGLISH_PLACEMENT_COUNT, englishPlacementBlockOf } from './ingles/placement'
import { ENGLISH_WORDS, ENGLISH_THEMES } from './ingles/words'
import { attemptsOf, masteryOf } from './subjects'
import { teachableCourse } from './lengua/teachable'
import { teachableEnglishCourse } from './ingles/teachable'
import { isStuckTopic, topicOfToday } from './topicOfToday'
import { englishSkill } from './skills'
import { fluencyThresholdMs } from './mastery'

const DAY_MS = 24 * 60 * 60 * 1000

// ------------------------------------------------------------------------------------------------ temario

export type TopicState = 'dominado' | 'trabajando' | 'sin-empezar' | 'pendiente'

export interface TopicReport {
  id: string
  name: string
  state: TopicState
  /** Share of the topic's skills mastered, 0..1. */
  progress: number
  current: boolean
  /** Practised on 5 or more days without being mastered: «le cuesta». The session moved on; it comes back in the review. */
  stuck?: true
}

export interface BlockReport {
  id: string
  name: string
  topics: TopicReport[]
  /** Topics that can be practised now (pending ones do not count). */
  available: number
  mastered: number
}

export interface SyllabusReport {
  /** Primary school year of the temario (1..6). */
  course: number
  /** The topic the daily session teaches now, with its stage (1-based number, trimester and world of the adventure). */
  current: { blockName: string; topicName: string; stage: { number: number; total: number; term: number; worldId?: string } | null } | null
  blocks: BlockReport[]
  mastered: number
  available: number
}

/** The course each subject's temario report reads: what its planner can teach now (maths reads the whole temario). */
const TEMARIO_COURSE: Partial<Record<SubjectId, (syllabus: Syllabus) => Syllabus>> = {
  language: (syllabus) => teachableCourse(syllabus),
  english: (syllabus) => teachableEnglishCourse(syllabus),
}

/** Where the child is in the temario: every topic with its state, and the topic the daily session works on now. «Ahora» is
    today's topic (topicOfToday: the topic of today's class stays until tomorrow), as on the home and in the session;
    `today` gives its progress flags and the day (default: now). */
export function syllabusReport(syllabus: Syllabus, allMastery: MasteryMap, subject: SubjectId = 'math', term?: number, today?: { progress?: ProgressState; now?: Date }): SyllabusReport {
  const mastery = masteryOf(allMastery, subject)
  // Lengua and English report the topics their planners can teach (the same view as the home and the session); maths is unchanged.
  const course = TEMARIO_COURSE[subject]?.(syllabus) ?? syllabus
  const now = topicOfToday(course, mastery, today?.progress, today?.now ?? new Date(), term)
  let current: SyllabusReport['current'] = null
  const blocks = course.blocks.map((b): BlockReport => {
    const topics = b.topics.map((t): TopicReport => {
      const pending = t.status !== 'disponible' || t.skills.length === 0
      const seen = t.skills.some((s) => mastery[s])
      const state: TopicState = pending ? 'pendiente' : isTopicMastered(t, mastery) ? 'dominado' : seen ? 'trabajando' : 'sin-empezar'
      if (now?.id === t.id) {
        const st = stageOfTopic(syllabus, t.id)
        const stages = syllabus.stages ?? []
        current = {
          blockName: b.name,
          topicName: t.name,
          stage: st ? { number: stages.indexOf(st) + 1, total: stages.length, term: st.term, ...(st.worldId ? { worldId: st.worldId } : {}) } : null,
        }
      }
      return { id: t.id, name: t.name, state, progress: pending ? 0 : topicProgress(t, mastery), current: now?.id === t.id, ...(!pending && isStuckTopic(t, mastery, today?.progress?.flags) ? { stuck: true as const } : {}) }
    })
    return {
      id: b.id,
      name: b.name,
      topics,
      available: topics.filter((t) => t.state !== 'pendiente').length,
      mastered: topics.filter((t) => t.state === 'dominado').length,
    }
  })
  return {
    course: syllabus.course,
    current,
    blocks,
    mastered: blocks.reduce((n, b) => n + b.mastered, 0),
    available: blocks.reduce((n, b) => n + b.available, 0),
  }
}

/** What the child needed in one topic over the last days: «No lo sabía» and «Necesitó otro intento». */
export interface TopicNeeds {
  /** Answers with «No lo sé» (errorType dont-know). */
  dontKnow: number
  /** Answers that took another try («Inténtalo otra vez»). */
  retried: number
}

/** Per topic of the temario, the «No lo sé» and the retried answers of the last `days` days. Topics with none are left out. */
export function topicNeeds(syllabus: Syllabus, allAttempts: readonly AttemptRecord[], now: Date, days = 30, subject: SubjectId = 'math'): Record<string, TopicNeeds> {
  const attempts = attemptsOf(allAttempts, subject)
  const topicOf = new Map<string, string>()
  for (const b of syllabus.blocks) for (const t of b.topics) for (const sk of t.skills) topicOf.set(sk, t.id)
  const t = now.getTime()
  const from = t - days * DAY_MS
  const out: Record<string, TopicNeeds> = {}
  for (const a of attempts) {
    const at = Date.parse(a.createdAt)
    if (!(at >= from && at <= t)) continue
    const id = topicOf.get(a.skill)
    if (!id) continue
    const need = out[id] ?? (out[id] = { dontKnow: 0, retried: 0 })
    if (a.errorType === 'dont-know') need.dontKnow += 1
    if ((a.retries ?? 0) > 0) need.retried += 1
  }
  return out
}

// ------------------------------------------------------------------------------------------------ speed

/** The tables the child answers from memory (quick) and the ones still slowed down (slow), from the average time of the
    facts she has dominated. A table needs three dominated facts with a time to be said at all. */
export interface SpeedReport {
  quick: number[]
  slow: number[]
}

/** Lenient pace on purpose (7 s, the pen and touch threshold): the report says «todavía lo piensa», it never scolds. */
const SPEED_LENIENT_MS = fluencyThresholdMs('pen', 'fact-mul')
const SPEED_MIN_FACTS = 3

export function speedReport(mastery: MasteryMap): SpeedReport {
  const quick: number[] = []
  const slow: number[] = []
  for (let n = 1; n <= 10; n++) {
    const times: number[] = []
    for (let k = 1; k <= 10; k++) {
      const m = mastery[`mul:${Math.min(n, k)}x${Math.max(n, k)}`]
      if (m && m.box >= MASTERED_BOX && m.avgMs !== null) times.push(m.avgMs)
    }
    if (times.length < SPEED_MIN_FACTS) continue
    const average = times.reduce((sum, ms) => sum + ms, 0) / times.length
    if (average <= SPEED_LENIENT_MS) quick.push(n)
    else slow.push(n)
  }
  return { quick, slow }
}

// ------------------------------------------------------------------------------------------------ errors

export type ErrorGroupId = 'tablas' | 'llevadas' | 'posicion' | 'problemas' | 'reloj' | 'fracciones-geometria' | 'despiste' | 'otros'
  | 'lengua-gramatica' | 'lengua-ortografia' | 'lengua-vocabulario' | 'lengua-lectura' | 'lengua-otros'
  | 'ingles-escritura' | 'ingles-oido' | 'ingles-numeros' | 'ingles-otros'
  | 'ciencias-confusion' | 'ciencias-orden' | 'ciencias-escritura' | 'ciencias-otros'

/** The kinds of mistake of the plan (§6), each with what it means and what helps at home. */
export const ERROR_GROUPS: { id: ErrorGroupId; label: string; meaning: string; advice: string }[] = [
  {
    id: 'tablas',
    label: 'Tablas y cálculo básico',
    meaning: 'Falla un resultado de la tabla o una suma o resta de una cifra dentro de una cuenta.',
    advice: 'Repasar un rato esas tablas, pocas cada día. Decirlas en voz alta en el coche o paseando también ayuda.',
  },
  {
    id: 'llevadas',
    label: 'Llevadas y préstamos',
    meaning: 'Se le olvida la llevada, pide prestado mal o se lía con los ceros al restar.',
    advice: 'Hacer alguna cuenta en papel diciendo en voz alta cada paso: «me llevo una», «le pido a la vecina».',
  },
  {
    id: 'posicion',
    label: 'Valor de posición',
    meaning: 'Coloca una cifra en una columna que no le toca (unidades, decenas, centenas).',
    advice: 'Escribir números con su nombre de columna (U, D, C, M) y contar con billetes de 1, 10 y 100.',
  },
  {
    id: 'problemas',
    label: 'Leer el problema',
    meaning: 'Elige una operación que no toca o se equivoca en el primer paso de un problema.',
    advice: 'Antes de calcular, pedirle que cuente el problema con sus palabras y diga qué se busca.',
  },
  {
    id: 'reloj',
    label: 'Reloj',
    meaning: 'Confunde la aguja de las horas con la de los minutos, o la mañana con la tarde.',
    advice: 'Preguntarle la hora en un reloj de agujas de casa varias veces al día.',
  },
  {
    id: 'fracciones-geometria',
    label: 'Fracciones y figuras',
    meaning: 'Toma por iguales partes que no lo son, cuenta mal las partes o confunde una figura con otra.',
    advice: 'Partir una pizza o una hoja en partes iguales, y buscar figuras y ángulos rectos por casa.',
  },
  {
    id: 'lengua-gramatica',
    label: 'Gramática de Lengua',
    meaning: 'Confunde la clase de una palabra (sustantivo, adjetivo, verbo, artículo), el género, el número, el tiempo del verbo o la tilde de una palabra cambiada, o confunde el sujeto con el predicado.',
    advice: 'Leer la frase en voz alta y preguntar: ¿quién hace la acción? ¿cuándo pasa? Cambiar una palabra de género o de número y decir cómo queda.',
  },
  {
    id: 'lengua-ortografia',
    label: 'Ortografía y sílabas',
    meaning: 'Escribe mal una letra (c/qu, g/gu, r/rr, mp/mb), olvida una mayúscula o un signo, corta mal las sílabas o toca otra sílaba como la fuerte.',
    advice: 'Dictarle palabras en voz alta y pedirle que deletree la letra difícil. Leer en voz alta lo que escribe y buscar los signos al final de cada frase.',
  },
  {
    id: 'lengua-vocabulario',
    label: 'Vocabulario y abecedario',
    meaning: 'Confunde sinónimos, antónimos, familias de palabras, diminutivos o aumentativos, o no ordena bien las palabras del abecedario.',
    advice: 'Jugar a decir palabras que signifiquen lo mismo o lo contrario, y ordenar una lista (la compra, los nombres de la clase) por la primera letra.',
  },
  {
    id: 'lengua-lectura',
    label: 'Comprensión de textos',
    meaning: 'Responde mal a una pregunta de un texto: toma una frase que no responde, confunde el orden de lo que pasa o la idea principal.',
    advice: 'Leer el texto dos veces, la primera en voz alta. Después preguntarle: ¿qué pasó primero? ¿de qué trata el texto?',
  },
  {
    id: 'lengua-otros',
    label: 'Otros fallos de Lengua',
    meaning: 'Casillas sin escribir o fallos sin un tipo concreto.',
    advice: 'Pedirle que diga en voz alta cómo lo ha pensado: así se ve dónde se lía.',
  },
  {
    id: 'ingles-escritura',
    label: 'Escribir palabras en inglés',
    meaning: 'Escribe mal una palabra en inglés: le falta una letra, le sobra una o cambia una.',
    advice: 'Deletrear la palabra en voz alta, letra a letra, y mirar bien el dibujo antes de escribirla.',
  },
  {
    id: 'ingles-oido',
    label: 'Oír en inglés',
    meaning: 'Confunde la palabra o el número que oye en inglés.',
    advice: 'Repetir juntos la palabra en voz alta y señalar el dibujo o el número con los dedos.',
  },
  {
    id: 'ingles-numeros',
    label: 'Operaciones en inglés',
    meaning: 'Da mal el resultado de una suma, una resta o una multiplicación que oye en inglés.',
    advice: 'Decir la operación en inglés y en español, y hacer la cuenta con fichas o con los dedos.',
  },
  {
    id: 'ingles-otros',
    label: 'Otros fallos de Inglés',
    meaning: 'Toca otra tarjeta o pierde una pareja del juego de memoria.',
    advice: 'Pedirle que diga la palabra en inglés antes de tocar la respuesta.',
  },
  {
    id: 'ciencias-confusion',
    label: 'Confundir términos de Ciencias',
    meaning: 'Toma un paso, una capa o una pareja por otra del mismo tema, o elige una opción que no es.',
    advice: 'Contar juntos el cuento de Gotita, o el viaje hacia arriba por las capas, señalando cada parte en el dibujo.',
  },
  {
    id: 'ciencias-orden',
    label: 'Orden en Ciencias',
    meaning: 'Pone en otro orden los pasos del ciclo del agua o las capas de la atmósfera.',
    advice: 'Pedirle que cuente el recorrido con sus palabras, paso a paso, empezando por el Sol o por el suelo.',
  },
  {
    id: 'ciencias-escritura',
    label: 'Escribir términos de Ciencias',
    meaning: 'Escribe un término con una letra de más, de menos o cambiada.',
    advice: 'Leer la palabra en voz alta separándola en sílabas y escribirla despacio, fijándose en cómo termina.',
  },
  {
    id: 'ciencias-otros',
    label: 'Otros fallos de Ciencias',
    meaning: 'Casillas sin rellenar o respuestas que no son un término del tema.',
    advice: 'Volver a mirar el dibujo juntos y pedirle que diga en voz alta qué ve en cada zona.',
  },
  {
    id: 'despiste',
    label: 'Despistes',
    meaning: 'Deja casillas sin completar, se pasa con el resto de la división o ve un error donde no lo hay.',
    advice: 'Repasar la cuenta antes de darla por terminada.',
  },
  {
    id: 'otros',
    label: 'Otros fallos',
    meaning: 'Fallos sin un tipo concreto (por ejemplo, en dinero, medidas o la prueba inicial).',
    advice: 'Pedirle que cuente en voz alta cómo lo ha pensado: así se ve dónde se lía.',
  },
]

const GROUP_OF: Partial<Record<ErrorType, ErrorGroupId | null>> = {
  'fact': 'tablas',
  'quotient-off': 'tablas',
  'carry-forgot': 'llevadas',
  'carry-wrong': 'llevadas',
  'borrow-forgot': 'llevadas',
  'smaller-from-larger': 'llevadas',
  'zero-borrow': 'llevadas',
  'misaligned': 'posicion',
  'place-value': 'posicion',
  'operation': 'problemas',
  'bar-placement': 'problemas',
  'step': 'problemas',
  'clock-hour': 'reloj',
  'clock-minute': 'reloj',
  'clock-period': 'reloj',
  'fraction-parts': 'fracciones-geometria',
  'fraction-count': 'fracciones-geometria',
  'geo-name': 'fracciones-geometria',
  'geo-perimeter': 'fracciones-geometria',
  'left-right': 'fracciones-geometria',
  'word-class': 'lengua-gramatica',
  'word-form': 'lengua-gramatica',
  'sentence-part': 'lengua-gramatica',
  'spelling': 'lengua-ortografia',
  'capital': 'lengua-ortografia',
  'punctuation': 'lengua-ortografia',
  'stress': 'lengua-ortografia',
  'syllable': 'lengua-ortografia',
  'dictation': 'lengua-ortografia',
  'alphabet': 'lengua-vocabulario',
  'word-pair': 'lengua-vocabulario',
  'reading': 'lengua-lectura',
  'incomplete': 'despiste',
  'false-alarm': 'despiste',
  'remainder-too-big': 'despiste',
  'other': 'otros',
  'recognition': null, // the handwriting was misread: not a maths mistake
  'calig-shape': null, 'calig-line': null, 'calig-size': null, 'calig-start': null, // Caligrafía: not in maths reports
  'dont-know': null, // «No lo sé» in the placement test: a topic to learn, not a pattern of mistakes
}

/** In Lengua a blank answer and any other slip are not maths-like «despiste» or «otros». */
const LENGUA_OWN: Partial<Record<ErrorType, ErrorGroupId>> = { incomplete: 'lengua-otros', other: 'lengua-otros' }

/** English: a typed word goes to «escribir», a heard word or number to «oír», a result to «operaciones». */
const ENGLISH_GROUP_OF: Partial<Record<ErrorType, ErrorGroupId | null>> = {
  'eng-spelling': 'ingles-escritura',
  'eng-near-miss': 'ingles-escritura',
  'eng-listening': 'ingles-oido',
  'eng-number': 'ingles-numeros',
  'other': 'ingles-otros',
  'recognition': null,
  'dont-know': null,
}

/** Ciencias: a mixed-up term, a wrong order and a misspelt term have their own group; blanks and anything else go to «otros». */
const SCIENCE_GROUP_OF: Partial<Record<ErrorType, ErrorGroupId | null>> = {
  'sci-confusion': 'ciencias-confusion',
  'sci-order': 'ciencias-orden',
  'sci-spelling': 'ciencias-escritura',
  'other': 'ciencias-otros',
  'incomplete': 'ciencias-otros',
  'recognition': null,
  'dont-know': null,
}

/** Per subject: the group of each error type (its own table over the maths one) and the group of any other type. */
const GROUP_BY_SUBJECT: Partial<Record<SubjectId, { table: Partial<Record<ErrorType, ErrorGroupId | null>>; other: ErrorGroupId }>> = {
  math: { table: GROUP_OF, other: 'otros' },
  language: { table: { ...GROUP_OF, ...LENGUA_OWN }, other: 'otros' },
  english: { table: ENGLISH_GROUP_OF, other: 'ingles-otros' },
  science: { table: SCIENCE_GROUP_OF, other: 'ciencias-otros' },
}

/** The group of an error type of a subject; null when it is not a mistake to report (recognition, «No lo sé»). */
export function errorGroupOf(errorType: ErrorType, subject: SubjectId = 'math'): ErrorGroupId | null {
  const { table, other } = GROUP_BY_SUBJECT[subject] ?? GROUP_BY_SUBJECT.math!
  return errorType in table ? table[errorType] ?? null : other
}

/** The subject a group belongs to: the Lengua, English and Ciencias groups carry their prefix, the rest are maths. */
const SUBJECT_OF_GROUP: [prefix: string, subject: SubjectId][] = [['lengua-', 'language'], ['ingles-', 'english'], ['ciencias-', 'science']]
const groupSubject = (id: ErrorGroupId): SubjectId => SUBJECT_OF_GROUP.find(([prefix]) => id.startsWith(prefix))?.[1] ?? 'math'

export interface ErrorGroupReport {
  id: ErrorGroupId
  label: string
  meaning: string
  advice: string
  /** Mistakes in the last `days` days. */
  count: number
  /** Mistakes in the `days` days before that (to say whether it is going down). */
  previous: number
  /** The most frequent error types inside the group, most frequent first. */
  types: { errorType: ErrorType; count: number }[]
  /** The latest wrong answers of the group in the window, newest first (up to three): what was asked and what was written. */
  examples: WrongExample[]
}

/** One wrong answer as the report shows it: the skill it was on, what the child wrote and the right answer. */
export interface WrongExample {
  skill: SkillKey
  given: string
  expected: string
}

/** How many wrong answers per group the report keeps as examples. */
const EXAMPLES_PER_GROUP = 3

export interface ErrorReport {
  days: number
  /** Answered items in the window (placement included), to put the mistakes in proportion. */
  answered: number
  wrong: number
  groups: ErrorGroupReport[]
}

/** Wrong answers of the last `days` days grouped by kind, most frequent first and «otros» last. Groups with no mistake now or before are left out.
 *  Each subject has its own groups (the Lengua ones start with `lengua-`). */
export function errorReport(allAttempts: readonly AttemptRecord[], now: Date, days = 30, subject: SubjectId = 'math'): ErrorReport {
  const attempts = attemptsOf(allAttempts, subject)
  const t = now.getTime()
  const from = t - days * DAY_MS
  const before = from - days * DAY_MS
  const groups = new Map<ErrorGroupId, { count: number; previous: number; types: Map<ErrorType, number>; examples: WrongExample[] }>()
  let answered = 0
  let wrong = 0
  for (const a of attempts) {
    const at = Date.parse(a.createdAt)
    if (!(at >= before && at <= t)) continue
    if (a.graded === false) continue // a retry row is not a first answer: not in the answered/wrong counts
    const recent = at >= from
    if (recent && a.errorType !== 'recognition') answered += 1
    if (a.correct) continue
    const group = errorGroupOf(a.errorType ?? 'other', subject)
    if (!group) continue
    const g = groups.get(group) ?? { count: 0, previous: 0, types: new Map(), examples: [] as WrongExample[] }
    if (recent) {
      wrong += 1
      g.count += 1
      const type = a.errorType ?? 'other'
      g.types.set(type, (g.types.get(type) ?? 0) + 1)
      // Attempts come newest first, so the first ones kept are the latest mistakes.
      if (g.examples.length < EXAMPLES_PER_GROUP) g.examples.push({ skill: a.skill, given: a.given, expected: a.expected })
    } else {
      g.previous += 1
    }
    groups.set(group, g)
  }
  return {
    days,
    answered,
    wrong,
    groups: ERROR_GROUPS.filter((d) => groups.has(d.id) && groupSubject(d.id) === subject)
      .map((d) => {
        const g = groups.get(d.id)!
        const types = [...g.types].map(([errorType, count]) => ({ errorType, count })).sort((x, y) => y.count - x.count || x.errorType.localeCompare(y.errorType))
        return { ...d, count: g.count, previous: g.previous, types, examples: g.examples }
      })
      .sort((x, y) => Number(x.id === 'otros') - Number(y.id === 'otros') || y.count - x.count || y.previous - x.previous),
  }
}

// ------------------------------------------------------------------------------------------------ English words

/** The English words of the report: learnt by theme, the ones that fail, and the numbers the child knows. */
export interface EnglishWordsReport {
  /** Per theme, the English words of the theme when its skill is mastered (every theme is listed, empty when none). */
  learnt: Record<EnglishTheme, string[]>
  /** Words whose last two first answers include a wrong one, with what the child typed in each wrong one. Newest first. */
  failing: { word: string; given: string[] }[]
  /** Up to 100 once 21 to 100 is mastered, up to 20 once 0 to 20 is (0 when none). The operations mastered. */
  numbers: { upTo: number; ops: ('plus' | 'minus' | 'times')[] }
}

/** The typed English kinds: the child writes the word, so what was written can be shown. */
const TYPED_WORD_KINDS = ['eng-write-word', 'eng-scramble']

/** The English words and numbers of the report, from the mastery map and the attempts (newest first). */
export function englishWordsReport(allAttempts: readonly AttemptRecord[], mastery: MasteryMap): EnglishWordsReport {
  const mastered = (skill: SkillKey) => (mastery[skill]?.box ?? -1) >= MASTERED_BOX
  const learnt = Object.fromEntries(ENGLISH_THEMES.map((t) => [t, [] as string[]])) as Record<EnglishTheme, string[]>
  for (const w of ENGLISH_WORDS) if (mastered(englishSkill('voc', w.theme))) learnt[w.theme].push(w.en)

  // The first two graded answers of each typed word, newest first (a retry row does not grade, and is not a first answer).
  const lastTwo = new Map<string, AttemptRecord[]>()
  for (const a of attemptsOf(allAttempts, 'english')) {
    if (a.graded === false || !TYPED_WORD_KINDS.includes(a.kind)) continue
    const list = lastTwo.get(a.expected) ?? []
    if (list.length < 2) list.push(a)
    lastTwo.set(a.expected, list)
  }
  const failing = [...lastTwo]
    .filter(([, list]) => list.some((a) => !a.correct))
    .map(([word, list]) => ({ word, given: [...new Set(list.filter((a) => !a.correct).map((a) => a.given))] }))

  const upTo = mastered(englishSkill('num', '21-100')) ? 100 : mastered(englishSkill('num', '0-20')) ? 20 : 0
  const ops = (['plus', 'minus', 'times'] as const).filter((op) => mastered(englishSkill('num', 'ops', op)))
  return { learnt, failing, numbers: { upTo, ops } }
}

// ------------------------------------------------------------------------------------------------ tests

export interface PlacementRun {
  /** When the run started. */
  startedAt: string
  answered: number
  correct: number
  complete: boolean
  blocks: { id: string; label: string; correct: number; total: number }[]
}

/** A new run starts when the session changes or after this pause. */
const RUN_GAP_MS = 2 * 60 * 60 * 1000

/** Every prueba inicial of a subject the child has done, oldest first. Attempts come newest first. */
/** Each subject's prueba inicial: the activity name its attempts carry, its questions, its blocks and the block of a skill. */
const PLACEMENT_BY_SUBJECT: Partial<Record<SubjectId, {
  activity: string; count: number; blocks: { id: string; label: string }[]; blockOf: (skill: SkillKey) => string | null
}>> = {
  math: { activity: PLACEMENT_ACTIVITY, count: PLACEMENT_COUNT, blocks: PLACEMENT_BLOCKS, blockOf: placementBlockOf },
  language: { activity: LENGUA_PLACEMENT_ACTIVITY, count: LENGUA_PLACEMENT_COUNT, blocks: LENGUA_PLACEMENT_BLOCKS, blockOf: lenguaPlacementBlockOf },
  english: { activity: ENGLISH_PLACEMENT_ACTIVITY, count: ENGLISH_PLACEMENT_COUNT, blocks: ENGLISH_PLACEMENT_BLOCKS, blockOf: englishPlacementBlockOf },
}

export function placementRuns(allAttempts: readonly AttemptRecord[], subject: SubjectId = 'math'): PlacementRun[] {
  const { activity, count, blocks: defs, blockOf } = PLACEMENT_BY_SUBJECT[subject] ?? PLACEMENT_BY_SUBJECT.math!
  const items = attemptsOf(allAttempts, subject).filter((a) => a.context.activity === activity).slice().reverse()
  const runs: AttemptRecord[][] = []
  for (const a of items) {
    const run = runs[runs.length - 1]
    const last = run?.[run.length - 1]
    const sameRun = last && last.sessionId === a.sessionId && Date.parse(a.createdAt) - Date.parse(last.createdAt) < RUN_GAP_MS
      && run.length < count
    if (sameRun) run.push(a)
    else runs.push([a])
  }
  return runs.map((run) => {
    const blocks = defs.map((b) => ({ ...b, correct: 0, total: 0 }))
    for (const a of run) {
      const block = blocks.find((b) => b.id === blockOf(a.skill))
      if (!block) continue
      block.total += 1
      if (a.correct) block.correct += 1
    }
    return {
      startedAt: run[0].createdAt,
      answered: run.length,
      correct: run.filter((a) => a.correct).length,
      complete: run.length >= count,
      blocks,
    }
  })
}

export interface RecallReport {
  /** Gap that makes an answer a recall check. */
  minDays: number
  /** Answers that came back after the gap, on skills that were right the time before. */
  checked: number
  remembered: number
}

/**
 * Prueba de recuerdo: of what the child answered right, how much is still right when it comes back two weeks or more
 * later. Only the skill's first answer after the gap counts (the review that follows is practice, not memory).
 */
export function recallReport(allAttempts: readonly AttemptRecord[], now: Date, minDays = 14, windowDays = 90): RecallReport {
  const attempts = attemptsOf(allAttempts, 'math') // maths only
  const from = now.getTime() - windowDays * DAY_MS
  const bySkill = new Map<string, AttemptRecord[]>()
  for (const a of attempts) {
    // A retry row (graded: false) is practice, not a first answer: it is neither checked nor a memory of the past.
    if (a.errorType === 'recognition' || a.graded === false) continue
    const list = bySkill.get(a.skill) ?? []
    list.push(a)
    bySkill.set(a.skill, list)
  }
  let checked = 0
  let remembered = 0
  for (const list of bySkill.values()) {
    // newest first: list[i] came after list[i + 1]
    for (let i = 0; i < list.length - 1; i++) {
      const a = list[i]
      const prev = list[i + 1]
      if (Date.parse(a.createdAt) < from) break
      if (!prev.correct || Date.parse(a.createdAt) - Date.parse(prev.createdAt) < minDays * DAY_MS) continue
      checked += 1
      if (a.correct && a.hintsUsed === 0) remembered += 1
    }
  }
  return { minDays, checked, remembered }
}
