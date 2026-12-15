import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { useEffect, useState } from 'react'
import { IDLE_MS, PEN_SEEN_KEY } from './constants'
import { InkProvider } from './InkProvider'
import { NumberInput, WRITE_FIRST_TEXT } from './NumberInput'
import { useInkLearning, useInputMode } from './hooks'
import { notePenContact } from './policy'
import { scriptedRecognizer, type ScriptedAnswer } from './dev/scripted'
import { replayStrokes, tap } from './dev/autoplay'
import { asTablet, fixedElementSize, mockCanvas } from './dev/testing'
import { handwriteNumber, scribble } from './fixtures'

vi.mock('@/data', () => ({
  addInkSample: vi.fn(async () => {}),
  listInkSamples: vi.fn(async () => []),
  updateChild: vi.fn(async () => ({})),
  useActiveChild: () => ({ child: null, loading: false, setActiveChild() {} }),
}))
vi.mock('@/audio', () => ({ sfx: { play: vi.fn() }, haptics: { tap: vi.fn(), success: vi.fn(), error: vi.fn() } }))

const W = 320
const H = 120
let restore: () => void
let restoreTablet: () => void
beforeAll(() => { mockCanvas(); restore = fixedElementSize(W, H); restoreTablet = asTablet() })
afterAll(() => { restore(); restoreTablet() })
beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

let learning: ReturnType<typeof useInkLearning>
function Probe() { learning = useInkLearning(); return null }

function setup(answers: ScriptedAnswer[], maxDigits = 3) {
  const rec = scriptedRecognizer(answers)
  const onChange = vi.fn()
  const onSubmit = vi.fn()
  function Host() {
    const [v, setV] = useState<number | null>(null)
    return <NumberInput value={v} onChange={(x) => { onChange(x); setV(x) }} onSubmit={onSubmit} maxDigits={maxDigits} ariaLabel="respuesta" />
  }
  render(<InkProvider recognizer={rec}><Probe /><Host /></InkProvider>)
  return { rec, onChange, onSubmit, pad: screen.getByRole('textbox', { name: 'respuesta' }) }
}

const write = (pad: HTMLElement, n: string) =>
  act(() => replayStrokes(pad, handwriteNumber(n, { x: 40, y: 0, w: 100 * n.length, h: H }, { seed: 5 })))
const idle = () => act(() => { vi.advanceTimersByTime(IDLE_MS + 20) })

describe('NumberInput · handwriting', () => {
  it('segments the strokes into digits, recognises each and shows the number', () => {
    const { rec, onChange, pad } = setup([{ digit: 4 }, { digit: 2 }])
    write(pad, '42')
    idle()
    expect(rec.calls).toHaveLength(2)
    expect(rec.calls[0].strokes).toHaveLength(2) // the 4 has two strokes
    expect(onChange).toHaveBeenLastCalledWith(42)
    expect(within(pad).getByText('4')).toBeInTheDocument()
    expect(within(pad).getByText('2')).toBeInTheDocument()
  })

  it('✓ submits, recognising pending ink first', () => {
    const { onSubmit, pad } = setup([{ digit: 5 }, { digit: 6 }])
    write(pad, '56')
    fireEvent.click(screen.getByRole('button', { name: 'Comprobar' }))
    expect(onSubmit).toHaveBeenCalledWith(56)
  })

  it('✓ with nothing written is never silent: it says to write first, does not submit, and the note goes once written', () => {
    const { onSubmit, pad } = setup([{ digit: 7 }])
    const check = screen.getByRole('button', { name: 'Comprobar' })
    expect(check).not.toBeDisabled()
    expect(check).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(check)
    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByText(WRITE_FIRST_TEXT)).toBeInTheDocument()
    write(pad, '7')
    idle()
    expect(screen.queryByText(WRITE_FIRST_TEXT)).toBeNull()
    expect(screen.getByRole('button', { name: 'Comprobar' })).not.toHaveAttribute('aria-disabled')
  })

  it('a palm on ✓ while the pen writes does not submit; a later finger tap does', () => {
    const { onSubmit, pad } = setup([{ digit: 5 }, { digit: 6 }])
    write(pad, '56')
    idle()
    const check = screen.getByRole('button', { name: 'Comprobar' })
    notePenContact(true) // the pen is writing somewhere and the palm lands on ✓
    fireEvent.pointerDown(check, { pointerType: 'touch' })
    fireEvent.click(check)
    expect(onSubmit).not.toHaveBeenCalled()
    notePenContact(false, performance.now() - 5000)
    fireEvent.pointerDown(check, { pointerType: 'touch' })
    fireEvent.click(check)
    expect(onSubmit).toHaveBeenCalledWith(56)
  })

  it('an unsure digit offers alternatives; picking one fixes the number', () => {
    const { onChange, pad } = setup([{ digit: 5, confidence: 0.4, alternatives: [5, 6, 3] }, { digit: 6 }])
    write(pad, '56')
    idle()
    expect(onChange).toHaveBeenLastCalledWith(56)
    act(() => tap(pad, 90, 60))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Es un 6' }))
    expect(onChange).toHaveBeenLastCalledWith(66)
    expect(learning.recognitionFixes()).toBe(1)
  })

  it('scribbling over a digit erases just that digit', () => {
    const { onChange, pad } = setup([{ digit: 4 }, { digit: 2 }, { digit: 2 }])
    write(pad, '42')
    idle()
    act(() => replayStrokes(pad, [scribble({ x: 45, y: 10, w: 80, h: H - 20 }, 5)]))
    act(() => { vi.advanceTimersByTime(5) })
    expect(onChange).toHaveBeenLastCalledWith(2)
  })

  it('the eraser button clears everything', () => {
    const { onChange, pad } = setup([{ digit: 4 }, { digit: 2 }])
    write(pad, '42')
    idle()
    fireEvent.click(screen.getByRole('button', { name: 'Borrar' }))
    expect(onChange).toHaveBeenLastCalledWith(null)
    expect(within(pad).queryByText('4')).toBeNull()
  })
})

