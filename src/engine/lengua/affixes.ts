/* Prefijos y sufijos de Lengua de 3.º (voc:prefijos, voc:sufijos), con el tipo de pares (lng-pair-words). Cuatro formas:
     afijo     elegir el prefijo o el sufijo que forma la palabra que se describe («lo contrario de hacer»)
     sentido   elegir lo que significa el prefijo o el sufijo en una palabra («des-» en deshacer: lo contrario)
     partes    elegir cómo se separa la palabra en prefijo + palabra, o en palabra + sufijo (des + hacer, zapat + ero)
     escribir  escribir la palabra nueva (zapato + -ero → zapatero), desde la caja 2
   Los bancos son propios. Las opciones que no sirven son de otro significado: nunca se ofrecen dos prefijos que quieren decir
   lo mismo (des- e in-) ni dos sufijos de persona (-ero e -ista), así que solo una opción es correcta. Las pistas nunca dan la
   respuesta: sus ejemplos son de otro significado y de otra palabra. Los diminutivos y aumentativos están en vocabulary.ts. */
import type { Hint, LngPairWordsExercise, Rng, SkillKey } from '@/types'
import { hashString, pick, shuffle } from '../rng'

export type AffixArea = 'prefijos' | 'sufijos'
export type AffixForm = 'afijo' | 'sentido' | 'partes' | 'escribir'

/** One word made with a prefix or a suffix. `root` + `affix` (or `affix` + `root`) is the word, letter by letter: the root
    of a suffix drops the last vowel of the base (zapat-ero) or the r of a verb (nada-dor). */
export interface AffixItem {
  word: string
  base: string
  affix: string
  root: string
  /** The meaning group: two items of the same group never share a question. */
  meaning: string
  /** What the word means, without naming it: «lo contrario de hacer», «la persona que arregla zapatos». */
  desc: string
  /** The split into root and suffix reads oddly (nada + dor): the item is not asked as «partes». */
  noSplit?: true
}

const pre = (word: string, affix: string, meaning: string, desc: string): AffixItem =>
  ({ word, base: word.slice(affix.length), affix, root: word.slice(affix.length), meaning, desc })
const suf = (word: string, base: string, affix: string, meaning: string, desc: string, noSplit = false): AffixItem =>
  ({ word, base, affix, root: word.slice(0, word.length - affix.length), meaning, desc, ...(noSplit ? { noSplit: true as const } : {}) })

export const PREFIXES: AffixItem[] = [
  pre('deshacer', 'des', 'contrario', 'lo contrario de hacer'),
  pre('desatar', 'des', 'contrario', 'lo contrario de atar'),
  pre('desordenar', 'des', 'contrario', 'lo contrario de ordenar'),
  pre('destapar', 'des', 'contrario', 'lo contrario de tapar'),
  pre('descolgar', 'des', 'contrario', 'lo contrario de colgar'),
  pre('desconocido', 'des', 'contrario', 'lo contrario de conocido'),
  pre('desobedecer', 'des', 'contrario', 'lo contrario de obedecer'),
  pre('imposible', 'im', 'contrario', 'que no es posible'),
  pre('impaciente', 'im', 'contrario', 'que no es paciente'),
  pre('imperfecto', 'im', 'contrario', 'que no es perfecto'),
  pre('inútil', 'in', 'contrario', 'que no es útil'),
  pre('invisible', 'in', 'contrario', 'que no se puede ver'),
  pre('incómodo', 'in', 'contrario', 'que no es cómodo'),
  pre('injusto', 'in', 'contrario', 'que no es justo'),
  pre('releer', 're', 'otra-vez', 'leer otra vez'),
  pre('rehacer', 're', 'otra-vez', 'hacer otra vez'),
  pre('recalentar', 're', 'otra-vez', 'calentar otra vez'),
  pre('reabrir', 're', 'otra-vez', 'abrir otra vez'),
  pre('repintar', 're', 'otra-vez', 'pintar otra vez'),
  pre('recontar', 're', 'otra-vez', 'contar otra vez'),
  pre('prehistoria', 'pre', 'antes', 'el tiempo de antes de la historia escrita'),
  pre('precalentar', 'pre', 'antes', 'calentar antes de usar'),
  pre('prever', 'pre', 'antes', 'ver lo que pasará antes de que pase'),
  pre('preescolar', 'pre', 'antes', 'lo que va antes de la etapa escolar'),
  pre('submarino', 'sub', 'debajo', 'que navega por debajo del mar'),
  pre('subrayar', 'sub', 'debajo', 'hacer una raya por debajo'),
  pre('subsuelo', 'sub', 'debajo', 'lo que hay por debajo del suelo'),
  pre('subtítulo', 'sub', 'debajo', 'el título pequeño que va por debajo del título'),
]

