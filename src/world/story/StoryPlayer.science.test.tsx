import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ChildProfile, StoryDef } from '@/types'
import StoryPlayer from './StoryPlayer'

const speechMock = vi.hoisted(() => ({ say: vi.fn(), stop: vi.fn() }))
vi.mock('@/audio', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/audio')>()
  return { ...actual, speech: { ...actual.speech, say: speechMock.say, stop: speechMock.stop } }
})

const settings = { sound: true, voice: true, storyVoice: true }
vi.mock('@/data', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/data')>()
  const child = { id: 'c1', nickname: 'Inessa', gender: 'f', companion: { species: 'dragon', gender: 'm', name: 'Chispa' } }
  return { ...actual, useActiveChild: () => ({ child: { ...child, settings } as unknown as ChildProfile, loading: false, setActiveChild: () => {} }) }
})

// Characters are not under test; the background shows as a marker. The science drawing is the real one.
vi.mock('@/art', () => ({
  Character: () => null, CompanionArt: () => null, Predicament: () => null,
  WorldBackground: ({ id }: { id: string }) => <div data-testid="world-bg" data-id={id} />,
}))

const cast = [{ id: 'lumi' as const, pose: 'idle' as const, position: 'left' as const }]
const story: StoryDef = {
  id: 'sci',
  title: 'El agua',
  scenes: [
    { background: 'sky', cast, diagram: { art: 'agua', show: ['sol', 'mar'] }, lines: [{ speaker: 'lumi', text: 'Mira el mar.' }] },
    {
      background: 'sky', cast,
      diagram: { art: 'agua', show: ['sol', 'mar', 'evaporacion'], labels: { evaporacion: 'Evaporación' } },
      lines: [{
        speaker: 'lumi', text: '¿Qué le pasa al agua con el calor?',
        predict: { options: ['Sube', 'Se queda', 'Se congela'], answer: 0, reveal: 'Sube como vapor.' },
      }],
    },
    { background: 'home', cast, lines: [{ speaker: 'lumi', text: 'Fin.' }] },
  ],
}

const lit = (zone: string) => document.querySelector(`[data-zone="${zone}"]`)?.getAttribute('data-on')
const stage = () => screen.getByRole('button', { name: 'Seguir la historia' })

beforeEach(() => {
  speechMock.say.mockReset()
  speechMock.stop.mockReset()
  speechMock.say.mockImplementation(() => Promise.resolve())
  settings.voice = true
  settings.storyVoice = true
})

describe('StoryPlayer · cuento de Ciencias', () => {
  it('a scene with a diagram draws it (only the zones in show lit) and not the world background', () => {
    render(<StoryPlayer story={story} onDone={() => undefined} />)
    expect(screen.queryByTestId('world-bg')).toBeNull()
    expect(lit('sol')).toBe('true')
    expect(lit('mar')).toBe('true')
    expect(lit('evaporacion')).toBe('false')
  })

  it('the next scene lights the new zones on the same drawing', () => {
    render(<StoryPlayer story={story} onDone={() => undefined} />)
    const before = document.querySelector('[data-zone="evaporacion"]')
    fireEvent.click(stage())
    expect(lit('evaporacion')).toBe('true')
    expect(document.querySelector('[data-zone="evaporacion"]')).toBe(before)
    expect(screen.getByText('Evaporación')).toBeInTheDocument()
  })

  it('a scene without diagram goes back to its background', async () => {
    render(<StoryPlayer story={story} onDone={() => undefined} />)
    fireEvent.click(stage())
    fireEvent.click(await screen.findByRole('button', { name: 'Se queda' }))
    fireEvent.click(stage())
    expect(await screen.findByTestId('world-bg')).toHaveAttribute('data-id', 'home')
    expect(document.querySelector('[data-zone]')).toBeNull()
  })

  it('a predict line does not advance with a tap on the stage until an option is chosen', async () => {
    const onDone = vi.fn()
    render(<StoryPlayer story={story} onDone={onDone} />)
    fireEvent.click(stage())
    expect(await screen.findByText('¿Qué le pasa al agua con el calor?')).toBeInTheDocument()
    fireEvent.click(stage())
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(screen.getByText('¿Qué le pasa al agua con el calor?')).toBeInTheDocument()
    expect(screen.queryByText('Fin.')).toBeNull()
    expect(onDone).not.toHaveBeenCalled()
  })

  it('choosing the right option shows and says the reveal with «¡Eso es!», then the next tap goes on', async () => {
    render(<StoryPlayer story={story} onDone={() => undefined} />)
    fireEvent.click(stage())
    speechMock.say.mockClear()
    fireEvent.click(await screen.findByRole('button', { name: 'Sube' }))
    expect(await screen.findByText('¡Eso es! Sube como vapor.')).toBeInTheDocument()
    expect(speechMock.say).toHaveBeenCalledTimes(1)
    expect(speechMock.say.mock.calls[0][0]).toBe('¡Eso es! Sube como vapor.')
    expect(screen.queryByRole('button', { name: 'Se queda' })).toBeNull()
    fireEvent.click(stage())
    expect(await screen.findByText('Fin.')).toBeInTheDocument()
  })

  it('a wrong option says «¡Mira! » before the reveal (never «¡Casi!»)', async () => {
    render(<StoryPlayer story={story} onDone={() => undefined} />)
    fireEvent.click(stage())
    fireEvent.click(await screen.findByRole('button', { name: 'Se congela' }))
    expect(await screen.findByText('¡Mira! Sube como vapor.')).toBeInTheDocument()
  })

  it('without speech the story completes by tapping, and nothing is reported', async () => {
    settings.voice = false
    const onDone = vi.fn()
    render(<StoryPlayer story={story} onDone={onDone} />)
    expect(speechMock.say).not.toHaveBeenCalled()
    fireEvent.click(stage())
    fireEvent.click(await screen.findByRole('button', { name: 'Se queda' }))
    fireEvent.click(stage())
    await act(async () => { fireEvent.click(stage()) })
    expect(onDone).toHaveBeenCalledTimes(1)
    expect(speechMock.say).not.toHaveBeenCalled()
  })
})
