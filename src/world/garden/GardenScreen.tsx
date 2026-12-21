import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { speech } from '@/audio'
import { Screen, BackButton, Spinner } from '@/ui'
import { useActiveChild, useProgress, useChildren, updateProgress } from '@/data'
import { catalog, lesson } from '@/content/course'
import { localDay } from '@/content/progression'
import { SUBJECTS, type ChildProfile, type SubjectId } from '@/types'
import type { Flags } from '../mail/logic'
import { Practice } from '../course/CourseScreen'
import { coaching, trace, type Signal } from '../course/coaching'
import { entry } from '../course/progress'
import {
  nearExam,
  schoolStops,
  chapters,
  contributed,
  garden,
  itinerary,
  subjectsFor,
  startKey,
  stepKey,
  bloom,
} from './logic'
import { roofs } from './logic'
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
  const flags = { ...stored, ...saved }
  const children = useChildren()
  const peer = child.settings.sharedGarden
    ? children?.find((c) => c.id !== child.id && c.orgId === child.orgId && c.settings.sharedGarden)
    : undefined
  const other = useProgress(peer?.id)
  const [date] = useState(() => new Date())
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
  const team = !!peer && contributed(flags, date) && contributed(other?.flags ?? {}, date)
  const live = playing && active
  const stop = stops[slot]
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
    if (step === 3) keys.push('semilla:' + g + ':' + at + ':' + stop.id + ':' + slot + ':' + ((count + slot) % 3))
    if (last) keys.push(bloom(g, at) + localDay(now) + ':' + path)
    void write(keys, () => {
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
  const mission = active ? stops : preview
  const routeName = (active ? path : route) ? 'La senda de la luna' : 'La senda del sol'
  const seed = at + slot * 71
  const pending = enabled.filter((id) => nearExam(child.settings.garden?.[g]?.[id], date))
  function start(list: typeof stops) {
    if (list.length) void write([startKey(g, moment().getTime(), list, route)], () => play(true))
  }
  return (
    <Screen className={paper.page + ' ' + s.page}>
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
              <progress value={current + 1} max={stops.length * 4} />
            </div>
            {step === 3 ? (
              <Workshop
                id={stop.id}
                g={g}
                seed={seed}
                number={count + slot}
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
                garden
              />
            )}
          </div>
        ) : (
          <>
            <Landscape pet={pet} count={count} roof={roof} path={active ? path : route} rainbow={team} quiet={false} />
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
                <button className={s.gold} onClick={() => finish(undefined)}>
                  Volver a mi jardín
                </button>
                <button onClick={leave}>Terminar por hoy</button>
              </div>
            ) : (
              <>
                <div className={s.story}>
                  <small>
                    Capítulo {chapter + 1} · {routeName}
                  </small>
                  <h2>{title}</h2>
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
                {!active &&
                  pending.map((id) => (
                    <button key={id} disabled={busy} onClick={() => start(schoolStops(child, id, flags, date))}>
                      Preparar examen de {label(id)} · {schoolStops(child, id, flags, date).length} temas ›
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
                        <button disabled={busy} onClick={() => void write(['pausa:' + g + ':' + at], () => ask(false))}>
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
                    ? '¡El arcoíris es vuestro!'
                    : peer
                      ? 'Una misión de cada perfil esta semana hará aparecer el arcoíris.'
                      : 'En familia podéis activar el arcoíris en otro perfil.'}
                </p>
              )}
            </details>
          </>
        )}
        {error && <p role="alert">No se pudo guardar. Vuelve a pulsar para intentarlo.</p>}
      </section>
    </Screen>
  )
}
