/* Vistas de Ciencias: lo que ve la niña y lo que envía. Sin audio. Antes de contestar el DOM no lleva la respuesta
   (salvo las palabras barajadas del banco o de las opciones). «No lo sé» lo pone el anfitrión (ExerciseStep), no la vista. */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SciChoiceExercise, SciCompleteExercise, SciLabelExercise, SciMatchExercise, SciOrderExercise } from '@/types'
import ChoiceView from '../ChoiceView'
import CompleteView from '../CompleteView'
import LabelView from '../LabelView'
import MatchView from '../MatchView'
import { expectCheckWaits } from '@/test/comprobar'
import OrderView from '../OrderView'

vi.mock('@/audio', () => ({
  sfx: { play: vi.fn() },
  speech: { say: vi.fn(async () => {}), available: vi.fn(() => true) },
  haptics: { tap: vi.fn(), success: vi.fn(), error: vi.fn() },
}))
vi.mock('@/fx', () => ({ celebrate: vi.fn() }))

afterEach(cleanup)

const base = { skill: 'cie:agua:orden', difficulty: 1 as const, rung: 1 as const, topic: 'agua' as const }
const comprobar = () => screen.getAllByRole('button', { name: /Comprobar/ }).at(-1)!
const pageText = () => document.body.textContent ?? ''
const answered = (fn: ReturnType<typeof vi.fn>) => fn.mock.calls[0][0] as { check: { correct: boolean } }

const label = (bank: string[] | null): SciLabelExercise => ({
  ...base, id: 'l1', kind: 'sci-label', why: 'Arriba el vapor se enfría.', focus: 'condensacion',
  zones: ['evaporacion', 'condensacion'], bank, answer: ['evaporación', 'condensación'],
})
const order: SciOrderExercise = {
  ...base, id: 'o1', kind: 'sci-order', prompt: 'Pon los pasos en orden', why: 'Primero sube el vapor.',
  cards: ['Llueve', 'Se evapora', 'Se forman nubes'], answer: [1, 2, 0],
}
const match: SciMatchExercise = {
  ...base, id: 'm1', kind: 'sci-match', why: 'Cada paso tiene su cosa.',
  left: ['Sube', 'Baja'], right: ['Lluvia', 'Vapor'], answer: [1, 0],
}
const choice: SciChoiceExercise = {
  ...base, id: 'c1', kind: 'sci-choice', question: '¿Quién mueve el ciclo?', why: 'Es el Sol quien calienta.', focus: 'sol',
  options: ['La Luna', 'El Sol'], answer: 1,
}
const complete = (options: string[] | null): SciCompleteExercise => ({
  ...base, id: 'p1', kind: 'sci-complete', sentence: 'El vapor se enfría y se ___ en nubes.', why: 'Se condensa arriba.',
  options, answer: 'condensa', alts: [],
})


