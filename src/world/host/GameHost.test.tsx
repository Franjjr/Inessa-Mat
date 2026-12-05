import { act, render, screen, waitFor } from '@testing-library/react'
import { useEffect } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { useActivityHost } from '@/activities'
import { ISLAND_ID } from '@/content'
import { createChild, getChild, updateChild, getMastery, listAttempts, listSessions, useActiveChild } from '@/data'
import type { ActivityHost, Exercise } from '@/types'
import { flushTimers, useLocalOnlyAuth } from '../host/testing'
import { GameHostProvider } from './GameHost'
import CompanionBuddy from './CompanionBuddy'

// The activities index also loads the lesson module, which another agent is still building. These tests only need
// the host context and stubs for the two players, so the index is replaced here.
vi.mock('@/activities', async () => {
  const host = await import('@/activities/host')
  const { createElement } = await import('react')
  return {
    ActivityHostProvider: host.ActivityHostProvider,
    useActivityHost: host.useActivityHost,
    defaultActivityHost: host.defaultActivityHost,
    ActivityRunner: ({ config }: { config: { kind: string } }) => createElement('div', { 'data-testid': 'activity' }, config.kind),
    LessonPlayer: ({ lesson }: { lesson: { id: string } }) => createElement('div', { 'data-testid': 'lesson' }, lesson.id),
  }
})

/** Makes a child the active one on this device, then unmounts the probe. */
async function activate(childId: string) {
  let set: ((id: string | null) => void) | null = null
  function Probe() {
    const { setActiveChild } = useActiveChild()
    useEffect(() => { set = setActiveChild })
    return null
  }
  const { unmount } = render(<Probe />)
  await waitFor(() => expect(set).not.toBeNull())
  set!(childId)
  await flushTimers(30)
  unmount()
}

const exercise: Exercise = { id: 'mul-6x7', kind: 'fact-mul', skill: 'mul:6x7', difficulty: 2, a: 6, b: 7, answer: 42 }

function Capture({ onHost }: { onHost: (h: ActivityHost) => void }) {
  const host = useActivityHost()
  useEffect(() => { onHost(host) }, [host, onHost])
  return null
}

