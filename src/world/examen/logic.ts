/* «Exámenes del cole»: lo que no es pantalla. Puro: sin React ni I/O.
   - Las fechas: un examen es de un día del calendario local («2026-12-15»); se ve desde hoy hasta su día y se oculta solo
     a partir del día siguiente.
   - Los temas: se leen del temario del curso y de la asignatura (syllabusFor), sin listas fijas: un tema nuevo del temario
     aparece solo, con sus destrezas.
   - «Practicar» un tema: una tanda corta de ejercicios de sus destrezas, con el generador normal y un rng nuevo cada vez.
   - El examen de prueba: si todos los temas son tablas de multiplicar, 20 multiplicaciones de esas tablas, mezcladas y
     escritas; si no, 10-12 preguntas repartidas entre las destrezas de los temas.
   - Las marcas son banderas del progreso (se suman entre dispositivos con OR): `cole:<examen>:<tema>` al practicar bien un
     tema, `cole:<examen>:sobresaliente` con el primer 9 o más y `cole:<examen>:preparado` con el segundo. */
import { allTopics, syllabusFor, type SyllabusBlock, type SyllabusTopic } from '@/content/syllabus'
import { EXAM_EXCELLENT, examMark, generate, isCompletionOnly, kindsForSkill, parseSkill } from '@/engine'
import { makable } from '@/engine/lengua/teachable'
import { makeExercise } from '@/engine/make'
import { shuffle } from '@/engine/rng'
import type { ChildSettings, Exercise, MasteryMap, Rng, SchoolExam, SessionRecord, SkillKey } from '@/types'

export type ExamSubject = SchoolExam['subject']

export const EXAM_SUBJECTS: { id: ExamSubject; name: string }[] = [
  { id: 'math', name: 'Matemáticas' },
  { id: 'language', name: 'Lengua' },
]

export const subjectName = (subject: ExamSubject): string => EXAM_SUBJECTS.find((x) => x.id === subject)?.name ?? ''

/** Exercises of one «Practicar». */
export const PRACTICE_LENGTH = 10
/** Right at the first try in a «Practicar» from this many up: the topic gets its mark. */
export const PRACTICE_GOOD = 8
/** Multiplications of a times-tables exam. */
export const TABLES_EXAM_LENGTH = 20
/** A past exam is kept in the settings this many days after its day (then it is dropped when the adult saves another). */
export const KEEP_PAST_DAYS = 30
/** At most this many exams are kept in the settings (the settings column is small). */
export const MAX_EXAMS = 12

// ---------------------------------------------------------------- dates

const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** The local calendar day of a moment: «2026-12-10». */
export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** The local midnight of a day key (null when it is not a day). */
function dayDate(key: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(key)
  if (!m) return null
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return Number.isNaN(d.getTime()) ? null : d
}

/** Days from today to the day of the exam: 0 today, 1 tomorrow, negative once it is past. NaN for a broken date. */
export function daysUntil(date: string, now: Date): number {
  const d = dayDate(date)
  if (!d) return Number.NaN
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((d.getTime() - today.getTime()) / 86_400_000)
}

/** «el miércoles» within a week; «el miércoles 23» further away (two Wednesdays could be meant). */
export function weekdayText(date: string, now: Date): string {
  const d = dayDate(date)
  if (!d) return ''
  const name = WEEKDAYS[d.getDay()]
  return daysUntil(date, now) <= 6 ? `el ${name}` : `el ${name} ${d.getDate()}`
}

/** «miércoles 16 de diciembre»: the adult's list. */
export function longDate(date: string): string {
  const d = dayDate(date)
  return d ? `${WEEKDAYS[d.getDay()]} ${d.getDate()} de ${MONTHS[d.getMonth()]}` : date
}

/** «es hoy», «es mañana» or «quedan 6 días». */
export function countdownText(date: string, now: Date): string {
  const n = daysUntil(date, now)
  if (n <= 0) return 'es hoy'
  if (n === 1) return 'es mañana'
  return `quedan ${n} días`
}

/** The notice on the child's home: «📝 Examen de Lengua el miércoles · quedan 6 días». */
export function examNotice(exam: SchoolExam, now: Date): string {
  const n = daysUntil(exam.date, now)
  const when = n <= 0 ? 'hoy' : weekdayText(exam.date, now)
  return `📝 Examen de ${subjectName(exam.subject)} ${when} · ${n <= 0 ? '¡mucho ánimo!' : countdownText(exam.date, now)}`
}

