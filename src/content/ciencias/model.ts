/* Un tema de Ciencias como datos: sus nombres (la única lista del tema), el cuento, la explicación modelo y el banco de
   preguntas. Añadir un tema = escribir uno de estos (spec §2). */
import type { ScienceBank } from '@/engine/ciencias/bank'
import type { ScienceTopic, StoryDef } from '@/types'

export interface ScienceTerm {
  /** Stable id (the idea of the skill `cie:<topic>:<id>`). */
  id: string
  /** The name the school uses, in lower case («evaporación»): the answer of the questions and the label of the drawing. */
  name: string
  /** The zone of the drawing it labels (src/art/science/zones.ts). */
  zone: string
  /** What happens there, in one sentence for the child. */
  idea: string
}

export interface ScienceTopicDef {
  id: 'cie-agua' | 'cie-atm'
  topic: ScienceTopic
  title: string
  art: 'agua' | 'atm'
  /** The steps or layers, in order: the only list of names of the topic. */
  terms: ScienceTerm[]
  /** The phrase that anchors the order («Sube, se junta, cae y vuelve»). */
  mnemonic: string
  /** The story with the drawing (id `<topic id>-cuento`). */
  story: StoryDef
  /** «Cuéntaselo a {pet}»: the model explanation, on the whole drawing. */
  explain: StoryDef
  /** What the child is asked in «Cuéntalo» ({pet} is her companion); without it, a line made from the title. */
  retell?: string
  bank: ScienceBank
}

/** A name as a label of the drawing: «evaporación» → «Evaporación». */
export const asLabel = (name: string): string => name.charAt(0).toLocaleUpperCase('es-ES') + name.slice(1)

/** The labels of the drawing of a topic, zone → name, in the order of its terms. */
export function termLabels(def: Pick<ScienceTopicDef, 'terms'>): Record<string, string> {
  return Object.fromEntries(def.terms.map((t) => [t.zone, asLabel(t.name)]))
}
