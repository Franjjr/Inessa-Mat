/* Clases de sustantivos de Lengua de 3.º: individual o colectivo (gram:sustantivo:colectivo) y concreto o abstracto
   (gram:sustantivo:abstracto). Dos tipos de ejercicio:
     lng-classify    la palabra y dos opciones: individual o colectivo, concreto o abstracto
     lng-pair-words  emparejar el individual con su colectivo («¿Cómo se llama un grupo de ovejas?», «¿De qué está formado
                     un enjambre?») y elegir, entre tres palabras, la colectiva, la abstracta o la concreta
   Los bancos son propios y sin dudas: ninguna palabra de los bancos de clasificar es de las dos clases (banco, ramo o equipo
   también nombran una sola cosa, así que solo salen en las preguntas de emparejar, donde la frase dice de qué grupo se
   habla). Las opciones que no sirven son de otro mundo (personas, animales, plantas, cosas), para que ninguna sea también
   un grupo posible (una manada puede ser de ovejas: por eso nunca sale con rebaño). Las pistas nunca dan la respuesta. */
import type { Hint, LngClassifyExercise, LngPairWordsExercise, Rng, SkillKey } from '@/types'
import { hashString, pick, shuffle } from '../rng'

export type NounClassLevel = 'colectivo' | 'abstracto'

/** An individual noun (singular and plural) and the collective noun of a group of them. */
export interface CollectivePair { one: string; many: string; group: string; world: 'animal' | 'persona' | 'planta' | 'cosa'; ambiguous?: true }

export const COLLECTIVES: CollectivePair[] = [
  { one: 'oveja', many: 'ovejas', group: 'rebaño', world: 'animal' },
  { one: 'abeja', many: 'abejas', group: 'enjambre', world: 'animal' },
  { one: 'pez', many: 'peces', group: 'banco', world: 'animal', ambiguous: true },
  { one: 'perro', many: 'perros', group: 'jauría', world: 'animal' },
  { one: 'pájaro', many: 'pájaros', group: 'bandada', world: 'animal' },
  { one: 'lobo', many: 'lobos', group: 'manada', world: 'animal' },
  { one: 'cerdo', many: 'cerdos', group: 'piara', world: 'animal' },
  { one: 'soldado', many: 'soldados', group: 'ejército', world: 'persona' },
  { one: 'músico', many: 'músicos', group: 'orquesta', world: 'persona' },
  { one: 'cantante', many: 'cantantes', group: 'coro', world: 'persona' },
  { one: 'jugador', many: 'jugadores', group: 'equipo', world: 'persona', ambiguous: true },
  { one: 'alumno', many: 'alumnos', group: 'alumnado', world: 'persona' },
  { one: 'profesor', many: 'profesores', group: 'profesorado', world: 'persona' },
  { one: 'árbol', many: 'árboles', group: 'bosque', world: 'planta' },
  { one: 'pino', many: 'pinos', group: 'pinar', world: 'planta' },
  { one: 'olivo', many: 'olivos', group: 'olivar', world: 'planta' },
  { one: 'flor', many: 'flores', group: 'ramo', world: 'planta', ambiguous: true },
  { one: 'uva', many: 'uvas', group: 'racimo', world: 'planta' },
  { one: 'barco', many: 'barcos', group: 'flota', world: 'cosa' },
  { one: 'plato', many: 'platos', group: 'vajilla', world: 'cosa' },
  { one: 'isla', many: 'islas', group: 'archipiélago', world: 'cosa' },
  { one: 'estrella', many: 'estrellas', group: 'constelación', world: 'cosa' },
  { one: 'letra', many: 'letras', group: 'abecedario', world: 'cosa' },
]

/** Things that can be seen or touched (concretos), and things that are only felt or thought (abstractos). No word of either
    list could be the other (sueño, frío, sorpresa o risa se quedan fuera). */
export const CONCRETE_NOUNS = [
  'mesa', 'silla', 'piedra', 'manzana', 'libro', 'pelota', 'zapato', 'árbol', 'coche', 'cuchara', 'mochila', 'lápiz', 'gato', 'casa', 'flor', 'vaso',
]
export const ABSTRACT_NOUNS = [
  'alegría', 'miedo', 'amistad', 'tristeza', 'valentía', 'paciencia', 'bondad', 'cariño', 'verdad', 'libertad', 'paz', 'enfado', 'belleza', 'idea', 'amor', 'vergüenza',
]

