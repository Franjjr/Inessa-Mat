import { localDay } from '@/content/progression'
import { enabledSubjects, subjectOffered } from '@/engine/subjects'
import { createRng, shuffle } from '@/engine/rng'
import { SUBJECTS, type ChildProfile, type SubjectId } from '@/types'
import type { Letter } from './letters'

export type Flags = Record<string, boolean>
export const extra = (id: SubjectId, g: number) => id === 'history' || !subjectOffered(id, g)
export function setting(g: number, id: SubjectId, on: boolean, at: number) {
  return 'taller:' + g + ':' + id + ':' + at + ':' + Number(on)
}
export function allowed(child: ChildProfile, flags: Flags) {
  const g = child.grade ?? 3
  const active = enabledSubjects(child.settings)
  return SUBJECTS.filter(({ id }) =>
    extra(id, g)
      ? Object.keys(flags)
          .filter((k) => flags[k] && k.startsWith('taller:' + g + ':' + id + ':'))
          .sort()
          .at(-1)
          ?.endsWith(':1')
      : active.includes(id),
  )
}
export function resultKey(g: number, id: SubjectId, idx: number, clean: boolean, host: number, date: Date) {
  return ['correo', g, id, date.getTime(), localDay(date), idx, Number(clean), host].join(':')
}
export function record(flags: Flags, g: number, id: SubjectId) {
  return Object.keys(flags)
    .filter((k) => flags[k] && k.startsWith('correo:' + g + ':' + id + ':'))
    .sort()
    .map((k) => {
      const [, , , , day, index, clean, host] = k.split(':')
      return { day, index: +index, clean: clean === '1', host: +host }
    })
}
type Past = ReturnType<typeof record>
export function level(past: Past) {
  let tier = 0,
    miss = 0
  const wins = new Set<number>()
  for (const p of past) {
    if (p.clean) {
      miss = 0
      wins.add(p.index)
      if (wins.size >= 2) {
        tier = Math.min(2, tier + 1)
        wins.clear()
      }
    } else {
      wins.clear()
      if (++miss === 2) {
        tier = Math.max(0, tier - 1)
        miss = 0
      }
    }
  }
  return tier
}
export function recommend(past: Past, size: number, today: string) {
  const last = new Map<number, number>()
  past.forEach((p, i) => last.set(p.index, i))
  const order = Array.from({ length: size }, (_, i) => i).sort((a, b) => (last.get(a) ?? -1) - (last.get(b) ?? -1))
  return (
    order.find((i) => {
      const p = past[last.get(i) ?? -1]
      return p && !p.clean && p.day < today
    }) ?? order[0]
  )
}
export function deck(letter: Letter, past: Past, index: number, seed: number) {
  const rng = createRng(seed)
  const tier = level(past)
  const visits = past.filter((p) => p.index === index).length
  const reverse = visits % 2 === 1
  const count = tier + 2
  // Rotate the starting pair as well as shuffling the cards, so the easy rounds cover both halves.
  const pool = Array.from({ length: count }, (_, i) => letter.pairs[(visits * 2 + i) % letter.pairs.length])
  const cards = pool.map(([a, b]) => (reverse ? [b, a] : [a, b]))
  return {
    reverse,
    questions: shuffle(rng, cards).map(([prompt, answer]) => ({
      prompt,
      answer,
      options: shuffle(
        rng,
        cards.map((p) => p[1]),
      ),
    })),
  }
}
export const signs = ['+', '−', '×'] as const
export type Problem = { a: number; b: number; op: (typeof signs)[number] }
export function value({ a, b, op }: Problem) {
  return op === '+' ? a + b : op === '−' ? a - b : a * b
}
export function same(x: Problem, y: Problem) {
  return x.op === y.op && ((x.a === y.a && x.b === y.b) || (x.op !== '−' && x.a === y.b && x.b === y.a))
}
export function limit(grade: number) {
  return [0, 5, 10, 15, 20, 40, 60][grade] ?? 10
}
export function alternative(x: Problem, g: number) {
  const max = limit(g)
  for (const op of g === 1 ? signs.slice(0, 2) : signs)
    for (let a = 1; a <= max; a++) {
      const b = op === '+' ? value(x) - a : op === '−' ? a - value(x) : value(x) / a
      const p = { a, b, op }
      if (b >= 1 && b <= max && Number.isInteger(b) && !same(x, p)) return p
    }
}
