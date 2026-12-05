/* Zonas de los dibujos de Ciencias. Cada lista vive aquí y en ningún otro sitio. */
import type { ReactNode } from 'react'

export type WaterZone = 'sol' | 'mar' | 'evaporacion' | 'condensacion' | 'precipitacion' | 'recogida' | 'montana' | 'rio' | 'subterranea'
export type AtmZone = 'troposfera' | 'estratosfera' | 'mesosfera' | 'termosfera' | 'exosfera' | 'tierra'

export interface ScienceArtProps<Z extends string> {
  /** Zonas encendidas (las demás, tenues). Por defecto 'all'. */
  show?: Z[] | 'all'
  /** Zona señalada con un anillo pulsante (al fallar). */
  focus?: Z | null
  /** Texto dentro de la etiqueta de la zona; sin entrada = sin etiqueta. */
  labels?: Partial<Record<Z, string>>
  /** Contenido interactivo en la etiqueta (huecos de sci-label). */
  slot?: (zone: Z) => ReactNode
  /** <title> accesible. */
  title: string
}

/** Las cuatro zonas del ciclo que llevan etiqueta, en el orden del ciclo. */
export const WATER_LABEL_ZONES: WaterZone[] = ['evaporacion', 'condensacion', 'precipitacion', 'recogida']
/** Las cinco capas, de abajo arriba. */
export const ATM_LABEL_ZONES: AtmZone[] = ['troposfera', 'estratosfera', 'mesosfera', 'termosfera', 'exosfera']

/** Centro de cada etiqueta del ciclo del agua, en unidades del viewBox 1000×620. */
export const WATER_ANCHORS: Partial<Record<WaterZone, { x: number; y: number }>> = {
  evaporacion: { x: 285, y: 160 },
  condensacion: { x: 330, y: 40 },
  precipitacion: { x: 800, y: 62 },
  recogida: { x: 450, y: 335 },
}
