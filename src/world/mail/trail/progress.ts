import type { SubjectId } from '@/types'
import { localDay } from '@/content/progression'
import type { Flags } from '../logic'
export function eventKey(g: number, id: SubjectId, date: Date, index: number, order: boolean, reason: boolean) {
  return ['ruta', g, id, date.getTime(), localDay(date), index, +order, +reason].join(':')
}
export function attempts(flags: Flags, g: number, id: SubjectId) {
  return Object.keys(flags)
    .filter((k) => flags[k] && k.startsWith('ruta:' + g + ':' + id + ':'))
    .sort()
    .flatMap((k) => {
      const [, , , at, day, i, a, b] = k.split(':')
      if (!/^[012]$/.test(i) || !Number.isFinite(Date.parse(day))) return []
      return [{ at: +at, day, index: +i, order: a === '1', reason: b === '1' }]
    })
}
export type Past = ReturnType<typeof attempts>
const ordinal = (day: string) => Date.parse(day) / 86400000
export function track(past: Past, today: string, count = 3) {
  const positions = Array.from({ length: count }, (_, index) => {
    const done = past.filter((x) => x.index === index && x.day <= today)
    let box = 0,
      due = 0
    for (const x of done) {
      const d = ordinal(x.day)
      if (!x.order || !x.reason) {
        box = 0
        due = d + 1
      } else if (d >= due) {
        box = Math.min(4, box + 1)
        due = d + [1, 1, 3, 7, 14][box]
      }
    }
    const last = done.at(-1)
    return { index, box, due, last, visits: done.length }
  })
  const review = positions.filter((p) => p.last && p.due <= ordinal(today)).sort((a, b) => a.due - b.due)[0]
  const next = review ?? positions.find((p) => !p.last) ?? [...positions].sort((a, b) => a.last!.at - b.last!.at)[0]
  return { positions, next, review: !!review }
}
