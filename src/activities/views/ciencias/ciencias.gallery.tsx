/* Galería de las vistas de Ciencias: /dev/gallery?only=src/activities/views/ciencias
   Los ejercicios del agua son un banco pequeño de ejemplo que vive solo aquí. Cada vista va dentro de ExerciseStep, que
   pone «No lo sé» y «Pista» como en una sesión (sin audio). */
import type { GalleryEntry } from '@/dev/Gallery'
import { ExerciseStep } from '@/world/review/ExerciseStep'
import type { Exercise, SciChoiceExercise, SciCompleteExercise, SciLabelExercise, SciMatchExercise, SciOrderExercise } from '@/types'

const base = { difficulty: 1 as const, rung: 1 as const, topic: 'agua' as const }

const WATER = ['evaporación', 'condensación', 'precipitación', 'recogida']

const label: SciLabelExercise = {
  ...base, id: 'cie:agua:orden#g-label', skill: 'cie:agua:orden', kind: 'sci-label', why: 'Arriba el vapor se enfría y forma las nubes.', focus: 'condensacion',
  zones: ['evaporacion', 'condensacion', 'precipitacion', 'recogida'], bank: [...WATER].reverse(), answer: WATER,
}
const labelTyped: SciLabelExercise = { ...label, id: 'cie:agua:orden#g-label-typed', bank: null }
const labelAtm: SciLabelExercise = {
  ...base, id: 'cie:atm:orden#g-label-atm', skill: 'cie:atm:orden', topic: 'atm', kind: 'sci-label', why: 'La troposfera es la capa de abajo.',
  zones: ['troposfera', 'estratosfera', 'mesosfera'], bank: ['mesosfera', 'troposfera', 'estratosfera'], answer: ['troposfera', 'estratosfera', 'mesosfera'],
}
const order: SciOrderExercise = {
  ...base, id: 'cie:agua:orden#g-order', skill: 'cie:agua:orden', kind: 'sci-order', prompt: 'Pon los pasos del ciclo del agua en orden', why: 'Primero el Sol calienta y el agua sube.',
  cards: ['Cae la lluvia', 'El agua sube como vapor', 'Se forman las nubes', 'El agua vuelve al mar'], answer: [1, 2, 0, 3],
}
const match: SciMatchExercise = {
  ...base, id: 'cie:agua:ideas#g-match', skill: 'cie:agua:ideas', kind: 'sci-match', why: 'El Sol calienta el agua y la hace subir.',
  left: ['El Sol', 'Las nubes', 'El río'], right: ['Lleva el agua al mar', 'Calienta el agua', 'Guardan gotitas'], answer: [1, 2, 0],
}
const choice: SciChoiceExercise = {
  ...base, id: 'cie:agua:ideas#g-choice', skill: 'cie:agua:ideas', kind: 'sci-choice', question: '¿Qué mueve el ciclo del agua?', why: 'Es el Sol quien calienta el agua.', focus: 'sol',
  options: ['La Luna', 'El Sol', 'El viento'], answer: 1,
}
const complete: SciCompleteExercise = {
  ...base, id: 'cie:agua:condensacion#g-complete', skill: 'cie:agua:condensacion', kind: 'sci-complete', sentence: 'El vapor se enfría arriba y se ___ en gotitas.', why: 'Al enfriarse, el vapor se condensa.',
  focus: 'condensacion', options: null, answer: 'condensa', alts: [],
}
const completeOptions: SciCompleteExercise = { ...complete, id: 'cie:agua:condensacion#g-complete-opt', options: ['evapora', 'condensa', 'derrite'] }

const step = (exercise: Exercise) => (
  <ExerciseStep exercise={exercise} allowHints allowDontKnow okLabel="Siguiente" onContinue={() => {}} />
)

const entries: GalleryEntry[] = [
  { title: 'Poner nombre · con banco (ciclo del agua)', render: () => step(label), width: 760 },
  { title: 'Poner nombre · escribiendo', render: () => step(labelTyped), width: 760 },
  { title: 'Poner nombre · atmósfera (sin dibujo, lista)', render: () => step(labelAtm), width: 760 },
  { title: 'Ordenar · pasos del ciclo', render: () => step(order), width: 760 },
  { title: 'Unir · parejas', render: () => step(match), width: 760 },
  { title: 'Elegir · una pregunta', render: () => step(choice), width: 760 },
  { title: 'Completar · escribiendo', render: () => step(complete), width: 760 },
  { title: 'Completar · con opciones', render: () => step(completeOptions), width: 760 },
]

export default entries
