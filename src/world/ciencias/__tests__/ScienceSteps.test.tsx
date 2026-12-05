import type { ReactElement } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import '@/content'
import { initialProgress } from '@/content'
import type { ProgressState } from '@/types'
import { CHILD_ID, makeChild } from '@/world/rewards/testing'
import ScienceExplainScreen from '../ScienceExplainScreen'
import ScienceStoryScreen from '../ScienceStoryScreen'
import { ScienceStepGuard } from '../shared'

const state = vi.hoisted(() => ({ flags: {} as Record<string, boolean>, saved: [] as Record<string, boolean>[] }))

vi.mock('@/data', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/data')>()
  return {
    ...actual,
    useActiveChild: () => ({ child: makeChild({ grade: 3 }), loading: false, setActiveChild: () => {} }),
    useProgress: () => ({ ...initialProgress(CHILD_ID), flags: state.flags }),
    updateProgress: vi.fn(async (_id: string, fn: (p: ProgressState) => ProgressState) => {
      state.saved.push(fn({ ...initialProgress(CHILD_ID), flags: {} }).flags ?? {})
    }),
  }
})

// The player is replaced by buttons: «Terminar» ends the story, «Saltar» skips it.
vi.mock('@/world/story/StoryPlayer', () => ({
  default: ({ story, onDone, onSkip }: { story: { id: string }; onDone: () => void; onSkip?: () => void }) => (
    <div>
      <p>historia {story.id}</p>
      <button type="button" onClick={onDone}>Terminar</button>
      <button type="button" onClick={onSkip ?? onDone}>Saltar</button>
    </div>
  ),
}))

function Where() { return <p data-testid="where">{useLocation().pathname}</p> }
const Page = ({ name }: { name: string }) => <p>pantalla {name}</p>

function renderAt(path: string) {
  const guarded = (step: 'cuento' | 'juegos' | 'contado' | 'examen', el: ReactElement) => <ScienceStepGuard step={step}>{el}</ScienceStepGuard>
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/play/ciencias/:topicId/cuento" element={guarded('cuento', <ScienceStoryScreen />)} />
        <Route path="/play/ciencias/:topicId/cuentalo" element={guarded('contado', <ScienceExplainScreen />)} />
        <Route path="/play/ciencias/:topicId/juegos" element={guarded('juegos', <Page name="juegos" />)} />
        <Route path="/play/ciencias/:topicId/examen" element={guarded('examen', <Page name="examen" />)} />
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => { state.flags = {}; state.saved = [] })

describe('guardia de los pasos', () => {
  it.each([['cuentalo', 'cuento'], ['juegos', 'cuento'], ['examen', 'juegos']])('/%s sin %s hecho vuelve al tema', (route) => {
    renderAt(`/play/ciencias/cie-agua/${route}`)
    expect(screen.getByTestId('where')).toHaveTextContent('/play/ciencias/cie-agua')
    expect(screen.getByTestId('where').textContent).not.toMatch(/\/(cuentalo|juegos|examen)$/)
  })

  it('con la bandera previa, entra', () => {
    state.flags = { 'cie:agua:cuento': true }
    renderAt('/play/ciencias/cie-agua/juegos')
    expect(screen.getByText('pantalla juegos')).toBeInTheDocument()
    renderAt('/play/ciencias/cie-agua/cuentalo')
    expect(screen.getByText(/Cuéntale a/)).toBeInTheDocument()
  })

  it('el examen se abre con los juegos hechos', () => {
    state.flags = { 'cie:agua:cuento': true, 'cie:agua:juegos': true }
    renderAt('/play/ciencias/cie-agua/examen')
    expect(screen.getByText('pantalla examen')).toBeInTheDocument()
  })

  it('un tema pendiente o desconocido lleva a la estantería', () => {
    renderAt('/play/ciencias/cie-atm/cuento')
    expect(screen.getByTestId('where')).toHaveTextContent(/^\/play\/ciencias$/)
    renderAt('/play/ciencias/otro/juegos')
    expect(screen.getAllByTestId('where')[1]).toHaveTextContent(/^\/play\/ciencias$/)
  })
})

describe('cuento: saltar no lo marca', () => {
  it('terminarlo pone la bandera y vuelve al tema', async () => {
    renderAt('/play/ciencias/cie-agua/cuento')
    await userEvent.click(screen.getByRole('button', { name: 'Terminar' }))
    await waitFor(() => expect(screen.getByTestId('where')).toHaveTextContent(/^\/play\/ciencias\/cie-agua$/))
    expect(state.saved).toEqual([{ 'cie:agua:cuento': true }])
  })

  it('saltarlo vuelve al tema sin poner ninguna bandera', async () => {
    renderAt('/play/ciencias/cie-agua/cuento')
    await userEvent.click(screen.getByRole('button', { name: 'Saltar' }))
    await waitFor(() => expect(screen.getByTestId('where')).toHaveTextContent(/^\/play\/ciencias\/cie-agua$/))
    expect(state.saved).toEqual([])
  })
})

describe('Cuéntalo', () => {
  beforeEach(() => { state.flags = { 'cie:agua:cuento': true } })

  it('muestra el dibujo mudo y el texto con el nombre del compañero', () => {
    renderAt('/play/ciencias/cie-agua/cuentalo')
    expect(screen.getByText('Cuéntale a Bigotes el viaje de Gotita con tus palabras.')).toBeInTheDocument()
    expect(document.body.textContent).not.toContain('{pet}')
    // The drawing has no names on it.
    for (const name of ['Evaporación', 'Condensación', 'Precipitación', 'Recogida']) expect(screen.queryByText(name)).toBeNull()
    expect(screen.getByRole('button', { name: 'Ya se lo he contado' })).toBeInTheDocument()
  })

  it('«Ya se lo he contado» abre la explicación; al terminarla pone la bandera y vuelve al tema', async () => {
    renderAt('/play/ciencias/cie-agua/cuentalo')
    await userEvent.click(screen.getByRole('button', { name: 'Ya se lo he contado' }))
    expect(screen.getByText(/historia cie-agua-/)).toBeInTheDocument()
    expect(state.saved).toEqual([])
    await userEvent.click(screen.getByRole('button', { name: 'Terminar' }))
    await waitFor(() => expect(screen.getByTestId('where')).toHaveTextContent(/^\/play\/ciencias\/cie-agua$/))
    expect(state.saved).toEqual([{ 'cie:agua:contado': true }])
  })

  it('saltar la explicación no pone la bandera', async () => {
    renderAt('/play/ciencias/cie-agua/cuentalo')
    await userEvent.click(screen.getByRole('button', { name: 'Ya se lo he contado' }))
    await userEvent.click(screen.getByRole('button', { name: 'Saltar' }))
    await waitFor(() => expect(screen.getByTestId('where')).toHaveTextContent(/^\/play\/ciencias\/cie-agua$/))
    expect(state.saved).toEqual([])
  })
})
