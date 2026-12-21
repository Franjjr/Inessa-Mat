/* ChildHomeScreen (/play): the child's start in the direction C layout. A greeting, the subjects the adult enabled,
   the companion and Lumi with the horn of crystals, then the right column in this order: the placement banner (while
   it is pending), «Hoy» (the class of today's topic, or the session of the subject on view), «Mi aventura» (maths only),
   and the tiles Repasar (only with something due), Jugar and Mis premios. The subject picker opens either subject's view.
   The world bar is at the bottom. Shows the sync state quietly and lets a family switch child. A child in a class sees
   the teacher's current mission as a small bar under the tiles of the maths view (MissionBar): no date, no pressure. */
import { allowed, extra } from '../mail/logic'
import { schoolFocus } from '@/content/schoolFocus'
import { syllabusForGrade } from '@/content/syllabus'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate, Navigate } from 'react-router-dom'
import { Crystal, LumiHorn, StarIcon, WorldBackground, CompanionArt, Character } from '@/art'
import {
  crystalsOf, ISLAND_ID, isWorldUnlocked, nextNode, getNode, getWorld, renderTemplate, seasonIdForGrade, seasonOf, switchSeason,
  templateContext,
} from '@/content'
import { speech } from '@/audio'
import { DAILY_MINUTES, dueSkills, enabledSubjects, ENGLISH_SESSION_MINUTES, masteryOf, scienceDueSkills } from '@/engine'
import { listAssignmentsForChild, updateProgress, useActiveChild, useMastery, useProgress, useSyncStatus } from '@/data'
import { Button, Pill, Screen, Spinner, toast } from '@/ui'
import { SUBJECTS } from '@/types'
import type { Assignment, ProgressState, SubjectId, WorldDef } from '@/types'
import type { SyncStatus } from '@/data'
import { visitInfo } from '../misterio/logic'
import { Tile } from './Tile'
import { homeSubject, homeSubjects, placementBannerOf, todayEntry } from './todayEntry'
import { currentMission, missionKicker } from '@/world/mision/logic'
import {useGardenDay} from '../garden/useGardenDay'
import {localDay} from '@/content/progression'
import { examNotice, upcomingExams } from '@/world/examen/logic'
import s from './ChildHomeScreen.module.css'

/** The school exams on the home at most (the nearest ones): more would push «Hoy» out of a low tablet. */
const HOME_EXAMS = 3

/** The «Hoy» session card of each subject: its kicker (the subject and its minutes) and what the session holds. */
const SESSION_KICKER: Partial<Record<SubjectId, string>> = {
  math: `Mi sesión de hoy · ${DAILY_MINUTES} min`,
  language: `Ahora, Lengua · ${DAILY_MINUTES} min`,
  english: `Ahora, Inglés · ${ENGLISH_SESSION_MINUTES} min`,
  science: 'Ahora, Ciencias',
}
const SESSION_TEXT: Partial<Record<SubjectId, string>> = {
  math: 'Un calentamiento, algo nuevo, un poco de todo y un problema.',
  language: 'Lectura, ortografía y palabras.',
  english: 'Palabras, frases y números, y un juego al final.',
  science: 'Cuentos, juegos y exámenes de prueba de Ciencias.',
}

const SYNC_LABEL: Record<SyncStatus['state'], string> = {
  'local-only': 'Guardado en esta tablet',
  offline: 'Sin conexión: se guarda aquí',
  idle: 'Todo guardado',
  syncing: 'Guardando…',
  error: 'No se ha guardado en la nube',
}

function SyncPill() {
  const status = useSyncStatus()
  const tone = status.state === 'error' ? s.toneWarn : status.state === 'idle' || status.state === 'local-only' ? s.toneOk : s.toneBusy
  return (
    <span className={`${s.sync} ${tone}`} role="status" aria-live="polite">
      <span className={s.syncDot} aria-hidden="true" />
      {SYNC_LABEL[status.state]}
    </span>
  )
}

/** The teacher's current mission (from the last list seen on this device when offline), or null: no class, no mission,
    or no account. A failed read shows nothing. */
function useCurrentMission(childId: string | undefined): Assignment | null {
  const [mission, setMission] = useState<Assignment | null>(null)
  useEffect(() => {
    setMission(null)
    if (!childId) return
    let alive = true
    listAssignmentsForChild(childId)
      .then((list) => { if (alive) setMission(currentMission(list)) })
      .catch(() => undefined)
    return () => { alive = false }
  }, [childId])
  return mission
}