export const SUFFIXES: AffixItem[] = [
  suf('zapatero', 'zapato', 'ero', 'persona', 'la persona que arregla zapatos'),
  suf('cartero', 'carta', 'ero', 'persona', 'la persona que reparte las cartas'),
  suf('jardinero', 'jardín', 'ero', 'persona', 'la persona que cuida el jardín'),
  suf('granjero', 'granja', 'ero', 'persona', 'la persona que trabaja en la granja'),
  suf('cocinero', 'cocina', 'ero', 'persona', 'la persona que trabaja en la cocina'),
  suf('zapatería', 'zapato', 'ería', 'tienda', 'la tienda donde se venden zapatos'),
  suf('frutería', 'fruta', 'ería', 'tienda', 'la tienda donde se vende fruta'),
  suf('librería', 'libro', 'ería', 'tienda', 'la tienda donde se venden libros'),
  suf('pastelería', 'pastel', 'ería', 'tienda', 'la tienda donde se venden pasteles'),
  suf('juguetería', 'juguete', 'ería', 'tienda', 'la tienda donde se venden juguetes'),
  suf('pescadería', 'pescado', 'ería', 'tienda', 'la tienda donde se vende pescado'),
  suf('joyería', 'joya', 'ería', 'tienda', 'la tienda donde se venden joyas'),
  suf('nadador', 'nadar', 'dor', 'persona', 'la persona que nada', true),
  suf('jugador', 'jugar', 'dor', 'persona', 'la persona que juega', true),
  suf('ganador', 'ganar', 'dor', 'persona', 'la persona que gana', true),
  suf('patinador', 'patinar', 'dor', 'persona', 'la persona que patina', true),
  suf('corredor', 'correr', 'dor', 'persona', 'la persona que corre', true),
  suf('pianista', 'piano', 'ista', 'persona', 'la persona que toca el piano'),
  suf('futbolista', 'fútbol', 'ista', 'persona', 'la persona que juega al fútbol'),
  suf('taxista', 'taxi', 'ista', 'persona', 'la persona que conduce un taxi'),
  suf('violinista', 'violín', 'ista', 'persona', 'la persona que toca el violín'),
  suf('guitarrista', 'guitarra', 'ista', 'persona', 'la persona que toca la guitarra'),
  suf('miedoso', 'miedo', 'oso', 'mucho', 'alguien que tiene mucho miedo'),
  suf('cariñoso', 'cariño', 'oso', 'mucho', 'alguien que da mucho cariño'),
  suf('ruidoso', 'ruido', 'oso', 'mucho', 'algo que hace mucho ruido'),
  suf('peligroso', 'peligro', 'oso', 'mucho', 'algo que tiene mucho peligro'),
  suf('gracioso', 'gracia', 'oso', 'mucho', 'alguien que tiene mucha gracia'),
  suf('perezoso', 'pereza', 'oso', 'mucho', 'alguien que tiene mucha pereza'),
  suf('famoso', 'fama', 'oso', 'mucho', 'alguien que tiene mucha fama'),
]

/** What each meaning group says, as an option of the «sentido» question. */
export const AFFIX_MEANING: Record<string, string> = {
  contrario: 'lo contrario o «no»',
  'otra-vez': 'otra vez',
  antes: 'antes de',
  debajo: 'por debajo de',
  persona: 'una persona: su oficio o lo que hace',
  tienda: 'una tienda donde se vende algo',
  mucho: 'que tiene mucho de algo',
}

const BANK: Record<AffixArea, AffixItem[]> = { prefijos: PREFIXES, sufijos: SUFFIXES }

/** The affix as the child reads it: «des-» before the word, «-ero» after it. */
export const affixLabel = (area: AffixArea, affix: string) => (area === 'prefijos' ? `${affix}-` : `-${affix}`)
/** The two pieces of a word, as the «partes» option shows them: «des + hacer», «zapat + ero». */
const splitLabel = (area: AffixArea, it: AffixItem) => (area === 'prefijos' ? `${it.affix} + ${it.root}` : `${it.root} + ${it.affix}`)

