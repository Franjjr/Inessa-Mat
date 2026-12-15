/* Concordancia de Lengua de 3.º (gram:concordancia): el artículo, el sustantivo y el adjetivo van en el mismo género y el
   mismo número. Con el tipo de pares (lng-pair-words), cuatro formas:
     elige     el adjetivo que concuerda: «las casas ___ (blanco)» → blancas
     escribe   lo mismo, escrito (desde la caja 2); la respuesta nunca es la forma que ya se ve entre paréntesis
     mal       el grupo de palabras que no concuerda, entre tres
     bien      el artículo y el adjetivo que van con un sustantivo: «las flores rojas», no «los flores rojos»
   Los grupos son propios y tienen sentido (casa blanca, perro feliz, sopa caliente). Hay adjetivos que no cambian en
   género (grande, verde, feliz, alegre): solo cambian en número, y los de -z hacen el plural en -ces (felices, veloces).
   Las pistas nunca dan la respuesta: sus ejemplos son de otros sustantivos y de otros adjetivos. */
import type { Hint, LngPairWordsExercise, Rng, SkillKey } from '@/types'
import { hashString, pick, shuffle } from '../rng'
import { ADJECTIVES, NOUNS, type Adjective } from './words'

/** A noun form with its gender: the singular and the plural. */
export interface AgreeNoun { sg: string; pl: string; g: 'm' | 'f' }

/** Adjectives of the groups that are not in the grammar bank. */
const EXTRA_ADJECTIVES: Adjective[] = [
  { m: 'feliz', f: 'feliz', mPl: 'felices', fPl: 'felices' },
  { m: 'veloz', f: 'veloz', mPl: 'veloces', fPl: 'veloces' },
  { m: 'caliente', f: 'caliente', mPl: 'calientes', fPl: 'calientes' },
  { m: 'enorme', f: 'enorme', mPl: 'enormes', fPl: 'enormes' },
]

/** The noun (singular, as in the bank) and the adjective (masculine singular) of each group. */
const GROUPS: [string, string][] = [
  ['casa', 'blanco'], ['flor', 'rojo'], ['gato', 'negro'], ['perro', 'feliz'], ['mesa', 'redondo'], ['montaña', 'alto'],
  ['camino', 'largo'], ['niña', 'alegre'], ['niño', 'contento'], ['sopa', 'caliente'], ['abuela', 'simpático'], ['libro', 'nuevo'],
  ['tortuga', 'lento'], ['caballo', 'rápido'], ['árbol', 'grande'], ['hoja', 'verde'], ['río', 'azul'], ['galleta', 'dulce'],
  ['manzana', 'amarillo'], ['piedra', 'duro'], ['cueva', 'oscuro'], ['castillo', 'antiguo'], ['ardilla', 'veloz'], ['cama', 'suave'],
  ['pájaro', 'pequeño'], ['estrella', 'brillante'], ['ventana', 'limpio'], ['oso', 'fuerte'], ['vaca', 'tranquilo'],
  ['amiga', 'divertido'], ['hermano', 'valiente'], ['ballena', 'enorme'], ['playa', 'tranquilo'], ['cuento', 'divertido'],
]

function nounOf(sg: string): AgreeNoun {
  for (const n of NOUNS) {
    if (n.sg === sg) return { sg: n.sg, pl: n.pl, g: n.g }
    if (n.f?.sg === sg) return { sg: n.f.sg, pl: n.f.pl, g: 'f' }
  }
  throw new Error(`agreement: '${sg}' is not in the noun bank`)
}
function adjectiveOf(m: string): Adjective {
  const a = [...ADJECTIVES, ...EXTRA_ADJECTIVES].find((x) => x.m === m)
  if (!a) throw new Error(`agreement: '${m}' is not in the adjective bank`)
  return a
}

