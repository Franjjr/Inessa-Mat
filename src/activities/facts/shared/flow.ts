/* Shared answer flow for the facts views and minigames.
   - useAnswerFlow: one written answer per exercise (FactView, MissingFactorView, FactFamily blanks use slots).
   - useSlotFlow: a sequence of written answers (skip counting, doubling chains, fact-family blanks).
   Both keep the same rules: a correct answer finishes the exercise; a wrong one gives a gentle engine clue and one
   more try; after MAX_TRIES wrong tries the answer is shown and the exercise finishes (or, with copyOnReveal, the child
   first writes the shown answer: the 'copy' phase, still graded as wrong). Every finish calls
   onAnswered exactly once with the outcome (check, ms, input mode, hints used, recognition fixes).
   The app grades what the child meant to write: before grading a handwritten answer it asks "He leído 47. ¿Es lo
   que has escrito?" when one digit read as one of its alternatives would make it right (and now and then about a
   doubtful read that changes nothing, so the question never gives the answer away). After a wrong try what she wrote
   stays on screen with "Has escrito 47", and «No, yo he escrito otra cosa» takes the try back: once per exercise, only
   when a misread is believable, and the next answer must fix that one digit (otherwise the try counts again). */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { haptics, sfx } from '@/audio'
import { celebrate } from '@/fx'
import { useInkLearning, useInputMode } from '@/ink'
import { useInkStore } from '@/ink/hooks'
import { askMisread, inkReadingOf, readDigitsOf, readsOnScreen } from '@/ink/questions'
import { leaveInkReading } from '@/ink/readLog'
import { TABLE_METHODS, check, hintsFor } from '@/engine'
import type { Answer, CheckResult, Exercise, ExerciseOutcome, Hint, InputMode, TableMethod } from '@/types'
import { useActivityHost } from '../../host'
import { MASK_CONFIDENCE, misreadToAsk, oneDigitSwaps } from '../../shared/recognition'

export const MAX_TRIES = 2
export const now = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now())
export const isHandwritten = (m: InputMode): boolean => m === 'pen' || m === 'touch'

export interface FlowOptions {
  exercise: Exercise
  onAnswered: (outcome: ExerciseOutcome) => void
  /** Show the first hint straight away (guided mode). It counts as a hint used, when hints are on. */
  guided?: boolean
  /** Offer the "Pista" button (default true). */
  allowHints?: boolean
  /** The child's favourite trick: the first hint names it when it applies to the fact, and the attempt records it. */
  tableMethod?: TableMethod | null
  /** After the last wrong try, ask the child to write the shown answer before finishing (useAnswerFlow only). */
  copyOnReveal?: boolean
  /** The clue after a wrong try is shown to the child and names the trick: it counts as a hint used, so a right answer
   *  after it is not taken as known by heart (useAnswerFlow only). */
  clueCountsAsHint?: boolean
}

/** The trick used on this fact (the favourite, when it applies to a multiplication fact), for the attempt log. */
export function trickUsed(exercise: Exercise, tableMethod?: TableMethod | null): TableMethod | undefined {
  if (!tableMethod || exercise.kind !== 'fact-mul') return undefined
  const trick = TABLE_METHODS.find((t) => t.id === tableMethod)
  return trick && trick.applies(exercise.a, exercise.b) ? tableMethod : undefined
}

