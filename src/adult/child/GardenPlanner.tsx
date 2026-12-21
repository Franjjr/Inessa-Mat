import { useEffect, useState } from 'react'
import { updateChild } from '@/data'
import type { ChildProfile, SubjectId } from '@/types'
import { catalog } from '@/content/course'
import { localDay } from '@/content/progression'
import type { Flags } from '@/world/mail/logic'
import { useGardenDay } from '@/world/garden/useGardenDay'
import { timeline, blank, days, stats, suggestions, workbook } from '@/world/garden/logic'
import s from './GardenPlanner.module.css'

type Props = { child: ChildProfile; flags: Flags; enabled: { id: SubjectId; name: string }[] }
export default function GardenPlanner(props: Props) {
  const [open, toggle] = useState(false)
  const [picked, pick] = useState<SubjectId>()
  const choice = props.enabled.find((x) => x.id === picked) ?? props.enabled[0]
  if (!choice) return null
  return (
    <details onToggle={(e) => toggle(e.currentTarget.open)} className={s.planner}>
      <summary>El jardín · Semana, libros y exámenes</summary>
      {open && (
        <>
          <p>
            La misión combina las asignaturas activas. La semana empieza el lunes. Las duraciones son orientativas y no
            hay cuenta atrás.
          </p>
          <div>
            {props.enabled.map(({ id, name }) => (
              <button type="button" key={id} aria-pressed={id === choice.id} onClick={() => pick(id)}>
                {name}
              </button>
            ))}
          </div>
          <Editor
            key={props.child.id + ':' + props.child.grade + ':' + choice.id}
            {...props}
            id={choice.id}
            name={choice.name}
          />
        </>
      )}
    </details>
  )
}
const toggleItem = (list: number[], n: number) => (list.includes(n) ? list.filter((x) => x !== n) : [...list, n])

