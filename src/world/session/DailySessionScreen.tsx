/* Route /play/sesion («Mi sesión de hoy»), /play/lengua («Mi sesión de Lengua»), /play/ingles and the Ciencias ones:
   /play/ciencias/:topicId/juegos (the games of a topic) and /play/ciencias/repaso. Leaving (done, pause → salir) returns to
   the child's home; the Ciencias games return to their topic and the Ciencias review to the shelf. */
import { useNavigate, useParams } from 'react-router-dom'
import type { LessonSubject, ScienceRunMode } from '@/engine'
import DailySession from './DailySession'

export default function DailySessionScreen({ subject = 'math', scienceMode }: { subject?: LessonSubject; scienceMode?: ScienceRunMode }) {
  const navigate = useNavigate()
  const { topicId } = useParams<{ topicId?: string }>()
  const home = scienceMode === 'juegos' && topicId ? `/play/ciencias/${topicId}` : scienceMode === 'repaso' ? '/play/ciencias' : '/play'
  const leave = () => navigate(home)
  // The key restarts the run when the route moves to another topic.
  return <DailySession key={`${scienceMode ?? ''}:${topicId ?? ''}`} subject={subject} scienceMode={scienceMode} topicId={topicId} onDone={leave} onExit={leave} />
}