/** Shared bookkeeping: hint escalation, learning store and the single final outcome. */
function useCore({ exercise, onAnswered, guided = false, allowHints = true, tableMethod }: FlowOptions) {
  const host = useActivityHost()
  const { mode } = useInputMode()
  const learning = useInkLearning()
  const store = useInkStore()
  /** This flow, as the owner of the questions it asks: they go when it moves on to another exercise or unmounts. */
  const owner = useRef({}).current
  useEffect(() => () => store.closeQuestion(owner), [exercise, store, owner])
  /** The child said the app misread her writing: a right answer after it is a recognition slip. */
  const misread = useRef(false)
  const hints: Hint[] = useMemo(() => hintsFor(exercise, undefined, { tableMethod }), [exercise, tableMethod])
  // A guided exercise with hints on starts with its first hint on screen: that hint is already used, so a quick right
  // answer under it is not taken as known by heart. Without hints nothing is shown.
  const guidedHint = guided && allowHints && hints.length > 0
  const [hintsShown, setHintsShown] = useState(guidedHint ? 1 : 0)
  const hintsUsed = useRef(guidedHint ? 1 : 0)
  const fixes = useRef(0)
  /** Wrong tries that were followed by another try (the outcome's retries). */
  const retried = useRef(0)
  const startedAt = useRef(now())
  const done = useRef(false)
  const modeRef = useRef<InputMode>(mode)
  modeRef.current = mode
  const answeredRef = useRef(onAnswered)
  answeredRef.current = onAnswered

  const shownRef = useRef(hintsShown)
  const askHint = useCallback(() => {
    if (!allowHints || done.current || shownRef.current >= hints.length) return
    shownRef.current += 1
    hintsUsed.current += 1
    setHintsShown(shownRef.current)
  }, [allowHints, hints.length])

  /** A wrong try that still leaves a second one: forget the pending recognitions, keep the count. */
  const retry = useCallback(() => {
    retried.current += 1
    fixes.current += learning.recognitionFixes()
    learning.discard()
    sfx.play('wrong')
    haptics.error()
  }, [learning])

  /** The last wrong try before the copy step: same sound, recognitions kept in the count, but no retry counted. */
  const miss = useCallback(() => {
    fixes.current += learning.recognitionFixes()
    learning.discard()
    sfx.play('wrong')
    haptics.error()
  }, [learning])

  /** Final outcome: happens once per exercise. endedAt: when the answer was given (a copy step after it does not count
   *  in the time); quiet: no sound (the wrong one already played). */
  const settle = useCallback((given: CheckResult, opts: { endedAt?: number; quiet?: boolean; revealed?: boolean; answer?: Answer } = {}) => {
    if (done.current) return
    done.current = true
    const res: CheckResult = given.correct && misread.current ? { ...given, errorType: 'recognition' } : given
    if (!res.correct && opts.answer) {
      // What the app read from her ink, for the grown-ups' review of the answers marked wrong.
      const answer = opts.answer
      const oneDigitFix = readsOnScreen(store).some(({ read }) => read.alternatives.some((alt) =>
        oneDigitSwaps(answer, read.digit, alt).some((a) => check(exercise, a).correct)))
      const reading = inkReadingOf(store, {
        kind: exercise.kind, given: res.given, recognitionFixes: fixes.current + learning.recognitionFixes(), oneDigitFix,
      })
      if (reading) leaveInkReading(reading)
    }
    const m = modeRef.current
    const trick = trickUsed(exercise, tableMethod)
    const total = fixes.current + learning.recognitionFixes()
    if (res.correct) {
      if (isHandwritten(m)) learning.confirm()
      sfx.play('correct')
      haptics.success()
      celebrate('small')
    } else {
      learning.discard()
      if (!opts.quiet) {
        sfx.play('wrong')
        haptics.error()
      }
    }
    answeredRef.current({
      check: res,
      ms: Math.round((opts.endedAt ?? now()) - startedAt.current),
      inputMode: m,
      hintsUsed: hintsUsed.current,
      recognitionFixes: total,
      ...(retried.current ? { retries: retried.current } : {}),
      ...(trick ? { method: trick } : {}),
      ...(opts.revealed ? { revealed: true } : {}),
    })
  }, [learning, store, exercise, tableMethod])

  /**
   * Before grading a handwritten answer: true when a question about a possibly misread digit was opened (nothing is
   * graded; «Sí» calls regrade, «No» erases that digit). isRight says whether an answer would be right.
   */
  const askAboutReads = useCallback((answer: Answer, correct: boolean, isRight: (a: Answer) => boolean, regrade: () => void): boolean => {
    if (!store.canAsk()) return false
    const ask = misreadToAsk(answer, correct, readDigitsOf(store), isRight, store.random)
    if (!ask) return false
    askMisread(store, {
      shown: answer.type === 'number' && answer.value != null ? String(answer.value) : '?',
      key: ask.key,
      owner,
      ...(ask.alt != null ? { alt: ask.alt } : {}),
      onYes: regrade,
      onNo: () => { misread.current = true },
    })
    return true
  }, [store, owner])

  /** «No, yo he escrito otra cosa»: the last wrong try is taken back (the app misread it). */
  const unretry = useCallback(() => {
    retried.current = Math.max(0, retried.current - 1)
    misread.current = true
  }, [])

  /** After a dispute she wrote another answer, not a fix of the digit in dispute: the try taken back counts again. */
  const reretry = useCallback(() => {
    retried.current += 1
    misread.current = false
  }, [])

  /**
   * «No, yo he escrito otra cosa» is believable for this wrong answer: it was handwritten, she has not just said «Sí»
   * to what was read, and either a read was doubtful or the number has as many digits as the right one and one
   * digit read as one of its alternatives would make it right. A «5» for 42 is no misread.
   */
  const disputable = useCallback((answer: Answer, res: CheckResult): boolean => {
    const reads = readDigitsOf(store)
    if (!reads.length) return false
    const doubtful = store.liveReads().some(({ read }) => !read.confirmed && !read.carry && read.doubtful)
      || reads.some((r) => r.confidence < MASK_CONFIDENCE)
    if (doubtful) return true
    if (res.given.length !== res.expected.length) return false
    return reads.some((r) => r.alternatives.some((alt) => oneDigitSwaps(answer, r.digit, alt).some((a) => check(exercise, a).correct)))
  }, [store, exercise])

  const text = useCallback((s: string | undefined, fallback: string) => host.t(s ?? fallback), [host])

  return {
    /** True (and the "¿Has escrito…?" prompt opens) while a digit is still in doubt: the answer is not graded. */
    held: () => store.requestConfirm(owner),
    hints,
    hintsShown,
    hintsUsed: hintsUsed.current,
    canHint: allowHints && hintsShown < hints.length && !done.current,
    askHint,
    retry,
    miss,
    /** A hint the child saw without asking (the clue after a wrong try). */
    countHint: () => { hintsUsed.current += 1 },
    settle,
    askAboutReads,
    unretry,
    reretry,
    disputable,
    text,
    isDone: () => done.current,
    mode,
  }
}

