import type { Game } from './plan'

export function Art({ id }: { id: Game | 'carrot' }) {
  const ink = '#39284d'
  const eyes = (
    <g fill={ink} stroke="none">
      <ellipse cx="32" cy="50" rx="3" ry="4" />
      <ellipse cx="58" cy="50" rx="3" ry="4" />
      <path d="M40 57q5 7 10 0" fill="none" stroke={ink} strokeWidth="3" />
    </g>
  )
  const shapes = {
    reparto: (
      <>
        <path fill="#fffdf3" d="M29 32C0 -2 39 -10 41 29H49C53 -12 90 1 61 32C96 70 62 79 45 79S-5 70 29 32Z" />
        <path stroke="#ff9bb3" strokeWidth="6" d="M29 14l5 11m26-11-5 11" />
        {eyes}
      </>
    ),
    refugio: (
      <>
        <path fill="#ffce88" d="M15 56Q12 17 45 17T75 56Q75 79 45 79T15 56" />
        <path fill="#b96b4a" d="M29 23Q12 8 6 45T29 23M61 23Q78 8 84 45T61 23" />
        <ellipse cx="45" cy="61" rx="15" ry="11" fill="#fff1d2" stroke="none" />
        {eyes}
        <path d="M41 56h8l-4 3Z" />
      </>
    ),
    huerto: (
      <>
        <path fill="#ff627e" d="M45 25C99 6 76 74 45 81C14 74 -9 6 45 25Z" />
        <path fill="#77d483" d="M45 17Q21 3 26 18L13 28L38 26L45 37L53 26L78 28L61 17Q66 3 45 17Z" />
        {eyes}
        <path d="M24 39v3m42-3v3M35 64v3m20-3v3" stroke="#fff299" />
      </>
    ),
    carrot: (
      <>
        <path fill="#70d88e" d="M46 35Q35 1 53 21Q73 -12 67 21Q98 18 58 42Z" />
        <path fill="#ff923d" d="M9 78C14 64 30 9 54 28S40 73 9 78Z" />
        <path d="M28 42l8 6m5 14 6 5" stroke="#c05329" />
      </>
    ),
    mercado: (
      <>
        <circle cx="45" cy="45" r="36" fill="#ffd356" />
        <circle cx="45" cy="45" r="28" fill="none" stroke="#e99127" />
        <path d="M57 30C33 18 29 72 57 60M28 41h22M28 49h22" strokeWidth="6" fill="none" />
      </>
    ),
    pizza: (
      <>
        <circle cx="45" cy="45" r="37" fill="#ed934b" />
        <circle cx="45" cy="45" r="29" fill="#ffe475" />
        <g fill="#fa6657">
          {[
            [37, 27],
            [61, 40],
            [29, 51],
            [51, 61],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="7" />
          ))}
        </g>
      </>
    ),
    torre: (
      <>
        <path fill="#9e8af4" d="M11 75V24h13v9h9v-9h24v9h9v-9h13v51Z" />
        <path fill="#ffd563" d="M45 24V4l23 10-23 5" />
        <path d="M34 75V59a11 11 0 0 1 22 0v16M23 45v5m44-5v5" fill="#fff6e3" />
      </>
    ),
    viaje: (
      <>
        <path fill="#ffc845" d="M12 69V25Q12 11 25 11h40q13 0 13 14v44Z" />
        <rect x="20" y="21" width="50" height="24" rx="6" fill="#98edff" />
        <path d="M22 70v7h9v-7m28 0v7h9v-7" />
        <g fill="white">
          <circle cx="25" cy="57" r="5" />
          <circle cx="65" cy="57" r="5" />
        </g>
      </>
    ),
    horno: (
      <>
        <path fill="#76dfce" d="M14 39h62L67 77H23Z" />
        <path fill="#ff9ac4" d="M18 45Q0 41 17 27Q16 16 34 16Q51 -4 60 17Q76 18 75 29Q93 50 54 43Q41 52 34 43Z" />
        {eyes}
      </>
    ),
  }
  return (
    <svg
      viewBox="0 0 90 90"
      aria-hidden="true"
      fill={ink}
      stroke={ink}
      strokeWidth="3.5"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {shapes[id]}
    </svg>
  )
}
