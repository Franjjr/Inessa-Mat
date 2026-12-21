import type { SubjectId } from '@/types'
import { places } from './content'
import s from './island.module.css'
const points: Record<SubjectId, [number, number, string]> = {
  math: [128, 242, '#ff896c'],
  science: [300, 130, '#77c680'],
  language: [488, 233, '#a793ec'],
  history: [685, 124, '#f9b251'],
  english: [843, 235, '#76bbee'],
}
export function Atlas({
  ids,
  visited,
  completed,
  partner,
  night,
  select,
}: {
  ids: SubjectId[]
  visited: SubjectId[]
  completed: SubjectId[]
  partner: boolean
  night: boolean
  select?: (id: SubjectId) => void
}) {
  return (
    <div className={s.atlas}>
      <svg
        viewBox="0 0 960 362"
        role="img"
        aria-label="El archipiélago de Lumi"
        stroke="#38294d"
        strokeWidth="4"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <rect width="960" height="362" stroke="none" fill={night ? '#5367a1' : '#88dce7'} />
        <circle cx="87" cy="69" r="36" fill="#ffe384" />
        {night && <circle cx="105" cy="55" r="32" fill="#5367a1" stroke="none" />}
        {Array.from({ length: 65 }, (_, i) => (
          <path
            key={i}
            d="M0 0q7 8 14 0t14 0"
            transform={'translate(' + ((i * 149) % 940) + ' ' + ((i * 47) % 348) + ')'}
            fill="none"
            stroke="#fff"
            opacity=".42"
            strokeWidth="3"
          />
        ))}
        <path
          d="M128 242Q218 287 300 130T488 233Q573 340 685 124T843 235"
          stroke="#fff7d7"
          strokeWidth="8"
          strokeDasharray="4 17"
          fill="none"
        />
        <path d="M406 64Q414 39 438 52Q449 11 485 46Q513 36 519 64Z" fill="#fffdf5" />
        <path d="M179 86q12-13 22 0q14-14 26 0M812 67q12-13 22 0q14-14 26 0" fill="none" />
        {partner && (
          <g transform="translate(308 274)">
            <path d="M-46 0H44L27 24H-27Z" fill="#f88571" />
            <path d="M0 0V-66L36 -10H0M-6 -54L-37 -10H-6Z" fill="#ffef93" />
          </g>
        )}
        {ids.map((id) => {
          const [x, y, color] = points[id]
          return (
            <g key={id} transform={'translate(' + x + ' ' + y + ')'}>
              <ellipse cy={16} rx={107} ry={41} fill="#62bbc8" stroke="none" />
              <ellipse cy={7} rx={99} ry={39} fill="#ffdb92" />
              <ellipse cy={-2} rx={91} ry={30} fill="#afda80" />
              <rect x={-43} y={-62} width={86} height={73} rx={8} fill="#fff2cb" />
              {id === 'history' ? (
                <>
                  <path d="M-59 -56L0 -98L59 -56Z" fill={color} />
                  <path d="M-56 12H56V0H-56ZM-54 -56H54V-44H-54Z" fill="#ffdb99" />
                  {[-32, -11, 11, 32].map((a) => (
                    <path key={a} d={'M' + a + ' -43v42'} strokeWidth={8} stroke="#c58f66" />
                  ))}
                </>
              ) : id === 'science' ? (
                <>
                  <path d="M-53 -55Q-48 -113 0 -107T53 -55Z" fill={color} />
                  <path d="M-24 -57Q-25 -108 0 -107Q27 -108 24 -57" fill="#ddf8df" />
                  <path d="M0 4V-34M0 -7Q-29 -6 -27 -32Q-3 -32 0 -7Q0 -41 26 -41Q28 -12 0 -7" fill="#79c483" />
                </>
              ) : (
                <>
                  <path
                    d="M-55 -58L-39 -91H39L55 -58Q43 -43 29 -58Q13 -43 0 -58Q-13 -43 -29 -58Q-43 -43 -55 -58Z"
                    fill={color}
                  />
                  <rect x={-12} y={-24} width={24} height={35} rx="5" fill="#9269ac" />
                  {[-28, 28].map((a) => (
                    <circle key={a} cx={a} cy={-27} r="9" fill="#91d9f0" />
                  ))}
                  {id === 'english' ? (
                    <path
                      d="M-39 -100L-14 -99L-34 -127L-20 -127L10 -101H39Q64 -95 40 -87H11L-20 -66H-33L-13 -88H-44L-53 -108H-45Z"
                      fill="#fffdfa"
                    />
                  ) : id === 'language' ? (
                    <path
                      d="M0 -70Q-20 -83 -33 -78V-114Q-12 -117 0 -105Q15 -117 33 -114V-78Q20 -83 0 -70V-103"
                      fill="#fffdfa"
                    />
                  ) : (
                    <>
                      <circle cy="-92" r="22" fill="#ffdb66" />
                      <text y="-82" textAnchor="middle" stroke="none" fill="#51345c" fontSize="30" fontWeight="bold">
                        €
                      </text>
                    </>
                  )}
                </>
              )}
              {Array.from({ length: Math.min(3, visited.filter((v) => v === id).length) }, (_, i) => (
                <g key={i} transform={'translate(' + (-71 + i * 14) + ' ' + (i === 1 ? 10 : 2) + ')'} strokeWidth="2">
                  <path d="M0 0V-18" stroke="#22684b" />
                  <circle cy="-20" r="8" fill={['#ff8398', '#ffe665', '#fff6da'][i]} />
                  <circle cy="-20" r="3" fill="#6d4066" stroke="none" />
                </g>
              ))}
              {completed.includes(id) && (
                <g transform="translate(57 -71)">
                  <circle r="23" fill="#fff8d6" />
                  <path d="M-12 0L-3 10L13 -10" fill="none" stroke="#24805f" strokeWidth="7" />
                </g>
              )}
            </g>
          )
        })}
      </svg>
      {select &&
        ids.map((id) => (
          <button
            key={id}
            onClick={() => select(id)}
            style={{ left: points[id][0] / 9.6 + '%', top: (points[id][1] + 48) / 3.62 + '%' }}
          >
            {places[id]}
          </button>
        ))}
    </div>
  )
}
