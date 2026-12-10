import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import '@/content'
import { initialProgress } from '@/content'
import { createRng, generate } from '@/engine'
import { updateProgress } from '@/data'
import type { ChildProfile, ProgressState, SchoolExam } from '@/types'
import { CHILD_ID, makeChild } from '@/world/rewards/testing'
import ChildHomeScreen from '@/world/home/ChildHomeScreen'
import ExamMockScreen, { mistakeLines } from '../ExamMockScreen'
import ExamPrepScreen from '../ExamPrepScreen'
import ExamPracticeScreen from '../ExamPracticeScreen'
import { dayKey, practiceFlag } from '../logic'

// The real exercise views are replaced by a button that answers right or wrong (state.right) and records the props it got.
const state = vi.hoisted(() => ({
  right: true as boolean | ((i: number) => boolean),
  answered: 0,
  progress: null as ProgressState | null,
  child: null as ChildProfile | null,
  props: [] as { allowHints?: boolean; showFeedback?: boolean; kind: string; skill: string }[],
}))

vi.mock('@/activities', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/activities')>()
  const React = await import('react')
  return {
    ...actual,
    ExerciseView: ({ onAnswered, exercise, allowHints, showFeedback }: { onAnswered: (o: unknown) => void; exercise: { kind: string; skill: string }; allowHints?: boolean; showFeedback?: boolean }) => {
      state.props.push({ allowHints, showFeedback, kind: exercise.kind, skill: exercise.skill })
      return React.createElement('button', {
        type: 'button',
        onClick: () => {
          const right = typeof state.right === 'function' ? state.right(state.answered) : state.right
          state.answered++
          onAnswered({ check: { correct: right, given: '41', expected: '42', errorType: right ? undefined : 'fact' }, ms: 1000, inputMode: 'keyboard', hintsUsed: 0, recognitionFixes: 0 })
        },
      }, 'Responder')
    },
  }
})

vi.mock('@/data', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/data')>()
  return {
    ...actual,
    useActiveChild: () => ({ child: state.child, loading: false, setActiveChild: () => {} }),
    useProgress: () => state.progress,
    useMastery: () => ({}),
    useSyncStatus: () => ({ state: 'idle' }),
    listAssignmentsForChild: async () => [],
    updateProgress: vi.fn(async (_id: string, update: (p: ProgressState) => ProgressState) => {
      state.progress = update(state.progress!)
      return state.progress
    }),
    recordAttempt: vi.fn(async () => undefined),
  }
})

const inDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return dayKey(d) }
const tablas = (): SchoolExam => ({ id: 'tablas', subject: 'math', date: inDays(5), topicIds: ['tabla-6', 'tabla-7'] })
const lengua = (): SchoolExam => ({ id: 'lengua', subject: 'language', date: inDays(6), topicIds: ['lng-c-qu', 'lng-signos', 'lng-sustantivo', 'lng-adjetivo'] })

function Where() {
  const loc = useLocation()
  return <div data-testid="where">{loc.pathname}{(loc.state as { back?: string } | null)?.back ? ` back=${(loc.state as { back: string }).back}` : ''}</div>
}

const start = (path: string) => render(
  <MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path="/play" element={<ChildHomeScreen />} />
      <Route path="/play/examen/:examId" element={<ExamPrepScreen />} />
      <Route path="/play/examen/:examId/prueba" element={<ExamMockScreen />} />
      <Route path="/play/examen/:examId/practicar/:topicId" element={<ExamPracticeScreen />} />
      <Route path="*" element={<Where />} />
    </Routes>
  </MemoryRouter>,
)

beforeEach(() => {
  state.right = true
  state.answered = 0
  state.props = []
  state.progress = { ...initialProgress(CHILD_ID), flags: { placement: true } }
  state.child = makeChild({ grade: 3, settings: { ...makeChild().settings, subjects: ['math', 'language'], exams: [tablas(), lengua()] } })
  vi.mocked(updateProgress).mockClear()
})

async function runExam(user: ReturnType<typeof userEvent.setup>, total: number) {
  for (let i = 0; i < total; i++) {
    expect(await screen.findByText(new RegExp(`Pregunta ${i + 1} de ${total}`))).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Responder' }))
    await user.click(screen.getByRole('button', { name: i + 1 < total ? 'Siguiente' : 'Terminar' }))
  }
}

