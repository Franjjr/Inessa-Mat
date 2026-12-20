import { it, expect } from 'vitest'
import { initialProgress } from '@/content'
import { syllabusForGrade } from '@/content/syllabus'
import { focusKey, schoolFocus } from '@/content/schoolFocus'
import { markClassToday, topicOfToday } from '@/engine/topicOfToday'
import { plan, playKey } from '../plaza/plan'
import { evidenceKey, history, levels } from '../misterio/logic'
import { feedbackKey, observations, recentFeedback, pace, adjust } from './logic'

const now = new Date(2026, 11, 20, 12)
const later = new Date(+now + 1000)
it('keeps the most recent choice per area, local day and grade for seven days', () => {
  const flags = {
    [feedbackKey(4, 'familia', 2, later)]: true,
    [feedbackKey(4, 'familia', 1, now)]: true,
    [feedbackKey(4, 'plaza', 0, now)]: true,
    [feedbackKey(3, 'plaza', 2, now)]: true,
    [feedbackKey(4, 'detectives', 2, new Date(2026, 11, 14))]: true,
    [feedbackKey(4, 'detectives', 1, new Date(2026, 11, 13))]: true,
  }
  expect(recentFeedback(flags, 4, later).map((r) => r.choice)).toEqual([0, 2, 2])
  expect(
    recentFeedback(
      { ...flags, [feedbackKey(4, 'familia', observations.length, new Date(+later + 1000))]: true },
      4,
      later,
    ),
  ).toHaveLength(2)
  expect(pace(flags, 4, 'plaza', later)).toBe(-1)
  expect(pace(flags, 3, 'plaza', later)).toBe(1)
  expect(pace(flags, 4, 'plaza', new Date(2026, 11, 21))).toBe(0)
  expect([adjust(0, -1), adjust(3, 1)]).toEqual([0, 3])
})
it('respects course, completed class, and automatic mode', () => {
  const course = syllabusForGrade(4)
  const flags = { [focusKey(4, 'graficos-4', +now)]: true }
  const progress = { ...initialProgress('demo', now), flags }
  expect(topicOfToday(course, {}, progress, now)?.id).toBe('graficos-4')
  expect(topicOfToday(course, {}, markClassToday(progress, 'romanos', now), now)?.id).toBe('romanos')
  expect(schoolFocus(flags, syllabusForGrade(3))).toBeUndefined()
  expect(schoolFocus({ ...flags, [focusKey(4, '', +later)]: true }, course)).toBeUndefined()
})
it('records easier games without advancing normal progression', () => {
  const flags: Record<string, boolean> = {}
  for (let i = 0; i < 3; i++) {
    const time = +now + i
    flags[
      playKey(4, new Date(time), { game: 'pizza', build: true, explain: true, variant: String(i), relaxed: true })
    ] = true
    flags[
      evidenceKey(4, time, {
        scene: 0,
        form: 'simple',
        day: '2026-12-20',
        op: 'sumar',
        a: 5,
        b: 3,
        choose: true,
        why: true,
        calc: true,
        last: i === 2,
        relaxed: true,
      })
    ] = true
  }
  const result = plan(flags, 4, {}, now)
  expect(result.week).toHaveLength(3)
  expect(result.order.find((o) => o.game === 'pizza')?.level).toBe(0)
  expect(history(flags, 4)).toHaveLength(3)
  expect(levels(history(flags, 4), 'sumar')).toEqual({ choose: 0, why: 0, calc: 0 })
})
