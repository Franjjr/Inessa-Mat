/* Examen de prueba de Ciencias (route /play/ciencias/:topicId/examen): diez preguntas del tema, sin pistas, sin corrección
   y sin reloj; «No lo sé» cuenta como fallo. Al terminar el examen entero (no si se sale a mitad) muestra la nota sobre 10,
   las estrellas (una vez al día por tema), lo que toca repasar y la lleva a los Juegos; y pone la bandera `cie:<tema>:examen`.
   Salir a mitad no da estrellas ni nota. */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ExerciseView, useActivityHost } from '@/activities'
import { FitToScreen } from '@/activities/shared/FitToScreen'
import { StarIcon } from '@/art'
import { CIENCIAS_SYLLABUS } from '@/content/syllabus'
import { updateProgress, useActiveChild, useProgress } from '@/data'
import { buildScienceExam, createRng, describeSkill, examMark, examRewardKey, examStars, examToReview, scienceTopicOf } from '@/engine'
import { useInputMode } from '@/ink'
import { BackButton, Button, Screen, Spinner } from '@/ui'
import type { ExerciseOutcome, ScienceExercise, SkillKey } from '@/types'
import { GameHostProvider } from '@/world/host/GameHost'
import { childText } from '@/world/rewards/childText'
import s from '../session/session.module.css'
import x from './scienceExam.module.css'

/** The mark as the child reads it: «7» when whole, «7,5» otherwise. */
export const markText = (mark: number): string => (Number.isInteger(mark) ? String(mark) : String(mark).replace('.', ','))

/** One line of encouragement by mark; never a reproach. */
export function examCheer(mark: number): string {
  if (mark >= 9) return '¡Lo sabes de maravilla!'
  if (mark >= 7) return '¡Muy bien! Ya casi lo sabes todo.'
  if (mark >= 5) return '¡Buen trabajo! Con un poco de repaso te saldrá todavía mejor.'
  return 'Vamos a repasarlo juntos: ¡seguro que la próxima vez sale mejor!'
}

export default function ScienceExamScreen() {
  const { topicId = '' } = useParams()
  const navigate = useNavigate()
  const topic = CIENCIAS_SYLLABUS.blocks.flatMap((b) => b.topics).find((t) => t.id === topicId)
  const available = !!topic && topic.status === 'disponible' && !!scienceTopicOf(topicId)
  const back = () => navigate(`/play/ciencias/${topicId}`)
  if (!available) {
    return (
      <Screen background="var(--c-bg)" className={s.root}>
        <header className={s.header}>
          <BackButton variant="exit" onClick={() => navigate('/play')} />
          <h1 className={s.headerTitle}>Examen de prueba</h1>
          <span />
        </header>
        <div className={s.stage}>
          <div className={`${s.card} ${s.calm}`}>
            <p className={s.title}>Este examen todavía no está listo.</p>
            <p className={s.text}>Pronto podrás hacerlo. Mientras tanto, ¡sigue jugando!</p>
            <Button size="lg" variant="success" onClick={() => navigate('/play')}>Volver</Button>
          </div>
        </div>
      </Screen>
    )
  }
  return (
    <GameHostProvider activity="examen-ciencias" subject="science" exam={topicId}>
      <ExamRunner topicId={topicId} topicName={topic.name} onExit={back} onGames={() => navigate(`/play/ciencias/${topicId}/juegos`)} />
    </GameHostProvider>
  )
}

interface Finished { mark: number; stars: number; already: boolean; toReview: SkillKey[] }

