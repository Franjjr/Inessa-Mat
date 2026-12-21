import { createRng, randInt, shuffle } from '@/engine/rng'
import type { SubjectId } from '@/types'
import { stories, type Story } from './stories'

const money = (n: number) => (n / 100).toFixed(2).replace('.', ',') + ' €'
const time = (n: number) => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')
const decimal = (n: number) => (n / 100).toFixed(2).replace('.', ',')
export function maths(grade: number, idx: number, seed: number): Story {
  const rng = createRng(seed)
  const int = (lo: number, hi: number) => randInt(rng, lo, hi)
  const count = grade <= 2 ? 3 : 4
  const steps = [
    [1, 2, 1],
    [2, 5, 10],
    [3, 15, 20],
    [25, 15, 4],
    [5, 10, 3],
    [2, 5, 15],
  ]
  const step = steps[grade - 1][idx]
  const start = [
    [int(1, 6), int(1, 5), int(2, 6)],
    [int(6, 29), int(1, 7) * 5, int(10, 70)],
    [int(5, 12), int(8, 15) * 60, int(2, 7) * 20],
    [int(2, 12) * 25, int(8, 16) * 60 + 30, int(2, 6) * 2],
    [int(10, 85), int(1, 5) * 10, int(2, 8)],
    [-int(1, 5), int(5, 17) * 5, int(7, 15) * 60 + 45],
  ][grade - 1][idx]
  const values = Array.from({ length: count }, (_, i) => start + i * step)
  const last = values.at(-1)!
  const base = (title: string, hint: string, format: (n: number) => string = String, unit = ''): Story => {
    const after = format(last + step)
    return {
      title,
      pieces: values.map(format),
      hint,
      question: '¿Qué viene después si mantienes el salto?',
      answer: after,
      other: format(last + 2 * step),
      why:
        'Entre cada dos tarjetas hay un salto de ' +
        step +
        unit +
        '. Después de ' +
        format(last) +
        ' viene ' +
        after +
        '.',
    }
  }
  switch (grade * 10 + idx) {
    case 10:
      return base('Del número menor al mayor', 'Busca el que aparece primero al contar.')
    case 11:
      return base('Cuenta de dos en dos', 'Empieza por la cantidad más pequeña.')
    case 12:
      return base('De menos puntos a más', 'Toca un punto cada vez y cuenta.', (n) => '●'.repeat(n))
    case 20:
      return base('El camino de las parejas', 'Empieza por el menor y suma dos cada vez.')
    case 21:
      return base('La rana salta de cinco en cinco', 'Empieza por la piedra de menor valor.')
    case 22:
      return base('Construye decenas de menor a mayor', 'Cada paso suma una decena.')
    case 30:
      return base('El tren de tres en tres', 'Busca el número menor. Cada vagón añade tres.')
    case 31:
    case 41:
    case 62:
      return base(
        'Ordena las salidas del mismo día',
        'Busca la salida más temprana. Una hora tiene sesenta minutos.',
        time,
        ' minutos',
      )
    case 32:
    case 40:
      return base(
        'Ordena los precios de menor a mayor',
        'Compara primero los euros y después los céntimos.',
        money,
        ' céntimos',
      )
    case 42:
      return {
        ...base('Ordena las cajas por cantidad de lápices', 'Resuelve cada cuenta. Empieza por el menor resultado.'),
        pieces: values.map((n, i) => [String(n), n / 2 + ' × 2', n - 4 + ' + 4', n + 3 + ' − 3'][i]),
        question: '¿Cuántos lápices habría en la caja siguiente si se mantiene el salto?',
        answer: String(last + step),
        other: String(last + step + 1),
        why: 'Cada caja tiene cuatro lápices más. A ' + last + ' le sumamos cuatro.',
      }
    case 50:
      return {
        ...base('Ordena los decimales de menor a mayor', 'Compara décimas y después centésimas.', decimal),
        why: 'Sumamos cinco centésimas. Después de ' + decimal(last) + ' viene ' + decimal(last + step) + '.',
      }
    case 51:
      return {
        ...base(
          'De la parte más pequeña a la mayor del mismo pastel',
          'Todos los trozos se comparan con el mismo entero.',
          (n) => n + ' %',
        ),
        question: '¿Qué fracción representa el 50 %?',
        answer: '1/2',
        other: '1/5',
        why: 'Cincuenta de cada cien es la mitad del pastel.',
      }
    case 52:
      return {
        ...base('Compara las distancias de menor a mayor', 'Expresa todas las medidas en metros.', (n) => n + ' m'),
        pieces: values.map((n, i) => (i % 2 ? n * 100 + ' cm' : n + ' m')),
        why:
          'Cada cien centímetros forman un metro. Las distancias crecen tres metros por paso. La siguiente es ' +
          (last + step) +
          ' m.',
      }
    case 60:
      return {
        ...base(
          'Del día más frío al más cálido',
          'En la recta numérica el frío queda a la izquierda.',
          (n) => n + ' °C',
          ' grados',
        ),
        question: 'Si baja un grado desde la temperatura más fría, ¿qué marcará?',
        answer: start - 1 + ' °C',
        other: start + 1 + ' °C',
        why: 'Bajar un grado es moverse una posición a la izquierda, también bajo cero.',
      }
    case 61:
      return {
        ...base(
          'Ordena las partes del mismo entero de menor a mayor',
          'Convierte las fracciones y los decimales en porcentajes.',
        ),
        pieces: values.map((n, i) => [n + ' %', n + '/100', decimal(n), n / 5 + '/20'][i]),
        question: '¿Qué porcentaje representa la parte más grande?',
        answer: last + ' %',
        other: last - 5 + ' %',
        why: 'Cada veinteavo equivale al cinco por ciento. ' + last / 5 + ' veinteavos equivalen al ' + last + ' %.',
      }
    default:
      throw new Error('Curso o reto fuera del recorrido')
  }
}
export function round(g: number, id: SubjectId, index: number, seed: number) {
  const item = id === 'math' ? maths(g, index, seed) : stories[id][g - 1][index]
  const rng = createRng(seed)
  const tiles = shuffle(rng, item.pieces)
  if (tiles.every((t, i) => t === item.pieces[i])) tiles.push(tiles.shift()!)
  return { ...item, tiles, options: shuffle(rng, [item.answer, item.other]) }
}

export function swap(tiles: string[], a: number, b: number) {
  const result = [...tiles]
  result[a] = tiles[b]
  result[b] = tiles[a]
  return result
}
export function scrambled(pieces: string[], seed: number) {
  const [a, b] = shuffle(
    createRng(seed),
    pieces.map((_, i) => i),
  )
  return swap(pieces, a, b)
}
