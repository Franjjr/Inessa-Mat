/* La vista dentro del anfitrión real (ExerciseStep, showFeedback=false): tras un fallo el porqué sale UNA sola vez
   (el anfitrión ya dice «Casi. <why>»: checkScience devuelve `feedback = why`). */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ActivityHostProvider, defaultActivityHost } from '@/activities'
import type { SciChoiceExercise } from '@/types'
import { ExerciseStep } from '@/world/review/ExerciseStep'

vi.mock('@/audio', () => ({
  sfx: { play: vi.fn() },
  speech: { say: vi.fn(async () => {}), available: vi.fn(() => true) },
  haptics: { tap: vi.fn(), success: vi.fn(), error: vi.fn() },
}))
vi.mock('@/fx', () => ({ celebrate: vi.fn() }))

afterEach(cleanup)

const ex: SciChoiceExercise = {
  id: 'cie:agua:ideas#h1', skill: 'cie:agua:ideas', difficulty: 1, rung: 1, topic: 'agua', kind: 'sci-choice',
  question: '¿Quién mueve el ciclo?', why: 'Es el Sol quien calienta el agua.', options: ['La Luna', 'El Sol'], answer: 1,
}

describe('sci-* dentro de ExerciseStep', () => {
  it('tras un fallo el porqué aparece una sola vez', async () => {
    render(
      <ActivityHostProvider value={defaultActivityHost}>
        <ExerciseStep exercise={ex} allowHints okLabel="Siguiente" onContinue={() => {}} />
      </ActivityHostProvider>,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'La Luna' }))
    fireEvent.click(screen.getAllByRole('button', { name: /Comprobar/ }).at(-1)!)
    await waitFor(() => expect(screen.getAllByText(/Es el Sol quien calienta el agua/).length).toBeGreaterThan(0))
    expect(screen.getAllByText(/Es el Sol quien calienta el agua/).length).toBe(1)
  })
})
