import { createRng, shuffle } from '@/engine/rng'
import type { SubjectId } from '@/types'
import { language } from './language'
import { english } from './english'
import { science } from './science'
import { historyCourse } from './history'
import { transfer } from './transfer'
import { maths } from './maths'
export { projects } from './projects'
const banks = { language, english, science, history: historyCourse }
export type Card = ReturnType<typeof maths>[number] & { contrasts?: Record<string, string> }
export function catalog(id: SubjectId, g: number) {
  if (id === 'math') return maths(g, 0).map((x) => x.title)
  return banks[id][g - 1]
    .trim()
    .split('\n')
    .map((l) => l.split('|')[0])
}
export function lesson(id: SubjectId, g: number, i: number, seed: number, visit: number, level = 0): Card[] {
  if (id === 'math') {
    const cards: Card[] = []
    for (let j = 0; cards.length < 3 && j < 100; j++) {
      const q = maths(g, seed + j, level)[i]
      if (!cards.some((c) => c.prompt === q.prompt)) cards.push(q)
    }
    return cards
  }
  const [title, tip, ...data] = banks[id][g - 1].trim().split('\n')[i].split('|')
  const rng = createRng(seed)
  const pairs = data.map((p) => p.split('='))
  if (visit % 2 === 1) {
    const [clue, answer] = transfer[id][g - 1].split('|')[i].split('=')
    pairs[0] = [clue, answer ?? pairs[0][1]]
  }
  const sample = pairs.splice(
    visit % 2 === 1 ? 1 + (Math.floor(visit / 2) % (pairs.length - 1)) : Math.floor(visit / 2) % pairs.length,
    1,
  )[0]
  // Keep the unfamiliar clue in the scored part even in a mixed review.
  const all = visit % 2 === 1 ? [sample, shuffle(rng, pairs.slice(1))[0], pairs[0]] : [sample, ...shuffle(rng, pairs)]
  const pool = [sample, ...pairs]
  return all.slice(0, 3).map((pair, j) => {
    const reverse = j === 2 && visit % 2 === 1
    const prompt = pair[+reverse],
      answer = pair[+!reverse]
    const options = shuffle(rng, [
      answer,
      ...shuffle(
        rng,
        pool.filter((x) => x !== pair),
      )
        .slice(0, 2)
        .map((p) => p[+!reverse]),
    ])
    const contrasts = Object.fromEntries(pool.filter((x) => x !== pair).map((x) => [x[+!reverse], x[+reverse]]))
    return { title, tip, prompt, answer, options, contrasts, why: pair.join(' → ') }
  })
}
