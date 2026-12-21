import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useLocation } from 'react-router-dom'
import { CompanionArt, WorldBackground } from '@/art'
import { speech } from '@/audio'
import { updateProgress, useActiveChild, useMastery, useProgress } from '@/data'
import { hashString } from '@/engine/rng'
import type { ChildProfile } from '@/types'
import { BackButton, Button, Screen, Spinner } from '@/ui'
import { GameHostProvider } from '../host/GameHost'
import { classForTopic, isClassDone } from '@/content/classes'
import { syllabusForGrade, topicTitle } from '@/content/syllabus'
import { lessons } from './lessons'
import { Pace } from '../feedback/Pace'
import { adjust, pace } from '../feedback/logic'
import { Art } from './Art'
import { Board } from './Board'
import { games, plan, playKey, stalls, type Game } from './plan'
import { fits, generate, signature, sum, teachBack } from './tasks'
import s from './plaza.module.css'

export default function PlazaScreen() {
  const { child, loading } = useActiveChild()
  const progress = useProgress(child?.id)
  const mastery = useMastery(child?.id)
  const navigate = useNavigate()
  const [now] = useState(() => new Date())
  const requested = useLocation().state?.plazaGame
  const [game, select] = useState<Game | undefined>(() => games.find((g) => g === requested))
  const [offset, setOffset] = useState<number>()
  const [filter, setFilter] = useState('')
  const [round, next] = useState(0)
  useEffect(() => {
    window.scrollTo(0, 0)
    return () => speech.stop()
  }, [game, round])
  if (loading || (child && (!progress || !mastery))) return <Spinner />
  if (!child || !progress || !mastery || (child.grade !== 3 && child.grade !== 4))
    return <Navigate to="/play" replace />
  const { order } = plan(progress.flags, child.grade, mastery, now)
  const best = order[0]
  const grade = child.grade
  const syllabus = syllabusForGrade(grade)
  const openLesson = (id: Game | undefined, topic: string) =>
    navigate('/play/clase/' + topic, { state: { plazaGame: id, fromPlaza: true } })
  const leave = () => navigate('/play', { replace: true, state: { view: 'math' } })
  function start(g: Game) {
    select(g)
    next((r) => r + 1)
  }
  return (
    <Screen className={s.page}>
      <WorldBackground id="forest" vividness={0.75} />
      <header>
        <BackButton onClick={game ? () => select(undefined) : leave} label={game ? 'Plaza' : 'Volver'} />
        <h1>{game ? stalls[game][0] : 'La plaza de los retos'}</h1>
        {game ? (
          <BackButton variant="exit" onClick={leave} />
        ) : (
          <CompanionArt {...child.companion} size={72} pose="happy" />
        )}
      </header>
      {game ? (
        <GameHostProvider activity="plaza">
          <Play
            key={child.id + round}
            child={child}
            game={game}
            status={order.find((o) => o.game === game)!}
            other={order.find((o) => o.game !== game)!.game}
            start={start}
            offset={offset ?? pace(progress.flags, grade, 'plaza', now)}
            onChange={setOffset}
            study={() => openLesson(game, lessons(grade, game)[0])}
          />
        </GameHostProvider>
      ) : (
        <div className={s.village}>
          <button className={s.feature} onClick={() => start(best.game)}>
            <Art id={best.game} />
            <span>
              <small>{best.reason}</small>
              {stalls[best.game][0]}
            </span>
            <b>Jugar ›</b>
          </button>
          <div className={s.shops}>
            {games.map((id) => (
              <button key={id} onClick={() => start(id)}>
                <Art id={id} />
                <strong>{stalls[id][0]}</strong>
                <small>{stalls[id][1]}</small>
              </button>
            ))}
          </div>
          <details className={s.classes}>
            <summary>Clases para practicar · {grade}.º</summary>
            <label className={s.filter}>
              ¿Qué quieres practicar?
              <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="">Todos los temas</option>
                {syllabus.blocks
                  .filter((b) => b.topics.some((t) => classForTopic(t.id, grade)))
                  .map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
              </select>
            </label>
            {syllabus.blocks
              .filter((b) => !filter || filter === b.id)
              .map((block) => {
                const entries = block.topics.filter((t) => classForTopic(t.id, grade))
                return (
                  entries.length > 0 && (
                    <section key={block.id}>
                      <h2>{block.name}</h2>
                      {entries.map((t) => {
                        const cls = classForTopic(t.id, grade)!
                        const link = games.find((id) => lessons(grade, id).includes(t.id))
                        return (
                          <button key={t.id} onClick={() => openLesson(link, t.id)}>
                            {isClassDone(progress, cls) ? '✓ ' : ''}
                            {topicTitle(t)} ›
                          </button>
                        )
                      })}
                    </section>
                  )
                )
              })}
          </details>
          <Button variant="secondary" onClick={() => navigate('/play/misterio', { replace: true })}>
            Detectives de problemas ›
          </Button>
        </div>
      )}
    </Screen>
  )
}

function Play({
  child,
  game,
  status,
  other,
  offset,
  onChange,
  study,
  start,
}: {
  child: ChildProfile
  game: Game
  status: ReturnType<typeof plan>['order'][number]
  other: Game
  offset: number
  onChange: (v: number) => void
  study: () => void
  start: (game: Game) => void
}) {
  const [task] = useState(() =>
    generate(
      game,
      child.grade!,
      adjust(status.level, offset),
      hashString(child.id + game + Date.now()),
      status.attempts.slice(-3).map((p) => p.variant),
    ),
  )
  const [stack, setStack] = useState([task.start])
  const slots = stack[stack.length - 1]
  const [stage, setStage] = useState<'build' | 'explain' | 'done'>('build')
  const [teach, setTeach] = useState(0)
  const [doubt, explanation] = teachBack(game, task)
  const [note, say] = useState('')
  const [busy, setBusy] = useState(false)
  const locked = useRef(false)
  const marks = useRef({ build: true, explain: true })
  const [misses, setMisses] = useState(0)
  const building = stage === 'build',
    done = stage === 'done'
  const [symbols, setSymbols] = useState(false)
  const [shareLevel] = useState(() => adjust(status.level, offset))
  const share = game === 'reparto'
  const equation =
    share && !symbols && shareLevel < 2
      ? shareLevel === 0
        ? `${task.target[0]} zanahorias para cada conejo`
        : task.target.join(' + ') + ' = ' + task.stock
      : task.equation
  const headline = teach ? doubt : building ? task.story : equation
  const prompt = teach
    ? teach === 1
      ? 'Explícamelo con tus palabras. Puedes señalar el dibujo.'
      : explanation
    : building
      ? task.instruction
      : done
        ? task.why
        : task.question
  const name = child.companion.name
  useEffect(() => {
    window.scrollTo(0, 0)
    speech.stop()
  }, [stage])
  function assist(message: string) {
    if (building) marks.current.build = false
    else marks.current.explain = false
    setMisses((m) => m + 1)
    say(message)
  }
  function check() {
    if (fits(task, slots)) {
      setStage('explain')
      say('')
      setMisses(0)
      return
    }
    const i = slots.findIndex((v, j) => v !== task.target[j])
    const diff = sum(task.target) - sum(slots)
    if (misses && (game === 'reparto' || game === 'huerto'))
      assist(`Mira la fila ${i + 1}. ${slots[i] < task.target[i] ? 'Añade una pieza.' : 'Quita una pieza.'}`)
    else if (game === 'torre') assist(task.hint)
    else
      assist(
        misses
          ? diff < 0
            ? 'Te has pasado. Prueba a quitar algo.'
            : 'Todavía falta un poco. Prueba a añadir algo.'
          : task.hint,
      )
  }
  async function answer(n: number, when: Date) {
    if (locked.current || done) return
    if (n !== task.answer) return assist(task.why)
    locked.current = true
    setBusy(true)
    const key = playKey(child.grade!, when, { game, ...marks.current, variant: signature(task), relaxed: offset < 0 })
    try {
      await updateProgress(child.id, (p) => ({ ...p, flags: { ...p.flags, [key]: true } }))
      setStage('done')
      say('')
    } catch {
      say('No se pudo guardar. Vuelve a tocar tu respuesta.')
    } finally {
      locked.current = false
      setBusy(false)
    }
  }
  return (
    <div className={s.stall}>
      <div className={s.intro}>
        <CompanionArt
          {...child.companion}
          size={110}
          animated
          pose={teach === 1 ? 'think' : done ? 'cheer' : note ? 'think' : 'talk'}
        />
        <div>
          <small>
            {teach
              ? name + ' pregunta'
              : done
                ? '¡Lo has conseguido!'
                : building
                  ? '1 · Prueba con las manos'
                  : `2 · Ayuda a ${name}`}
          </small>
          <h2>{headline}</h2>
          <p>{prompt}</p>
          {share && !building && !teach && shareLevel < 2 && (
            <button aria-pressed={symbols} onClick={() => setSymbols(!symbols)}>
              {symbols ? 'Volver al reparto' : 'Ver cómo se escribe con ÷'}
            </button>
          )}
          {share && !building && !teach && (symbols || shareLevel >= 2) && (
            <small>
              {task.stock} zanahorias entre {task.target.length} conejos. A cada uno le tocan {task.target[0]}.
            </small>
          )}
          {building && offset < 0 && !note && <p>{task.hint}</p>}
        </div>
        <button
          onClick={() =>
            void speech.say([headline, prompt, note || (building && offset < 0 ? task.hint : '')].join('. '), {
              force: true,
              interrupt: true,
            })
          }
        >
          Escuchar
        </button>
      </div>
      <div className={s.table}>
        <div className={s.board} inert={!building}>
          <Board
            task={task}
            game={game}
            frozen={!building}
            slots={slots}
            steps={stack}
            move={(v) => {
              setStack((old) => [...old, v])
              say('')
            }}
          />
        </div>
        <div className={s.actions}>
          {building ? (
            <>
              <button
                disabled={stack.length < 2}
                onClick={() => {
                  setStack(stack.slice(0, -1))
                  say('')
                }}
              >
                <span aria-hidden>↶</span> Deshacer
              </button>
              <button onClick={() => assist(task.hint)}>Una pista</button>
              <Button onClick={check}>Comprobar</Button>
            </>
          ) : done ? (
            <>
              {teach === 0 ? (
                <>
                  <strong>¡Sí! {task.answer}</strong>
                  <button
                    onClick={() => {
                      speech.stop()
                      setTeach(1)
                    }}
                  >
                    Enseñar a {name}
                  </button>
                </>
              ) : (
                <button
                  onClick={() => {
                    speech.stop()
                    setTeach(teach === 1 ? 2 : 0)
                  }}
                >
                  {teach === 1 ? 'Ver la explicación' : 'Volver a mi solución'}
                </button>
              )}
              <Button onClick={() => start(other)}>Ir a {stalls[other][0].toLowerCase()} ›</Button>
              <Button variant="secondary" onClick={() => start(game)}>
                Otro parecido
              </Button>
            </>
          ) : (
            <>
              <strong>¿Qué le dirías?</strong>
              <div className={s.choices}>
                {task.choices.map((n) => (
                  <button disabled={busy} key={n} onClick={() => void answer(n, new Date())}>
                    {n}
                  </button>
                ))}
              </div>
              <button onClick={() => assist(task.why)}>Una pista</button>
            </>
          )}
          {(misses > 0 || done || status.repeatIssue) && <button onClick={study}>Ver la clase</button>}
          <p role="status">{note}</p>
          {building && !note && status.repeatIssue && (
            <small>Puedes ver un ejemplo en la clase antes de empezar.</small>
          )}
        </div>
      </div>
      {done && !teach && <Pace childId={child.id} grade={child.grade!} area="plaza" onChange={onChange} />}
    </div>
  )
}
