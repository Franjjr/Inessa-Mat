import { useState } from 'react'
import { Art } from '../plaza/Art'
import { alternative, limit, same, signs, value, type Problem } from './logic'
import s from './mail.module.css'
import { speech } from '@/audio'

const crops = [
  ['fresas', 'huerto'],
  ['zanahorias', 'carrot'],
] as const
const equation = (p: Problem) => [p.a, p.op, p.b, '=', value(p)].join(' ')
export function Invent({
  grade,
  busy,
  finish,
}: {
  grade: number
  busy: boolean
  finish: (clean: boolean, msg: string) => void
}) {
  const max = limit(grade)
  const [p, set] = useState<Problem>({ a: Math.min(grade + 2, max), b: 2, op: '+' })
  const [crop, choose] = useState(0)
  const [first, keep] = useState<Problem>()
  const [help, hint] = useState(false)
  const [note, say] = useState('')
  const [word, id] = crops[crop]
  const { op, a, b } = p
  const challenge =
    op === '×'
      ? 'Preparo ' + a + (a === 1 ? ' caja. Pongo ' : ' cajas. En cada una pongo ') + b + '. ¿Cuántas hay en total?'
      : 'Tengo ' +
        a +
        '. ' +
        (op === '+' ? 'Me regalan ' + b + '. ¿Cuántas tengo ahora?' : 'Regalo ' + b + '. ¿Cuántas me quedan?')
  const update = (patch: Partial<Problem>) => {
    set({ ...p, ...patch })
    say('')
  }
  const sample = alternative(p, grade)
  function check() {
    if (value(p) < 0) {
      say('No puedes regalar más de las que tienes. Cambia una cantidad.')
      return
    }
    if (!first) {
      if (!sample) {
        say('Con estos números solo hay una forma en el taller. Prueba con cantidades más pequeñas.')
        return
      }
      keep(p)
      say('¡Una forma! Cambia los números o la acción. El resultado debe ser el mismo.')
      return
    }
    if (same(first, p)) {
      say('Cambiar solo el orden no vale. Prueba con otra pareja o cambia la acción.')
      return
    }
    if (value(first) !== value(p)) {
      hint(true)
      say('Te sale ' + value(p) + '. Busca un resultado ' + (value(p) > value(first) ? 'menor.' : 'mayor.'))
      return
    }
    finish(!help, equation(first) + ' y ' + equation(p) + '. ¿Qué cambia en la historia para que las dos den lo mismo?')
  }
  const control = (name: 'a' | 'b', title: string) => (
    <div className={s.counter}>
      <span>{title}</span>
      <button
        disabled={p[name] <= 1 || busy}
        aria-label={'Quitar · ' + title}
        onClick={() => update({ [name]: p[name] - 1 })}
      >
        −
      </button>
      <b>{p[name]}</b>
      <button
        disabled={p[name] >= max || busy}
        aria-label={'Añadir · ' + title}
        onClick={() => update({ [name]: p[name] + 1 })}
      >
        +
      </button>
    </div>
  )
  return (
    <>
      <h2>{first ? 'Busca otra forma de llegar a ' + value(first) : 'Inventa la merienda'}</h2>
      {first ? (
        <strong>Primera idea · {equation(first)}</strong>
      ) : (
        <div className={s.row}>
          {crops.map(([w, i], n) => (
            <button key={i} aria-pressed={crop === n} onClick={() => choose(n)}>
              <Art id={i} />
              {w}
            </button>
          ))}
        </div>
      )}
      <div className={s.row}>
        {(grade === 1 ? signs.slice(0, 2) : signs).map((sign, i) => (
          <button key={sign} disabled={busy} aria-pressed={op === sign} onClick={() => update({ op: sign })}>
            {['Juntar', 'Regalar', 'Hacer grupos'][i]}
          </button>
        ))}
      </div>
      <div className={s.row}>
        {control('a', op === '×' ? 'Cajas' : 'Al empezar')}
        {control('b', op === '×' ? 'En cada caja' : op === '+' ? 'Me dan' : 'Doy')}
      </div>
      {grade <= 3 && (
        <div className={s.objects} aria-hidden>
          {Array.from({ length: op === '×' ? a : 2 }, (_, i) => (
            <span key={i} className={op === '−' && i ? s.out : ''}>
              {Array.from({ length: op === '×' || i ? b : a }, (_, n) => (
                <Art key={n} id={id} />
              ))}
            </span>
          ))}
        </div>
      )}
      <p>
        Mi historia de {word}. {challenge}
      </p>
      <div className={s.row}>
        <button
          onClick={() => void speech.say('Mi historia de ' + word + '. ' + challenge, { force: true, interrupt: true })}
        >
          Escuchar
        </button>
        <button className={s.go} disabled={busy} onClick={check}>
          {first ? 'Comprobar' : 'Guardar mi idea'}
        </button>
        {first && (
          <button
            disabled={busy}
            onClick={() => {
              const alt = alternative(first, grade)!
              hint(true)
              say(
                'Prueba con ' +
                  alt.a +
                  ' al principio y la acción «' +
                  { '+': 'Juntar', '−': 'Regalar', '×': 'Hacer grupos' }[alt.op] +
                  '». ¿Qué otro número necesitas?',
              )
            }}
          >
            Una pista
          </button>
        )}
      </div>
      <p role="status">
        {note || (!first ? 'Elige la acción y las cantidades. Cuenta tu problema a otra persona.' : '')}
      </p>
    </>
  )
}
