import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { makeColumnSub } from '@/engine'
import { InkContext, LearningStore, type InkContextValue } from '@/ink/context'
import { expectCheckReady, expectCheckWaits, faltaMessage } from '@/test/comprobar'
import type { AnswerFlow } from './flow'
import { AnswerBar, MISSING_DEFAULT, MISSING_UNREAD, READ_PAUSE_MS } from './AnswerBar'

// A flow after a wrong check, with the first hint already revealed.
function flowAfterWrongCheck(overrides: Partial<AnswerFlow> = {}): AnswerFlow {
  return {
    result: { correct: false, given: '', expected: '', feedback: 'Revisa las unidades.' },
    graded: null,
    submitted: true,
    hints: [{ level: 1, text: 'Empieza por las unidades.', visual: 'none' }, { level: 2, text: 'Suma 8 y 7.', visual: 'none' }],
    hintsShown: 1,
    showNextHint: () => null,
    countClue: () => {},
    submit: () => ({ correct: false, given: '', expected: '' }),
    finish: vi.fn(),
    showFeedback: true,
    allowHints: true,
    ...overrides,
  }
}

describe('AnswerBar: one message at a time (P3PE-13)', () => {
  it('after a wrong check with a hint open there is one message: the feedback, which names the column', () => {
    render(<AnswerBar flow={flowAfterWrongCheck()} onCheck={vi.fn()} canCheck />)
    expect(screen.getByText('Revisa las unidades.')).toBeTruthy()
    expect(screen.queryByText('Empieza por las unidades.')).toBeNull()
  })

  it('a hint asked for after the check takes the place of the feedback', () => {
    const flow = flowAfterWrongCheck()
    const { rerender } = render(<AnswerBar flow={flow} onCheck={vi.fn()} canCheck />)
    rerender(<AnswerBar flow={{ ...flow, hintsShown: 2 }} onCheck={vi.fn()} canCheck />)
    expect(screen.getByText('Suma 8 y 7.')).toBeTruthy()
    expect(screen.queryByText('Revisa las unidades.')).toBeNull()
  })

  it('shows the hint on its own when there is no result yet', () => {
    render(<AnswerBar flow={flowAfterWrongCheck({ submitted: false, result: null })} onCheck={vi.fn()} canCheck />)
    expect(screen.getByText('Empieza por las unidades.')).toBeTruthy()
  })
})

describe('AnswerBar: the solution after the second wrong check (P4)', () => {
  const exercise = makeColumnSub(352, 127)

  it('shows «Así se resuelve» under the bar after two wrong checks', () => {
    render(<AnswerBar flow={flowAfterWrongCheck({ exercise, wrongTries: 2 })} onCheck={vi.fn()} canCheck />)
    expect(screen.getByTestId('solution-panel')).toHaveTextContent('225')
    // The buttons stay: the panel comes after the bar, never over it.
    expect(screen.getByRole('button', { name: /Siguiente/ })).toBeTruthy()
  })

  it('not after the first wrong check', () => {
    render(<AnswerBar flow={flowAfterWrongCheck({ exercise, wrongTries: 1 })} onCheck={vi.fn()} canCheck />)
    expect(screen.queryByTestId('solution-panel')).toBeNull()
  })

  it('not in a lesson or a review, whose host owns the result (feedback off)', () => {
    render(<AnswerBar flow={flowAfterWrongCheck({ exercise, wrongTries: 2, showFeedback: false })} onCheck={vi.fn()} canCheck />)
    expect(screen.queryByTestId('solution-panel')).toBeNull()
  })

  it('not once the answer is right', () => {
    const result = { correct: true, given: '225', expected: '225' }
    render(<AnswerBar flow={flowAfterWrongCheck({ exercise, wrongTries: 2, result })} onCheck={vi.fn()} canCheck />)
    expect(screen.queryByTestId('solution-panel')).toBeNull()
  })
})

/** A source file as text (the CSS module is not processed in the tests). */
async function source(path: string): Promise<string> {
  const fs = (await import(/* @vite-ignore */ 'node:' + 'fs')) as { readFileSync(p: string, enc: 'utf8'): string }
  const cwd = (globalThis as { process?: { cwd(): string } }).process!.cwd()
  return fs.readFileSync(`${cwd}/${path}`, 'utf8')
}

