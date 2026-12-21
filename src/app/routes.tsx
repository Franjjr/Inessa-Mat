/* Integrator-owned. Route table. Screens are lazy-loaded from the files each module agent owns. */
import { lazy, Suspense, type ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Spinner } from '@/ui'
import { useActiveChild, useAuthExtras } from '@/data'
import EntryScreen from './EntryScreen'
import { ScienceStepGuard } from '@/world/ciencias/shared'

// world-core
const ChildPickerScreen = lazy(() => import('@/world/picker/ChildPickerScreen'))
const OnboardingScreen = lazy(() => import('@/world/onboarding/OnboardingScreen'))
const IslandScreen = lazy(() => import('@/world/island/IslandScreen'))
const GardenScreen=lazy(()=>import('@/world/garden/GardenScreen'))
const CourseScreen = lazy(() => import('@/world/course/CourseScreen'))
const MailScreen = lazy(() => import('@/world/mail/MailScreen'))
const PlazaScreen = lazy(() => import('@/world/plaza/PlazaScreen'))
const MysteryScreen = lazy(() => import('@/world/misterio/MysteryScreen'))
const ChildHomeScreen = lazy(() => import('@/world/home/ChildHomeScreen'))
const WorldMapScreen = lazy(() => import('@/world/map/WorldMapScreen'))
const NodeScreen = lazy(() => import('@/world/node/NodeScreen'))
// world-meta
const FreePlayScreen = lazy(() => import('@/world/free/FreePlayScreen'))
const DailyReviewScreen = lazy(() => import('@/world/review/DailyReviewScreen'))
const DailySessionScreen = lazy(() => import('@/world/session/DailySessionScreen'))
const PlacementScreen = lazy(() => import('@/world/placement/PlacementScreen'))
const ScienceShelfScreen = lazy(() => import('@/world/ciencias/ScienceShelfScreen'))
const ScienceTopicScreen = lazy(() => import('@/world/ciencias/ScienceTopicScreen'))
const ScienceStoryScreen = lazy(() => import('@/world/ciencias/ScienceStoryScreen'))
const ScienceExplainScreen = lazy(() => import('@/world/ciencias/ScienceExplainScreen'))
const ScienceExamScreen = lazy(() => import('@/world/ciencias/ScienceExamScreen'))
const ClassLessonScreen = lazy(() => import('@/world/clase/ClassScreen'))
const ExamPrepScreen = lazy(() => import('@/world/examen/ExamPrepScreen'))
const ExamPracticeScreen = lazy(() => import('@/world/examen/ExamPracticeScreen'))
const ExamMockScreen = lazy(() => import('@/world/examen/ExamMockScreen'))
const AlbumScreen = lazy(() => import('@/world/album/AlbumScreen'))
const ShopScreen = lazy(() => import('@/world/shop/ShopScreen'))
const ChestScreen = lazy(() => import('@/world/chest/ChestScreen'))
const DiplomaScreen = lazy(() => import('@/world/diploma/DiplomaScreen'))
const PrizesScreen = lazy(() => import('@/world/prizes/PrizesScreen'))
const CaligrafiaScreen = lazy(() => import('@/world/caligrafia/CaligrafiaScreen'))
const CancionScreen = lazy(() => import('@/world/cancion/CancionScreen'))
const MissionScreen = lazy(() => import('@/world/mision/MissionScreen'))
const CaligrafiaTrialScreen = lazy(() => import('@/world/caligrafia/TrialScreen'))
// adult
const WelcomeScreen = lazy(() => import('@/adult/welcome/WelcomeScreen'))
const LoginScreen = lazy(() => import('@/adult/auth/LoginScreen'))
const SignupScreen = lazy(() => import('@/adult/auth/SignupScreen'))
const AdultGate = lazy(() => import('@/adult/gate/AdultGate'))
const AdultHomeScreen = lazy(() => import('@/adult/home/AdultHomeScreen'))
const ChildReportScreen = lazy(() => import('@/adult/child/ChildReportScreen'))
const SchoolScreen = lazy(() => import('@/adult/school/SchoolScreen'))
const ClassScreen = lazy(() => import('@/adult/school/ClassScreen'))
const JoinClassScreen = lazy(() => import('@/adult/join/JoinClassScreen'))
const SettingsScreen = lazy(() => import('@/adult/settings/SettingsScreen'))
const PrivacyScreen = lazy(() => import('@/adult/legal/PrivacyScreen'))
// dev
// Dev only: the conditional lets the production build drop the gallery and every *.gallery chunk.
const Gallery = import.meta.env.DEV ? lazy(() => import('@/dev/Gallery')) : null

/** Child area: requires a selected child profile on this device. */
function RequireChild({ children }: { children: ReactNode }) {
  const { child, loading } = useActiveChild()
  if (loading) return <Spinner />
  if (!child) return <Navigate to="/kids" replace />
  return <>{children}</>
}

/** Adult area: PIN / password gate so children don't wander into settings. */
function Adult({ children }: { children: ReactNode }) {
  return <AdultGate>{children}</AdultGate>
}

/** A reset e-mail's link can land on any page (Supabase falls back to the site URL): wherever it lands, the adult is taken
    to the new-password step, or they would be signed in without choosing a password. */
function PasswordRecoveryRedirect() {
  const { passwordRecovery } = useAuthExtras()
  const { pathname } = useLocation()
  return passwordRecovery && pathname !== '/login' ? <Navigate to="/login" replace /> : null
}

