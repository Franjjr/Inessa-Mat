import { useState } from 'react'
import { guide, type Signal, type challenge } from './coaching'
import s from './course.module.css'

export function Gate({
  task,
  complete,
  onMiss,
}: {
  onMiss?: () => void
  task: ReturnType<typeof challenge>
  complete: (signal: Signal) => void
}) {
  const [wrong, set] = useState(false)
  const gate = task.check!
  return (
    <>
      <p>{gate.ask}</p>
      <div className={s.pieces}>
        {gate.options.map((o) => (
          <button
            key={o}
            onClick={() => {
              if (o === gate.answer) complete(wrong ? 'check' : 'ok')
              else {
                onMiss?.()
                set(true)
              }
            }}
          >
            {o}
          </button>
        ))}
      </div>
      {wrong && <p role="status">{guide.check[1]}</p>}
      <button onClick={() => complete(wrong ? 'check' : 'support')}>Resolver con ayuda</button>
    </>
  )
}
export function Compose({
  task,
  onMiss,
  answer,
  complete,
}: {
  onMiss?: () => void
  task: ReturnType<typeof challenge>
  answer: string
  complete: (value: string, signal: Signal) => void
}) {
  const [selected, select] = useState<number[]>([])
  const [text, type] = useState('')
  const [wrong, miss] = useState(false)
  const write = task.mode === 'write'
  const value = write ? text : selected.map((i) => task.tiles[i]).join(task.spacer)
  // Keep accents and case meaningful for language and spelling work.
  const norm = (x: string) => x.normalize('NFC').trim().replace(/\s+/g, ' ').replaceAll('’', "'")
  function check() {
    if (norm(value) === norm(answer)) complete(answer, wrong ? 'recall' : 'ok')
    else {
      onMiss?.()
      miss(true)
      select([])
    }
  }
  return (
    <>
      {write ? (
        <form
          className={s.write}
          onSubmit={(e) => {
            e.preventDefault()
            check()
          }}
        >
          <label htmlFor="exact">Escribe la respuesta del ejemplo o del tema. Cuida las tildes y las mayúsculas.</label>
          <input
            id="exact"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={text}
            onChange={(e) => type(e.target.value)}
          />
          <button className={s.go} disabled={!text.trim()}>
            Comprobar
          </button>
        </form>
      ) : (
        <>
          <small>Forma la respuesta con las fichas. Puede sobrar alguna.</small>
          <p className={s.draft} aria-live="polite">
            {value || '…'}
          </p>
          <div className={s.pieces}>
            {task.tiles.map((t, i) => (
              <button
                key={i}
                disabled={selected.includes(i) || selected.length >= task.parts}
                onClick={() => select([...selected, i])}
              >
                {t}
              </button>
            ))}
          </div>
          <div className={s.pieces}>
            <button disabled={!selected.length} onClick={() => select(selected.slice(0, -1))}>
              Deshacer
            </button>
            <button className={s.go} disabled={selected.length !== task.parts} onClick={check}>
              Comprobar
            </button>
          </div>
        </>
      )}
      {wrong && (
        <p role="status">
          {write ? 'No coincide con la forma de la ficha. Puede haber otra manera de decirlo.' : 'Prueba de nuevo.'}{' '}
          Empieza por «{Array.from(answer)[0]}».
        </p>
      )}
      <button onClick={() => complete('', wrong ? 'recall' : 'support')}>Usar una pista</button>
    </>
  )
}