describe('AnswerBar: the message is never squeezed between the buttons (P6)', () => {
  it('on a tablet in portrait the message has a row of its own above the buttons', async () => {
    // At 820 px (iPad portrait) «Pista», «Revisar», «Siguiente» and the room kept for the companion left the message a
    // few pixels: «Cuenta los lados…» came one word per line, unreadable.
    const css = await source('src/activities/groups/AnswerBar.module.css')
    const portrait = /@media \(orientation: portrait\) and \(min-width: 761px\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? ''
    expect(portrait).toMatch(/grid-template-areas:\s*'msg msg'\s*'left right'/)
    expect(portrait).toMatch(/\.message \{ grid-area: msg; \}/)
  })
})

describe('AnswerBar: Comprobar is never a dead button (a girl wrote the result and could not go on)', () => {
  const fresh = () => flowAfterWrongCheck({ submitted: false, result: null, hintsShown: 0 })
  const check = () => screen.getByRole('button', { name: /Comprobar/ })

  it('a tap with the answer incomplete says what is missing and checks nothing', () => {
    const onCheck = vi.fn()
    render(<AnswerBar flow={fresh()} onCheck={onCheck} canCheck={false} missing="Toca la columna del error." />)
    const msg = expectCheckWaits(check(), onCheck)
    expect(msg).toBe('Toca la columna del error.')
  })

  it('without words of its own the view still answers the tap (MISSING_DEFAULT)', () => {
    const onCheck = vi.fn()
    render(<AnswerBar flow={fresh()} onCheck={onCheck} canCheck={false} />)
    expect(expectCheckWaits(check(), onCheck)).toBe(MISSING_DEFAULT)
  })

  it('the message goes away once the answer is complete, and then Comprobar checks', () => {
    const onCheck = vi.fn()
    const flow = fresh()
    const { rerender } = render(<AnswerBar flow={flow} onCheck={onCheck} canCheck={false} missing="Escribe el número." />)
    expectCheckWaits(check(), onCheck)
    rerender(<AnswerBar flow={flow} onCheck={onCheck} canCheck missing="Escribe el número." />)
    expect(faltaMessage()).toBeNull()
    expectCheckReady(check())
    fireEvent.click(check())
    expect(onCheck).toHaveBeenCalledTimes(1)
  })

  it('with ink still pending it reads it (no «falta» message) and then checks', () => {
    vi.useFakeTimers()
    try {
      const learning = new LearningStore()
      learning.registerSurface('pad', { flush: () => true, rewrite: () => {}, pick: () => {} })
      learning.setBusy('pad', true)
      const onCheck = vi.fn()
      const ink = { learning, provided: true } as unknown as InkContextValue
      render(
        <InkContext.Provider value={ink}>
          <AnswerBar flow={fresh()} onCheck={onCheck} canCheck={false} missing="Escribe el número." />
        </InkContext.Provider>,
      )
      // Ink still being written counts as an answer: the button says «Leyendo…» and is not waiting.
      const btn = screen.getByRole('button', { name: 'Leyendo…' })
      expect(btn).not.toHaveAttribute('aria-disabled')
      fireEvent.click(btn)
      expect(faltaMessage()).toBeNull()
      expect(btn).toHaveAttribute('aria-busy', 'true')
      expect(onCheck).not.toHaveBeenCalled()
      act(() => { vi.advanceTimersByTime(READ_PAUSE_MS) })
      expect(onCheck).toHaveBeenCalledTimes(1)
    } finally {
      vi.useRealTimers()
    }
  })

  it('ink that could not be read is an answer too: a tap asks about it (never «write the number»), and nothing is checked', () => {
    const learning = new LearningStore()
    learning.registerSurface('pad', { flush: () => false, rewrite: () => {}, pick: () => {} })
    learning.unknown('pad:1')
    const unmountPrompt = learning.mountPrompt()
    const onCheck = vi.fn()
    const ink = { learning, provided: true } as unknown as InkContextValue
    render(
      <InkContext.Provider value={ink}>
        <AnswerBar flow={fresh()} onCheck={onCheck} canCheck={false} missing="Escribe el número." />
      </InkContext.Provider>,
    )
    expect(check()).not.toHaveAttribute('aria-disabled')
    fireEvent.click(check())
    expect(onCheck).not.toHaveBeenCalled()
    expect(learning.currentQuestion()?.kind).toBe('unknown')
    expect(faltaMessage()).toBeNull()
    // With no question on screen, the bar itself says it.
    unmountPrompt()
    fireEvent.click(check())
    expect(onCheck).not.toHaveBeenCalled()
    expect(faltaMessage()?.textContent).toBe(MISSING_UNREAD)
  })
})
