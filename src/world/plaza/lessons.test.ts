import { describe, expect, it } from 'vitest'
import { classForTopic } from '@/content/classes'
import { GRADE4_CLASSES } from '@/content/classes/grade4'
import { syllabusForGrade, allTopics } from '@/content/syllabus'
import { games } from './plan'
import { lessons } from './lessons'
import { giftKey, memories, souvenir } from '../story/keepsakes'
describe('Puentes entre la plaza y las clases', () => {
  for (const grade of [3, 4])
    it('opens only existing lessons in grade ' + grade, () => {
      const topics = allTopics(syllabusForGrade(grade))
      const links = games.flatMap((game) => lessons(grade, game))
      for (const topic of links) {
        expect(classForTopic(topic, grade), topic).toBeDefined()
        expect(
          topics.find((t) => t.id === topic),
          topic,
        ).toBeDefined()
      }
      if (grade === 4) {
        expect(GRADE4_CLASSES.map((c) => c.topicId).sort()).toEqual(
          topics
            .filter((t) => t.status === 'disponible')
            .map((t) => t.id)
            .sort(),
        )
        for (const cls of GRADE4_CLASSES) {
          const skills = topics.find((t) => t.id === cls.topicId)!.skills
          for (const step of cls.lesson.steps)
            for (const skill of step.trySelector?.skills ?? []) expect(skills, cls.topicId).toContain(skill)
        }
      }
    })
  it('keeps the most recent souvenir per world and grade, independent of merge order', () => {
    expect(Object.keys(memories)).toHaveLength(8)
    for (const id of Object.keys(memories)) {
      const flags = { [giftKey(3, id, 1, 102)]: true, [giftKey(3, id, 0, 101)]: true }
      expect(souvenir(flags, 3, id)).toEqual(memories[id].gifts[1])
      expect(souvenir(flags, 4, id)).toBeUndefined()
    }
  })
})
