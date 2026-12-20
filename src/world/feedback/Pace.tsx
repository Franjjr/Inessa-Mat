import { useState } from 'react'
import { updateProgress } from '@/data'
import { feedbackKey, paceLabels, type Area } from './logic'
import s from './feedback.module.css'

export function Pace({
  childId,
  grade,
  area,
  onChange,
}: {
  childId: string
  grade: number
  area: Exclude<Area, 'familia'>
  onChange: (offset: number) => void
}) {
  const [picked, setPicked] = useState<number>()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  async function select(i: number, when: Date) {
    setPending(true)
    setError(false)
    const key = feedbackKey(grade, area, i, when)
    try {
      await updateProgress(childId, (p) => ({ ...p, flags: { ...p.flags, [key]: true } }))
      setPicked(i)
      onChange(i - 1)
    } catch {
      setError(true)
    } finally {
      setPending(false)
    }
  }
  return (
    <div className={s.pace} role="group" aria-label="Ritmo de los retos">
      <strong>¿Cómo quieres el próximo reto?</strong>
      <div>
        {paceLabels.map((label, i) => (
          <button
            type="button"
            disabled={pending}
            aria-pressed={i === picked}
            key={label}
            onClick={() => void select(i, new Date())}
          >
            {label}
          </button>
        ))}
      </div>
      <small role="status">
        {error
          ? 'No se ha podido guardar. Inténtalo otra vez.'
          : picked === undefined
            ? 'Puedes dejarlo como está.'
            : 'Listo. Solo cambia el ritmo de hoy.'}
      </small>
    </div>
  )
}
