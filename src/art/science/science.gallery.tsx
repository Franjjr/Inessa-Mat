/* Galería de los dibujos de tema de Ciencias: /dev/gallery?only=src/art/science */
import type { GalleryEntry } from '@/dev/Gallery'
import { WaterCycleArt } from './WaterCycleArt'
import { WATER_LABEL_ZONES, type WaterZone } from './zones'

const NAMES: Record<string, string> = { evaporacion: 'Evaporación', condensacion: 'Condensación', precipitacion: 'Precipitación', recogida: 'Recogida' }
const TITLE = 'El ciclo del agua'
const hole = (z: WaterZone) => (
  <span style={{ display: 'inline-block', minWidth: 120, minHeight: 36, border: '3px dashed var(--c-ink)', borderRadius: 12, background: '#fff' }} aria-label={`hueco ${z}`} />
)

const entries: GalleryEntry[] = [
  { title: 'WaterCycleArt · completo, sin etiquetas', width: 760, render: () => <WaterCycleArt title={TITLE} /> },
  { title: 'WaterCycleArt · con las cuatro etiquetas', width: 760, render: () => <WaterCycleArt title={TITLE} labels={NAMES} /> },
  { title: 'WaterCycleArt · con huecos (slot)', width: 760, render: () => <WaterCycleArt title={TITLE} slot={(z) => (WATER_LABEL_ZONES.includes(z) ? hole(z) : null)} /> },
  { title: 'WaterCycleArt · cuento paso a paso (sol, mar, evaporación)', width: 760, render: () => <WaterCycleArt title={TITLE} show={['sol', 'mar', 'evaporacion']} labels={{ evaporacion: 'Evaporación' }} /> },
  { title: 'WaterCycleArt · foco en condensación (fallo)', width: 760, render: () => <WaterCycleArt title={TITLE} focus="condensacion" labels={NAMES} /> },
  { title: 'WaterCycleArt · foco en recogida (fallo)', width: 760, render: () => <WaterCycleArt title={TITLE} focus="recogida" labels={NAMES} /> },
  { title: 'WaterCycleArt · pequeño (480 px)', width: 480, render: () => <WaterCycleArt title={TITLE} labels={NAMES} /> },
]

export default entries