/** One affix of each other meaning group (the item's own group never comes twice), as options. */
function affixOptions(area: AffixArea, it: AffixItem, rng: Rng): string[] {
  const others = [...new Set(BANK[area].filter((x) => x.meaning !== it.meaning).map((x) => x.meaning))]
  const groups = shuffle(rng, others).slice(0, 2)
  const wrong = groups.map((g) => pick(rng, [...new Set(BANK[area].filter((x) => x.meaning === g).map((x) => x.affix))]))
  return [it.affix, ...wrong].map((a) => affixLabel(area, a))
}

/** Splits at the wrong place: the boundary moved one letter (or two) to each side. */
function wrongSplits(it: AffixItem, area: AffixArea): string[] {
  const cut = area === 'prefijos' ? it.affix.length : it.root.length
  const out: string[] = []
  for (const d of [-1, 1, -2, 2]) {
    const at = cut + d
    if (at < 1 || at > it.word.length - 1) continue
    const label = `${it.word.slice(0, at)} + ${it.word.slice(at)}`
    if (!out.includes(label)) out.push(label)
    if (out.length === 2) break
  }
  return out
}

const QUESTION: Record<AffixArea, Record<AffixForm, (it: AffixItem) => string>> = {
  prefijos: {
    afijo: (it) => `¿Qué prefijo le pones a «${it.base}» para decir «${it.desc}»?`,
    sentido: (it) => `¿Qué significa el prefijo «${it.affix}-» en «${it.word}»?`,
    partes: (it) => `¿Cómo se separa «${it.word}» en prefijo y palabra?`,
    escribir: (it) => `Junta el prefijo y la palabra. Escribe la palabra nueva: «${it.affix}-» + «${it.base}»`,
  },
  sufijos: {
    afijo: (it) => `¿Qué sufijo le pones a «${it.base}» para decir «${it.desc}»?`,
    sentido: (it) => `¿Qué significa el sufijo «-${it.affix}» en «${it.word}»?`,
    partes: (it) => `¿Cómo se separa «${it.word}» en palabra y sufijo?`,
    escribir: (it) => `Junta la palabra y el sufijo. Escribe la palabra nueva: «${it.base}» + «-${it.affix}»`,
  },
}

/** The exercise of a prefix or suffix skill. From box 2, two in five are written (the new word); the rest are chosen. */
export function buildAffix(area: AffixArea, skill: SkillKey, rng: Rng, box: number): LngPairWordsExercise {
  const it = pick(rng, BANK[area])
  const forms: AffixForm[] = ['afijo', 'sentido', ...(it.noSplit ? [] : ['partes' as const])]
  const form: AffixForm = box >= 2 && rng() < 0.4 ? 'escribir' : pick(rng, forms)
  const base = { id: `lng-pair-words:${area}:${form}:${it.word}`, kind: 'lng-pair-words' as const, skill, difficulty: form === 'escribir' ? 3 : 2, question: QUESTION[area][form](it) }
  if (form === 'escribir') return { ...base, mode: 'text', options: [], answer: it.word }
  let answer: string
  let options: string[]
  if (form === 'afijo') {
    answer = affixLabel(area, it.affix)
    options = affixOptions(area, it, rng)
  } else if (form === 'sentido') {
    answer = AFFIX_MEANING[it.meaning]
    const others = shuffle(rng, [...new Set(BANK[area].map((x) => x.meaning))].filter((m) => m !== it.meaning)).slice(0, 2)
    options = [answer, ...others.map((m) => AFFIX_MEANING[m])]
  } else {
    answer = splitLabel(area, it)
    options = [answer, ...wrongSplits(it, area)]
  }
  return { ...base, mode: 'choice', options: shuffle(rng, options), answer }
}

/** The item and the form of an affix exercise, read back from its id. */
export function affixOf(ex: LngPairWordsExercise): { area: AffixArea; form: AffixForm; item: AffixItem } | null {
  const [, area, form, word] = ex.id.split(':')
  if (area !== 'prefijos' && area !== 'sufijos') return null
  const item = BANK[area].find((x) => x.word === word)
  return item ? { area, form: form as AffixForm, item } : null
}

// ---------------------------------------------------------------- hints

const hint = (level: 1 | 2 | 3, text: string, visual: Hint['visual'] = 'none', params?: Hint['params']): Hint =>
  params ? { level, text, visual, params } : { level, text, visual }

