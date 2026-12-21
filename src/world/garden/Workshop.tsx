import { useSpeed } from '../garden/speed'
import { useState } from 'react'
import { Character } from '@/art'
import { speech } from '@/audio'
import type { SubjectId } from '@/types'
import { ReadAlong } from './Reader'
import { activity, orchard, experiments, controls, answers } from './workshops'
import s from './garden.module.css'

export function Workshop({
  id,
  g,
  seed,
  number,
  busy,
  complete,
}: {
  id: SubjectId
  g: number
  seed: number
  number: number
  busy: boolean
  complete: (clean: boolean) => void
}) {
  const item = activity(g, id, seed, number)
  const [wrong, miss] = useState(false),
    [tip, hint] = useState(false),
    [done, finish] = useState(false)
  const [picked, set] = useState<number[]>([])
  const [step, advance] = useState(0)
  const speed = useSpeed()
  const field = orchard(g, seed)
  const math = id === 'math',
    lab = id === 'science'
  const [title, ask, why, question, answer, other] = experiments[g - 1]
  const task = math ? field.ask : lab ? ask : item.title
  const actions = controls[g - 1]
  const ready = lab ? step === actions.length : step > 0
  const prompt = lab ? question : item.question,
    correct = lab ? answer : item.answer
  const options = lab ? answers(seed, answer, other) : item.options
  function check(ok: boolean) {
    if (!ok) {
      miss(true)
      hint(true)
      return
    }
    hint(false)
    finish(true)
  }
  function toggle(i: number) {
    set(picked.includes(i) ? picked.filter((n) => n !== i) : [...picked, i])
  }
  const explain = lab ? why : math ? 'Hay ' + field.target + ' flores en el jardín.' : item.why
  return (
    <div className={s.work}>
      <h2>
        {math
          ? 'El vivero'
          : lab
            ? title
            : id === 'history'
              ? 'La línea del tiempo'
              : id === 'english'
                ? 'El taller de Inglés'
                : 'El taller de palabras'}
      </h2>
      <ReadAlong text={task} />
      {lab && (
        <>
          <Experiment g={g} step={step} />
          {!ready && (
            <button className={s.gold} onClick={() => advance(step + 1)}>
              {actions[step]}
            </button>
          )}
          {step > 0 && !done && <button onClick={() => advance(0)}>Repetir experimento</button>}
        </>
      )}
      {math && (
        <>
          <div className={s.plot} style={{ gridTemplateColumns: 'repeat(' + field.cols + ',1fr)' }}>
            {Array.from({ length: field.count }, (_, i) => (
              <button
                disabled={done}
                aria-label={'Hueco ' + (i + 1)}
                aria-pressed={picked.includes(i)}
                key={i}
                onClick={() => toggle(i)}
              >
                {picked.includes(i) ? '🌼' : '·'}
              </button>
            ))}
          </div>
          <p>
            {picked.length} de {field.count} huecos plantados
          </p>
          {!done && (
            <button className={s.gold} onClick={() => check(picked.length === field.target)}>
              Comprobar jardín
            </button>
          )}
        </>
      )}
      {!math && !lab && (
        <>
          <div className={s.sequence} aria-label="Mi secuencia">
            {picked.map((n, i) => (
              <button key={n} disabled={ready} onClick={() => toggle(n)}>
                {i + 1} · {item.tiles[n]}
              </button>
            ))}
            {!picked.length && (
              <p>
                {id === 'history' ? 'Toca las tarjetas en el orden que indica el título' : 'Toca las piezas en orden'}
              </p>
            )}
          </div>
          {!ready && (
            <>
              <div className={s.buttons}>
                {item.tiles.map((tile, i) => (
                  <button
                    key={i}
                    aria-pressed={picked.includes(i)}
                    onClick={() => {
                      toggle(i)
                      void speech.say(tile, {
                        force: true,
                        interrupt: true,
                        voice: item.spokenEnglish ? 'english' : undefined,
                        rate: speed,
                      })
                    }}
                  >
                    {tile}
                  </button>
                ))}
              </div>
              <button onClick={() => set([])}>Vaciar</button>
              <button
                className={s.gold}
                disabled={picked.length !== item.tiles.length}
                onClick={() => {
                  if (picked.every((x, j) => item.tiles[x] === item.pieces[j])) {
                    advance(1)
                    hint(false)
                  } else {
                    miss(true)
                    hint(true)
                    const start = picked.findIndex((x, j) => item.tiles[x] !== item.pieces[j])
                    set(picked.slice(0, start))
                  }
                }}
              >
                Comprobar orden
              </button>
            </>
          )}
        </>
      )}
      {!math && ready && !done && (
        <>
          <ReadAlong text={prompt} />
          <div className={s.buttons}>
            {options.map((o) => (
              <button key={o} onClick={() => check(o === correct)}>
                {o}
              </button>
            ))}
          </div>
        </>
      )}
      {!done && (!lab || ready) && (
        <button
          onClick={() => {
            miss(true)
            hint(true)
          }}
        >
          Una pista
        </button>
      )}
      {tip && !done && (
        <p role="status">
          {math ? field.hint : lab ? why : ready ? item.why : 'Conserva lo que ya está bien. ' + item.hint}
        </p>
      )}
      {done && (
        <>
          <Character id="frog" size={80} pose="cheer" />
          <p role="status">{explain}</p>
          <button disabled={busy} className={s.gold} onClick={() => complete(!wrong && !tip)}>
            Recoger semilla ›
          </button>
        </>
      )}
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
      {g === 1 ? (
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
