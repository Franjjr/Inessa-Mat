import { useSpeed } from '../garden/speed'
import { useEffect, useState } from 'react'
import { ReadAlong } from '../garden/Reader'
import { Vignette } from './Vignette'
import { Character } from '@/art'
import { speech } from '@/audio'
import { reading, type Skill } from '@/content/course/reading'
import type { SubjectId } from '@/types'
import { guide, trace, type Signal } from './coaching'
import { updateProgress } from '@/data'
import s from './course.module.css'

export function Story({
  id,
  g,
  term,
  childId,
  level,
  previous,
  back,
  complete,
}: {
  id: SubjectId
  g: number
  term: number
  childId: string
  level: number
  previous?: Skill
  back: () => void
  complete: () => void
}) {
  const rate = useSpeed()
  const [story] = useState(() => reading(id, g, term, Date.now(), level))
  const [listenOnly, toggle] = useState(false)
  const [marked, mark] = useState<number[]>([])
  const [marks, record] = useState<Signal[]>([])
  const [error, warn] = useState(false),
    [busy, lock] = useState(false)
  const q = story.questions[marks.length]
  useEffect(() => {
    window.scrollTo(0, 0)
    return () => speech.stop()
  }, [q])
  async function next(outcome: Signal) {
    if (busy) return
    const all = [...marks, outcome]
    if (all.length === story.questions.length) {
      lock(true)
      warn(false)
      const key = trace(g, id, new Date(), -1 - term, all)
      try {
        await updateProgress(childId, (p) => ({ ...p, flags: { ...p.flags, [key]: true } }))
      } catch {
        warn(true)
        return
      } finally {
        lock(false)
      }
    }
    record(all)
  }
  function read() {
    speech.stop()
    void speech.say(story.lines.join(' '), { rate, force: true, voice: story.english ? 'english' : undefined })
    if (q) {
      void speech.say(q.ask, { rate, force: true })
      if (q.skill !== 'proof' && q.options.length && level === 0)
        void speech.say(q.options.join('. '), { rate, force: true })
    }
  }
  return (
    <div className={s.center}>
      <div className={s.line}>
        <small>{term + 1}.º trimestre · Lectura</small>
        <button onClick={read}>Escuchar</button>
      </div>
      <Vignette id={id} g={g} t={term} title={story.title} />
      {story.english && (
        <button
          onClick={() => {
            if (!listenOnly) read()
            toggle(!listenOnly)
          }}
        >
          {listenOnly ? 'Mostrar el texto' : 'Probar solo con audio'}
        </button>
      )}
      {(!listenOnly || q?.skill === 'proof') && (
        <div className={s.text} lang={story.english ? 'en' : 'es'}>
          {story.lines.map((l, i) => (
            <p
              key={l}
              style={marked.includes(i) ? { background: '#ffe198', color: '#38294d', borderRadius: 8 } : undefined}
            >
              <b>{i + 1}</b>
              {l}
            </p>
          ))}
        </div>
      )}
      {!listenOnly && (
        <details>
          <summary>Leer con ayuda</summary>
          <p>Señala las frases que te ayudan. Puedes quitar las marcas al volver a tocarlas.</p>
          <div className={s.line} style={{ flexWrap: 'wrap' }}>
            {story.lines.map((l, i) => (
              <button
                key={l}
                aria-pressed={marked.includes(i)}
                onClick={() => mark(marked.includes(i) ? marked.filter((n) => n !== i) : [...marked, i])}
              >
                {marked.includes(i) ? '✓ ' : ''}Frase {i + 1}
              </button>
            ))}
          </div>
          <ReadAlong text={story.lines.join(' ')} english={story.english} />
        </details>
      )}
      {q ? (
        <Step
          key={marks.length}
          q={q}
          last={marks.length + 1 === story.questions.length}
          number={marks.length + 1}
          help={previous === q.skill}
          level={level}
          busy={busy}
          next={next}
          english={story.english}
        />
      ) : (
        <>
          <Character id="owl" size={88} pose="cheer" />
          <h2>¡Lectura completada!</h2>
          <p>Para hablar en casa</p>
          <strong>{story.talk}</strong>
          <button className={s.go} onClick={complete}>
            Otra lectura ›
          </button>
          <button onClick={back}>Ver mi temario</button>
        </>
      )}
      {error && <p role="alert">No se pudo guardar. Inténtalo otra vez.</p>}
    </div>
  )
}
function Step({
  q,
  last,
  number,
  help,
  level,
  busy,
  next,
  english,
}: {
  q: ReturnType<typeof reading>['questions'][number]
  last: boolean
  number: number
  help: boolean
  level: number
  busy: boolean
  next: (outcome: Signal) => void
  english: boolean
}) {
  const [value, type] = useState(''),
    [wrong, miss] = useState(''),
    [hint, show] = useState(false),
    [done, pass] = useState(false)
  const [visible, reveal] = useState(level === 0 || help || q.skill === 'proof')
  function check(v: string) {
    if (v === q.answer || (q.skill === 'calculate' && Number(v) === Number(q.answer))) pass(true)
    else {
      miss(v)
      type('')
    }
  }
  const en = english && q.skill === 'proof'
  return (
    <>
      <small>
        {number} · {guide[q.skill][0]}
      </small>
      {help && <p className={s.coach}>{guide[q.skill][1]}</p>}
      <strong>{q.ask}</strong>
      {q.diagram && !done && (hint || wrong || help) && (
        <div className={s.diagram} role="group" aria-label="Esquema de las cantidades">
          {q.diagram.map((part, i) => (
            <span key={i}>{part}</span>
          ))}
        </div>
      )}
      {done ? (
        <>
          <p className={s.answer} role="status">
            {q.why}
          </p>
          <button className={s.go} disabled={busy} onClick={() => next(wrong || hint ? q.skill : 'ok')}>
            {last ? 'Terminar lectura' : 'Seguir'} ›
          </button>
        </>
      ) : (
        <>
          {!q.options.length ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                check(value)
              }}
            >
              <input
                aria-label="Tu resultado"
                value={value}
                inputMode="numeric"
                maxLength={7}
                onChange={(e) => type(e.target.value.replace(/\D/g, ''))}
              />
              <button className={s.go} disabled={!value}>
                Comprobar
              </button>
            </form>
          ) : !visible ? (
            <button className={s.go} onClick={() => reveal(true)}>
              Piensa tu respuesta y mira las opciones ›
            </button>
          ) : (
            q.options.map((o) => (
              <button
                key={o}
                lang={en ? 'en' : 'es'}
                className={s.option}
                disabled={o === wrong}
                onClick={() => check(o)}
              >
                {o}
              </button>
            ))
          )}
          {(hint || wrong) && (
            <p role="status" className={s.coach}>
              {wrong && 'Vamos por partes. '}
              {q.hint}
            </p>
          )}
          {!hint && (
            <button
              onClick={() => {
                show(true)
                reveal(true)
              }}
            >
              Una pista
            </button>
          )}
          {hint && wrong && q.skill === 'calculate' && <button onClick={() => pass(true)}>Ver cómo se resuelve</button>}
        </>
      )}
    </>
  )
}
