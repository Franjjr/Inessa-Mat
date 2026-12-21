import { useEffect, useState } from 'react'
import { speech } from '@/audio'
import { hashString } from '@/engine/rng'
import { localDay } from '@/content/progression'
import type { SubjectId } from '@/types'
import { attempts, track } from './progress'
import { Picture } from './Picture'
import { round, scrambled, swap } from './logic'
import type { Flags } from '../logic'
import s from '../mail.module.css'

export function Trail({
  id,
  g,
  flags,
  host,
  busy,
  complete,
}: {
  id: SubjectId
  g: number
  host: number
  flags: Flags
  busy: boolean
  complete: (idx: number, order: boolean, reason: boolean, why: string) => void
}) {
  const [{ next, review, positions, item }] = useState(() => {
    const now = new Date()
    const { next, review, positions } = track(attempts(flags, g, id), localDay(now))
    return { next, review, positions, item: round(g, id, next.index, hashString(id + ':' + g + ':' + now.getTime())) }
  })
  const repair = next.visits % 2 === 1 && item.pieces.length > 2
  const [start] = useState(() => (repair ? scrambled(item.pieces, Date.now()) : []))
  const [chosen, setChosen] = useState(start)
  const [pair, select] = useState<number>()
  const [changed, change] = useState(false)
  const instruction = (host ? 'Rana' : 'Búho') + ' intercambió dos fichas. Toca las dos para corregirlas.'
  const tile = (t: string) => (
    <>
      {id === 'science' && g === 2 && <Picture index={next.index} part={item.pieces.indexOf(t)} />}
      {t}
    </>
  )
  const [step, advance] = useState(false)
  const [help, setHelp] = useState(false)
  const [retry, setRetry] = useState(false)
  const [message, tell] = useState('')
  const english = id === 'english'
  const size = item.pieces.length
  const full = chosen.length === size
  const language = english ? 'english' : undefined
  useEffect(() => {
    window.scrollTo(0, 0)
    speech.stop()
  }, [step])
  function check() {
    if (!full) return
    const i = chosen.findIndex((t, k) => item.pieces[k] !== t)
    if (i < 0) {
      advance(true)
      tell('')
      return
    }
    if (repair) {
      setChosen(start)
      change(false)
      select(undefined)
      setHelp(true)
      tell('Mira la ficha ' + (start.findIndex((t, k) => item.pieces[k] !== t) + 1) + '. ' + item.hint)
      return
    }
    setChosen(chosen.slice(0, i))
    setHelp(true)
    tell((i ? 'Hasta aquí vas bien. ' : 'Probemos con otra primera ficha. ') + item.hint)
  }
  function say() {
    speech.stop()
    void speech.say(step ? item.question : item.title, { force: true })
    if (!step) {
      if (repair) void speech.say(instruction, { force: true })
      if (chosen.length) void speech.say(chosen.join(' '), { force: true, voice: language })
      if (!full)
        void speech.say(item.tiles.filter((t) => !chosen.includes(t)).join('. '), { force: true, voice: language })
    } else {
      for (const answer of item.options)
        void speech.say(answer, { force: true, voice: item.spokenEnglish ? 'english' : undefined })
    }
    if (message) void speech.say(message, { force: true })
  }
  function pick(answer: string) {
    speech.stop()
    if (answer !== item.answer) {
      setRetry(true)
      tell(item.why + ' Vuelve a elegir.')
      return
    }
    complete(next.index, !help, !retry, item.why)
  }
  return (
    <>
      <div className={s.path} aria-label="Ruta de tres paradas">
        {positions.map((p) => (
          <span key={p.index} aria-current={p.index === next.index ? 'step' : undefined}>
            {p.last ? '✓ ' : ''}
            {p.index + 1}
          </span>
        ))}
      </div>
      <small>
        {review ? 'Repaso de otro día' : next.visits ? 'Otra vuelta' : 'Nueva parada'} ·{' '}
        {step ? '2 · Piensa un poco más' : '1 · Pon las pistas en orden'}
      </small>
      <h2>{step ? item.question : item.title}</h2>
      <div role="group" aria-label="Tu secuencia" className={s.sequence}>
        {repair && !step
          ? chosen.map((t, i) => (
              <button
                key={i}
                disabled={changed}
                aria-pressed={i === pair}
                onClick={() => {
                  speech.stop()
                  if (pair === undefined) select(i)
                  else {
                    if (pair !== i) {
                      setChosen(swap(chosen, pair, i))
                      change(true)
                      tell('')
                    }
                    select(undefined)
                  }
                }}
              >
                {tile(t)}
              </button>
            ))
          : item.pieces.map((_, i) =>
              chosen[i] !== undefined ? (
                <span key={i} lang={english ? 'en' : 'es'}>
                  {tile(chosen[i])}
                </span>
              ) : (
                <i key={i}>{i + 1}</i>
              ),
            )}
      </div>
      {!step ? (
        <>
          <p>
            {repair
              ? changed
                ? 'Comprueba el nuevo orden.'
                : instruction
              : full
                ? 'Lee la fila antes de comprobar.'
                : 'Toca las fichas para formar la fila.'}
          </p>
          {!repair && !full && (
            <div className={s.row}>
              {item.tiles.map((t) => (
                <button
                  key={t}
                  lang={english ? 'en' : 'es'}
                  disabled={chosen.includes(t)}
                  onClick={() => {
                    speech.stop()
                    setChosen([...chosen, t])
                    tell('')
                  }}
                >
                  {tile(t)}
                </button>
              ))}
            </div>
          )}
          <div className={s.row}>
            <button
              onClick={() => {
                if (repair) {
                  setChosen(start)
                  select(undefined)
                  change(false)
                } else setChosen(chosen.slice(0, -1))
                tell('')
              }}
              disabled={repair ? !changed && pair === undefined : !chosen.length}
            >
              Deshacer
            </button>
            <button
              onClick={() => {
                setHelp(true)
                tell(item.hint)
              }}
            >
              Una pista
            </button>
            <button className={s.go} disabled={!full || (repair && !changed)} onClick={check}>
              Comprobar
            </button>
          </div>
        </>
      ) : (
        <div className={s.options}>
          {item.options.map((a) => (
            <button key={a} disabled={busy} onClick={() => pick(a)}>
              {a}
            </button>
          ))}
        </div>
      )}
      <p role="status">{message}</p>
      <div className={s.row}>
        <button onClick={say}>Escuchar</button>
      </div>
    </>
  )
}
