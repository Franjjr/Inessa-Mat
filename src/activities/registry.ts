/* Contract file (owned by the integrator). Maps activity kinds and exercise kinds to lazily loaded components.
   Each module creates the folder referenced here with a DEFAULT export. Do not import activities directly elsewhere:
   use <ActivityRunner/> and <ExerciseView/> (src/activities/index.ts). */
import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { ActivityKind, ActivityProps, ExerciseKind, ExerciseViewProps } from '@/types'

type LazyActivity = LazyExoticComponent<ComponentType<ActivityProps>>
type LazyView = LazyExoticComponent<ComponentType<ExerciseViewProps>>

export const activityRegistry: Record<ActivityKind, LazyActivity> = {
  // ---- Activities A (agent: activities-facts) — src/activities/<kind>/index.tsx
  facts: lazy(() => import('./facts')),
  race: lazy(() => import('./race')),
  missing: lazy(() => import('./missing')),
  wheel: lazy(() => import('./wheel')),
  necklace: lazy(() => import('./necklace')),
  chain: lazy(() => import('./chain')),
  family: lazy(() => import('./family')),
  maze: lazy(() => import('./maze')),
  pixel: lazy(() => import('./pixel')),
  memory: lazy(() => import('./memory')),
  bubbles: lazy(() => import('./bubbles')),
  // ---- Activities B (agent: activities-ops) — src/activities/<kind>/index.tsx
  groups: lazy(() => import('./groups')),
  array: lazy(() => import('./array')),
  column: lazy(() => import('./column')),
  division: lazy(() => import('./division')),
  share: lazy(() => import('./share')),
  word: lazy(() => import('./word')),
  board: lazy(() => import('./board')),
  // ---- Activities C — src/activities/exercises (bars, encuentra el error, comprobar, by selector)
  exercises: lazy(() => import('./exercises')),
}