const levelOf = (skill: SkillKey): NounClassLevel => (skill.endsWith(':abstracto') ? 'abstracto' : 'colectivo')

/** The word and its two options for lng-classify. */
export function classifyNoun(skill: SkillKey, rng: Rng): { word: string; question: string; options: string[]; correct: string } {
  if (levelOf(skill) === 'abstracto') {
    const abstract = rng() < 0.5
    return {
      word: pick(rng, abstract ? ABSTRACT_NOUNS : CONCRETE_NOUNS), question: '¿Es un sustantivo concreto o abstracto?',
      options: ['concreto', 'abstracto'], correct: abstract ? 'abstracto' : 'concreto',
    }
  }
  const group = rng() < 0.5
  const pair = pick(rng, COLLECTIVES.filter((c) => !group || !c.ambiguous))
  return {
    word: group ? pair.group : pair.one, question: '¿Es un sustantivo individual o colectivo?',
    options: ['individual', 'colectivo'], correct: group ? 'colectivo' : 'individual',
  }
}

type PairForm = 'grupo' | 'forman' | 'elige'

/** The pair exercises of the two levels: match an individual with its group, or pick the word of a class among three. */
export function buildNounPair(skill: SkillKey, rng: Rng): LngPairWordsExercise {
  const level = levelOf(skill)
  const make = (form: string, key: string, question: string, answer: string, wrong: string[]): LngPairWordsExercise => ({
    id: `lng-pair-words:${level}:${form}:${key}`, kind: 'lng-pair-words', skill, difficulty: 2,
    question, mode: 'choice', options: shuffle(rng, [answer, ...wrong]), answer,
  })
  if (level === 'abstracto') {
    // Which one is abstract (among two concrete), or which one is concrete (among two abstract).
    if (rng() < 0.6) {
      const word = pick(rng, ABSTRACT_NOUNS)
      return make('abstracto', word, '¿Cuál de estas palabras es un sustantivo abstracto?', word, shuffle(rng, CONCRETE_NOUNS).slice(0, 2))
    }
    const word = pick(rng, CONCRETE_NOUNS)
    return make('concreto', word, '¿Cuál de estas palabras es un sustantivo concreto?', word, shuffle(rng, ABSTRACT_NOUNS).slice(0, 2))
  }
  const form: PairForm = pick(rng, ['grupo', 'forman', 'elige'] as const)
  // The wrong options come from two other worlds: none of them can be the group (or the members) of this one.
  const otherWorlds = (pair: CollectivePair) => {
    const worlds = shuffle(rng, [...new Set(COLLECTIVES.map((c) => c.world))].filter((w) => w !== pair.world)).slice(0, 2)
    return worlds.map((w) => pick(rng, COLLECTIVES.filter((c) => c.world === w)))
  }
  if (form === 'grupo') {
    const pair = pick(rng, COLLECTIVES)
    return make(form, pair.group, `¿Cómo se llama un grupo de ${pair.many}?`, pair.group, otherWorlds(pair).map((c) => c.group))
  }
  if (form === 'forman') {
    const pair = pick(rng, COLLECTIVES)
    return make(form, pair.group, `¿De qué está formado un grupo que se llama «${pair.group}»?`, pair.many, otherWorlds(pair).map((c) => c.many))
  }
  const pair = pick(rng, COLLECTIVES.filter((c) => !c.ambiguous))
  const ones = shuffle(rng, COLLECTIVES.filter((c) => c.one !== pair.one)).slice(0, 2).map((c) => c.one)
  return make(form, pair.group, '¿Cuál de estas palabras es un sustantivo colectivo?', pair.group, ones)
}

// ---------------------------------------------------------------- hints

const hint = (level: 1 | 2 | 3, text: string, visual: Hint['visual'] = 'none', params?: Hint['params']): Hint =>
  params ? { level, text, visual, params } : { level, text, visual }

