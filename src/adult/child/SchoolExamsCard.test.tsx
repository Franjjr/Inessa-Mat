/* «Exámenes del cole» in the adult area: adding an exam (subject, day, topics by block with checkboxes), deleting it, the past
   ones hidden, and the exams de prueba done with their marks. */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import '@/content'
import { initialProgress } from '@/content'
import { listSessions, updateChild } from '@/data'
import type { ChildProfile, SchoolExam } from '@/types'
import { DEFAULT_CHILD_SETTINGS } from '@/types'
import { dayKey } from '@/world/examen/logic'
import { SchoolExamsCard } from './SchoolExamsCard'

vi.mock('@/data', () => ({ updateChild: vi.fn(async () => undefined), listSessions: vi.fn(async () => []) }))

const inDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return dayKey(d) }

const child = (exams?: SchoolExam[]): ChildProfile => ({
  id: 'child-exams', orgId: null, nickname: 'Lía', gender: 'f', grade: 3,
  companion: { species: 'cat', name: 'Luna', gender: 'f', colorway: 'default', equipped: [] },
  settings: { ...DEFAULT_CHILD_SETTINGS, subjects: ['math', 'language'], ...(exams ? { exams } : {}) },
  createdAt: '2026-10-01T10:00:00.000Z', updatedAt: '2026-10-01T10:00:00.000Z',
})

beforeEach(() => {
  vi.mocked(updateChild).mockClear()
  vi.mocked(listSessions).mockResolvedValue([])
})

describe('SchoolExamsCard', () => {
  it('un perfil antiguo, sin el campo: ningún examen', () => {
    render(<SchoolExamsCard child={child()} />)
    expect(screen.getByText('No hay ningún examen apuntado.')).toBeInTheDocument()
  })

  it('añade un examen de Lengua con sus temas, agrupados por bloque', async () => {
    render(<SchoolExamsCard child={child()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Añadir un examen' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Lengua' }))
    const ortografia = screen.getByRole('group', { name: 'Ortografía' })
    fireEvent.click(within(ortografia).getByRole('checkbox', { name: /c y qu/ }))
    fireEvent.click(within(ortografia).getByRole('checkbox', { name: /Punto, coma/ }))
    fireEvent.click(within(screen.getByRole('group', { name: 'Gramática' })).getByRole('checkbox', { name: /Sustantivo/ }))
    // Without a day it is not saved.
    fireEvent.click(screen.getByRole('button', { name: 'Guardar el examen' }))
    expect(screen.getByRole('alert').textContent).toMatch(/Elige el día/)
    fireEvent.change(screen.getByLabelText('Día del examen'), { target: { value: inDays(6) } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar el examen' }))
    await waitFor(() => expect(updateChild).toHaveBeenCalledTimes(1))
    const [, patch] = vi.mocked(updateChild).mock.calls[0]
    const exams = patch.settings!.exams!
    expect(exams).toHaveLength(1)
    expect(exams[0]).toMatchObject({ subject: 'language', date: inDays(6), topicIds: ['lng-sustantivo', 'lng-c-qu', 'lng-signos'] })
  })

  it('un examen de Lengua con los temas nuevos: prefijos y sufijos, clases de sustantivo, concordancia, z y c, c y qu, ¿? ¡!', async () => {
    render(<SchoolExamsCard child={child()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Añadir un examen' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Lengua' }))
    for (const name of [/^Prefijos y sufijos$/, /^Clases de sustantivos/, /^Concordancia/, /^z y c/, /^c y qu/, /Punto, coma/]) {
      fireEvent.click(screen.getByRole('checkbox', { name }))
    }
    fireEvent.change(screen.getByLabelText('Día del examen'), { target: { value: inDays(6) } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar el examen' }))
    await waitFor(() => expect(updateChild).toHaveBeenCalledTimes(1))
    const exam = vi.mocked(updateChild).mock.calls[0][1].settings!.exams![0]
    expect(exam.topicIds.slice().sort()).toEqual(['lng-c-qu', 'lng-clases-sustantivo', 'lng-concordancia', 'lng-prefijos-sufijos', 'lng-signos', 'lng-z-c'])
  })

  it('las matemáticas ofrecen las tablas del temario de su curso', () => {
    render(<SchoolExamsCard child={child()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Añadir un examen' }))
    expect(screen.getByRole('checkbox', { name: 'Tabla del 6' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Tabla del 7' })).toBeInTheDocument()
  })

  it('lista los próximos con sus notas, oculta los pasados y borra uno', async () => {
    const tablas: SchoolExam = { id: 't1', subject: 'math', date: inDays(5), topicIds: ['tabla-6', 'tabla-7'] }
    const viejo: SchoolExam = { id: 'v', subject: 'language', date: inDays(-1), topicIds: ['lng-c-qu'] }
    vi.mocked(listSessions).mockResolvedValue([
      { id: 's1', childId: 'child-exams', startedAt: '2026-12-09T10:00:00.000Z', endedAt: null, minutes: 4, summary: { attempts: 20, correct: 19, starsEarned: 0, nodesCompleted: [], exam: 'cole:t1' } },
      { id: 's2', childId: 'child-exams', startedAt: '2026-12-08T10:00:00.000Z', endedAt: null, minutes: 4, summary: { attempts: 20, correct: 14, starsEarned: 0, nodesCompleted: [], exam: 'cole:t1' } },
    ] as never)
    const progress = { ...initialProgress('child-exams'), flags: { 'cole:t1:sobresaliente': true, 'cole:t1:preparado': true, 'cole:t1:tabla-6': true } }
    render(<SchoolExamsCard child={child([tablas, viejo])} progress={progress} />)
    const list = screen.getByRole('list', { name: 'Exámenes apuntados' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(1)
    expect(within(list).getByText(/Tabla del 6, Tabla del 7/)).toBeInTheDocument()
    expect(within(list).getByText(/Practicados: 1 de 2/)).toBeInTheDocument()
    expect(within(list).getByText('Preparado')).toBeInTheDocument()
    expect(await within(list).findByText(/Exámenes de prueba: 2\. Notas: 9,5 .* · 7 /)).toBeInTheDocument()

    fireEvent.click(within(list).getByRole('button', { name: /Borrar el examen de Matemáticas/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Sí, borrar' }))
    await waitFor(() => expect(updateChild).toHaveBeenCalledTimes(1))
    expect(vi.mocked(updateChild).mock.calls[0][1].settings!.exams!.map((e) => e.id)).toEqual(['v'])
  })
})
