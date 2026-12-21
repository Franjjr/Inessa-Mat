import { createRng, randInt, shuffle } from '@/engine/rng'
import type { SubjectId } from '@/types'
import { round } from '../mail/trail/logic'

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
export function activity(g: number, id: SubjectId, seed: number, number: number) {
  return round(g, id, number % 3, seed)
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
]
export const controls = [
  ['Quitar pantalla'],
  ['Acercar al sol'],
  ['Calentar', 'Enfriar'],
  ['Acercar imán'],
  ['Filtrar'],
  ['Conectar pila', 'Cerrar interruptor'],
]
export const answers = (seed: number, a: string, b: string) => shuffle(createRng(seed), [a, b])
