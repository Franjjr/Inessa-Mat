/* Preparar un examen del cole (route /play/examen/:examId): el día del examen y lo que queda, un botón grande «Examen de
   prueba» (todos los temas mezclados, con nota sobre 10) y cada tema con «Aprender» (su clase, si la tiene) y «Practicar»
   (una tanda corta de ejercicios solo de ese tema). Un tema practicado bien lleva su marca. «Volver» siempre a la vista. */
import { useNavigate } from 'react-router-dom'
import { classForTopic } from '@/content'
import { topicTitle } from '@/content/syllabus'
import { useProgress } from '@/data'
import { Button, Screen, Spinner } from '@/ui'
import { childText } from '@/world/rewards/childText'
import { countdownText, excellentCount, longDate, practiceFlag, practiceSkills, subjectName } from './logic'
import { ExamGone, ExamHeader, useSchoolExam } from './shared'
import s from '../session/session.module.css'
import x from './examen.module.css'

/** The line about being ready, under the date (a template: {cg:F|M} by the child's gender). */
export function prepStatus(excellent: number): string {
  if (excellent >= 2) return '🏆 ¡{cg:Preparada|Preparado} para el examen!'
  if (excellent === 1) return 'Ya tienes un sobresaliente en el examen de prueba. Saca otro 9 o más y estarás {cg:preparada|preparado}.'
  return 'Practica cada tema y haz el examen de prueba. Con un 9 o más en dos exámenes de prueba, estarás {cg:preparada|preparado}.'
}

export default function ExamPrepScreen() {
  const navigate = useNavigate()
  const { child, loading, exam, topics } = useSchoolExam()
  const progress = useProgress(child?.id)
  const home = () => navigate('/play')

  if (loading || !child) return <Spinner />
  if (!exam) return <ExamGone onBack={home} />
  if (!progress) return <Spinner />

  const excellent = excellentCount(progress.flags, exam.id)
  const base = `/play/examen/${exam.id}`
  return (
    <Screen background="var(--c-bg)" className={s.root}>
      <ExamHeader title="Preparar el examen" onBack={home} />
      <div className={x.stage}>
        <section className={s.card} aria-labelledby="exam-when">
          <p className={s.kicker}>Examen de {subjectName(exam.subject)}</p>
          <h2 id="exam-when" className={x.when}>
            {longDate(exam.date).replace(/^./, (c) => c.toUpperCase())} · {countdownText(exam.date, new Date())}
          </h2>
          <p className={x.status} data-ready={excellent >= 2 || undefined}>{childText(child, prepStatus(excellent))}</p>
        </section>

        {topics.length > 0 && (
          <Button size="lg" variant="success" className={x.examButton} onClick={() => navigate(`${base}/prueba`)}>
            📝 Examen de prueba
          </Button>
        )}

        {topics.length === 0 ? (
          <div className={`${s.card} ${s.calm}`}>
            <p className={s.text}>Este examen todavía no tiene temas. Pide a un adulto que los elija.</p>
          </div>
        ) : (
          <ul className={x.topics} aria-label="Temas del examen">
            {topics.map((topic) => {
              const cls = classForTopic(topic.id, child.grade, exam.subject)
              const done = !!progress.flags?.[practiceFlag(exam.id, topic.id)]
              const canPractise = practiceSkills(topic, child.settings.sound).length > 0
              return (
                <li key={topic.id} className={x.topic} data-topic={topic.id}>
                  <p className={x.topicName}>
                    {topicTitle(topic)}
                    {done && <span className={x.done}>✓ Practicado</span>}
                  </p>
                  <div className={x.topicActions}>
                    {cls && (
                      <Button variant="secondary" onClick={() => navigate(`/play/clase/${topic.id}`, { state: { back: base } })}>
                        Aprender
                      </Button>
                    )}
                    {canPractise && (
                      <Button variant="primary" onClick={() => navigate(`${base}/practicar/${topic.id}`)}>Practicar</Button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Screen>
  )
}
