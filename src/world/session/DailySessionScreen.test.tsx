import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import DailySessionScreen from './DailySessionScreen'

// The run itself is replaced by two buttons: finishing and leaving.
vi.mock('./DailySession', () => ({
  default: ({ onDone, onExit }: { onDone: () => void; onExit: () => void }) => (
    <>
      <button type="button" onClick={onDone}>Hecho</button>
      <button type="button" onClick={onExit}>Salir</button>
    </>
  ),
}))

function start(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/play/sesion" element={<DailySessionScreen />} />
        <Route path="/play/ciencias/repaso" element={<DailySessionScreen subject="science" scienceMode="repaso" />} />
        <Route path="/play/ciencias/:topicId/juegos" element={<DailySessionScreen subject="science" scienceMode="juegos" />} />
        <Route path="/play/ciencias/:topicId" element={<div>TEMA</div>} />
        <Route path="/play/ciencias" element={<div>ESTANTERIA</div>} />
        <Route path="/play" element={<div>HOME</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('DailySessionScreen: where leaving goes', () => {
  it('the Ciencias games go back to their topic, when finished and when left', async () => {
    const user = userEvent.setup()
    const { unmount } = start('/play/ciencias/cie-agua/juegos')
    await user.click(screen.getByRole('button', { name: 'Hecho' }))
    expect(await screen.findByText('TEMA')).toBeInTheDocument()
    unmount()
    start('/play/ciencias/cie-atm/juegos')
    await user.click(screen.getByRole('button', { name: 'Salir' }))
    expect(await screen.findByText('TEMA')).toBeInTheDocument()
  })

  it('the Ciencias review goes back to the shelf', async () => {
    start('/play/ciencias/repaso')
    await userEvent.setup().click(screen.getByRole('button', { name: 'Hecho' }))
    expect(await screen.findByText('ESTANTERIA')).toBeInTheDocument()
  })

  it('the daily session goes back to the child home, as before', async () => {
    start('/play/sesion')
    await userEvent.setup().click(screen.getByRole('button', { name: 'Hecho' }))
    expect(await screen.findByText('HOME')).toBeInTheDocument()
  })
})