describe('LabelView', () => {
  it('con banco: una palabra no se usa dos veces y se envía un término por hueco', () => {
    const onAnswered = vi.fn()
    render(<LabelView exercise={label(['condensación', 'evaporación'])} onAnswered={onAnswered} showFeedback={false} />)
    fireEvent.click(screen.getByRole('button', { name: 'evaporación' }))
    fireEvent.click(screen.getByRole('button', { name: /Hueco 1/ }))
    // La palabra ya puesta no se ofrece otra vez en el banco.
    expect(screen.queryByRole('button', { name: 'evaporación' })).toBeNull()
    expect(within(screen.getByRole('group', { name: 'Palabras' })).queryByRole('button', { name: 'evaporación' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'condensación' }))
    fireEvent.click(screen.getByRole('button', { name: /Hueco 2/ }))
    fireEvent.click(comprobar())
    expect(answered(onAnswered).check.correct).toBe(true)
  })

  it('con banco: tocar un hueco lleno devuelve la palabra al banco', () => {
    render(<LabelView exercise={label(['condensación', 'evaporación'])} onAnswered={vi.fn()} showFeedback={false} />)
    fireEvent.click(screen.getByRole('button', { name: 'evaporación' }))
    fireEvent.click(screen.getByRole('button', { name: /Hueco 1/ }))
    fireEvent.click(screen.getAllByRole('button', { name: /evaporación/ })[0])
    expect(within(screen.getByRole('group', { name: 'Palabras' })).getByRole('button', { name: 'evaporación' })).toBeTruthy()
  })

  it('sin banco: cada hueco se escribe con el teclado y no aparece ninguna respuesta antes', () => {
    const ex = label(null)
    render(<LabelView exercise={ex} onAnswered={vi.fn()} showFeedback={false} />)
    for (const a of ex.answer) expect(pageText()).not.toContain(a)
    expect(screen.queryByRole('group', { name: 'Palabras' })).toBeNull()
    const onAnswered = vi.fn()
    cleanup()
    render(<LabelView exercise={ex} onAnswered={onAnswered} showFeedback={false} />)
    expect(expectCheckWaits(comprobar(), onAnswered)).toBe('Te falta el hueco 1: tócalo y escribe su nombre.')
    for (const a of ex.answer) expect(pageText()).not.toContain(a)
  })

  it('sin banco: escribe en cada hueco elegido y envía los textos (corregidos con checkScience)', () => {
    const onAnswered = vi.fn()
    render(<LabelView exercise={label(null)} onAnswered={onAnswered} showFeedback={false} />)
    const type = (hole: number, text: string) => {
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`Hueco ${hole}`) }))
      for (const ch of text) fireEvent.keyDown(screen.getByRole('textbox'), { key: ch })
    }
    type(1, 'evaporacion')
    expect(expectCheckWaits(comprobar(), onAnswered)).toBe('Te falta el hueco 2: tócalo y escribe su nombre.')
    type(2, 'condensación')
    expect(screen.getByRole('button', { name: /Hueco 1/ }).textContent).toContain('evaporacion')
    fireEvent.click(comprobar())
    expect(answered(onAnswered).check.correct).toBe(true)
  })

  it('sin banco y un solo hueco: sin número (no choca con el número de la flecha del dibujo)', () => {
    render(<LabelView exercise={{ ...label(null), zones: ['condensacion'], answer: ['condensación'] }} onAnswered={vi.fn()} showFeedback={false} />)
    expect(screen.getByRole('button', { name: 'Hueco 1' }).textContent).toBe('')
  })

  it('sin banco: cada hueco vacío lleva su número, el mismo de «Hueco n: escribe aquí»', () => {
    render(<LabelView exercise={label(null)} onAnswered={vi.fn()} showFeedback={false} />)
    expect(screen.getByRole('button', { name: 'Hueco 1' }).textContent).toBe('1')
    expect(screen.getByRole('button', { name: 'Hueco 2' }).textContent).toBe('2')
    fireEvent.click(screen.getByRole('button', { name: 'Hueco 2' }))
    expect(pageText()).toContain('Hueco 2: escribe aquí')
  })

  it('sin banco: ✓ con huecos vacíos pasa al siguiente vacío y solo comprueba cuando están todos', () => {
    const onAnswered = vi.fn()
    render(<LabelView exercise={label(null)} onAnswered={onAnswered} showFeedback={false} />)
    const box = () => screen.getByRole('textbox')
    for (const ch of 'evaporación') fireEvent.keyDown(box(), { key: ch })
    fireEvent.keyDown(box(), { key: 'Enter' })
    expect(onAnswered).not.toHaveBeenCalled()
    expect(box()).toHaveAccessibleName('Escribe el nombre del hueco 2')
    for (const ch of 'condensación') fireEvent.keyDown(box(), { key: ch })
    fireEvent.keyDown(box(), { key: 'Enter' })
    expect(answered(onAnswered).check.correct).toBe(true)
  })

  it('tras un fallo se ve el porqué', () => {
    const onAnswered = vi.fn()
    render(<LabelView exercise={label(['condensación', 'evaporación'])} onAnswered={onAnswered} showFeedback />)
    fireEvent.click(screen.getByRole('button', { name: 'condensación' }))
    fireEvent.click(screen.getByRole('button', { name: /Hueco 1/ }))
    fireEvent.click(screen.getByRole('button', { name: 'evaporación' }))
    fireEvent.click(screen.getByRole('button', { name: /Hueco 2/ }))
    fireEvent.click(comprobar())
    expect(screen.getAllByText('Arriba el vapor se enfría.').length).toBeGreaterThan(0)
    expect(document.querySelector('[data-ring="condensacion"]')).not.toBeNull()
  })

  it('tras un fallo el dibujo enseña los nombres correctos y cada hueco dice si estaba bien', () => {
    render(<LabelView exercise={label(['condensación', 'evaporación'])} onAnswered={vi.fn()} showFeedback />)
    fireEvent.click(screen.getByRole('button', { name: 'condensación' }))
    fireEvent.click(screen.getByRole('button', { name: /Hueco 1/ }))
    fireEvent.click(screen.getByRole('button', { name: 'evaporación' }))
    fireEvent.click(screen.getByRole('button', { name: /Hueco 2/ }))
    fireEvent.click(comprobar())
    const zone = (z: string) => document.querySelector(`[data-label-zone="${z}"]`)!
    expect(zone('evaporacion').textContent).toContain('evaporación')
    expect(zone('condensacion').textContent).toContain('condensación')
    expect(zone('evaporacion').querySelector('button')!.className).toMatch(/holeWrong/)
    expect(zone('condensacion').querySelector('button')!.className).toMatch(/holeWrong/)
  })

  it('en la atmósfera los huecos van en sus capas del dibujo, y un fallo enseña el término en cada capa', () => {
    const ex: SciLabelExercise = { ...label(['troposfera', 'estratosfera']), topic: 'atm', skill: 'cie:atm:orden', zones: ['troposfera', 'estratosfera'], answer: ['troposfera', 'estratosfera'], focus: undefined }
    render(<LabelView exercise={ex} onAnswered={vi.fn()} showFeedback />)
    const zone = (z: string) => document.querySelector(`[data-label-zone="${z}"]`)!
    expect(screen.queryByRole('list', { name: 'Huecos' })).toBeNull()
    expect(zone('troposfera').querySelector('button')).toHaveAccessibleName('Hueco 1')
    expect(zone('estratosfera').querySelector('button')).toHaveAccessibleName('Hueco 2')
    expect(document.querySelector('[data-label-zone="mesosfera"]')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'estratosfera' }))
    fireEvent.click(screen.getByRole('button', { name: /Hueco 1/ }))
    fireEvent.click(screen.getByRole('button', { name: 'troposfera' }))
    fireEvent.click(screen.getByRole('button', { name: /Hueco 2/ }))
    fireEvent.click(comprobar())
    expect(zone('troposfera').textContent).toContain('troposfera')
    expect(zone('estratosfera').textContent).toContain('estratosfera')
    expect(zone('troposfera').querySelector('button')!.className).toMatch(/holeWrong/)
  })
})

