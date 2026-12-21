import { localDay } from '@/content/progression'
import type { SubjectId } from '@/types'
import type { Skill } from '@/content/course/reading'
export type { Skill }
import type { Flags } from '../mail/logic'
import { track } from '../mail/trail/progress'
import { createRng, shuffle } from '@/engine/rng'
import type { Card } from '@/content/course'

export const guide: Record<Skill, [string, string, string]> = {
  detail: [
    'Localizar datos',
    'Busca la palabra de la pregunta y lee la frase entera.',
    'Pedidle que señale el dato y diga qué representa.',
  ],
  deduce: [
    'Sacar conclusiones',
    'Imagina la escena. ¿Qué explicación encaja con las pistas?',
    'Probad otra explicación y buscad una pista que la descarte.',
  ],
  proof: [
    'Justificar',
    'Busca la frase que te permitiría convencer a alguien.',
    'Preguntadle qué parte del texto le hizo cambiar de idea.',
  ],
  strategy: [
    'Elegir el plan',
    'Dibuja lo que ocurre antes de hacer la cuenta.',
    'Representad la situación con fichas y elegid la operación antes de calcular.',
  ],
  calculate: [
    'Resolver con números',
    'Haz la cuenta por partes y comprueba el resultado.',
    'Probad con cantidades pequeñas y comprobad el resultado juntos.',
  ],
  link: [
    'Relacionar ideas',
    'Compara las opciones. ¿Qué detalle cambia de una a otra?',
    'Pedidle un ejemplo distinto con la misma idea.',
  ],
  recall: [
    'Reconstruir',
    'Di la respuesta en voz alta. Después constrúyela por partes.',
    'Probad a explicarlo sin ver las opciones.',
  ],
  check: [
    'Comprobar',
    'Resuelve primero y luego compara con la propuesta.',
    'Inventad una respuesta equivocada y corregidla juntos.',
  ],
  support: [
    'Uso de pistas',
    'Lee a tu ritmo. Prueba primero lo que ya sabes.',
    'Dejad que explique el primer paso antes de darle una pista.',
  ],
}
export type Signal = Skill | 'ok'
export function trace(g: number, id: SubjectId, at: Date, i: number, outcomes: Signal[]) {
  return ['guia', g, id, at.getTime(), localDay(at), i, ...outcomes].join(':')
}
export function coaching(flags: Flags, g: number, id: SubjectId, now: Date) {
  const prefix = 'guia:' + g + ':' + id + ':'
  const events = Object.keys(flags)
    .filter((k) => flags[k] && k.startsWith(prefix))
    .sort()
    .flatMap((k) => {
      const [, , , at, day, i, ...codes] = k.split(':')
      if (
        !codes.length ||
        codes.some((c) => c !== 'ok' && !Object.hasOwn(guide, c)) ||
        !Number.isInteger(+i) ||
        !Number.isFinite(Date.parse(day)) ||
        day > localDay(now)
      )
        return []
      return [{ at: +at, day, index: +i, codes: codes as Signal[] }]
    })
  const latest = (index: number) =>
    events
      .filter((e) => e.index === index)
      .at(-1)
      ?.codes.find((s): s is Skill => s !== 'ok')
  const stories = events
    .filter((e) => e.index < 0 && e.index >= -3)
    .map((e) => ({ ...e, index: -1 - e.index, order: e.codes.every((c) => c === 'ok'), reason: true }))
  const schedule = track(stories, localDay(now))
  const recent = events.slice(-8)
  const counts = Object.entries(guide)
    .map(([skill, copy]) => ({ skill, copy, count: recent.filter((e) => e.codes.includes(skill as Skill)).length }))
    .filter((s) => s.count)
    .sort((a, b) => b.count - a.count)
  return { latest, schedule, counts, recent, stories }
}
export function format(numeric: boolean, visits: number, step: number) {
  if (!step || !visits) return 'plain'
  const cycle = numeric
    ? (['compare', 'check', 'build', 'range', 'plain'] as const)
    : (['plain', 'check', 'build', 'write', 'discard'] as const)
  return cycle[(visits - 1) % 5]
}
export function challenge(q: Card, visits: number, step: number, seed: number, previous?: Skill) {
  const rng = createRng(seed)
  const numeric = !q.options.length
  // When a child needed support, return to a simpler response before asking for recall.
  const mode = !step
    ? 'plain'
    : previous === 'link' && !numeric
      ? 'discard'
      : previous
        ? 'plain'
        : format(numeric, visits, step)
  const value = numeric ? Number(q.answer) : 0
  const delta = numeric ? Math.max(1, Math.floor(value / 10)) : 1
  const alternate = numeric
    ? String(value + delta * (value > delta && rng() < 0.5 ? -1 : 1))
    : q.options.find((x) => x !== q.answer)!
  const suggested = rng() < 0.5 ? alternate : q.answer
  const pivot = value + (rng() < 0.5 && value > delta ? -delta : delta)
  const low = Math.max(0, value - Math.floor(rng() * 9))
  const ranges = [low, low + 3, low + 6].map((a) => a + ' – ' + (a + 2))
  const check =
    mode === 'discard' && !numeric
      ? {
          ask: '¿Cuál de estas dos opciones hay que descartar?',
          options: shuffle(rng, [alternate, q.answer]),
          answer: alternate,
        }
      : mode === 'check'
        ? {
            ask: '¿Encaja esta respuesta? «' + suggested + '»',
            options: ['Sí', 'No'],
            answer: suggested === q.answer ? 'Sí' : 'No',
          }
        : mode === 'compare'
          ? {
              ask: '¿El resultado es mayor o menor que ' + pivot + '?',
              options: ['Mayor', 'Menor'],
              answer: value > pivot ? 'Mayor' : 'Menor',
            }
          : mode === 'range'
            ? {
                ask: '¿Entre qué números está el resultado, contando los extremos?',
                options: shuffle(rng, ranges),
                answer: ranges[Math.floor((value - low) / 3)],
              }
            : undefined
  const byWords = q.answer.includes(' ')
  const pieces = byWords ? q.answer.split(' ') : Array.from(q.answer)
  const spacer = byWords ? ' ' : ''
  const decoy = byWords
    ? alternate.split(' ').find((w) => !pieces.includes(w))
    : Array.from(alternate).find((w) => !pieces.includes(w))
  const tiles = shuffle(rng, decoy ? [...pieces, decoy] : pieces)
  return { mode, check, tiles, spacer, parts: pieces.length }
}
