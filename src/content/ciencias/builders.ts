/* Los constructores de las preguntas de un tema de Ciencias: cada pregunta lleva su destreza, su tema, el escalón de su
   formato y la zona del dibujo que se señala al fallar. Los usan todos los bancos (agua.ts, atmosfera.ts). */
import type { ScienceQuestion } from '@/engine/ciencias/bank'
import type { Rung, ScienceTopic, SkillKey } from '@/types'
import type { ScienceTerm } from './model'

const TF = ['Verdadero', 'Falso']
/** `focus` overrides the zone of the skill (null: none, for a question about several steps or layers). */
export type Extra = { hint?: string; focus?: string | null }

/** The builders of the questions of the topic's skills: `questionsOf(idea, focus)` for the skill `cie:<topic>:<idea>`. */
export function questionBuilders(topic: ScienceTopic, terms: readonly ScienceTerm[]) {
  return function questionsOf(idea: string, focus?: string) {
    const skill: SkillKey = `cie:${topic}:${idea}`
    const base = (qid: string, rung: Rung, why: string, { focus: own, ...extra }: Extra = {}) => {
      const zone = own === undefined ? focus : own ?? undefined
      return { qid, skill, topic, rung, why, ...(zone ? { focus: zone } : {}), ...extra }
    }
    return {
      skill,
      choice: (qid: string, question: string, options: string[], answer: number, why: string, extra?: Extra): ScienceQuestion =>
        ({ ...base(qid, 1, why, extra), kind: 'sci-choice', question, options, answer }),
      /** True or false: `right` says whether the statement is true. */
      tf: (qid: string, statement: string, right: boolean, why: string, extra?: Extra): ScienceQuestion =>
        ({ ...base(qid, 1, why, extra), kind: 'sci-choice', question: statement, options: TF, answer: right ? 0 : 1 }),
      /** Pairs in their right order (`left[i]` goes with `right[i]`); the engine shuffles them. */
      match: (qid: string, left: string[], right: string[], why: string, extra?: Extra): ScienceQuestion =>
        ({ ...base(qid, 1, why, extra), kind: 'sci-match', left, right, answer: right.map((_, i) => i) }),
      /** Cards in their right order; the engine shuffles them. */
      order: (qid: string, prompt: string, cards: string[], why: string, extra?: Extra): ScienceQuestion =>
        ({ ...base(qid, 2, why, extra), kind: 'sci-order', prompt, cards, answer: cards.map((_, i) => i) }),
      /** Names on the drawing: with a bank (rung 2) or written (rung 3, `bank` null). */
      label: (qid: string, zones: string[], bank: string[] | null, why: string, extra?: Extra): ScienceQuestion =>
        ({ ...base(qid, bank ? 2 : 3, why, extra), kind: 'sci-label', zones, bank, answer: zones.map((z) => terms.find((t) => t.zone === z)!.name) }),
      /** A sentence with «___»: chosen from `options` (rung 2) or written (rung 3, `options` null). */
      complete: (qid: string, sentence: string, answer: string, options: string[] | null, why: string, extra: Extra & { alts?: string[] } = {}): ScienceQuestion => {
        const { alts = [], ...rest } = extra
        return { ...base(qid, options ? 2 : 3, why, rest), kind: 'sci-complete', sentence, options, answer, alts }
      },
    }
  }
}