describe('OrderView', () => {
  it('numera las tarjetas al tocarlas, tocar de nuevo la quita y envía los índices en orden', () => {
    const onAnswered = vi.fn()
    render(<OrderView exercise={order} onAnswered={onAnswered} showFeedback={false} />)
    expectCheckWaits(comprobar(), onAnswered)
    fireEvent.click(screen.getByRole('button', { name: /Llueve/ }))
    expect(screen.getByRole('button', { name: /Llueve/ }).textContent).toContain('1')
    fireEvent.click(screen.getByRole('button', { name: /Llueve/ }))
    expect(screen.getByRole('button', { name: /Llueve/ }).textContent).not.toContain('1')
    fireEvent.click(screen.getByRole('button', { name: /Se evapora/ }))
    fireEvent.click(screen.getByRole('button', { name: /Se forman nubes/ }))
    expect(expectCheckWaits(comprobar(), onAnswered)).toMatch(/Te falta una tarjeta/)
    fireEvent.click(screen.getByRole('button', { name: /Llueve/ }))
    fireEvent.click(comprobar())
    expect(answered(onAnswered).check.correct).toBe(true)
  })

  it('antes de contestar no hay dibujo (sus flechas numeradas darían el orden); tras un fallo sí, con los nombres', () => {
    const { container } = render(<OrderView exercise={order} onAnswered={vi.fn()} showFeedback />)
    expect(container.querySelector('svg')).toBeNull()
    for (const n of [/Llueve/, /Se evapora/, /Se forman nubes/]) fireEvent.click(screen.getByRole('button', { name: n }))
    fireEvent.click(comprobar())
    expect(container.querySelector('svg')).not.toBeNull()
    expect(container.querySelector('[data-label-zone="evaporacion"]')!.textContent).toContain('Evaporación')
  })

  it('un fallo dice el porqué', () => {
    render(<OrderView exercise={order} onAnswered={vi.fn()} showFeedback />)
    for (const n of [/Llueve/, /Se evapora/, /Se forman nubes/]) fireEvent.click(screen.getByRole('button', { name: n }))
    fireEvent.click(comprobar())
    expect(screen.getAllByText('Primero sube el vapor.').length).toBeGreaterThan(0)
  })
})