// ---------------------------------------------------------------- the list of exams

/** The exams of a child (an old profile has none). Broken entries are left out. */
export function examsOf(settings: Pick<ChildSettings, 'exams'> | undefined): SchoolExam[] {
  const list = settings?.exams
  if (!Array.isArray(list)) return []
  return list.filter((e) => !!e && typeof e.id === 'string' && (e.subject === 'math' || e.subject === 'language')
    && typeof e.date === 'string' && !!dayDate(e.date) && Array.isArray(e.topicIds))
}

/** The exams from today on, the nearest first (a past one hides itself the day after). */
export function upcomingExams(settings: Pick<ChildSettings, 'exams'> | undefined, now: Date): SchoolExam[] {
  return examsOf(settings)
    .filter((e) => daysUntil(e.date, now) >= 0)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : 1))
}

/** The most characters the list of exams takes as JSON. The server refuses a child whose settings take 4 KB or more
    (children.settings check), and a refused row never syncs again: the exams leave room for the rest of the settings. */
export const MAX_EXAMS_CHARS = 3000

/** The exams with a new one added, dropping the ones long past and keeping the list small. When it is still too big for
    the settings, the past ones go first (the oldest first); null when the upcoming ones alone do not fit (the adult has
    to delete one). */
export function withExam(settings: Pick<ChildSettings, 'exams'> | undefined, exam: SchoolExam, now: Date): SchoolExam[] | null {
  const kept = examsOf(settings).filter((e) => e.id !== exam.id && daysUntil(e.date, now) >= -KEEP_PAST_DAYS)
  const list = [...kept, exam].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)).slice(-MAX_EXAMS)
  while (JSON.stringify(list).length > MAX_EXAMS_CHARS) {
    const past = list.findIndex((e) => daysUntil(e.date, now) < 0)
    if (past < 0) return null
    list.splice(past, 1)
  }
  return list
}

export function withoutExam(settings: Pick<ChildSettings, 'exams'> | undefined, examId: string): SchoolExam[] {
  return examsOf(settings).filter((e) => e.id !== examId)
}

// ---------------------------------------------------------------- topics

/** The skills of a topic the generator can make now. Lengua needs the sound for a dictation (`sound`). */
export function practiceSkills(topic: SyllabusTopic, sound: boolean): SkillKey[] {
  return topic.skills.filter((s) => (s.startsWith('lng:') ? makable(s, sound) : kindsForSkill(s).length > 0))
}

/** The topics an exam can cover, by block: the available topics of the child's temario with something to practise. */
export function topicChoices(subject: ExamSubject, grade: number | undefined): SyllabusBlock[] {
  return syllabusFor(subject, grade).blocks
    .map((b) => ({ ...b, topics: b.topics.filter((t) => t.status === 'disponible' && practiceSkills(t, true).length > 0) }))
    .filter((b) => b.topics.length > 0)
}

/** The topics of an exam, in the exam's order; a topic no longer in the temario is left out. */
export function examTopics(exam: SchoolExam, grade: number | undefined): SyllabusTopic[] {
  const byId = new Map(allTopics(syllabusFor(exam.subject, grade)).map((t) => [t.id, t]))
  return exam.topicIds.map((id) => byId.get(id)).filter((t): t is SyllabusTopic => !!t)
}

/** The times table of a topic when every skill of it is a multiplication fact of one same number (tabla-6 → 6); else null. */
export function tableOf(topic: SyllabusTopic): number | null {
  if (topic.skills.length === 0) return null
  let common: number[] | null = null
  for (const skill of topic.skills) {
    const p = parseSkill(skill)
    if (!p || p.type !== 'mul') return null
    const factors = [p.a, p.b]
    common = common ? common.filter((n) => factors.includes(n)) : factors
    if (common.length === 0) return null
  }
  // mul:6x6 alone would leave 6 twice; a topic with several facts leaves the table.
  return common?.[0] ?? null
}

/** The tables of an exam when every topic is a times table (tabla-6, tabla-7 → [6, 7]); null otherwise. */
export function examTables(topics: readonly SyllabusTopic[]): number[] | null {
  if (topics.length === 0) return null
  const tables = topics.map(tableOf)
  return tables.every((t): t is number => t !== null) ? [...new Set(tables)] : null
}

// ---------------------------------------------------------------- building

const seed = () => (Date.now() % 2147483647) || 1

