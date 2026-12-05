/* El dibujo del tema de una pregunta de Ciencias: el ciclo del agua o las capas de la atmósfera. Las vistas no saben cuál
   es: le pasan el tema y las zonas como texto. AtmosphereArt aún no dibuja nada (Tarea 11): `hasArt` dice si hay dibujo, y
   las vistas que lo necesitan (sci-label) cambian a una lista de casillas. Al llegar el dibujo, `hasArt('atm')` pasa a true. */
import type { ReactNode } from 'react'
import { scienceTopic, termLabels } from '@/content'
import type { ScienceTopic } from '@/types'
import { AtmosphereArt, ATM_LABEL_ZONES, WATER_LABEL_ZONES, WaterCycleArt, type AtmZone, type WaterZone } from '@/art/science'
import s from './Ciencias.module.css'

const TITLE: Record<ScienceTopic, string> = { agua: 'El ciclo del agua', atm: 'Las capas de la atmósfera' }

/** The names on the zones of the topic's drawing, from its terms (the only list of names of the topic, src/content/ciencias):
    to explain the drawing after a mistake. A topic without content yet has none. */
export const zoneLabelsOf = (topic: ScienceTopic): Record<string, string> => {
  const def = scienceTopic(topic)
  return def ? termLabels(def) : {}
}

/** Does the topic have a drawing yet? */
export const hasArt = (topic: ScienceTopic): boolean => topic === 'agua'

/** The zones of the topic that can hold a label or a gap, in drawing order. */
export const labelZonesOf = (topic: ScienceTopic): string[] => (topic === 'agua' ? WATER_LABEL_ZONES : ATM_LABEL_ZONES)

export interface ScienceArtProps {
  topic: ScienceTopic
  show?: string[] | 'all'
  /** The zone a mistake points at. */
  focus?: string | null
  labels?: Record<string, string>
  slot?: (zone: string) => ReactNode
  /** Widest the drawing gets, in px (it keeps the room it has when the screen is narrower). */
  maxWidth?: number
}

export function ScienceArt({ topic, show, focus, labels, slot, maxWidth = 520 }: ScienceArtProps) {
  if (!hasArt(topic)) return null
  const title = TITLE[topic]
  return (
    <div className={s.art} style={{ maxWidth }}>
      {topic === 'agua' ? (
        <WaterCycleArt title={title} show={show as WaterZone[] | 'all'} focus={focus as WaterZone | null} labels={labels} slot={slot} />
      ) : (
        <AtmosphereArt title={title} show={show as AtmZone[] | 'all'} focus={focus as AtmZone | null} labels={labels} slot={slot} />
      )}
    </div>
  )
}
