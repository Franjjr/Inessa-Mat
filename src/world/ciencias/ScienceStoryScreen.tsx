/* /play/ciencias/:topicId/cuento: el cuento del tema con su dibujo. Al terminarlo se pone `cie:<tema>:cuento` y vuelve al tema;
   salir a mitad no marca nada. */
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { scienceTopic } from '@/content/ciencias'
import { useActiveChild } from '@/data'
import { Spinner } from '@/ui'
import StoryPlayer from '@/world/story/StoryPlayer'
import { markStep, ScienceNotReady } from './shared'

export default function ScienceStoryScreen() {
  const { topicId = '' } = useParams()
  const navigate = useNavigate()
  const { child, loading } = useActiveChild()
  const def = scienceTopic(topicId)
  const [saving, setSaving] = useState(false)
  const back = () => navigate(`/play/ciencias/${topicId}`)
  if (loading) return <Spinner />
  if (!def || def.id !== topicId || !child) return <ScienceNotReady onBack={() => navigate('/play/ciencias')} />
  const done = async () => {
    if (saving) return
    setSaving(true)
    await markStep(child.id, def.topic, 'cuento')
    back()
  }
  return <StoryPlayer story={def.story} onDone={() => void done()} onSkip={back} onExit={back} />
}
