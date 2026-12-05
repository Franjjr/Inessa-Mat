/* Ciencias: the planner of «Mis juegos de Ciencias» and of «Repaso de Ciencias». Pure: no React, no I/O.
     Juegos  the skills of one topic, each at the rung of its Leitner box (new → 1, box 1 → 2, box 2+ → 3). The «orden» skill
             comes first while it is not learnt (box < 2), then the skills the child failed lately, then the rest from the
             weakest. Two kinds never come twice in a row and no question (qid) twice in the run. It ends with a short
             «mix» of up to two due skills of other topics.
     Repaso  only a warm-up: the due Ciencias skills (Leitner, as the other subjects), mixing topics; empty when none is due.
   A topic that is unknown or still pending plans nothing (the session shows its «empty» phase). */
import { CIENCIAS_SYLLABUS } from '@/content/syllabus'
import type { AttemptRecord, ChildProfile, Exercise, ExerciseKind, MasteryMap, Rng, SkillKey } from '@/types'
import { estimateSeconds, type DailyItem, type DailyBlockId, type DailyPlan } from '../daily'
import { createRng, hashString, shuffle } from '../rng'
import { dueSkills } from '../mastery'
import { masteryOf } from '../subjects'
import { kindsForSkill, parseSkill } from '../skills'
import { scienceBank } from './bank'
import { buildScience, rungFor } from './exercises'
import { scienceTopicOf } from './skills'

/** The games last this many minutes (the clock and the time-box of the session). */
export const SCIENCE_GAMES_MINUTES = 8
export const SCIENCE_REVIEW_MINUTES = 5
export type ScienceRunMode = 'juegos' | 'repaso'

/** The games hold between this many items (and stop once the practice time is reached). */
export const SCIENCE_GAMES_MIN = 10
export const SCIENCE_GAMES_MAX = 14
/** The «mix» of the games: due skills of other topics. */
export const SCIENCE_MIX_MAX = 2
/** The review holds at most this many items. */
export const SCIENCE_REVIEW_MAX = 8
/** The skills the child failed lately that come first in the games. */
const FAILED_MAX = 3

export interface SciencePlanInput {
  child: ChildProfile
  mastery: MasteryMap
  /** The child's attempts, newest first (listAttempts order): the failed skills come first. */
  attempts: readonly AttemptRecord[]
  now: Date
  mode: ScienceRunMode
  /** The syllabus topic of the games (`cie-agua`); required for `juegos`. */
  topicId?: string
  rng?: Rng
}

const dayKey = (now: Date) => now.toISOString().slice(0, 10)

/** The Ciencias skills the bank can make today. */
const makable = (skill: SkillKey) => (scienceBank()[skill]?.length ?? 0) > 0

/** The Ciencias skills due for review (Leitner: due date reached), the weakest and longest overdue first. Only the ones with questions. */
export function scienceDueSkills(mastery: MasteryMap, now: Date): SkillKey[] {
  return dueSkills(masteryOf(mastery, 'science'), now, Number.MAX_SAFE_INTEGER, makable)
}

const emptyPlan = (): DailyPlan => ({ topic: null, example: null, blocks: [], practiceSeconds: 0, newFactCount: 0 })

const secondsOf = (items: DailyItem[]) => items.reduce((sum, i) => sum + estimateSeconds(i), 0)

/** How hard a builder tries: `varied` = at the rung of the box and a kind different from the last one; `rung` = at the rung of
    the box, any kind; `any` = any question not yet used. */
type BuildMode = 'varied' | 'rung' | 'any'
const MODES: BuildMode[] = ['varied', 'rung', 'any']

/** Builds a run of exercises one by one: no question twice, and a different kind from the last one whenever the bank allows it. */
function makeBuilder(mastery: MasteryMap, rng: Rng) {
  const used = new Set<string>() // ids: `<skill>#<qid>`
  let lastKind: ExerciseKind | null = null
  const one = (skill: SkillKey, block: DailyBlockId, mode: BuildMode): DailyItem | null => {
    const rung = rungFor(mastery[skill]?.box)
    const fresh = (scienceBank()[skill] ?? []).filter((q) => !used.has(`${skill}#${q.qid}`))
    const kinds = shuffle(rng, kindsForSkill(skill)).filter((k) => mode !== 'varied' || k !== lastKind)
    const atRung = kinds.filter((k) => fresh.some((q) => q.kind === k && q.rung === rung))
    for (const kind of mode === 'any' ? [...atRung, ...kinds.filter((k) => !atRung.includes(k))] : atRung) {
      let ex: Exercise
      try { ex = buildScience(kind, skill, rng, { rung, avoid: [...used].filter((id) => id.startsWith(`${skill}#`)).map((id) => id.slice(skill.length + 1)) }) } catch { continue }
      if (used.has(ex.id)) continue
      used.add(ex.id)
      lastKind = ex.kind
      return { exercise: ex, block, scaffold: false, isNew: false }
    }
    return null
  }
  /** The next item: starting at `pool[start]`, the first skill that gives one in the strictest mode that gives any. */
  return (pool: SkillKey[], start: number, block: DailyBlockId): DailyItem | null => {
    for (const mode of MODES) {
      for (let j = 0; j < pool.length; j++) {
        const item = one(pool[(start + j) % pool.length], block, mode)
        if (item) return item
      }
    }
    return null
  }
}

