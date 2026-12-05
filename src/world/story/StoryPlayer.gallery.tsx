/* Gallery: the prologue and a rescue scene in iPad landscape and portrait frames, and the Ciencias story scene by scene. */
import type { GalleryEntry } from '@/dev/Gallery'
import { getStory, scienceTopic } from '@/content'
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

/** «El viaje de Gotita» (Ciencias) from each of its scenes, so every scene can be seen without playing the ones before it,
    and the model explanation. Short tablet (the tightest) and laptop. */
const agua = scienceTopic('cie-agua')
const fromScene = (story: StoryDef, i: number): StoryDef => ({ ...story, scenes: story.scenes.slice(i) })
const SCIENCE_FRAMES = [{ name: 'tablet corta', width: 1000, height: 490 }, { name: 'portátil', width: 1280, height: 800 }]

if (agua) {
  const runs = [
    ...agua.story.scenes.map((_, i) => ({ name: `escena ${i + 1}`, story: fromScene(agua.story, i) })),
    { name: 'explicación', story: agua.explain },
  ]
  entries.push(
    ...SCIENCE_FRAMES.flatMap((frame) => runs.map((run) => ({
      title: `StoryPlayer ciencias agua ${run.name} · ${frame.name}`,
      width: frame.width,
      height: frame.height,
      background: 'var(--c-bg)',
      render: () => <StoryPlayer story={run.story} onDone={() => undefined} />,
    }))),
  )
}

export default entries
