import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { classForTopic } from '@/content/classes'
import { initialProgress } from '@/content'
import { recordAttempt, updateProgress } from '@/data'
import type { ProgressState } from '@/types'
import { CHILD_ID, makeChild } from '@/world/rewards/testing'
import ClassScreen, { classBackOf } from './ClassScreen'

const TOPIC = 'resta-3d-prestando'

// The real exercise view is replaced by a button that answers right or wrong from a script (one entry per exercise).
// The lesson is replaced by its first step text and two buttons: finish, and leave.
const state = vi.hoisted(() => ({ answers: [] as boolean[], calls: 0, grade: 3, seen: [] as string[] }))

vi.mock('@/activities', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/activities')>()
  const React = await import('react')
  return {
    ...actual,
    ExerciseView: ({ exercise, onAnswered }: { exercise: { id: string }; onAnswered: (o: unknown) => void }) => {
      if (!state.seen.includes(exercise.id)) state.seen.push(exercise.id)
      return React.createElement('button', {
        type: 'button',
        onClick: () => {
          const correct = state.answers[state.calls++] ?? true
          onAnswered({
            check: { correct, given: '0', expected: '0', errorType: correct ? undefined : 'fact' },
            ms: 1000,
            inputMode: 'keyboard',
            hintsUsed: 0,
            recognitionFixes: 0,
          })
        },
      }, 'Responder')
    },
    LessonPlayer: ({ lesson, onDone, onExit }: { lesson: { steps: { text: string }[] }; onDone: () => void; onExit: () => void }) =>
      React.createElement('div', null,
        React.createElement('p', null, lesson.steps[0].text),
        React.createElement('button', { type: 'button', onClick: onDone }, 'Terminar la lección'),
        React.createElement('button', { type: 'button', onClick: onExit }, 'Salir de la lección'),
      ),
  }
})

vi.mock('@/data', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/data')>()
  return {
    ...actual,
    useActiveChild: () => ({ child: makeChild({ grade: state.grade }), loading: false, setActiveChild: () => {} }),
    updateProgress: vi.fn(async (_id: string, update: (p: ProgressState) => ProgressState) =>
      update(initialProgress(CHILD_ID))),
    recordAttempt: vi.fn(async () => undefined),
  }
})

beforeEach(() => {
  state.answers = []
  state.calls = 0
  state.grade = 3
  state.seen = []
  vi.mocked(updateProgress).mockClear()
  vi.mocked(recordAttempt).mockClear()
})

