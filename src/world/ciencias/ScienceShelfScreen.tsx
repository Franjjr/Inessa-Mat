/* /play/ciencias: la estantería. Una tarjeta por tema disponible (nombre, dibujo pequeño y pasos hechos); los temas pendientes
   no salen. */
import { useNavigate } from 'react-router-dom'
import { useActiveChild, useProgress } from '@/data'
import { BackButton, Screen, Spinner } from '@/ui'
import { ScienceArt } from '@/activities/views/ciencias/ScienceArt'
import { scienceShelf, SCIENCE_STEPS, stepsState } from './logic'
import s from '../session/session.module.css'
import x from './ciencias.module.css'

export default function ScienceShelfScreen() {
  const navigate = useNavigate()
  const { child, loading } = useActiveChild()
  const progress = useProgress(child?.id)
  if (loading || !progress) return <Spinner />
  const topics = scienceShelf()
  return (
    <Screen background="var(--c-bg)" className={s.root}>
      <header className={s.header}>
        <BackButton variant="back" onClick={() => navigate('/play', { state: { view: 'science' } })} />
        <h1 className={s.headerTitle}>Mis temas de Ciencias</h1>
        <span />
      </header>
      <div className={`${s.stage} ${s.stageEnd}`}>
        <ul className={x.shelf}>
          {topics.map((t) => {
            const state = stepsState(progress, t.topic)
            const done = SCIENCE_STEPS.filter((st) => state[st] === 'hecho').length
            return (
              <li key={t.id}>
                <button type="button" className={x.shelfCard} onClick={() => navigate(`/play/ciencias/${t.id}`)}>
                  <span className={x.shelfArt}><ScienceArt topic={t.topic} show="all" maxWidth={150} /></span>
                  <span className={x.shelfName}>{t.name}</span>
                  <span className={x.shelfDone}>{done} de {SCIENCE_STEPS.length} pasos</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </Screen>
  )
}
