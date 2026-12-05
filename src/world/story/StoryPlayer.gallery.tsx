/* Gallery: the prologue and a rescue scene in iPad landscape and portrait frames. */
import type { GalleryEntry } from '@/dev/Gallery'
import { getStory } from '@/content'
import type { StoryDef } from '@/types'
import StoryPlayer from './StoryPlayer'

const IDS = ['prologue', 'w1-rescue']
const FRAMES = [
  { name: 'ipad', width: 1180, height: 820 },
  { name: 'ipad-portrait', width: 820, height: 1180 },
]

const entries: GalleryEntry[] = FRAMES.flatMap((frame) =>
  IDS.map((id) => ({
    title: `StoryPlayer ${id} · ${frame.name}`,
    width: frame.width,
    height: frame.height,
    background: 'var(--c-bg)',
    render: () => {
      const story = getStory(id)
      return story ? <StoryPlayer story={story} onDone={() => undefined} /> : <p>Sin historia {id}</p>
    },
  })),
)

/** A short Ciencias story: the drawing takes the stage, new zones light up and one line stops to predict. */
const WATER_STORY: StoryDef = {
  id: 'gallery-agua',
  title: 'El viaje de una gota',
  scenes: [
    {
      background: 'sky',
      cast: [{ id: 'lumi', pose: 'talk', position: 'left' }, { id: 'companion', pose: 'idle', position: 'right' }],
      diagram: { art: 'agua', show: ['sol', 'mar'] },
      lines: [{ speaker: 'lumi', text: 'Esta gota vive en el mar, bajo el Sol.' }],
    },
    {
      background: 'sky',
      cast: [{ id: 'lumi', pose: 'idle', position: 'left' }, { id: 'companion', pose: 'idle', position: 'right' }],
      diagram: { art: 'agua', show: ['sol', 'mar', 'evaporacion', 'condensacion'], labels: { evaporacion: 'Evaporación' } },
      lines: [{
        speaker: 'lumi',
        text: 'El Sol calienta el agua del mar. ¿Qué crees que le pasa a la gota?',
        predict: { options: ['Sube al cielo', 'Se queda quieta', 'Se hace hielo'], answer: 0, reveal: 'El calor la convierte en vapor y sube.' },
      }],
    },
    {
      background: 'sky',
      cast: [{ id: 'lumi', pose: 'happy', position: 'left' }, { id: 'companion', pose: 'idle', position: 'right' }],
      diagram: { art: 'agua', show: 'all', labels: { evaporacion: 'Evaporación', condensacion: 'Condensación', precipitacion: 'Precipitación', recogida: 'Recogida' } },
      lines: [{ speaker: 'lumi', text: 'Arriba se enfría, se junta con otras y vuelve en forma de lluvia.' }],
    },
  ],
}

entries.push(
  ...[{ name: 'tablet corta', width: 1000, height: 490 }, { name: 'portátil', width: 1280, height: 800 }].map((frame) => ({
    title: `StoryPlayer ciencias agua · ${frame.name}`,
    width: frame.width,
    height: frame.height,
    background: 'var(--c-bg)',
    render: () => <StoryPlayer story={WATER_STORY} onDone={() => undefined} />,
  })),
)

export default entries