export interface AgreeGroup { noun: AgreeNoun; adj: Adjective }
/** Every group of the bank, its noun and its adjective. */
export const AGREEMENT_GROUPS: AgreeGroup[] = GROUPS.map(([n, a]) => ({ noun: nounOf(n), adj: adjectiveOf(a) }))

export const articleFor = (g: 'm' | 'f', plural: boolean) => (g === 'm' ? (plural ? 'los' : 'el') : (plural ? 'las' : 'la'))
export const adjectiveFor = (a: Adjective, g: 'm' | 'f', plural: boolean) => (g === 'm' ? (plural ? a.mPl : a.m) : (plural ? a.fPl : a.f))
const nounFor = (n: AgreeNoun, plural: boolean) => (plural ? n.pl : n.sg)
/** The group written right: «las casas blancas». */
export const phraseOf = (gr: AgreeGroup, plural: boolean) =>
  `${articleFor(gr.noun.g, plural)} ${nounFor(gr.noun, plural)} ${adjectiveFor(gr.adj, gr.noun.g, plural)}`

/** The different forms of an adjective (two for grande, feliz; four for blanco). */
const formsOf = (a: Adjective) => [...new Set([a.m, a.f, a.mPl, a.fPl])]

type Form = 'elige' | 'escribe' | 'mal' | 'bien'

export function buildAgreement(skill: SkillKey, rng: Rng, box: number): LngPairWordsExercise {
  const form: Form = box >= 2 && rng() < 0.4 ? 'escribe' : pick(rng, ['elige', 'mal', 'bien'] as const)
  const make = (key: string, question: string, mode: 'choice' | 'text', answer: string, options: string[]): LngPairWordsExercise => ({
    id: `lng-pair-words:concordancia:${form}:${key}`, kind: 'lng-pair-words', skill, difficulty: form === 'escribe' ? 3 : 2,
    question, mode, options: mode === 'choice' ? shuffle(rng, options) : [], answer,
  })

  if (form === 'elige' || form === 'escribe') {
    const gr = pick(rng, AGREEMENT_GROUPS)
    // A typed answer is never the form shown in brackets: the noun is plural, or feminine with an adjective that changes.
    const canFem = gr.noun.g === 'f' && gr.adj.f !== gr.adj.m
    const plural = form === 'escribe' ? (!canFem || rng() < 0.6) : rng() < 0.6
    const answer = adjectiveFor(gr.adj, gr.noun.g, plural)
    const shown = `«${articleFor(gr.noun.g, plural)} ${nounFor(gr.noun, plural)} ___» (${gr.adj.m})`
    const key = `${nounFor(gr.noun, plural)}-${answer}`
    if (form === 'escribe') return make(key, `Escribe el adjetivo para que concuerde, en el mismo género y número: ${shown}`, 'text', answer, [])
    const forms = formsOf(gr.adj)
    // An adjective that only changes in number has two forms; with -z the usual slip (felizes) is the third option.
    const slip = gr.adj.m.endsWith('z') ? [`${gr.adj.m}es`] : []
    return make(key, `Toca el adjetivo que concuerda: ${shown}`, 'choice', answer, [...forms, ...slip].slice(0, 4))
  }

  if (form === 'bien') {
    const gr = pick(rng, AGREEMENT_GROUPS)
    const plural = rng() < 0.5
    const answer = phraseOf(gr, plural)
    const noun = nounFor(gr.noun, plural)
    const other = gr.noun.g === 'm' ? 'f' : 'm'
    // Wrong in gender (article and adjective of the other gender) and wrong in number (article and adjective of the other number).
    const wrongGender = `${articleFor(other, plural)} ${noun} ${adjectiveFor(gr.adj, other, plural)}`
    const wrongNumber = `${articleFor(gr.noun.g, !plural)} ${noun} ${adjectiveFor(gr.adj, gr.noun.g, !plural)}`
    return make(`${noun}-${gr.adj.m}`, `¿Cómo se dice bien? Elige el artículo y el adjetivo que van con «${noun}» (${gr.adj.m}).`,
      'choice', answer, [answer, wrongGender, wrongNumber])
  }

  // mal: three groups of different nouns and adjectives; one has a wrong adjective or a wrong article.
  const [bad, ...good] = shuffle(rng, AGREEMENT_GROUPS.filter((g, i, all) => all.findIndex((x) => x.adj.m === g.adj.m) === i)).slice(0, 3)
  const plural = rng() < 0.5
  const right = adjectiveFor(bad.adj, bad.noun.g, plural)
  const wrongAdj = pick(rng, formsOf(bad.adj).filter((f) => f !== right))
  const wrongArticle = articleFor(bad.noun.g === 'm' ? 'f' : 'm', plural)
  const answer = rng() < 0.6
    ? `${articleFor(bad.noun.g, plural)} ${nounFor(bad.noun, plural)} ${wrongAdj}`
    : `${wrongArticle} ${nounFor(bad.noun, plural)} ${right}`
  const fine = good.map((g) => phraseOf(g, rng() < 0.5))
  return make(answer.replace(/ /g, '-'), '¿Qué grupo de palabras no concuerda?', 'choice', answer, [answer, ...fine])
}

