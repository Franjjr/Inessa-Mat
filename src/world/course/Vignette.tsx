import type { SubjectId } from '@/types'
import s from './course.module.css'

// One small illustrated bookmark per story, with shared settings across grades.
const motifs = {
  language: 'rain food home note stage home home sky note train garden note sky note book note note book',
  english: 'home book sky food rain home book train food town sky stage home note garden home train town',
  science: 'stage garden sky garden lab sky water water lab garden sky lab lab food lab garden lamp lab',
  history: 'garden town garden town book stage water town book town water garden town water town town book book',
}
export function Vignette({ id, g, t, title }: { id: SubjectId; g: number; t: number; title: string }) {
  const scene = id === 'math' ? 'math' : motifs[id].split(' ')[(g - 1) * 3 + t]
  return (
    <div className={s.vignette}>
      <svg
        viewBox="0 0 128 86"
        aria-hidden="true"
        stroke="#382558"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="2" y="2" width="124" height="82" rx="26" fill={scene === 'sky' ? '#8471c6' : '#a9e4f6'} />
        <circle cx="97" cy="21" r="13" fill="#ffda70" stroke="none" />
        <path
          d="M5 56Q24 35 59 54T123 48Q128 80 101 82H27Q6 82 5 56Z"
          fill={scene === 'water' ? '#46c7da' : '#93ce86'}
          stroke="none"
        />
        <path d="M15 27q-2-9 9-9q7-16 19-1q12-1 13 10Z" fill="#fffdf3" stroke="none" />
        {scene === 'train' ? (
          <>
            <path d="M10 73H116M22 64V35H84Q104 35 110 64Z" fill="#fb886e" />
            <path d="M29 42h17v12H29Zm25 0h17v12H54Zm26 0h16l8 12H80Z" fill="#fff9df" />
            <circle cx="42" cy="68" r="6" fill="#564072" />
            <circle cx="88" cy="68" r="6" fill="#564072" />
          </>
        ) : scene === 'garden' ? (
          <>
            <path d="M63 56V24M36 55H91L84 77H43Z" fill="#ef996c" />
            <path d="M63 47Q28 43 33 20Q63 20 63 47Q63 14 95 14Q96 44 63 47Z" fill="#4abd85" />
            <path d="M33 51H94V59H33Z" fill="#ffcf83" />
          </>
        ) : scene === 'note' || scene === 'book' ? (
          <>
            <path d="M23 27L63 19L104 27V72L63 66L23 72Z" fill="#fff8d9" />
            {scene === 'note' ? (
              <path d="M23 27L63 55L104 27M23 72L50 47M77 47L104 72" fill="#ffcc72" />
            ) : (
              <path d="M63 19V66M34 38L51 34M34 47L51 43M74 34L92 38M74 43L92 47" fill="none" />
            )}
          </>
        ) : scene === 'home' || scene === 'town' ? (
          <>
            {scene === 'town' && <path d="M18 68V33L41 17L61 33V68Z" fill="#ffc65c" />}
            <path d="M42 69V37H99V69Z" fill="#fff0b8" />
            <path d="M33 39L70 12L108 39Z" fill="#fe8776" />
            <path d="M53 69V48H69V69M78 48H90V59H78Z" fill="#9880db" />
          </>
        ) : scene === 'math' ? (
          <>
            <rect x="29" y="16" width="73" height="56" rx="8" fill="#ffe2a8" />
            {[30, 44, 58].map((y, i) => (
              <g key={y}>
                <path d={'M35 ' + y + 'h60'} />
                {[0, 1, 2, 3].map((j) => (
                  <circle
                    key={j}
                    cx={43 + j * 12 + (j >= i + 1 ? 10 : 0)}
                    cy={y}
                    r={5}
                    fill={j <= i ? '#fb8875' : '#67d6d2'}
                  />
                ))}
              </g>
            ))}
          </>
        ) : scene === 'lab' ? (
          <>
            <path d="M53 16H76V38L95 65Q100 74 87 74H40Q28 74 33 65L53 38Z" fill="#fffcf2" />
            <path d="M44 51Q55 45 64 51T84 51L95 66Q100 74 87 74H40Q28 74 33 65Z" fill="#59d3c3" />
            <path d="M49 16H80M56 59V60M69 64V65M65 39V40" />
          </>
        ) : scene === 'water' ? (
          <>
            <path d="M16 52Q31 42 46 52T78 52T112 52M19 66Q33 56 48 66T81 66T112 66" fill="none" stroke="#fff" />
            <path d="M42 44H96L85 57H52ZM64 44V12L86 37H64Z" fill="#ff9375" />
          </>
        ) : scene === 'rain' ? (
          <>
            <path
              d="M64 39V68Q58 79 52 68M26 41A38 29 0 0 1 102 41Q89 33 77 41Q64 33 51 41Q39 33 26 41Z"
              fill="#ff8970"
            />
            <path d="M28 52L24 59M46 47L42 54M92 52L88 59" stroke="#337fa4" />
          </>
        ) : scene === 'food' ? (
          <>
            <path d="M64 32Q28 12 35 51Q41 81 64 70Q88 81 94 51Q100 12 64 32Z" fill="#ff7c68" />
            <path d="M64 32L61 13M64 27Q68 9 88 12Q86 26 64 27Z" fill="#65c589" />
          </>
        ) : scene === 'stage' ? (
          <>
            <path d="M57 55V22L94 14V47M57 32L94 24" fill="none" strokeWidth="6" />
            <ellipse cx="46" cy="58" rx="13" ry="9" fill="#ff9c77" />
            <ellipse cx="83" cy="49" rx="13" ry="9" fill="#ffcf5a" />
          </>
        ) : scene === 'lamp' ? (
          <>
            <path d="M52 59C52 45 39 48 39 32A25 24 0 1 1 89 32C89 48 76 45 76 59Z" fill="#ffda5c" />
            <path d="M53 59H75V71H53ZM63 59L56 35L65 41L73 35L67 59" fill="#fff5c3" />
          </>
        ) : (
          <path d="M65 11L73 33L98 34L78 49L84 73L64 58L43 73L50 49L30 34L55 33Z" fill="#ffdb6c" />
        )}
      </svg>
      <h2>{title}</h2>
    </div>
  )
}
