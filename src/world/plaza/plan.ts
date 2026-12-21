import { localDay } from '@/content/progression'
import { LEITNER_INTERVAL_DAYS } from '@/engine/mastery'
import type { MasteryMap } from '@/types'
import { history } from '../misterio/logic'

export const stalls = {
  refugio: [
    'El refugio',
    'Sumar y restar',
    'Con 8 juguetes, esconde 3. ¿Cuántos ves? ¿Cómo recuperas los 8?',
    /^(add:|sub:|(?:word|bar):(?:add|sub))/,
  ],
  huerto: [
    'El huerto',
    'Grupos iguales',
    'Pon tres filas de cuatro cucharas. ¿Qué cambia si giras el mantel?',
    /^(mul:|skip:|concept:groups|(?:word|bar):mul)/,
  ],
  mercado: [
    'El mercado',
    'Dar cambio',
    'Jugad a comprar algo de 7 € con 10 €. Comprobad que precio y cambio suman 10 €.',
    /^money:/,
  ],
  reparto: [
    'La conejera',
    'Repartir por igual',
    'Reparte 13 piezas entre tres muñecos. ¿Se puede repartir la última entera?',
    /^(div:|concept:share|(?:word|bar):div)/,
  ],
  pizza: ['La pizzería', 'Fracciones', 'Doblad un papel en cuatro partes iguales. ¿Cuántas forman la mitad?', /^frac/],
  viaje: [
    'La excursión',
    'Duraciones',
    'Si salimos a las 9 y cuarto y tardamos media hora, ¿a qué hora llegamos?',
    /^(clock|time|duration):/,
  ],
  torre: [
    'El castillo',
    'Área y perímetro',
    'Rodead un rectángulo de papel con hilo. ¿Qué mide el hilo y qué cubre el papel?',
    /^geo.*(area|perimeter)/,
  ],
  horno: [
    'La pastelería',
    'Peso y medidas',
    'Busca dos paquetes de medio kilo. ¿Cuántos gramos pesan juntos?',
    /^measure:.*mass/,
  ],
} as const
export type Game = keyof typeof stalls
export const games = Object.keys(stalls) as Game[]
type Flags = Record<string, boolean>
type Play = { game: Game; day: string; build: boolean; explain: boolean; variant: string; relaxed?: boolean }
export function playKey(grade: number, when: Date, p: Omit<Play, 'day'>) {
  return [
    'plaza',
    grade,
    when.getTime(),
    localDay(when),
    p.game,
    +p.build,
    +p.explain,
    p.variant,
    ...(p.relaxed ? [1] : []),
  ].join(':')
}
export function schoolKey(grade: number, game: Game | 'auto', now = Date.now()) {
  return `cole:${grade}:${now}:${game}`
}
const ordinal = (day: string) => Date.parse(day) / 86400000
export function plan(flags: Flags, grade: number, mastery: MasteryMap, now: Date) {
  const today = localDay(now)
  const plays: Play[] = []
  let school: Game | 'auto' = 'auto'
  for (const key of Object.keys(flags)
    .filter((k) => flags[k] && (k.startsWith('plaza:') || k.startsWith('cole:')))
    .sort()) {
    const [kind, course, , day, name, build, explain, variant, easy] = key.split(':')
    if (+course !== grade) continue
    if (kind === 'cole') school = games.includes(day as Game) ? (day as Game) : 'auto'
    else if (games.includes(name as Game))
      plays.push({
        game: name as Game,
        day,
        build: build === '1',
        explain: explain === '1',
        variant,
        ...(easy === '1' ? { relaxed: true } : {}),
      })
  }
  const missed = history(flags, grade)
    .slice(-6)
    .filter((e) => !e.choose || !e.why || !e.calc)
    .at(-1)
  const bridge = missed && (missed.op === 'multiplicar' ? 'huerto' : 'refugio')
  function status(game: Game) {
    const attempts = plays.filter((p) => p.game === game)
    let level = 0,
      help = 0,
      box = 0,
      due = 0
    const variants = new Set<string>()
    for (const p of attempts) {
      const day = ordinal(p.day)
      if (p.relaxed) {
        due = Math.max(day + 1, due)
        continue
      }
      if (p.build && p.explain) {
        help = 0
        variants.add(p.variant)
        if (variants.size === 3) {
          level = Math.min(3, level + 1)
          variants.clear()
        }
        if (day >= due) {
          box = Math.min(5, box + 1)
          due = day + LEITNER_INTERVAL_DAYS[box]
        }
      } else {
        variants.clear()
        if (++help === 2) {
          level = Math.max(0, level - 1)
          help = 0
        }
        box = 0
        due = day + 1
      }
    }
    const last = attempts.at(-1)
    const review = Object.values(mastery).some(
      (m) => m.attempts && stalls[game][3].test(m.skill) && (!m.dueAt || Date.parse(m.dueAt) <= now.getTime()),
    )
    const repeatIssue =
      last &&
      due <= ordinal(today) &&
      attempts.length >= 2 &&
      (attempts.slice(-2).every((p) => !p.build) || attempts.slice(-2).every((p) => !p.explain))
    const reason =
      school === game
        ? 'Lo estáis viendo en clase'
        : repeatIssue
          ? 'Vamos a probar de otra manera'
          : last && due <= ordinal(today)
            ? 'Toca recordar lo aprendido'
            : !last && bridge === game
              ? 'Para practicar lo de Detectives'
              : review
                ? 'Para repasar una destreza pendiente'
                : !last
                  ? 'Una aventura nueva'
                  : 'Para seguir practicando'
    const priority =
      (last?.day === today ? 100 : 0) +
      (school === game
        ? 0
        : repeatIssue
          ? 0.5
          : last && due <= ordinal(today)
            ? 1
            : !last && bridge === game
              ? 2
              : review
                ? 3
                : !last
                  ? 4
                  : 5)
    return { game, level, box, due, priority, reason, last, attempts, repeatIssue }
  }
  const order = games
    .map(status)
    .sort((a, b) => a.priority - b.priority || a.due - b.due || a.attempts.length - b.attempts.length)
  return { order, school, week: plays.filter((p) => ordinal(p.day) > ordinal(today) - 7 && p.day <= today) }
}

// Compare like with like. A single hint, or two hints in unrelated games, is not a pattern.
export function weeklyGuide(week: Play[]) {
  for (const game of new Set(week.map((p) => p.game).reverse())) {
    const pair = week.filter((p) => p.game === game).slice(-2)
    if (pair.length !== 2 || pair.some((p) => p.relaxed)) continue
    const name = stalls[game][0]
    if (pair.every((p) => !p.build))
      return {
        game,
        step: 'build',
        text: `En los dos últimos retos de «${name}» pidió una pista o rectificó al colocar los objetos. Leed el encargo y probad primero con objetos de casa. Deja que decida dónde colocar el primero.`,
      }
    if (pair.every((p) => !p.explain))
      return {
        game,
        step: 'explain',
        text: `En los dos últimos retos de «${name}» pidió una pista o rectificó al cambiar la pregunta. Antes de mirar las opciones, preguntadle qué ha cambiado y qué sigue igual.`,
      }
  }
  for (const game of new Set(week.map((p) => p.game).reverse())) {
    const pair = week.filter((p) => p.game === game).slice(-2)
    if (pair.length === 2 && pair[0].day !== pair[1].day && pair.every((p) => p.build && p.explain))
      return {
        game,
        step: 'recall',
        text: `En «${stalls[game][0]}» resolvió ambos pasos a la primera sin ayuda en dos días distintos. Probad a intercambiar los papeles para que invente un reto parecido.`,
      }
  }
}
