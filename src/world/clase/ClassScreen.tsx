/* Clase (route /play/clase/:topicId): the lesson of a syllabus topic, with «Ya lo sé» to skip it. «Ya lo sé» gives
   KNOW_IT_COUNT exercises of the topic with no hints, reported as normal attempts: all right → the class flag is set (the
   map is not touched); any wrong → the class from its first step. Finishing the lesson marks the class and its map
   lesson. Leaving saves a local bookmark, never a pass. Exercises are drawn from
   the child, the topic and the moment the visit starts, so they stay the same during one visit but differ on the next. */
import { useCallback, useMemo, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { LessonPlayer, useActivityHost } from '@/activities'
import type { ExerciseOutcome, SubjectId } from '@/types'
import { classForMethods, classForTopic, markClassDone, type ClassDef, type ClassFinish } from '@/content/classes'
import { allTopics, subjectOfTopic, syllabusFor, topicTitle, type SyllabusTopic } from '@/content/syllabus'
import { createRng, generate, markClassToday, methodFor } from '@/engine'
import { updateProgress, useActiveChild } from '@/data'
import { BackButton, Button, Screen, Spinner, toast } from '@/ui'
import { games } from '../plaza/plan'
import { GameHostProvider } from '@/world/host/GameHost'
import { sessionRouteOf } from '@/world/home/todayEntry'
import { ExerciseStep } from '@/world/review/ExerciseStep'
import { seedFrom } from '@/world/review/logic'
import s from '../session/session.module.css'

export const KNOW_IT_COUNT = 3

type Phase = 'intro' | 'check' | 'vamos' | 'lesson' | 'done'

export default function ClassScreen() {
  const { topicId = '' } = useParams()
  const { child, loading } = useActiveChild()
  if (loading) return <Spinner />
  if (!child) return <Navigate to="/kids" replace />
  // The subject comes from the topic: a Lengua topic (lng-…) is looked up in the Lengua temario and marks its session as Lengua.
  const subject = subjectOfTopic(topicId)
  const topic = allTopics(syllabusFor(subject, child.grade)).find((t) => t.id === topicId)
  const cls = classForTopic(topicId, child.grade, subject)
  if (!topic || !cls) return <Navigate to="/play" replace />
  return (
    <GameHostProvider activity="clase" subject={subject}>
      <ClassRunner key={child.id + cls.lesson.id} childId={child.id} topic={topic} cls={cls} subject={subject} />
    </GameHostProvider>
  )
}

/** Where a class opened from elsewhere goes back to: only the preparation of a school exam (`{ back: '/play/examen/…' }`). */
export function classBackOf(state: unknown): string | null {
  const back = (state as { back?: unknown } | null)?.back
  return typeof back === 'string' && /^\/play\/examen\/[^/]+$/.test(back) ? back : null
}

function ClassRunner({ childId, topic, cls, subject }: { childId: string; topic: SyllabusTopic; cls: ClassDef; subject: SubjectId }) {
  const navigate = useNavigate()
  // Opened from «Preparar el examen» («Aprender»): leaving and finishing go back there.
  const origin = useLocation().state
  const examBack = classBackOf(origin)
  const plazaGame = games.find(g=>g===origin?.plazaGame)
  const host = useActivityHost()
  // The class as the child's school teaches it: her subtraction and division methods (chosen by the grown-up).
  const subMethod = methodFor('sub', host.prefs)
  const divMethod = methodFor('div', host.prefs)
  const lesson = useMemo(() => classForMethods(cls, { subMethod, divMethod }).lesson, [cls, subMethod, divMethod])
  const bookmark = `repasitos:step:${childId}:${lesson.id}:${subMethod}:${divMethod}`
  const [startAt, setStartAt] = useState(() => {
    try {
      const n = Number(sessionStorage.getItem(bookmark))
      return Number.isInteger(n) && n > 0 && n < lesson.steps.length ? n : 0
    } catch { return 0 }
  })
  const remember = useCallback((step: number) => {
    try {
      if (step > 0) sessionStorage.setItem(bookmark, String(step))
      else sessionStorage.removeItem(bookmark)
    } catch { /* Private browsing may disable storage. */ }
  }, [bookmark])
  const [phase, setPhase] = useState<Phase>('intro')
  const [index, setIndex] = useState(0)
  // The visit's own nonce: a new visit draws new «Ya lo sé» exercises, so the same ones cannot be learnt by heart.
  const [visit] = useState(() => Date.now())
  const exercises = useMemo(
    () => generate({ skills: topic.skills }, KNOW_IT_COUNT, { rng: createRng(seedFrom(`${childId}|${topic.id}|${visit}`)) }),
    [childId, topic, visit],
  )
  const knowItAvailable = exercises.length >= KNOW_IT_COUNT
  const title = topicTitle(topic)
  const leave = () => origin?.fromMail===true ? navigate('/play/correo',{replace:true,state:{view:'math',catalog:true}}) : (plazaGame || origin?.fromPlaza===true) ? navigate('/play/plaza',{replace:true,state:{plazaGame}}) : navigate(examBack ?? '/play')

  const finish = async (via: ClassFinish) => {
    try {
      // The class also dates its topic: the topic stays today's topic after its practice (topicOfToday).
      await updateProgress(childId, (p) => markClassToday(markClassDone(p, cls, via), topic.id, new Date()))
      remember(0)
      setPhase('done')
    } catch {
      toast('No hemos podido guardar la clase. Vuelve a intentarlo en un momento.')
      navigate('/play', { replace: true })
    }
  }

  const onKnowItContinue = (o: ExerciseOutcome) => {
    if (!o.check.correct) {
      setPhase('vamos')
      return
    }
    if (index + 1 < exercises.length) {
      setIndex(index + 1)
      return
    }
    void finish('skip')
  }

  if (phase === 'lesson') {
    return <LessonPlayer lesson={lesson} startAt={startAt} onStep={remember} onDone={() => void finish('lesson')} onExit={leave} />
  }

  if (phase === 'done') {
    return (
      <Screen background="var(--c-bg)" className={s.root}>
        <div className={s.stage}>
          <div className={s.card}>
            <div className={s.intro}>
              <h2 className={s.title}>¡Clase terminada!</h2>
              <div className={s.actions}>
                {examBack ? (
                  <Button size="lg" variant="success" onClick={leave}>Volver a preparar el examen</Button>
                ) : (
                  <>
                    <Button size="lg" variant="success" onClick={() => navigate(sessionRouteOf(subject))}>Seguir con la sesión</Button>
                    <Button variant="secondary" onClick={leave}>{origin?.fromMail ? 'Volver al correo' : plazaGame ? 'Probar otro reto' : origin?.fromPlaza ? 'Volver a la plaza' : 'Volver al inicio'}</Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </Screen>
    )
  }

  const header = (
    <header className={s.header}>
      <BackButton variant="exit" onClick={leave} />
      <h1 className={s.headerTitle}>{title}</h1>
      <span />
    </header>
  )

  if (phase === 'check') {
    const exercise = exercises[index]
    const last = index + 1 >= exercises.length
    return (
      <Screen background="var(--c-bg)" className={s.root}>
        {header}
        <div className={s.stage}>
          <p className={s.blockChip}>Ya lo sé · {index + 1} de {exercises.length}</p>
          <div className={s.card}>
            <ExerciseStep
              key={exercise.id}
              exercise={exercise}
              allowHints={false}
              teach="none"
              // «Ya lo sé» and then not knowing: «No lo sé» shows the solution and goes to the class (a wrong answer).
              allowDontKnow
              okLabel={last ? 'Terminar' : 'Siguiente'}
              wrongLabel="Siguiente"
              onContinue={onKnowItContinue}
            />
          </div>
        </div>
      </Screen>
    )
  }

  if (phase === 'vamos') {
    return (
      <Screen background="var(--c-bg)" className={s.root}>
        {header}
        <div className={s.stage}>
          <div className={s.card}>
            <div className={s.intro}>
              <h2 className={s.title}>¡Vamos a verlo juntos!</h2>
              {startAt > 0 && <Button variant="success" onClick={() => setPhase('lesson')}>Seguir desde el paso {startAt + 1}</Button>}
              <Button size="lg" variant={startAt ? 'secondary' : 'success'} onClick={() => { setStartAt(0); setPhase('lesson') }}>{startAt ? 'Desde el principio' : '¡Empezar la clase!'}</Button>
            </div>
          </div>
        </div>
      </Screen>
    )
  }

  return (
    <Screen background="var(--c-bg)" className={s.root}>
      {header}
      <div className={s.stage}>
        <div className={s.card}>
          <div className={s.intro}>
            <h2 className={s.title}>Hoy aprendemos: {title}</h2>
            <div className={s.actions}>
              {startAt > 0 && <Button variant="success" onClick={() => setPhase('lesson')}>Seguir desde el paso {startAt + 1}</Button>}
              <Button size="lg" variant={startAt ? 'secondary' : 'success'} onClick={() => { setStartAt(0); setPhase('lesson') }}>{startAt ? 'Desde el principio' : '¡Empezar la clase!'}</Button>
              {knowItAvailable && (
                <Button size="lg" variant="secondary" onClick={() => { setIndex(0); setPhase('check') }}>
                  Ya lo sé
                </Button>
              )}
            </div>
            {knowItAvailable && <p className={s.text}>Si ya lo sabes, toca «Ya lo sé». Te haré {KNOW_IT_COUNT} preguntas para comprobarlo.</p>}
          </div>
        </div>
      </div>
    </Screen>
  )
}
