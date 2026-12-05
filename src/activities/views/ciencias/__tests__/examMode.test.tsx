/* Modo examen de las vistas de Ciencias (examMode): ni corrección, ni foco, ni porqué, ni celebración, ni estado de acierto,
   con las vistas REALES, tras fallar y tras acertar. Sin examMode (las sesiones de Juegos, que pasan showFeedback=false y
   pintan su propia corrección) todo sigue apareciendo. */
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { celebrate } from '@/fx'
import type { SciChoiceExercise, SciLabelExercise, SciOrderExercise, ExerciseOutcome } from '@/types'
import ChoiceView from '../ChoiceView'
import LabelView from '../LabelView'
import OrderView from '../OrderView'
import CompleteView from '../CompleteView'
import MatchView from '../MatchView'

vi.mock('@/audio', () => ({
  sfx: { play: vi.fn() },
  speech: { say: vi.fn(async () => {}), available: vi.fn(() => true) },
  haptics: { tap: vi.fn(), success: vi.fn(), error: vi.fn() },
}))
vi.mock('@/fx', () => ({ celebrate: vi.fn() }))

afterEach(() => { cleanup(); vi.mocked(celebrate).mockClear() })

const base = { skill: 'cie:agua:orden', difficulty: 1 as const, rung: 1 as const, topic: 'agua' as const }
const comprobar = () => screen.getAllByRole('button', { name: /Comprobar/ }).at(-1)!
const label: SciLabelExercise = {
  ...base, id: 'l1', kind: 'sci-label', why: 'PORQUE-LABEL', focus: 'condensacion',
  zones: ['evaporacion', 'condensacion'], bank: ['condensación', 'evaporación'], answer: ['evaporación', 'condensación'],
}
const order: SciOrderExercise = {
  ...base, id: 'o1', kind: 'sci-order', prompt: 'Pon los pasos en orden', why: 'PORQUE-ORDER', focus: 'sol',
  cards: ['Llueve', 'Se evapora', 'Se forman nubes'], answer: [1, 2, 0],
}
const choice: SciChoiceExercise = {
  ...base, id: 'c1', kind: 'sci-choice', question: '¿Quién mueve el ciclo?', why: 'PORQUE-CHOICE', focus: 'sol',
  options: ['La Luna', 'El Sol'], answer: 1,
}

/** Answers a view wrong or right; returns what it reported. */
function play(kind: 'label' | 'order' | 'choice', right: boolean, props: { examMode?: boolean }) {
  const onAnswered = vi.fn<(o: ExerciseOutcome) => void>()
  const common = { onAnswered, showFeedback: false, allowHints: false, ...props }
  if (kind === 'label') {
    render(<LabelView exercise={label} {...common} />)
    const [a, b] = right ? ['evaporación', 'condensación'] : ['condensación', 'evaporación']
    fireEvent.click(screen.getByRole('button', { name: a })); fireEvent.click(screen.getByRole('button', { name: /Hueco 1/ }))
    fireEvent.click(screen.getByRole('button', { name: b })); fireEvent.click(screen.getByRole('button', { name: /Hueco 2/ }))
  } else if (kind === 'order') {
    render(<OrderView exercise={order} {...common} />)
    const names = right ? [/Se evapora/, /Se forman nubes/, /Llueve/] : [/Llueve/, /Se evapora/, /Se forman nubes/]
    for (const n of names) fireEvent.click(screen.getByRole('button', { name: n }))
  } else {
    render(<ChoiceView exercise={choice} {...common} />)
    fireEvent.click(screen.getByRole('button', { name: right ? 'El Sol' : 'La Luna' }))
  }
  fireEvent.click(comprobar())
  expect(onAnswered).toHaveBeenCalledTimes(1)
  expect(onAnswered.mock.calls[0][0].check.correct).toBe(right)
}

const WHY = { label: 'PORQUE-LABEL', order: 'PORQUE-ORDER', choice: 'PORQUE-CHOICE' }

describe('vistas de Ciencias en modo examen', () => {
  for (const kind of ['label', 'order', 'choice'] as const) {
    for (const right of [false, true]) {
      it(`${kind}, ${right ? 'tras acertar' : 'tras fallar'}: nada de corrección, foco, porqué, celebración ni estado`, () => {
        play(kind, right, { examMode: true })
        expect(screen.queryByText(WHY[kind])).toBeNull()
        expect(document.querySelector('[data-ring]')).toBeNull()
        expect(document.querySelector('[class*="holeRight"], [class*="holeWrong"], [class*="holeRightTerm"]')).toBeNull()
        expect(document.querySelector('section')!.getAttribute('data-status')).toBe('idle')
        if (kind === 'label' && !right) {
          // The drawing does not write the right name in the gap she got wrong.
          expect(document.querySelector('[data-label-zone="evaporacion"]')!.textContent).not.toContain('evaporación')
        }
        expect(celebrate).not.toHaveBeenCalled()
      })
    }
  }

  it('el orden no enseña el dibujo con los nombres tras fallar', () => {
    play('order', false, { examMode: true })
    expect(document.querySelector('svg')).toBeNull()
  })

  it('las otras dos vistas aceptan examMode sin romperse', () => {
    const complete = { ...base, id: 'p1', kind: 'sci-complete' as const, sentence: 'Se ___ arriba.', why: 'X', options: null, answer: 'condensa', alts: [] }
    const match = { ...base, id: 'm1', kind: 'sci-match' as const, why: 'X', left: ['Sube'], right: ['Vapor'], answer: [0] }
    render(<CompleteView exercise={complete} onAnswered={vi.fn()} showFeedback={false} examMode />)
    render(<MatchView exercise={match} onAnswered={vi.fn()} showFeedback={false} examMode />)
    expect(screen.getAllByRole('button', { name: /Comprobar/ }).length).toBeGreaterThanOrEqual(2)
  })
})

describe('las mismas vistas en modo sesión (showFeedback=false, sin examMode)', () => {
  for (const kind of ['label', 'order', 'choice'] as const) {
    it(`${kind}: tras fallar siguen el porqué o el foco`, () => {
      play(kind, false, {})
      const why = screen.queryByText(WHY[kind])
      const ring = document.querySelector('[data-ring]')
      expect(why !== null || ring !== null).toBe(true)
    })
  }
  it('label: los huecos marcan acierto y fallo; acertar celebra', () => {
    play('label', false, {})
    expect(document.querySelector('[class*="holeWrong"]')).not.toBeNull()
    cleanup()
    play('choice', true, {})
    expect(celebrate).toHaveBeenCalled()
  })
})
