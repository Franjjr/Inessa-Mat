import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { WorldBackground } from '@/art'
import { speech } from '@/audio'
import { localDay } from '@/content/progression'
import { syllabusForGrade, topicTitle } from '@/content/syllabus'
import { classForTopic, isClassDone } from '@/content/classes'
import { updateProgress, useActiveChild, useProgress } from '@/data'
import type { ChildProfile, ProgressState, SubjectId } from '@/types'
import { BackButton, Screen, Spinner } from '@/ui'
import { allowed, deck, record, recommend, resultKey } from './logic'
import { shelves, type Shelf } from './letters'
import { Trail } from './trail/Trail'
import { attempts, eventKey, track } from './trail/progress'
import { Invent } from './Invent'
import { River } from './River'
import s from './mail.module.css'

export default function MailScreen() {
  const { child, loading } = useActiveChild()
  const progress = useProgress(child?.id)
  if (loading || (child && !progress)) return <Spinner />
  if (!child || !progress) return <Navigate to="/play" replace />
  return <Mailbox key={child.id + ':' + child.grade} child={child} progress={progress} />
}
function Mailbox({ child, progress }: { child: ChildProfile; progress: ProgressState }) {
  const g = child.grade ?? 3
  const origin = useLocation().state
  const navigate = useNavigate()
  const flags = progress.flags ?? {}
  const subjects = allowed(child, flags)
  const [pick, select] = useState<SubjectId>(origin?.view ?? 'math')
  const id = subjects.find((x) => x.id === pick)?.id ?? subjects[0]?.id
  const [host, setHost] = useState(0)
  const [idx, open] = useState<number>()
  const [end, setEnd] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [now] = useState(() => new Date())
  useEffect(() => {
    window.scrollTo(0, 0)
    return () => speech.stop()
  }, [idx, id, end])
  if (!id) return <Navigate to="/play" replace />
  const trail = track(attempts(flags, g, id), localDay(now))
  const past = record(flags, g, id)
  const letters = id === 'math' ? [] : shelves[id][g - 1]
  const next = recommend(past, letters.length, localDay(now))
  const again = () => {
    open(undefined)
    setEnd('')
    setError('')
  }
  const intro = host
    ? '¡Croac! El río se llevó mis cartas. Si me ayudas, las llevaré en una hoja hasta la casa del lago.'
    : '¡Uh, uh! Una ráfaga abrió mi cartera. Ayúdame a llevar el correo a la casa del bosque.'
  const outro = host
    ? '¡Chof! La hoja ha llegado al muelle. Las ranas leen tu carta en voz alta.'
    : '¡Correo a tiempo! En la casa han encendido las luces para leer tu carta.'
  async function finish(clean: boolean, msg: string, when: Date, trailKey?: string) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const key = trailKey ?? resultKey(g, id!, idx ?? 0, clean, host, when)
      await updateProgress(child.id, (p) => ({ ...p, flags: { ...p.flags, [key]: true } }))
      setEnd(msg)
    } catch {
      setError('No se pudo guardar. Vuelve a probar.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <Screen className={s.page}>
      <WorldBackground id="forest" vividness={0.65} />
      <header>
        <BackButton
          label={idx === undefined ? 'Volver' : 'Cartas'}
          onClick={() => {
            if (!busy) {
              if (idx === undefined)
                navigate('/play', { replace: true, state: { view: origin?.backView ?? origin?.view } })
              else again()
            }
          }}
        />
        <h1>Correo del bosque</h1>
        <b>{g}.º</b>
      </header>
      <main className={s.paper}>
        <aside>
          <River host={host} done={!!end} />
          <p>
            {end
              ? outro
              : idx === undefined
                ? intro
                : host
                  ? 'Salta de pista en pista. ¡Yo espero en el nenúfar!'
                  : 'Mira dos veces antes de elegir. ¡Como los búhos!'}
          </p>
          {idx === undefined && (
            <div className={s.row}>
              {['Búho', 'Rana'].map((h, i) => (
                <button
                  key={h}
                  aria-pressed={host === i}
                  onClick={() => {
                    speech.stop()
                    setHost(i)
                  }}
                >
                  {h}
                </button>
              ))}
              <button onClick={() => void speech.say(intro, { interrupt: true, force: true })}>Escuchar cuento</button>
            </div>
          )}
        </aside>
        <section className={s.letter}>
          {end ? (
            <>
              <h2>¡Carta entregada!</h2>
              <p>{end}</p>
              <div className={s.row}>
                <button onClick={() => void speech.say(outro + ' ' + end, { force: true, interrupt: true })}>
                  Escuchar
                </button>
                <button className={s.go} onClick={again}>
                  Otra carta
                </button>
              </div>
            </>
          ) : idx === undefined ? (
            <>
              <h2>¿Qué carta abrimos?</h2>
              <div className={s.row}>
                {subjects.map((sub) => (
                  <button key={sub.id} aria-pressed={id === sub.id} onClick={() => select(sub.id)}>
                    {sub.name}
                  </button>
                ))}
              </div>
              <button className={s.trail} onClick={() => navigate('/play/curso/'+id,{state:{mail:true,backView:origin?.backView}})}>
                <span>Mi temario · {g}.º</span><small>Tres trimestres ›</small>
              </button>
              <button className={s.trail} onClick={() => open(-1)}>
                <span>Ruta de pistas</span>
                <small>
                  {trail.review
                    ? 'Toca recordar'
                    : trail.next.visits
                      ? 'Otra vuelta'
                      : 'Parada ' + (trail.next.index + 1) + ' de 3'}{' '}
                  ›
                </small>
              </button>
              {id === 'math' ? (
                <>
                  <button className={s.go} onClick={() => open(0)}>
                    Inventar un problema ›
                  </button>
                  {g >= 2 && g <= 4 && (
                    <details open={origin?.catalog || undefined}>
                      <summary>Clases de Matemáticas · {g}.º</summary>
                      {syllabusForGrade(g).blocks.map((b) => (
                        <details key={b.id}>
                          <summary>{b.name}</summary>
                          {b.topics.map((t) => {
                            const c = classForTopic(t.id, g)
                            return (
                              c && (
                                <button
                                  key={t.id}
                                  onClick={() => navigate('/play/clase/' + t.id, { state: { fromMail: true } })}
                                >
                                  {isClassDone(progress, c) ? '✓ ' : ''}
                                  {topicTitle(t)}
                                </button>
                              )
                            )
                          })}
                        </details>
                      ))}
                    </details>
                  )}
                </>
              ) : (
                letters.map((l, i) => (
                  <button key={l.title} className={i === next ? s.go : undefined} onClick={() => open(i)}>
                    {past.some((p) => p.index === i) ? '✓ ' : ''}
                    {l.title}
                    {i === next ? ' · Para ti' : ''} ›
                  </button>
                ))
              )}
              <small>
                {past.length
                  ? past.length === 1
                    ? 'Una entrega en esta asignatura.'
                    : past.length + ' entregas en esta asignatura.'
                  : 'Elige a Búho o a Rana para llevar tu carta.'}
              </small>
            </>
          ) : idx === -1 ? (
            <Trail
              host={host}
              key={id}
              id={id}
              g={g}
              flags={flags}
              busy={busy}
              complete={(index, order, reason, why) => {
                const when = new Date()
                void finish(order && reason, why, when, eventKey(g, id, when, index, order, reason))
              }}
            />
          ) : id === 'math' ? (
            <Invent grade={g} busy={busy} finish={(clean, msg) => void finish(clean, msg, new Date())} />
          ) : (
            <Match
              key={id + idx}
              subject={id}
              grade={g}
              index={idx}
              past={past}
              busy={busy}
              finish={(clean, msg) => void finish(clean, msg, new Date())}
            />
          )}
          {error && <p role="alert">{error}</p>}
        </section>
      </main>
    </Screen>
  )
}
function Match({
  subject,
  grade,
  index,
  past,
  busy,
  finish,
}: {
  subject: Shelf
  grade: number
  index: number
  past: ReturnType<typeof record>
  busy: boolean
  finish: (clean: boolean, msg: string) => void
}) {
  const letter = shelves[subject][grade - 1][index]
  const [{ reverse, questions }] = useState(() => deck(letter, past, index, Date.now()))
  const [n, setN] = useState(0)
  const [help, setHelp] = useState(false)
  const [shown, showHint] = useState(false)
  const [wrong, setWrong] = useState<string[]>([])
  const [ok, setOk] = useState(false)
  const q = questions[n]
  const english = subject === 'english'
  function listen() {
    speech.stop()
    if (shown) void speech.say(letter.tip, { force: true })
    void speech.say(q.prompt, { force: true, voice: english && reverse ? 'english' : undefined })
    void speech.say(q.options.join('. '), { force: true, voice: english && !reverse ? 'english' : undefined })
  }
  function advance() {
    speech.stop()
    if (n === questions.length - 1) {
      finish(!help, letter.transfer)
    } else {
      showHint(false)
      setN(n + 1)
      setWrong([])
      setOk(false)
    }
  }
  return (
    <>
      <small>
        Pareja {n + 1} de {questions.length} · {letter.title}
      </small>
      <h2>{q.prompt}</h2>
      <p>{ok ? '¡Pareja encontrada!' : '¿Qué va con esta pista?'}</p>
      <div className={s.options}>
        {q.options.map((x) => (
          <button
            key={x}
            className={ok && x === q.answer ? s.right : undefined}
            disabled={wrong.includes(x) || ok}
            onClick={() => {
              speech.stop()
              if (x === q.answer) {
                setOk(true)
                return
              }
              showHint(true)
              setHelp(true)
              setWrong([...wrong, x])
            }}
          >
            {wrong.includes(x) ? 'Inténtalo de nuevo · ' : ok && x === q.answer ? '✓ ' : ''}
            {x}
          </button>
        ))}
      </div>
      <p role="status">{ok ? q.prompt + ' · ' + q.answer : shown ? letter.tip : ''}</p>
      <div className={s.row}>
        <button onClick={listen}>Escuchar</button>
        {ok ? (
          <button className={s.go} disabled={busy} onClick={advance}>
            {n === questions.length - 1 ? 'Entregar carta' : 'Siguiente pareja'}
          </button>
        ) : (
          <button
            onClick={() => {
              setHelp(true)
              showHint(true)
            }}
          >
            Una pista
          </button>
        )}
      </div>
    </>
  )
}
