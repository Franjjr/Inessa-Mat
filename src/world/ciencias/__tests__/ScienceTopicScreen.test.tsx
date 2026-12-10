import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import '@/content'
import { initialProgress } from '@/content'
import { CHILD_ID, makeChild } from '@/world/rewards/testing'
import ScienceShelfScreen from '../ScienceShelfScreen'
import ScienceTopicScreen from '../ScienceTopicScreen'

const state = vi.hoisted(() => ({ flags: {} as Record<string, boolean> }))

vi.mock('@/data', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/data')>()
  return {
    ...actual,
    useActiveChild: () => ({ child: makeChild({ grade: 3 }), loading: false, setActiveChild: () => {} }),
    useProgress: () => ({ ...initialProgress(CHILD_ID), flags: state.flags }),
  }
})

function Where() { return <p data-testid="where">{useLocation().pathname}</p> }
function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/play/ciencias" element={<ScienceShelfScreen />} />
        <Route path="/play/ciencias/:topicId" element={<ScienceTopicScreen />} />
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ScienceTopicScreen', () => {
  it('sin nada hecho: el cuento y el examen abiertos; los juegos y el cuéntalo cerrados, con su porqué', async () => {
    state.flags = {}
    renderAt('/play/ciencias/cie-agua')
    const [cuento, juegos, contado, examen] = ['cuento', 'juegos', 'contado', 'examen'].map((s) => document.querySelector(`[data-step="${s}"]`) as HTMLButtonElement)
    expect(cuento).toBeEnabled()
    expect(examen).toBeEnabled()
    for (const b of [juegos, contado]) expect(b).toBeDisabled()
    expect(juegos).toHaveTextContent('Primero, el cuento')
    expect(screen.getByText(/saca 9 o más en dos exámenes/)).toBeInTheDocument()
    await userEvent.click(cuento)
    expect(screen.getByTestId('where')).toHaveTextContent('/play/ciencias/cie-agua/cuento')
  })

  it('un paso hecho lleva ✓ y se puede repetir; el examen se abre tras los juegos', async () => {
    state.flags = { 'cie:agua:cuento': true, 'cie:agua:juegos': true }
    renderAt('/play/ciencias/cie-agua')
    const cuento = document.querySelector('[data-step="cuento"]') as HTMLButtonElement
    expect(cuento).toHaveTextContent('✓')
    expect(cuento).toBeEnabled()
    expect(document.querySelector('[data-step="examen"]')).toBeEnabled()
    await userEvent.click(document.querySelector('[data-step="contado"]') as HTMLButtonElement)
    expect(screen.getByTestId('where')).toHaveTextContent('/play/ciencias/cie-agua/cuentalo')
  })

  it('el examen hecho se puede repetir, y con dos sobresalientes el tema sale dominado', () => {
    state.flags = { 'cie:agua:examen': true, 'cie:agua:sobresaliente': true, 'cie:agua:dominado': true }
    renderAt('/play/ciencias/cie-agua')
    expect(document.querySelector('[data-step="examen"]')).toBeEnabled()
    expect(screen.getByText(/Tema dominado/)).toBeInTheDocument()
  })

  it('un tema desconocido dice que aún no está listo', () => {
    renderAt('/play/ciencias/cie-nada')
    expect(screen.getByText('Este tema todavía no está listo.')).toBeInTheDocument()
  })
})

describe('ScienceShelfScreen', () => {
  it('muestra los dos temas, el ciclo del agua y la atmósfera, cada uno con sus pasos hechos', async () => {
    state.flags = { 'cie:agua:cuento': true }
    renderAt('/play/ciencias')
    expect(screen.getByRole('button', { name: /El ciclo del agua/ })).toHaveTextContent('1 de 4 pasos')
    expect(screen.getByRole('button', { name: /Las capas de la atmósfera/ })).toHaveTextContent('0 de 4 pasos')
    await userEvent.click(screen.getByRole('button', { name: /El ciclo del agua/ }))
  })
})
