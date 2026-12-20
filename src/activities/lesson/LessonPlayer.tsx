/* Animated lesson player: Lumi explains a short sequence of steps, each step drawn by a visual of
   ./visuals (or by an exercise the child must solve). Tap or keyboard to move on; voice reads each step aloud. */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { MotionConfig, motion } from 'motion/react'
import clsx from 'clsx'
import { Character } from '@/art'
import { sfx, speech } from '@/audio'
import { parseMixed, plainMixed, sayMixed, type SpanishVoice } from '@/audio/sayMixed'
import type { LessonDef, LessonStep, TableMethod } from '@/types'
import { BackButton, Button } from '@/ui'
import { useActivityHost } from '../host'
import { LESSON_VISUALS } from './visuals'
import { noBreakGroups } from './visuals/format'
import { SafeVisual } from './SafeVisual'
import TrySlot from './TrySlot'
import { FitInBoard } from './FitInBoard'
import ChoiceSlot from './ChoiceSlot'
import { computeRuns, isAnswerStep, keyAction, stageCharacter, voiceFor } from './navigation'
import { usePortrait, useReducedMotionFlag } from './useLessonMedia'
import styles from './LessonPlayer.module.css'

/** Speaks a line of the lesson: the English marked with «*…*» through sayMixed, the rest as Lumi (or the speaker) says it. */
function speakLine(line: string, voice: SpanishVoice) {
  const parts = parseMixed(line)
  return parts ? sayMixed(parts, { spanish: voice, interrupt: true }) : speech.say(line, { voice, interrupt: true })
}

/** Which favourite a choose step saves: the subtraction method unless the step says otherwise. */
function preferenceOf(step: LessonStep | undefined): 'subMethod' | 'divMethod' | 'tableMethod' {
  return step?.preference ?? 'subMethod'
}

/** Whether the voice is still talking (the stubbed speech of the tests may not know). */
/** «6 + 3 = 9» never breaks between lines in the bubble: the spaces around a sign between numbers become no-break
    spaces. Only the bubble: the voice reads the text as it is. */
export function noBreakSigns(text: string): string {
  return text.replace(/(\d) ([×−+=:÷<>]) (?=\d)/g, '$1\u00A0$2\u00A0')
}

/** What «Siguiente» says when tapped before the try is settled: the exercise is above, and «No lo sé» is always there. */
export const TRY_FIRST = 'Primero haz el ejercicio de arriba y toca «Comprobar». Si no lo sabes, toca «No lo sé».'
/** What «Siguiente» says when tapped before an option is chosen. */
export const CHOOSE_FIRST = 'Primero elige una de las opciones de arriba.'

const stillSpeaking = () => (typeof speech.speaking === 'function' ? speech.speaking() : false)

export interface LessonPlayerProps {
  lesson: LessonDef
  startAt?: number
  onStep?: (step: number) => void
  onDone: () => void
  onExit?: () => void
}

/** Shows the lesson. Keeps the step index only; visuals and exercises are derived from the lesson. */
export default function LessonPlayer(props: LessonPlayerProps) {
  return (
    <MotionConfig reducedMotion="user">
      {/* Keyed by the lesson: another lesson starts at its first step, with no outcome nor grown try of the previous one. */}
      <Player key={props.lesson.id} {...props} />
    </MotionConfig>
  )
}

