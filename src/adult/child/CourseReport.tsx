import { useState } from 'react'
import { coaching } from '@/world/course/coaching'
import { catalog } from '@/content/course'
import { plan, priority } from '@/world/course/progress'
import type { Flags } from '@/world/mail/logic'
import type { SubjectId } from '@/types'

export default function CourseReport({
  flags,
  g,
  enabled,
  save,
  busy,
}: {
  flags: Flags
  g: number
  enabled: { id: SubjectId; name: string }[]
  save: (key: string) => void
  busy: boolean
}) {
  const [now] = useState(() => new Date())
  return (
    <details>
      <summary>Temario de {g}.º · Avances y próximo tema</summary>
      <p>
        Un tema se considera recordado tras dos prácticas sin ayuda en días distintos. La elección familiar tiene
        prioridad una vez en «Mi temario». Los proyectos los confirma la niña.
      </p>
      {enabled.map(({ id, name }) => {
        const coach = coaching(flags, g, id, now)
        const titles = catalog(id, g)
        const p = plan(flags, g, id, titles.length, now)
        return (
          <section key={id}>
            <h3>
              {name} · {g}.º
            </h3>
            <p>
              {p.done} de {titles.length} temas practicados · {p.recalled} recordados ·{' '}
              {p.projects.filter(Boolean).length} de 3 proyectos.
            </p>
            <p>
              {p.selected ? 'Elegido en casa' : p.review ? 'Para repasar' : 'Sugerencia'} · {titles[p.next.index]}
            </p>
            <p>Lecturas · {coach.schedule.positions.filter((p) => p.last).length} de 3 exploradas.</p>
            {!!coach.recent.length && (
              <details>
                <summary>
                  Cómo acompañar ·{' '}
                  {coach.recent.length === 1 ? 'última actividad' : 'últimas ' + coach.recent.length + ' actividades'}
                </summary>
                <p>
                  Se cuenta una vez por actividad cada paso que necesitó otro intento o ayuda. La lectura se sigue
                  aparte del dominio de los temas.
                </p>
                {coach.counts.length ? (
                  coach.counts.map(({ skill, count, copy }) => (
                    <p key={skill}>
                      <b>
                        {copy[0]} · {count}
                      </b>{' '}
                      {copy[2]}
                    </p>
                  ))
                ) : (
                  <p>Sin pistas ni correcciones en estas actividades. Probad una situación diferente.</p>
                )}
              </details>
            )}
            <label>
              Próximo tema de {name}
              <select
                style={{ display: 'block', maxWidth: '100%', font: 'inherit', minHeight: 46 }}
                disabled={busy}
                value={p.selected?.index ?? -1}
                onChange={(e) => save(priority(g, id, Number(e.target.value)))}
              >
                <option value={-1}>Según el progreso</option>
                {titles.map((title, i) => (
                  <option key={i} value={i}>
                    {i + 1}. {title}
                    {p.positions[i].box >= 2 ? ' ✓' : p.positions[i].last ? ' · Practicado' : ''}
                  </option>
                ))}
              </select>
            </label>
          </section>
        )
      })}
    </details>
  )
}
