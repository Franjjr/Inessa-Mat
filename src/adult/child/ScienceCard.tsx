/* Ciencias for the grown-ups: per topic, the steps done (cuento, juegos, cuéntalo, examen), the last mark of the exam de
   prueba and the best one, the ideas it knows or still learns, the terms it mixes up and a short suggestion for home.
   ScienceCard is pure (fixed data in the gallery); ScienceSection reads the data. Shown when Ciencias is on for the child or
   it has Ciencias attempts; a failing read shows inside the section and never takes the whole report down. */
import { useMemo } from 'react'
import { attemptsOf, markText, scienceAdvice, scienceReport, SCIENCE_STEPS, type ScienceStep, type ScienceTopicReport } from '@/engine'
import type { SkillLevel } from '@/content/syllabus'
import type { ProgressState } from '@/types'
import { formatDate, formatMinutes, plural } from '../shared/format'
import type { LearningData } from './LearningCards'
import s from './child.module.css'
import adult from '../shared/adult.module.css'

type Report = ReturnType<typeof scienceReport>

const STEP_TEXT: Record<ScienceStep, string> = { cuento: 'El cuento', juegos: 'Los juegos', contado: 'Cuéntalo con sus palabras', examen: 'El examen de prueba' }
/** The words the temario card uses (Dominado / Trabajando) for the ideas already seen (the unseen ones are only counted). */
const LEVEL_TEXT: Record<Exclude<SkillLevel, 'unseen'>, string> = { learning: 'Trabajando', known: 'Dominado', memorised: 'Dominado' }

/** A topic nobody has touched: no step, no exam, no idea seen, no mix-up. */
const untouched = (t: ScienceTopicReport) =>
  t.exams.length === 0 && t.confusions.length === 0 && SCIENCE_STEPS.every((st) => !t.steps[st]) && t.ideas.every((i) => i.level === 'unseen')

function TopicBlock({ topic, childName }: { topic: ScienceTopicReport; childName: string }) {
  if (untouched(topic)) {
    return (
      <div className={`${s.subsection} ${s.scienceTopic}`}>
        <h3 className={s.mistakeTitle}>{topic.title}</h3>
        <p className={adult.muted}>
          {childName} todavía no ha empezado este tema. Cuando lo haga, aquí verás los pasos que ha hecho, la nota del examen de prueba y las ideas que le cuestan.
        </p>
      </div>
    )
  }
  const last = topic.exams[0]
  const best = topic.exams.reduce<ScienceTopicReport['exams'][number] | null>((b, e) => (!b || e.mark > b.mark ? e : b), null)
  const seen = topic.ideas.flatMap((i) => (i.level === 'unseen' ? [] : [{ ...i, level: i.level }]))
  const unseen = topic.ideas.length - seen.length
  return (
    <div className={`${s.subsection} ${s.scienceTopic}`}>
      <h3 className={s.mistakeTitle}>{topic.title}</h3>
      <ul className={s.stepList} aria-label={`Pasos de ${topic.title}`}>
        {SCIENCE_STEPS.map((st) => (
          <li key={st} className={topic.steps[st] ? s.stepDone : s.stepTodo}>
            {STEP_TEXT[st]}: <strong>{topic.steps[st] ? 'hecho' : 'pendiente'}</strong>
          </li>
        ))}
      </ul>

      {last ? (
        <p className={adult.lead}>
          Último examen de prueba: <strong className={adult.strong}>{markText(last.mark)} sobre 10</strong> ({formatDate(last.at)}).
          {best && best.mark > last.mark && <> Su mejor nota: {markText(best.mark)} ({formatDate(best.at)}).</>}
          {topic.exams.length > 1 && <> Exámenes hechos: {topic.exams.length}.</>}
        </p>
      ) : (
        <p className={adult.muted}>
          {topic.steps.examen
            ? 'Ha hecho el examen de prueba; su nota no se pudo guardar.'
            : 'Todavía no ha hecho el examen de prueba.'}
        </p>
      )}

      <p className={adult.lead}>
        {topic.mastered
          ? <><strong className={adult.strong}>Tema dominado</strong>: ha sacado 9 o más en dos exámenes de prueba.</>
          : <>Para dar el tema por dominado: 9 o más en dos exámenes de prueba (lleva {topic.excellent}).</>}
      </p>

      {seen.length > 0 && (
        <>
          <h4 className={s.mistakeTitle}>Ideas del tema</h4>
          <ul className={adult.list} aria-label={`Ideas de ${topic.title}`}>
            {seen.map((i) => (
              <li key={i.skill} className={s.topicItem}>
                <span className={s.topicName}>{i.text}</span>
                <span className={`${s.topicState} ${i.level === 'learning' ? s['state-trabajando'] : s['state-dominado']}`}>{LEVEL_TEXT[i.level]}</span>
              </li>
            ))}
          </ul>
          {unseen > 0 && <p className={adult.muted}>{plural(unseen, 'idea sin ver todavía', 'ideas sin ver todavía')}.</p>}
        </>
      )}

      {topic.confusions.length > 0 && (
        <>
          <h4 className={s.mistakeTitle}>Lo que confunde</h4>
          <ul className={adult.list} aria-label={`Confusiones de ${topic.title}`}>
            {topic.confusions.slice(0, 3).map((c) => (
              <li key={`${c.given}|${c.expected}`}>
                Confunde «{c.given}» con «{c.expected}» ({plural(c.times, 'vez', 'veces')})
              </li>
            ))}
          </ul>
        </>
      )}

      <p className={s.advice}><strong>Para casa:</strong> {scienceAdvice(topic)}</p>
    </div>
  )
}

export function ScienceCard({ report, childName }: { report: Report; childName: string }) {
  return (
    <section className={adult.card} aria-labelledby="ciencias-title">
      <div className={adult.cardHead}>
        <h2 id="ciencias-title" className={adult.subheading}>Ciencias</h2>
        <span className={adult.muted}>{formatMinutes(report.minutes)} en los últimos 7 días</span>
      </div>
      <p className={adult.muted}>
        Cada tema tiene cuatro pasos: el cuento, los juegos, contarlo con sus palabras y un examen de prueba. El examen sirve para saber qué repasar.
      </p>
      {report.topics.length === 0
        ? <p className={adult.muted}>Todavía no hay temas de Ciencias disponibles.</p>
        : report.topics.map((t) => <TopicBlock key={t.topicId} topic={t} childName={childName} />)}
    </section>
  )
}

export function ScienceSection({ childName, enabled, progress, data, loadError }: {
  childName: string; enabled: boolean; progress: ProgressState | null; data: LearningData | null; loadError: string | null
}) {
  const report = useMemo(() => {
    if (!data) return null
    return {
      attempts: attemptsOf(data.attempts, 'science').length,
      report: scienceReport({ progress: progress ?? { flags: {} } as ProgressState, mastery: data.mastery, attempts: data.attempts, sessions: data.scienceSessions ?? data.sessions, now: new Date() }),
    }
  }, [data, progress])

  if (!report) {
    if (!enabled) return null
    if (loadError) return <section className={adult.card}><p className={adult.error} role="alert">{loadError}</p></section>
    return <p className={adult.muted} role="status">Leyendo lo que ha practicado en Ciencias…</p>
  }
  if (!enabled && report.attempts === 0) return null
  return <ScienceCard report={report.report} childName={childName} />
}
