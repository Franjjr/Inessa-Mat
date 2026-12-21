import { catalog } from '@/content/course'
import { localDay } from '@/content/progression'
import type { ChildProfile, SubjectId, GardenPlan } from '@/types'
import { allowed, type Flags } from '../mail/logic'
import { plan } from '../course/progress'
import type { Signal } from '../course/coaching'

export const blank = (): GardenPlan => ({ goal: 2, topics: [], page: 0, weekdays: [], exam: '' })
export const days = ['D', 'L', 'M', 'X', 'J', 'V', 'S']
export function offset(date: Date, n: number) {
  const d = new Date(date)
  d.setDate(d.getDate() + n)
  return localDay(d)
}
export const week = (date: Date) => offset(date, -((date.getDay() + 6) % 7))
export function stats(flags: Flags, g: number, id: SubjectId, date: Date) {
  const prefix = 'curso:' + g + ':' + id + ':'
  const today = localDay(date),
    monday = week(date)
  const monthStart = offset(date, -29),
    previous = offset(date, -59)
  const rows = Object.keys(flags)
    .filter((k) => flags[k] && k.startsWith(prefix))
    .sort()
    .map((k) => {
      const [, , , at, day, i, ok] = k.split(':')
      return { at: +at, day, i: +i, ok: ok === '1' }
    })
    .filter((x) => x.i >= 0 && x.day <= today)
  const current = rows.filter((x) => x.day >= monthStart)
  const earlier = rows.filter((x) => x.day >= previous && x.day < monthStart)
  const counts = (set: typeof rows) => ({ clean: set.filter((x) => x.ok).length, total: set.length })
  const recent = rows.slice(-3)
  const hard = recent.length >= 2 && recent.slice(-2).every((x) => !x.ok)
  const easy = recent.length === 3 && recent.every((x) => x.ok) && new Set(recent.map((x) => x.day)).size > 1
  return {
    current: counts(current),
    earlier: counts(earlier),
    hard,
    easy,
    weekly: new Set(rows.filter((x) => x.day >= monday).map((x) => x.day)).size,
    last: rows.at(-1)?.at ?? 0,
  }
}
export const subjectsFor = (child: ChildProfile, flags: Flags) => allowed(child, flags).map((s) => s.id)
export type Stop = { id: SubjectId; index: number; visits: number; level: number }
export function itinerary(child: ChildProfile, flags: Flags, date: Date, length: number, only?: SubjectId): Stop[] {
  const g = child.grade ?? 3
  const choices = subjectsFor(child, flags)
    .filter((id) => !only || only === id)
    .map((id) => {
      const p = plan(flags, g, id, catalog(id, g).length, date)
      const school = child.settings.garden?.[g]?.[id]
      const record = stats(flags, g, id, date)
      const scheduled = school?.weekdays.includes(date.getDay())
      const exam = nearExam(school, date)
      const selected = (school?.topics ?? []).filter((i) => p.positions[i])
      const topics = [...p.positions].sort((a, b) => {
        const score = (n: number) =>
          p.selected?.index === n
            ? 0
            : selected.includes(n) && exam
              ? 1
              : p.next.index === n && p.review
                ? 2
                : selected.includes(n)
                  ? 3
                  : p.next.index === n
                    ? 4
                    : 5
        return score(a.index) - score(b.index) || (a.last?.at ?? 0) - (b.last?.at ?? 0) || a.index - b.index
      })
      const priority = exam
        ? 0
        : p.selected
          ? 1
          : scheduled
            ? 2
            : p.review
              ? 3
              : record.weekly < (school?.goal ?? 2)
                ? 4
                : 5
      return { id, priority, exam, last: record.last, topics }
    })
    .sort((a, b) => a.priority - b.priority || a.exam.localeCompare(b.exam) || a.last - b.last)
  if (!choices.length) return []
  return Array.from({ length }, (_, i) => {
    const course = choices[i % choices.length]
    const p = course.topics[Math.floor(i / choices.length)]
    return { id: course.id, index: p.index, visits: p.visits, level: p.box }
  })
}
export const chapters = [
  [
    'El claro dormido',
    'Una carta ha caído entre las raíces. Dice que aquí hubo un jardín. ¿Nos ayudas a despertarlo?',
    'Un brote asoma entre las hojas. Debajo hay una llave.',
  ],
  [
    'La puerta redonda',
    'La llave abre una casita. En la mesa hay un plano con un arroyo dibujado.',
    'Siguiendo el plano encontramos un molino sin agua.',
  ],
  [
    'El arroyo perdido',
    'Las hojas han tapado el cauce. Necesitamos pistas para que el agua vuelva al molino.',
    'La rueda vuelve a girar. Algo brilla entre sus palas.',
  ],
  [
    'Una luz en la rueda',
    'Es una luciérnaga que busca a su familia. Vamos a encender el farol del camino.',
    'La luz reúne a las luciérnagas junto al estanque.',
  ],
  [
    'El mensaje del estanque',
    'Las luciérnagas forman una flecha hacia una caja. ¿Qué guardará?',
    'Dentro hay semillas y una invitación a celebrar la cosecha.',
  ],
  [
    'La fiesta de las semillas',
    'Vamos a preparar un rincón para cada visitante de la fiesta.',
    'Al despedirse, una visitante nos deja una carta para el próximo jardín.',
  ],
]
export const prefix = (g: number) => 'huerto:' + g + ':'
export function startKey(g: number, at: number, stops: Stop[], path: number) {
  return prefix(g) + at + ':' + path + ':' + stops.map((s) => [s.id, s.index, s.visits, s.level].join('.')).join(',')
}
export const stepKey = (g: number, at: number, step: number) => 'brote:' + g + ':' + at + ':' + step + ':'
export const bloom = (g: number, at: number) => 'flor:' + g + ':' + at + ':'
export function garden(flags: Flags, g: number, enabled: SubjectId[]) {
  const keys = Object.keys(flags)
    .filter((k) => flags[k])
    .sort()
  const flowers = keys.filter((k) => k.startsWith('flor:' + g + ':'))
  const key = keys.filter((k) => k.startsWith(prefix(g))).at(-1)
  const [, , stamp, branch, list] = key?.split(':') ?? []
  const at = Number(stamp),
    path = Number(branch) || 0
  const stops: Stop[] = (list ?? '').split(',').map((t) => {
    const [id, index, visits, level] = t.split('.')
    return { id: id as SubjectId, index: +index, visits: +visits, level: +level }
  })
  const valid =
    !!key &&
    Number.isSafeInteger(at) &&
    stops.length <= 4 &&
    stops.every(
      (x) =>
        enabled.includes(x.id) &&
        Number.isInteger(x.index) &&
        !!catalog(x.id, g)[x.index] &&
        Number.isInteger(x.visits) &&
        Number.isInteger(x.level),
    )
  const results: Signal[] = []
  if (valid)
    for (let i = 0; i < stops.length * 4; i++) {
      const code = keys.find((k) => k.startsWith(stepKey(g, at, i)))?.split(':')[4]
      if (!code) break
      results.push(code as Signal)
    }
  const active = valid && !flowers.some((f) => f.startsWith(bloom(g, at))) && !flags['pausa:' + g + ':' + at]
  return { active, at, path, stops, results, flowers, chapter: flowers.length % chapters.length }
}
export function contributed(flags: Flags, date: Date) {
  return Object.keys(flags).some(
    (k) => flags[k] && k.startsWith('flor:') && k.split(':')[3] >= week(date) && k.split(':')[3] <= localDay(date),
  )
}
export function suggestions(text: string, titles: string[]) {
  const words = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .split(/[^a-z0-9]+/)
      .filter(
        (w) =>
          w.length >= 4 &&
          ![
            'para',
            'como',
            'entre',
            'desde',
            'sobre',
            'with',
            'what',
            'have',
            'that',
            'unos',
            'unas',
            'esta',
            'este',
          ].includes(w),
      )
      .map((w) => w.slice(0, 6))
  const tokens = new Set(words(text))
  return titles
    .map((title, i) => ({ i, score: words(title).filter((t) => tokens.has(t)).length }))
    .filter((x) => x.score)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((x) => x.i)
}
// Related practice in the supplied workbook, rather than a claim of exact textbook equivalence.
export function workbook(page: number) {
  if (page < 7 || page > 48) return []
  if (page <= 12) return [8]
  if (page <= 17) return [1, 4]
  if (page <= 22) return [8]
  if (page <= 27) return [5, 6]
  if (page <= 42) return [8]
  return [9, 10]
}
export const roofs = ['#ed795b', '#55c7bf', '#b095ed']
export const petals = ['#ff926b', '#ffe178', '#e193eb', '#94dbff', '#fff3dc']