describe('GameHostProvider', () => {
  useLocalOnlyAuth()

  it('persists attempts and updates mastery for the active child', async () => {
    const child = await createChild({
      nickname: 'Host Test', gender: 'f', companion: { species: 'cat', name: 'Miso', gender: 'f', colorway: 'default', equipped: [] },
    })
    await activate(child.id)

    let host: ActivityHost | null = null
    render(
      <GameHostProvider worldId="w3" nodeId="lesson-x" activity="facts">
        <Capture onHost={(h) => { host = h }} />
      </GameHostProvider>,
    )
    await waitFor(() => expect(host).not.toBeNull())

    // The child may not be loaded yet: keep reporting until the host has a child to write for.
    await waitFor(async () => {
      host!.reportAttempt({ exercise, check: { correct: true, given: '42', expected: '42' }, ms: 2100, inputMode: 'keypad', hintsUsed: 0 })
      const attempts = await listAttempts(child.id)
      expect(attempts.length).toBeGreaterThan(0)
    }, { timeout: 3000 })

    const attempts = await listAttempts(child.id)
    const latest = attempts[0]
    expect(latest.skill).toBe('mul:6x7')
    expect(latest.correct).toBe(true)
    expect(latest.context).toMatchObject({ worldId: 'w3', nodeId: 'lesson-x', activity: 'facts' })

    const mastery = await getMastery(child.id)
    expect(mastery['mul:6x7']).toBeDefined()
    expect(mastery['mul:6x7'].correct).toBeGreaterThan(0)
    expect(mastery['mul:6x7'].attempts).toBeGreaterThan(0)
  })

  it('a non-graded retry is saved with its retries but does not change mastery', async () => {
    const child = await createChild({
      nickname: 'Retry Test', gender: 'f', companion: { species: 'cat', name: 'Nube', gender: 'f', colorway: 'default', equipped: [] },
    })
    await activate(child.id)

    let host: ActivityHost | null = null
    render(
      <GameHostProvider worldId="w3" nodeId="lesson-x" activity="lesson">
        <Capture onHost={(h) => { host = h }} />
      </GameHostProvider>,
    )
    await waitFor(() => expect(host).not.toBeNull())
    // The host writes for the child once its play session is open: wait for that row, then report once.
    await waitFor(async () => expect((await listSessions(child.id)).length).toBe(1), { timeout: 3000 })
    const wrong = { correct: false, given: '48', expected: '42' }
    host!.reportAttempt({ exercise, check: wrong, ms: 2000, inputMode: 'keypad', hintsUsed: 0 })
    await waitFor(async () => expect((await listAttempts(child.id)).length).toBe(1), { timeout: 3000 })
    const before = await getMastery(child.id)
    host!.reportAttempt({ exercise, check: { correct: true, given: '42', expected: '42' }, ms: 1500, inputMode: 'keypad', hintsUsed: 0, retries: 1, solvedOnRetry: true, graded: false })

    await waitFor(async () => {
      const latest = (await listAttempts(child.id))[0]
      expect(latest.retries).toBe(1)
      expect(latest.solvedOnRetry).toBe(true)
      expect(latest.graded).toBe(false)
    })
    const after = await getMastery(child.id)
    expect(after['mul:6x7'].attempts).toBe(before['mul:6x7'].attempts)
    expect(after['mul:6x7'].correct).toBe(before['mul:6x7'].correct)
  })

  it('shows the companion reaction in the buddy when the activity reacts', async () => {
    const child = await createChild({
      nickname: 'Buddy Test', gender: 'm', companion: { species: 'dog', name: 'Toby', gender: 'm', colorway: 'mint', equipped: [] },
    })
    await activate(child.id)

    let host: ActivityHost | null = null
    render(
      <GameHostProvider>
        <Capture onHost={(h) => { host = h }} />
        <CompanionBuddy />
      </GameHostProvider>,
    )
    await waitFor(() => expect(host).not.toBeNull())
    // The child loads asynchronously, so let it arrive before the reaction (a phrase needs a child).
    await flushTimers(150)
    act(() => { host!.react('correct') })
    const bubble = await screen.findByRole('status')
    expect(bubble.textContent?.length ?? 0).toBeGreaterThan(0)
  })

  it('keeps a single speech bubble when reactions follow each other', async () => {
    const child = await createChild({
      nickname: 'Bubble Test', gender: 'f', companion: { species: 'cat', name: 'Luna', gender: 'f', colorway: 'default', equipped: [] },
    })
    await activate(child.id)

    let host: ActivityHost | null = null
    render(
      <GameHostProvider>
        <Capture onHost={(h) => { host = h }} />
        <CompanionBuddy />
      </GameHostProvider>,
    )
    await waitFor(() => expect(host).not.toBeNull())
    await flushTimers(150)
    for (let i = 0; i < 6; i++) act(() => { host!.react(i % 2 ? 'correct' : 'encourage') })
    await screen.findByRole('status')
    // Regression: the bubble and the figures shared a React key, which left orphaned bubbles stacked on screen.
    expect(screen.getAllByRole('status')).toHaveLength(1)
  })

  it('marks a session on the Isla de Inglés as English (its minutes are not maths)', async () => {
    const child = await createChild({
      nickname: 'Island Test', gender: 'f', companion: { species: 'cat', name: 'Kiwi', gender: 'f', colorway: 'default', equipped: [] },
    })
    await activate(child.id)
    const { unmount } = render(
      <GameHostProvider worldId={ISLAND_ID} nodeId="stop-1" activity="lesson">
        <span />
      </GameHostProvider>,
    )
    await waitFor(async () => expect((await listSessions(child.id)).length).toBe(1), { timeout: 3000 })
    expect((await listSessions(child.id))[0].summary?.subject).toBe('english')
    unmount()
    await waitFor(async () => expect((await listSessions(child.id))[0].endedAt).toBeTruthy())
    expect((await listSessions(child.id))[0].summary?.subject).toBe('english')
  })

  it('una sesión de Ciencias lleva su asignatura, y saveExam guarda el tema del examen al momento (sin desmontar)', async () => {
    const child = await createChild({
      nickname: 'Science Test', gender: 'f', companion: { species: 'cat', name: 'Kiwi', gender: 'f', colorway: 'default', equipped: [] },
    })
    await activate(child.id)
    let host: ActivityHost | null = null
    const { unmount } = render(
      <GameHostProvider activity="examen-ciencias" subject="science">
        <Capture onHost={(h) => { host = h }} />
      </GameHostProvider>,
    )
    await waitFor(async () => expect((await listSessions(child.id)).length).toBe(1), { timeout: 3000 })
    await waitFor(() => expect(host).not.toBeNull())
    const sci: Exercise = { id: 'q', kind: 'sci-choice', skill: 'cie:agua:ideas', difficulty: 2, topic: 'agua', rung: 2, why: 'w', question: '¿?', options: ['a', 'b'], answer: 0 }
    act(() => {
      host!.reportAttempt({ exercise: sci, check: { correct: true, given: 'a', expected: 'a' }, ms: 900, inputMode: 'tap', hintsUsed: 0 })
      host!.reportAttempt({ exercise: sci, check: { correct: false, given: 'b', expected: 'a' }, ms: 900, inputMode: 'tap', hintsUsed: 0 })
    })
    await act(async () => { await host!.saveExam!('cie-agua') })
    // Written before the screen goes: closing the app on the mark keeps it.
    const saved = (await listSessions(child.id))[0]
    expect(saved.endedAt).toBeFalsy()
    expect(saved.summary).toMatchObject({ subject: 'science', exam: 'cie-agua', attempts: 2, correct: 1 })
    unmount()
    // Ending the session does not take the exam away.
    await waitFor(async () => expect((await listSessions(child.id))[0].endedAt).toBeTruthy())
    expect((await listSessions(child.id))[0].summary).toMatchObject({ subject: 'science', exam: 'cie-agua', attempts: 2, correct: 1 })
  })

  it('una sesión de Ciencias sin saveExam no lleva examen en el resumen', async () => {
    const child = await createChild({
      nickname: 'Science Play', gender: 'f', companion: { species: 'cat', name: 'Kiwi', gender: 'f', colorway: 'default', equipped: [] },
    })
    await activate(child.id)
    const { unmount } = render(
      <GameHostProvider activity="examen-ciencias" subject="science">
        <span />
      </GameHostProvider>,
    )
    await waitFor(async () => expect((await listSessions(child.id)).length).toBe(1), { timeout: 3000 })
    unmount()
    await waitFor(async () => expect((await listSessions(child.id))[0].endedAt).toBeTruthy())
    const summary = (await listSessions(child.id))[0].summary
    expect(summary).toMatchObject({ subject: 'science' })
    expect(summary).not.toHaveProperty('exam')
  })

  it('a mission run marks its attempts and its session with the mission id', async () => {
    const child = await createChild({
      nickname: 'Mission Test', gender: 'm', companion: { species: 'dog', name: 'Rex', gender: 'm', colorway: 'default', equipped: [] },
    })
    await activate(child.id)
    let host: ActivityHost | null = null
    const { unmount } = render(
      <GameHostProvider activity="mission" assignmentId="as-7">
        <Capture onHost={(h) => { host = h }} />
      </GameHostProvider>,
    )
    await waitFor(async () => expect((await listSessions(child.id)).length).toBe(1), { timeout: 3000 })
    await waitFor(() => expect(host).not.toBeNull())
    host!.reportAttempt({ exercise, check: { correct: true, given: '42', expected: '42' }, ms: 2000, inputMode: 'keypad', hintsUsed: 0 })
    await waitFor(async () => expect((await listAttempts(child.id)).length).toBe(1), { timeout: 3000 })
    expect((await listAttempts(child.id))[0].context).toMatchObject({ activity: 'mission', assignmentId: 'as-7' })
    unmount()
    await waitFor(async () => expect((await listSessions(child.id))[0].endedAt).toBeTruthy())
    const session = (await listSessions(child.id))[0]
    expect(session.summary).toMatchObject({ assignmentId: 'as-7', attempts: 1, correct: 1 })
    expect(session.summary?.subject).toBeUndefined()
  })

  it('a lesson cannot change the school methods: setPreference ignores subMethod and divMethod', async () => {
    const child = await createChild({
      nickname: 'Method Test', gender: 'f', companion: { species: 'cat', name: 'Nube', gender: 'f', colorway: 'default', equipped: [] },
    })
    await activate(child.id)
    let host: ActivityHost | null = null
    render(
      <GameHostProvider worldId="w4" nodeId="lesson-sub-methods" activity="lesson">
        <Capture onHost={(h) => { host = h }} />
      </GameHostProvider>,
    )
    await waitFor(() => expect(host).not.toBeNull())
    // The table trick is still the child's own pick: it proves the host writes for this child.
    await waitFor(async () => {
      host!.setPreference!('subMethod', 'line')
      host!.setPreference!('divMethod', 'climb')
      host!.setPreference!('tableMethod', 'double')
      expect((await getChild(child.id))?.settings.tableMethod).toBe('double')
    }, { timeout: 3000 })
    await flushTimers(30)
    const saved = (await getChild(child.id))!.settings
    expect(saved.subMethod).toBe('borrow')
    expect(saved.divMethod).toBe('galera')
  })

  it('host.prefs never hands out a retired method: an old «line» reaches the hints and views as borrow', async () => {
    const child = await createChild({
      nickname: 'Old Method', gender: 'f', companion: { species: 'cat', name: 'Nube', gender: 'f', colorway: 'default', equipped: [] },
    })
    const cur = (await getChild(child.id))!
    // An old profile, as saved before the school methods: the lesson stored «saltos». The short galera is not a default,
    // so seeing it proves the host read this child's settings.
    await updateChild(child.id, { settings: { ...cur.settings, subMethod: 'line', divMethod: 'galera-short' } })
    await activate(child.id)
    let host: ActivityHost | null = null
    render(
      <GameHostProvider worldId="w4" nodeId="lesson-sub-methods" activity="lesson">
        <Capture onHost={(h) => { host = h }} />
      </GameHostProvider>,
    )
    await waitFor(() => expect(host?.prefs.divMethod).toBe('galera-short'), { timeout: 3000 })
    expect(host!.prefs.subMethod).toBe('borrow')
  })
})
