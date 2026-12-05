import type { SkillSelector } from './exercise'
import type { CompanionSpecies } from './child'
import type { DivMethod, SubMethod, TableMethod } from './exercise'

/**
 * TemplateString: Spanish copy with placeholders, rendered by content/template.ts → renderTemplate(text, ctx).
 *   {child}            child's nickname                       → "Inessa"
 *   {pet}              companion's name                       → "Bigotes"
 *   {pet_species}      species noun with gender               → "gatita"
 *   {el_pet_species}   with article                           → "la gatita"
 *   {cg:F|M}           pick by CHILD gender (f|m)             → "{cg:valiente|valiente}", "{cg:Querida|Querido}"
 *   {pg:F|M}           pick by COMPANION gender               → "tu {pg:amiga|amigo}"
 * One option is used for every gender, e.g. "{cg:valiente}".
 */
export type TemplateString = string

export type CharacterId =
  | 'lumi'        // unicorn guide (always present)
  | 'companion'   // the child's chosen animal (resolved at render time)
  | 'borron'      // the mischievous grey cloud-goblin who blew the Fog of Forgetting
  | 'owl' | 'frog' | 'ladybug' | 'polarbear' | 'octopus' | 'fairy' | 'dragon' | 'queen'
  | 'narrator'

export type Pose =
  | 'idle' | 'talk' | 'happy' | 'cheer' | 'sad' | 'worried' | 'scared' | 'think' | 'surprised' | 'sleep'

/** Visual trouble the companion is in; drawn by art/Predicament around the companion. */
export type PredicamentKind =
  | 'bubble'   // floating away in a soap bubble / river bubble
  | 'net'      // caught in a net / web
  | 'ice'      // frozen in an ice block
  | 'fog'      // swallowed by grey fog (colours drained)
  | 'vines'    // tangled in vines
  | 'cage'     // locked in a cage
  | 'ink'      // covered in octopus ink
  | 'stuck'    // stuck in a hole / between rocks
  | 'none'

export type BackgroundId =
  | 'home' | 'sky' | 'forest' | 'river' | 'cave' | 'mountain' | 'lake' | 'rainbow-garden' | 'volcano' | 'castle'

export interface StoryLine {
  speaker: CharacterId
  text: TemplateString
  pose?: Pose
  /** Sound effect to play when the line appears (audio/sfx name). */
  sfx?: string
  /** A stop to predict: the text of the line is the question. Choosing any option says `reveal` and goes on; nothing is recorded. */
  predict?: { options: string[]; answer: number; reveal: TemplateString }
}

export interface StoryScene {
  background: BackgroundId
  /** Characters on stage. 'companion' may carry a predicament. */
  cast: { id: CharacterId; pose: Pose; position: 'left' | 'center' | 'right'; predicament?: PredicamentKind }[]
  lines: StoryLine[]
  /** A topic drawing (Ciencias) in place of the background: `show` lists the zones lit in this scene. */
  diagram?: { art: 'agua' | 'atm'; show: string[] | 'all'; focus?: string; labels?: Record<string, string> }
}

export interface StoryDef {
  id: string
  title: TemplateString
  scenes: StoryScene[]
}