function Editor({ child, flags, id, name }: Props & { id: SubjectId; name: string }) {
  const g = child.grade ?? 3
  const titles = catalog(id, g)
  const initial = child.settings.garden?.[g]?.[id] ?? blank()
  const [draft, set] = useState(initial)
  const [shared, share] = useState(!!child.settings.sharedGarden)
  const [busy, lock] = useState(false)
  const [msg, say] = useState('')
  const now = useGardenDay()
  const [text, write] = useState('')
  const [photo, load] = useState<File>()
  const [image, preview] = useState('')
  const [scanning, scan] = useState(false)
  const [status, inform] = useState('')
  useEffect(
    () => () => {
      if (image) URL.revokeObjectURL(image)
    },
    [image],
  )
  async function recognize(file: File) {
    scan(true)
    inform('Leyendo en este dispositivo…')
    try {
      const { createWorker, OEM } = await import('tesseract.js')
      const worker = await createWorker('spa', OEM.LSTM_ONLY, {
        workerPath: '/ocr-v1/worker.js',
        corePath: '/ocr-v1/core.js',
        langPath: '/ocr-v1',
        workerBlobURL: false,
        cacheMethod: 'none',
        errorHandler: () => {},
      })
      try {
        const result = await worker.recognize(file)
        write(result.data.text.slice(0, 6000))
        inform(
          result.data.text.trim()
            ? 'Comprueba el texto y selecciona los temas que correspondan.'
            : 'No se distinguen palabras. Prueba otra foto o escribe los títulos.',
        )
      } finally {
        await worker.terminate()
      }
    } catch {
      inform('No se pudo leer. Comprueba la conexión la primera vez o escribe los títulos.')
    } finally {
      scan(false)
    }
  }
  async function save() {
    lock(true)
    say('')
    try {
      const garden = child.settings.garden ?? {}
      await updateChild(child.id, {
        settings: {
          ...child.settings,
          sharedGarden: shared,
          garden: { ...garden, [g]: { ...garden[g], [id]: draft } },
        },
      })
      say('Guardado para las próximas misiones.')
    } catch {
      say('No se pudo guardar. Inténtalo otra vez.')
    } finally {
      lock(false)
    }
  }
  const trend = timeline(flags, g, id, now)
  const st = stats(flags, g, id, now)
  const candidates = suggestions(text, titles)
  const link = g === 3 && id === 'math' ? workbook(draft.page) : []
  return (
    <section onChangeCapture={() => say('')}>
      <h3>
        {name} · {g}.º
      </h3>
      <p>
        Esta semana ha practicado {st.weekly} de {initial.goal} días propuestos. En los últimos 30 días completó sin
        ayuda {st.current.clean} de {st.current.total} {st.current.total === 1 ? 'práctica' : 'prácticas'} de dos retos.
        En los 30 anteriores, {st.earlier.clean} de {st.earlier.total}.
      </p>
      {st.workshops.total > 0 && (
        <p>
          En los últimos 30 días completó {st.workshops.total} {st.workshops.total === 1 ? 'taller' : 'talleres'} del
          jardín. En {st.workshops.help} usó una pista o rectificó una respuesta.
        </p>
      )}
      {child.settings.exams
        ?.filter((e) => e.subject === id && e.date >= localDay(now))
        .map((e) => (
          <p key={e.id}>Examen del cole · {e.date.split('-').reverse().join('/')} · Ya aparece en el jardín.</p>
        ))}
      {!!trend.length && (
        <details>
          <summary>Evolución por tema · 60 días</summary>
          <p>Prácticas sin ayuda sobre el total, de los 30 días anteriores a los últimos 30.</p>
          {trend.map(({ title, past, current }) => (
            <p key={title}>
              {title} · {past.length ? past.filter(Boolean).length + '/' + past.length : '—'} →{' '}
              {current.length ? current.filter(Boolean).length + '/' + current.length : '—'}
            </p>
          ))}
        </details>
      )}
      {st.hard && (
        <p>En las dos últimas prácticas necesitó ayuda. Elegid un solo tema y pedidle que os cuente el primer paso.</p>
      )}
      {st.easy && (
        <p>
          Ha completado tres prácticas seguidas sin ayuda en días distintos. Probad a mezclar temas o a explicar un
          ejemplo nuevo.
        </p>
      )}
      <label>
        Objetivo semanal{' '}
        <select value={draft.goal} onChange={(e) => set({ ...draft, goal: +e.target.value })}>
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <option key={n} value={n}>
              {n} {n === 1 ? 'día' : 'días'}
            </option>
          ))}
        </select>
      </label>
      <p>Días preferidos</p>
      <div>
        {[1, 2, 3, 4, 5, 6, 0].map((d) => (
          <button
            type="button"
            aria-label={['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][d]}
            aria-pressed={draft.weekdays.includes(d)}
            key={d}
            onClick={() => {
              say('')
              set({ ...draft, weekdays: toggleItem(draft.weekdays, d) })
            }}
          >
            {days[d]}
          </button>
        ))}
      </div>
      <label>
        Examen <input type="date" value={draft.exam} onChange={(e) => set({ ...draft, exam: e.target.value })} />
      </label>
      <p>
        {draft.exam && draft.exam < localDay(now) ? 'El examen ya pasó. ' : ''}Durante los siete días previos y el día
        del examen se da prioridad a esta materia. Puedes borrar la fecha para mantener solo la práctica habitual.
      </p>
      <label>
        Página actual{' '}
        <input
          type="number"
          min={0}
          max={9999}
          value={draft.page || ''}
          onChange={(e) => set({ ...draft, page: Math.min(9999, Math.max(0, Math.floor(+e.target.value))) })}
        />
      </label>
      {g === 3 && id === 'math' && (
        <p>
          Para «Inessa y la Magia de los Números», las páginas 7 a 48 sugieren práctica relacionada.{' '}
          {link.map((i) => (
            <button
              key={i}
              aria-pressed={draft.topics.includes(i)}
              onClick={() => {
                say('')
                set({ ...draft, topics: toggleItem(draft.topics, i) })
              }}
            >
              {titles[i]}
            </button>
          ))}
        </p>
      )}
      <details>
        <summary>Leer una foto o pegar el índice</summary>
        <p>
          Usa una foto del índice sin datos personales. La imagen y el texto se procesan aquí y se descartan al cerrar
          el plan. Solo se guardan las opciones que confirmes.
        </p>
        <input
          type="file"
          aria-label="Foto del índice"
          accept="image/*"
          disabled={scanning}
          onChange={(e) => {
            const f = e.target.files?.[0]
            load(f)
            preview(f ? URL.createObjectURL(f) : '')
            inform('')
          }}
        />
        {image && photo && (
          <>
            <img src={image} alt="Índice seleccionado" />
            <button disabled={scanning} onClick={() => void recognize(photo)}>
              Leer foto
            </button>
          </>
        )}
        <p role="status">{status}</p>
        <label>
          Títulos del índice
          <textarea
            rows={4}
            maxLength={6000}
            disabled={scanning}
            value={text}
            onChange={(e) => write(e.target.value)}
          />
        </label>
        {text && (
          <p>
            {candidates.length
              ? 'Coincidencias orientativas. Toca para incluir o quitar.'
              : 'Sin coincidencias claras. Selecciona los temas a mano.'}
          </p>
        )}
        {candidates.map((i) => (
          <button
            key={i}
            aria-pressed={draft.topics.includes(i)}
            onClick={() => {
              say('')
              set({ ...draft, topics: toggleItem(draft.topics, i) })
            }}
          >
            {titles[i]}
          </button>
        ))}
      </details>
      <details>
        <summary>Temas del colegio · {draft.topics.length} elegidos</summary>
        {titles.map((title, i) => (
          <label key={title}>
            <input
              type="checkbox"
              checked={draft.topics.includes(i)}
              onChange={() => set({ ...draft, topics: toggleItem(draft.topics, i) })}
            />{' '}
            {Math.floor((i * 3) / titles.length) + 1}.º trimestre · {title}
          </label>
        ))}
      </details>
      <p>{draft.topics.map((i) => titles[i]).join(' · ') || 'Sin selección, la misión sigue el progreso.'}</p>
      <label>
        <input type="checkbox" checked={shared} onChange={(e) => share(e.target.checked)} /> Activar el arcoíris
        compartido para este perfil en todas las materias
      </label>
      <p>
        Actívalo en dos perfiles de la misma familia. Al completar cada uno una misión esta semana aparecerá un
        arcoíris. No se muestran nombres ni puntuaciones de otros perfiles.
      </p>
      <button disabled={busy} onClick={() => void save()}>
        Guardar plan de {name}
      </button>
      <button
        disabled={busy}
        onClick={() => {
          set(blank())
          say('Pulsa Guardar para restablecer esta materia.')
        }}
      >
        Restablecer materia
      </button>
      <p role="status">{msg}</p>
    </section>
  )
}
