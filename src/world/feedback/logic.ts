import { localDay } from '@/content/progression'

export const paceLabels = ['Más fácil', 'Así está bien', 'Más difícil'] as const
export const observations = [
  'Empezó sin ayuda',
  'Necesitó que le leyeran el enunciado',
  'Probó respuestas al azar',
  'Explicó su estrategia',
  'Quiso seguir jugando',
  'Prefirió descansar',
] as const
export const suggestions = [
  'Dejad que elija por dónde empezar y esperad antes de ofrecer una pista.',
  'Probad el botón Escuchar antes de dar una pista matemática. Preguntadle qué tiene que averiguar.',
  'Tapad un momento las respuestas. Pedidle que estime si debería salir más o menos antes de tocar.',
  'Pedidle que cambie un dato para que la respuesta sea diferente.',
  'Dejad que invente un reto para su compañero con otros objetos.',
  'Probad una ronda corta y parad cuando lo pida. Podéis retomarla otro día.',
] as const
export type Area = 'plaza' | 'detectives' | 'familia'
type Flags = Record<string, boolean>
export function feedbackKey(grade: number, area: Area, choice: number, when: Date) {
  return ['juego', grade, localDay(when), area, when.getTime(), choice].join(':')
}
// Only the last selection in each area per local day is displayed. Older flags sync by union.
export function recentFeedback(flags: Flags, grade: number, now: Date) {
  const start = new Date(now)
  start.setDate(start.getDate() - 6)
  const from = localDay(start),
    to = localDay(now)
  const seen = new Set<string>()
  const rows: { day: string; area: Area; choice: number; label: string }[] = []
  for (const key of Object.keys(flags)
    .filter((k) => flags[k] && k.startsWith('juego:' + grade + ':'))
    .sort()
    .reverse()) {
    const [, , day, area, , n] = key.split(':')
    if (day < from || day > to || seen.has(day + area) || !['plaza', 'detectives', 'familia'].includes(area)) continue
    const label = (area === 'familia' ? observations : paceLabels)[Number(n)]
    seen.add(day + area)
    if (!label) continue
    rows.push({ day, area: area as Area, choice: Number(n), label })
  }
  return rows
}
export function pace(flags: Flags, grade: number, area: Exclude<Area, 'familia'>, now: Date) {
  const last = recentFeedback(flags, grade, now).find((r) => r.area === area && r.day === localDay(now))
  return (last?.choice ?? 1) - 1
}
export const adjust = (level: number, offset: number) => Math.max(0, Math.min(3, level + offset))
