import type { ChildProfile, SubjectId } from '@/types'
import { priority } from '@/world/course/progress'
import { useGardenDay } from '@/world/garden/useGardenDay'
import { report } from '@/world/island/progress'
import type { Flags } from '@/world/mail/logic'
import s from './IslandReport.module.css'

const suggested = {
  math: 'Representar el problema con objetos.',
  language: 'Inventar una frase y explicar una palabra.',
  english: 'Escuchar la expresión y usarla en una conversación.',
  science: 'Hacer una predicción y explicar cómo comprobarla.',
  history: 'Buscar una imagen que sirva de fuente.',
}
export default function IslandReport({
  child,
  enabled,
  flags,
  save,
  busy,
}: {
  child: ChildProfile
  flags: Flags
  enabled: { id: SubjectId; name: string }[]
  save: (key: string) => Promise<void>
  busy: boolean
}) {
  const day = useGardenDay()
  const grade = child.grade ?? 3
  const summaries = enabled
    .map(({ id, name }) => ({ id, name, ...report(child, id, flags, day) }))
    .sort(
      (a, b) =>
        Number(!!b.exam) - Number(!!a.exam) ||
        a.exam.localeCompare(b.exam) ||
        b.due.length - a.due.length ||
        a.monitor.last - b.monitor.last,
    )
  if (!summaries.length) return null
  return (
    <details className={s.report}>
      <summary>Mi semana en familia · Mapa de aprendizaje</summary>
      <p>
        Esta semana del jardín empieza el lunes. Las visitas a las islas cuentan los últimos siete días. Una ayuda
        indica que pidió una pista o rectificó, sin penalización.
      </p>
      <h3>Propuesta para los próximos días</h3>
      <ol>
        {summaries.map((r) => (
          <li key={r.id}>
            <b>{r.name}</b> · {r.exam ? 'Examen ' + r.exam.split('-').reverse().join('/') + ' · ' : ''}
            {r.title}.{' '}
            {r.due.length ? 'Volver a practicar.' : r.monitor.easy ? 'Inventar una variante.' : suggested[r.id]}
          </li>
        ))}
      </ol>
      {summaries.map((r) => (
        <details key={r.id}>
          <summary>
            {r.name} · {r.monitor.weekly} {r.monitor.weekly === 1 ? 'día' : 'días'} de temario esta semana ·{' '}
            {r.due.length} para repasar
          </summary>
          <p>
            Islas · {r.week.length} {r.week.length === 1 ? 'visita terminada' : 'visitas terminadas'}, {r.independent}{' '}
            sin pistas ni rectificaciones.
          </p>
          {r.problem && (
            <p>En la última visita a las islas necesitó apoyo para este paso · {r.problem.toLowerCase()}.</p>
          )}
          <p>
            Temario · Últimos 30 días ·{' '}
            {r.monitor.current.total
              ? r.monitor.current.clean + ' de ' + r.monitor.current.total + ' sin ayuda'
              : 'sin prácticas'}
            . Los 30 anteriores ·{' '}
            {r.monitor.earlier.total ? r.monitor.earlier.clean + ' de ' + r.monitor.earlier.total : 'sin prácticas'}.
          </p>
          {r.monitor.hard && <p>En las dos últimas prácticas necesitó apoyo. Repetidlo con un ejemplo más sencillo.</p>}
          {r.monitor.easy && <p>Tres prácticas autónomas en días distintos. Probad una situación diferente.</p>}
          {r.need && <p>{r.tip}</p>}
          <p>
            <b>Sin pantalla</b> · {r.offline}
          </p>
          <button disabled={busy} onClick={() => void save(priority(grade, r.id, r.target))}>
            Proponer «{r.title}»
          </button>
          <div className={s.map}>
            {r.map.map((m) => (
              <div key={m.index} data-state={m.state}>
                <b>{m.name}</b>
                <span>{m.state}</span>
              </div>
            ))}
          </div>
        </details>
      ))}
      <small>
        El mapa usa Mi temario y el jardín. «Repasar» marca una revisión programada. «Recordado» requiere dos avances
        separados en el tiempo. Las actividades abiertas de las islas se comentan en familia.
      </small>
    </details>
  )
}