// ---------------------------------------------------------------- hints

const hint = (level: 1 | 2 | 3, text: string, visual: Hint['visual'] = 'none', params?: Hint['params']): Hint =>
  params ? { level, text, visual, params } : { level, text, visual }

/** Right groups of other nouns and other adjectives than the ones on the screen. */
function chips(ex: LngPairWordsExercise): string[] {
  const screen = `${ex.question} ${ex.options.join(' ')} ${ex.answer}`.toLocaleLowerCase('es')
  const words = new Set(screen.split(/[^\p{L}]+/u).filter(Boolean))
  const fresh = AGREEMENT_GROUPS.filter((g) => ![g.noun.sg, g.noun.pl, ...formsOf(g.adj)].some((w) => words.has(w)))
  if (fresh.length === 0) return []
  const off = hashString(ex.id) % fresh.length
  return [0, 1, 2].map((i) => fresh[(off + i * 7) % fresh.length]).filter((g, i, all) => all.indexOf(g) === i)
    .map((g, i) => phraseOf(g, i % 2 === 1))
}

const RULE = 'El artículo, el sustantivo y el adjetivo van juntos: los tres en el mismo género y en el mismo número.'

export function hintsAgreement(ex: LngPairWordsExercise): Hint[] {
  const form = ex.id.split(':')[2] as Form
  const examples = hint(2, 'Mira estos grupos que sí concuerdan:', 'words', { words: chips(ex) })
  if (form === 'mal') {
    return [hint(1, RULE), examples, hint(3, 'Lee cada grupo en voz alta y mira cómo termina cada palabra: ¿en cuál no van iguales?')]
  }
  if (form === 'bien') {
    return [hint(1, RULE), examples, hint(3, 'Mira el sustantivo: ¿es masculino o femenino? ¿Es uno o son varios? El artículo y el adjetivo van igual que él.')]
  }
  const z = /\((\p{L}+z)\)/u.test(ex.question)
  return [
    hint(1, 'El adjetivo concuerda con el sustantivo: va en su mismo género y en su mismo número.'),
    examples,
    hint(3, z
      ? 'Mira el artículo y el sustantivo: ¿es uno o son varios? Si son varios, recuerda que la zeta del final cambia a ce antes de -es.'
      : 'Mira el artículo y el sustantivo: ¿es masculino o femenino? ¿Es uno o son varios? Pon el adjetivo igual.'),
  ]
}

export function agreementFeedback(ex: LngPairWordsExercise): string {
  const form = ex.id.split(':')[2] as Form
  if (form === 'mal') return 'Ese grupo sí concuerda. Mira las terminaciones de los otros.'
  return 'Mira el sustantivo: ¿es masculino o femenino? ¿Uno o varios? Las otras palabras van igual.'
}
