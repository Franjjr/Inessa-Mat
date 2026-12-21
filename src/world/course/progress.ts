import { localDay } from '@/content/progression'
import type { SubjectId } from '@/types'
import { track } from '../mail/trail/progress'
import type { Flags } from '../mail/logic'

export function entry(g: number, id: SubjectId, date: Date, index: number, clean: boolean) {
  return ['curso', g, id, date.getTime(), localDay(date), index, +clean].join(':')
}
export function priority(g: number, id: SubjectId, index: number, at = Date.now()) {
  return ['prioridad', g, id, at, index].join(':')
}
export function plan(flags: Flags, g: number, id: SubjectId, count: number, now: Date) {
  const prefix = g + ':' + id + ':'
  const keys = Object.keys(flags)
    .filter((k) => flags[k] && (k.startsWith('curso:' + prefix) || k.startsWith('prioridad:' + prefix)))
    .sort()
  const choice = keys
    .filter((k) => k.startsWith('prioridad:'))
    .at(-1)
    ?.split(':')
  const past = keys
    .filter((k) => k.startsWith('curso:'))
    .map((k) => {
      const [, , , at, day, i, ok] = k.split(':')
      return { at: +at, day, index: +i, order: ok === '1', reason: ok === '1' }
    })
  const schedule = track(past, localDay(now), count)
  const focus = choice && schedule.positions[+choice[4]]
  const selected = focus && (!focus.last || focus.last.at < +choice![3]) ? focus : undefined
  const done = schedule.positions.filter((p) => p.last).length
  const recalled = schedule.positions.filter((p) => p.box >= 2).length
  const projects = [0, 1, 2].map((t) => past.some((p) => p.index === -1 - t))
  return { ...schedule, done, recalled, projects, selected, next: selected ?? schedule.next }
}