const TEXT: Record<AffixArea, Record<AffixForm, [string, string, string]>> = {
  prefijos: {
    afijo: [
      'Un prefijo es un trocito que va delante de una palabra y cambia lo que significa.',
      'Mira cómo cambian otras palabras con su prefijo:',
      'Pon cada prefijo delante de la palabra y lee lo que sale: ¿cuál quiere decir lo que pide la pregunta?',
    ],
    sentido: [
      'El prefijo va delante de la palabra y le cambia el significado.',
      'Mira lo que significan otras palabras con prefijo:',
      'Quita el prefijo y lee la palabra que queda. ¿Qué cambia al ponerle el prefijo delante?',
    ],
    partes: [
      'El prefijo va delante. Si lo quitas, queda una palabra que ya conoces.',
      'Así se separan otras palabras con prefijo:',
      'Busca dentro de la palabra otra palabra que ya conozcas. ¿Qué trocito queda delante de ella?',
    ],
    escribir: [
      'El prefijo se pone delante de la palabra, todo junto.',
      'Así se forman otras palabras con prefijo:',
      'Escribe primero el prefijo y, pegada a él, la palabra entera, sin espacio ni guion. ¿Has puesto todas las letras de los dos trozos?',
    ],
  },
  sufijos: {
    afijo: [
      'Un sufijo es un trocito que va al final de la palabra y forma otra palabra nueva.',
      'Mira cómo cambian otras palabras con su sufijo:',
      'Pon cada sufijo detrás de la palabra y lee lo que sale: ¿cuál nombra lo que pide la pregunta?',
    ],
    sentido: [
      'El sufijo va al final de la palabra y le cambia el significado.',
      'Mira lo que significan otras palabras con sufijo:',
      'Piensa en la palabra sin el sufijo y luego con él: ¿qué nombra ahora?',
    ],
    partes: [
      'El sufijo va al final. Delante queda la palabra de la que viene, a veces sin su última vocal.',
      'Así se separan otras palabras con sufijo:',
      'Busca la palabra conocida del principio, aunque le falte su última letra. ¿Qué trocito queda detrás?',
    ],
    escribir: [
      'El sufijo se pone al final de la palabra, todo junto.',
      'Así se forman otras palabras con sufijo:',
      '¿La palabra acaba en vocal? Quítala antes de poner el sufijo. Mira también si la tilde se queda o se va.',
    ],
  },
}

/** The step of a verb with -dor: the r goes, not a vowel. */
const VERB_STEP = 'Es un verbo: ¿qué letra tiene al final? Quita la erre y pon el sufijo detrás.'

/** The examples of the second hint: other words of another meaning (never the word asked, its base or its affix). In the
    «afijo» form no example uses an affix of the options either: «frutería: la tienda…» and «miedoso: …mucho miedo» next
    to the options -ero, -ería, -oso would rule out the two wrong ones and leave the answer. Those examples are words of
    the other affixes (nadador, pianista), which teach how a suffix works without deciding between the options. */
function examples(ex: LngPairWordsExercise, area: AffixArea, form: AffixForm, it: AffixItem): string[] {
  const optionAffixes = form === 'afijo' ? new Set(ex.options.map((o) => o.replace(/-/g, ''))) : new Set<string>()
  const others = BANK[area].filter((x) => x.base !== it.base && x.word !== it.word
    && (form === 'afijo' ? !optionAffixes.has(x.affix) : x.meaning !== it.meaning)
    && !ex.options.some((o) => o === splitLabel(area, x)))
  const off = hashString(ex.id) % others.length
  const chosen = [0, 1, 2].map((i) => others[(off + i * 5) % others.length])
  return [...new Set(chosen)].map((x) => {
    const piece = area === 'prefijos' ? `${x.affix} + ${x.base}` : `${x.base} + ${x.affix}`
    if (form === 'partes') return splitLabel(area, x)
    if (form === 'escribir') return `${piece} → ${x.word}`
    return `${x.word}: ${x.desc}`
  })
}

export function hintsAffix(ex: LngPairWordsExercise): Hint[] {
  const found = affixOf(ex)
  if (!found) throw new Error(`affixes: '${ex.id}' is not an affix exercise`)
  const { area, form, item } = found
  const [a, b, c] = TEXT[area][form]
  const last = form === 'escribir' && item.affix === 'dor' ? VERB_STEP : c
  return [hint(1, a), hint(2, b, 'words', { words: examples(ex, area, form, item) }), hint(3, last)]
}

/** The feedback of a wrong affix answer. */
export function affixFeedback(ex: LngPairWordsExercise): string {
  const found = affixOf(ex)
  if (found?.form === 'escribir') return 'Revisa cómo se unen los dos trozos: el prefijo va delante y el sufijo, al final.'
  if (found?.form === 'partes') return 'Busca la palabra que ya conoces dentro de la otra.'
  return 'Lee la palabra con cada opción y piensa en lo que significa.'
}
