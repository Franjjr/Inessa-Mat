import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { newMastery, scienceReport } from '@/engine'
import type { AttemptRecord, MasteryMap, ProgressState, SessionRecord } from '@/types'
import { ScienceCard, ScienceSection } from './ScienceCard'
import type { LearningData } from './LearningCards'

const NOW = new Date()
const PROGRESS = { flags: { 'cie:agua:cuento': true, 'cie:agua:juegos': true } } as unknown as ProgressState
const empty = { flags: {} } as unknown as ProgressState

const confusion = (id: string): AttemptRecord => ({
  id, childId: 'c1', sessionId: 's1', skill: 'cie:agua:condensacion', kind: 'sci-choice', correct: false, given: 'condensación', expected: 'evaporación',
  ms: 3000, inputMode: 'touch', hintsUsed: 0, errorType: 'sci-confusion', context: {}, createdAt: new Date(NOW.getTime() - 86_400_000).toISOString(),
} as AttemptRecord)

const exam = (id: string, daysAgo: number, correct: number): SessionRecord => {
  const at = new Date(NOW.getTime() - daysAgo * 86_400_000).toISOString()
  return { id, childId: 'c1', startedAt: at, endedAt: at, minutes: 5, summary: { attempts: 10, correct, starsEarned: 1, nodesCompleted: [], subject: 'science', exam: 'cie-agua' } }
}

const mastery: MasteryMap = { 'cie:agua:evaporacion': { ...newMastery('cie:agua:evaporacion'), box: 1 }, 'cie:agua:orden': { ...newMastery('cie:agua:orden'), box: 4 } }
const report = scienceReport({
  progress: PROGRESS, mastery, attempts: [confusion('a1'), confusion('a2'), confusion('a3')], sessions: [exam('e1', 6, 9), exam('e2', 1, 7)], now: NOW,
})

describe('ScienceCard', () => {
  it('shows the steps, the last and best mark, the ideas with their level, the confusion and the advice', () => {
    render(<ScienceCard report={report} childName="Lía" />)
    const steps = screen.getByRole('list', { name: 'Pasos de El ciclo del agua' })
    expect(within(steps).getByText(/El cuento/)).toHaveTextContent('hecho')
    expect(within(steps).getByText(/El examen de prueba/)).toHaveTextContent('pendiente')
    expect(screen.getByText(/Último examen de prueba/)).toHaveTextContent('7 sobre 10')
    expect(screen.getByText(/Su mejor nota: 9/)).toBeInTheDocument()
    const ideas = screen.getByRole('list', { name: 'Ideas de El ciclo del agua' })
    expect(within(ideas).getByText('Trabajando')).toBeInTheDocument()
    expect(within(ideas).getByText('Dominado')).toBeInTheDocument()
    expect(screen.getByText('Confunde «condensación» con «evaporación» (3 veces)')).toBeInTheDocument()
    expect(screen.getByText(/Para casa:/)).toBeInTheDocument()
  })

  it('does not say «pendiente» and «no ha hecho» together: exam done with no mark saved', () => {
    const r = scienceReport({ progress: { flags: { 'cie:agua:examen': true } } as unknown as ProgressState, mastery: {}, attempts: [], sessions: [], now: NOW })
    render(<ScienceCard report={r} childName="Lía" />)
    expect(screen.getByText('Ha hecho el examen de prueba, pero su nota no está guardada en este dispositivo.')).toBeInTheDocument()
    expect(screen.queryByText(/Todavía no ha hecho el examen/)).not.toBeInTheDocument()
  })

  it('uses no jargon of the engine', () => {
    const { container } = render(<ScienceCard report={report} childName="Lía" />)
    expect(container.textContent).not.toMatch(/Leitner|escalón|caja \d/i)
  })

  it('says a topic with no activity has not started yet', () => {
    render(<ScienceCard report={scienceReport({ progress: empty, mastery: {}, attempts: [], sessions: [], now: NOW })} childName="Lía" />)
    expect(screen.getAllByText(/Lía todavía no ha empezado este tema/)).toHaveLength(2)
  })
})

describe('ScienceSection', () => {
  const data: LearningData = { mastery: {}, attempts: [], sessions: [] }
  it('is hidden when Ciencias is off and there is no Ciencias attempt', () => {
    const { container } = render(<ScienceSection childName="Lía" enabled={false} progress={empty} data={data} loadError={null} />)
    expect(container).toBeEmptyDOMElement()
  })
  it('shows when Ciencias is on, even with no data yet', () => {
    render(<ScienceSection childName="Lía" enabled progress={empty} data={data} loadError={null} />)
    expect(screen.getByRole('heading', { name: 'Ciencias' })).toBeInTheDocument()
  })
  it('shows when it is off but the child has Ciencias attempts', () => {
    render(<ScienceSection childName="Lía" enabled={false} progress={empty} data={{ ...data, attempts: [confusion('a1')] }} loadError={null} />)
    expect(screen.getByRole('heading', { name: 'Ciencias' })).toBeInTheDocument()
  })
  it('reads the exam marks from every Ciencias session, not only the week', () => {
    render(<ScienceSection childName="Lía" enabled progress={empty} data={{ ...data, scienceSessions: [exam('old', 40, 6)] }} loadError={null} />)
    expect(screen.getByText(/Último examen de prueba/)).toHaveTextContent('6 sobre 10')
  })
  it('shows the empty state when the data is read but the progress is not', () => {
    render(<ScienceSection childName="Lía" enabled progress={null} data={data} loadError={null} />)
    expect(screen.getAllByText(/Lía todavía no ha empezado este tema/)).toHaveLength(2)
  })
  it('shows the error inside the section while nothing is read', () => {
    render(<ScienceSection childName="Lía" enabled progress={empty} data={null} loadError="No se pudo" />)
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo')
  })
})