/** 'copy': the answer is shown after the last wrong try and the child writes it (copyOnReveal). */
export type FlowPhase = 'asking' | 'retry' | 'copy' | 'done'

export interface AnswerFlow {
  hints: Hint[]
  hintsShown: number
  hintsUsed: number
  canHint: boolean
  askHint: () => void
  phase: FlowPhase
  /** Child-facing message for the last try (clue, praise or the revealed answer). */
  clue: string | null
  /** Result of the last submitted answer. */
  last: CheckResult | null
  /** Changes after each wrong try: pass it as the input's `clearKey`, so what she wrote stays until she writes again. */
  attemptKey: number
  submit: (answer: Answer) => void
  mode: InputMode
  /** After a wrong try of a handwritten answer: she says the app read something else (the try is taken back). */
  canDispute: boolean
  dispute: () => void
}

/** The message after a wrong try starts with what was read: «Has escrito 47.». */
export function wroteText(given: string): string {
  return given ? `Has escrito ${given}.` : ''
}

/** The revealed answer next to hers: «Tú: 47 · Solución: 42.». */
export function revealText(given: string, expected: string): string {
  return given ? `Tú: ${given} · Solución: ${expected}. ¡Seguimos!` : `Solución: ${expected}. ¡Seguimos!`
}

/** `after` is `before` with exactly one digit changed (the fix of a misread digit). */
export function fixesOneDigit(before: string, after: string): boolean {
  if (before.length !== after.length) return false
  let diff = 0
  for (let i = 0; i < before.length; i++) if (before[i] !== after[i]) diff++
  return diff === 1
}

const withWrote = (given: string, clue: string) => [wroteText(given), clue].filter(Boolean).join(' ')