describe('inicio de la niña', () => {
  it('el examen más cercano sale arriba y lleva a prepararlo', async () => {
    const user = userEvent.setup()
    start('/play')
    const bar = await screen.findByRole('button', { name: /Examen de Matemáticas el \S+ · quedan 5 días\s*Preparar ›/ })
    await user.click(bar)
    expect(await screen.findByRole('heading', { name: 'Preparar el examen' })).toBeInTheDocument()
  })

  it('con dos exámenes seguidos (tablas el martes, Lengua el miércoles) se ven los dos, el más cercano primero', async () => {
    const user = userEvent.setup()
    start('/play')
    const bars = await screen.findAllByRole('button', { name: /Preparar ›/ })
    expect(bars.map((b) => /Examen de (\S+)/.exec(b.textContent ?? '')?.[1])).toEqual(['Matemáticas', 'Lengua'])
    await user.click(bars[1])
    expect(await screen.findByText('Examen de Lengua')).toBeInTheDocument()
  })

  it('sin exámenes (un perfil antiguo), no hay aviso', () => {
    state.child = makeChild({ grade: 3 })
    start('/play')
    expect(screen.queryByText(/Preparar ›/)).toBeNull()
  })

  it('un examen de ayer ya no se ve', () => {
    state.child = makeChild({ grade: 3, settings: { ...makeChild().settings, exams: [{ ...tablas(), date: inDays(-1) }] } })
    start('/play')
    expect(screen.queryByText(/Preparar ›/)).toBeNull()
  })
})

describe('preparar el examen', () => {
  it('cada tema con «Aprender» (si tiene clase) y «Practicar», y su marca al practicarlo bien', async () => {
    state.progress = { ...state.progress!, flags: { ...state.progress!.flags, [practiceFlag('lengua', 'lng-c-qu')]: true } }
    const user = userEvent.setup()
    start('/play/examen/lengua')
    const list = await screen.findByRole('list', { name: 'Temas del examen' })
    const items = within(list).getAllByRole('listitem')
    expect(items).toHaveLength(4)
    expect(items.every((li) => within(li).queryByRole('button', { name: 'Practicar' }))).toBe(true)
    expect(within(items[0]).getByText('✓ Practicado')).toBeInTheDocument()
    expect(within(items[1]).queryByText('✓ Practicado')).toBeNull()
    expect(screen.getByRole('button', { name: 'Volver' })).toBeInTheDocument()
    // Los cuatro temas tienen clase en Lengua de 3.º: «Aprender» la abre y le dice adónde volver.
    expect(items.every((li) => within(li).queryByRole('button', { name: 'Aprender' }))).toBe(true)
    await user.click(within(items[1]).getByRole('button', { name: 'Aprender' }))
    expect(screen.getByTestId('where').textContent).toBe('/play/clase/lng-signos back=/play/examen/lengua')
  })

  it('un examen borrado o pasado: un mensaje y el camino de vuelta', async () => {
    start('/play/examen/no-existe')
    expect(await screen.findByText('Este examen ya no está en la lista.')).toBeInTheDocument()
  })

  it('«Practicar» da diez ejercicios del tema, con pistas, y con 8 bien a la primera pone la marca', async () => {
    const user = userEvent.setup()
    start('/play/examen/lengua/practicar/lng-signos')
    for (let i = 0; i < 10; i++) {
      expect(await screen.findByText(`Ejercicio ${i + 1} de 10`)).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Responder' }))
      await user.click(await screen.findByRole('button', { name: i < 9 ? 'Siguiente' : 'Ver mi resultado' }))
    }
    expect(await screen.findByText(/¡Tema practicado/)).toBeInTheDocument()
    expect(state.props.every((p) => p.skill.startsWith('lng:orto:signos') || p.skill.startsWith('lng:'))).toBe(true)
    expect(state.progress!.flags[practiceFlag('lengua', 'lng-signos')]).toBe(true)
  })
})

