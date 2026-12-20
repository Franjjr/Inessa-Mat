import { useState } from 'react'
import { updateProgress } from '@/data'
import type { MasteryMap, ProgressState } from '@/types'
import { games, plan, weeklyGuide, schoolKey, stalls, type Game } from '@/world/plaza/plan'
import { schoolFocus, focusKey } from '@/content/schoolFocus'
import { localDay } from '@/content/progression'
import { syllabusForGrade, topicTitle } from '@/content/syllabus'
import { lessons } from '@/world/plaza/lessons'
import { feedbackKey, recentFeedback, observations, suggestions } from '@/world/feedback/logic'
import adult from '../shared/adult.module.css'
import s from './child.module.css'

export function PlazaReport({
  progress,
  grade,
  mastery,
  saved,
}: {
  progress: ProgressState
  grade: number
  mastery: MasteryMap
  saved: (p: ProgressState) => void
}) {
  const [now] = useState(() => new Date())
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const { order, week, school } = plan(progress.flags ?? {}, grade, mastery, now)
  const guide = weeklyGuide(week)
  const best = order[0]
  const [title, topic, home] = stalls[best.game]
  const course = syllabusForGrade(grade)
  const focus = schoolFocus(progress.flags ?? {}, course)
  const selected = focus && (school === 'auto' || focus.id !== lessons(grade, school)[0]) ? 'topic:' + focus.id : school
  const diary = recentFeedback(progress.flags ?? {}, grade, now)
  const observation = diary.find((r) => r.area === 'familia')
  const today = observation?.day === localDay(now) ? observation.choice : undefined
  function change(value: string, at: number) {
    const explicit = value.startsWith('topic:') ? value.slice(6) : ''
    const game = explicit
      ? (games.find((g) => lessons(grade, g).includes(explicit)) ?? 'auto')
      : (value as Game | 'auto')
    const topic = explicit || (game === 'auto' ? '' : lessons(grade, game)[0])
    return save(
      { [schoolKey(grade, game, at)]: true, [focusKey(grade, topic, at)]: true },
      'Preferencia guardada para este perfil.',
    )
  }
  async function save(changes: Record<string, boolean>, confirmation: string) {
    setBusy(true)
    setMessage('')
    try {
      saved(await updateProgress(progress.childId, (p) => ({ ...p, flags: { ...p.flags, ...changes } })))
      setMessage(confirmation)
    } catch {
      setMessage('No se pudo guardar. Inténtalo otra vez.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className={adult.card} aria-label="La plaza de los retos">
      <h2>La plaza de los retos · Últimos 7 días</h2>
      {week.length ? (
        <>
          <p>
            Aciertos al primer intento sin pedir pistas, incluidos los retos más fáciles. Cada paso se cuenta por
            separado.
          </p>
          <div className={s.stats}>
            <div className={s.stat}>
              <strong className={s.statValue}>
                {week.filter((p) => p.build).length} de {week.length}
              </strong>
              Al usar los objetos
            </div>
            <div className={s.stat}>
              <strong className={s.statValue}>
                {week.filter((p) => p.explain).length} de {week.length}
              </strong>
              Al cambiar la pregunta
            </div>
          </div>
          {guide && (
            <p>
              <strong>Para observar</strong> · {guide.text}
            </p>
          )}
          <details>
            <summary>Ver la última partida de cada juego esta semana</summary>
            {order
              .filter((o) => week.some((p) => p.game === o.game))
              .map(({ game, last, due }) => (
                <p key={game}>
                  <strong>{stalls[game][0]}</strong> ·{' '}
                  {last!.build && last!.explain
                    ? 'Ambos pasos a la primera.'
                    : !last!.build && !last!.explain
                      ? 'Usó ayuda o rectificó en ambos pasos.'
                      : last!.build
                        ? 'Necesitó ayuda o rectificó al cambiar la pregunta.'
                        : 'Necesitó ayuda o rectificó con los objetos.'}{' '}
                  Repaso previsto para el {new Date(due * 86400000).toLocaleDateString('es-ES', { timeZone: 'UTC' })}.
                </p>
              ))}
          </details>
        </>
      ) : (
        <p>Aún no hay retos terminados esta semana. Encontraréis la plaza en Matemáticas.</p>
      )}
      <p>
        <strong>Siguiente juego · {title}</strong> · {topic}. {best.reason}.
      </p>
      <p>
        <strong>En casa</strong> · {guide ? stalls[guide.game][2] : home}
      </p>
      <details>
        <summary>Cómo acompañar una partida</summary>
        <p>
          Antes de intervenir, espera a ver si entiende el encargo. Si se atasca, ofrece «Escuchar» y observa si
          consigue empezar.
        </p>
        <p>
          Cuando cambie la pregunta, pídele que te lo cuente sin tocar las respuestas. Si responde al azar, volved al
          dibujo. Al terminar, pregúntale qué repetiría y qué cambiaría.
        </p>
        <p>
          El informe cuenta los retos terminados. No registra conversaciones ni permite saber por qué pidió una pista.
        </p>
      </details>
      <details>
        <summary>Diario de juego · 7 días</summary>
        <p>
          ¿Qué habéis observado hoy? Elegid una frase. Podéis cambiarla o volver a pulsarla para quitarla del diario.
        </p>
        <div className={s.observations}>
          {observations.map((text, i) => (
            <button
              type="button"
              disabled={busy}
              key={text}
              aria-pressed={i === today}
              onClick={() =>
                void save(
                  { [feedbackKey(grade, 'familia', i === today ? observations.length : i, new Date())]: true },
                  'Diario actualizado.',
                )
              }
            >
              {text}
            </button>
          ))}
        </div>
        {observation && (
          <p>
            <strong>Para probar en casa</strong> · {suggestions[observation.choice]}
          </p>
        )}
        {diary.map((r) => (
          <p key={r.day + r.area}>
            {r.day.split('-').reverse().slice(0, 2).join('/')} ·{' '}
            {{ plaza: 'Plaza', detectives: 'Detectives', familia: 'Familia' }[r.area]} · {r.label}
          </p>
        ))}
        <small>
          El ritmo que pide la niña solo se aplica ese día en el juego elegido. Las rondas más fáciles no suben ni bajan
          el nivel.
        </small>
      </details>
      <label className={s.schoolTopic}>
        ¿Qué estáis viendo en clase?
        <select value={selected} disabled={busy} onChange={(e) => void change(e.target.value, Date.now())}>
          <option value="auto">Elegir según el progreso</option>
          <optgroup label="Juegos de la plaza">
            {games.map((id) => (
              <option key={id} value={id}>
                {stalls[id][1]}
              </option>
            ))}
          </optgroup>
          {course.blocks.map((b) => (
            <optgroup key={b.id} label={b.name}>
              {b.topics
                .filter((t) => t.status === 'disponible')
                .map((t) => (
                  <option key={t.id} value={'topic:' + t.id}>
                    {topicTitle(t)}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      <small>
        «Hoy» prioriza el tema elegido después de la clase del día. Si ya lo domina o se atasca varios días, se
        propondrá otro. Si hay un juego asociado, aparecerá primero en la plaza hasta practicarlo.
      </small>
      {message && <p role="status">{message}</p>}
    </section>
  )
}