function renderAt(topicId = TOPIC) {
  render(
    <MemoryRouter initialEntries={[`/play/clase/${topicId}`]}>
      <Routes>
        <Route path="/play/clase/:topicId" element={<ClassScreen />} />
        <Route path="/play" element={<div>HOME</div>} />
        <Route path="/play/sesion" element={<div>SESSION</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ClassScreen', () => {
  it('the lesson done marks the class and offers the session', async () => {
    const user = userEvent.setup()
    renderAt()
    await user.click(screen.getByRole('button', { name: '¡Empezar la clase!' }))
    await user.click(screen.getByRole('button', { name: 'Terminar la lección' }))
    expect(await screen.findByText('¡Clase terminada!')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Seguir con la sesión' }))
    expect(await screen.findByText('SESSION')).toBeInTheDocument()

    expect(updateProgress).toHaveBeenCalledTimes(1)
    const [id, update] = vi.mocked(updateProgress).mock.calls[0]
    expect(id).toBe(CHILD_ID)
    const flags = update(initialProgress(CHILD_ID)).flags
    expect(flags[`clase:${TOPIC}`]).toBe(true)
    // A maths class dates its topic too, so it stays today's topic after its practice (topicOfToday).
    expect(flags[`clase-hoy:${new Date().toISOString().slice(0, 10)}:${TOPIC}`]).toBe(true)
  })

  it('the intro says what «Ya lo sé» does before it is pressed', () => {
    renderAt()
    expect(screen.getByText(/Te haré 3 preguntas para comprobarlo/)).toBeInTheDocument()
  })

  it('«Ya lo sé» with all three right skips the class', async () => {
    state.answers = [true, true, true]
    const user = userEvent.setup()
    renderAt()
    await user.click(screen.getByRole('button', { name: 'Ya lo sé' }))
    await user.click(screen.getByRole('button', { name: 'Responder' }))
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    await user.click(screen.getByRole('button', { name: 'Responder' }))
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    await user.click(screen.getByRole('button', { name: 'Responder' }))
    await user.click(screen.getByRole('button', { name: 'Terminar' }))

    expect(await screen.findByText('¡Clase terminada!')).toBeInTheDocument()
    await waitFor(() => expect(recordAttempt).toHaveBeenCalledTimes(3))
    expect(updateProgress).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: 'Terminar la lección' })).not.toBeInTheDocument()
    // «Ya lo sé» sets the class flag only: the map (its lesson node, its stars, its last node) is not touched.
    const [, update] = vi.mocked(updateProgress).mock.calls[0]
    const before = initialProgress(CHILD_ID)
    const after = update(before)
    expect(after.flags[`clase:${TOPIC}`]).toBe(true)
    expect({ ...after, flags: before.flags }).toEqual(before)
  })

  it('each visit draws its own «Ya lo sé» exercises, the same ones within a visit', async () => {
    const nowSpy = vi.spyOn(Date, 'now')
    const user = userEvent.setup()
    const visitExercises = async (now: number) => {
      state.seen = []
      nowSpy.mockReturnValue(now)
      const view = render(
        <MemoryRouter initialEntries={[`/play/clase/${TOPIC}`]}>
          <Routes>
            <Route path="/play/clase/:topicId" element={<ClassScreen />} />
          </Routes>
        </MemoryRouter>,
      )
      await user.click(screen.getByRole('button', { name: 'Ya lo sé' }))
      await user.click(screen.getByRole('button', { name: 'Responder' }))
      await user.click(screen.getByRole('button', { name: 'Siguiente' }))
      await user.click(screen.getByRole('button', { name: 'Responder' }))
      view.unmount()
      return [...state.seen]
    }
    const first = await visitExercises(1_000)
    const again = await visitExercises(1_000)
    const next = await visitExercises(2_000)
    nowSpy.mockRestore()
    expect(first).toHaveLength(2)
    expect(again).toEqual(first)
    expect(next).not.toEqual(first)
  })

  it('«Ya lo sé» with one wrong starts the class from its first step', async () => {
    state.answers = [true, false]
    const user = userEvent.setup()
    renderAt()
    await user.click(screen.getByRole('button', { name: 'Ya lo sé' }))
    await user.click(screen.getByRole('button', { name: 'Responder' }))
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    await user.click(screen.getByRole('button', { name: 'Responder' }))
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))

    expect(await screen.findByText('¡Vamos a verlo juntos!')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '¡Empezar la clase!' }))
    expect(screen.getByText(classForTopic(TOPIC, 3)!.lesson.steps[0].text)).toBeInTheDocument()
    expect(recordAttempt).toHaveBeenCalledTimes(2)
    expect(updateProgress).not.toHaveBeenCalled()
  })

  it('«Ya lo sé» and then not knowing: «No lo sé» shows the solution and leads to the class', async () => {
    const user = userEvent.setup()
    renderAt()
    await user.click(screen.getByRole('button', { name: 'Ya lo sé' }))
    await user.click(screen.getByRole('button', { name: 'No lo sé' }))
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(await screen.findByText('¡Vamos a verlo juntos!')).toBeInTheDocument()
  })

  it('leaving half-way does not mark the class', async () => {
    const user = userEvent.setup()
    renderAt()
    await user.click(screen.getByRole('button', { name: '¡Empezar la clase!' }))
    await user.click(screen.getByRole('button', { name: 'Salir de la lección' }))
    expect(await screen.findByText('HOME')).toBeInTheDocument()
    expect(updateProgress).not.toHaveBeenCalled()
  })

  it('a topic without class goes back home', async () => {
    renderAt('tema-que-no-existe')
    expect(await screen.findByText('HOME')).toBeInTheDocument()
  })

  it('a 4.º child with a 3.º-only class topic id (suma-2d) goes back home', async () => {
    state.grade = 4
    renderAt('suma-2d')
    expect(await screen.findByText('HOME')).toBeInTheDocument()
  })

  it('opened from «Preparar el examen», it goes back there when finished or left', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={[{ pathname: `/play/clase/${TOPIC}`, state: { back: '/play/examen/abc' } }]}>
        <Routes>
          <Route path="/play/clase/:topicId" element={<ClassScreen />} />
          <Route path="/play/examen/:examId" element={<div>PREPARAR</div>} />
          <Route path="/play" element={<div>HOME</div>} />
        </Routes>
      </MemoryRouter>,
    )
    await user.click(screen.getByRole('button', { name: '¡Empezar la clase!' }))
    await user.click(screen.getByRole('button', { name: 'Terminar la lección' }))
    await user.click(await screen.findByRole('button', { name: 'Volver a preparar el examen' }))
    expect(await screen.findByText('PREPARAR')).toBeInTheDocument()
    // Only an exam's preparation is a way back: anything else goes home as before.
    expect(classBackOf({ back: '/play/examen/abc' })).toBe('/play/examen/abc')
    expect(classBackOf({ back: 'https://ejemplo.com' })).toBeNull()
    expect(classBackOf(null)).toBeNull()
  })
})