describe('NumberInput · keyboard', () => {
  it('types digits up to maxDigits, Backspace deletes, Enter submits', () => {
    const { onChange, onSubmit, pad } = setup([], 2)
    pad.focus()
    for (const k of ['4', '2', '7']) fireEvent.keyDown(pad, { key: k })
    expect(onChange).toHaveBeenLastCalledWith(42)
    fireEvent.keyDown(pad, { key: 'Backspace' })
    expect(onChange).toHaveBeenLastCalledWith(4)
    fireEvent.keyDown(pad, { key: 'Enter' })
    expect(onSubmit).toHaveBeenCalledWith(4)
    fireEvent.keyDown(pad, { key: 'Escape' })
    expect(onChange).toHaveBeenLastCalledWith(null)
  })

  it('the keypad fallback types into the pad', () => {
    const { onChange, onSubmit } = setup([])
    fireEvent.click(screen.getByRole('button', { name: 'Usar el teclado de números' }))
    const keypad = screen.getByRole('group', { name: 'Teclado de números' })
    fireEvent.click(within(keypad).getByRole('button', { name: '8' }))
    fireEvent.click(within(keypad).getByRole('button', { name: '1' }))
    expect(onChange).toHaveBeenLastCalledWith(81)
    fireEvent.click(within(keypad).getByRole('button', { name: 'Comprobar' }))
    expect(onSubmit).toHaveBeenCalledWith(81)
  })
})

describe('NumberInput · several boxes with one «Comprobar»', () => {
  function Parts({ onSubmit }: { onSubmit: () => void }) {
    const [v, setV] = useState<(number | null)[]>([null, null, null])
    const set = (i: number) => (x: number | null) => setV((old) => old.map((y, k) => (k === i ? x : y)))
    return (
      <InkProvider recognizer={scriptedRecognizer([])}>
        {v.map((x, i) => (
          <NumberInput key={i} value={x} onChange={set(i)} onSubmit={onSubmit} checkButton={false} ariaLabel={`caja ${i}`} />
        ))}
      </InkProvider>
    )
  }

  it('Enter on a filled box goes to the next empty one; with all filled it submits', () => {
    const onSubmit = vi.fn()
    render(<Parts onSubmit={onSubmit} />)
    const box = (i: number) => screen.getByRole('textbox', { name: `caja ${i}` })
    box(0).focus()
    fireEvent.keyDown(box(0), { key: '3' })
    fireEvent.keyDown(box(0), { key: 'Enter' })
    expect(document.activeElement).toBe(box(1))
    fireEvent.keyDown(box(1), { key: 'Enter' }) // empty: stays and lets the view decide
    expect(onSubmit).toHaveBeenCalledTimes(1)
    box(2).focus()
    fireEvent.keyDown(box(2), { key: '5' })
    fireEvent.keyDown(box(2), { key: 'Enter' })
    expect(document.activeElement).toBe(box(1)) // goes round to the empty one
    fireEvent.keyDown(box(1), { key: '7' })
    fireEvent.keyDown(box(1), { key: 'Enter' })
    expect(onSubmit).toHaveBeenCalledTimes(2)
  })
})

