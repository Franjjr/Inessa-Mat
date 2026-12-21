import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { speech } from '@/audio'
import { Screen, BackButton, Spinner } from '@/ui'
import { useActiveChild, useProgress, useChildren, usePlaySession, updateProgress } from '@/data'
import { catalog, lesson } from '@/content/course'
import { localDay } from '@/content/progression'
import { SUBJECTS, type ChildProfile, type SubjectId } from '@/types'
import type { Flags } from '../mail/logic'
import { Practice } from '../course/CourseScreen'
import { coaching, trace, type Signal } from '../course/coaching'
import { entry } from '../course/progress'
import {
  roofs,
  decoration,
  nearExam,
  schoolStops,
  chapters,
  teamStory,
  garden,
  itinerary,
  subjectsFor,
  startKey,
  stepKey,
  bloom,
} from './logic'
import { useGardenDay } from './useGardenDay'
import { useMarkers } from './useMarkers'
import { Landscape } from './Landscape'
import { Reader, ReadAlong } from './Reader'
import { Workshop } from './Workshop'
import s from './garden.module.css'
import paper from '../course/course.module.css'

export default function GardenScreen() {
  const { child, loading } = useActiveChild()
  const progress = useProgress(child?.id)
  if (loading || (child && !progress)) return <Spinner />
  if (!child || !progress) return <Navigate replace to="/play" />
  const g = child.grade ?? 3
  return (
    <Reader id={child.id} key={child.id + ':' + g}>
      <Mission child={child} flags={progress.flags ?? {}} g={g} />
    </Reader>
  )
}
const moment = () => new Date()
const label = (id: SubjectId) => SUBJECTS.find((x) => x.id === id)!.name
function Mission({ child, flags: stored, g }: { child: ChildProfile; flags: Flags; g: number }) {
  const nav = useNavigate()
  const [saved, remember] = useState<Flags>({})
  const { markers, mark, failed, flush } = useMarkers(child.id)
  const flags = { ...stored, ...saved, ...markers }
  const children = useChildren()
  const peer = child.settings.sharedGarden
    ? children?.find((c) => c.id !== child.id && c.orgId === child.orgId && c.settings.sharedGarden)
    : undefined
  const other = useProgress(peer?.id)
  const date = useGardenDay()
  const [minutes, choose] = useState(() =>
    [5, 10, 15, 20].includes(child.settings.sessionMinutes) ? child.settings.sessionMinutes : 10,
  )
  const [picked, pick] = useState<SubjectId>()
  const [error, warn] = useState(false),
    [busy, lock] = useState(false)
  const [playing, play] = useState(false)
  const [finished, finish] = useState<number>()
  const [confirm, ask] = useState(false)
  const enabled = subjectsFor(child, flags)
  const { active, at, path, stops, results, flowers, chapter } = garden(flags, g, enabled)
  const only = picked && enabled.includes(picked) ? picked : undefined
  const preview = itinerary(child, flags, date, minutes / 5, only)
  const current = results.length
  const step = current % 4,
    slot = Math.floor(current / 4)
  const [route, select] = useState(path)
  const [roof, paint] = useState(() =>
    Number(
      Object.keys(flags)
        .filter((k) => flags[k] && k.startsWith('techo:'))
        .sort()
        .at(-1)
        ?.split(':')[2] ?? 0,
    ),
  )
  const [title, intro] = chapters[chapter]
  const jointStory = peer ? teamStory(flags, other?.flags ?? {}, date) : ''
  const team = !!jointStory
  const live = playing && active
  const stop = stops[slot]
  const session = usePlaySession(live && stop ? child.id : null, stop?.id ?? 'math')
  const helpKey = 'ayuda:' + g + ':' + at + ':' + current
  const support = () => mark(helpKey)
  useEffect(() => {
    window.scrollTo(0, 0)
    return () => speech.stop()
  }, [live, current, finished])
  async function write(keys: string[], next: () => void) {
    if (busy) return
    lock(true)
    warn(false)
    try {
      const patch = Object.fromEntries(keys.map((k) => [k, true]))
      await updateProgress(child.id, (p) => ({ ...p, flags: { ...p.flags, ...patch } }))
      remember((old) => ({ ...old, ...patch }))
      next()
    } catch {
      warn(true)
    } finally {
      lock(false)
    }
  }
  function advance(result: Signal) {
    if (result === 'ok' && flags[helpKey]) result = 'support'
    const now = moment()
    const keys = [stepKey(g, at, current) + result]
    if (step === 2) {
      const outcomes = [results[current - 1], result]
      keys.push(
        entry(
          g,
          stop.id,
          now,
          stop.index,
          outcomes.every((o) => o === 'ok'),
        ),
        trace(g, stop.id, now, stop.index, outcomes),
      )
    }
    const last = current === stops.length * 4 - 1
    if (step === 3)
      keys.push(['tallerHecho', g, stop.id, at, slot, localDay(now), stop.index, Number(result === 'ok')].join(':'))
    if (step === 3) keys.push('semilla:' + g + ':' + at + ':' + stop.id + ':' + slot + ':' + ((count + slot) % 3))
    if (last) keys.push(bloom(g, at) + localDay(now) + ':' + path)
    void write(keys, () => {
      if (step === 1 || step === 2) {
        session.current.attempts++
        if (result === 'ok') session.current.correct++
      }
      if (last) {
        finish(chapter)
        play(false)
      }
    })
  }
  function leave() {
    if (busy) return
    if (live) play(false)
    else nav('/play', { replace: true })
  }
  if (!enabled.length) return <Navigate to="/play" replace />
  const pet = child.companion
  const count = flowers.length
  const ornament = decoration(flags, g)
  const ornaments = ['Nido', 'Farol', 'Molinillo']
  const choices = count >= 6 && (
    <div className={s.buttons} role="group" aria-label="Adorno del jardín">
      {ornaments.map((name, i) => (
        <button
          key={name}
          disabled={busy}
          aria-pressed={i === ornament}
          onClick={() => void write(['adorno:' + g + ':' + Date.now() + ':' + i], () => {})}
        >
          {name}
        </button>
      ))}
    </div>
  )
  const mission = active ? stops : preview
  const routeName = (active ? path : route) ? 'La senda de la luna' : 'La senda del sol'
  const seed = at + slot * 71
  const pending = enabled.filter((id) => nearExam(child.settings.garden?.[g]?.[id], date))
  function start(list: typeof stops) {
    if (list.length) void write([startKey(g, moment().getTime(), list, route)], () => play(true))
  }
  return (
    <Screen className={paper.page + ' ' + s.page}>
      <button
        className={s.jump}
        aria-label="Ver lo de abajo"
        onClick={() => window.scrollTo(0, document.documentElement.scrollHeight)}
      >
        Bajar ↓
      </button>
      <header>
        <BackButton label={live ? 'Guardar y salir' : 'Inicio'} onClick={leave} />
        <h1>El jardín de Lumi</h1>
      </header>
      <section className={paper.sheet + ' ' + s.sheet}>
        {live && stop ? (
          <div key={at + '-' + current} className={s.stop}>
            <div className={s.progress}>
              <span>
                Parada {slot + 1} de {stops.length} · {label(stop.id)}
              </span>
              <progress aria-label="Avance de la misión" value={current + 1} max={stops.length * 4} />
            </div>
            {step === 3 ? (
              <Workshop
                g={g}
                seed={seed}
                stop={stop}
                onSupport={support}
                complete={(clean) => advance(clean ? 'ok' : 'support')}
                busy={busy}
              />
            ) : (
              <Practice
                step={step}
                seed={seed}
                visits={stop.visits}
                previous={coaching(flags, g, stop.id, date).latest(stop.index)}
                grade={g}
                mixed={false}
                q={lesson(stop.id, g, stop.index, seed, stop.visits, stop.level)[step]}
                english={stop.id === 'english'}
                busy={busy}
                advance={advance}
                onSupport={support}
                garden
              />
            )}
          </div>
        ) : (
          <>
            <Landscape
              pet={pet}
              count={count}
              roof={roof}
              path={active ? path : route}
              rainbow={team}
              quiet={false}
              choice={ornament}
            />
            {finished !== undefined ? (
              <div className={s.work}>
                <h2>¡Ha florecido el jardín!</h2>
                <ReadAlong
                  text={
                    chapters[finished][2] +
                    ' ' +
                    (path ? 'La luna ha encendido las ventanas.' : 'El sol ha despertado a las abejas.')
                  }
                />
                {count === 6 && (
                  <>
                    <p>¡Has abierto el camino a las islas! Elige un adorno para tu jardín.</p>
                    {choices}
                  </>
                )}
                {count === 12 && <p>¡La orquesta te regala una guirnalda! Cada flor añadirá un banderín.</p>}
                {team && <p>¡El arcoíris es vuestro! {jointStory}</p>}
                <button className={s.gold} onClick={() => finish(undefined)}>
                  Volver a mi jardín
                </button>
                <button onClick={leave}>Terminar por hoy</button>
              </div>
            ) : (
              <>
                <button
                  disabled={busy}
                  className={s.gold}
                  onClick={() => {
                    ask(false)
                    if (active) play(true)
                    else start(preview)
                  }}
                >
                  {active ? 'Continuar en la parada ' + (slot + 1) : 'Empezar misión · unos ' + minutes + ' min'} ›
                </button>
                {child.settings.sharedGarden && peer && (
                  <p className={s.team}>
                    {jointStory ||
                      'Cada una puede elegir Sol o Luna en Mi casita. Juntad dos caminos esta semana para descubrir vuestra historia.'}
                  </p>
                )}
                <button onClick={()=>nav('/play/islas')}>Explorar las islas de Lumi ›</button>
                <div className={s.story}>
                  <small>
                    Capítulo {chapter + 1} · {routeName}
                  </small>
                  <h2>{title}</h2>
                  {count >= 6 && (
                    <small>
                      {ornaments[ornament]} · {count} flores · Vuelta {Math.floor(count / chapters.length) + 1}
                    </small>
                  )}
                  <ReadAlong text={pet.name + ' te espera. ' + intro} />
                </div>
                {!active && (
                  <div className={s.options}>
                    <div role="group" aria-label="Duración aproximada">
                      {[5, 10, 15, 20].map((n) => (
                        <button key={n} aria-pressed={minutes === n} onClick={() => choose(n)}>
                          {n} min
                        </button>
                      ))}
                    </div>
                    <label>
                      Quiero explorar{' '}
                      <select value={only ?? ''} onChange={(e) => pick((e.target.value as SubjectId) || undefined)}>
                        <option value="">Todas mis materias</option>
                        {enabled.map((id) => (
                          <option key={id} value={id}>
                            {label(id)}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}
                <ol className={s.stops}>
                  {mission.map(({ id, index }, i) => (
                    <li key={i} data-active={i === (active ? slot : 0)}>
                      <b>{active && i < slot ? '✓' : i + 1}</b>
                      <span>
                        {label(id)} · {catalog(id, g)[index]}
                      </span>
                    </li>
                  ))}
                </ol>
                {!active &&
                  pending.map((id) => {
                    const list = schoolStops(child, id, flags, date)
                    const total = child.settings.garden?.[g]?.[id]?.topics.length ?? 0
                    return (
                      <button key={id} disabled={busy} onClick={() => start(list)}>
                        Preparar examen de {label(id)} · {list.length}
                        {total > list.length ? ' de ' + total : ''} {list.length === 1 ? 'tema' : 'temas'} ›
                      </button>
                    )
                  })}
                {!active &&
                  child.settings.exams
                    ?.filter((e) => enabled.includes(e.subject) && e.date >= localDay(date))
                    .map((e) => (
                      <button key={e.id} onClick={() => nav('/play/examen/' + e.id)}>
                        Preparar examen de {label(e.subject)} · Temario del cole ·{' '}
                        {e.date.split('-').reverse().join('/')} ›
                      </button>
                    ))}
                {active && (
                  <div className={s.buttons}>
                    {!confirm ? (
                      <button onClick={() => ask(true)}>Cambiar misión</button>
                    ) : (
                      <>
                        <p>Conservarás los temas terminados. Se cerrará la parada en curso.</p>
                        <button onClick={() => ask(false)}>Seguir con esta</button>
                        <button
                          disabled={busy}
                          onClick={() => {
                            mark('pausa:' + g + ':' + at)
                            ask(false)
                          }}
                        >
                          Cerrar misión
                        </button>
                      </>
                    )}
                  </div>
                )}
              </>
            )}
            <details>
              <summary>
                Mi casita · {count} {count === 1 ? 'flor' : 'flores'}
              </summary>
              {choices}
              <p>Elige el color del tejado. Con tres flores la chimenea cobra vida.</p>
              <div className={s.buttons}>
                {roofs.map((c, i) => (
                  <button
                    key={c}
                    disabled={busy}
                    aria-pressed={roof === i}
                    onClick={() => void write(['techo:' + moment().getTime() + ':' + i], () => paint(i))}
                  >
                    <span style={{ color: c }}>⬤</span> {['Coral', 'Menta', 'Violeta'][i]}
                  </button>
                ))}
              </div>
              {!active && (
                <>
                  <p>Elige por dónde empieza la próxima historia.</p>
                  <div className={s.buttons}>
                    {['Sol', 'Luna'].map((name, i) => (
                      <button key={name} aria-pressed={route === i} onClick={() => select(i)}>
                        {name}
                      </button>
                    ))}
                  </div>
                </>
              )}
              <h3>Mi colección</h3>
              {enabled.map((id) => {
                const seeds = Object.keys(flags).filter(
                  (k) => flags[k] && k.startsWith('semilla:' + g + ':') && k.split(':')[3] === id,
                )
                const types = new Set(seeds.map((k) => +k.split(':')[5]))
                const collectibles = {
                  math: ['Girasol', 'Tulipán', 'Margarita'],
                  science: ['Roble', 'Pino', 'Sauce'],
                  history: ['Ámbar', 'Cuarzo', 'Jaspe'],
                  language: ['Alondra', 'Mirlo', 'Jilguero'],
                  english: ['Apple', 'Cherry', 'Pear'],
                }
                return (
                  <p key={id}>
                    {label(id)} ·{' '}
                    {types.size
                      ? Array.from(types)
                          .map((i) => collectibles[id][i])
                          .join(' · ')
                      : 'Una semilla por descubrir'}
                  </p>
                )
              })}
              <p>Recuerdos del jardín</p>
              {chapters.map(
                ([name], i) =>
                  i < count && (
                    <p key={name}>
                      {flowers[i].endsWith(':1') ? '☾' : '☀'} {name} · {chapters[i][2]}
                    </p>
                  ),
              )}
              {child.settings.sharedGarden && (
                <p>
                  {team
                    ? '¡El arcoíris es vuestro! ' + jointStory
                    : peer
                      ? 'Una misión de cada perfil esta semana hará aparecer el arcoíris.'
                      : 'En familia podéis activar el arcoíris en otro perfil.'}
                </p>
              )}
            </details>
          </>
        )}
        {failed && <button onClick={() => void flush()}>Hay cambios pendientes. Volver a guardar</button>}
        {error && <p role="alert">No se pudo guardar. Vuelve a pulsar para intentarlo.</p>}
      </section>
      <button className={s.jumpBack} onClick={() => window.scrollTo(0, 0)}>
        ↑ Subir
      </button>
    </Screen>
  )
}
