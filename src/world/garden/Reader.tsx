import { useState, useRef, useEffect, type ReactNode } from 'react'
import { speech } from '@/audio'
import s from './garden.module.css'
import { Speed, useSpeed } from './speed'
export type Prefs = { large: boolean; quiet: boolean; rate: number }
function preference(id: string): Prefs {
  const fallback = { large: false, quiet: false, rate: 1 }
  try {
    const item = JSON.parse(localStorage.getItem('jardin:' + id) ?? 'null')
    if (item)
      return { large: !!item.large, quiet: !!item.quiet, rate: [0.75, 1, 1.15].includes(item.rate) ? item.rate : 1 }
  } catch {
    /* the lesson also works without device storage */
  }
  return fallback
}
export function Reader({ id, children }: { id: string; children: ReactNode }) {
  const [p, change] = useState(() => preference(id))
  function set(value: Prefs) {
    change(value)
    try {
      localStorage.setItem('jardin:' + id, JSON.stringify(value))
    } catch {
      /* session only */
    }
  }
  return (
    <Speed.Provider value={p.rate}>
      <div className={s.reader} data-large={p.large} data-quiet={p.quiet}>
        <details className={s.tools}>
          <summary>Lectura y sonido</summary>
          <label>
            <input type="checkbox" checked={p.large} onChange={() => set({ ...p, large: !p.large })} /> Letra grande
          </label>
          <label>
            <input type="checkbox" checked={p.quiet} onChange={() => set({ ...p, quiet: !p.quiet })} /> Menos
            distracciones
          </label>
          <label>
            Voz{' '}
            <select value={p.rate} onChange={(e) => set({ ...p, rate: +e.target.value })}>
              <option value={0.75}>Despacio</option>
              <option value={1}>Normal</option>
              <option value={1.15}>Rápida</option>
            </select>
          </label>
          <button
            onClick={() => {
              document.dispatchEvent(new Event('garden-stop'))
              speech.stop()
            }}
          >
            Parar voz
          </button>
        </details>
        {children}
      </div>
    </Speed.Provider>
  )
}
export function ReadAlong({ text, english = false }: { text: string; english?: boolean }) {
  const speed = useSpeed()
  const [active, mark] = useState(-1)
  const token = useRef(0)
  const words = text.split(/\s+/)
  useEffect(() => {
    const cancel = () => {
      token.current++
      speech.stop()
    }
    const stop = () => {
      cancel()
      mark(-1)
    }
    document.addEventListener('garden-stop', stop)
    return () => {
      document.removeEventListener('garden-stop', stop)
      cancel()
    }
  }, [text])
  async function play() {
    document.dispatchEvent(new Event('garden-stop'))
    const run = ++token.current
    speech.stop()
    if (active !== -1) {
      mark(-1)
      return
    }
    for (let i = 0; i < words.length && run === token.current; i++) {
      mark(i)
      await speech.say(words[i], { force: true, rate: speed, voice: english ? 'english' : undefined })
    }
    if (run === token.current) mark(-1)
  }
  return (
    <div className={s.read}>
      <p lang={english ? 'en' : 'es'}>
        {words.map((w, i) => (
          <span key={i} data-lit={i === active}>
            {w}{' '}
          </span>
        ))}
      </p>
      <button onClick={() => void play()}>{active === -1 ? 'Palabra a palabra' : 'Detener lectura'}</button>
      <button
        onClick={() => {
          document.dispatchEvent(new Event('garden-stop'))
          void speech.say(text, { interrupt: true, force: true, rate: speed, voice: english ? 'english' : undefined })
        }}
      >
        Escuchar todo
      </button>
    </div>
  )
}