export function nearExam(school: GardenPlan | undefined, date: Date) {
  return school?.exam && school.exam >= localDay(date) && school.exam <= offset(date, 7) ? school.exam : ''
}
export function schoolStops(child: ChildProfile, id: SubjectId, flags: Flags, date: Date) {
  const g = child.grade ?? 3
  const topics = child.settings.garden?.[g]?.[id]?.topics ?? []
  const stops = itinerary(child, flags, date, catalog(id, g).length, id)
  return (topics.length ? stops.filter((s) => topics.includes(s.index)) : stops).slice(0, 4)
}
export function timeline(flags: Flags, g: number, id: SubjectId, date: Date) {
  const from = offset(date, -59),
    mid = offset(date, -29)
  const names = catalog(id, g)
  const groups = new Map<number, [number[], number[]]>()
  for (const k of Object.keys(flags)) {
    if (!flags[k] || !k.startsWith('curso:' + g + ':' + id + ':')) continue
    const [, , , , day, index, ok] = k.split(':')
    if (!names[+index] || day < from || day > localDay(date)) continue
    if (!groups.has(+index)) groups.set(+index, [[], []])
    groups.get(+index)![day < mid ? 0 : 1].push(Number(ok))
  }
  return [...groups].map(([i, [past, current]]) => ({ title: names[i], past, current }))
}