/** Animated lesson visuals implemented by src/activities/lesson/visuals. */
export type LessonVisualId =
  | 'groups'            // params: { groups, perGroup, emoji }
  | 'array-rotate'      // params: { rows, cols, emoji } — shows the mirror (commutative) rule
  | 'easy-tables'       // params: {} — ×1, ×2, ×5, ×10 rules
  | 'place-value'       // params: { n } — houses UM C D U
  | 'carry'             // params: { a, b } — animated column addition with carry jumping
  | 'borrow'            // params: { a, b } — animated subtraction, neighbour lends a ten
  | 'zero-borrow'       // params: { a, b }
  | 'sub-check'         // params: { a, b } — result + subtrahend = minuend
  | 'five-plus-one'     // params: { b } — 6×b = 5×b + b with dot array
  | 'even-six-rhyme'    // params: {}
  | 'double-chain'      // params: { start, steps }
  | 'pattern-units'     // params: { table } — units digits pattern
  | 'known-facts'       // params: { table } — table with "already known" ticks
  | 'nine-trick'        // params: { a }
  | 'square-rhyme'      // params: {} — 7×7=49 rhyme
  | 'five-six-seven-eight' // params: {}
  | 'split-multiply'    // params: { n, m } — 23×3 = 20×3 + 3×3
  | 'column-mul'        // params: { top, bottom }
  | 'share'             // params: { total, groups, emoji }
  | 'fact-family'       // params: { a, b }
  | 'galera'            // params: { dividend, divisor, written? (1: the steps with their products and remainders written) }
  | 'division-check'    // params: { dividend, divisor }
  | 'sub-carry'         // params: { a, b } — subtraction "me llevo una abajo": the subtrahend's next digit gets +1
  | 'sub-parts'         // params: { a, b } — subtraction by parts: a − hundreds − tens − units
  | 'sub-line'          // params: { a, b } — subtraction on the number line: jumps from b up to a
  | 'bar-model'         // params: { a, b, total, ask?, cross?, compare? } — part-part-whole bar (a and b are the parts, total the whole).
                        //   b: 0 — a take-away: the whole is `total` and the second part is the «?» (13 − 4: { a: 4, b: 0, total: 13 }).
                        //   ask: "total" — the parts are known and the whole reads «?» until the last step ({ a: 5, b: 3, ask: "total" }).
                        //   cross: 1 — with b: 0, the part that goes away (a) is struck through ({ a: 4, b: 0, total: 13, cross: 1 }).
                        //   compare: 1 — two bars, a on top and b under it (b < a); the piece b lacks is the «?» until the last
                        //   step writes a − b («cuántos más»: { a: 5, b: 2, compare: 1 }).
  | 'div-parts'         // params: { dividend, divisor } — repartir por partes: 84 ÷ 4 = 80 ÷ 4 + 4 ÷ 4
  | 'div-climb'         // params: { divisor, quotient } — multiplicar hacia arriba: the multiples of the divisor
  | 'lng-sentence'      // Lengua: params { text, highlight?, mark? } — a sentence on a card; mark noun, adj, verb or art colours the highlight
  | 'lng-word'          // Lengua: params { word, parts?, mark? } — a word cut into parts (ma-ri-po-sa, abre+latas); mark is a class or a part
  | 'big-text'          // params: { text, sub? } — one or two lines of large text (a rule, an equality), sub under it
  | 'eng-word'          // Inglés: params { emoji?, en, es } — a picture (optional), the English word (tap: said in English) and its Spanish meaning
  | 'eng-number'        // Inglés: params { n, en } — a number in figures with its English word under it (tap: said in English)
  | 'eng-words'         // Inglés: params { theme } — every word of a vocabulary theme as a grid, each with its Spanish meaning (tap: said in English)
  | 'eng-number-list'   // Inglés: params { from, to, step? } — a range of numbers (0 to 100) as a grid of figures and English words
  | 'number-line'       // params: { from, to, step, mark?, jump? } — ruler with ticks; mark highlights a number, jump draws an arc from mark to mark + jump
  | 'fraction-shape'    // params: { parts, shaded, shape, unequal? } — one figure in equal parts, shaded of them coloured, the fraction written under; shape is circle or bar.
                        //   unequal: 1 — a pizza cut into `parts` (2 to 4) pieces that are NOT equal, with no fraction under it
                        //   («No son partes iguales»): { parts: 4, unequal: 1 }.
  | 'fraction-groups'   // params: { total, parts, take } — total dots dealt into parts equal groups, take of the groups highlighted
  | 'money'             // params: { items, price? } — items: comma list of céntimos (200,50,20), each drawn as a real coin or note; price (céntimos) adds the price tag and the change line «Te devuelven X» when the items pay more
  | 'clock'             // params: { h, m, digital? } — analogue clock at h:m (h 0..23, a 24 h hour sits on the face); digital 1 adds the digital time «hh:mm» next to it
  | 'ruler'             // params: { cm, from?, object? } — a centimetre ruler (1 to 9 cm) with an object (emoji) lying from `from` (default 0) to cm
  | 'units'             // params: { kind } — kind is length, mass or capacity: the units of that kind, each with a real object of that size
  | 'timeline'          // params: { start, end } — minutes from midnight: a bar from start to end on an hour line, both times and the duration written
  | 'polygon'           // params: { sides, mark?, shape? } — a regular polygon of 3 to 8 sides; mark sides numbers the sides 1..n, mark corners numbers the corners.
                        //   shape: "rombo" — a rhombus (4 equal sides, no right corner) instead of the regular 4-sided figure;
                        //   "circunferencia" (or "aro") — only the line round a circle; "circulo" (or "disco") — the line and its inside painted.
  | 'lines'             // params: { kind } — kind is recta, curva, poligonal, paralelas, perpendiculares, segmento or semirrecta
  | 'angle'             // params: { deg } — an angle of deg degrees (1 to 179) between two rays; at 90 a square marks the right angle
  | 'solid'             // params: { name } — a solid: cubo, prisma, piramide, cilindro, cono or esfera
  | 'perimeter'         // params: { sides } — comma list of side lengths in cm (3 to 8): each length on its side, the sum below (3,4,3,4 → 3 + 4 + 3 + 4 = 14 cm)
  | 'grid-route'        // params: { route } — a walk on a 4 × 5 grid (4 rows, 5 columns) from a gold start cell: letters R, L, U, D, one square each (R,R,U)
  | 'pictogram'         // params: { rows, unit? } — rows «Gatos:3,Perros:5» (a third field names the icon: «Gatos:3:🐱»); each icon is worth unit (1 by default)
  | 'bar-chart'         // params: { rows } — the same rows as vertical bars on a numbered scale, each bar named under it
  | 'table'            // params: { rows, cols, cells, at? } — a double-entry table: rows «3.º A,3.º B», cols «la manzana:🍎,la pera:🍐», cells «5-2/3-6» (rows split by /, counts by -); at «0:1» marks that cell
  | 'chance-bag'        // params: { balls } — a bag of coloured balls, «red:3,blue:0» (red, blue, green or yellow; 0 = none of that colour)

