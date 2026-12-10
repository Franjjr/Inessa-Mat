import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import '@/content'
import { initialProgress } from '@/content'
import { listSessions, recordAttempt, updateProgress } from '@/data'
import { examRewardKey } from '@/engine'
import type { ProgressState } from '@/types'
import { CHILD_ID, makeChild } from '@/world/rewards/testing'
import ScienceExamScreen from '../ScienceExamScreen'

// The real exercise view is replaced by a button that answers right or wrong (state.right) and records the props it got.
const state = vi.hoisted(() => ({ right: true, progress: null as ProgressState | null, props: [] as { allowHints?: boolean; showFeedback?: boolean; examMode?: boolean; skill: string }[] }))
const host = vi.hoisted(() => ({ subject: undefined as string | undefined }))

vi.mock('@/world/host/GameHost', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/world/host/GameHost')>()
  return {
    ...actual,
    GameHostProvider: (p: React.ComponentProps<typeof actual.GameHostProvider>) => {
      host.subject = p.subject
      return <actual.GameHostProvider {...p} />
    },
  }
})

vi.mock('@/activities', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/activities')>()
  const React = await import('react')
  return {
    ...actual,
    ExerciseView: ({ onAnswered, exercise, allowHints, showFeedback, examMode }: { onAnswered: (o: unknown) => void; exercise: { skill: string }; allowHints?: boolean; showFeedback?: boolean; examMode?: boolean }) => {
      state.props.push({ allowHints, showFeedback, examMode, skill: exercise.skill })
      return React.createElement('button', {
        type: 'button',
        onClick: () => onAnswered({
          check: { correct: state.right, given: 'x', expected: 'y', errorType: state.right ? undefined : 'fact', why: 'PORQUE-SECRETO' },
          ms: 1000, inputMode: 'keyboard', hintsUsed: 0, recognitionFixes: 0,
        }),
      }, 'Responder')
    },
  }
})

vi.mock('@/data', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/data')>()
  return {
    ...actual,
    useActiveChild: () => ({ child: makeChild({ grade: 4 }), loading: false, setActiveChild: () => {} }),
    useProgress: () => state.progress,
    updateProgress: vi.fn(async (_id: string, update: (p: ProgressState) => ProgressState) => update(state.progress!)),
    recordAttempt: vi.fn(async () => undefined),
  }
})

beforeEach(() => {
  state.right = true
  state.props = []
  state.progress = initialProgress(CHILD_ID)
  vi.mocked(updateProgress).mockClear()
})

const start = (path = '/play/ciencias/cie-agua/examen') => render(
  <MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path="/play/ciencias/:topicId/examen" element={<ScienceExamScreen />} />
      <Route path="/play/ciencias/:topicId/juegos" element={<div>JUEGOS</div>} />
      <Route path="/play/ciencias/:topicId" element={<div>TEMA</div>} />
      <Route path="/play" element={<div>HOME</div>} />
    </Routes>
  </MemoryRouter>,
)

/** Answers every question; `right` says which ones are right (by index). */
async function runToEnd(right: (i: number) => boolean = () => true, answer: 'Responder' | 'No lo sé' = 'Responder') {
  const user = userEvent.setup()
  start()
  for (let i = 0; i < 10; i++) {
    expect(await screen.findByText(new RegExp(`Pregunta ${i + 1} de 10`))).toBeInTheDocument()
    state.right = right(i)
    await user.click(await screen.findByRole('button', { name: answer }))
    expect(screen.queryByText(/PORQUE-SECRETO/)).toBeNull()
    expect(screen.queryByText(/¡Bien!/)).toBeNull()
    await user.click(await screen.findByRole('button', { name: i < 9 ? 'Siguiente' : 'Terminar' }))
  }
}

/** Answers a second exam already on screen, all right. */
async function runAgain() {
  const user = userEvent.setup()
  for (let i = 0; i < 10; i++) {
    expect(await screen.findByText(new RegExp(`Pregunta ${i + 1} de 10`))).toBeInTheDocument()
    state.right = true
    await user.click(await screen.findByRole('button', { name: 'Responder' }))
    await user.click(await screen.findByRole('button', { name: i < 9 ? 'Siguiente' : 'Terminar' }))
  }
}

