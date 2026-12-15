/* The views of the new exercises: the bar (tap a number, then its piece), encuentra el error (verdict, then the column),
   comprobar (verdict and check), and the division methods chosen by the child. The result is never on the screen. */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { checkCheckCalc, createRng, genBarProblem, genCheckCalc, genErrorHunt, makeDivision3 } from '@/engine'
import BarProblemView from './BarProblemView'
import ErrorHuntView from './ErrorHuntView'
import CheckCalcView from './CheckCalcView'
import DivisionView from './DivisionView'
import { expectCheckReady, expectCheckWaits, faltaMessage } from '@/test/comprobar'

vi.mock('@/audio', () => ({ sfx: { play: vi.fn() }, speech: { say: vi.fn() }, haptics: { success: vi.fn(), error: vi.fn(), tap: vi.fn() } }))
vi.mock('@/fx', () => ({ celebrate: vi.fn() }))

describe('bar problem view', () => {
  it('shows the given numbers as chips, the unknown piece as «?», and never the answer', () => {
    const ex = genBarProblem('add', createRng(3), true)
    const { container } = render(<BarProblemView exercise={ex} onAnswered={vi.fn()} showFeedback={false} />)
    const chips = screen.getAllByRole('button', { name: /^Número \d+$/ })
    expect(chips.length).toBe(ex.bar.filter((b) => b.value !== null).length)
    expect(container.textContent).toContain('?')
    expect(screen.queryByRole('button', { name: new RegExp(`^Número ${ex.answer}$`) })).toBeNull()
    expect(screen.queryByText(String(ex.answer), { exact: true })).toBeNull()
  })

  it('a tapped number goes to its piece, and the check stays disabled until everything is written', () => {
    const ex = genBarProblem('add', createRng(3), true)
    render(<BarProblemView exercise={ex} onAnswered={vi.fn()} showFeedback={false} />)
    const before = screen.getAllByRole('button', { name: /^Número \d+$/ }).length
    const chip = screen.getAllByRole('button', { name: /^Número \d+$/ })[0]
    fireEvent.click(chip)
    expect(chip.getAttribute('aria-pressed')).toBe('true')
    const piece = document.querySelector('[data-slot]') as HTMLElement
    fireEvent.click(piece)
    expect(screen.getAllByRole('button', { name: /^Número \d+$/ }).length).toBe(before - 1)
    // P3PE-16: the bar is its own screen: no «Comprobar» on it, and «Seguir» waits until every number is placed.
    expect(screen.queryByRole('button', { name: /Comprobar/ })).toBeNull()
    expect((screen.getByRole('button', { name: /Seguir/ }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('P3PE-16: one thing per screen, one «Comprobar» on the last one, and the right answer is right', () => {
    for (const kind of ['add', 'two', 'three'] as const) {
      const ex = genBarProblem(kind, createRng(12), true)
      const onAnswered = vi.fn()
      const { unmount, container } = render(<BarProblemView exercise={ex} onAnswered={onAnswered} showFeedback={false} />)
      // Screen 1: the bar, with a numbered sentence that says what to do.
      expect(container.querySelector('[data-guide]')?.textContent).toMatch(/^1\. Pon cada número en su sitio/)
      // Place every chip on its own piece.
      for (let guard = 0; guard < 10; guard++) {
        const chip = screen.queryAllByRole('button', { name: /^Número \d+$/ })[0]
        if (!chip) break
        const value = Number(chip.textContent)
        fireEvent.click(chip)
        const slot = ex.bar.findIndex((b, i) => b.value === value && !(container.querySelector(`[data-slot="${i}"]`)?.textContent ?? '').includes(String(value)))
        fireEvent.click(container.querySelector(`[data-slot="${slot}"]`)!)
      }
      fireEvent.click(screen.getByRole('button', { name: /Seguir/ }))
      // One screen per step: the operation, then the result.
      ex.steps.forEach((step, k) => {
        expect(screen.queryAllByRole('button', { name: /Comprobar/ }).length).toBe(k === ex.steps.length - 1 ? 1 : 0)
        const label = { add: /Juntar/, sub: /Quitar/, mul: /Repetir/, div: /Repartir/ }[step.op]
        fireEvent.click(screen.getByRole('button', { name: label }))
        const box = screen.getByRole('textbox', { name: k < ex.steps.length - 1 ? `Resultado del paso ${k + 1}` : 'Respuesta' })
        act(() => { box.focus() })
        for (const d of String(step.result)) fireEvent.keyDown(box, { key: d })
        if (k < ex.steps.length - 1) fireEvent.click(screen.getByRole('button', { name: /Seguir/ }))
      })
      const checks = screen.getAllByRole('button', { name: /Comprobar/ }).filter((b) => !/_key_/.test(b.className))
      expect(checks).toHaveLength(1)
      fireEvent.click(checks[0])
      expect(onAnswered).toHaveBeenCalledTimes(1)
      expect(onAnswered.mock.calls[0][0].check.correct).toBe(true)
      unmount()
    }
  })

  it('without the drawing there are no chips, but the operation choice is there', () => {
    const ex = genBarProblem('sub', createRng(8), false)
    render(<BarProblemView exercise={ex} onAnswered={vi.fn()} showFeedback={false} />)
    expect(screen.queryByRole('button', { name: /^Número \d+$/ })).toBeNull()
    expect(screen.getByRole('button', { name: /Quitar/ })).toBeTruthy()
  })
})

describe('encuentra el error view', () => {
  it('one step at a time: the verdict, then the column, then the result; each tap on Comprobar says the step missing', () => {
    const ex = genErrorHunt('add', createRng(4), true)
    const onAnswered = vi.fn()
    render(<ErrorHuntView exercise={ex} onAnswered={onAnswered} showFeedback={false} />)
    const check = () => screen.getAllByRole('button', { name: /Comprobar/ }).at(-1)!
    expect(screen.queryByRole('button', { name: /columna de las/ })).toBeNull()
    expect(expectCheckWaits(check(), onAnswered)).toMatch(/Está bien.*Hay un error/)
    fireEvent.click(screen.getByRole('button', { name: /Hay un error/ }))
    expect(screen.getAllByRole('button', { name: /columna de las/ }).length).toBeGreaterThan(1)
    // Step 2, the column: no box for the result yet (a girl wrote it first and Comprobar was off, with no way on).
    expect(screen.queryByRole('textbox', { name: 'Resultado correcto' })).toBeNull()
    expect(expectCheckWaits(check(), onAnswered)).toMatch(/columna/)
    fireEvent.click(screen.getAllByRole('button', { name: /columna de las/ })[0])
    // Step 3, the result: the box comes, and the «falta» message goes with the step it was about.
    const box = screen.getByRole('textbox', { name: 'Resultado correcto' })
    expect(expectCheckWaits(check(), onAnswered)).toMatch(/resultado/)
    for (const d of String(ex.answer)) act(() => { fireEvent.keyDown(box, { key: d }) })
    expect(faltaMessage()).toBeNull()
    expectCheckReady(check())
    act(() => { fireEvent.click(check()) })
    expect(onAnswered).toHaveBeenCalledTimes(1)
    expect(onAnswered.mock.calls[0][0].answer).toMatchObject({ type: 'hunt', ok: false, value: ex.answer })
  })

  it('«Está bien» on a right calculation is answered at once, with the verdict', () => {
    const ex = genErrorHunt('sub', createRng(6), false)
    const onAnswered = vi.fn()
    render(<ErrorHuntView exercise={ex} onAnswered={onAnswered} showFeedback={false} />)
    fireEvent.click(screen.getByRole('button', { name: /Está bien/ }))
    act(() => { fireEvent.click(screen.getAllByRole('button', { name: /Comprobar/ }).at(-1)!) })
    expect(onAnswered).toHaveBeenCalledTimes(1)
    expect(onAnswered.mock.calls[0][0].check.correct).toBe(true)
  })
})

describe('comprobar view', () => {
  it('shows the claim and the check to write; the check waits for the verdict and the value', () => {
    const ex = genCheckCalc('sub', createRng(9), false)
    render(<CheckCalcView exercise={ex} onAnswered={vi.fn()} showFeedback={false} />)
    expect(screen.getByLabelText(`Cuenta: ${ex.left} − ${ex.right} = ${ex.claimed}`)).toBeTruthy()
    expect(screen.getByText(`${ex.claimed} + ${ex.right} = ?`)).toBeTruthy()
    const onAnswered = vi.fn()
    cleanup()
    render(<CheckCalcView exercise={ex} onAnswered={onAnswered} showFeedback={false} />)
    const check = () => screen.getAllByRole('button', { name: /Comprobar/ }).at(-1)!
    expect(expectCheckWaits(check(), onAnswered)).toMatch(/Sí, está bien.*No está bien/)
    fireEvent.click(screen.getByRole('button', { name: /No está bien/ }))
    expect(screen.getByRole('button', { name: /No está bien/ }).getAttribute('aria-pressed')).toBe('true')
  })

  it('the verdict logic of the checker: a true claim with the right check is correct, a false one is not', () => {
    const ok = genCheckCalc('add', createRng(2), true)
    expect(checkCheckCalc(ok, { type: 'verdict', ok: true, value: ok.answer }).correct).toBe(true)
    const bad = genCheckCalc('add', createRng(2), false)
    expect(checkCheckCalc(bad, { type: 'verdict', ok: true, value: bad.answer }).correct).toBe(false)
  })
})

describe('division views by the child\'s method', () => {
  it('the retired methods (repartir por partes, multiplicar hacia arriba) show the school galera', () => {
    for (const [ex, method] of [[makeDivision3(384, 4), 'div-parts'], [makeDivision3(28, 4), 'climb']] as const) {
      const { unmount } = render(<DivisionView exercise={ex} onAnswered={vi.fn()} divMethod={method} />)
      expect(screen.getByRole('region', { name: 'División en galera' })).toBeTruthy()
      expect(screen.queryByRole('region', { name: 'Repartir por partes' })).toBeNull()
      expect(screen.queryByRole('region', { name: 'Multiplicar hacia arriba' })).toBeNull()
      expect(screen.queryByText(/Repartir por partes|Multiplicar hacia arriba/)).toBeNull()
      unmount()
    }
  })

  it('climb falls back to the galera when the quotient is too big for the rows', () => {
    render(<DivisionView exercise={makeDivision3(384, 4)} onAnswered={vi.fn()} divMethod="climb" />)
    expect(screen.getByRole('region', { name: 'División en galera' })).toBeTruthy()
  })

  it('la galera sin restas writes no product rows: only the quotient digits and the final remainder', () => {
    render(<DivisionView exercise={makeDivision3(384, 4)} onAnswered={vi.fn()} divMethod="galera-short" />)
    expect(screen.queryByRole('group', { name: /producto/ })).toBeNull()
    expect(screen.getByRole('region', { name: 'División en galera' })).toBeTruthy()
  })

  it('the default galera keeps its product rows', () => {
    render(<DivisionView exercise={makeDivision3(384, 4)} onAnswered={vi.fn()} />)
    expect(screen.getAllByRole('group', { name: /producto/ }).length).toBeGreaterThan(0)
  })
})