export const exerciseViewRegistry: Record<ExerciseKind, LazyView> = {
  // ---- views owned by activities-facts — src/activities/views/<name>.tsx
  'fact-mul': lazy(() => import('./views/FactView')),
  'fact-div': lazy(() => import('./views/FactView')),
  'missing-factor': lazy(() => import('./views/MissingFactorView')),
  'skip-count': lazy(() => import('./views/SkipCountView')),
  'double-chain': lazy(() => import('./views/DoubleChainView')),
  'fact-family': lazy(() => import('./views/FactFamilyView')),
  // ---- views owned by activities-ops
  groups: lazy(() => import('./views/GroupsView')),
  array: lazy(() => import('./views/ArrayView')),
  'column-add': lazy(() => import('./views/ColumnView')),
  'column-sub': lazy(() => import('./views/SubtractionView')),
  'column-mul': lazy(() => import('./views/ColumnView')),
  division: lazy(() => import('./views/DivisionView')),
  'word-problem': lazy(() => import('./views/WordProblemView')),
  // ---- numbers up to 9 999, cálculo mental and signo igual (3.º, block A) — src/activities/views/<name>.tsx
  'place-value': lazy(() => import('./views/PlaceValueView')),
  compare: lazy(() => import('./views/CompareView')),
  order: lazy(() => import('./views/OrderView')),
  round: lazy(() => import('./views/RoundView')),
  'number-line': lazy(() => import('./views/NumberLineView')),
  mental: lazy(() => import('./views/MentalView')),
  equation: lazy(() => import('./views/EquationView')),
  'bar-problem': lazy(() => import('./views/BarProblemView')),
  'error-hunt': lazy(() => import('./views/ErrorHuntView')),
  'check-calc': lazy(() => import('./views/CheckCalcView')),
  // ---- tiempo (3.º, block D: reloj, duraciones, calendario) — src/activities/views/<name>.tsx
  'clock-read': lazy(() => import('./views/ClockReadView')),
  'clock-set': lazy(() => import('./views/ClockSetView')),
  'time-convert': lazy(() => import('./views/TimeConvertView')),
  'time-duration': lazy(() => import('./views/TimeDurationView')),
  calendar: lazy(() => import('./views/CalendarView')),
  // ---- fracciones and geometría (3.º, block E) — src/activities/views/<name>.tsx
  'fraction-shade': lazy(() => import('./views/FractionShadeView')),
  'fraction-read': lazy(() => import('./views/FractionReadView')),
  'fraction-of': lazy(() => import('./views/FractionOfView')),
  'fraction-equal': lazy(() => import('./views/FractionEqualView')),
  'shape-choice': lazy(() => import('./views/ShapeChoiceView')),
  'angle-tap': lazy(() => import('./views/AngleTapView')),
  perimeter: lazy(() => import('./views/FigureNumberView')),
  'shape-count': lazy(() => import('./views/FigureNumberView')),
  // ---- dinero and medida (3.º, block C) — src/activities/views/<name>.tsx
  money: lazy(() => import('./views/MoneyView')),
  measure: lazy(() => import('./views/MeasureView')),
  // ---- gráficos, probabilidad, series y posición (2.º and 4.º) — src/activities/views/DataView.tsx
  chart: lazy(() => import('./views/DataView')),
  chance: lazy(() => import('./views/DataView')),
  pattern: lazy(() => import('./views/DataView')),
  position: lazy(() => import('./views/DataView')),
  // ---- 4.º: multiplicar por partes, área en cuadraditos
  'mul-parts': lazy(() => import('./views/MulPartsView')),
  area: lazy(() => import('./views/FigureNumberView')),
  'fraction-add': lazy(() => import('./views/FractionAddView')),
  // ---- 4.º: multiplicar en columna con filas parciales
  'long-mul': lazy(() => import('./views/LongMulView')),
  // ---- 4.º: décimas y centésimas, sumar y restar decimales
  decimal: lazy(() => import('./views/DecimalView')),
  'decimal-op': lazy(() => import('./views/DecimalOpView')),
  // ---- 3.º: ordinales hasta el 30
  ordinal: lazy(() => import('./views/OrdinalView')),
  // ---- Lengua de 3.º: gramática (src/activities/views/lengua)
  'lng-tap-words': lazy(() => import('./views/lengua/TapWordsView')),
  'lng-sentence-parts': lazy(() => import('./views/lengua/TapWordsView')),
  'lng-classify': lazy(() => import('./views/lengua/ClassifyView')),
  'lng-transform': lazy(() => import('./views/lengua/TransformWordView')),
  'lng-missing-letter': lazy(() => import('./views/lengua/MissingLetterView')),
  'lng-punctuation': lazy(() => import('./views/lengua/PunctuationView')),
  'lng-stress': lazy(() => import('./views/lengua/SyllableView')),
  'lng-syllables': lazy(() => import('./views/lengua/SyllableView')),
  'lng-dictation': lazy(() => import('./views/lengua/DictationView')),
  'lng-alphabet': lazy(() => import('./views/lengua/OrderWordsView')),
  'lng-copy': lazy(() => import('./views/lengua/CopyView')),
  'lng-guided': lazy(() => import('./views/lengua/GuidedView')),
  'lng-pair-words': lazy(() => import('./views/lengua/PairWordsView')),
  'lng-read-choice': lazy(() => import('./views/lengua/ReadingView')),
  'lng-read-text': lazy(() => import('./views/lengua/ReadingView')),
  'lng-read-order': lazy(() => import('./views/lengua/ReadingView')),
  // ---- Inglés de 3.º: palabras, frases y números en inglés (src/activities/views/ingles)
  'eng-listen-pick': lazy(() => import('./views/ingles/ListenPickView')),
  'eng-match': lazy(() => import('./views/ingles/MatchView')),
  'eng-write-word': lazy(() => import('./views/ingles/WriteWordView')),
  'eng-complete': lazy(() => import('./views/ingles/CompleteView')),
  'eng-num-write': lazy(() => import('./views/ingles/NumberWriteView')),
  'eng-num-listen': lazy(() => import('./views/ingles/NumberListenView')),
  'eng-op-listen': lazy(() => import('./views/ingles/OperationListenView')),
  'eng-memory': lazy(() => import('./views/ingles/MemoryView')),
  'eng-scramble': lazy(() => import('./views/ingles/ScrambleView')),
  'eng-speak': lazy(() => import('./views/ingles/SpeakView')),
  // ---- Ciencias: el ciclo del agua y las capas de la atmósfera (src/activities/views/ciencias)
  'sci-label': lazy(() => import('./views/ciencias/LabelView')),
  'sci-order': lazy(() => import('./views/ciencias/OrderView')),
  'sci-match': lazy(() => import('./views/ciencias/MatchView')),
  'sci-choice': lazy(() => import('./views/ciencias/ChoiceView')),
  'sci-complete': lazy(() => import('./views/ciencias/CompleteView')),
}
