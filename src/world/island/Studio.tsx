import type { SubjectId } from '@/types'
import { ReadAlong } from '../garden/Reader'
import s from './island.module.css'

import { kits, parts, designText } from './design'
const questions: Record<SubjectId, string> = {
  math: '¿Qué cambia si subes el precio?',
  language: '¿Qué ocurrirá después?',
  english: '¿Puedes decirlo sin mirar?',
  science: 'Cambia una sola condición. ¿Qué diferencias esperas ver en una semana?',
  history: '¿Qué podría ser real en esa época y qué sería fantasía?',
}
export function Studio({ id, code, change }: { id: SubjectId; code: number; change: (n: number) => void }) {
  const choices = parts(id, code)
  return (
    <div className={s.note}>
      <b>Mi taller</b>
      {kits[id].map((row, i) => (
        <div className={s.flex} key={i}>
          {row.map((x, j) => (
            <button
              key={x}
              lang={id === 'english' ? 'en' : 'es'}
              aria-pressed={x === choices[i]}
              onClick={() => change(code + (j - row.indexOf(choices[i])) * 3 ** i)}
            >
              {x}
            </button>
          ))}
        </div>
      ))}
      <ReadAlong text={designText(id, code)} english={id === 'english'} />
      <p>{questions[id]}</p>
    </div>
  )
}