/** A stable choice of up to n items that the keep test accepts (the hints of one exercise always agree). */
function spread<T>(items: readonly T[], seed: string, n: number, keep: (x: T) => boolean): T[] {
  const ok = items.filter(keep)
  if (ok.length === 0) return []
  const off = hashString(seed) % ok.length
  return Array.from({ length: Math.min(n, ok.length) }, (_, i) => ok[(off + i) % ok.length])
}

/** Example pairs that use none of the words on the screen (the word asked, the answer, any option). */
function collectiveChips(seed: string, shown: string[]): string[] {
  const seen = new Set(shown.map((w) => w.toLocaleLowerCase('es')))
  return spread(COLLECTIVES, seed, 3, (c) => !c.ambiguous && ![c.one, c.many, c.group].some((w) => seen.has(w)))
    .map((c) => `${c.one} → ${c.group}`)
}

function abstractChips(seed: string, shown: string[]): string[] {
  const seen = new Set(shown.map((w) => w.toLocaleLowerCase('es')))
  const fresh = (w: string) => !seen.has(w)
  return [
    ...spread(CONCRETE_NOUNS, seed, 2, fresh).map((w) => `${w}: se puede ver y tocar`),
    ...spread(ABSTRACT_NOUNS, seed, 2, fresh).map((w) => `${w}: se siente o se piensa`),
  ]
}

/** The hints of a classify exercise of the two levels. The first one names both options, so it gives neither away. */
export function hintsClassifyNoun(ex: LngClassifyExercise): Hint[] {
  if (ex.options.includes('abstracto')) {
    return [
      hint(1, 'Los sustantivos concretos nombran lo que se puede ver o tocar; los abstractos, lo que solo se siente o se piensa.'),
      hint(2, 'Mira estos ejemplos:', 'words', { words: abstractChips(ex.id, [ex.word]) }),
      hint(3, 'Pregúntate: ¿lo puedo ver, tocar, oír u oler? ¿O solo lo siento por dentro o lo pienso?'),
    ]
  }
  return [
    hint(1, 'Un sustantivo individual nombra a uno solo. Un sustantivo colectivo nombra a un grupo entero, aunque esté en singular.'),
    hint(2, 'Mira estas parejas: la primera palabra nombra a uno, y la segunda, a todo el grupo.', 'words', { words: collectiveChips(ex.id, [ex.word]) }),
    hint(3, 'Pregúntate: esta palabra, aunque esté en singular, ¿habla de muchos a la vez?'),
  ]
}

export function hintsNounPair(ex: LngPairWordsExercise): Hint[] {
  const form = ex.id.split(':')[2]
  const shown = [...ex.options, ...(/«(.+?)»/.exec(ex.question)?.slice(1) ?? [])]
  if (form === 'abstracto' || form === 'concreto') {
    return [
      hint(1, 'Hay sustantivos que nombran lo que se puede ver o tocar, y otros que nombran lo que solo se siente o se piensa.'),
      hint(2, 'Mira estos ejemplos:', 'words', { words: abstractChips(ex.id, shown) }),
      hint(3, 'Prueba con cada palabra: ¿la puedes tocar con la mano, o es algo que sientes por dentro?'),
    ]
  }
  // The plural asked in «¿Cómo se llama un grupo de ovejas?» is on the screen too.
  const many = /grupo de (\p{L}+)\?$/u.exec(ex.question)?.[1]
  const chips = collectiveChips(ex.id, many ? [...shown, many] : shown)
  const step = form === 'grupo'
    ? 'Imagina a muchos juntos: ¿qué palabra nombra a todo el grupo de una vez?'
    : form === 'forman'
      ? 'Imagina el grupo: ¿quiénes lo forman, uno a uno?'
      : 'Prueba con cada palabra: ¿nombra a uno solo, o a muchos a la vez aunque esté en singular?'
  return [
    hint(1, 'Un sustantivo colectivo nombra, en singular, a un grupo de seres o de cosas iguales.'),
    hint(2, 'Mira estas parejas: la primera palabra nombra a uno, y la segunda, a todo el grupo.', 'words', { words: chips }),
    hint(3, step),
  ]
}
