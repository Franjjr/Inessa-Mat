import { useState } from 'react'
import { measures, scenes } from './scenes'
import { solution, type Round } from './logic'
import s from './misterio.module.css'

const covers = ['#77dfc1', '#ffbd68', '#ff869a', '#a9afff', '#72cef5']

export function ObjectDrawing({ forest, index }: { forest: boolean; index: number }) {
  return forest ? (
    <g stroke="#682d44" strokeWidth="1.7" strokeLinejoin="round">
      <path d="M-5 0Q-10 15 0 15T5 0" fill="#fff5ce" />
      <path d="M-14 1C-14 -7 -7 -16 0 -16S14 -7 14 1Q14 5 0 5T-14 1" fill="#ff685a" />
      <g fill="#fff8d9" stroke="none"><circle cx="-6" cy="-4" r="3" /><circle cx="3" cy="-10" r="2.6" /><circle cx="7" cy="-2" r="2" /></g>
    </g>
  ) : (
    <g stroke="#3b2852" strokeWidth="1.6">
      <rect x="-8" y="-17" width="16" height="34" rx="3" fill={covers[index % covers.length]} />
      <path d="M-5 -14V14" stroke="white" opacity=".6" />
      <path d="M-8 -10H8M-8 10H8" />
      <path d="M0 -5L4 0L0 5L-4 0Z" fill="#fff5c3" strokeWidth="1" />
    </g>
  )
}

/** Split long quantities into tens. Multiplication keeps its original equal groups. */
export function Objects({ round, solved, onCount }: { round: Round; solved: boolean; onCount: () => void }) {
  const forest = round.unit === 'setas'
  const book = round.unit === 'libros'
  const icon = round.unit === 'pasajeros' ? '🙂' : round.unit === 'perros' ? '🐶' : scenes[round.scene].icon
  const [shown, setShown] = useState(false)
  const { a, b, op } = round
  const group = op === 'multiplicar'
  const take = op === 'restar'
  const rows = group ? Array<number>(a).fill(b) : Array.from({ length: Math.ceil((take ? a : a + b) / 10) }, (_, i) => Math.min(10, (take ? a : a + b) - 10 * i))
  const change = shown || solved
  const measure = measures[round.unit]
  if (['more', 'fewer', 'gap'].includes(round.form)) {
    const gap = round.form === 'gap'
    const long = take ? a : a + b
    const short = gap ? b : long - b
    const width = 300 * short / long
    const unknown = solved ? solution(round) : '?'
    return (
      <div className={s.objects}>
        <small>Compara las barras. ¿Qué parte buscas?</small>
        <svg viewBox="0 0 400 130" role="img" aria-label={gap ? 'Busca la diferencia entre las dos barras.' : 'Una barra es más larga que la otra. Conoces la diferencia.'}>
          <rect x="50" y="6" width="300" height="38" rx="8" fill="#87e2cc" />
          <rect x="50" y="54" width={width} height="38" rx="6" fill="#87e2cc" />
          <rect x={50 + width} y="54" width={300 - width} height="38" fill="#ffcc89" />
          <g textAnchor="middle" fontSize="22" fontWeight="bold" fill="#422265">
            <text x="200" y="33">{take ? a : unknown}</text>
            <text x={Math.max(30, 50 + width / 2)} y="119">{gap ? b : take ? unknown : a}</text>
            <text x={200 + width / 2} y="119">{gap ? unknown : b}</text>
          </g>
        </svg>
      </div>
    )
  }
  const label = group ? 'Contar por grupos' : take ? 'Apartar una parte' : 'Juntar las partes'
  const action = group ? Array<number>(a).fill(b).join(' + ') : take ? `Apartamos ${b} de ${a}` : `Juntamos ${a} y ${b}`
  return (
    <div className={s.objects}>
      {!forest && !book && <small>{measure ? `Cada ficha representa 1 ${measure}.` : 'Un símbolo representa una unidad.'}</small>}
      <svg viewBox={`0 0 400 ${rows.length * 52 + 16}`} role="img" aria-label={change ? action : round.story}>
        {rows.map((n, i) => (
          <g key={i} transform={`translate(0 ${32 + i * 52})`}>
            {forest ? <ellipse cx={group ? 183 : 200} cy="12" rx={group ? 17 * n + 10 : 182} ry="15" fill="#b5ec87" stroke="#358452" strokeWidth="2" /> :
              <rect x="26" width="348" y="16" height="10" rx="5" stroke="#593551" strokeWidth="2" fill="#efb275" />}
            {Array.from({ length: n }, (_, j) => {
              const k = i * 10 + j
              const part = !group && k >= (take ? solution(round) : a)
              return (
                <g key={j} transform={`translate(${group ? 200 + (j - (n - 1) / 2) * 38 : 48 + j * 33.6} 0)`}>
                  <g className={part && change && take ? s.away : undefined}>
                    {forest || book ? <ObjectDrawing forest={forest} index={k} /> : measure ? <circle r="12" fill="#68d9c2" stroke="#30416c" strokeWidth="2" /> :
                      <text fontSize="26" textAnchor="middle" y="9">{icon}</text>}
                  </g>
                  {part && change && take && <path d="M-12 15L12 -14" stroke="#9c254b" strokeWidth="3" strokeLinecap="round" />}
                  {part && !change && !take && <rect x="-15" y="-21" width="30" height="42" rx="6" stroke="#843cd4" strokeDasharray="4 2" fill="none" strokeWidth="2" />}
                </g>
              )
            })}
            {group && change && <text x="365" y="9" fontWeight="bold" fontSize="24" fill="#422265">{(i + 1) * b}</text>}
          </g>
        ))}
      </svg>
      {!solved && <button className={s.link} onClick={() => { if (group && !shown) onCount(); setShown(!shown) }}>{shown ? 'Volver al dibujo' : label}</button>}
      {shown && !solved && <strong role="status">{action}</strong>}
    </div>
  )
}
