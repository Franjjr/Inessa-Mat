/* La vista dentro del anfitrión real (ExerciseStep, showFeedback=false): tras un fallo el porqué sale UNA sola vez
   (el anfitrión ya lo dice: checkScience devuelve `feedback = why`), sin «Casi.» delante; «No lo sé» enseña el porqué sobre
   el dibujo, y la respuesta una sola vez. */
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
  question: '¿Quién mueve el ciclo?', why: 'Es el Sol quien calienta el agua.', options: ['La Luna', 'El Sol'], answer: 1, focus: 'sol',
}

const renderStep = () => render(
  <ActivityHostProvider value={defaultActivityHost}>
    <ExerciseStep exercise={ex} allowHints allowDontKnow okLabel="Siguiente" onContinue={() => {}} />
  </ActivityHostProvider>,
)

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

  it('un fallo final dice el porqué sin «Casi.» delante y la respuesta una sola vez', async () => {
    renderStep()
    fireEvent.click(await screen.findByRole('button', { name: 'La Luna' }))
    fireEvent.click(screen.getAllByRole('button', { name: /Comprobar/ }).at(-1)!)
    const status = await screen.findByRole('status')
    await waitFor(() => expect(status).toHaveTextContent('Es el Sol quien calienta el agua.'))
    expect(status.textContent).not.toMatch(/Casi/)
    expect(screen.queryByText(/La respuesta es/)).toBeNull()
    expect(screen.getAllByText(/Respuesta:/)).toHaveLength(1)
    expect(screen.getAllByText('El Sol', { selector: 'strong' })).toHaveLength(1)
  })

  it('«No lo sé» enseña el porqué sobre el dibujo con la zona señalada, no «La respuesta es…»', async () => {
    const { container } = renderStep()
    fireEvent.click(await screen.findByRole('button', { name: 'No lo sé' }))
    await waitFor(() => expect(screen.getByText('Es el Sol quien calienta el agua.')).toBeInTheDocument())
    expect(container.querySelectorAll('g[data-focus="true"][data-zone="sol"]')).toHaveLength(1)
    expect(screen.queryByText(/La respuesta es/)).toBeNull()
    expect(screen.queryByText(/Acuérdate del cuento/)).toBeNull()
    expect(screen.getAllByText(/Respuesta:/)).toHaveLength(1)
    expect(screen.getAllByText('El Sol', { selector: 'strong' })).toHaveLength(1)
  })
})