function Player({ lesson, onDone, onExit, startAt = 0, onStep }: LessonPlayerProps) {
  const host = useActivityHost()
  const reduced = useReducedMotionFlag()
  const portrait = usePortrait()
  const steps = lesson.steps
  const total = steps.length
  const runs = useMemo(() => computeRuns(steps), [steps])
  const [index, setIndex] = useState(startAt)
  /** How each try step was settled: true when solved, false when given up. Going back keeps that outcome. */
  const [settled, setSettled] = useState<ReadonlyMap<number, boolean>>(() => new Map())
  /** The answer a given-up try showed (its solution's answer), so that going back to that step shows it again. */
  const [shownAnswers, setShownAnswers] = useState<ReadonlyMap<number, string>>(() => new Map())
  const current = Math.min(Math.max(index, 0), Math.max(total - 1, 0))
  useEffect(() => { onStep?.(current) }, [current, onStep])
  const step = steps[current]
  const run = runs[current]
  const isTry = !!step && step.interaction === 'try' && !!step.trySelector
  const outcome = settled.get(current)
  /** A "choose" step: the child picks one option (saved through the host) before going on. */
  const isChoose = !!step && step.interaction === 'choose' && !!step.choices?.length
  const [picks, setPicks] = useState<ReadonlyMap<number, string>>(() => new Map())
  /** The step whose try did not fit the board at its smallest scale: from then on the lesson grows to hold it. */
  const [overflowAt, setOverflowAt] = useState<number | null>(null)
  const growing = isTry && overflowAt === current
  const canContinue = total === 0 || (!isTry && !isChoose) || outcome !== undefined
  /** «Siguiente» tapped before the try is settled (or nothing chosen): the step where it happened. The button is never
      silent: it says what is missing, in place of the progress dots, until the step is settled or left. */
  const [nudgeAt, setNudgeAt] = useState<number | null>(null)
  const nudging = nudgeAt === current && !canContinue
  const isLast = current >= total - 1
  const speaker = step?.speaker
  const voice = voiceFor(speaker)
  const text = step ? host.t(step.text) : ''
  const stageId = stageCharacter(speaker)
  const Visual = step && !isAnswerStep(step) ? LESSON_VISUALS[step.visual] : undefined

  /** The voice is reading (one button toggles «Escuchar» and «Parar»). */
  const [speaking, setSpeaking] = useState(false)
  const speak = useCallback((line: string) => {
    setSpeaking(true)
    void Promise.resolve(speakLine(line, voice)).finally(() => setSpeaking(stillSpeaking()))
  }, [voice])
  const stopSpeaking = useCallback(() => {
    speech.stop()
    setSpeaking(false)
  }, [])
  // While the voice reads, check now and then whether it has finished (a line cut by another one resolves late).
  useEffect(() => {
    if (!speaking || typeof speech.speaking !== 'function') return
    const id = setInterval(() => { if (!speech.speaking()) setSpeaking(false) }, 400)
    return () => clearInterval(id)
  }, [speaking])

  // Voice: read each step aloud when it appears (the speech module ignores the call when voice is off). The voice says
  // `say` when the step has one (numbers and signs as words), the bubble shows `text`.
  useEffect(() => {
    if (!step || !host.prefs.voice) return
    speak(host.t(step.say ?? step.text))
    // Only the step itself should trigger speech; host and voice are stable for a lesson.
  }, [current])

  useEffect(() => () => speech.stop(), [])

  const goTo = useCallback((i: number) => {
    setIndex(Math.min(Math.max(i, 0), Math.max(total - 1, 0)))
  }, [total])

  const next = useCallback(() => {
    if (!canContinue) {
      setNudgeAt(current)
      sfx.play('tap')
      return
    }
    setNudgeAt(null)
    if (isLast) {
      onDone()
      return
    }
    sfx.play('page')
    goTo(current + 1)
  }, [canContinue, isLast, onDone, current, goTo])

  const back = useCallback(() => {
    if (current <= 0) return
    sfx.play('tap')
    goTo(current - 1)
  }, [current, goTo])

  // A try step is settled when solved or given up after the last allowed miss: the lesson then goes on.
  const settle = useCallback((solvedNow: boolean, shown?: string | null) => {
    setSettled((prev) => (prev.has(current) ? prev : new Map(prev).set(current, solvedNow)))
    if (typeof shown === 'string') setShownAnswers((prev) => (prev.has(current) ? prev : new Map(prev).set(current, shown)))
  }, [current])

  const onTryOverflow = useCallback(() => setOverflowAt(current), [current])

  // Choosing settles the step at once. Only a favourite trick of the tables is saved: a subtraction or division method
  // picked in a lesson is NOT saved for every later exercise (the method is the school's, set by the grown-ups).
  const pick = useCallback((value: string) => {
    setPicks((prev) => new Map(prev).set(current, value))
    const preference = preferenceOf(lesson.steps[current])
    if (preference === 'tableMethod') host.setPreference?.(preference, value as TableMethod)
    setSettled((prev) => (prev.has(current) ? prev : new Map(prev).set(current, true)))
  }, [current, host, lesson.steps])

  // Keyboard: arrows and Page keys move, Escape exits, Enter continues when nothing else has focus.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target instanceof HTMLElement ? e.target : null
      const action = keyAction({
        key: e.key,
        editable: !!target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)),
        interactive: !!target && !!target.closest('button, a[href], [role="button"], [role="slider"], [role="textbox"], [tabindex]:not([tabindex="-1"]), canvas'),
        modified: e.ctrlKey || e.metaKey || e.altKey,
        onBody: !target || target === document.body,
      })
      if (!action) return
      if (action === 'exit') {
        if (onExit) {
          e.preventDefault()
          onExit()
        }
        return
      }
      e.preventDefault()
      if (action === 'next') next()
      else back()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, back, onExit])

  if (total === 0) {
    return (
      <main className={styles.player}>
        <div className={styles.empty}>
          <Button onClick={onDone}>Continuar</Button>
        </div>
      </main>
    )
  }

  const pose = isTry && outcome === true ? 'cheer' : 'talk'
  // Portrait: Lumi and the bubble go above the board, so Lumi is smaller there and the board keeps its room.
  const avatarSize = portrait ? 110 : 200

  return (
    <main className={clsx(styles.player, growing && styles.playerGrow)} aria-label={host.t(lesson.title)}>
      <header className={styles.top}>
        {onExit ? (
          <BackButton variant="exit" onClick={onExit} aria-label="Salir de la lección" />
        ) : (
          <span />
        )}
        <h1 className={styles.title}>{host.t(lesson.title)}</h1>
        {host.prefs.voice ? (
          speaking ? (
            <Button variant="secondary" size="sm" onClick={stopSpeaking} aria-label="Parar la voz">
              ⏹ Parar
            </Button>
          ) : (
            <Button variant="secondary" size="sm" onClick={() => speak(step ? host.t(step.say ?? step.text) : text)} aria-label="Escuchar otra vez">
              🔊 Escuchar
            </Button>
          )
        ) : (
          <span />
        )}
      </header>

      <div className={styles.stage}>
        <div className={clsx(styles.board, growing && styles.boardGrow)}>
          {run && (
            <motion.div
              key={`run-${run.start}-${isTry ? 'try' : 'show'}`}
              className={styles.frame}
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: reduced ? 0 : 0.3 }}
            >
              {isTry && step.trySelector ? (
                <SafeVisual>
                  <TrySlot key={current} selector={step.trySelector} seedKey={`${lesson.id}:${current}`} settled={outcome} givenUpAnswer={shownAnswers.get(current)} onSettled={settle} method={step.method} divMethod={step.divMethod} tableMethod={step.tableMethod} allowHints={step.hints !== false} grown={growing} onOverflow={onTryOverflow} />
                </SafeVisual>
              ) : isChoose && step.choices ? (
                <SafeVisual>
                  <FitInBoard>
                    <ChoiceSlot choices={step.choices.map((c) => ({ label: c.label, value: c.value }))} picked={picks.get(current)} onPick={pick} saved={preferenceOf(step) === 'tableMethod'} />
                  </FitInBoard>
                </SafeVisual>
              ) : Visual ? (
                <SafeVisual>
                  {/* Shrunk to fit the board, which hides overflow: a tall drawing is never cut. */}
                  <FitInBoard>
                    <Visual params={step.params ?? {}} phase={run.phase} runLength={run.length} reduced={reduced} />
                  </FitInBoard>
                </SafeVisual>
              ) : null}
            </motion.div>
          )}
        </div>

        <aside className={clsx(styles.speaker, portrait && styles.speakerPortrait)}>
          <div className={styles.avatar}>
            <Character id={stageId} pose={pose} size={avatarSize} animated={!reduced} />
          </div>
          <div className={styles.bubble} aria-live="polite">
            <p className={styles.text} key={current} data-testid="lesson-text">{noBreakSigns(noBreakGroups(plainMixed(text)))}</p>
          </div>
        </aside>
      </div>

      <footer className={styles.controls}>
        <Button variant="secondary" onClick={back} disabled={current === 0}>
          ‹ Atrás
        </Button>
        {nudging ? (
          <p key={`falta-${current}`} className={styles.nudge} role="status" data-falta="">
            {isChoose && !isTry ? CHOOSE_FIRST : TRY_FIRST}
          </p>
        ) : (
          <div className={styles.progress} role="progressbar" aria-label={`Paso ${current + 1} de ${total}`} aria-valuemin={1} aria-valuemax={total} aria-valuenow={current + 1}>
            {steps.map((_, i) => (
              <span key={i} aria-hidden className={clsx(styles.dot, i === current && styles.dotActive, i < current && styles.dotDone)} />
            ))}
          </div>
        )}
        {/* A try given up shows its solution: the lesson goes on with «Seguir», not with «¡Lo he entendido!». */}
        {/* Never a dead button: before the try is settled a tap says what is missing (aria-disabled, not disabled). */}
        <Button
          variant={isLast && !(isTry && outcome === false) ? 'gold' : 'primary'} onClick={next}
          aria-disabled={!canContinue || undefined} className={clsx(!canContinue && styles.waiting)}
        >
          {isLast ? (isTry && outcome === false ? 'Seguir' : '¡Lo he entendido!') : 'Siguiente ›'}
        </Button>
      </footer>
    </main>
  )
}