/** The world that must be finished before `world` opens (the one before it in the season). */
function previousWorld(world: WorldDef, worlds: WorldDef[]): WorldDef | undefined {
  return world.index > 1 ? worlds[world.index - 2] : undefined
}

export default function ChildHomeScreen() {
  const navigate = useNavigate()
  const { child, loading, setActiveChild } = useActiveChild()
  const progress = useProgress(child?.id)
  const mastery = useMastery(child?.id)
  /** The subject the family-facing picker opened; null follows homeSubject. Coming back from a subject's own screens (the
      Ciencias shelf passes `{ view: 'science' }`) opens that subject again, not the one of the day. */
  const location = useLocation()
  const [picked, setPicked] = useState<SubjectId | null>(() => (location.state as { view?: SubjectId } | null)?.view ?? null)
  const todayGarden=useGardenDay()
  const mission = useCurrentMission(child?.id)

  // The adventure follows the course: a 2.º child plays the 2.º season. switchSeason keeps a season half won.
  useEffect(() => {
    if (!child || !progress) return
    const target = seasonIdForGrade(child.grade)
    if (progress.seasonId === target || switchSeason(progress, target) === progress) return
    void updateProgress(child.id, (p) => switchSeason(p, target)).catch(() => undefined)
  }, [child, progress])

  if (loading) return <Spinner />
  if (!child) return <Navigate to="/kids" replace />
  // «Hoy» needs the mastery too: without it a mid-course child would see the first topic's card for a moment.
  if (!progress || !mastery) return <Spinner />

  const ctx = templateContext(child)
  const season = seasonOf(progress)
  const crystals = crystalsOf(progress)
  const crystalCount = crystals.filter(Boolean).length
  const next = nextNode(progress)
  const nextWorld = next ? getWorld(next.worldId, season.id) : undefined
  const nextDef = next ? getNode(next.worldId, next.nodeId, season.id) : undefined
  const due = dueSkills(masteryOf(mastery, 'math'), new Date(), 50).length
  const scienceDue = scienceDueSkills(mastery, new Date()).length
  const available = progress.stars - progress.starsSpent
  const unlockedWorlds = season.worlds.filter((w) => isWorldUnlocked(progress, w.id))
  const { subjects: subjectIds, chips: chipIds } = homeSubjects(enabledSubjects(child.settings), child.grade)
  const subjects = SUBJECTS.filter((sub) => subjectIds.includes(sub.id))
  const workshops = allowed(child, progress.flags ?? {}).filter(sub => extra(sub.id,child.grade ?? 3))
  const chips = SUBJECTS.filter(sub => chipIds.includes(sub.id) && !workshops.some(w=>w.id===sub.id))
  const view = picked && subjectIds.includes(picked) ? picked : homeSubject(subjectIds, progress, undefined,child.grade)
  const courseToday = view==='science' || (view==='math' && [1,5,6].includes(child.grade??3))
  const today = courseToday ? {kind:'course' as const,title:subjects.find(s=>s.id===view)?.name+' · '+(child.grade??3)+'.º',to:'/play/curso/'+view} : todayEntry({ grade: child.grade, mastery, progress, subject: view, sound: child.settings.sound && speech.available() })
  const mathPlacementPending = !progress.flags?.placement || !!progress.flags?.placementRequested
  const lenguaPlacementPending = !progress.flags?.placementLengua || !!progress.flags?.placementLenguaRequested
  const inglesPlacementPending = !progress.flags?.placementIngles || !!progress.flags?.placementInglesRequested
  // The school exams from today on (the adult notes them), the nearest first: a bar each on top, before anything else, leading
  // to its preparation. Not only the nearest: a minitest on Tuesday and an exam on Wednesday are both prepared on Monday.
  const gardenExam = allowed(child, progress.flags ?? {})
    .map(({ id, name }) => ({ name, date: child.settings.garden?.[child.grade ?? 3]?.[id]?.exam ?? '' }))
    .filter(e => e.date >= localDay(todayGarden))
    .sort((a, b) => a.date.localeCompare(b.date))[0]
  const exams = upcomingExams(child.settings, todayGarden).slice(0, HOME_EXAMS)
  const banner = courseToday ? null : placementBannerOf(view, { math: mathPlacementPending, language: lenguaPlacementPending, english: inglesPlacementPending }, subjectIds)

  const detectives = view === 'math' && (child.grade === 3 || child.grade === 4)
  const played = detectives && visitInfo(progress.flags, child.grade!, todayGarden).done
  const focus = detectives && schoolFocus(progress.flags, syllabusForGrade(child.grade!))
  const offer = detectives && !focus && !played && !progress.flags.placementRequested
  const firstDay = offer || (banner !== null && (banner !== 'math' || !detectives || !!progress.flags.placementRequested))
  const quiet = firstDay ? ` ${s.quiet}` : ''

  const continueTo = next
    ? `/play/w/${next.worldId}/${next.nodeId}`
    : progress.diplomaEarnedAt ? '/play/diploma' : `/play/w/${season.worlds[0].id}`
  const continueTitle = nextWorld && nextDef
    ? renderTemplate(nextDef.title, ctx)
    : progress.diplomaEarnedAt ? 'Tu diploma' : '¡Aventura completa!'
  const continueHook = nextWorld ? renderTemplate(nextWorld.hook, ctx) : ''

  const switchChild = () => {
    setActiveChild(null)
    navigate('/kids')
  }

  const openWorld = (world: WorldDef, open: boolean) => {
    if (open) {
      navigate(`/play/w/${world.id}`)
      return
    }
    const before = previousWorld(world, season.worlds)
    toast(before ? `Este mundo se abre al conseguir el cristal del ${before.shortName}.` : 'Este mundo todavía está cerrado.')
  }

  return (
    <Screen className={view === 'english' ? `${s.screen} ${s.english}` : view === 'science' ? `${s.screen} ${s.science}` : s.screen}>
      <WorldBackground id="home" vividness={0.45 + 0.55 * (crystalCount / season.worlds.length)} />

      <header className={s.top}>
        <h1 className={s.hello}>
          ¡Hola, <span className={s.helloName}>{child.nickname}</span>!
        </h1>
        <div className={s.topRight}>
          <SyncPill />
          <Button variant="secondary" size="sm" className={`${s.touch} ${s.chipBtn}`} onClick={switchChild}>Cambiar</Button>
          <Button variant="secondary" size="sm" className={`${s.touch} ${s.chipBtn} ${s.family}`} onClick={() => navigate('/adult')}>Familia</Button>
        </div>
      </header>

      {exams.length > 0 && (
        <div className={s.examBars}>
          {exams.map((exam) => (
            <button key={exam.id} type="button" className={s.examBar} onClick={() => navigate(`/play/examen/${exam.id}`)}>
              <span className={s.examText}>{examNotice(exam, todayGarden)}</span>
              <span className={s.examCta}>Preparar ›</span>
            </button>
          ))}
        </div>
      )}

      {(chips.length > 1 || workshops.length > 0) && <SubjectPicker chips={child.grade === 4 ? subjects : chips} enabled={subjects} view={view} onPick={setPicked}
        workshops={workshops} openWorkshop={id=>navigate('/play/correo',{state:{view:id,backView:view}})} />}

      <main className={s.main}>
        <div className={s.left}>
          <section className={s.stage} aria-label="Tu equipo">
            <div className={s.friends}>
              <div className={s.companion}>
                <CompanionArt
                  species={child.companion.species}
                  colorway={child.companion.colorway}
                  equipped={child.companion.equipped}
                  size={200}
                  animated
                />
                <span className={s.companionName}>{child.companion.name}</span>
              </div>
              <div className={s.lumi}>
                <Character id="lumi" pose="happy" size={200} animated />
              </div>
            </div>
            <div className={s.horn}>
              <LumiHorn crystals={crystals} size={80} animated />
              <div className={s.hornText}>
                <span className={s.hornTitle}>Cuerno de Lumi</span>
                <span className={s.hornCount}>{crystalCount} de {season.worlds.length} cristales</span>
                <Pill>
                  <StarIcon filled size={18} /> {available} {available === 1 ? 'estrella' : 'estrellas'}
                </Pill>
              </div>
            </div>
          </section>
        </div>

        <div className={s.right}>
          <button type="button" className={s.garden} onClick={()=>navigate('/play/jardin')}>
            <Character id="frog" pose="happy" size={68} />
            <span>El jardín de Lumi<small>{gardenExam?'Examen de '+gardenExam.name+' · '+gardenExam.date.split('-').reverse().join('/'):'Mi misión · De 5 a 20 minutos'}</small></span><b>›</b>
          </button>
          <button type="button" className={s.garden} style={{background:'#ffe0a6'}} onClick={()=>navigate('/play/islas')}>
            <Character id="owl" pose="cheer" size={62} />
            <span>Las islas de Lumi<small>Explorar, crear y enseñar</small></span><b>›</b>
          </button>
          {detectives && (
            <button type="button" className={offer ? `${s.next} ${s.detective}` : s.banner} data-primary={offer || undefined} onClick={() => navigate('/play/misterio')}>
              {offer ? <>
                <span className={s.nextKicker}>Detectives de problemas · 3 retos</span>
                <span className={s.nextTitle}>¿Qué cuenta lo resuelve?</span>
                <span className={s.nextText}>¿Sumar, restar o multiplicar? Ayuda a {child.companion.name} a descubrirlo.</span>
                <span className={s.nextCta}>¡Resolver el misterio!</span>
              </> : played ? '✓ Misterio resuelto · Otros tres retos' : 'Detectives de problemas ›'}
            </button>
          )}
          {detectives && <button type="button" className={s.banner} onClick={() => navigate('/play/plaza')}>
            La plaza de los retos · 8 juegos ›
          </button>}
          {banner === 'math' && !offer && (
            <button type="button" className={s.banner} data-primary={firstDay || undefined} onClick={() => navigate('/play/prueba')}>
              Prueba inicial · Puedes hacerla otro día ›
            </button>
          )}
          {!offer && banner === 'english' && (
            <button type="button" className={s.banner} data-primary="true" onClick={() => navigate('/play/prueba-ingles')}>
              Haz la prueba de Inglés antes de empezar ›
            </button>
          )}
          {!offer && banner === 'language' && (
            <button type="button" className={s.banner} data-primary="true" onClick={() => navigate('/play/prueba-lengua')}>
              Haz la prueba de Lengua antes de empezar ›
            </button>
          )}
          {today.kind !== 'sesion' ? (
            <button type="button" className={offer ? s.shortcut : `${s.next} ${s.today}${quiet}`} data-primary={firstDay ? undefined : 'true'} onClick={() => navigate(today.to,{state:today.kind==='course'?{today:true}:undefined})}>
              <span className={s.nextKicker}>Hoy aprendemos</span>
              <span className={s.nextTitle}>{today.title}</span>
              <span className={s.nextCta}>¡Empezar la clase!</span>
            </button>
          ) : (
            <button type="button" className={offer ? s.shortcut : `${s.next} ${s.today}${quiet}`} data-primary={firstDay ? undefined : 'true'} onClick={() => navigate(today.to)}>
              <span className={s.nextKicker}>{SESSION_KICKER[view]}</span>
              <span className={s.nextTitle}>{today.title}</span>
              <span className={s.nextText}>{SESSION_TEXT[view]}</span>
              <span className={s.nextCta}>¡Empezar!</span>
            </button>
          )}

          {view === 'math' && (
            <button type="button" className={offer ? s.shortcut : `${s.next} ${s.adventure}${quiet}`} onClick={() => navigate(continueTo)}>
              <span className={s.nextKicker}>Mi aventura</span>
              <span className={s.nextTitle}>{continueTitle}</span>
              {continueHook && <span className={s.nextText}>{continueHook}</span>}
              <span className={s.nextCta}>{next ? '¡Seguir la aventura!' : 'Ver'}</span>
            </button>
          )}

          {offer && banner && <button className={s.optional} onClick={() => navigate(banner === 'math' ? '/play/prueba' : banner === 'language' ? '/play/prueba-lengua' : '/play/prueba-ingles')}>
            {banner === 'math' ? 'Prueba inicial' : banner === 'language' ? 'Prueba de Lengua' : 'Prueba de Inglés'} · Puedes hacerla otro día ›
          </button>}
          <div className={`${s.tiles}${quiet}`}>
            {view === 'math' && due > 0 && <Tile label={`Repasar · ${due}`} tone="violet" onClick={() => navigate('/play/review')} />}
            {view === 'science' && <Tile label="Mis temas" tone="green" onClick={() => navigate('/play/ciencias')} />}
            {view === 'science' && scienceDue > 0 && <Tile label={`Repasar · ${scienceDue}`} tone="violet" onClick={() => navigate('/play/ciencias/repaso')} />}
            {view === 'english' && <Tile label="Isla de Inglés" tone="green" onClick={() => navigate(`/play/w/${ISLAND_ID}`)} />}
            <Tile label="Mi temario" hint={'Tres trimestres · '+(child.grade??3)+'.º'} tone="violet" onClick={()=>navigate('/play/curso/'+view)} />
            <Tile label="Correo del bosque" hint={child.grade===2?'Mis talleres de 2.º':'Inventar y descubrir'} tone="green" onClick={()=>navigate('/play/correo',{state:{view}})} />
            <Tile label="Jugar"  tone="blue" onClick={() => navigate('/play/free')} />
            <Tile label="Mis premios" tone="yellow" onClick={() => navigate('/play/premios')} />
          </div>

          {view === 'math' && mission && (
            <button type="button" className={s.mission} onClick={() => navigate(`/play/mision/${mission.id}`, { state: { mission } })}>
              <span className={s.missionKicker}>{missionKicker(progress.flags, mission.id)}</span>
              <span className={s.missionTitle}>{mission.title} ›</span>
            </button>
          )}
        </div>
      </main>

{view === 'math' && (
        <footer className={s.worlds} aria-label="Mundos">
          {season.worlds.map((w) => (
            <WorldChip key={w.id} world={w} progress={progress} open={unlockedWorlds.includes(w)} currentWorldId={next?.worldId} onOpen={() => openWorld(w, true)} onLocked={() => openWorld(w, false)} />
          ))}
        </footer>
      )}
    </Screen>
  )
}

