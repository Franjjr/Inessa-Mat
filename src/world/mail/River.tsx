import { Character } from '@/art'
import s from './mail.module.css'
export function River({ host, done }: { host: number; done: boolean }) {
  return (
    <div className={s.river}>
      <svg
        viewBox="0 0 360 260"
        role="img"
        aria-label={host ? 'La rana cartero y el embarcadero' : 'El búho cartero y su casa en el bosque'}
      >
        <rect width="360" height="260" fill={host ? '#a1ebed' : '#ffce94'} />
        <circle cx="266" cy="69" r="44" fill="#fff5a8" />
        <path fill="#fff9ed" d="M22 62q0-16 20-16q13-34 40-6q24-2 24 22ZM208 83q0-15 17-15q15-24 35-2q18-1 18 17Z" />
        <path d="M0 164Q65 55 190 139Q290 81 360 127V235H0" fill="#76bd93" />
        <path d="M0 153Q113 100 210 164L360 129V260H0" fill={host ? '#4cbbca' : '#acda74'} />
        <g stroke="#352352" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
          <path fill="#ffefc7" d="M185 102H302V180H185Z" />
          <path fill="#f66b57" d="M162 115Q171 50 245 48Q317 50 327 115Z" />
          <path d="M216 181V153A22 22 0 0 1 260 153V181Z" fill="#bd7745" />
          <circle cx="280" cy="142" r="12" fill="#86e4e6" />
          <path d="M268 142h24M280 130v24M248 157v3" fill="none" />
          <path d="M204 87l5-4m28-13h6m35 16 6 3" stroke="#fff9ed" strokeWidth="10" />
          {host ? (
            <g fill="#c8884e">
              <path d="M165 183H318L349 219H122Z" />
              <path d="M144 200H331M156 219v17m169-17v17" fill="none" />
            </g>
          ) : (
            <path d="M225 182Q155 206 220 260H318Q224 201 255 182" fill="#ffe5a7" stroke="none" />
          )}
          <g className={done ? s.delivered : s.flying}>
            <rect x="134" y="58" width="56" height="38" rx="6" fill="#fffdf7" />
            <path d="M136 61l26 21 26-21" fill="none" />
            <circle cx="162" cy="80" r="6" fill="#ff788f" />
          </g>
        </g>
        {[0, 1, 2, 3].map((i) => (
          <g key={i} transform={'translate(' + (i * 91 + 40) + ' ' + (244 - 12 * (i % 2)) + ')'}>
            <ellipse rx="23" ry="7" fill="#439e7d" />
            <path d="M0 0Q-25-4-10-17Q-5-23 0-13Q5-23 10-17Q25-4 0 0" fill={done ? '#ff8cb0' : '#fff3b3'} />
          </g>
        ))}
      </svg>
      <div>
        <Character id={host ? 'frog' : 'owl'} pose={done ? 'cheer' : 'talk'} size={158} animated />
      </div>
    </div>
  )
}