export function useAnswerFlow(opts: FlowOptions): AnswerFlow {
  const core = useCore(opts)
  const { exercise } = opts
  const tries = useRef(0)
  const [phase, setPhase] = useState<FlowPhase>('asking')
  const [clue, setClue] = useState<string | null>(null)
  const [last, setLast] = useState<CheckResult | null>(null)
  const [attemptKey, setAttemptKey] = useState(0)
  const [canDispute, setCanDispute] = useState(false)
  /** «No, yo he escrito otra cosa» is offered once per exercise. */
  const disputed = useRef(false)
  /** The answer in dispute: the next one must fix one digit of it (picked or rewritten), or the try counts again. */
  const inDispute = useRef<string | null>(null)
  /** The copy step: the graded (wrong) result, when it was given, and the misses while copying. */
  const copy = useRef<{ res: CheckResult; at: number; misses: number; answer: Answer } | null>(null)

  /** What was read on the last wrong try. */
  const lastGiven = useRef('')
  const submitRef = useRef<(answer: Answer) => void>(() => {})
  const submit = (answer: Answer) => {
    if (core.isDone() || core.held()) return
    const res = check(exercise, answer)
    setCanDispute(false)
    if (copy.current) {
      const c = copy.current
      // Copied right, or two misses (a hard-to-read digit must not trap the child): the exercise ends, graded wrong.
      if (res.correct || ++c.misses >= MAX_TRIES) {
        setPhase('done')
        setClue(res.correct ? `¡Eso es, ${res.expected}! ¡Seguimos!` : revealText(c.res.given, res.expected))
        core.settle(c.res, { endedAt: c.at, quiet: res.correct, revealed: true, answer: c.answer })
        return
      }
      setClue(`Es ${res.expected}. Escríbelo igual que está.`)
      setAttemptKey((k) => k + 1)
      core.miss()
      return
    }
    // A handwritten digit that may be misread: she says what she wrote before anything is graded.
    if (core.askAboutReads(answer, res.correct, (a) => check(exercise, a).correct, () => submitRef.current(answer))) return
    if (inDispute.current != null) {
      const before = inDispute.current
      inDispute.current = null
      if (!fixesOneDigit(before, res.given)) {
        // Not the digit in dispute: another answer. The try that was taken back counts again.
        tries.current += 1
        core.reretry()
      }
    }
    setLast(res)
    if (res.correct) {
      setPhase('done')
      setClue(core.text(res.feedback, '¡Lo has clavado!'))
      core.settle(res)
      return
    }
    tries.current += 1
    if (tries.current >= MAX_TRIES && opts.copyOnReveal) {
      copy.current = { res, at: now(), misses: 0, answer }
      setPhase('copy')
      setClue(`${withWrote(res.given, '')} Es ${res.expected}. ¡Escríbelo tú!`.trim())
      setAttemptKey((k) => k + 1)
      core.miss()
      return
    }
    if (tries.current >= MAX_TRIES) {
      setPhase('done')
      setClue(revealText(res.given, res.expected))
      core.settle(res, { answer })
      return
    }
    setPhase('retry')
    setClue(withWrote(res.given, core.text(res.feedback, 'Todavía no. Piénsalo otra vez.')))
    if (opts.clueCountsAsHint) core.countHint()
    setAttemptKey((k) => k + 1)
    setCanDispute(!disputed.current && core.disputable(answer, res))
    lastGiven.current = res.given
    core.retry()
  }
  submitRef.current = submit

  const dispute = () => {
    if (phase !== 'retry' || core.isDone() || disputed.current || !canDispute) return
    // The app misread her: the try does not count. She fixes the digit (tap it) or writes it again. Once per exercise.
    disputed.current = true
    inDispute.current = lastGiven.current
    tries.current = Math.max(0, tries.current - 1)
    core.unretry()
    setCanDispute(false)
    setPhase('asking')
    setClue('Vale. Toca la cifra que he leído mal y elige la buena, o escribe el número otra vez.')
  }

  return {
    hints: core.hints,
    hintsShown: core.hintsShown,
    hintsUsed: core.hintsUsed,
    canHint: core.canHint,
    askHint: core.askHint,
    phase,
    clue,
    last,
    attemptKey,
    submit,
    mode: core.mode,
    canDispute,
    dispute,
  }
}

export interface SlotOptions extends FlowOptions {
  /** The expected value of each written slot, in order. */
  expected: number[]
  /** Builds the engine answer from the value of every slot (null = never written). */
  makeAnswer: (values: (number | null)[]) => Answer
  /** Gentle clue for a wrong value in slot i (child-facing text, already in Spanish). */
  clueFor?: (slot: number) => string
}

