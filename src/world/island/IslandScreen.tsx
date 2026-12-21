import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { BackButton, Screen, Spinner } from '@/ui'
import { Character } from '@/art'
import { useActiveChild, useChildren, useProgress, usePlaySession, updateProgress } from '@/data'
import { speech } from '@/audio'
import { localDay } from '@/content/progression'
import { createRng, shuffle } from '@/engine/rng'
import { SUBJECTS, type SubjectId, type ChildProfile } from '@/types'
import { allowed, type Flags } from '../mail/logic'
import { guide, trace, type Signal } from '../course/coaching'
import { ReadAlong, Reader } from '../garden/Reader'
import { Slate } from '../garden/Slate'
import { useGardenDay } from '../garden/useGardenDay'
import { week } from '../garden/logic'
import { designText } from './design'
import { Studio } from './Studio'
import { useSpeed } from '../garden/speed'
import { Atlas } from './Atlas'
import { Model } from './Model'
import { places, voyages, puzzle, projects, ladder, focus } from './content'
import { depart, prefix, journal, records, voyage, progress, type Trip } from './progress'
import s from './island.module.css'

export default function IslandScreen() {
  const { child, loading } = useActiveChild()
  const data = useProgress(child?.id)
  if (loading || (child && !data)) return <Spinner />
  if (!child || !data) return <Navigate replace to="/play" />
  return (
    <Reader id={child.id} key={child.id + ':' + child.grade}>
      <Island child={child} stored={data.flags ?? {}} />
    </Reader>
  )
}
const moment = () => new Date()
const name = (id: SubjectId) => SUBJECTS.find((x) => x.id === id)!.name
const tokens = ['Caracola', 'Estrella', 'Hoja']
const links = [
  [
    'El mapa está roto. Buscad el fragmento junto a las huellas.',
    'Una ballena canta bajo el agua. Seguid el eco para localizar la isla.',
  ],
  [
    'El viento mueve las aspas. Buscad cómo llevar energía al faro.',
    'La corriente arrastra la barca. Necesitamos una señal en la orilla.',
  ],
  ['Los pájaros buscan refugio entre las ramas.', 'Preparad un rincón con comida para el viaje.'],
]
const discoveries: Record<SubjectId, string[]> = {
  math: [
    'Ya tenemos provisiones para buscar el mapa.',
    'Los faroles están listos para iluminar la ruta.',
    'Hay sitio para las aves que vuelven.',
  ],
  language: [
    'La nota de Nora señala el puerto.',
    'El relato de Teo nos recuerda para qué encender el faro.',
    'Vera nos enseña a dejar espacio a las aves.',
  ],
  english: [
    'Una viajera nos entrega la pista de la caja.',
    'El piloto ha enviado una señal desde el aire.',
    'En el equipaje encontramos una invitación.',
  ],
  science: [
    'En la arena del filtro apareció un trocito de mapa.',
    '¡La luz del faro atraviesa la niebla!',
    'Las plantas del refugio ya tienen luz.',
  ],
  history: [
    'Un documento del museo guarda el perfil de la isla.',
    'En el archivo encontramos los planos del faro.',
    'El museo presta un recuerdo para la fiesta.',
  ],
}
function Island({ child, stored }: { child: ChildProfile; stored: Flags }) {
  const nav = useNavigate()
  const today = useGardenDay()
  const [saved, remember] = useState<Flags>({})
  const flags = { ...stored, ...saved }
  const g = child.grade ?? 3
  const ids = allowed(child, flags).map((x) => x.id)
  const trip = voyage(flags, g)
  const book = records(flags, g)
  const [selected, select] = useState<SubjectId>()
  const [busy, lock] = useState(false),
    [error, warn] = useState(false)
  const children = useChildren()
  const peer = child.settings.sharedGarden
    ? children?.find((c) => c.id !== child.id && c.orgId === child.orgId && c.settings.sharedGarden)
    : undefined
  const other = useProgress(peer?.id)
  const recent = (list: ReturnType<typeof records>) =>
    list.filter((x) => x.day >= week(today) && x.day <= localDay(today)).at(-1)
  const mine = recent(book),
    theirs = peer && recent(records(other?.flags ?? {}))
  const team = !!(mine && theirs)
  const completed = book.filter((x) => x.stamp === trip?.stamp)
  const done = ids.every((id) => completed.some((r) => r.id === id))
  const [newTrip, choose] = useState(false)
  const current = newTrip ? undefined : trip
  const story = current?.story ?? (trip ? (trip.story + 1) % voyages.length : 0)
  const tale = voyages[story]
  const id = selected && ids.includes(selected) ? selected : undefined
  const at = current?.stamp ?? 0
  const finished = completed.some((x) => x.id === id)
  const session = usePlaySession(id && !finished ? child.id : null, id ?? 'math')
  const outcomes = id ? progress(flags, g, at, id) : []
  const step = outcomes.length
  useEffect(() => {
    window.scrollTo(0, 0)
    return () => speech.stop()
  }, [at, id, step, finished, newTrip])
  if (!ids.length) return <Navigate replace to="/play" />
  async function write(keys: string[], next?: () => void) {
    if (busy) return
    lock(true)
    warn(false)
    const patch = Object.fromEntries(keys.map((k) => [k, true]))
    try {
      await updateProgress(child.id, (p) => ({ ...p, flags: { ...p.flags, ...patch } }))
      remember((old) => ({ ...old, ...patch }))
      next?.()
    } catch {
      warn(true)
    } finally {
      lock(false)
    }
  }
  function start(path: number) {
    const route = { path, story, stamp: moment().getTime() }
    void write([depart(g, route)], () => {
      choose(false)
      select(undefined)
    })
  }
  function back() {
    if (busy) return
    if (id) select(undefined)
    else if (newTrip) choose(false)
    else nav('/play', { replace: true })
  }
  function open(subject: SubjectId) {
    if (!busy) select(subject)
  }
  return (
    <Screen className={s.page}>
      <header>
        <BackButton label={id ? 'Mapa' : newTrip ? 'Volver' : 'Inicio'} onClick={back} />
        <h1>Las islas de Lumi</h1>
      </header>
      <section className={s.paper}>
        {id && current ? (
          finished ? (
            <div className={s.play}>
              <Character id="owl" size={98} pose="cheer" />
              <h2>{places[id]} · ¡Lo has conseguido!</h2>
              <ReadAlong text={discoveries[id][story]} />
              <ReadAlong english={id === 'english'} text={designText(id, completed.find((x) => x.id === id)!.design)} />
              <p>Recuerdo · {tokens[completed.find((x) => x.id === id)!.token]}</p>
              <button className={s.sun} onClick={back}>
                {done ? 'Descubrir el final' : 'Volver al mapa'} ›
              </button>
            </div>
          ) : (
            <Station
              key={at + id + step}
              id={id}
              g={g}
              r={current}
              flags={flags}
              step={step}
              busy={busy}
              save={write}
              advance={(signal) => {
                void write([prefix(g, at, id) + step + ':' + signal], () => {
                  session.current.attempts++
                  if (signal === 'ok') session.current.correct++
                })
              }}
              create={(token, design) => {
                const now = moment()
                void write([
                  journal(g, id, current, now, outcomes, token, design),
                  trace(g, id, now, -10 - story, outcomes),
                ])
              }}
            />
          )
        ) : (
          <>
            <div className={s.title}>
              <small>
                Viaje {story + 1} · {g}.º de Primaria
              </small>
              <h2>{tale.title}</h2>
            </div>
            <Atlas
              ids={ids}
              visited={book.map((x) => x.id)}
              completed={current ? completed.map((x) => x.id) : []}
              partner={team}
              night={!!current?.path}
              select={current ? open : undefined}
            />
            {!current ? (
              <div className={s.play}>
                <ReadAlong text={tale.start} />
                <div className={s.flex}>
                  {tale.paths.map((path, i) => (
                    <button key={path} disabled={busy} className={s.sun} onClick={() => start(i)}>
                      {path} ›
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className={s.play}>
                  <small>
                    {tale.paths[current.path]} · {completed.filter((e) => ids.includes(e.id)).length} de {ids.length}{' '}
                    {ids.length === 1 ? 'lugar' : 'lugares'}
                  </small>
                  {done ? (
                    <>
                      <h2>{tale.treasure}</h2>
                      <ReadAlong text={tale.end[current.path]} />
                      <button className={s.sun} onClick={() => choose(true)}>
                        Siguiente viaje ›
                      </button>
                    </>
                  ) : (
                    <>
                      <p>{links[story][current.path]} Elige un lugar para continuar.</p>
                      <div className={s.routes}>
                        {ids.map((subject) => (
                          <button key={subject} onClick={() => open(subject)}>
                            <b>{name(subject)}</b>
                            <span>
                              {completed.some((c) => c.id === subject)
                                ? '✓ Ver recuerdo'
                                : progress(flags, g, at, subject).length
                                  ? 'Continuar ›'
                                  : places[subject] + ' ›'}
                            </span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
                {peer && (
                  <aside>
                    {team
                      ? '¡El barco de las dos ha llegado! Unid ' +
                        tokens[mine.token].toLowerCase() +
                        ' y ' +
                        tokens[theirs.token].toLowerCase() +
                        ' en un cuento. Una empieza y la otra inventa el final.'
                      : 'Cada una puede descubrir un lugar esta semana. Juntas traeréis el barco al puerto.'}
                  </aside>
                )}
              </>
            )}
            {!!book.length && (
              <details>
                <summary>
                  Mi cuaderno de viajes · {book.length} {book.length === 1 ? 'recuerdo' : 'recuerdos'}
                </summary>
                {ids.map((sub) => {
                  const collection = book.filter((e) => e.id === sub)
                  return (
                    <p key={sub}>
                      <b>{places[sub]}</b> ·{' '}
                      {collection.length
                        ? Array.from(new Set(collection.map((e) => tokens[e.token]))).join(' · ')
                        : 'Por explorar'}
                    </p>
                  )
                })}
                {book
                  .filter((x) => ids.includes(x.id))
                  .slice()
                  .reverse()
                  .map((x) => (
                    <p key={x.at}>
                      {x.day} · {places[x.id]} · {designText(x.id, x.design)}
                    </p>
                  ))}
                {voyages.map((v, i) =>
                  [0, 1].map((path) => {
                    const trips = book.filter((e) => e.story === i && e.path === path)
                    return trips.length ? (
                      <p key={i + '-' + path}>
                        {v.title} · {v.paths[path]} · {trips.length} {trips.length === 1 ? 'visita' : 'visitas'}
                      </p>
                    ) : null
                  }),
                )}
              </details>
            )}
          </>
        )}
        {busy && <small role="status">Guardando…</small>}
        {error && <p role="alert">No se ha podido guardar. Vuelve a pulsar.</p>}
      </section>
    </Screen>
  )
}
function Station({
  id,
  g,
  r,
  flags,
  step,
  busy,
  save,
  advance,
  create,
}: {
  id: SubjectId
  g: number
  r: Trip
  flags: Flags
  step: number
  busy: boolean
  save: (keys: string[]) => Promise<void>
  advance: (s: Signal) => void
  create: (n: number, design: number) => void
}) {
  const t = r.story
  const past = records(flags, g, id).filter((e) => e.stamp < r.stamp)
  const last = past.at(-1)
  const seed = r.stamp + (r.path ? 937 : 0)
  const advanced = !!last && last.signals.every((x) => x === 'ok')
  const q = puzzle(id, g, t, seed, advanced, r.path)
  const key = ['apoyoIsla', g, r.stamp, id, step].join(':')
  const [help, setHelp] = useState(flags[key] ? 1 : 0)
  const [ok, accept] = useState(false)
  const [text, type] = useState('')
  const speed = useSpeed()
  const [design, change] = useState(0)
  const [token, pick] = useState(0)
  const listenKey = 'audio:' + g + ':' + r.stamp + ':' + id
  const [listenOnly, hide] = useState(() => {
    try {
      return sessionStorage.getItem(listenKey) === '1'
    } catch {
      return false
    }
  })
  const signal: Signal =
    step === 0
      ? 'detail'
      : step === 1
        ? q.skill
        : step === 2
          ? id === 'math'
            ? 'calculate'
            : q.mode === 'order'
              ? 'recall'
              : 'link'
          : 'check'
  const support = help > 0 || !!flags[key]
  const struggled = last && last.signals[step] && last.signals[step] !== 'ok'
  function hint() {
    setHelp((n) => n + 1)
    if (!flags[key]) void save([key])
  }
  function check(correct: boolean) {
    if (correct) accept(true)
    else hint()
  }
  function options(right: string, wrong: string) {
    return (
      <div className={s.flex}>
        {shuffle(createRng(seed + step), [right, wrong]).map((x) => (
          <button key={x} disabled={busy} onClick={() => check(x === right)}>
            {x}
          </button>
        ))}
      </div>
    )
  }
  const find = {
    math: q.right.startsWith('Multiplicar')
      ? 'Señala cuántos objetos hay en cada caja.'
      : 'Señala qué cambia en el puesto.',
    science: [
      'Señala qué queremos retener y qué queremos dejar pasar.',
      '¿Qué falta en el circuito? Señala la frase.',
      '¿Qué cambia entre las dos plantas?',
    ][t],
    english: 'Señala la frase que dice dónde está el objeto.',
    history: q.ask + ' Señala la frase con ese hecho.',
    language: 'Señala la frase que explica qué quería conseguir el personaje.',
  }[id]
  const creation = projects[id][Math.floor((g - 1) / 2)]
  function download() {
    const url = URL.createObjectURL(
      new Blob([places[id] + ' · ' + voyages[t].title + '\n' + creation + '\n\n' + text], {
        type: 'text/plain;charset=utf-8',
      }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'mi-viaje.txt'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }
  return (
    <div className={s.play}>
      <small>
        {name(id)} · {step + 1} de 5 · {['Busca la pista', 'Piensa', 'Prueba', 'Enseña a Lumi', 'Crea'][step]}
      </small>
      <progress aria-label="Pasos completados" value={step} max={5} />
      <h2>{q.title}</h2>
      {step < 4 && (
        <>
          {step === 1 && <p>{links[t][r.path]}</p>}
          {id === 'english' && step < 3 && (
            <button
              onClick={() => {
                hide(!listenOnly)
                try {
                  sessionStorage.setItem(listenKey, listenOnly ? '0' : '1')
                } catch {
                  /* In private mode the setting only lasts for this step. */
                }
              }}
            >
              {listenOnly ? 'Mostrar el texto' : 'Probar solo con audio'}
            </button>
          )}
          {step > 0 && (!listenOnly || step === 3) ? (
            <div className={s.note} lang={q.english ? 'en' : 'es'}>
              {q.lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          ) : null}
          <button
            onClick={() =>
              void speech.say(q.lines.map((l, i) => (listenOnly ? i + 1 + '. ' + l : l)).join(' '), {
                force: true,
                interrupt: true,
                rate: speed,
                voice: q.english ? 'english' : undefined,
              })
            }
          >
            Escuchar el mensaje
          </button>
          {struggled && <p className={s.tip}>La última vez practicamos este paso. {guide[signal][1]}</p>}
        </>
      )}
      {ok ? (
        <>
          <p role="status" className={s.tip}>
            ¡Bien visto! {[q.evidence, q.right, q.reason, q.why][step]}
          </p>
          <button disabled={busy} className={s.sun} onClick={() => advance(support ? signal : 'ok')}>
            Seguir ›
          </button>
        </>
      ) : (
        <>
          {step === 0 && (
            <>
              <ReadAlong text={find} />
              <div className={s.flex}>
                {q.lines.map((l, i) => (
                  <button
                    key={l}
                    disabled={busy}
                    lang={q.english ? 'en' : 'es'}
                    onClick={() => check(l === q.evidence)}
                  >
                    {listenOnly ? 'Frase ' + (i + 1) : l}
                  </button>
                ))}
              </div>
            </>
          )}
          {step === 1 && (
            <>
              <ReadAlong text={q.ask} />
              {options(q.right, q.other)}
            </>
          )}
          {step === 2 && (
            <>
              <ReadAlong text={q.action} />
              <Model q={q} t={t} busy={busy} answer={check} />
            </>
          )}
          {step === 3 && (
            <>
              <Character id="owl" size={86} pose="happy" />
              <p>Lumi dice…</p>
              <ReadAlong text={q.falseClaim} english={id === 'english'} />
              <strong>¿Cómo le explicarías su error?</strong>
              {options(q.why, q.mistake)}
            </>
          )}
          {step === 4 ? (
            <>
              <ReadAlong text={creation} />
              <Studio id={id} code={design} change={change} />
              <Slate />
              <textarea
                aria-label="Mi creación"
                placeholder="Puedes escribir aquí o contarlo en voz alta."
                maxLength={700}
                value={text}
                onChange={(e) => type(e.target.value)}
              />
              <small>
                El texto y el dibujo se borran al salir. Se guardan tus elecciones del taller y el recuerdo.
              </small>
              {!!text.trim() && <button onClick={download}>Guardar mi texto en este dispositivo</button>}
              <p>Elige tu recuerdo</p>
              <div className={s.flex}>
                {tokens.map((x, i) => (
                  <button key={x} aria-pressed={i === token} onClick={() => pick(i)}>
                    {x}
                  </button>
                ))}
              </div>
              <button className={s.sun} disabled={busy} onClick={() => create(token, design)}>
                Guardar recuerdo ›
              </button>
            </>
          ) : (
            <>
              {support && (
                <p role="status" className={s.tip}>
                  {step === 0 ? ladder[g - 1] : focus[id][step - 1] + '. '}
                  {q.hint} {help > 1 ? q.model : ''}{' '}
                  {help >= 3 ? 'Pruébalo con esta guía. ' + [q.evidence, q.right, q.reason, q.why][step] : ''}
                </p>
              )}
              <button disabled={busy} onClick={hint}>
                {support ? 'Otra pista' : 'Una pista'}
              </button>
            </>
          )}
        </>
      )}
    </div>
  )
}
