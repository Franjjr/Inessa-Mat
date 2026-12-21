import type { GrammaticalGender, ID, ISODate } from './common'
import type { DivMethod, SubMethod, TableMethod } from './exercise'

/** The 8 companion animals a child can pick during setup. Art lives in src/art/companions. */
export type CompanionSpecies =
  | 'cat'      // gatito / gatita
  | 'dog'      // perrito / perrita
  | 'fox'      // zorrito (always masculine noun; use the pet name + {pg:…} for gender)
  | 'bunny'    // conejito / conejita
  | 'panda'    // osito panda / osita panda
  | 'penguin'  // pingüino / pingüina
  | 'dragon'   // dragoncito / dragoncita (baby dragon)
  | 'unicorn'  // unicornio bebé (baby unicorn; Lumi is the grown-up guide)

export const COMPANION_SPECIES: CompanionSpecies[] = [
  'cat', 'dog', 'fox', 'bunny', 'panda', 'penguin', 'dragon', 'unicorn',
]

/** The child's companion: chosen and named in onboarding. Gets into trouble in every world; the child rescues it. */
export interface Companion {
  species: CompanionSpecies
  name: string
  gender: GrammaticalGender
  /** Optional colour variant id understood by the art module (e.g. 'default', 'pink', 'blue', 'gold'). */
  colorway: string
  /** Accessory ids currently worn (see content/accessories). */
  equipped: string[]
}

export type AnswerInputPreference = 'auto' | 'pen' | 'keyboard' | 'keypad'

/** School subjects. Maths and Lengua (3.º) have content; the others are announced as «Próximamente». */
export type SubjectId = 'math' | 'language' | 'english' | 'science' | 'history'

export const SUBJECTS: { id: SubjectId; name: string; available: boolean }[] = [
  { id: 'math', name: 'Matemáticas', available: true },
  { id: 'language', name: 'Lengua', available: true },
  { id: 'english', name: 'Inglés', available: true },
  { id: 'science', name: 'Ciencias', available: true },
  { id: 'history', name: 'Historia', available: false },
]

export interface GardenPlan {
  topics: number[]
  page: number
  weekdays: number[]
  goal: number
  exam: string
}
export interface ChildSettings {
  garden?: Record<number,Partial<Record<SubjectId,GardenPlan>>>
  sharedGarden?: boolean
  /** 'auto' = pen/touch writing on tablets, keyboard on computers. */
  inputPreference: AnswerInputPreference
  /** Target daily session length in minutes (default 15). */
  sessionMinutes: number
  sound: boolean
  music: boolean
  /** Lumi reads instructions aloud (Web Speech API). Stories are meant to be read by the child; a "listen" button stays available. */
  voice: boolean
  /** Stories are read aloud by Lumi (true) or the child reads them (false; a «Escuchar» button stays available). */
  storyVoice: boolean
  /** Allow timed activities (race). Parents can disable time pressure entirely. */
  timedActivities: boolean
  handedness: 'right' | 'left'
  /** Larger writing cells for younger children / finger writing. */
  bigCells: boolean
  /** Subjects the adult has enabled for this child (adult area). The child only sees these. */
  subjects: SubjectId[]
  /** The adult has chosen the subjects since Ciencias came on for every child (2026-12-09). Absent = not yet: Ciencias is
   *  on whatever `subjects` says (see enabledSubjects). Saved with every change of subjects, so turning Ciencias off sticks.
   *  Never in DEFAULT_CHILD_SETTINGS: stored settings are spread over the defaults, and an old profile must read as absent. */
  subjectsChosen?: boolean
  /** How the child's school subtracts (pedir prestado or me llevo una): every subtraction uses it. Only the grown-up
   *  chooses it (adult area). Old profiles may hold a retired method ('parts', 'line'): it is read as 'borrow'. */
  subMethod: SubMethod
  /** How the child's school divides (la galera con o sin restas): every division uses it. Only the grown-up chooses it.
   *  Old profiles may hold a retired method ('div-parts', 'climb'): it is read as 'galera'. */
  divMethod: DivMethod
  /** The grown-up has answered «¿Cómo resta tu hijo en el colegio?» (and the division question, from 3.º). Absent in
   *  older profiles = not asked yet: the adult area shows the question, never blocking, and the defaults apply. */
  schoolMethodAsked?: boolean
  /** Favourite trick for the tables (null = none chosen yet). Chosen in «Los trucos de Lumi», editable by the adult. */
  tableMethod: TableMethod | null
  /** Caligrafía con lápiz (calig: skills). Only offered on a device where the pen was used; false hides it. */
  handwriting: boolean
  /** Pronunciation with the microphone (English). Off when absent; only an adult turns it on, after confirming (consentAt). */
  speaking?: { on: boolean; consentAt?: ISODate }
  /** «Exámenes del cole»: the school exams the adult has noted (adult area). Absent in older profiles = no exams. Travels
   *  with the rest of the settings (one JSON column, last writer wins). Never in DEFAULT_CHILD_SETTINGS. */
  exams?: SchoolExam[]
}

/** A school exam noted by the adult: its subject, its day and the syllabus topics it covers (ids of the child's temario). */
export interface SchoolExam {
  id: string
  subject: 'math' | 'language'
  /** The day of the exam, as a local calendar day «2026-12-15» (no time). */
  date: ISODate
  topicIds: string[]
}

export const DEFAULT_CHILD_SETTINGS: ChildSettings = {
  inputPreference: 'auto',
  sessionMinutes: 15,
  sound: true,
  music: true,
  voice: true,
  storyVoice: true,
  timedActivities: true,
  handedness: 'right',
  bigCells: false,
  subjects: ['math', 'science'],
  subMethod: 'borrow',
  divMethod: 'galera',
  tableMethod: null,
  handwriting: true,
}

export interface ChildProfile {
  /** Client-generated UUID (crypto.randomUUID) so profiles can be created offline. */
  id: ID
  /** Owning organization (family or school). null while the device is in local-only mode. */
  orgId: ID | null
  nickname: string
  gender: GrammaticalGender
  birthYear?: number
  /** School year in Spanish primary: 1..6 (1º–6º de Primaria). Used to choose a starting point. */
  grade?: number
  companion: Companion
  settings: ChildSettings
  createdAt: ISODate
  updatedAt: ISODate
  deletedAt?: ISODate | null
}

export type NewChildInput = Pick<ChildProfile, 'nickname' | 'gender' | 'birthYear' | 'grade' | 'companion'> & {
  settings?: Partial<ChildSettings>
}