/** The subjects of the picker. Each enabled one opens its own view («Ahora» marks the one on view, «Ir» the other); a
    subject not enabled or not offered to this course says «Pronto» and is disabled. */
function SubjectPicker({ chips, enabled, view, onPick,workshops,openWorkshop }: {
  workshops: {id:SubjectId;name:string}[]; openWorkshop:(id:SubjectId)=>void
  chips: { id: SubjectId; name: string; available: boolean }[]; enabled: { id: SubjectId }[]; view: SubjectId
  onPick: (id: SubjectId) => void
}) {
  return (
    <nav className={s.subjects} aria-label="Asignaturas">
      {chips.map((sub) => {
        const on = sub.available && enabled.some((e) => e.id === sub.id)
        return (
          <button
            key={sub.id}
            type="button"
            className={`${s.subj} ${on ? s.subjOn : s.subjOff}`}
            disabled={!on}
            aria-current={on && sub.id === view ? 'page' : undefined}
            onClick={() => onPick(sub.id)}
          >
            {sub.name}
            <small>{!on ? 'Familia' : sub.id === view ? 'Ahora' : 'Ir'}</small>
          </button>
        )
      })}
      {workshops.map(w=><button type="button" className={s.subj+' '+s.subjOn} key={w.id} onClick={()=>openWorkshop(w.id)}>{w.name}<small>Taller</small></button>)}
    </nav>
  )
}