describe('MatchView', () => {
  it('une izquierda con derecha y envía el índice de la derecha de cada izquierda', () => {
    const onAnswered = vi.fn()
    render(<MatchView exercise={match} onAnswered={onAnswered} showFeedback={false} />)
    fireEvent.click(screen.getByRole('button', { name: /Sube/ }))
    fireEvent.click(screen.getByRole('button', { name: /Vapor/ }))
    fireEvent.click(screen.getByRole('button', { name: /Baja/ }))
    fireEvent.click(screen.getByRole('button', { name: /Lluvia/ }))
    fireEvent.click(comprobar())
    expect(answered(onAnswered).check.correct).toBe(true)
  })

  it('un fallo señala el dibujo cuando hay zona', () => {
    render(<MatchView exercise={{ ...match, focus: 'sol' }} onAnswered={vi.fn()} showFeedback />)
    fireEvent.click(screen.getByRole('button', { name: /Sube/ }))
    fireEvent.click(screen.getByRole('button', { name: /Lluvia/ }))
    fireEvent.click(screen.getByRole('button', { name: /Baja/ }))
    fireEvent.click(screen.getByRole('button', { name: /Vapor/ }))
    fireEvent.click(comprobar())
    expect(document.querySelector('[data-ring="sol"]')).not.toBeNull()
  })

  it('un fallo dice el porqué', () => {
    render(<MatchView exercise={match} onAnswered={vi.fn()} showFeedback />)
    fireEvent.click(screen.getByRole('button', { name: /Sube/ }))
    fireEvent.click(screen.getByRole('button', { name: /Lluvia/ }))
    fireEvent.click(screen.getByRole('button', { name: /Baja/ }))
    fireEvent.click(screen.getByRole('button', { name: /Vapor/ }))
    fireEvent.click(comprobar())
    expect(screen.getAllByText('Cada paso tiene su cosa.').length).toBeGreaterThan(0)
  })
})

describe('ChoiceView', () => {
  it('envía el índice elegido; la respuesta solo está entre las opciones', () => {
    const onAnswered = vi.fn()
    render(<ChoiceView exercise={choice} onAnswered={onAnswered} showFeedback={false} />)
    fireEvent.click(screen.getByRole('button', { name: 'El Sol' }))
    fireEvent.click(comprobar())
    expect(answered(onAnswered).check.correct).toBe(true)
  })

  it('un fallo dice el porqué y señala el dibujo', () => {
    render(<ChoiceView exercise={choice} onAnswered={vi.fn()} showFeedback />)
    fireEvent.click(screen.getByRole('button', { name: 'La Luna' }))
    fireEvent.click(comprobar())
    expect(screen.getAllByText('Es el Sol quien calienta.').length).toBeGreaterThan(0)
    expect(document.querySelector('[data-ring="sol"]')).not.toBeNull()
  })
})