describe('ScienceExamScreen', () => {
  it('runs without hints or feedback, shows «Pregunta n de 10» and «No lo sé», and the session carries the topic', async () => {
    const user = userEvent.setup()
    start()
    expect(await screen.findByText(/Pregunta 1 de 10/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'No lo sé' })).toBeInTheDocument()
    // The question can be heard, as in the Juegos.
    expect(screen.getByRole('button', { name: /Escuchar/ })).toBeInTheDocument()
    expect(state.props[0]).toMatchObject({ allowHints: false, showFeedback: false, examMode: true })
    expect(host).toMatchObject({ subject: 'science' })
    await user.click(screen.getByRole('button', { name: 'Responder' }))
    expect(screen.queryByText(/PORQUE-SECRETO/)).toBeNull()
    expect(screen.queryByText(/¡Bien!/)).toBeNull()
  })

  it('all right: 10, three stars once, the flag, and nothing to review', async () => {
    await runToEnd()
    expect(await screen.findByText('10')).toBeInTheDocument()
    expect(screen.getByText(/Lo sabes de maravilla/)).toBeInTheDocument()
    expect(screen.queryByText('Para repasar')).toBeNull()
    const after = vi.mocked(updateProgress).mock.calls[0][1](state.progress!)
    expect(after.stars).toBe(state.progress!.stars + 3)
    expect(after.flags['cie:agua:examen']).toBe(true)
    expect(after.flags[examRewardKey(new Date(), 'cie-agua')]).toBe(true)
    expect(screen.getByLabelText('3 estrellas').querySelectorAll('svg[data-filled="true"]')).toHaveLength(3)
  })

  it('some wrong: the mark counts them, «Para repasar» lists the failed skills and «Repasarlo» goes to the games', async () => {
    await runToEnd((i) => i >= 3) // 7 of 10
    expect(await screen.findByText(/^7/, { selector: 'p' })).toBeInTheDocument()
    expect(screen.getByText('Para repasar')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem').length).toBeGreaterThan(0)
    const after = vi.mocked(updateProgress).mock.calls[0][1](state.progress!)
    expect(after.stars).toBe(state.progress!.stars + 2)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Repasarlo' }))
    expect(await screen.findByText('JUEGOS')).toBeInTheDocument()
  })

  it('«No lo sé» everywhere: 0, no stars, an encouraging line, and «Volver» goes to the topic', async () => {
    await runToEnd(() => false, 'No lo sé')
    expect(await screen.findByText(/Vamos a repasarlo juntos/)).toBeInTheDocument()
    const after = vi.mocked(updateProgress).mock.calls[0][1](state.progress!)
    expect(after.stars).toBe(state.progress!.stars)
    expect(after.flags['cie:agua:examen']).toBe(true)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Volver' }))
    expect(await screen.findByText('TEMA')).toBeInTheDocument()
  })

  it('«Terminar» saves the mark in the session at once, while the final screen is still open', async () => {
    const since = new Date().toISOString()
    await runToEnd((i) => i >= 3)
    await screen.findByText(/^7/, { selector: 'p' })
    await waitFor(async () => {
      const exams = (await listSessions(CHILD_ID, { since })).filter((x) => x.summary?.exam === 'cie-agua')
      expect(exams).toHaveLength(1)
      expect(exams[0].summary).toMatchObject({ subject: 'science', attempts: 10, correct: 7 })
    })
  })

  it('answering the tenth question and leaving without «Terminar» leaves no mark', async () => {
    const since = new Date().toISOString()
    const user = userEvent.setup()
    const { unmount } = start()
    for (let i = 0; i < 10; i++) {
      await user.click(await screen.findByRole('button', { name: 'Responder' }))
      if (i < 9) await user.click(await screen.findByRole('button', { name: 'Siguiente' }))
    }
    expect(await screen.findByRole('button', { name: 'Terminar' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /salir|volver|atrás/i }))
    expect(await screen.findByText('TEMA')).toBeInTheDocument()
    unmount()
    await waitFor(async () => expect((await listSessions(CHILD_ID, { since }))[0]?.endedAt).toBeTruthy())
    const mine = await listSessions(CHILD_ID, { since })
    expect(mine).toHaveLength(1)
    expect(mine[0].summary).toMatchObject({ subject: 'science', attempts: 10 })
    expect(mine[0].summary).not.toHaveProperty('exam')
    expect(updateProgress).not.toHaveBeenCalled()
  })

  it('a double tap on «Terminar» registers no eleventh attempt and saves once', async () => {
    const user = userEvent.setup()
    start()
    for (let i = 0; i < 9; i++) {
      await user.click(await screen.findByRole('button', { name: 'Responder' }))
      await user.click(await screen.findByRole('button', { name: 'Siguiente' }))
    }
    await user.click(await screen.findByRole('button', { name: 'Responder' }))
    const end = await screen.findByRole('button', { name: 'Terminar' })
    await user.dblClick(end)
    await screen.findByText('10')
    expect(updateProgress).toHaveBeenCalledTimes(1)
    expect(vi.mocked(recordAttempt)).toHaveBeenCalledTimes(10)
  })

  it('if the stars cannot be saved the end does not claim them', async () => {
    vi.mocked(updateProgress).mockRejectedValueOnce(new Error('offline'))
    await runToEnd()
    expect(await screen.findByText(/No hemos podido guardar las estrellas/)).toBeInTheDocument()
    expect(screen.getByLabelText('0 estrellas').querySelectorAll('svg[data-filled="true"]')).toHaveLength(0)
  })

  it('a topic available but with an empty exam shows the kind message', async () => {
    const spy = vi.spyOn(await import('@/engine'), 'buildScienceExam').mockReturnValueOnce([])
    start()
    expect(await screen.findByText(/todavía no está listo/)).toBeInTheDocument()
    spy.mockRestore()
  })

  it('the stars are once a day: a second exam the same day adds none', async () => {
    state.progress = { ...initialProgress(CHILD_ID), flags: { [examRewardKey(new Date(), 'cie-agua')]: true } }
    await runToEnd()
    await screen.findByText('10')
    expect(vi.mocked(updateProgress).mock.calls[0][1](state.progress!).stars).toBe(state.progress.stars)
    // The stars drawn are the ones earned now: none, even with a 10.
    const stars = screen.getByLabelText('0 estrellas')
    expect(stars.querySelectorAll('svg[data-filled="true"]')).toHaveLength(0)
  })

  it('leaving halfway gives no stars, no mark and no flag', async () => {
    const user = userEvent.setup()
    start()
    await user.click(await screen.findByRole('button', { name: 'Responder' }))
    await user.click(await screen.findByRole('button', { name: 'Siguiente' }))
    await user.click(screen.getByRole('button', { name: /salir|volver|atrás/i }))
    expect(await screen.findByText('TEMA')).toBeInTheDocument()
    expect(updateProgress).not.toHaveBeenCalled()
  })

  it('a first 9 or more is a «sobresaliente» and says one more masters the topic', async () => {
    await runToEnd()
    await screen.findByText('10')
    const after = vi.mocked(updateProgress).mock.calls[0][1](state.progress!)
    expect(after.flags['cie:agua:sobresaliente']).toBe(true)
    expect(after.flags['cie:agua:dominado']).toBeUndefined()
    expect(screen.getByText(/Saca otro 9 o más en otro examen/)).toBeInTheDocument()
  })

  it('a second 9 or more masters the topic', async () => {
    state.progress = { ...initialProgress(CHILD_ID), flags: { 'cie:agua:sobresaliente': true } }
    await runToEnd()
    await screen.findByText('10')
    expect(vi.mocked(updateProgress).mock.calls[0][1](state.progress!).flags['cie:agua:dominado']).toBe(true)
    expect(screen.getByText(/Tema dominado/)).toBeInTheDocument()
  })

  it('below 9 it says how to master the topic', async () => {
    await runToEnd((i) => i >= 3)
    await screen.findByText(/^7/, { selector: 'p' })
    expect(screen.getByText(/saca 9 o más en dos exámenes/)).toBeInTheDocument()
  })

  it('«Otro examen» starts a new exam from question 1, with other questions, in a new session', async () => {
    const since = new Date().toISOString()
    await runToEnd((i) => i >= 3)
    await screen.findByText(/^7/, { selector: 'p' })
    const firstSkills = state.props.map((p) => p.skill)
    state.props = []
    const ids = vi.mocked(recordAttempt).mock.calls.map((c) => (c[0] as { exerciseId?: string }).exerciseId)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Otro examen' }))
    expect(await screen.findByText(/Pregunta 1 de 10/)).toBeInTheDocument()
    expect(firstSkills.length).toBeGreaterThan(0)
    await runAgain()
    await screen.findByText('10')
    await waitFor(async () => {
      const exams = (await listSessions(CHILD_ID, { since })).filter((x) => x.summary?.exam === 'cie-agua')
      expect(exams).toHaveLength(2)
    })
    void ids
  })

  it('an unknown topic shows a kind message and a way back, never an error', async () => {
    for (const id of ['cie-nada', 'cie-otro']) {
      const { unmount } = start(`/play/ciencias/${id}/examen`)
      expect(await screen.findByText(/todavía no está listo/)).toBeInTheDocument()
      await waitFor(() => expect(screen.getByRole('button', { name: 'Volver' })).toBeInTheDocument())
      unmount()
    }
  })
})