/** A new random seed for a draw: each «Practicar» and each exam is different. */
export const freshSeed = seed

/** One «Practicar» of a topic: PRACTICE_LENGTH exercises of its skills only (hints as usual, the screen decides). */
export function buildPractice(topic: SyllabusTopic, rng: Rng, opts: { mastery?: MasteryMap; sound?: boolean } = {}): Exercise[] {
  const skills = practiceSkills(topic, opts.sound ?? false)
  if (skills.length === 0) return []
  return generate({ skills }, PRACTICE_LENGTH, { rng, mastery: opts.mastery })
    .filter((ex) => !isCompletionOnly(ex.kind))
}

const factKey = (a: number, b: number) => `${Math.min(a, b)}x${Math.max(a, b)}`

/** The times-tables exam: TABLES_EXAM_LENGTH multiplications of the tables, every fact once before any comes again (in the
    other order), the trivial ones (× 1, × 10) only when the others are not enough, mixed. `avoid`: the ids of the last
    exam (`fact-mul:6x7`): the same fact comes the other way round when it can. */
export function buildTablesExam(tables: readonly number[], rng: Rng, avoid: ReadonlySet<string> = new Set()): Exercise[] {
  const facts = new Map<string, [number, number]>()
  for (const t of tables) for (let n = 1; n <= 10; n++) if (!facts.has(factKey(t, n))) facts.set(factKey(t, n), [t, n])
  const all = [...facts.values()]
  if (all.length === 0) return []
  const trivial = ([t, n]: [number, number]) => n === 1 || n === 10 || t === 1 || t === 10
  // The hard facts first (shuffled), then the trivial ones: only as many as the exam needs.
  const ordered = [...shuffle(rng, all.filter((f) => !trivial(f))), ...shuffle(rng, all.filter(trivial))]
  const chosen: [number, number][] = []
  for (let k = 0; chosen.length < TABLES_EXAM_LENGTH; k++) chosen.push(ordered[k % ordered.length])
  const out: Exercise[] = []
  const used = new Set<string>()
  for (const [t, n] of chosen) {
    // The order the child sees: random, but not the one of the last exam nor one already asked in this exam.
    const options: [number, number][] = t === n ? [[t, n]] : shuffle(rng, [[t, n], [n, t]] as [number, number][])
    const id = (a: number, b: number) => makeExercise('fact-mul', a, b).id
    const pickOrder = options.find(([a, b]) => !used.has(id(a, b)) && !avoid.has(id(a, b)))
      ?? options.find(([a, b]) => !used.has(id(a, b))) ?? options[0]
    const ex = makeExercise('fact-mul', pickOrder[0], pickOrder[1])
    used.add(ex.id)
    out.push(ex)
  }
  return shuffle(rng, out)
}

/** How many questions a mixed exam has: 10 to 12, three per topic. */
export const mixedExamLength = (topics: number): number => Math.min(12, Math.max(10, topics * 3))

/** The exam of any other topics: 10-12 questions taken in turns from the topics, and within a topic from its skills in turns,
    with the normal generator. No dictation (no sound in an exam) and nothing that is only «done» (escritura guiada).
    `avoid`: the ids of the last exam, asked again only when the generator has nothing else. */
export function buildMixedExam(topics: readonly SyllabusTopic[], rng: Rng, avoid: ReadonlySet<string> = new Set()): Exercise[] {
  const pools = topics.map((t) => shuffle(rng, practiceSkills(t, false))).filter((p) => p.length > 0)
  if (pools.length === 0) return []
  const total = mixedExamLength(pools.length)
  const out: Exercise[] = []
  const used = new Set<string>(avoid)
  const turn = pools.map(() => 0)
  for (let k = 0, stuck = 0; out.length < total && stuck < pools.length * 3; k++) {
    const i = k % pools.length
    const n = turn[i]++
    const skill = pools[i][n % pools[i].length]
    // Lengua: every other question of a topic in its harder form (box 2: write the word, not only choose), as in a school exam.
    // (n + its round) alternates within a round and between rounds, so each skill gets both forms when it comes again.
    const harder = skill.startsWith('lng:') && (n + Math.floor(n / pools[i].length)) % 2 === 1
    const mastery: MasteryMap | undefined = harder
      ? { [skill]: { skill, box: 2, attempts: 0, correct: 0, streak: 0, avgMs: null, lastSeenAt: null, dueAt: null, updatedAt: new Date(0).toISOString() } }
      : undefined
    const [ex] = generate({ skills: [skill] }, 1, { rng, avoidIds: [...used], ...(mastery ? { mastery } : {}) })
    if (!ex || isCompletionOnly(ex.kind) || ex.kind === 'lng-dictation' || out.some((o) => o.id === ex.id)) { stuck++; continue }
    stuck = 0
    used.add(ex.id)
    out.push(ex)
  }
  return shuffle(rng, out)
}