describe('NumberInput · keypad and lost Pencil', () => {
  afterEach(() => localStorage.clear())

  it('a finger trying to write after a pen was used points to the keypad toggle', () => {
    localStorage.setItem(PEN_SEEN_KEY, '2026-10-01')
    const { rec, pad } = setup([{ digit: 4 }])
    notePenContact(false, performance.now() - 10_000)
    act(() => replayStrokes(pad, handwriteNumber('4', { x: 40, y: 0, w: 100, h: H }, { pointerType: 'touch' })))
    expect(rec.calls).toHaveLength(0)
    expect(screen.getByRole('status')).toHaveTextContent('¿Sin lápiz? ¡Toca aquí!')
    fireEvent.click(screen.getByRole('button', { name: 'Usar el teclado de números' }))
    expect(screen.getByRole('group', { name: 'Teclado de números' })).toBeInTheDocument()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('keypadPosition="right" puts a 3×4 keypad beside the pad', () => {
    render(<NumberInput value={null} onChange={() => {}} onSubmit={() => {}} keypadPosition="right" ariaLabel="r" />)
    fireEvent.click(screen.getByRole('button', { name: 'Usar el teclado de números' }))
    const keys = within(screen.getByRole('group', { name: 'Teclado de números' })).getAllByRole('button').map((b) => b.getAttribute('aria-label'))
    expect(keys.slice(0, 3)).toEqual(['1', '2', '3']) // grid layout: 1 2 3 / 4 5 6 / 7 8 9 / ⌫ 0 ✓
    expect(keys.slice(9)).toEqual(['Borrar', '0', 'Comprobar'])
  })
})

describe('NumberInput · a press on a box moves the keypad only for a real tap', () => {
  afterEach(() => localStorage.clear())

  function twoBoxes() {
    localStorage.setItem(PEN_SEEN_KEY, '2026-10-01') // a pen was used: fingers tap, they do not write
    render(
      <InkProvider recognizer={scriptedRecognizer([])}>
        <Probe />
        <NumberInput value={null} onChange={() => {}} onSubmit={() => {}} ariaLabel="A" />
        <NumberInput value={null} onChange={() => {}} onSubmit={() => {}} ariaLabel="B" />
      </InkProvider>,
    )
    return { a: screen.getByRole('textbox', { name: 'A' }), b: screen.getByRole('textbox', { name: 'B' }) }
  }

  it('a finger tap on the other box takes the focus and the keypad', () => {
    const { a, b } = twoBoxes()
    a.focus()
    notePenContact(false, performance.now() - 10_000)
    fireEvent.pointerDown(b, { pointerType: 'touch', isPrimary: true })
    expect(document.activeElement).toBe(b)
  })

  it('a touch during pen contact (a palm on the neighbouring box) does not move the keypad', () => {
    const { a, b } = twoBoxes()
    a.focus()
    notePenContact(true)
    fireEvent.pointerDown(b, { pointerType: 'touch', isPrimary: true })
    expect(document.activeElement).toBe(a)
    notePenContact(false)
  })
})

/** Sets the answer preference to the keypad for this subtree (the child's own setting, as the adult would store it). */
function KeypadPreference() {
  const { setPreferred } = useInputMode()
  useEffect(() => { setPreferred('keypad') }, [setPreferred])
  return null
}

describe('NumberInput · keypad mode: the keypad follows the box the child taps', () => {
  afterEach(() => localStorage.clear())

  function twoKeypadBoxes() {
    const onA = vi.fn()
    const onB = vi.fn()
    function Two() {
      const [a, setA] = useState<number | null>(null)
      const [b, setB] = useState<number | null>(null)
      return (
        <>
          <NumberInput value={a} onChange={(x) => { onA(x); setA(x) }} onSubmit={() => {}} ariaLabel="A" />
          <NumberInput value={b} onChange={(x) => { onB(x); setB(x) }} onSubmit={() => {}} ariaLabel="B" />
        </>
      )
    }
    render(
      <InkProvider recognizer={scriptedRecognizer([])}>
        <KeypadPreference />
        <Two />
      </InkProvider>,
    )
    return { a: screen.getByRole('textbox', { name: 'A' }), b: screen.getByRole('textbox', { name: 'B' }), onA, onB }
  }

  it('a finger tap on the other box moves the keypad to it: its digits go to that box', () => {
    const { a, b, onA, onB } = twoKeypadBoxes()
    notePenContact(false, performance.now() - 10_000) // no pen contact just before: the touches are fingers
    fireEvent.pointerDown(a, { pointerType: 'touch', isPrimary: true })
    fireEvent.pointerDown(b, { pointerType: 'touch', isPrimary: true })
    expect(document.activeElement).toBe(b)
    fireEvent.click(within(screen.getByRole('group', { name: 'Teclado de números' })).getByRole('button', { name: '7' }))
    expect(onB).toHaveBeenLastCalledWith(7)
    expect(onA).not.toHaveBeenCalled()
  })

  it('a second finger on the other box (not the primary pointer) leaves the keypad where it was', () => {
    const { a, b, onA, onB } = twoKeypadBoxes()
    notePenContact(false, performance.now() - 10_000)
    fireEvent.pointerDown(a, { pointerType: 'touch', isPrimary: true })
    fireEvent.pointerDown(b, { pointerType: 'touch', isPrimary: false })
    expect(document.activeElement).toBe(a)
    fireEvent.click(within(screen.getByRole('group', { name: 'Teclado de números' })).getByRole('button', { name: '4' }))
    expect(onA).toHaveBeenLastCalledWith(4)
    expect(onB).not.toHaveBeenCalled()
  })
})

describe('NumberInput · writing over a doubtful digit', () => {
  // 1 read at 0.6 with 7 as a close second: a confusable pair with a narrow margin, so the digit is in doubt.
  const doubtful1 = { digit: 1, confidence: 0.6, alternatives: [1, 7] }

  it('a tap on a doubtful digit opens the alternatives and does not erase it, pen or finger', () => {
    const { onChange, pad } = setup([doubtful1])
    write(pad, '1')
    idle()
    act(() => tap(pad, 90, 60))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(onChange).toHaveBeenLastCalledWith(1)
    act(() => tap(pad, 90, 60, 'touch'))
    expect(onChange).toHaveBeenLastCalledWith(1)
  })

  it('«Escribirlo otra vez» in the alternatives erases the doubtful digit so it can be written again', () => {
    const { onChange, pad } = setup([doubtful1])
    write(pad, '1')
    idle()
    act(() => tap(pad, 90, 60))
    fireEvent.click(screen.getByRole('button', { name: 'Escribirlo otra vez' }))
    expect(onChange).toHaveBeenLastCalledWith(null)
    expect(within(pad).queryByText('1')).toBeNull()
  })

  it('a new stroke written over a doubtful digit replaces it: only the new ink is recognised', () => {
    const { rec, onChange, pad } = setup([doubtful1, { digit: 7 }])
    write(pad, '1')
    idle()
    const over = handwriteNumber('7', { x: 40, y: 0, w: 100, h: H }, { seed: 5 })
    act(() => replayStrokes(pad, over))
    idle()
    const last = rec.calls[rec.calls.length - 1]
    expect(last.strokes).toHaveLength(over.length)
    expect(onChange).toHaveBeenLastCalledWith(7)
  })
})

describe('NumberInput · a low-confidence digit is in doubt until confirmed', () => {
  it('a doubtful digit is held for confirmation; a confident one is not', () => {
    const { pad } = setup([{ digit: 4, confidence: 0.95 }, { digit: 7, confidence: 0.4 }])
    write(pad, '47')
    idle()
    expect(learning.uncertain()).toBe(1)
    expect(learning.uncertainDigits()).toEqual([7])
    act(() => { expect(learning.requestConfirm()).toBe(true) })
    act(() => learning.confirmDoubts())
    expect(learning.uncertain()).toBe(0)
  })

  it('a rewritten number clears the doubt for the pad', () => {
    const { pad } = setup([{ digit: 7, confidence: 0.4 }, { digit: 7, confidence: 0.95 }])
    write(pad, '7')
    idle()
    expect(learning.uncertain()).toBe(1)
    // A new handwritten number replaces the old ink: its recognition decides again.
    act(() => { fireEvent.keyDown(pad, { key: 'Backspace' }) })
    write(pad, '7')
    idle()
    expect(learning.uncertain()).toBe(0)
  })
})
