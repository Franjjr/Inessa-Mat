/* «Exámenes del cole»: el adulto apunta los exámenes de la escuela (asignatura, día y temas del temario de su curso, por
   bloques y con casillas) y los borra. Cada examen lleva a la niña a «Preparar el examen» desde su inicio. Los pasados se
   ocultan solos a partir del día siguiente. Por examen, los exámenes de prueba que ha hecho y sus notas (sesiones con
   `summary.exam = cole:<id>`, que viajan con la sincronización) y si ya está preparado.
   Se guarda en los ajustes del niño (settings.exams): viajan entre dispositivos con el resto de ajustes, sin migración. */
import { SUBJECTS } from '@/types'
import { useGardenDay } from '@/world/garden/useGardenDay'
import { useEffect, useMemo, useState } from 'react'
import { topicTitle } from '@/content/syllabus'
import { listSessions, updateChild } from '@/data'
import { markText, subjectOffered } from '@/engine'
import type { ChildProfile, ProgressState, SchoolExam, SessionRecord } from '@/types'
import { Button, toast } from '@/ui'
import {
  countdownText, dayKey, EXAM_SUBJECTS, examTopics, excellentCount, longDate, practiceExams, practiceFlag, subjectName, topicChoices,
  upcomingExams, withExam, withoutExam, type ExamSubject,
} from '@/world/examen/logic'
import { ConfirmModal } from '../shared/ConfirmModal'
import { formatDate } from '../shared/format'
import { errorMessage } from '../shared/messages'
import adult from '../shared/adult.module.css'
import s from './child.module.css'

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `ex-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function SchoolExamsCard({ child, progress }: { child: ChildProfile; progress?: ProgressState | null }) {
  const now = useGardenDay()
  const exams = upcomingExams(child.settings, now)
  const garden = SUBJECTS.flatMap(({ id, name }) => {
    const plan = child.settings.garden?.[child.grade ?? 3]?.[id]
    return plan?.exam && plan.exam >= dayKey(now) ? [{ id, name, plan }] : []
  }).sort((a, b) => a.plan.exam.localeCompare(b.plan.exam))
  const [sessions, setSessions] = useState<SessionRecord[]>([])
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<SchoolExam | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    listSessions(child.id)
      .then((list) => { if (alive) setSessions(list.filter((x) => x.summary?.exam?.startsWith('cole:'))) })
      .catch(() => undefined)
    return () => { alive = false }
  }, [child.id, progress?.updatedAt])

  const remove = async () => {
    if (!removing) return
    setBusy(true)
    setError(null)
    try {
      await updateChild(child.id, { settings: { ...child.settings, exams: withoutExam(child.settings, removing.id) } })
      setRemoving(null)
      toast('Examen borrado')
    } catch (e) {
      setError(errorMessage(e, 'No hemos podido borrar el examen. Inténtalo otra vez.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={adult.card} aria-labelledby="school-exams-title">
      <div className={adult.cardHead}>
        <h2 id="school-exams-title" className={adult.subheading}>Exámenes del cole</h2>
        {!adding && <Button variant="secondary" onClick={() => setAdding(true)}>Añadir un examen</Button>}
      </div>
      <p className={adult.muted}>
        Apunta los exámenes de {child.nickname} y sus temas. Al entrar verá cuántos días quedan y podrá prepararlos: aprender
        cada tema, practicarlo y hacer exámenes de prueba con nota. Un examen pasado se oculta solo al día siguiente.
      </p>

      {adding && <AddExamForm child={child} onDone={() => setAdding(false)} />}

      {garden.map(({ id, name, plan }) => (
        <p key={id} className={adult.strong}>
          {name} · {longDate(plan.exam)} · {plan.topics.length === 1 ? '1 tema' : (plan.topics.length || 'Todos los') + ' temas'} del jardín.
          Puedes cambiar la fecha en «Semana, libros y exámenes».
        </p>
      ))}
      {exams.length === 0 ? (
        !adding && !garden.length && <p className={adult.hint}>No hay ningún examen apuntado.</p>
      ) : (
        <ul className={adult.list} aria-label="Exámenes apuntados">
          {exams.map((exam) => {
            const topics = examTopics(exam, child.grade)
            const done = practiceExams(sessions, exam.id)
            const ready = excellentCount(progress?.flags, exam.id) >= 2
            const practised = topics.filter((t) => progress?.flags?.[practiceFlag(exam.id, t.id)])
            return (
              <li key={exam.id} className={`${adult.listItem} ${s.examItem}`} data-exam={exam.id}>
                <div className={adult.stack} style={{ gap: 4, flex: 1 }}>
                  <p className={adult.strong} style={{ margin: 0 }}>
                    {subjectName(exam.subject)} · {longDate(exam.date)} · {countdownText(exam.date, now)}
                    {ready && <span className={`${s.examPill} ${adult.pillOk}`}>Preparado</span>}
                  </p>
                  <p className={adult.muted}>
                    Temas: {topics.length > 0 ? topics.map((t) => topicTitle(t)).join(', ') : 'ninguno del temario actual'}.
                    {practised.length > 0 && <> Practicados: {practised.length} de {topics.length}.</>}
                  </p>
                  <p className={adult.muted}>
                    {done.length === 0
                      ? 'Todavía no ha hecho ningún examen de prueba.'
                      : <>Exámenes de prueba: {done.length}. Notas: {done.map((d) => `${markText(d.mark)} (${formatDate(d.at)})`).join(' · ')}.</>}
                  </p>
                </div>
                <Button variant="secondary" onClick={() => { setError(null); setRemoving(exam) }} aria-label={`Borrar el examen de ${subjectName(exam.subject)} del ${longDate(exam.date)}`}>
                  Borrar
                </Button>
              </li>
            )
          })}
        </ul>
      )}

      <ConfirmModal
        open={!!removing}
        title="¿Borrar este examen?"
        confirmLabel="Sí, borrar"
        danger
        busy={busy}
        error={error}
        onConfirm={() => void remove()}
        onCancel={() => setRemoving(null)}
      >
        <p className={adult.lead}>
          {removing ? `El examen de ${subjectName(removing.subject)} del ${longDate(removing.date)} dejará de verse en el inicio de ${child.nickname}.` : ''}
        </p>
      </ConfirmModal>
    </section>
  )
}

function AddExamForm({ child, onDone }: { child: ChildProfile; onDone: () => void }) {
  const subjects = EXAM_SUBJECTS.filter((x) => subjectOffered(x.id, child.grade))
  const [subject, setSubject] = useState<ExamSubject>(subjects[0]?.id ?? 'math')
  const [date, setDate] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const blocks = useMemo(() => topicChoices(subject, child.grade), [subject, child.grade])
  const today = dayKey(useGardenDay())

  const choose = (id: ExamSubject) => {
    setSubject(id)
    setPicked([])
  }
  const toggle = (topicId: string, on: boolean) => setPicked((list) => (on ? [...list, topicId] : list.filter((x) => x !== topicId)))

  const save = async () => {
    setError(null)
    if (!date || date < today) { setError('Elige el día del examen: hoy o más adelante.'); return }
    if (picked.length === 0) { setError('Marca al menos un tema.'); return }
    // The topics in the temario's order, whatever order they were ticked in.
    const order = blocks.flatMap((b) => b.topics.map((t) => t.id))
    const exam: SchoolExam = { id: newId(), subject, date, topicIds: order.filter((id) => picked.includes(id)) }
    const exams = withExam(child.settings, exam, new Date())
    if (!exams) { setError('Hay demasiados exámenes apuntados. Borra alguno que ya no haga falta y vuelve a guardar.'); return }
    setSaving(true)
    try {
      await updateChild(child.id, { settings: { ...child.settings, exams } })
      toast('Examen guardado')
      onDone()
    } catch (e) {
      setError(errorMessage(e, 'No hemos podido guardar el examen. Inténtalo otra vez.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={`${adult.stack} ${s.examForm}`} role="group" aria-label="Nuevo examen">
      <div className={adult.field}>
        <span id="exam-subject-label" className={adult.label}>Asignatura</span>
        <div className={adult.segmented} role="radiogroup" aria-labelledby="exam-subject-label">
          {subjects.map((x) => (
            <button key={x.id} type="button" role="radio" aria-checked={subject === x.id} className={adult.segment} onClick={() => choose(x.id)}>
              {x.name}
            </button>
          ))}
        </div>
      </div>
      <div className={adult.field}>
        <label htmlFor="exam-date" className={adult.label}>Día del examen</label>
        <input id="exam-date" type="date" className={adult.input} min={today} value={date} onChange={(e) => setDate(e.target.value)} style={{ maxWidth: 260 }} />
      </div>
      <div className={adult.field}>
        <span className={adult.label}>Temas que entran</span>
        {blocks.length === 0 && <p className={adult.hint}>Esta asignatura todavía no tiene temas para su curso.</p>}
        {blocks.map((block) => (
          <fieldset key={block.id} className={s.examBlock}>
            <legend className={adult.strong}>{block.name}</legend>
            {block.topics.map((topic) => (
              <label key={topic.id} className={s.examTopic}>
                <input type="checkbox" checked={picked.includes(topic.id)} onChange={(e) => toggle(topic.id, e.target.checked)} />
                <span>{topicTitle(topic)}</span>
              </label>
            ))}
          </fieldset>
        ))}
      </div>
      {error && <p className={adult.error} role="alert">{error}</p>}
      <div className={adult.actions}>
        <Button onClick={() => void save()} disabled={saving}>{saving ? 'Guardando…' : 'Guardar el examen'}</Button>
        <Button variant="secondary" onClick={onDone} disabled={saving}>Cancelar</Button>
      </div>
    </div>
  )
}
