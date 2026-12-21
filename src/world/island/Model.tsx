import { useState } from 'react'
import { speech } from '@/audio'
import { useSpeed } from '../garden/speed'
import type { Puzzle } from './content'
import s from './island.module.css'

export function Model({
  q,
  t,
  answer,
  busy,
}: {
  q: Puzzle
  t: number
  answer: (success: boolean) => void
  busy: boolean
}) {
  const [chosen, set] = useState<number[]>([])
  const [pos, move] = useState('')
  const speed = useSpeed()
  const correct = pos === q.solution[0]
  if (q.mode === 'count') {
    const cols = q.groups ?? 5
    const units = q.units ?? 1
    return (
      <>
        <div className={s.tray} style={{ gridTemplateColumns: 'repeat(' + cols + ',1fr)' }}>
          {Array.from({ length: cols * 5 }, (_, i) => (
            <button
              disabled={busy}
              key={i}
              aria-label={'Pila ' + (i + 1)}
              aria-pressed={chosen.includes(i)}
              onClick={() => set(chosen.includes(i) ? chosen.filter((v) => v !== i) : [...chosen, i])}
            >
              <svg viewBox="0 0 50 50" aria-hidden>
                {chosen.includes(i) ? (
                  Array.from({ length: units }, (_, j) => (
                    <g key={j} stroke="#664226" strokeWidth="2">
                      <ellipse cx="25" cy={36 - j * 7} rx="18" ry="9" fill="#f3a332" />
                      <ellipse cx="25" cy={32 - j * 7} rx="18" ry="9" fill="#ffdf65" />
                    </g>
                  ))
                ) : (
                  <circle cx="25" cy="25" r="13" stroke="#7d906e" strokeWidth="3" strokeDasharray="4 3" fill="none" />
                )}
              </svg>
            </button>
          ))}
        </div>
        <p aria-live="polite">
          {chosen.length} {units > 1 ? 'pilas de ' + units + ' monedas' : 'fichas'}
        </p>
        <button
          disabled={busy || !chosen.length}
          onClick={() => answer(chosen.length * units === Number(q.solution[0]))}
        >
          Comprobar el puesto
        </button>
      </>
    )
  }
  if (q.mode === 'order') {
    return (
      <>
        <ol className={s.sequence}>
          {chosen.map((n, i) => (
            <li key={n}>
              <button onClick={() => set(chosen.slice(0, i))}>{q.pieces[n]} ↶</button>
            </li>
          ))}
        </ol>
        <div className={s.flex}>
          {q.pieces.map((piece, i) => (
            <button key={piece} disabled={busy || chosen.includes(i)} onClick={() => set([...chosen, i])}>
              {piece}
            </button>
          ))}
        </div>
        <button
          disabled={busy || chosen.length !== q.solution.length}
          onClick={() => {
            const first = chosen.findIndex((v, i) => q.pieces[v] !== q.solution[i])
            if (first >= 0) set(chosen.slice(0, first))
            answer(first < 0)
          }}
        >
          Comprobar el orden
        </button>
      </>
    )
  }
  return (
    <>
      <svg
        viewBox="0 0 400 205"
        className={s.model}
        role="img"
        aria-label={pos || 'Antes de la prueba'}
        stroke="#38294d"
        strokeWidth="3.5"
        strokeLinejoin="round"
      >
        <rect x="3" y="3" width="394" height="199" rx="26" fill="#c2ecff" />
        {q.mode === 'place' ? (
          <>
            <path d="M115 73H244V147H115Z" fill="#599aea" />
            <path d="M104 62H255V81H104Z" fill="#91cbff" />
            <path d="M166 63H193V146H166Z" fill="#fff3a7" />
            <text
              x={pos === 'Al lado' ? 310 : pos ? 180 : 60}
              y={pos === 'Encima' ? 56 : pos === 'Debajo' ? 190 : 120}
              fontSize={42}
              textAnchor="middle"
              stroke="none"
            >
              {{ llave: '🔑', libro: '📕', sombrero: '🎩', manzana: '🍎' }[q.right]}
            </text>
          </>
        ) : t === 0 ? (
          <>
            <path d="M121 105H279L262 185H138Z" fill={correct ? '#55b6f0' : '#b8e4ed'} />
            <path d="M98 22H302L216 96H184Z" fill={correct ? '#fff' : '#86c7ed'} />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <circle key={i} cx={148 + i * 20} cy={correct ? 49 : 29 + (i % 2) * 17} r={6} fill="#bc8845" />
            ))}
          </>
        ) : t === 1 ? (
          <>
            <path
              d={'M85 130V46H170L220 ' + (correct ? 46 : 17) + 'M220 46H310V155H85V' + (pos && !correct ? 167 : 126)}
              fill="none"
            />
            {(!pos || correct) && <rect x="68" y="75" width="34" height="62" fill="#e67654" />}
            <circle cx="309" cy="98" r="42" fill={correct ? '#ffcd42' : 'white'} />
            <path d="M287 104L301 86L314 104L327 86" fill="none" />
          </>
        ) : (
          <>
            <circle cx="65" cy="48" r="25" fill="#ffdf65" />
            {[150, 277].map((x) => (
              <g key={x} transform={'translate(' + x + ' 0)'}>
                <path d="M-32 137H32L20 181H-20Z" fill="#f4846d" />
                <path d="M0 137V74Q-50 67 -43 108Q-16 120 0 94Q33 40 47 80Q43 107 0 103" fill="#82c771" />
              </g>
            ))}
            {!correct && <rect x={228} y={23} width="100" height={pos ? 115 : 44} rx="8" fill="#564776" />}
          </>
        )}
      </svg>
      <div className={s.flex}>
        {q.pieces.map((o) => (
          <button key={o} aria-pressed={pos === o} onClick={() => move(o)}>
            {o}
          </button>
        ))}
      </div>
      {q.english && (
        <button
          onClick={() => void speech.say(q.evidence, { voice: 'english', force: true, rate: speed, interrupt: true })}
        >
          Escuchar la pista
        </button>
      )}
      <button disabled={busy || !pos} onClick={() => answer(correct)}>
        Comprobar mi elección
      </button>
    </>
  )
}
