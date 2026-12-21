import type { Syllabus } from './syllabus/model'

// The same topic can exist at another grade. No cross-grade or cross-subject fallback.
export function focusKey(grade: number, id: string, at = Date.now()) {
  return `tema-cole:${grade}:${at}:${id || 'auto'}`
}
export function schoolFocus(flags: Record<string, boolean>, course: Syllabus) {
  if (!['matematicas-2-primaria','matematicas-3-primaria', 'matematicas-4-primaria'].includes(course.id)) return
  const prefix = `tema-cole:${course.course}:`
  const key = Object.keys(flags)
    .filter((k) => flags[k] && k.startsWith(prefix))
    .sort()
    .at(-1)
  if (!key) return
  const topic = key.split(':')[3]
  return course.blocks.flatMap((b) => b.topics).find((t) => t.id === topic && t.status === 'disponible')
}
