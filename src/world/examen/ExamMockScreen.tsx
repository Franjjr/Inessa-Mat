/* Examen de prueba de un examen del cole (route /play/examen/:examId/prueba): todos los temas del examen mezclados, sin
   pistas, sin corrección y sin reloj; «No lo sé» cuenta como fallo. Si todos los temas son tablas de multiplicar, son 20
   multiplicaciones de esas tablas con la respuesta escrita; si no, 10-12 preguntas repartidas entre las destrezas de los
   temas. Al terminar: la nota sobre 10, las estrellas (una vez al día por examen) y los fallos con su respuesta correcta.
   Se repite sin límite: «Otro examen» monta otra sesión (key por ronda) con preguntas distintas. Con un 9 o más dos veces,
   «¡Preparada para el examen!» (banderas que se suman con OR entre dispositivos).
   La nota se guarda al pulsar «Terminar» (host.saveExam marca la sesión con `cole:<examen>`), como en Ciencias. */
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ExerciseView, useActivityHost } from '@/activities'
import { FitToScreen } from '@/activities/shared/FitToScreen'
import { ListenButton } from '@/activities/shared/ListenButton'
import { StarIcon } from '@/art'
import { templateContext } from '@/content'
import type { SyllabusTopic } from '@/content/syllabus'
import { updateProgress, useProgress } from '@/data'
import { createRng, EXAM_EXCELLENT, examMark, examStars, markText } from '@/engine'
import { solutionFor } from '@/engine/solution'
import { statementFor } from '@/engine/statement'
import { useInputMode } from '@/ink'
import { Button, Screen, Spinner } from '@/ui'
import type { ChildProfile, ExerciseOutcome, Exercise, SchoolExam } from '@/types'
import { GameHostProvider } from '@/world/host/GameHost'
import { childText } from '@/world/rewards/childText'
import {
  buildSchoolExam, cheerFor, examRewardKeyOf, examSessionTag, examTables, excellentCount, freshSeed, readinessFlags, readinessText,
} from './logic'
import { ExamGone, ExamHeader, useSchoolExam } from './shared'
import s from '../session/session.module.css'
import x from './examen.module.css'

export default function ExamMockScreen() {
  const navigate = useNavigate()
  const { child, loading, exam, topics } = useSchoolExam()
  const [round, setRound] = useState(0)
  const [lastIds, setLastIds] = useState<ReadonlySet<string>>(new Set())
  if (loading || !child) return <Spinner />
  if (!exam || topics.length === 0) return <ExamGone onBack={() => navigate(exam ? `/play/examen/${exam.id}` : '/play')} />
  const again = (ids: string[]) => {
    setLastIds(new Set(ids))
    setRound((r) => r + 1)
  }
  return (
    <GameHostProvider key={round} activity="examen-cole" subject={exam.subject}>
      <MockRunner child={child} exam={exam} topics={topics} avoid={lastIds} onBack={() => navigate(`/play/examen/${exam.id}`)} onAgain={again} />
    </GameHostProvider>
  )
}

/** One answer of the exam: what was asked, what the child gave, and whether it was right. */
interface Answered { correct: boolean; given: string; dontKnow: boolean }

interface Finished { mark: number; stars: number; already: boolean; saved: boolean; excellent: number }

/** A failed question as the end screen lists it: the question and its right answer. The statement of some Lengua kinds
    leaves out the word, which is on the card («Falta una letra. Completa la palabra.», «¿Es un sustantivo concreto o
    abstracto?»): here the card is gone, so the word goes into the line («Completa la palabra «_ielo».» Es cielo.). */
export function mistakeLines(exs: readonly Exercise[], answers: readonly Answered[], ctx?: ReturnType<typeof templateContext>): { question: string; given: string | null; answer: string }[] {
  return exs.flatMap((ex, i) => {
    const a = answers[i]
    if (!a || a.correct) return []
    let answer: string
    try { answer = solutionFor(ex).answer } catch { answer = '' }
    let question = statementFor(ex, ctx)
    if (ex.kind === 'lng-missing-letter') {
      question = `Completa la palabra «${ex.shown}».`
      answer = ex.word
    } else if (ex.kind === 'lng-classify') {
      question = `«${ex.word}»: ${question}`
    }
    return [{ question, given: a.dontKnow || !a.given ? null : a.given, answer }]
  })
}