/** The exam de prueba of a school exam: the tables one or the mixed one. */
export function buildSchoolExam(topics: readonly SyllabusTopic[], rng: Rng, avoid: ReadonlySet<string> = new Set()): Exercise[] {
  const tables = examTables(topics)
  return tables ? buildTablesExam(tables, rng, avoid) : buildMixedExam(topics, rng, avoid)
}

// ---------------------------------------------------------------- marks and flags

/** The tag of the play sessions of an exam de prueba (summary.exam): `cole:<id>`. */
export const examSessionTag = (examId: string): string => `cole:${examId}`
export const practiceFlag = (examId: string, topicId: string): string => `cole:${examId}:${topicId}`
const excellentFlag = (examId: string) => `cole:${examId}:sobresaliente`
const readyFlag = (examId: string) => `cole:${examId}:preparado`

/** The «sobresalientes» of an exam so far: 0, 1 or 2 (2 = ready). */
export function excellentCount(flags: Readonly<Record<string, boolean>> | undefined, examId: string): number {
  return flags?.[readyFlag(examId)] ? 2 : flags?.[excellentFlag(examId)] ? 1 : 0
}

/** The flags a finished exam de prueba adds: a first 9 or more puts the «sobresaliente», the next one «preparado». */
export function readinessFlags(flags: Readonly<Record<string, boolean>> | undefined, examId: string, mark: number): Record<string, boolean> {
  if (mark < EXAM_EXCELLENT) return {}
  return flags?.[excellentFlag(examId)] ? { [readyFlag(examId)]: true } : { [excellentFlag(examId)]: true }
}

/** The reward key of an exam de prueba: its stars once a day per exam. */
export const examRewardKeyOf = (examId: string, now: Date): string => `sesion-cole-examen:${examId}:${dayKey(now)}`

/** A «Practicar» done well: PRACTICE_GOOD right at the first try (out of PRACTICE_LENGTH, or all of a shorter one). */
export function practisedWell(results: readonly boolean[]): boolean {
  return results.length > 0 && results.filter(Boolean).length >= Math.min(PRACTICE_GOOD, results.length)
}

/** The line under the mark (a template: {cg:F|M} picks by the child's gender). */
export function readinessText(mark: number, excellent: number): string {
  if (excellent >= 2) return '🏆 ¡{cg:Preparada|Preparado} para el examen! Has sacado un 9 o más en dos exámenes de prueba.'
  if (mark >= EXAM_EXCELLENT) return '¡Primer sobresaliente! Saca otro 9 o más y estarás {cg:preparada|preparado} para el examen.'
  if (excellent === 1) return 'Ya tienes un sobresaliente. Saca otro 9 o más y estarás {cg:preparada|preparado} para el examen.'
  return 'Para estar {cg:preparada|preparado}, saca un 9 o más en dos exámenes de prueba. ¡Puedes hacer todos los que quieras!'
}

/** One line of encouragement by mark; never a reproach. */
export function cheerFor(mark: number): string {
  if (mark >= 9) return '¡Lo sabes de maravilla!'
  if (mark >= 7) return '¡Muy bien! Ya casi lo sabes todo.'
  if (mark >= 5) return '¡Buen trabajo! Con un poco de repaso te saldrá todavía mejor.'
  return 'Vamos a repasarlo juntos: ¡seguro que la próxima vez sale mejor!'
}

/** The exams de prueba of an exam in the play sessions, newest first, with their mark. */
export function practiceExams(sessions: readonly SessionRecord[], examId: string): { at: string; mark: number }[] {
  const tag = examSessionTag(examId)
  return sessions
    .filter((s) => s.summary?.exam === tag && s.summary.attempts > 0)
    .sort((x, y) => (x.startedAt < y.startedAt ? 1 : x.startedAt > y.startedAt ? -1 : 0))
    .map((s) => ({ at: s.startedAt, mark: examMark(Array.from({ length: s.summary!.attempts }, (_, i) => ({ correct: i < s.summary!.correct }))) }))
}
