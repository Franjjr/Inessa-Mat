import { useRef, useState } from 'react'
import { Art } from './Art'
import type { Game } from './plan'
import { sum, time, type Task } from './tasks'
import s from './plaza.module.css'

export function Board({
  game,
  task: t,
  slots,
  steps,
  move,
  frozen,
}: {
  game: Game
  task: Task
  slots: number[]
  steps: number[][]
  move: (next: number[]) => void
  frozen: boolean
}) {
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null)
  const pointer = useRef<number | null>(null)
  const each = (n: number, f: (i: number) => React.ReactNode) => Array.from({ length: n }, (_, i) => f(i))
  function add(i: number, value = 1) {
    if (frozen || (value > 0 && t.stock !== undefined && sum(slots) >= t.stock)) return
    const next = slots.slice()
    next[i] += value
    if (next[i] >= 0 && next[i] <= (t.clock ? 180 : t.tools ? 2000 : game === 'refugio' ? 22 : 9)) move(next)
  }
  function toggle(i: number) {
    add(i, slots[i] ? -1 : 1)
  }
  const n = slots[0]
  if (game === 'reparto' || game === 'huerto') {
    const share = game === 'reparto'
    const item = share ? 'carrot' : 'huerto'
    return (
      <div className={s.trays}>
        <div className={s.source}>
          <span
            role="img"
            aria-label={share ? 'Zanahoria para arrastrar' : 'Fresa para arrastrar'}
            onPointerDown={(e) => {
              if (frozen || !e.isPrimary || (share && t.stock === sum(slots))) return
              e.currentTarget.setPointerCapture(e.pointerId)
              pointer.current = e.pointerId
              setDrag({ x: e.clientX, y: e.clientY })
            }}
            onPointerMove={(e) => {
              if (pointer.current === e.pointerId) setDrag({ x: e.clientX, y: e.clientY })
            }}
            onPointerUp={(e) => {
              if (pointer.current !== e.pointerId) return
              const row = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-tray]')
                ?.dataset.tray
              if (row !== undefined) add(+row)
              setDrag(null)
              pointer.current = null
            }}
            onLostPointerCapture={() => {
              pointer.current = null
              setDrag(null)
            }}
          >
            <Art id={item} />
          </span>
          {drag && (
            <i className={s.drag} style={{ left: drag.x, top: drag.y }}>
              <Art id={item} />
            </i>
          )}
          <div>
            {share ? `Sin repartir · ${t.stock! - sum(slots)}` : `Plantadas · ${sum(slots)}`}
            {!frozen && <small>Arrastra o toca una fila</small>}
          </div>
        </div>
        {slots.map((count, i) => (
          <div className={s.tray} key={i}>
            <button data-tray={i} aria-label={`Añadir a la fila ${i + 1}, hay ${count}`} onClick={() => add(i)}>
              {share ? <Art id="reparto" /> : <b>{i + 1}</b>}
              <span>
                {each(count, (j) => (
                  <Art key={j} id={item} />
                ))}
              </span>
              {count || '+'}
            </button>
            {!frozen && (
              <button aria-label={'Quitar de la fila ' + (i + 1)} disabled={!count} onClick={() => add(i, -1)}>
                −
              </button>
            )}
          </div>
        ))}
      </div>
    )
  }
  if (game === 'pizza') {
    const angle = 360 / slots.length
    const rad = (angle * Math.PI) / 180
    return (
      <div className={s.pie}>
        <svg viewBox="-110 -110 220 220">
          {slots.map((value, i) => (
            <g
              key={i}
              transform={`rotate(${angle * i})`}
              role="button"
              aria-label={'Porción ' + (i + 1)}
              aria-pressed={!!value}
              tabIndex={frozen ? -1 : 0}
              onClick={() => toggle(i)}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault()
                  toggle(i)
                }
              }}
            >
              <path
                d={`M0 0V-97A97 97 0 0 1 ${97 * Math.sin(rad)} ${-97 * Math.cos(rad)}Z`}
                fill={value ? '#ffd054' : '#fff4d6'}
                stroke="#543452"
                strokeWidth="2"
              />
              <g transform={`rotate(${angle / 2})`}>
                <circle cy="-69" r="10" fill={value ? '#ec5361' : '#efd4ab'} />
                <path d="M-5 -43l9 -7" stroke={value ? '#288544' : '#efd4ab'} strokeWidth="6" strokeLinecap="round" />
              </g>
            </g>
          ))}
        </svg>
        <b>
          {sum(slots)} de {slots.length}
        </b>
      </div>
    )
  }
  if (game === 'torre') {
    const w = t.width!,
      h = t.height!,
      a = w * h
    return (
      <div className={s.castle} style={{ gridTemplateColumns: `repeat(${w + 2},1fr)` }}>
        {each((w + 2) * (h + 2), (i) => {
          const x = i % (w + 2),
            y = Math.floor(i / (w + 2))
          const top = y === 0 || y === h + 1,
            side = x === 0 || x === w + 1
          if (top && side) return <Art id="torre" key={i} />
          const j = top ? a + (y ? w : 0) + x - 1 : side ? a + 2 * w + (x ? h : 0) + y - 1 : (y - 1) * w + x - 1
          return (
            <button
              key={i}
              aria-label={top || side ? 'Muralla ' + (j - a + 1) : 'Baldosa ' + (j + 1)}
              aria-pressed={!!slots[j]}
              onClick={() => toggle(j)}
            >
              {slots[j] ? '✓' : top ? '━' : side ? '┃' : ''}
            </button>
          )
        })}
      </div>
    )
  }
  if (game === 'refugio')
    return (
      <div className={s.patio}>
        <div>
          {each(n, (i) => (
            <button key={i} aria-label={'Sacar perro ' + (i + 1)} onClick={() => add(0, -1)}>
              <Art id="refugio" />
            </button>
          ))}
        </div>
        {!frozen && <button onClick={() => add(0)}>+ Añadir perro</button>} <strong>{n} en el patio</strong>
      </div>
    )
  const unit = game === 'mercado' ? '€' : game === 'viaje' ? 'min' : 'g'
  return (
    <div className={s.tools}>
      {t.clock ? (
        <svg viewBox="-60 -60 120 120" aria-hidden="true">
          <circle r="55" fill="white" stroke="#39284d" strokeWidth="4" />
          {each(12, (i) => (
            <path key={i} transform={`rotate(${30 * i})`} d="M0 -43V-50" stroke="#39284d" strokeWidth="3" />
          ))}
          <path d="M0 0V-28" transform={`rotate(${(t.clock + n) / 2})`} stroke="#39284d" strokeWidth="6" />
          <path d="M0 0V-40" transform={`rotate(${(t.clock + n) * 6})`} stroke="#ce386a" strokeWidth="4" />
        </svg>
      ) : (
        <Art id={game} />
      )}
      <strong>
        {t.clock ? time(t.clock + n) + ' · ' : ''}
        {n} {unit}
      </strong>
      {steps.length > 1 && (
        <div className={s.pieces} aria-label="Cantidades añadidas">
          {steps.slice(1).map(([v], i) => {
            const value = v - steps[i][0]
            return (
              <span key={i} className={unit === '€' && value < 5 ? s.coin : undefined}>
                {value} {unit}
              </span>
            )
          })}
        </div>
      )}
      {!frozen && (
        <div>
          {t.tools?.map((v) => (
            <button key={v} onClick={() => add(0, v)}>
              +{v} {unit}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
