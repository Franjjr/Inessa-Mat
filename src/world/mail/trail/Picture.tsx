import s from '../mail.module.css'

// The picture travels with its label when a tile moves.
export function Picture({ index, part }: { index: number; part: number }) {
  return (
    <svg
      className={s.picture}
      aria-hidden="true"
      viewBox="0 0 62 52"
      stroke="#382558"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {index === 0 ? (
        <>
          <path fill="#f3bf85" d="M3 32q15-9 29-3t27-1v20H3Z" />
          {part > 0 && <path d="M30 33l-4 8 4 5m-2-9 7 6" fill="none" />}
          {part > 1 && <path stroke="#36845d" strokeWidth="4" d="M30 32q-4-10 2-22" fill="none" />}
          <ellipse fill="#ff956e" cx="30" cy="33" rx="8" ry="5" transform="rotate(-20 30 33)" />
          {part === 3 ? (
            <path fill="#8ade82" d="M31 17Q12 21 9 4Q29 2 31 17Q35 1 54 4Q50 22 31 17Z" />
          ) : (
            part === 2 && <path fill="#8ade82" d="M31 15Q29 7 36 4Q42 13 31 15Z" />
          )}
        </>
      ) : index === 1 ? (
        <>
          <ellipse cx="30" cy="42" rx="28" ry="6" fill="#99e3ee" stroke="none" />
          {part === 0 ? (
            <>
              <circle cx="30" cy="29" r="13" fill="#d2f6e8" />
              <circle cx="30" cy="29" r="6" fill="#473451" />
            </>
          ) : (
            <>
              {part < 3 && <path d="M25 29Q11 36 4 10Q18 19 29 20Z" fill="#80cfa3" />}
              {part > 1 && <path d="M22 30Q4 31 17 42H9M42 30Q60 31 48 42H56" fill="none" strokeWidth="4" />}
              <ellipse cx="34" cy="26" rx={part === 3 ? 19 : 14} ry="13" fill="#93dd82" />
              {[26, 42].map((x) => (
                <g key={x}>
                  <circle cx={x} cy="15" r="6" fill="#fff" />
                  <circle cx={x} cy="15" r="2" fill="#352352" />
                </g>
              ))}
              <path d="M29 27q5 6 10 0" fill="none" />
            </>
          )}
        </>
      ) : (
        <>
          <path fill="#80cfee" d="M2 42h58l-9 6H11Z" />
          {part === 3 ? (
            <path d="M12 43h38" stroke="#ffda66" strokeWidth="6" />
          ) : (
            <ellipse cx="31" cy="41" rx={part === 0 ? 8 : 23} ry="4" fill="#78b8ff" />
          )}
          {part < 2 && (
            <rect
              x={part ? 21 : 15}
              y={part ? 26 : 9}
              width={part ? 20 : 32}
              height={part ? 14 : 31}
              rx="6"
              fill="#c6f7ff"
            />
          )}
          {part >= 2 && (
            <path d="M15 31q-6-4 0-9t0-9m16 18q-6-4 0-9t0-9m16 18q-6-4 0-9t0-9" fill="none" stroke="#428abb" />
          )}
        </>
      )}
    </svg>
  )
}