describe('examen de prueba', () => {
  it('de tablas: 20 multiplicaciones sin pistas; la nota, los fallos con su respuesta y «Otro examen»', async () => {
    state.right = (i) => i !== 3 // one mistake
    const user = userEvent.setup()
    start('/play/examen/tablas/prueba')
    await runExam(user, 20)
    expect(state.props.slice(0, 20).every((p) => p.kind === 'fact-mul' && p.allowHints === false && p.showFeedback === false)).toBe(true)
    expect(await screen.findByLabelText('Nota: 9,5 sobre 10')).toBeInTheDocument()
    const fails = screen.getByRole('list', { name: 'Fallos' })
    expect(within(fails).getAllByRole('listitem')).toHaveLength(1)
    expect(within(fails).getByRole('listitem').textContent).toMatch(/¿Cuánto es \d+ × \d+\? Pusiste 41\. Es \d+ × \d+ = \d+\./)
    expect(screen.getByText(/¡Primer sobresaliente!/)).toBeInTheDocument()

    // Another exam: a new round, and a second 9 or more makes her ready.
    state.right = true
    state.answered = 0
    await user.click(screen.getByRole('button', { name: 'Otro examen' }))
    await runExam(user, 20)
    expect(await screen.findByLabelText('Nota: 10 sobre 10')).toBeInTheDocument()
    expect(screen.getByText(/¡Preparada para el examen!/)).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Fallos' })).toBeNull()
    expect(state.progress!.flags['cole:tablas:preparado']).toBe(true)
  })

  it('para un niño, «¡Preparado para el examen!»', async () => {
    state.child = { ...state.child!, gender: 'm' }
    state.progress = { ...state.progress!, flags: { ...state.progress!.flags, 'cole:tablas:sobresaliente': true } }
    const user = userEvent.setup()
    start('/play/examen/tablas/prueba')
    await runExam(user, 20)
    expect(await screen.findByText(/¡Preparado para el examen!/)).toBeInTheDocument()
  })

  it('de Lengua: 10-12 preguntas de los temas; «No lo sé» cuenta como fallo', async () => {
    const user = userEvent.setup()
    start('/play/examen/lengua/prueba')
    const chip = await screen.findByText(/Pregunta 1 de (\d+)/)
    const total = Number(/de (\d+)/.exec(chip.textContent ?? '')![1])
    expect(total).toBeGreaterThanOrEqual(10)
    expect(total).toBeLessThanOrEqual(12)
    for (let i = 0; i < total; i++) {
      expect(await screen.findByText(new RegExp(`Pregunta ${i + 1} de ${total}`))).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'No lo sé' }))
      await user.click(screen.getByRole('button', { name: i + 1 < total ? 'Siguiente' : 'Terminar' }))
    }
    expect(await screen.findByLabelText('Nota: 0 sobre 10')).toBeInTheDocument()
    const fails = within(screen.getByRole('list', { name: 'Fallos' })).getAllByRole('listitem')
    expect(fails).toHaveLength(total)
    expect(fails.every((li) => /Es .+\./.test(li.textContent ?? '') && !/Pusiste/.test(li.textContent ?? ''))).toBe(true)
    expect(state.props.every((p) => p.skill.startsWith('lng:'))).toBe(true)
  })

  it('los fallos de «la letra que falta» y de clasificar dicen la palabra, porque la tarjeta ya no está', () => {
    const [gap] = generate({ skills: ['lng:orto:z-c'], kinds: ['lng-missing-letter'] }, 1, { rng: createRng(4) })
    const [noun] = generate({ skills: ['lng:gram:sustantivo:abstracto'], kinds: ['lng-classify'] }, 1, { rng: createRng(4) })
    if (gap.kind !== 'lng-missing-letter' || noun.kind !== 'lng-classify') throw new Error('kinds')
    const [a, b] = mistakeLines([gap, noun], [{ correct: false, given: 'x', dontKnow: false }, { correct: false, given: 'No lo sé', dontKnow: true }])
    expect(a).toEqual({ question: `Completa la palabra «${gap.shown}».`, given: 'x', answer: gap.word })
    expect(b.question).toBe(`«${noun.word}»: ¿Es un sustantivo concreto o abstracto?`)
    expect(b.given).toBeNull()
    expect(['concreto', 'abstracto']).toContain(b.answer)
  })
})
