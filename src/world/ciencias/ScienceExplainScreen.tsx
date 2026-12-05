/* /play/ciencias/:topicId/cuentalo: «Cuéntalo». El dibujo del tema entero, mudo (sin nombres), y la niña se lo cuenta con sus
   palabras a su compañero; sin grabar ni puntuar. Con «Ya se lo he contado» suena la explicación modelo (`explain`) y al
   terminarla se pone `cie:<tema>:contado`. */
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { scienceTopic } from '@/content/ciencias'
import { useActiveChild } from '@/data'
import { BackButton, Button, Screen, Spinner } from '@/ui'
import { ScienceArt } from '@/activities/views/ciencias/ScienceArt'
import StoryPlayer from '@/world/story/StoryPlayer'
import { childText } from '@/world/rewards/childText'
import s from '../session/session.module.css'
import x from './ciencias.module.css'
import { markStep, ScienceNotReady } from './shared'

export default function ScienceExplainScreen() {
  const { topicId = '' } = useParams()
  const navigate = useNavigate()
  const { child, loading } = useActiveChild()
  const def = scienceTopic(topicId)
  const [model, setModel] = useState(false)
  const [saving, setSaving] = useState(false)
  const back = () => navigate(`/play/ciencias/${topicId}`)
  if (loading) return <Spinner />
  if (!def || def.id !== topicId || !child) return <ScienceNotReady onBack={() => navigate('/play/ciencias')} />

  if (model) {
    const done = async () => {
      if (saving) return
      setSaving(true)
      await markStep(child.id, def.topic, 'contado')
      back()
    }
    return <StoryPlayer story={def.explain} onDone={() => void done()} onSkip={back} onExit={back} />
  }

  const ask = def.retell ?? `Cuéntale a {pet} «${def.title}» con tus palabras.`
  return (
    <Screen background="var(--c-bg)" className={s.root}>
      <header className={s.header}>
        <BackButton variant="exit" onClick={back} />
        <h1 className={s.headerTitle}>Cuéntalo</h1>
        <span />
      </header>
      <div className={`${s.stage} ${s.stageEnd}`}>
        <div className={`${s.card} ${x.retell}`}>
          <ScienceArt topic={def.topic} show="all" maxWidth={400} />
          <div className={x.retellSide}>
            <p className={x.retellText}>{childText(child, ask)}</p>
            <Button size="lg" variant="success" onClick={() => setModel(true)}>Ya se lo he contado</Button>
          </div>
        </div>
      </div>
    </Screen>
  )
}