/** Round-robin over the topics: the skills of different topics alternate, each keeping its own order. */
function interleaveTopics(skills: SkillKey[]): SkillKey[] {
  const by = new Map<string, SkillKey[]>()
  for (const s of skills) {
    const t = parseSkill(s)?.type === 'ciencias' ? s.split(':')[1] : ''
    by.set(t, [...(by.get(t) ?? []), s])
  }
  const queues = [...by.values()]
  const out: SkillKey[] = []
  for (let i = 0; out.length < skills.length; i++) {
    const q = queues[i % queues.length]
    if (q.length) out.push(q.shift()!)
  }
  return out
}

/** The skills the child failed in this topic lately, newest first, each once. */
function failedSkills(attempts: readonly AttemptRecord[], skills: SkillKey[]): SkillKey[] {
  const out: SkillKey[] = []
  for (const a of attempts) {
    if (a.correct || !skills.includes(a.skill) || out.includes(a.skill)) continue
    out.push(a.skill)
    if (out.length >= FAILED_MAX) break
  }
  return out
}

/** Builds the Ciencias run of the day. The same child and day give the same plan (seeded). */
export function planScienceSession(input: SciencePlanInput): DailyPlan {
  const { child, now, attempts, mode } = input
  const mastery = masteryOf(input.mastery, 'science')
  const rng = input.rng ?? createRng(hashString(`science:${mode}:${input.topicId ?? ''}:${child.id}:${dayKey(now)}`))
  const build = makeBuilder(mastery, rng)

  if (mode === 'repaso') {
    const items: DailyItem[] = []
    // One item per due skill, topics alternating.
    for (const skill of interleaveTopics(scienceDueSkills(mastery, now))) {
      if (items.length >= SCIENCE_REVIEW_MAX || secondsOf(items) >= SCIENCE_REVIEW_MINUTES * 60) break
      const item = build([skill], 0, 'warmup')
      if (item) items.push(item)
    }
    if (items.length === 0) return emptyPlan()
    return { topic: null, example: null, blocks: [{ id: 'warmup', items }], practiceSeconds: secondsOf(items), newFactCount: 0 }
  }

  const topic = CIENCIAS_SYLLABUS.blocks.flatMap((b) => b.topics).find((t) => t.id === input.topicId)
  const short = input.topicId ? scienceTopicOf(input.topicId) : null
  if (!topic || !short || topic.status !== 'disponible') return emptyPlan()
  const skills = topic.skills.filter(makable)
  if (skills.length === 0) return emptyPlan()

  // The «orden» skill first while it is not learnt, then the failed ones, then the rest from the weakest.
  const order = `cie:${short}:orden`
  const failed = failedSkills(attempts, skills)
  const rest = skills.filter((s) => s !== order)
  const pool = [...new Set([
    ...(skills.includes(order) && (mastery[order]?.box ?? 0) < 2 ? [order] : []),
    ...failed,
    ...[...rest].sort((x, y) => (mastery[x]?.box ?? 0) - (mastery[y]?.box ?? 0)),
    ...(skills.includes(order) ? [order] : []),
  ])]

  const items: DailyItem[] = []
  for (let k = 0; items.length < SCIENCE_GAMES_MAX; k++) {
    if (items.length >= SCIENCE_GAMES_MIN && secondsOf(items) >= SCIENCE_GAMES_MINUTES * 60) break
    const item = build(pool, k, 'new')
    if (!item) break
    items.push(item)
  }

  const others = scienceDueSkills(mastery, now).filter((s) => !s.startsWith(`cie:${short}:`))
  const mix: DailyItem[] = []
  for (const skill of others) {
    if (mix.length >= SCIENCE_MIX_MAX) break
    const item = build([skill], 0, 'mix')
    if (item) mix.push(item)
  }

  return {
    topic, example: null, practiceSeconds: secondsOf([...items, ...mix]), newFactCount: 0,
    blocks: [{ id: 'new', items }, { id: 'mix', items: mix }],
  }
}
