import { localDay } from '@/content/progression'
import { catalog } from '@/content/course'
import { SUBJECTS, type SubjectId, type ChildProfile } from '@/types'
import { plan } from '../course/progress'
import { coaching, type Signal } from '../course/coaching'
import type { Flags } from '../mail/logic'
import { nextExam, offset, stats } from '../garden/logic'
import { focus, offline } from './content'

export type Trip = { stamp: number; story: number; path: number }
export const depart = (g: number, r: Trip) => ['isla', g, r.stamp, r.story, r.path].join(':')
export const prefix = (g: number, stamp: number, id: SubjectId) => ['puerto', g, stamp, id, ''].join(':')
export const journal = (g: number, id: SubjectId, r: Trip, date: Date, signals: Signal[], token: number, design = 0) =>
  ['bitacora', g, id, date.getTime(), localDay(date), r.stamp, r.story, r.path, token, design, ...signals].join(':')
export function voyage(flags: Flags, g: number) {
  const k = Object.keys(flags)
    .filter((k) => flags[k] && k.startsWith('isla:' + g + ':'))
    .sort()
    .at(-1)
  if (!k) return
  const [, , stamp, story, path] = k.split(':').map(Number)
  if (Number.isSafeInteger(stamp) && [0, 1, 2].includes(story) && [0, 1].includes(path)) return { stamp, story, path }
}
export function records(flags: Flags, g?: number, id?: SubjectId) {
  return Object.keys(flags)
    .filter((k) => flags[k] && k.startsWith('bitacora:'))
    .flatMap((k) => {
      const [, grade, subject, at, day, stamp, story, path, token, design, ...signals] = k.split(':')
      if (
        (g && +grade !== g) ||
        (id && id !== subject) ||
        !SUBJECTS.some((s) => s.id === subject) ||
        signals.length !== 4
      )
        return []
      return [
        {
          id: subject as SubjectId,
          grade: +grade,
          at: +at,
          day,
          stamp: +stamp,
          story: +story,
          path: +path,
          token: +token,
          design: +design,
          signals: signals as Signal[],
        },
      ]
    })
    .sort((a, b) => a.at - b.at)
}
export function progress(flags: Flags, g: number, stamp: number, id: SubjectId) {
  const base = prefix(g, stamp, id)
  const results: Signal[] = []
  for (let i = 0; i < 4; i++) {
    const code = Object.keys(flags)
      .find((k) => flags[k] && k.startsWith(base + i + ':'))
      ?.split(':')[5]
    if (!code) break
    results.push(code as Signal)
  }
  return results
}
export function report(child: ChildProfile, id: SubjectId, flags: Flags, date: Date) {
  const g = child.grade ?? 3
  const titles = catalog(id, g)
  const p = plan(flags, g, id, titles.length, date)
  const monitor = stats(flags, g, id, date)
  const past = coaching(flags, g, id, date)
  const book = records(flags, g, id)
  const week = book.filter((r) => r.day >= offset(date, -6) && r.day <= localDay(date))
  const last = book.at(-1)
  const weak = last?.signals.findIndex((s) => s !== 'ok') ?? -1
  const exam = nextExam(child, id, date)
  const problem = weak === 0 ? 'Localizar la evidencia' : weak > 0 ? focus[id][weak - 1] : undefined
  const due = p.positions.filter((t) => t.last && t.due <= Date.parse(localDay(date)) / 86400000)
  const independent = week.filter((r) => r.signals.every((s) => s === 'ok')).length
  const need = past.counts[0]
  const topics = child.settings.garden?.[g]?.[id]?.topics ?? []
  const selected = topics
    .map((i) => p.positions[i])
    .filter(Boolean)
    .sort((a, b) => a.due - b.due || (a.last?.at ?? 0) - (b.last?.at ?? 0))[0]
  const target = exam && selected ? selected.index : p.next.index
  return {
    week,
    independent,
    problem,
    exam,
    monitor,
    due,
    need,
    offline: offline[id],
    target,
    title: titles[target],
    map: p.positions.map((pos) => ({
      name: titles[pos.index],
      index: pos.index,
      state: !pos.last
        ? 'Pendiente'
        : !pos.last.order
          ? 'Con ayuda'
          : due.includes(pos)
            ? 'Repasar'
            : pos.box >= 2
              ? 'Recordado'
              : 'Primer logro',
    })),
    tip: need ? need.copy[2] : offline[id],
  }
}