describe('CompleteView', () => {
  it('escrito: la palabra no aparece antes y se envía como texto', () => {
    const onAnswered = vi.fn()
    render(<CompleteView exercise={complete(null)} onAnswered={onAnswered} showFeedback={false} />)
    expect(pageText()).not.toContain('condensa')
    const box = screen.getByRole('textbox')
    for (const ch of 'condensa') fireEvent.keyDown(box, { key: ch })
    fireEvent.click(comprobar())
    expect(answered(onAnswered).check.correct).toBe(true)
  })

  it('con opciones: se elige una y se envía su índice', () => {
    const onAnswered = vi.fn()
    render(<CompleteView exercise={complete(['evapora', 'condensa'])} onAnswered={onAnswered} showFeedback={false} />)
    fireEvent.click(screen.getByRole('button', { name: 'condensa' }))
    fireEvent.click(comprobar())
    expect(answered(onAnswered).check.correct).toBe(true)
  })

  it('un fallo dice el porqué', () => {
    render(<CompleteView exercise={complete(['evapora', 'condensa'])} onAnswered={vi.fn()} showFeedback />)
    fireEvent.click(screen.getByRole('button', { name: 'evapora' }))
    fireEvent.click(comprobar())
    expect(screen.getAllByText('Se condensa arriba.').length).toBeGreaterThan(0)
  })
})

describe('la pista 3 ilumina la zona del dibujo', () => {
  const pista = () => fireEvent.click(screen.getByRole('button', { name: 'Pista' }))

  it('elegir: sin dibujo antes; con la tercera pista sale el dibujo con la zona señalada y sin nombres', () => {
    const { container } = render(<ChoiceView exercise={choice} onAnswered={vi.fn()} showFeedback={false} />)
    pista(); pista()
    expect(container.querySelector('svg')).toBeNull()
    pista()
    expect(screen.getByText('Mira la zona que brilla en el dibujo.')).toBeInTheDocument()
    expect(container.querySelectorAll('g[data-focus="true"][data-zone="sol"]')).toHaveLength(1)
    expect(pageText()).not.toMatch(/Evaporación|Condensación|Precipitación|Recogida/)
  })

  it('completar: la tercera pista también pinta el dibujo con su zona', () => {
    const ex = { ...complete(null), focus: 'condensacion' }
    const { container } = render(<CompleteView exercise={ex} onAnswered={vi.fn()} showFeedback={false} />)
    pista(); pista(); pista()
    expect(container.querySelectorAll('g[data-focus="true"][data-zone="condensacion"]')).toHaveLength(1)
  })

  it('poner nombre: la tercera pista ilumina la zona en el dibujo de los huecos, sin poner los nombres', () => {
    const { container } = render(<LabelView exercise={label(null)} onAnswered={vi.fn()} showFeedback={false} />)
    expect(container.querySelectorAll('g[data-focus="true"]')).toHaveLength(0)
    pista(); pista(); pista()
    expect(container.querySelectorAll('g[data-focus="true"][data-zone="condensacion"]')).toHaveLength(1)
    expect(pageText()).not.toMatch(/evaporación|condensación/i)
  })

  it('una pregunta sin zona no pinta dibujo con la tercera pista', () => {
    const { container } = render(<ChoiceView exercise={{ ...choice, focus: undefined }} onAnswered={vi.fn()} showFeedback={false} />)
    pista(); pista(); pista()
    expect(container.querySelector('svg')).toBeNull()
    expect(pageText()).not.toMatch(/dibujo/)
  })
})