export function AppRoutes() {
  return (
    <Suspense fallback={<Spinner />}>
      <PasswordRecoveryRedirect />
      <Routes>
        <Route path="/" element={<EntryScreen />} />
        <Route path="/welcome" element={<WelcomeScreen />} />
        <Route path="/login" element={<LoginScreen />} />
        <Route path="/signup" element={<SignupScreen />} />
        <Route path="/legal/privacidad" element={<PrivacyScreen />} />

        <Route path="/kids" element={<ChildPickerScreen />} />
        <Route path="/kids/new" element={<OnboardingScreen />} />

        <Route path="/play" element={<RequireChild><ChildHomeScreen /></RequireChild>} />
        <Route path="/play/w/:worldId" element={<RequireChild><WorldMapScreen /></RequireChild>} />
        <Route path="/play/w/:worldId/:nodeId" element={<RequireChild><NodeScreen /></RequireChild>} />
        <Route path="/play/islas" element={<RequireChild><IslandScreen /></RequireChild>} />
        <Route path="/play/jardin" element={<RequireChild><GardenScreen /></RequireChild>} />
        <Route path="/play/curso/:subject" element={<RequireChild><CourseScreen /></RequireChild>} />
        <Route path="/play/correo" element={<RequireChild><MailScreen /></RequireChild>} />
        <Route path="/play/plaza" element={<RequireChild><PlazaScreen /></RequireChild>} />
        <Route path="/play/misterio" element={<RequireChild><MysteryScreen /></RequireChild>} />
        <Route path="/play/free" element={<RequireChild><FreePlayScreen /></RequireChild>} />
        <Route path="/play/cancion/:table" element={<RequireChild><CancionScreen /></RequireChild>} />
        <Route path="/play/review" element={<RequireChild><DailyReviewScreen /></RequireChild>} />
        <Route path="/play/sesion" element={<RequireChild><DailySessionScreen /></RequireChild>} />
        <Route path="/play/lengua" element={<RequireChild><DailySessionScreen subject="language" /></RequireChild>} />
        <Route path="/play/prueba" element={<RequireChild><PlacementScreen /></RequireChild>} />
        <Route path="/play/prueba-lengua" element={<RequireChild><PlacementScreen subject="language" /></RequireChild>} />
        <Route path="/play/ingles" element={<RequireChild><DailySessionScreen subject="english" /></RequireChild>} />
        <Route path="/play/ciencias" element={<RequireChild><ScienceShelfScreen /></RequireChild>} />
        <Route path="/play/ciencias/:topicId" element={<RequireChild><ScienceTopicScreen /></RequireChild>} />
        <Route path="/play/ciencias/:topicId/cuento" element={<RequireChild><ScienceStepGuard step="cuento"><ScienceStoryScreen /></ScienceStepGuard></RequireChild>} />
        <Route path="/play/ciencias/:topicId/cuentalo" element={<RequireChild><ScienceStepGuard step="contado"><ScienceExplainScreen /></ScienceStepGuard></RequireChild>} />
        <Route path="/play/ciencias/repaso" element={<RequireChild><DailySessionScreen subject="science" scienceMode="repaso" /></RequireChild>} />
        <Route path="/play/ciencias/:topicId/examen" element={<RequireChild><ScienceStepGuard step="examen"><ScienceExamScreen /></ScienceStepGuard></RequireChild>} />
        <Route path="/play/ciencias/:topicId/juegos" element={<RequireChild><ScienceStepGuard step="juegos"><DailySessionScreen subject="science" scienceMode="juegos" /></ScienceStepGuard></RequireChild>} />
        <Route path="/play/prueba-ingles" element={<RequireChild><PlacementScreen subject="english" /></RequireChild>} />
        <Route path="/play/clase/:topicId" element={<RequireChild><ClassLessonScreen /></RequireChild>} />
        <Route path="/play/examen/:examId" element={<RequireChild><ExamPrepScreen /></RequireChild>} />
        <Route path="/play/examen/:examId/practicar/:topicId" element={<RequireChild><ExamPracticeScreen /></RequireChild>} />
        <Route path="/play/examen/:examId/prueba" element={<RequireChild><ExamMockScreen /></RequireChild>} />
        <Route path="/play/album" element={<RequireChild><AlbumScreen /></RequireChild>} />
        <Route path="/play/shop" element={<RequireChild><ShopScreen /></RequireChild>} />
        <Route path="/play/chest" element={<RequireChild><ChestScreen /></RequireChild>} />
        <Route path="/play/diploma" element={<RequireChild><DiplomaScreen /></RequireChild>} />
        <Route path="/play/premios" element={<RequireChild><PrizesScreen /></RequireChild>} />
        <Route path="/play/caligrafia" element={<RequireChild><CaligrafiaScreen /></RequireChild>} />
        <Route path="/play/mision/:assignmentId" element={<RequireChild><MissionScreen /></RequireChild>} />

        <Route path="/adult" element={<Adult><AdultHomeScreen /></Adult>} />
        <Route path="/adult/child/:childId" element={<Adult><ChildReportScreen /></Adult>} />
        <Route path="/adult/school" element={<Adult><SchoolScreen /></Adult>} />
        <Route path="/adult/class/:classId" element={<Adult><ClassScreen /></Adult>} />
        <Route path="/adult/join" element={<Adult><JoinClassScreen /></Adult>} />
        <Route path="/adult/settings" element={<Adult><SettingsScreen /></Adult>} />
        <Route path="/adult/caligrafia-ensayo" element={<Adult><CaligrafiaTrialScreen /></Adult>} />

        {Gallery && <Route path="/dev/gallery" element={<Gallery />} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