function ExamRunner({ topicId, topicName, onExit, onGames }: { topicId: string; topicName: string; onExit: () => void; onGames: () => void }) {
  const host = useActivityHost()
  const { child, loading } = useActiveChild()
  const progress = useProgress(child?.id)
  const [exs, setExs] = useState<ScienceExercise[] | null>(null)
  const [index, setIndex] = useState(0)
  /** Answered the current question: the child moves on with «Siguiente» (no word on right or wrong). */
  const [answered, setAnswered] = useState(false)
  const [finished, setFinished] = useState<Finished | null>(null)
  const results = useRef<{ correct: boolean }[]>([])
  const { mode } = useInputMode()
  const shownAt = useRef(performance.now())
  useEffect(() => { shownAt.current = performance.now() }, [index])

  useEffect(() => {
    if (exs || !child) return
    setExs(buildScienceExam(topicId, createRng(Date.now() % 2147483647)))
  }, [child, exs, topicId])

  if (loading || !child || !progress || !exs) return <Spinner label="Preparando el examen…" />

  const total = exs.length
  const current = exs[index]

  const record = (check: ExerciseOutcome['check'], ms: number, inputMode: ExerciseOutcome['inputMode'], recognitionFixes?: number) => {
    if (answered) return
    host.reportAttempt({ exercise: current, check, ms, inputMode, hintsUsed: 0, recognitionFixes })
    results.current.push({ correct: check.correct })
    setAnswered(true)
  }
  const onAnswered = (o: ExerciseOutcome) => record(o.check, o.ms, o.inputMode, o.recognitionFixes)
  const dontKnow = () => record(
    { correct: false, given: 'No lo sé', expected: '?', errorType: 'dont-know' }, Math.round(performance.now() - shownAt.current), mode,
  )

  const next = async () => {
    setAnswered(false)
    if (index + 1 < total) { setIndex(index + 1); return }
    const mark = examMark(results.current)
    const key = examRewardKey(new Date(), topicId)
    const flag = `cie:${scienceTopicOf(topicId)}:examen`
    const stars = examStars(mark)
    const already = !!progress.flags?.[key]
    try {
      await updateProgress(child.id, (p) => ({
        ...p,
        stars: p.flags?.[key] ? p.stars : p.stars + stars,
        flags: { ...p.flags, [flag]: true, ...(stars > 0 ? { [key]: true } : {}) },
        updatedAt: new Date().toISOString(),
      }))
    } catch { /* offline: the mark still shows; the stars are not lost for good */ }
    setFinished({ mark, stars, already, toReview: examToReview(exs, results.current) })
  }

  const header = (
    <header className={s.header}>
      <BackButton variant="exit" onClick={onExit} />
      <h1 className={s.headerTitle}>Examen de prueba</h1>
      <span />
    </header>
  )

  if (finished) {
    const earned = finished.already ? 0 : finished.stars
    return (
      <Screen background="var(--c-bg)" className={s.root}>
        {header}
        <div className={s.stage}>
          <div className={`${s.card} ${s.calm}`}>
            <div className={x.result}>
              <div className={x.summary}>
                <p className={x.mark} aria-label={`Nota: ${markText(finished.mark)} sobre 10`}>
                  {markText(finished.mark)}<span className={x.markOf}> / 10</span>
                </p>
                <div className={s.stars} aria-label={`${earned} ${earned === 1 ? 'estrella' : 'estrellas'}`}>
                  {[0, 1, 2].map((i) => <StarIcon key={i} size={44} filled={i < finished.stars} />)}
                </div>
                <p className={s.text}>
                  {childText(child, examCheer(finished.mark))}
                  {finished.already && finished.stars > 0 && ' Ya tenías las estrellas de hoy.'}
                </p>
              </div>
              {finished.toReview.length > 0 && (
                <div>
                  <h2 className={x.reviewTitle}>Para repasar</h2>
                  <ul className={x.review}>
                    {finished.toReview.map((skill) => <li key={skill} className={x.reviewItem}>{describeSkill(skill)}</li>)}
                  </ul>
                </div>
              )}
            </div>
            <div className={s.actions}>
              <Button size="lg" variant="success" onClick={onGames}>Repasarlo</Button>
              <Button size="lg" variant="secondary" onClick={onExit}>Volver</Button>
            </div>
          </div>
        </div>
      </Screen>
    )
  }

  const label = `Pregunta ${index + 1} de ${total}`
  return (
    <Screen background="var(--c-bg)" className={s.root}>
      {header}
      <div className={s.progressTrack} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={index + (answered ? 1 : 0)}>
        <div className={s.progressFill} style={{ width: `${Math.round(((index + (answered ? 1 : 0)) / total) * 100)}%` }} />
      </div>
      <div className={`${s.stage} ${s.stageEnd}`}>
        <div className={s.card}>
          <p className={s.blockChip}>{topicName} · {label}</p>
          <FitToScreen>
            <ExerciseView key={index} exercise={current} allowHints={false} showFeedback={false} onAnswered={onAnswered} />
          </FitToScreen>
        </div>
        {!answered && <Button variant="secondary" onClick={dontKnow}>No lo sé</Button>}
        {answered && (
          <Button size="lg" variant="success" onClick={() => void next()}>{index + 1 < total ? 'Siguiente' : 'Terminar'}</Button>
        )}
      </div>
    </Screen>
  )
}
