import { lazy, Suspense, useState } from 'react'
import { updateProgress } from '@/data'
import { localDay } from '@/content/progression'
import { attempts, track } from '@/world/mail/trail/progress'
import { allowed, extra, record, setting } from '@/world/mail/logic'
import { SUBJECTS, type ChildProfile, type ProgressState } from '@/types'
import { SwitchRow } from './SwitchRow'
import s from '../shared/adult.module.css'
import { syllabusForGrade, topicTitle, availableTopics } from '@/content/syllabus'
import { focusKey, schoolFocus } from '@/content/schoolFocus'
const IslandReport=lazy(()=>import('./IslandReport'))
const GardenPlanner=lazy(()=>import('./GardenPlanner'))
const CourseReport = lazy(() => import('./CourseReport'))
export function MailReport({
  child,
  progress,
  saved,
}: {
  child: ChildProfile
  progress: ProgressState
  saved: (p: ProgressState) => void
}) {
  const grade = child.grade ?? 3
  const flags = progress.flags ?? {}
  const enabled = allowed(child, flags)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [now] = useState(() => new Date())
  const start = new Date(now)
  start.setDate(start.getDate() - 6)
  async function save(key: string) {
    setBusy(true)
    setMsg('')
    try {
      saved(await updateProgress(child.id, (p) => ({ ...p, flags: { ...p.flags, [key]: true } })))
      setMsg('Cambio guardado.')
    } catch {
      setMsg('No se pudo guardar. Inténtalo otra vez.')
    } finally {
      setBusy(false)
    }
  }
  const course = syllabusForGrade(grade)
  return (
    <section className={s.card} aria-label="Correo del bosque">
      <h2>Correo del bosque · {grade}.º</h2>
      <p>
        Cada taller abre también el temario de los tres trimestres y sus proyectos. Historia incluye geografía y
        convivencia. Las demás materias se eligen en «Asignaturas».
      </p>
      {SUBJECTS.filter((x) => extra(x.id, grade)).map((x) => (
        <SwitchRow
          key={x.id}
          label={'Taller de ' + x.name}
          checked={enabled.some((e) => e.id === x.id)}
          disabled={busy}
          onChange={(on) => void save(setting(grade, x.id, on, Date.now()))}
        />
      ))}
      {grade === 2 && enabled.some((x) => x.id === 'math') && (
        <label>
          ¿Qué estáis viendo en Matemáticas?
          <select
            style={{ display: 'block', maxWidth: '100%', font: 'inherit', minHeight: 46 }}
            disabled={busy}
            value={schoolFocus(flags, course)?.id ?? ''}
            onChange={(e) => void save(focusKey(grade, e.target.value))}
          >
            <option value="">Elegir según el progreso</option>
            {availableTopics(course).map((t) => (
              <option key={t.id} value={t.id}>
                {topicTitle(t)}
              </option>
            ))}
          </select>
        </label>
      )}
      <Suspense fallback={<p>Cargando temario…</p>}>
        <IslandReport child={child} flags={flags} enabled={enabled} save={save} busy={busy}/>
        <GardenPlanner child={child} enabled={enabled} flags={flags}/>
        <CourseReport flags={flags} enabled={enabled} save={save} busy={busy} g={grade} />
      </Suspense>
      {msg && <p role="status">{msg}</p>}
      <details>
        <summary>Ruta de pistas · Últimos siete días</summary>
        <p>
          La primera cifra indica cuántas secuencias ordenó sin pistas ni correcciones. La segunda recoge las preguntas
          de razonamiento acertadas al primer intento.
        </p>
        {enabled.map(({ id, name }) => {
          const past = attempts(flags, grade, id)
          const week = past.filter((p) => p.day >= localDay(start) && p.day <= localDay(now))
          if (!week.length) return <p key={id}>{name} · Sin paradas terminadas esta semana.</p>
          const { positions, review } = track(past, localDay(now))
          const order = week.filter((p) => p.order).length
          const reason = week.filter((p) => p.reason).length
          const recalls = positions.filter((p) => p.box >= 2).length
          return (
            <p key={id}>
              <strong>{name}</strong> · Ordenar {order} de {week.length} · Razonar {reason} de {week.length}.{' '}
              {recalls > 0 && (
                <>Paradas resueltas sin ayuda en días distintos desde el último tropiezo · {recalls} de 3. </>
              )}
              {review
                ? 'Hay un repaso pendiente. Dejad que lo intente antes de ofrecer pistas.'
                : order < reason
                  ? 'Probad a colocar las pistas en papel antes de tocar la pantalla.'
                  : reason < week.length
                    ? 'Preguntadle por qué una pista tiene que ir antes que otra.'
                    : 'Que invente un cambio y os explique qué ocurriría.'}
            </p>
          )
        })}
      </details>
      <details>
        <summary>Cartas de los últimos siete días</summary>
        {enabled.map(({ id, name }) => {
          const days = record(flags, grade, id).filter((p) => p.day >= localDay(start) && p.day <= localDay(now))
          const independent = days.filter((p) => p.clean).length
          return (
            <p key={id}>
              <strong>{name}</strong> ·{' '}
              {days.length
                ? id === 'math'
                  ? (days.length === 1
                      ? 'Un problema con dos soluciones.'
                      : days.length + ' problemas con dos soluciones.') + ' Probad a cambiar qué dato se pregunta.'
                  : independent +
                    ' de ' +
                    days.length +
                    ' cartas a la primera sin pistas. ' +
                    (independent < days.length
                      ? 'Probad las parejas con objetos o dibujos antes de volver a jugar.'
                      : 'Pedidle que invente otra pareja y explique la relación.')
                : 'Sin cartas terminadas.'}
            </p>
          )
        })}
        <p>La explicación oral queda en casa. Las cartas se cuentan aparte de las clases y los exámenes.</p>
      </details>
    </section>
  )
}