export interface LessonStep {
  visual: LessonVisualId
  params?: Record<string, number | string>
  /** What Lumi says on this step. */
  text: TemplateString
  /** What the voice says, when it differs from the bubble (numbers and signs as a teacher reads them: «menos», «mil»).
      Optional: without it the voice reads `text`. */
  say?: TemplateString
  speaker?: CharacterId
  /** 'tap' = tap to continue; 'try' = child must solve one mini exercise (generated from selector) to continue;
   *  'choose' = the child picks one of `choices` (the pick is saved through the host, e.g. the favourite method). */
  interaction?: 'tap' | 'try' | 'choose'
  trySelector?: SkillSelector
  /** 'try' steps: the subtraction method the exercise must be solved with. */
  method?: SubMethod
  /** 'try' steps: the division method the exercise must be solved with. */
  divMethod?: DivMethod
  /** 'try' steps: the tables trick the lesson teaches (w3-five «el 5 y uno más», w5 «doble, doble y doble»): the hints
      and the solution of the fact use it instead of the child's favourite. */
  tableMethod?: TableMethod
  /** 'choose' steps: the options. */
  choices?: { label: TemplateString; value: string }[]
  /** 'choose' steps: which favourite the pick is saved as (default subMethod). */
  preference?: 'subMethod' | 'divMethod' | 'tableMethod'
  /** 'try' steps: `false` shows the exercise without the hint button (the child solves it alone). */
  hints?: false
}

export interface LessonDef {
  id: string
  title: TemplateString
  steps: LessonStep[]
}

export type ActivityKind =
  // Activities A (facts-based)
  | 'facts' | 'race' | 'missing' | 'wheel' | 'necklace' | 'chain' | 'family' | 'maze' | 'pixel' | 'memory' | 'bubbles'
  // Activities B (structured ops & manipulatives)
  | 'groups' | 'array' | 'column' | 'division' | 'share' | 'word' | 'board'
  // Activities C (mixed exercise kinds: bars, encuentra el error, comprobar)
  | 'exercises'

