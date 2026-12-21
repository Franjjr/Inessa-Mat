import { useRef, useState, type PointerEvent } from 'react'
import s from './garden.module.css'

export function Slate() {
  const [lines, set] = useState<string[]>([])
  const pointer = useRef<number | null>(null)
  function point(e: PointerEvent<SVGSVGElement>) {
    const svg = e.currentTarget
    const p = svg.createSVGPoint()
    p.x = e.clientX
    p.y = e.clientY
    const at = p.matrixTransform(svg.getScreenCTM()!.inverse())
    return Math.round(at.x) + ' ' + Math.round(at.y)
  }
  function release() {
    pointer.current = null
  }
  return (
    <details className={s.slate}>
      <summary>Hacer un dibujo o una cuenta</summary>
      <p>Usa el dedo o el lápiz. El dibujo se borra al cambiar de reto.</p>
      <svg
        role="img"
        aria-label="Pizarra para dibujar"
        viewBox="0 0 600 280"
        onPointerDown={(e) => {
          if (pointer.current !== null) return
          pointer.current = e.pointerId
          e.currentTarget.setPointerCapture(e.pointerId)
          const p = point(e)
          set((old) => [...old, 'M' + p + 'l.1 .1'])
        }}
        onPointerMove={(e) => {
          if (pointer.current !== e.pointerId) return
          const p = point(e)
          set((old) => [...old.slice(0, -1), old.at(-1) + 'L' + p])
        }}
        onLostPointerCapture={release}
        onPointerCancel={release}
        onPointerUp={release}
      >
        {lines.map((d, i) => (
          <path
            key={i}
            d={d}
            stroke="#36244d"
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
      <button disabled={!lines.length} onClick={() => set(lines.slice(0, -1))}>
        Deshacer trazo
      </button>
      <button disabled={!lines.length} onClick={() => set([])}>
        Borrar pizarra
      </button>
    </details>
  )
}
