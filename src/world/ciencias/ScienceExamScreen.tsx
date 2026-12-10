/* Examen de prueba de Ciencias (route /play/ciencias/:topicId/examen): diez preguntas del tema, sin pistas, sin corrección
   y sin reloj; «No lo sé» cuenta como fallo. Al terminar el examen entero (no si se sale a mitad) muestra la nota sobre 10,
   las estrellas (una vez al día por tema), lo que toca repasar y la lleva a los Juegos; y pone la bandera `cie:<tema>:examen`.
   Se repite sin límite: «Otro examen» empieza uno nuevo (otra sesión) con preguntas distintas de las del anterior. Un 9 o más
   es un sobresaliente; con dos, el tema queda dominado (examMasteryFlags) y la pantalla final lo dice.
   La nota se guarda al pulsar «Terminar» (host.saveExam marca la sesión con el tema), no al salir de la pantalla: salir a
   mitad, o tras la última pregunta sin pulsar «Terminar», no da estrellas ni nota. La ruta solo llega aquí con un tema
   disponible (ScienceStepGuard); el examen está siempre abierto. */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ExerciseView, useActivityHost } from '@/activities'
import { FitToScreen } from '@/activities/shared/FitToScreen'
import { ListenButton } from '@/activities/shared/ListenButton'
import { StarIcon } from '@/art'
import { CIENCIAS_SYLLABUS } from '@/content/syllabus'
import { updateProgress, useActiveChild, useProgress } from '@/data'
import { buildScienceExam, createRng, describeSkill, EXAM_EXCELLENT, examMark, examMasteryFlags, examRewardKey, examStars, examToReview, markText, scienceTopicOf, stepFlag } from '@/engine'
import { statementFor } from '@/engine/statement'
import { useInputMode } from '@/ink'
import { BackButton, Button, Screen, Spinner } from '@/ui'
import type { ExerciseOutcome, ScienceExercise, SkillKey } from '@/types'
import { GameHostProvider } from '@/world/host/GameHost'
import { childText } from '@/world/rewards/childText'
import s from '../session/session.module.css'
import x from './scienceExam.module.css'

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
  const topicName = CIENCIAS_SYLLABUS.blocks.flatMap((b) => b.topics).find((t) => t.id === topicId)?.name ?? ''
  const back = () => navigate(`/play/ciencias/${topicId}`)
  // «Otro examen»: a new round mounts a new host (a new play session, so each exam keeps its own mark) and passes on the
  // questions of the last one, so the next exam asks others.
  const [round, setRound] = useState(0)
  const [lastIds, setLastIds] = useState<ReadonlySet<string>>(new Set())
  const again = (ids: string[]) => {
    setLastIds(new Set(ids))
    setRound((r) => r + 1)
  }
  return (
    <GameHostProvider key={round} activity="examen-ciencias" subject="science">
      <ExamRunner topicId={topicId} topicName={topicName} avoid={lastIds} onExit={back} onBack={() => navigate('/play')} onGames={() => navigate(`/play/ciencias/${topicId}/juegos`)} onAgain={again} />
    </GameHostProvider>
  )
}

/** `excellent`: the «sobresalientes» of the topic after this exam (0, 1 or 2 = mastered). */
interface Finished { mark: number; stars: number; already: boolean; saved: boolean; toReview: SkillKey[]; excellent: number }

/** The line about mastering the topic under the mark. */
export function masteryText(mark: number, excellent: number): string {
  if (excellent >= 2) return '🏆 ¡Tema dominado! Has sacado un 9 o más en dos exámenes.'
  if (mark >= EXAM_EXCELLENT) return '¡Primer sobresaliente! Saca otro 9 o más en otro examen y el tema quedará dominado.'
  if (excellent === 1) return 'Ya tienes un sobresaliente. Saca otro 9 o más y el tema quedará dominado.'
  return 'Para dominar el tema, saca 9 o más en dos exámenes. ¡Puedes hacer todos los que quieras!'
}