export interface ActivityConfig {
  kind: ActivityKind
  title: TemplateString
  /** Short instruction shown (and optionally read aloud). */
  instructions: TemplateString
  selector: SkillSelector
  /** Number of items/rounds. */
  count?: number
  /** Kind-specific parameters (documented in each activity's README / index). */
  params?: Record<string, unknown>
  /** Stars thresholds as accuracy ratio, default [0.6, 0.8, 0.95]. */
  starThresholds?: [number, number, number]
}

export interface GuardianDef {
  id: string
  character: CharacterId
  title: TemplateString
  intro: TemplateString
  /** Item groups: each produces N exercises; rendered with the shared exercise views. */
  rounds: { selector: SkillSelector; count: number }[]
  /** Minimum correct answers to pass (out of the total of rounds). */
  passMin: number
  /** Final "Hechizo del Cristal": a single story problem; its result reveals the letter. Absent when the guardian has no spell
   *  (the English island: its guardians are beaten by the rounds alone, see src/content/ingles/guardians.ts). */
  spell?: { text: TemplateString; selector?: SkillSelector; fixed?: { kind: 'fact-mul' | 'column-add' | 'column-sub' | 'column-mul' | 'division'; a: number; b: number } }
  letter: string
  /** Rescue scene played on success (companion freed). */
  rescueStory: string
  /** Encouragement on failure (template). */
  retryText: TemplateString
}

export type NodeKind = 'story' | 'lesson' | 'activity' | 'guardian' | 'review'

export interface NodeDef {
  id: string
  kind: NodeKind
  title: TemplateString
  /** story → StoryDef.id, lesson → LessonDef.id, guardian → GuardianDef.id */
  ref?: string
  activity?: ActivityConfig
  /** Map position in world map, 0..1 coordinates. */
  pos: { x: number; y: number }
  /** Optional: node can be replayed for more stars. Default true. */
  replayable?: boolean
  /** A stop the child may skip (e.g. the lesson on the other way of subtracting at school): it opens in its turn, but the
      stops after it, the guardian too, never wait for it (src/content/progression.ts), and the map says it can be
      skipped. Default false. */
  optional?: boolean
}

export interface WorldDef {
  id: string              // 'w1'..'w8'
  seasonId: string        // 's1'
  index: number           // 1..8
  name: TemplateString
  shortName: string
  /** CSS colour variables (e.g. 'var(--w1)') */
  color: string
  colorSoft: string
  background: BackgroundId
  guardian: CharacterId
  crystalName: string     // 'verde'
  /** What happens to the companion in this world (shown on the world map). */
  predicament: PredicamentKind
  /** One-line hook for the map: "¡{pet} se ha caído al río!" */
  hook: TemplateString
  skillsSummary: string   // for adults: "Sumas de 3 y 4 cifras"
  nodes: NodeDef[]
}

export interface SeasonDef {
  id: string
  name: TemplateString
  secretWord: string      // 'VALIENTE'
  worlds: WorldDef[]
}

export interface CompanionDef {
  species: CompanionSpecies
  /** Noun forms: [feminine, masculine]. e.g. ['gatita','gatito'] */
  noun: [string, string]
  articleNoun: [string, string] // ['la gatita','el gatito']
  personality: string     // child-facing: "Curioso y juguetón"
  suggestedNames: string[]
  colorways: string[]
}

export interface AccessoryDef {
  id: string
  name: string
  slot: 'head' | 'neck' | 'face' | 'back' | 'held'
  price: number           // stars
  /** World that must be completed to unlock it in the shop (optional). */
  requiresWorld?: string
}

export interface StickerDef {
  id: string
  name: string
  worldId?: string
  emoji?: string
  /** How it is earned (for display): 'node:w1:n3' | 'world:w2' | 'streak:3' ... */
  earnedBy: string
}
