import { ObjectDrawing } from '../misterio/Objects'
import s from './StoryPlayer.module.css'

/** In the prediction pause the picture replaces the talking heads. The same objects change after the choice. */
export function MathScene({ id, revealed }: { id: string; revealed: boolean }) {
  const count = (n: number) => Array.from({ length: n }, (_, i) => i)
  const grid = (rows: number, cols: number, kind: 'light' | 'jar' | 'spark' | 'ice') =>
    count(rows * cols).map(i => {
      const row = Math.floor(i / cols)
      const off = (kind === 'light' && row === rows - 1 && !revealed) || (kind === 'jar' && row === 0 && !revealed)
      const color = ['#ff8992', '#ffb556', '#ffe879', '#a8e68e', '#81ddf3', '#8ca7fa', '#d2abfa'][row % 7]
      return <g key={i} transform={`translate(${240 + (i % cols - (cols - 1) / 2) * 44} ${136 + (row - (rows - 1) / 2) * 33})`}>
        {kind === 'jar' ? <g opacity={off ? 0.15 : 1}>
          <rect x="-13" y="-10" width="26" height="23" rx="6" fill={color} /><rect x="-14" y="-13" width="28" height="6" rx="2" fill="#fff" />
        </g> : kind === 'ice' ? <rect x="-19" y="-12" width="38" height="24" rx="4" fill="#8de5ff" /> :
          <path d="M0 -15L5 -6L16 -4L8 4L10 15L0 10L-10 15L-8 4L-16 -4L-5 -6Z" fill={off ? '#d2cddd' : kind === 'spark' && revealed && i < 40 ? '#ff9468' : '#ffe471'} />}
      </g>
    })
  const picture = () => {
    switch (id) {
      case 'w1-mid':
        return count(4).map(i => {
          const n = revealed ? 3 : [4, 2, 3, 3][i]
          return <g key={i} transform={`translate(${130 + (i % 2) * 220} ${75 + Math.floor(i / 2) * 116})`}>
            <ellipse cy="15" rx="103" ry="33" fill="#a8e88d" stroke="#358452" />
            {count(n).map(j => <g key={j} transform={`translate(${(j - (n - 1) / 2) * 48} 0) scale(1.55)`}><ObjectDrawing forest index={j} /></g>)}
          </g>
        })
      case 'w2-mid':
        return <>
          <rect x="36" y="46" width="260" height="158" rx="38" fill={revealed ? '#ffda8b' : 'none'} strokeDasharray={revealed ? undefined : '9 7'} />
          {count(13).map(i => <circle key={i} cx={i < 10 ? 69 + (i % 5) * 48 : 374} cy={i < 10 ? 98 + Math.floor(i / 5) * 52 : 70 + 54 * (i - 10)} r="20" fill="#8de5ff" />)}
        </>
      case 'w3-mid': return grid(6, 7, 'light')
      case 'w4-mid': return <g transform="translate(72 38) scale(.7)">
        {grid(10, 10, 'ice')}
        {revealed && count(10).map(i => <rect key={i} x="20" y={-27 + 33*i} width="440" height="29" rx="8" fill={i%2 ? '#ffd26488' : '#89e6bc88'} stroke="#39284d" />)}
      </g>
      case 'w5-mid': return count(revealed ? 8 : 4).map(i => <g key={i} transform={`translate(${42 + i * 56} 36)`}>
        <rect x="-22" y="-21" width="44" height="236" fill="#e1ddff" rx="21" />
        {count(7).map(j => <circle key={j} cy={j * 32} r="12" fill="#68d9c7" />)}
      </g>)
      case 'w6-mid': return grid(7, 7, 'jar')
      case 'w7-mid': return grid(6, 7, 'spark')
      case 'w8-mid': return <>
        {count(3).map(i => <g key={i} transform={`translate(${88 + i * 152} 142)`}>
          <rect x="-65" y="-52" width="130" height="110" rx="20" fill="#ffc482" />
          {count(4).map(j => <path key={j} transform={`translate(${j % 2 * 56 - 28} ${Math.floor(j / 2) * 46 - 20})`} d="M-21 -6L-11 -17H11L21 -6L0 18Z" fill="#7ce7ef" />)}
        </g>)}
        {revealed && <path d="M190 60L184 21L214 42L240 12L266 42L296 21L290 60Z" fill="#ffb63d" />}
        <path d="M219 38L229 27H251L261 38L240 62Z" fill={revealed ? "#ed739c" : "#ffe266"} />
      </>
    }
  }
  return <svg viewBox="0 0 480 270" className={s.math} stroke="#40234e" strokeWidth="2.5" strokeLinejoin="round" aria-hidden="true">
    {picture()}
  </svg>
}