function WorldChip({ world, progress, open, currentWorldId, onOpen, onLocked }: {
  world: WorldDef; progress: ProgressState; open: boolean; currentWorldId?: string; onOpen: () => void; onLocked: () => void
}) {
  const done = progress.worlds[world.id]?.crystal === true
  const current = open && !done && currentWorldId === world.id
  const state = done ? 'hecho' : open ? (current ? 'aquí' : 'abierto') : 'bloqueado'
  return (
    <button
      type="button"
      className={`${s.world} ${done ? s.worldDone : open ? s.worldOpen : s.worldLock} ${current ? s.worldNow : ''}`}
      onClick={open ? onOpen : onLocked}
      aria-disabled={!open || undefined}
      aria-label={`${world.shortName}${done ? ', cristal conseguido' : open ? '' : ', bloqueado'}`}
      data-state={state}
      style={{ ['--c' as string]: world.color, ['--c-soft' as string]: world.colorSoft }}
    >
      <Crystal color={world.color} state={done ? 'collected' : open ? 'empty' : 'locked'} size={30} />
      <span className={s.worldName}>{world.shortName}</span>
      <span className={s.worldState}>{done ? 'Hecho' : open ? (current ? 'Aquí' : '') : 'Bloqueado'}</span>
    </button>
  )
}
