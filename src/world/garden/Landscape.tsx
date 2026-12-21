import { CompanionArt } from '@/art'
import type { ChildProfile } from '@/types'
import s from './garden.module.css'

import { roofs, petals } from './logic'
export function Landscape({
  pet,
  count,
  roof,
  path,
  rainbow,
  quiet,
  choice,
}: {
  pet: ChildProfile['companion']
  count: number
  roof: number
  path: number
  rainbow: boolean
  quiet: boolean
  choice: number
}) {
  return (
    <div className={s.view}>
      <svg
        viewBox="0 0 640 316"
        role="img"
        aria-label={
          'La casa de ' + pet.name + ' con ' + count + ' flores recogidas' + (rainbow ? ' y un arcoíris de equipo' : '')
        }
      >
        <path fill={path ? '#bfb9f4' : '#afe9f6'} d="M0 0H640V316H0Z" />
        <circle cx="122" cy="72" r="44" fill="#ffdb74" />
        {path === 1 && <circle cx="103" cy="58" r="39" fill="#bfb9f4" />}
        {rainbow &&
          ['#f28578', '#ffda78', '#81e1bd', '#a58ae6'].map((c, i) => (
            <path
              key={c}
              d={'M70 ' + (200 + i * 15) + 'a220 160 0 0 1 440 0'}
              stroke={c}
              strokeWidth="16"
              fill="none"
            />
          ))}
        <path d="M23 104q0-24 29-19q13-34 46-4q28-6 28 23ZM450 50q8-20 23-15q21-29 46-3q28-3 27 18Z" fill="#fffdf3" />
        <path d="M0 186Q115 65 278 162T640 89V316H0Z" fill="#68b7a3" />
        <path d="M0 200Q235 153 320 193T640 160V316H0Z" fill="#b6df85" />
        <path d="M0 251C128 203 245 238 331 246S568 209 640 226V316H0Z" fill="#87cf80" />
        <path d="M420 216Q510 244 363 316H207Q427 254 378 218Z" fill="#ffde9e" />
        <g stroke="#36244d" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          {[38, 585].map((x) => (
            <g key={x} transform={'translate(' + x + ' 0)'}>
              <path fill="#d28763" d="M-12 210V128H11V210Z" />
              <path fill="#449a75" d="M-54 143Q-88 99 -35 81Q-20 24 20 57Q59 48 53 89Q92 133 42 160Q0 176 -54 143Z" />
              <path d="M0 193V115M0 143l-18-18M0 163l25-26" fill="none" />
            </g>
          ))}
          <path d="M293 217V120H507V217Q405 235 293 217Z" fill="#ffedc4" />
          <path d="M454 110V52H480V117Z" fill="#f3a476" />
          <path
            d="M265 137Q291 84 393 32Q485 56 535 132Q503 150 468 134Q433 155 400 134Q361 154 333 134Q297 155 265 137Z"
            fill={roofs[roof]}
          />
          <path d="M318 99L392 55L454 85" fill="none" stroke="#fff4c2" strokeWidth="7" />
          <path d="M365 224V180A33 32 0 0 1 431 180V224Z" fill="#9d79c7" />
          <circle cx="413" cy="196" r="6" fill="#ffda67" />
          {[327, 466].map((x) => (
            <g key={x} transform={'translate(' + x + ' 175)'}>
              <circle r="20" fill={path ? '#ffcd68' : '#90dcf5'} />
              <path d="M-19 0H19M0-19V19" />
            </g>
          ))}
          <circle cx="395" cy="102" r="17" fill="#fff6ca" />
          <path d="M395 91V102L405 106" fill="none" />
          {count >= 3 && <path d="M475 45q-20-18-6-27q12-8 17 7q16-10 21 3q3 10-32 17Z" fill="#ff8e97" />}
          {count >= 6 && (
            <g transform="translate(259 204)" strokeWidth={3}>
              <path d="M0 10V-60" strokeWidth="6" />
              {choice === 0 ? (
                <>
                  <path d="M-21 -48L0 -66L21 -48L16 -17H-16Z" fill="#ffd264" />
                  <circle cy="-38" r={8} fill="#684c78" />
                </>
              ) : choice === 1 ? (
                <>
                  <path d="M-22 -51L0 -68L22 -51Z" fill="#ed795b" />
                  <rect x="-14" y="-50" width="28" height="32" rx="8" fill="#fff6ad" />
                  <path d="M-19 -18H19M0 -50V-18" />
                </>
              ) : (
                <>
                  {[0, 90, 180, 270].map((a) => (
                    <path
                      key={a}
                      transform={'rotate(' + a + ' 0 -43)'}
                      d="M0 -43L-14 -73H4Z"
                      fill={a % 180 ? '#ed795b' : '#55c7bf'}
                    />
                  ))}
                  <circle cy="-43" r="5" fill="#ffd264" />
                </>
              )}
            </g>
          )}
          {count >= 12 && (
            <g strokeWidth={2}>
              <path d="M287 111Q400 163 512 111" fill="none" />
              {Array.from({ length: Math.min(count - 11, 9) }, (_, i) => (
                <path
                  key={i}
                  transform={'translate(' + (300 + 25 * i) + ' ' + (137 - 1.3 * (i - 4) ** 2) + ')'}
                  d="M-10 0H10L0 19Z"
                  fill={petals[i % 5]}
                />
              ))}
            </g>
          )}
          {count >= 21 && (
            <g fill="#fff6ad" strokeWidth={2}>
              {Array.from({ length: Math.min(count - 20, 12) }, (_, i) => (
                <path
                  key={i}
                  transform={'translate(' + (166 + i * 32) + ' ' + (18 + 12 * (i % 3)) + ')'}
                  d="M0 -8L3 -2L8 0L3 3L0 8L-3 3L-8 0L-3 -2Z"
                />
              ))}
            </g>
          )}
          {Array.from({ length: Math.min(count, 12) }, (_, i) => (
            <g
              key={i}
              transform={
                'translate(' + (i % 2 ? 595 - (i % 6) * 25 : 38 + (i % 6) * 26) + ' ' + (i < 6 ? 246 : 288) + ')'
              }
              strokeWidth="3"
            >
              <path d="M0 18V-5M0 15L-11 7M0 11L11 4" />
              <path d="M0-21C8-38 23-21 13-13C30-7 12 9 2-3C-7 10-27-4-13-13C-25-24-3-37 0-21Z" fill={petals[i % 5]} />
              <circle cy="-13" r="5" fill="#ffcb64" />
            </g>
          ))}
        </g>
      </svg>
      <span>
        <CompanionArt
          species={pet.species}
          colorway={pet.colorway}
          equipped={pet.equipped}
          size={135}
          animated={!quiet}
        />
      </span>
    </div>
  )
}
