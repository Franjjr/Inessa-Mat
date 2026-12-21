import { it, expect } from 'vitest'
import { initialProgress } from '@/content/progression'
import { allTopics, GRADE2_SYLLABUS } from '@/content/syllabus'
import { createRng, generate } from '@/engine'
import { classForTopic, isClassDone, markClassDone } from './index'
import { GRADE2_CLASSES } from './grade2'
it('covers every available second grade topic with working, course-specific practice', () => {
  const topics = allTopics(GRADE2_SYLLABUS).filter((t) => t.status === 'disponible')
  expect(GRADE2_CLASSES.map((c) => c.topicId).sort()).toEqual(topics.map((t) => t.id).sort())
  for (const t of topics) {
    const c = classForTopic(t.id, 2)!
    expect(c.phases).toMatchObject({ guiada: 2, sola: 2 })
    for (const step of c.lesson.steps)
      if (step.trySelector) {
        expect(generate(step.trySelector, 1, { rng: createRng(37), now: new Date() }), t.id).toHaveLength(1)
      }
    const done = markClassDone(initialProgress('test'), c, 'lesson')
    expect(isClassDone(done, c)).toBe(true)
    for (const g of [3, 4]) {
      const other = classForTopic(t.id, g)
      if (other) expect(isClassDone(done, other)).toBe(false)
    }
  }
})
