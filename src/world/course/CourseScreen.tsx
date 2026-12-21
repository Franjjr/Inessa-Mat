import { Slate } from '../garden/Slate'
import { useSpeed } from '../garden/speed'
import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Character, WorldBackground } from '@/art'
import { BackButton, Screen, Spinner } from '@/ui'
import { createRng, shuffle } from '@/engine/rng'
import { speech } from '@/audio'
import { updateProgress, useActiveChild, useProgress } from '@/data'
import { catalog, lesson, projects, type Card } from '@/content/course'
import { allowed, extra, type Flags } from '../mail/logic'
import type { SubjectId } from '@/types'
import { Reader } from '../garden/Reader'
import { Story } from './Reading'
import { Gate, Compose } from './Challenge'
import { coaching, guide, trace, challenge, type Signal, type Skill } from './coaching'
import { entry, plan } from './progress'
import s from './course.module.css'

export default function CourseScreen() {
  const { child, loading } = useActiveChild()
  const progress = useProgress(child?.id)
  const { subject } = useParams()
  if (loading || (child && !progress)) return <Spinner />
  if (!child || !progress) return <Navigate to="/play" replace />
  const flags = progress.flags ?? {}
  const sub = allowed(child, flags).find((x) => x.id === subject)
  if (!sub) return <Navigate to="/play" replace />
  const g = child.grade ?? 3
  return (
    <Course key={[child.id, sub.id, g].join(':')} childId={child.id} id={sub.id} name={sub.name} g={g} flags={flags} />
  )
}
type Run = { index: number; cards: Card[]; step: number; clean: boolean; mix?: number[]; results?: Signal[] }
function Course({
  childId,
  id,
  name,
  g,
  flags,
}: {
  childId: string
  id: SubjectId
  name: string
  g: number
  flags: Flags
}) {
  const nav = useNavigate(),
    origin = useLocation()
  const titles = catalog(id, g)
  const count = titles.length / 3
  const [today] = useState(() => new Date())
  const state = plan(flags, g, id, titles.length, today)
  const coach = coaching(flags, g, id, today)
  const [book, read] = useState<number>()
  const next = state.next.index
  const start = (index: number): Run => ({
    index,
    cards:
      index < 0
        ? []
        : lesson(
            id,
            g,
            index,
            today.getTime() + state.positions[index].visits * 101,
            state.positions[index].visits,
            state.positions[index].box,
          ),
    step: 0,
    clean: true,
  })
  const [run, set] = useState<Run | undefined>(() => (origin.state?.today ? start(next) : undefined))
  const [term, show] = useState(Math.floor(next / count))
  const practiced = state.positions.slice(term * count, (term + 1) * count).filter((p) => p.last)
  function mix() {
    const seed = today.getTime() + practiced.reduce((sum, p) => sum + p.visits, 0)
    const chosen = shuffle(createRng(seed), practiced)
      .sort((a, b) => a.box - b.box)
      .slice(0, 3)
    const cards = chosen.map((p, j) => {
      const q = lesson(id, g, p.index, seed + j, p.visits, p.box)[2]
      return id === 'math' ? { ...q, title: '¿Cómo lo resolverías?' } : q
    })
    warn(false)
    set({ index: chosen[0].index, cards, step: 0, clean: true, mix: chosen.map((p) => p.index), results: [] })
  }
  const [busy, lock] = useState(false)
  const [error, warn] = useState(false)
  const [end, finish] = useState(false)
  function open(index?: number) {
    read(undefined)
    if (busy) return
    warn(false)
    finish(false)
    set(index === undefined ? undefined : start(index))
    if (index !== undefined) show(index >= 0 ? Math.floor(index / count) : -1 - index)
  }
  useEffect(() => {
    window.scrollTo(0, 0)
    return () => speech.stop()
  }, [run?.index, run?.step, end])
  async function advance(signal: Signal) {
    if (!run || busy) return
    const independent = run.clean && signal === 'ok'
    const results = [...(run.results ?? []), signal]
    if (run.step + 1 < run.cards.length) {
      set({ ...run, step: run.step + 1, clean: independent, results })
      return
    }
    lock(true)
    warn(false)
    const date = new Date()
    const marks = Object.fromEntries(
      (run.mix ?? [run.index]).map((i, j) => [
        entry(g, id, date, i, run.mix ? results[j] === 'ok' : independent),
        true,
      ]),
    )
    if (!project) {
      for (const [j, i] of (run.mix ?? [run.index]).entries())
        marks[trace(g, id, date, i, run.mix ? [results[j]] : results.slice(1))] = true
    }
    try {
      await updateProgress(childId, (p) => ({ ...p, flags: { ...p.flags, ...marks } }))
      finish(true)
    } catch {
      warn(true)
    } finally {
      lock(false)
    }
  }
  const project = run && run.index < 0 ? projects[id][g - 1][-1 - run.index] : undefined
  const back = () => {
    if (run || book !== undefined) open()
    else if (origin.state?.mail || extra(id, g))
      nav('/play/correo', { replace: true, state: { view: id, backView: origin.state?.backView } })
    else nav('/play', { replace: true, state: { view: id } })
  }
  return (
    <Reader id={childId}>
      <Screen className={s.page}>
        <WorldBackground id="forest" vividness={0.55} />
        <header>
          <BackButton label={run || book !== undefined ? 'Temario' : 'Volver'} onClick={back} />
          <h1>
            {name} · {g}.º
          </h1>
        </header>
        <section className={s.sheet}>
          {book !== undefined ? (
            <Story
              key={book}
              id={id}
              childId={childId}
              g={g}
              term={book}
              level={coach.schedule.positions[book].box}
              previous={coach.latest(-1 - book)}
              back={() => open()}
              complete={() => {
                const target = coach.schedule.next.index === book ? (book + 1) % 3 : coach.schedule.next.index
                show(target)
                read(target)
              }}
            />
          ) : !run ? (
            <>
              <div className={s.hero}>
                <Character id="owl" size={105} pose="talk" />
                <div>
                  <small>
                    {state.selected ? 'En casa han elegido' : state.review ? 'Toca recordar' : 'Siguiente tema'}
                  </small>
                  <h2>{titles[next]}</h2>
                  <button className={s.go} onClick={() => open(next)}>
                    ¡Vamos! ›
                  </button>
                </div>
              </div>
              <div className={s.line}>
                <b>Mi temario</b>
                <span>
                  {state.done} de {titles.length} temas
                </span>
              </div>
              <nav aria-label="Trimestre">
                {[0, 1, 2].map((t) => (
                  <button key={t} aria-label={t + 1 + '.º trimestre'} aria-pressed={term === t} onClick={() => show(t)}>
                    {t + 1}.º <span>trimestre</span>
                  </button>
                ))}
              </nav>
              <button className={s.story} onClick={() => read(term)}>
                <Character id="frog" pose="talk" size={54} />
                <span>
                  Leer y descubrir · {term + 1}.º
                  <small>
                    {coach.schedule.positions[term].last ? 'Volver a investigar' : 'Buscar pistas en un relato'} ›
                  </small>
                </span>
              </button>
              {coach.schedule.review && coach.schedule.next.index !== term && (
                <button
                  onClick={() => {
                    show(coach.schedule.next.index)
                    read(coach.schedule.next.index)
                  }}
                >
                  Recordar la lectura del {coach.schedule.next.index + 1}.º trimestre ›
                </button>
              )}
              <div className={s.units}>
                {titles.slice(term * count, (term + 1) * count).map((title, j) => {
                  const index = term * count + j,
                    p = state.positions[index]
                  return (
                    <button key={index} onClick={() => open(index)}>
                      <b>{index + 1}</b>
                      <span>
                        {title}
                        {p.last && (
                          <small>{p.box >= 2 ? '✓ Recordado' : p.box ? '✓ Practicado' : 'Volver con calma'}</small>
                        )}
                      </span>
                    </button>
                  )
                })}
              </div>
              {practiced.length >= 3 && (
                <button className={s.go} onClick={mix}>
                  Mezclar tres temas ›
                </button>
              )}
              <button className={s.project} onClick={() => open(-1 - term)}>
                {state.projects[term] ? '✓ ' : ''}Proyecto en familia · {term + 1}.º trimestre ›
              </button>
              {id === 'math' && g >= 2 && g <= 4 && (
                <button onClick={() => nav('/play/correo', { state: { view: id, catalog: true } })}>
                  Ver también las clases guiadas ›
                </button>
              )}
            </>
          ) : end ? (
            <div className={s.center}>
              <Character id="frog" size={145} pose="cheer" />
              <h2>{project ? '¡Proyecto registrado!' : run.mix ? '¡Repaso terminado!' : '¡Tema practicado!'}</h2>
              <p>
                {project
                  ? '¿Qué harías de otra forma la próxima vez?'
                  : 'Cuéntame con tus palabras cómo lo has resuelto.'}
              </p>
              <button className={s.go} onClick={() => open()}>
                Ver mi temario
              </button>
              <button onClick={() => nav('/play', { replace: true, state: { view: id } })}>Volver al inicio</button>
            </div>
          ) : project ? (
            <Project task={project} busy={busy} save={() => advance('support')} />
          ) : (
            <Practice
              key={run.step}
              seed={today.getTime() + run.step}
              previous={coach.latest(run.mix?.[run.step] ?? run.index)}
              visits={state.positions[run.mix?.[run.step] ?? run.index].visits}
              grade={g}
              mixed={!!run.mix}
              step={run.step + (run.mix ? 1 : 0)}
              q={run.cards[run.step]}
              english={id === 'english'}
              busy={busy}
              advance={advance}
            />
          )}
          {error && <p role="alert">No se pudo guardar. Pulsa de nuevo para intentarlo.</p>}
        </section>
      </Screen>
    </Reader>
  )
}
function Project({ task, busy, save }: { task: string; busy: boolean; save: () => void }) {
  const rate = useSpeed()
  const [made, check] = useState(false),
    [told, tell] = useState(false)
  return (
    <div className={s.center}>
      <Character id="frog" pose="talk" size={104} />
      <h2>Proyecto en familia</h2>
      <p>{task}</p>
      <button onClick={() => void speech.say(task, { rate, force: true, interrupt: true })}>Escuchar</button>
      <label>
        <input type="checkbox" checked={made} onChange={() => check(!made)} /> He hecho el proyecto
      </label>
      <label>
        <input type="checkbox" checked={told} onChange={() => tell(!told)} /> Se lo he explicado a alguien
      </label>
      <button className={s.go} disabled={busy || !made || !told} onClick={save}>
        Guardar proyecto
      </button>
    </div>
  )
}
export function Practice({
  garden = false,
  onSupport,
  visits,
  seed,
  previous,
  grade,
  step,
  q,
  english,
  busy,
  advance,
  mixed,
}: {
  garden?: boolean
  onSupport?: () => void
  visits: number
  seed: number
  previous?: Skill
  grade: number
  mixed: boolean
  step: number
  q: Card
  english: boolean
  busy: boolean
  advance: (outcome: Signal) => void
}) {
  const rate = useSpeed()
  const [revealed, reveal] = useState(false)
  const [value, type] = useState(''),
    [miss, wrong] = useState(''),
    [done, pass] = useState(false),
    [hint, help] = useState(false)
  const reverse = q.why.startsWith(q.answer + ' → ')
  const numeric = !q.options.length
  const task = challenge(q, visits, step, seed, previous)
  const [gate, clear] = useState<Signal>()
  const [compose, record] = useState<Signal>()
  const gated = task.check && !gate
  const reconstruct = (task.mode === 'build' || task.mode === 'write') && !compose
  const written = task.mode === 'write' && grade >= 3 && q.answer.length <= 24 && !reverse
  const signal: Signal =
    gate && gate !== 'ok'
      ? gate
      : compose && compose !== 'ok'
        ? compose
        : miss
          ? numeric
            ? 'calculate'
            : 'link'
          : hint
            ? 'support'
            : 'ok'
  const context = !numeric || !step || hint || (previous === 'calculate' && !mixed)
  const excluded = hint ? q.options.find((o) => o !== q.answer && o !== miss) : undefined
  function check(v: string) {
    if (!v || done) return
    if (v === q.answer || (numeric && Number(v) === Number(q.answer))) pass(true)
    else {
      onSupport?.()
      wrong(v)
      type('')
      if (miss) help(true)
    }
  }
  function listen() {
    speech.stop()
    if (context) void speech.say(q.tip, { rate, force: true })
    void speech.say(q.prompt, { rate, force: true, voice: english && reverse ? 'english' : undefined })
    if (gated) {
      void speech.say(task.check!.ask, { rate, force: true })
      return
    }
    if (reconstruct && !done) {
      void speech.say(written ? 'Escribe tu respuesta' : task.tiles.join('. '), {
        rate,
        force: true,
        voice: english && !reverse ? 'english' : undefined,
      })
      return
    }
    void speech.say(!step || done ? q.answer : q.options.filter((o) => o !== excluded && o !== miss).join('. '), {
      rate,
      force: true,
      voice: english && !reverse ? 'english' : undefined,
    })
  }
  return (
    <div className={s.center}>
      <div className={s.line}>
        <small>{step ? 'Reto ' + step + ' de ' + (mixed ? 3 : 2) : 'Mira el ejemplo'}</small>
        <button onClick={listen}>Escuchar</button>
      </div>
      <h2>{q.title}</h2>
      {previous && !step && <p className={s.coach}>{guide[previous][1]}</p>}
      {context && <p>{q.tip}</p>}
      {reverse && <small>Busca la pista que corresponde a esta respuesta.</small>}
      <strong>{q.prompt}</strong>
      {step > 0 && !done && <Slate />}
      {!step || done ? (
        <>
          <div className={s.answer} role="status">
            {revealed ? 'Solución · ' : done ? '¡Lo tienes! ' : ''}
            {q.answer}
          </div>
          {numeric && <p>{q.why}</p>}
          <button disabled={busy} className={s.go} onClick={() => advance(signal)}>
            {!step
              ? 'Ahora yo'
              : step < (mixed ? 3 : 2)
                ? 'Siguiente reto'
                : mixed
                  ? 'Terminar repaso'
                  : garden
                    ? 'Ir al taller'
                    : 'Terminar tema'}{' '}
            ›
          </button>
        </>
      ) : (
        <>
          {gated ? (
            <Gate
              onMiss={onSupport}
              task={task}
              complete={(outcome) => {
                if (outcome !== 'ok') onSupport?.()
                clear(outcome)
                if (outcome === 'support') help(true)
              }}
            />
          ) : reconstruct ? (
            <Compose
              onMiss={onSupport}
              task={{ ...task, mode: written ? 'write' : 'build' }}
              answer={q.answer}
              complete={(answer, signal) => {
                if (signal !== 'ok') onSupport?.()
                record(signal)
                if (answer) pass(true)
                else help(true)
              }}
            />
          ) : numeric ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                check(value)
              }}
            >
              <input
                aria-label="Tu respuesta"
                inputMode="numeric"
                autoComplete="off"
                maxLength={9}
                value={value}
                onChange={(e) => type(e.target.value.replace(/\D/g, ''))}
              />
              <button className={s.go} disabled={!value}>
                Comprobar
              </button>
            </form>
          ) : (
            q.options.map((o) => (
              <button key={o} className={s.option} disabled={miss === o || excluded === o} onClick={() => check(o)}>
                {o}
              </button>
            ))
          )}
          <div role="status">
            {miss && (
              <p>Prueba otra vez. {numeric ? 'Fíjate en la pista.' : 'Vuelve a leer y compara las opciones.'}</p>
            )}
            {numeric && (miss || hint) && <p>{q.why}</p>}
            {excluded && <p>Podemos descartar «{excluded}».</p>}
          </div>
          {!gated && !reconstruct && !hint && (
            <button
              onClick={() => {
                onSupport?.()
                help(true)
              }}
            >
              Una pista
            </button>
          )}
          {!gated && !reconstruct && hint && numeric && (
            <button
              onClick={() => {
                reveal(true)
                pass(true)
              }}
            >
              Ver la solución
            </button>
          )}
        </>
      )}
    </div>
  )
}
