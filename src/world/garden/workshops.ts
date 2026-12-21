import { createRng, randInt, shuffle } from '@/engine/rng'
import { lesson, catalog } from '@/content/course'
import type { Stop } from './logic'

export function orchard(g: number, seed: number) {
  const rng = createRng(seed)
  const pick = (a: number, b: number) => randInt(rng, a, b)
  const cols = [0, 5, 4, 4, 4, 5, 5][g],
    rows = [0, 2, 3, 3, 4, 4, 4][g]
  const count = cols * rows
  const add = pick(2, 5),
    groups = pick(2, 3),
    n = pick(1, 3)
  const percent = pick(1, 4) * 20
  const price = pick(1, 3) * 5
  const orders: [number, string, string][] = [
    [add, 'Planta ' + add + ' flores.', 'Toca un hueco por cada flor.'],
    [groups * 3, 'Prepara ' + groups + ' ramos de 3 flores.', 'Cuenta de tres en tres.'],
    [
      n * 3,
      'Planta ' + n + ' de cada 4 huecos. Hay 12 en total.',
      'Haz tres grupos de cuatro y repite la cantidad en cada grupo.',
    ],
    [n * 4, 'Cubre ' + n + '/4 del jardín de 16 huecos.', 'Separa los 16 huecos en cuatro partes iguales.'],
    [percent / 5, 'Cubre el ' + percent + ' % de los 20 huecos.', 'Cada grupo de 4 flores vale un 20 %.'],
    [
      price,
      'Por cada 4 huecos planta ' + price / 5 + ' flores. Mantén la proporción en los 20 huecos.',
      'Hay cinco grupos de cuatro.',
    ],
  ]
  const [target, ask, hint] = orders[g - 1]
  return { cols, count, target, ask, hint }
}
// The illustration follows the concept, even when it is taught in a different year.
const labs: Record<string, number> = {
  'Partes de la planta': 1,
  'Las plantas crecen': 1,
  'Nutrición vegetal': 1,
  Fotosíntesis: 1,
  'Luz y sombra': 1,
  'El agua': 2,
  'Agua en movimiento': 2,
  'Cambios de estado': 2,
  'Ciclo del agua': 3,
  Magnetismo: 4,
  'Separar mezclas': 5,
  'Sustancias y mezclas': 5,
  Electricidad: 6,
  'Investigar con variables': 7,
  'Experimentos justos': 7,
  'Las plantas con flor': 8,
  'Cadenas alimentarias': 9,
  'Redes tróficas': 9,
}