function MockRunner({ child, exam, topics, avoid, onBack, onAgain }: {
  child: ChildProfile; exam: SchoolExam; topics: SyllabusTopic[]; avoid: ReadonlySet<string>; onBack: () => void; onAgain: (ids: string[]) => void
}) {
  const host = useActivityHost()
  const progress = useProgress(child.id)
  const [exs, setExs] = useState<Exercise[] | null>(null)
  const [index, setIndex] = useState(0)
  const [answered, setAnswered] = useState(false)
  const [finished, setFinished] = useState<Finished | null>(null)
  const [closing, setClosing] = useState(false)
  const answers = useRef<Answered[]>([])
  const { mode } = useInputMode()
  const shownAt = useRef(performance.now())
  const tables = examTables(topics)

  useEffect(() => {
    shownAt.current = performance.now()
    // A new question starts at the top, with «No lo sé» in view.
    if (window.scrollY > 0) window.scrollTo(0, 0)
  }, [index])

  useEffect(() => {
    if (exs) return
    setExs(buildSchoolExam(topics, createRng(freshSeed()), avoid))
  }, [exs, topics, avoid])

  if (!progress || !exs) return <Spinner label="Preparando el examen…" />
  if (exs.length === 0) return <ExamGone onBack={onBack}>Este examen todavía no tiene preguntas.</ExamGone>

  const total = exs.length
  const current = exs[index]
  const ctx = templateContext(child)

  const record = (check: ExerciseOutcome['check'], ms: number, inputMode: ExerciseOutcome['inputMode'], recognitionFixes?: number) => {
    if (answered || closing) return
    host.reportAttempt({ exercise: current, check, ms, inputMode, hintsUsed: 0, recognitionFixes })
    answers.current.push({ correct: check.correct, given: check.given, dontKnow: check.errorType === 'dont-know' })
    setAnswered(true)
  }
  const onAnswered = (o: ExerciseOutcome) => record(o.check, o.ms, o.inputMode, o.recognitionFixes)
  const dontKnow = () => record(
    { correct: false, given: 'No lo sé', expected: '?', errorType: 'dont-know' }, Math.round(performance.now() - shownAt.current), mode,
  )

  const next = async () => {
    if (closing) return
    if (index + 1 < total) { setAnswered(false); setIndex(index + 1); return }
    setClosing(true)
    const mark = examMark(answers.current)
    const key = examRewardKeyOf(exam.id, new Date())
    try {
      await host.saveExam?.(examSessionTag(exam.id))
    } catch (e) {
      if (import.meta.env.DEV) console.warn('[school-exam] saveExam', e)
    }
    const stars = examStars(mark)
    const already = !!progress.flags?.[key]
    const before = excellentCount(progress.flags, exam.id)
    const excellent = mark >= EXAM_EXCELLENT ? Math.min(2, before + 1) : before
    let saved = true
    try {
      await updateProgress(child.id, (p) => ({
        ...p,
        stars: p.flags?.[key] ? p.stars : p.stars + stars,
        flags: { ...p.flags, ...(stars > 0 ? { [key]: true } : {}), ...readinessFlags(p.flags, exam.id, mark) },
        updatedAt: new Date().toISOString(),
      }))
    } catch (e) {
      saved = false
      if (import.meta.env.DEV) console.warn('[school-exam] updateProgress', e)
    }
    setFinished({ mark, stars, already, saved, excellent })
  }

  const title = 'Examen de prueba'
  if (finished) {
    const earned = finished.already || !finished.saved ? 0 : finished.stars
    const mistakes = mistakeLines(exs, answers.current, ctx)
    return (
      <Screen background="var(--c-bg)" className={s.root}>
        <ExamHeader title={title} onBack={onBack} />
        <div className={s.stage}>
          <div className={`${s.card} ${s.calm}`}>
            <div className={x.result}>
              <p className={x.mark} aria-label={`Nota: ${markText(finished.mark)} sobre 10`}>
                {markText(finished.mark)}<span className={x.markOf}> / 10</span>
              </p>
              <div className={s.stars} aria-label={`${earned} ${earned === 1 ? 'estrella' : 'estrellas'}`}>
                {[0, 1, 2].map((i) => <StarIcon key={i} size={44} filled={i < earned} />)}
              </div>
              <p className={s.text}>
                {childText(child, cheerFor(finished.mark))}
                {finished.already && finished.stars > 0 && ' Ya tenías las estrellas de hoy.'}
                {!finished.saved && ' No hemos podido guardar la nota ahora; vuelve a intentarlo cuando haya conexión.'}
              </p>
              {finished.excellent >= 2
                ? <p className={x.ready} data-ready="true">{childText(child, readinessText(finished.mark, finished.excellent))}</p>
                : <p className={s.text}>{childText(child, readinessText(finished.mark, finished.excellent))}</p>}
              {mistakes.length > 0 && (
                <>
                  <h2 className={x.mistakesTitle}>Para aprender de los fallos</h2>
                  <ul className={x.mistakes} aria-label="Fallos">
                    {mistakes.map((m, i) => (
                      <li key={i} className={x.mistake}>
                        {m.question}{' '}
                        {m.given && <>Pusiste {m.given}. </>}
                        Es <strong>{m.answer}</strong>.
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
            <div className={s.actions}>
              <Button size="lg" variant="success" onClick={() => onAgain(exs.map((e) => e.id))}>Otro examen</Button>
              <Button size="lg" variant="secondary" onClick={onBack}>Ver los temas</Button>
            </div>
          </div>
        </div>
      </Screen>
    )
  }

  const label = `Pregunta ${index + 1} de ${total}`
  return (
    <Screen background="var(--c-bg)" className={s.root}>
      <ExamHeader title={title} onBack={onBack} />
      <div className={s.progressTrack} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={index + (answered ? 1 : 0)}>
        <div className={s.progressFill} style={{ width: `${Math.round(((index + (answered ? 1 : 0)) / total) * 100)}%` }} />
      </div>
      <div className={`${s.stage} ${s.stageEnd}`}>
        <div className={s.card}>
          <div className={x.top}>
            <p className={`${s.blockChip} ${x.chip}`}>{tables ? `Tablas del ${tables.join(' y del ')}` : 'Examen de prueba'} · {label}</p>
            {!answered && (
              <div className={x.topActions}>
                {/* Reading the question aloud is not a hint (as in Ciencias). A multiplication is read by the child. */}
                {!tables && <ListenButton key={index} text={statementFor(current, ctx)} />}
                <Button size="sm" disabled={closing} variant="secondary" onClick={dontKnow}>No lo sé</Button>
              </div>
            )}
          </div>
          <FitToScreen>
            <ExerciseView key={index} exercise={current} allowHints={false} showFeedback={false} examMode teach="none" onAnswered={onAnswered} />
          </FitToScreen>
        </div>
        {answered && (
          <Button size="lg" variant="success" disabled={closing} onClick={() => void next()}>{index + 1 < total ? 'Siguiente' : 'Terminar'}</Button>
        )}
      </div>
    </Screen>
  )
}