export interface SlotView {
  /** Index of the slot the child should write now (-1 when finished). */
  current: number
  /** Accepted values (or revealed ones) per slot. */
  values: (number | null)[]
  /** True for slots whose answer was shown after too many wrong tries. */
  revealed: boolean[]
  /** True for slots already finished. */
  closed: boolean[]
  phase: FlowPhase
  clue: string | null
  last: CheckResult | null
  attemptKey: number
  hints: Hint[]
  hintsShown: number
  hintsUsed: number
  canHint: boolean
  askHint: () => void
  submit: (value: number | null) => void
  mode: InputMode
}

interface SlotState {
  current: number
  values: (number | null)[]
  revealed: boolean[]
  closed: boolean[]
  tries: number
  phase: FlowPhase
  clue: string | null
  last: CheckResult | null
  attemptKey: number
}

export function useSlotFlow(opts: SlotOptions): SlotView {
  const core = useCore(opts)
  const { expected, makeAnswer, clueFor, exercise } = opts
  const n = expected.length
  const firstOpen = (closed: boolean[], from: number): number => {
    for (let k = 0; k < n; k++) {
      const j = (from + k) % n
      if (!closed[j]) return j
    }
    return -1
  }
  const [state, setState] = useState<SlotState>(() => ({
    current: n > 0 ? 0 : -1,
    values: Array(n).fill(null),
    revealed: Array(n).fill(false),
    closed: Array(n).fill(false),
    tries: 0,
    phase: 'asking',
    clue: null,
    last: null,
    attemptKey: 0,
  }))
  const s = useRef(state)
  s.current = state

  const commit = (next: SlotState) => {
    s.current = next
    setState(next)
  }

  const submitRef = useRef<(value: number | null) => void>(() => {})
  const submit = (value: number | null) => {
    const cur = s.current
    if (core.isDone() || value === null || cur.current < 0 || core.held()) return
    const i = cur.current
    const single: Answer = { type: 'number', value }
    const isRight = (a: Answer) => a.type === 'number' && a.value === expected[i]
    if (core.askAboutReads(single, value === expected[i], isRight, () => submitRef.current(value))) return
    const values = [...cur.values]
    const closed = [...cur.closed]
    const revealed = [...cur.revealed]
    if (value === expected[i]) {
      values[i] = value
      closed[i] = true
      const nextOpen = firstOpen(closed, i + 1)
      if (nextOpen < 0) {
        const res = check(exercise, makeAnswer(values))
        core.settle(res)
        commit({ ...cur, values, closed, current: -1, tries: 0, phase: 'done', clue: core.text(res.feedback, '¡Lo has clavado!'), last: res })
        return
      }
      commit({ ...cur, values, closed, current: nextOpen, tries: 0, clue: null, attemptKey: cur.attemptKey + 1 })
      return
    }
    const tries = cur.tries + 1
    if (tries >= MAX_TRIES) {
      values[i] = value
      revealed[i] = true
      closed[i] = true
      const nextOpen = firstOpen(closed, i + 1)
      if (nextOpen < 0) {
        const res = check(exercise, makeAnswer(values))
        core.settle(res)
        commit({ ...cur, values, closed, revealed, current: -1, tries: 0, phase: 'done', clue: `Era ${expected[i]}. ¡Seguimos!`, last: res })
        return
      }
      commit({ ...cur, values, closed, revealed, current: nextOpen, tries: 0, clue: `Era ${expected[i]}. ¡Seguimos!`, attemptKey: cur.attemptKey + 1 })
      return
    }
    core.retry()
    commit({
      ...cur,
      tries,
      phase: 'retry',
      clue: withWrote(String(value), clueFor ? clueFor(i) : 'Todavía no. Piénsalo otra vez.'),
      attemptKey: cur.attemptKey + 1,
    })
  }
  submitRef.current = submit

  return {
    current: state.current,
    values: state.values,
    revealed: state.revealed,
    closed: state.closed,
    phase: state.phase,
    clue: state.clue,
    last: state.last,
    attemptKey: state.attemptKey,
    hints: core.hints,
    hintsShown: core.hintsShown,
    hintsUsed: core.hintsUsed,
    canHint: core.canHint,
    askHint: core.askHint,
    submit,
    mode: core.mode,
  }
}