// Use sequences only where the order is meaningful.
const timelines: Record<string, string[]> = {
  'Antes y después': ['Ayer', 'Hoy', 'Mañana'],
  'Partes del día': ['Mañana', 'Tarde', 'Noche'],
  'Del campo a casa': ['Sembrar', 'Cosechar', 'Vender la cosecha'],
  'Una línea del tiempo': ['Aprendí a andar', 'Empecé Primaria', 'Pasé a segundo'],
  Generaciones: ['Nació mi abuela materna', 'Nació mi madre', 'Nací yo'],
  'Transformar y vender': ['Cosechar trigo', 'Hacer harina', 'Hornear pan', 'Vender el pan'],
  'Sectores económicos': ['Recoger algodón', 'Tejer una camiseta', 'Vender la camiseta'],
  Arqueología: ['Localizar el yacimiento', 'Excavar con cuidado', 'Analizar los restos', 'Exponer los hallazgos'],
  'De generación en generación': ['Mi bisabuela nace', 'Nace su hija, mi abuela', 'Nace mi madre', 'Nazco yo'],
  'Las edades de la historia': ['Prehistoria', 'Edad Antigua', 'Edad Media', 'Edad Moderna', 'Edad Contemporánea'],
  'Edad de los Metales': ['Edad del Cobre', 'Edad del Bronce', 'Edad del Hierro'],
  'Paso a la Edad Moderna': [
    'Caída de Constantinopla',
    'Llegada de Colón a América',
    'Primera vuelta al mundo completada',
  ],
  'Al-Ándalus': ['Emirato dependiente', 'Califato de Córdoba', 'Reinos de taifas', 'Fin del reino nazarí de Granada'],
  'España en el siglo XIX': [
    'Invasión napoleónica',
    'Constitución de Cádiz',
    'Primera República',
    'Restauración borbónica',
  ],
  'España en el siglo XX': [
    'Segunda República',
    'Inicio de la Guerra Civil',
    'Fin de la Guerra Civil',
    'Constitución de 1978',
  ],
  'Conflictos mundiales': [
    'Inicio de la Primera Guerra Mundial',
    'Fin de la Primera Guerra Mundial',
    'Inicio de la Segunda Guerra Mundial',
    'Fin de la Segunda Guerra Mundial',
  ],
}
export function workshop(g: number, stop: Stop, seed: number) {
  const { id, index, level, visits } = stop
  const title = catalog(id, g)[index]
  if (id === 'math') {
    if (index === 0) {
      const field = orchard(g, seed)
      const start = randInt(createRng(seed + 19), 2, field.count - 5)
      const target = randInt(createRng(seed + 43), 2, 5)
      return {
        kind: 'plot' as const,
        title,
        field: {
          ...field,
          target,
          ask: 'Ya hay ' + start + ' flores. Planta las que faltan para llegar a ' + (start + target) + '.',
          hint: 'Cuenta desde ' + start + ' hasta ' + (start + target) + '. Toca un hueco por cada salto.',
          start,
        },
      }
    }
    if (
      (index === 8 && g === 2) ||
      (title === 'Fracción de una cantidad' && (g === 3 || g === 4)) ||
      (title === 'Porcentajes' && g === 5) ||
      (title === 'Proporcionalidad' && g === 6)
    ) {
      return { kind: 'plot' as const, title, field: { ...orchard(g, seed), start: 0 } }
    }
    const old = lesson(id, g, index, seed, visits, level)
    let q = old[0]
    for (let n = 1; n <= 12; n++) {
      q = lesson(id, g, index, seed + 1009 * n, visits, level)[0]
      if (!old.some((x) => x.prompt === q.prompt)) break
    }
    const op = [
      'Juntar colecciones',
      'Lo que queda',
      'La cantidad escondida',
      'Grupos iguales',
      'Elige cómo resolverlo',
      'La balanza',
      'La tienda',
    ].includes(title)
      ? /^\d+ ([+−×÷]) \d+/.exec(q.why)?.[1]
      : undefined
    const operators = ['+', '−', ...(g > 2 ? ['×'] : []), ...(g > 4 || op === '÷' ? ['÷'] : [])]
    return {
      kind: 'number' as const,
      title,
      q,
      operation: op && operators.includes(op) && !q.prompt.includes(op) ? op : undefined,
      operators,
    }
  }
  const lab = id === 'science' ? labs[title] : undefined
  if (lab && visits % 2 === 0) return { kind: 'lab' as const, title, lab }
  // Use the transfer clue on the first visit and return to the original on alternate visits.
  const cards = lesson(id, g, index, seed + 379, visits % 2 === 0 ? 1 : 0)
  const reverse = visits % 2 === 1
  const pairs = cards.map((q) => {
    const backwards = q.why.startsWith(q.answer + ' → ')
    return reverse === backwards ? [q.prompt, q.answer] : [q.answer, q.prompt]
  })
  const rng = createRng(seed + 93)
  const timeline = id === 'history' && visits % 2 === 0 ? timelines[title] : undefined
  const phrase =
    (id === 'language' || id === 'english') && visits % 3 === 2
      ? pairs.find(([, b]) => b.length >= 3 && b.length < 35)
      : undefined
  if (timeline || phrase) {
    const words = phrase?.[1].includes(' ')
    const pieces = timeline ?? (words ? phrase![1].split(' ') : Array.from(phrase![1]))
    const tiles = shuffle(rng, pieces)
    if (tiles.every((t, i) => t === pieces[i])) tiles.push(tiles.shift()!)
    return {
      kind: 'order' as const,
      title,
      tiles,
      pieces,
      joiner: timeline ? ' → ' : words ? ' ' : '',
      task: timeline ? 'Ordena desde lo primero hasta lo último.' : phrase![0],
      english: id === 'english' && !reverse,
      listenEnglish: id === 'english' && reverse,
    }
  }
  const rows = shuffle(rng, pairs.slice(g <= 2 ? 1 : 0))
  return {
    kind: 'pairs' as const,
    title,
    rows,
    choices: shuffle(
      rng,
      rows.map((r) => r[1]),
    ),
    reverse,
    tip: cards[0].tip,
  }
}
export const experiments = [
  [
    'La luz del semillero',
    'Retira la pantalla para que la planta reciba luz.',
    'Sin pantalla, los rayos llegan a las hojas.',
    '¿Qué parte recibe la luz?',
    'Las hojas',
    'La maceta',
  ],
  [
    'Del hielo al agua',
    'Acerca el hielo al sol para que se derrita.',
    'El hielo se convierte en agua líquida al calentarse.',
    '¿Cómo se llama el cambio?',
    'Fusión',
    'Congelación',
  ],
  [
    'El viaje de una gota',
    'Calienta el agua y después enfría el vapor.',
    'El agua se evapora y al enfriarse el vapor forma gotas.',
    '¿Qué forma las gotas en la nube?',
    'Condensación',
    'Evaporación',
  ],
  [
    'El imán del taller',
    'Acerca el imán a los dos objetos.',
    'El clip de hierro se mueve hacia el imán. La madera queda donde estaba.',
    '¿Qué objeto se movió?',
    'El clip de hierro',
    'El bloque de madera',
  ],
  [
    'Separar una mezcla',
    'Pasa la mezcla de arena y agua por el filtro.',
    'El agua atraviesa el filtro y la arena se queda en él.',
    '¿Qué quedaría disuelto si añadiéramos poca sal al agua?',
    'La sal',
    'La arena',
  ],
  [
    'El farol del jardín',
    'Conecta la pila y cierra el interruptor.',
    'Cuando hay un camino cerrado, la corriente enciende la luz.',
    '¿Qué pasará al abrir el interruptor?',
    'La luz se apagará',
    'La luz brillará más',
  ],
  [
    'Dos macetas',
    'Cambia solo la luz de una maceta.',
    'Las dos reciben la misma agua. Así podemos investigar el efecto de la luz.',
    '¿Qué debes mantener igual en las dos macetas?',
    'El agua',
    'La luz',
  ],
  [
    'El viaje del polen',
    'Lleva el polen de una flor a otra.',
    'Transportar polen hasta otra flor es polinización.',
    '¿Qué acaba de ocurrir?',
    'Polinización',
    'Germinación',
  ],
  [
    'En la pradera',
    'Retira la hierba de esta cadena.',
    'El conejo se alimenta directamente de la hierba. El zorro se alimenta del conejo.',
    '¿Quién pierde su alimento directamente?',
    'El conejo',
    'El zorro',
  ],
]
export const controls = [
  ['Quitar pantalla'],
  ['Acercar al sol'],
  ['Calentar', 'Enfriar'],
  ['Acercar imán'],
  ['Filtrar'],
  ['Conectar pila', 'Cerrar interruptor'],
  ['Dar sombra'],
  ['Mover la abeja'],
  ['Retirar hierba'],
]
export const answers = (seed: number, a: string, b: string) => shuffle(createRng(seed), [a, b])