function ExamRunner({ topicId, topicName, avoid, onExit, onGames, onBack, onAgain }: {
  topicId: string; topicName: string; avoid: ReadonlySet<string>; onExit: () => void; onGames: () => void; onBack: () => void; onAgain: (ids: string[]) => void
}) {
  const host = useActivityHost()
  const { child, loading } = useActiveChild()
  const progress = useProgress(child?.id)
  const [exs, setExs] = useState<ScienceExercise[] | null>(null)
  const [index, setIndex] = useState(0)
  /** Answered the current question: the child moves on with «Siguiente» (no word on right or wrong). */
  const [answered, setAnswered] = useState(false)
  const [finished, setFinished] = useState<Finished | null>(null)
  /** Closing the exam (saving the stars): the buttons do nothing meanwhile, so a double tap adds no attempt. */
  const [closing, setClosing] = useState(false)
  const results = useRef<{ correct: boolean }[]>([])
  const { mode } = useInputMode()
  const shownAt = useRef(performance.now())
  useEffect(() => {
    shownAt.current = performance.now()
    // A new question starts at the top, with «No lo sé» in view: the last one may have left the page scrolled to «Siguiente».
    if (window.scrollY > 0) window.scrollTo(0, 0)
  }, [index])

  useEffect(() => {
    if (exs || !child) return
    setExs(buildScienceExam(topicId, createRng(Date.now() % 2147483647), avoid))
  }, [child, exs, topicId, avoid])

  if (loading || !child || !progress || !exs) return <Spinner label="Preparando el examen…" />
  if (exs.length === 0) return <NotReady onBack={onBack} />

  const total = exs.length
  const current = exs[index]

  const record = (check: ExerciseOutcome['check'], ms: number, inputMode: ExerciseOutcome['inputMode'], recognitionFixes?: number) => {
    if (answered || closing) return
    host.reportAttempt({ exercise: current, check, ms, inputMode, hintsUsed: 0, recognitionFixes })
    results.current.push({ correct: check.correct })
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
    const mark = examMark(results.current)
    const key = examRewardKey(new Date(), topicId)
    const short = scienceTopicOf(topicId)
    const flag = short ? stepFlag(short, 'examen') : null
    // The mark goes into the play session now: the child may close the app on the final screen.
    try {
      await host.saveExam?.(topicId)
    } catch (e) {
      if (import.meta.env.DEV) console.warn('[science-exam] saveExam', e)
    }
    const stars = examStars(mark)
    const already = !!progress.flags?.[key]
    let saved = true
    // The «sobresalientes» after this exam, from the flags on screen (the saved ones are worked out again from the stored flags).
    const before = short ? (progress.flags?.[`cie:${short}:dominado`] ? 2 : progress.flags?.[`cie:${short}:sobresaliente`] ? 1 : 0) : 0
    const excellent = mark >= EXAM_EXCELLENT ? Math.min(2, before + 1) : before
    try {
      await updateProgress(child.id, (p) => ({
        ...p,
        stars: p.flags?.[key] ? p.stars : p.stars + stars,
        flags: {
          ...p.flags, ...(flag ? { [flag]: true } : {}), ...(stars > 0 ? { [key]: true } : {}),
          ...(short ? examMasteryFlags(p.flags, short, mark) : {}),
        },
        updatedAt: new Date().toISOString(),
      }))
    } catch (e) {
      saved = false
      if (import.meta.env.DEV) console.warn('[science-exam] updateProgress', e)
    }
    setFinished({ mark, stars, already, saved, toReview: examToReview(exs, results.current), excellent })
  }

  const header = (
    <header className={s.header}>
      <BackButton variant="exit" onClick={onExit} />
      <h1 className={s.headerTitle}>Examen de prueba</h1>
      <span />
    </header>
  )

  if (finished) {
    const earned = finished.already || !finished.saved ? 0 : finished.stars
    return (
      <Screen background="var(--c-bg)" className={s.root}>
        {header}
        <div className={`${s.stage} ${x.finalStage}`}>
          <div className={`${s.card} ${s.calm} ${x.finalCard}`}>
            <div className={x.result}>
              <div className={x.summary}>
                <p className={x.mark} aria-label={`Nota: ${markText(finished.mark)} sobre 10`}>
                  {markText(finished.mark)}<span className={x.markOf}> / 10</span>
                </p>
                <div className={s.stars} aria-label={`${earned} ${earned === 1 ? 'estrella' : 'estrellas'}`}>
                  {[0, 1, 2].map((i) => <StarIcon key={i} size={44} filled={i < earned} />)}
                </div>
                <p className={s.text}>
                  {childText(child, examCheer(finished.mark))}
                  {finished.already && finished.stars > 0 && ' Ya tenías las estrellas de hoy.'}
                  {!finished.saved && ' No hemos podido guardar las estrellas ahora; vuelve a intentarlo cuando haya conexión.'}
                </p>
                <p className={`${s.text} ${x.mastery}`} data-mastered={finished.excellent >= 2 || undefined}>{masteryText(finished.mark, finished.excellent)}</p>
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
              <Button size="lg" variant="success" onClick={() => onAgain(exs.map((e) => e.id))}>Otro examen</Button>
              <Button size="lg" variant="secondary" onClick={onGames}>Repasarlo</Button>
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
          {/* «Escuchar» and «No lo sé» sit on the top row, beside the question number (as in the lessons): always in view when
              a question opens, even when the question is too tall for a low tablet; under it, «No lo sé» fell below the window. */}
          <div className={x.top}>
            <p className={`${s.blockChip} ${x.chip}`}>{topicName} · {label}</p>
            {!answered && (
              <div className={x.topActions}>
                {/* «Escuchar» reads the question, as in the Juegos: reading it aloud is not a hint. */}
                <ListenButton key={index} text={statementFor(current)} />
                <Button size="sm" disabled={closing} variant="secondary" onClick={dontKnow}>No lo sé</Button>
              </div>
            )}
          </div>
          <FitToScreen>
            <ExerciseView key={index} exercise={current} allowHints={false} showFeedback={false} examMode onAnswered={onAnswered} />
          </FitToScreen>
        </div>
        {answered && (
          <Button size="lg" variant="success" disabled={closing} onClick={() => void next()}>{index + 1 < total ? 'Siguiente' : 'Terminar'}</Button>
        )}
      </div>
    </Screen>
  )
}

/** The topic has no questions yet: a kind message and a way back, never an error. */
function NotReady({ onBack }: { onBack: () => void }) {
  return (
    <Screen background="var(--c-bg)" className={s.root}>
      <header className={s.header}>
        <BackButton variant="exit" onClick={onBack} />
        <h1 className={s.headerTitle}>Examen de prueba</h1>
        <span />
      </header>
      <div className={s.stage}>
        <div className={`${s.card} ${s.calm}`}>
          <p className={s.title}>Este examen todavía no está listo.</p>
          <p className={s.text}>Pronto podrás hacerlo. Mientras tanto, ¡sigue jugando!</p>
          <Button size="lg" variant="success" onClick={onBack}>Volver</Button>
        </div>
      </div>
    </Screen>
  )
}
