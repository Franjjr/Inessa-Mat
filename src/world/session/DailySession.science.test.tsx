/* Ciencias in the daily session: the games of a topic use the Ciencias planner and, finished, set the flag `cie:<topic>:juegos`;
   a review with nothing due and a pending or unknown topic show the empty phase, never an error. */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { initialProgress } from '@/content'
import type { ProgressState } from '@/types'
import { CHILD_ID, makeChild } from '@/world/rewards/testing'
import DailySession, { type DailySessionProps } from './DailySession'

const updates = vi.hoisted(() => ({ calls: [] as ((p: ProgressState) => ProgressState)[] }))

vi.mock('@/data', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/data')>()
  return {
    ...actual,
    useActiveChild: () => ({ child: makeChild({ grade: 4 }), loading: false, setActiveChild: () => {} }),
    useMastery: () => ({}),
    useProgress: () => initialProgress(CHILD_ID),
    listAttempts: async () => [],
    updateProgress: vi.fn(async (_id: string, fn: (p: ProgressState) => ProgressState) => { updates.calls.push(fn) }),
  }
})

function renderScience(props: Pick<DailySessionProps, 'scienceMode' | 'topicId'>) {
  render(<MemoryRouter><DailySession subject="science" onDone={() => {}} onExit={() => {}} {...props} /></MemoryRouter>)
}

beforeEach(() => { updates.calls.length = 0 })

describe('DailySession (Ciencias)', () => {
  it('the games of cie-agua run the Ciencias planner and, at the end, set the flag cie:agua:juegos', async () => {
    const user = userEvent.setup()
    renderScience({ scienceMode: 'juegos', topicId: 'cie-agua' })
    expect(await screen.findByRole('heading', { name: 'Mis juegos de Ciencias' })).toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: '¡Empezar!' }))
    expect(await screen.findByText(/^0 de 8 minutos$/)).toBeInTheDocument()
    // «No lo sé» on every item (always offered), then the next one, until the run closes.
    for (let i = 0; i < 80 && !screen.queryByRole('heading', { name: 'Sesión terminada' }); i++) {
      const dontKnow = screen.queryByRole('button', { name: 'No lo sé' })
      if (dontKnow) await user.click(dontKnow)
      const next = await screen.findByRole('button', { name: /^(Siguiente|Ver mi resultado)$/ })
      await user.click(next)
    }
    expect(await screen.findByRole('heading', { name: 'Sesión terminada' })).toBeInTheDocument()
    const flagged = updates.calls.map((fn) => fn(initialProgress(CHILD_ID))).filter((p) => p.flags?.['cie:agua:juegos'])
    expect(flagged.length).toBe(1)
    // The end goes back to the topic, and says so.
    expect(screen.getByRole('button', { name: 'Volver al tema' })).toBeInTheDocument()
  })

  it('«Salir» on the intro leaves at once (the pause exists only while playing)', async () => {
    const onExit = vi.fn()
    render(<MemoryRouter><DailySession subject="science" scienceMode="juegos" topicId="cie-agua" onDone={() => {}} onExit={onExit} /></MemoryRouter>)
    await screen.findByRole('button', { name: '¡Empezar!' })
    await userEvent.setup().click(screen.getByRole('button', { name: /Salir/ }))
    expect(onExit).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog', { name: 'Pausa' })).toBeNull()
  })

  it('a review with nothing due says so and does not fail', async () => {
    renderScience({ scienceMode: 'repaso' })
    expect(await screen.findByText('Hoy no te toca repasar nada de Ciencias. ¡Vuelve mañana!')).toBeInTheDocument()
  })

  it.each(['cie-nada', 'cie-otro'])('the games of the unknown topic %s show the empty phase', async (topicId) => {
    renderScience({ scienceMode: 'juegos', topicId })
    expect(await screen.findByText('Este tema todavía no tiene juegos. ¡Vuelve pronto!')).toBeInTheDocument()
    expect(updates.calls).toHaveLength(0)
  })
})
