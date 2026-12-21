import { useState, useRef, useEffect } from 'react'
import { Character } from '@/art'
import { speech } from '@/audio'
import { useSpeed } from './speed'
import { ReadAlong } from './Reader'
import { Slate } from './Slate'
import { workshop, experiments, controls, answers } from './workshops'
import type { Stop } from './logic'
import s from './garden.module.css'

export function Workshop({
  stop,
  g,
  seed,
  busy,
  onSupport,
  complete,
}: {
  stop: Stop
  g: number
  seed: number
  busy: boolean
  onSupport: () => void
  complete: (clean: boolean) => void
}) {
  const w = workshop(g, stop, seed)
  const zone = useRef<HTMLDivElement>(null)
  const [wrong, miss] = useState(false),
    [tip, hint] = useState(false),
    [done, finish] = useState(false)
  const [picked, set] = useState<number[]>([])
  const [step, advance] = useState(0)
  const [tries, attempt] = useState(0)
  const [value, type] = useState('')
  const speed = useSpeed()
  const field = w.kind === 'plot' ? w.field : null
  const lab = w.kind === 'lab' ? w.lab : 0
  const [title, ask, why, question, answer, other] = experiments[lab - 1] ?? []
  const actions = controls[lab - 1] ?? []
  const ready = step === actions.length
  useEffect(() => {
    if (done || tip || (lab && ready)) zone.current?.scrollIntoView?.({ block: 'nearest' })
  }, [done, tip, lab, ready])
  const task = field
    ? field.ask
    : lab
      ? ask
      : w.kind === 'number'
        ? w.q.prompt
        : w.kind === 'pairs'
          ? w.tip
          : w.kind === 'order'
            ? w.task
            : ''
  function help() {
    attempt(tries + 1)
    miss(true)
    hint(true)
    onSupport()
  }
  function check(ok: boolean, more = false) {
    if (!ok) {
      help()
      return
    }
    hint(false)
    attempt(0)
    if (more) advance(step + 1)
    else finish(true)
  }
  const explain =
    w.kind === 'order'
      ? w.pieces.join(w.joiner)
      : lab
        ? why
        : field
          ? 'Has plantado ' + field.target + ' flores. Ahora hay ' + (field.start + field.target) + '.'
          : w.kind === 'number'
            ? w.q.why + ' · ' + w.q.answer
            : '¡Todas las parejas encajan!'
  const clue =
    w.kind === 'order'
      ? 'La siguiente pieza es «' + w.pieces[picked.length] + '».'
      : field
        ? field.hint
        : lab
          ? why
          : w.kind === 'number'
            ? tries > 1
              ? w.q.why
              : w.q.tip
            : w.kind === 'pairs'
              ? tries > 1
                ? w.rows[step].join(' → ')
                : 'Busca qué palabra conecta las dos ideas. ' + w.tip
              : ''
  return (
    <div className={s.work}>
      <small>Taller · {w.title}</small>
      <h2>
        {field
          ? 'El vivero'
          : lab
            ? title
            : w.kind === 'number'
              ? 'El taller de números'
              : {
                  history: 'El archivo del tiempo',
                  science: 'El cuaderno de campo',
                  language: 'El taller de palabras',
                  english: 'El taller de Inglés',
                  math: '',
                }[stop.id]}
      </h2>
      <ReadAlong text={task} english={w.kind === 'order' && w.listenEnglish} />
      {w.kind === 'order' && !done && (
        <>
          <div className={s.sequence} aria-live="polite">
            {picked.length ? picked.map((i) => w.tiles[i]).join(w.joiner) : 'Toca las piezas en orden.'}
          </div>
          <div className={s.buttons}>
            {w.tiles.map((t, i) => (
              <button
                key={i}
                disabled={picked.includes(i)}
                onClick={() => {
                  if (w.english) void speech.say(t, { force: true, interrupt: true, voice: 'english', rate: speed })
                  if (t !== w.pieces[picked.length]) {
                    help()
                    return
                  }
                  hint(false)
                  if (picked.length + 1 === w.pieces.length) finish(true)
                  else set([...picked, i])
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </>
      )}
      {lab > 0 && (
        <>
          <Experiment g={lab} step={step} />
          {!ready && (
            <button className={s.gold} onClick={() => advance(step + 1)}>
              {actions[step]}
            </button>
          )}
          {step > 0 && !done && (
            <button
              onClick={() => {
                advance(0)
                hint(false)
              }}
            >
              Repetir experimento
            </button>
          )}
          {ready && !done && (
            <>
              <ReadAlong text={question} />
              <div className={s.buttons}>
                {answers(seed, answer, other).map((o) => (
                  <button key={o} onClick={() => check(o === answer)}>
                    {o}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}
      {field && (
        <>
          <div className={s.plot} style={{ gridTemplateColumns: 'repeat(' + field.cols + ',1fr)' }}>
            {Array.from({ length: field.count }, (_, i) =>
              i < field.start ? (
                <span key={i} aria-label="Flor inicial">
                  🌷
                </span>
              ) : (
                <button
                  key={i}
                  disabled={done}
                  aria-label={'Hueco ' + (i + 1 - field.start)}
                  aria-pressed={picked.includes(i)}
                  onClick={() => set(picked.includes(i) ? picked.filter((n) => n !== i) : [...picked, i])}
                >
                  {picked.includes(i) ? '🌼' : '·'}
                </button>
              ),
            )}
          </div>
          <p aria-live="polite">
            {picked.length + field.start} de {field.count} huecos plantados
          </p>
          {!done && (
            <button className={s.gold} onClick={() => check(picked.length === field.target)}>
              Comprobar jardín
            </button>
          )}
        </>
      )}
      {w.kind === 'number' && !done && (
        <>
          <Slate />
          {w.operation && !step ? (
            <>
              <p>¿Con qué operación empezarías?</p>
              <div className={s.buttons}>
                {w.operators.map((o) => (
                  <button key={o} onClick={() => check(o === w.operation, true)}>
                    {o}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                check(value === w.q.answer)
              }}
            >
              <input
                aria-label="Resultado del taller"
                value={value}
                inputMode="numeric"
                maxLength={9}
                onChange={(e) => type(e.target.value.replace(/\D/g, ''))}
              />
              <button disabled={!value} className={s.gold}>
                Comprobar
              </button>
            </form>
          )}
        </>
      )}
      {w.kind === 'pairs' && (
        <>
          <div className={s.sequence}>
            {w.rows.slice(0, done ? w.rows.length : step).map(([a, b]) => (
              <p key={a}>
                ✓ {a} → {b}
              </p>
            ))}
            {!done && (
              <>
                <small>
                  Busca la pareja · {step + 1} de {w.rows.length}
                </small>
                <ReadAlong text={w.rows[step][0]} english={stop.id === 'english' && w.reverse} />
              </>
            )}
          </div>
          {!done && (
            <div className={s.buttons}>
              {w.choices.map((o) => (
                <button
                  key={o}
                  lang={stop.id === 'english' && !w.reverse ? 'en' : 'es'}
                  onClick={() => {
                    if (stop.id === 'english' && !w.reverse)
                      void speech.say(o, { force: true, interrupt: true, voice: 'english', rate: speed })
                    check(o === w.rows[step][1], step < w.rows.length - 1)
                  }}
                >
                  {o}
                </button>
              ))}
            </div>
          )}
        </>
      )}
      <div ref={zone} className={s.responses}>
        {!done && (!lab || ready) && <button onClick={help}>Una pista</button>}
        {tip && !done && <p role="status">{clue}</p>}
        {done && (
          <>
            <Character id="frog" size={80} pose="cheer" />
            <p role="status">{explain}</p>
            <p>
              {g <= 2
                ? '¿Puedes enseñarle a Lumi cómo lo hiciste?'
                : g <= 4
                  ? '¿Qué pista te ha ayudado a decidir?'
                  : '¿Qué cambiarías para obtener otra respuesta? Explica por qué.'}
            </p>
            <button disabled={busy} className={s.gold} onClick={() => complete(!wrong)}>
              Recoger semilla ›
            </button>
          </>
        )}
      </div>
    </div>
  )
}
function Experiment({ g, step }: { g: number; step: number }) {
  const description = [
    ['Una pantalla tapa la luz', 'La luz alcanza las hojas'],
    ['Hielo sólido', 'Agua líquida'],
    ['Agua líquida', 'Vapor de agua', 'Gotas en la nube'],
    ['Clip y madera lejos del imán', 'El clip se acerca al imán'],
    ['Arena mezclada con agua', 'Arena en el filtro y agua en el vaso'],
    ['Pila sin conectar', 'Pila conectada, circuito abierto', 'Circuito cerrado y luz encendida'],
    ['Dos plantas reciben luz y agua', 'Solo una de las plantas está a la sombra'],
    ['Una abeja sobre la primera flor', 'La abeja ha llevado polen hasta la otra flor'],
    ['Hierba, conejo y zorro', 'Quedan el conejo y el zorro, sin hierba'],
  ][g - 1][step]
  return (
    <svg
      className={s.lab}
      viewBox="0 0 360 180"
      role="img"
      aria-label={description}
      stroke="#36244d"
      strokeWidth="3"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <rect x="3" y="3" width="354" height="174" rx="26" fill="#abe3f4" />
      {g <= 3 && (
        <>
          <circle cx="60" cy="47" r="28" fill="#ffd46a" />
          <path d="M92 60L161 98M97 45L225 77M70 82L140 120" stroke="#fff4a8" strokeWidth="6" />
        </>
      )}
      {g === 9 ? (
        <g>
          <path d="M5 130Q180 91 355 135V151Q355 176 326 176H31Q5 176 5 151Z" fill="#a5da89" />
          <path d="M94 91h28l-8-9m8 9-8 9M229 91h28l-8-9m8 9-8 9" fill="none" />
          {!step && <path d="M40 143Q39 105 18 86Q43 89 53 119Q52 75 78 52L69 113L87 97L70 143Z" fill="#46a679" />}
          <path
            d="M151 99Q125 19 152 24Q165 26 170 77Q177 8 197 24Q213 40 193 87Q225 92 213 126Q202 154 161 142Q127 133 151 99Z"
            fill="white"
          />
          <path d="M279 98L268 49L310 76L343 49L340 110L307 144Z" fill="#ff985e" />
          <path d="M279 104L306 115L340 105L307 144Z" fill="#fff5da" />
          {[162, 193, 294, 322].map((x) => (
            <circle key={x} cx={x} cy={x < 210 ? 110 : 96} r="3" />
          ))}
          <path d="M174 119h8l-4 4ZM302 125h9l-5 5Z" fill="#352352" />
        </g>
      ) : g === 7 || g === 8 ? (
        <g>
          {[90, 270].map((x) => (
            <g key={x} transform={'translate(' + x + ' 0)'}>
              <path d="M-34 124H34L25 162H-25Z" fill="#e68a5f" />
              <path d="M0 125V77M0 115Q-31 114 -31 89Q0 90 0 115Q0 91 30 88Q31 114 0 115" fill="#70c77a" />
              {g === 8 ? (
                <>
                  {[0, 60, 120, 180, 240, 300].map((a) => (
                    <ellipse key={a} transform={'rotate(' + a + ' 0 62)'} cy={44} rx={10} ry={14} fill="#ff9bb5" />
                  ))}
                  <circle cy={62} r={13} fill="#ffd264" />
                </>
              ) : (
                <circle cy={34} r={20} fill="#ffda67" />
              )}
            </g>
          ))}
          {g === 7 && step > 0 && <path d="M215 61H326L314 75H227Z" fill="#685799" />}
          {g === 8 && (
            <g transform={'translate(' + (step ? 224 : 44) + ' 38)'}>
              <ellipse cy="-11" rx="9" ry="12" fill="white" />
              <ellipse rx={21} ry={13} fill="#ffda67" />
              <path d="M-8 -11V11M1 -11V11" strokeWidth="5" />
              <circle cx="12" r="2" />
              <circle cy="17" r="5" fill="#ffd264" />
            </g>
          )}
        </g>
      ) : g === 1 ? (
        <>
          <path d="M170 112H234L220 159H183Z" fill="#ef8662" />
          <path d="M202 116V65M202 98Q151 92 159 56Q198 53 202 98Q207 40 256 49Q265 98 202 98" fill="#69c075" />
          {!step && <rect x="111" y="13" width="29" height="149" fill="#67539c" />}
        </>
      ) : g === 2 ? (
        <>
          {step ? (
            <ellipse cx="187" cy="136" rx="92" ry="19" fill="#429fe0" />
          ) : (
            <rect x="212" y="73" width="75" height="75" rx="12" fill="#f3fcff" />
          )}
        </>
      ) : g === 3 ? (
        <>
          <path d="M83 146Q111 114 173 136T311 126V157H83Z" fill="#429fe0" />
          {step === 1 && <path d="M164 121q-15-17 0-33t0-30M195 119q-15-17 0-33t0-30" fill="none" stroke="#fff" />}
          {step === 2 && (
            <>
              <path d="M153 64Q122 28 174 31Q214 0 238 33Q292 30 277 64Z" fill="white" />
              <path d="M174 80l-7 14M223 86l-7 14M257 81l-7 14" stroke="#3883ca" />
            </>
          )}
        </>
      ) : g === 4 ? (
        <>
          <path d="M75 41V101A34 34 0 0 0 143 101V41" fill="none" stroke="#d75452" strokeWidth="23" />
          <rect x={step ? 145 : 245} y="32" width="18" height="40" rx="9" fill="#dee8e7" />
          <rect x="226" y="100" width="60" height="40" fill="#bd834e" />
        </>
      ) : g === 5 ? (
        <>
          <path d="M117 93H243L231 160H129Z" fill={step ? '#438fdf' : '#fff'} />
          <path d="M94 21H266L190 86H170Z" fill={step ? '#fff' : '#629ecc'} />
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={i} cx={144 + i * 17} cy={step ? 53 : 33 + (i % 2) * 14} r="5" fill="#dfa551" />
          ))}
        </>
      ) : (
        <>
          <path
            d={'M70 60V30H151M151 30L210 ' + (step === 2 ? 30 : 10) + 'M210 30H276V139H70V' + (step ? 83 : 119)}
            fill="none"
          />
          <rect x="56" y="58" width="28" height="43" fill="#f58a66" />
          <circle cx="277" cy="85" r="30" fill={step === 2 ? '#ffda48' : '#fff'} />
          <path d="M263 89l8-10 9 10 8-10" fill="none" />
        </>
      )}
    </svg>
  )
}
