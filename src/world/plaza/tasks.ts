import { createRng, pick, randInt, shuffle } from '@/engine/rng'
import type { Game } from './plan'

export type Task = {
  story: string
  instruction: string
  hint: string
  equation: string
  question: string
  answer: number
  why: string
  start: number[]
  target: number[]
  stock?: number
  tools?: number[]
  width?: number
  height?: number
  border?: boolean
  clock?: number
}
export const sum = (slots: number[]) => slots.reduce((a, b) => a + b, 0)
export const time = (minutes: number) => Math.floor(minutes / 60) + ':' + String(minutes % 60).padStart(2, '0')
const empty = (n: number) => Array<number>(n).fill(0)
export function fits(t: Task, slots: number[]) {
  if (t.target.length === 1 && t.start.length > 1) return sum(slots) === t.target[0]
  return slots.length === t.target.length && slots.every((n, i) => n === t.target[i])
}
export function generate(game: Game, grade: number, level: number, seed: number, recent: string[]) {
  const rng = createRng(seed)
  const int = (a: number, b: number) => randInt(rng, a, b)
  const plus = grade === 4 ? 1 : 0
  function make(): Task {
    switch (game) {
      case 'refugio': {
        const a = int(4, 7 + plus + level)
        const b = int(1, Math.min(a - 2, 3 + level))
        const leave = rng() < 0.5
        const n = leave ? a - b : a + b
        const reverse = level >= 2 && rng() < 0.55
        return {
          story: reverse
            ? `Después de que ${b === 1 ? 'un perro encuentre hogar' : b + ' perros encuentren hogar'}, quedan ${a} perros en el refugio.`
            : `Hay ${a} perros en el refugio. ${leave ? (b === 1 ? 'Uno se va con su familia.' : b + ' se van con sus familias.') : b === 1 ? 'Llega un cachorro.' : 'Llegan ' + b + ' cachorros.'}`,
          instruction: reverse ? 'Muestra cuántos había al principio.' : 'Deja en el patio los perros que hay ahora.',
          hint: reverse
            ? 'Devuelve al patio los que se fueron.'
            : leave
              ? 'Toca un perro por cada adopción.'
              : 'Añade uno por cada cachorro nuevo.',
          start: [a],
          target: [reverse ? a + b : n],
          equation: reverse ? `${a + b} − ${b} = ${a}` : `${a} ${leave ? '−' : '+'} ${b} = ${n}`,
          question: 'Si llega una pareja más al patio que has montado, ¿cuántos habrá?',
          answer: (reverse ? a + b : n) + 2,
          why: 'Una pareja son dos perros más.',
        }
      }
      case 'huerto':
      case 'reparto': {
        const share = game === 'reparto'
        const groups = int(2, Math.min(5, 3 + level))
        const each = int(2, Math.min(7, 3 + plus + level))
        const rest = share && level >= 2 ? int(1, groups - 1) : 0
        const n = groups * each + rest
        return {
          story: share
            ? `Los ${groups} conejos quieren compartir ${n} zanahorias enteras.`
            : `Vamos a plantar ${groups} hileras de ${each} fresas cada una.`,
          instruction: share
            ? 'Reparte por igual todo lo que puedas.'
            : 'Pon las mismas fresas en cada hilera, según el pedido.',
          hint: share
            ? 'Da una a cada conejo por turnos. Para si no alcanza para otra vuelta.'
            : `Completa primero una hilera de ${each}. Luego copia esa hilera.`,
          start: empty(groups),
          target: empty(groups).fill(each),
          stock: share ? n : undefined,
          equation: share
            ? `${n} ÷ ${groups} = ${each}${rest ? ' y '+(rest===1?'sobra 1':'sobran '+rest) : ''}`
            : `${groups} × ${each} = ${n}`,
          question: share
            ? rest
              ? '¿Cuántas faltan para dar una más a cada conejo?'
              : 'Si cada conejo se come una, ¿cuántas quedan entre todos?'
            : 'Si plantamos otra hilera igual, ¿cuántas fresas habrá en total?',
          answer: share ? (rest ? groups - rest : n - groups) : n + each,
          why: share
            ? rest
              ? `Para otra vuelta hacen falta ${groups}. Ya tienes ${rest}.`
              : `Se comen ${groups} en total.`
            : `La nueva hilera añade ${each} fresas.`,
        }
      }
      case 'pizza': {
        const n = pick(
          rng,
          [
            [4, 6],
            [4, 6, 8],
            [6, 8, 10],
            [8, 10, 12],
          ][level],
        )
        const taken = int(1, n - 1)
        const left = level > 0 && rng() < 0.5
        const k = left ? n - taken : taken
        return {
          story: left
            ? `De una pizza de ${n} porciones han pedido ${taken}. Marca las que quedan.`
            : `El pedido es de ${taken}/${n} de pizza. Todas las porciones son iguales.`,
          instruction: 'Toca las porciones que quieres marcar.',
          hint: left
            ? 'Deja sin marcar las que se llevan.'
            : 'El número de arriba indica cuántas marcas. El de abajo, en cuántas partes se cortó la pizza.',
          start: empty(n),
          target: [k],
          equation: `${k}/${n} de pizza`,
          question: '¿Cuántas porciones más debes marcar para completar la pizza?',
          answer: n - k,
          why: `La pizza entera tiene ${n} porciones. Ya marcaste ${k}.`,
        }
      }
      case 'torre': {
        const width = int(2, 4 + Math.min(level, 2)),
          height = int(2, 3 + Math.min(level, 2))
        const border = level > 0 && rng() < 0.6
        const area = width * height,
          perimeter = 2 * (width + height)
        return {
          width,
          height,
          border,
          story: `El patio del castillo mide ${width} pasos de ancho y ${height} de largo.`,
          instruction: border
            ? 'Construye la muralla. Marca solo los tramos del contorno.'
            : 'Cubre todo el patio con baldosas. Deja los bordes sin marcar.',
          hint: border
            ? 'Recorre los cuatro lados sin pintar el suelo.'
            : 'Rellena el suelo fila a fila. Cada baldosa es un cuadrado.',
          start: empty(area + perimeter),
          target: Array.from({ length: area + perimeter }, (_, i) => Number(border ? i >= area : i < area)),
          equation: border
            ? `${width} + ${height} + ${width} + ${height} = ${perimeter} pasos`
            : `${width} × ${height} = ${area} baldosas`,
          question: border
            ? 'Si dejamos dos tramos abiertos para la puerta, ¿cuántos quedan cerrados?'
            : 'Si añadimos una fila del mismo ancho, ¿cuántas baldosas habrá?',
          answer: border ? perimeter - 2 : area + width,
          why: border ? 'La puerta sustituye dos tramos.' : `La fila nueva tiene ${width} baldosas.`,
        }
      }
      case 'mercado':
      case 'horno':
      case 'viaje': {
        const money = game === 'mercado',
          trip = game === 'viaje'
        const clock = int(8, 12) * 60 + pick(rng, [0, 15, 30, 45])
        const bill = [10, 20, 20, 50][level]
        const price = int(2, bill - 1)
        const second = level >= 2 ? int(1, price - 1) : 0
        const grams = pick(rng, level ? [500, 750, 1000] : [250, 500])
        const have = int(1, grams / 50 - 1) * 50
        const duration = int(1, 3 + level + plus) * 15
        const goal = money ? bill - price : trip ? duration : grams - have
        const tools = money ? [1, 2, 5, 10, 20].filter((v) => v < bill) : trip ? [5, 10, 15, 30] : [50, 100, 200, 500]
        const extra = money ? 1 : trip ? 5 : 50
        return {
          clock: trip ? clock : undefined,
          tools,
          start: [0],
          target: [goal],
          story: money
            ? `Pago con ${bill} €. El pan cuesta ${price - second} €${second ? ' y la fruta ' + second + ' €' : ''}.`
            : trip
              ? `El autobús sale a las ${time(clock)} y llega a las ${time(clock + duration)}.`
              : `Para un pastel necesito ${grams === 1000 ? '1 kg' : grams + ' g'} de harina. Ya tengo ${have} g.`,
          instruction: money
            ? 'Prepara el cambio que me corresponde.'
            : trip
              ? 'Avanza el reloj hasta la llegada.'
              : 'Añade solo la harina que falta.',
          hint: money
            ? 'Suma los precios y cuenta desde el coste hasta el dinero entregado.'
            : trip
              ? 'En una hora hay 60 minutos. Avanza por cuartos de hora.'
              : 'Un kilo son 1000 gramos. Suma a la harina que ya tienes.',
          equation: money
            ? `${bill} − ${second ? '(' + (price - second) + ' + ' + second + ')' : price} = ${goal} €`
            : trip
              ? `${time(clock)} + ${goal} min = ${time(clock + goal)}`
              : `${have} g + ${goal} g = ${grams} g`,
          question: money
            ? 'Si pago con un euro más, ¿cuántos euros me devuelves?'
            : trip
              ? 'Con un atasco de cinco minutos, ¿cuántos minutos duraría el viaje?'
              : 'Para un pastel más grande necesito 50 g más. ¿Cuántos gramos tendría que añadir en total?',
          answer: goal + extra,
          why: money
            ? 'El precio sigue igual. Recibes un euro más y lo devuelves.'
            : trip
              ? 'Añade cinco minutos a la duración del viaje.'
              : 'La harina inicial sigue siendo la misma. Añade 50 g a lo que faltaba.',
        }
      }
    }
  }
  let task = make()
  for (let i = 0; i < 24 && recent.includes(signature(task)); i++) task = make()
  if (level && rng() < 0.6) {
    // Change the direction of the transfer question, not just its numbers.
    const n = sum(task.target)
    const groups = task.target.length
    const each = task.target[0]
    const alternative: Record<Game, () => [string, number, string]> = {
      refugio: () => ['Si dos perros del patio encuentran familia, ¿cuántos se quedan?', n - 2, 'Salen dos del patio.'],
      huerto: () => [
        'Si recoges una fresa de cada hilera, ¿cuántas siguen plantadas?',
        n - groups,
        `Recoges ${groups} en total, una por fila.`,
      ],
      reparto: () => [
        'Si otro conejo quiere la misma ración, ¿cuántas zanahorias necesita para él solo?',
        each,
        'Busca la ración de un solo conejo.',
      ],
      pizza: () => [
        'Si desmarcas una de las porciones, ¿cuántas quedarán marcadas?',
        n - 1,
        'Quita una de las porciones que has marcado.',
      ],
      torre: () =>
        task.border
          ? [
              '¿Cuántos tramos hay entre el lado de arriba y el de abajo?',
              2 * task.width!,
              'Los dos lados horizontales son iguales.',
            ]
          : [
              'Si quitas una columna, ¿cuántas baldosas quedan?',
              n - task.height!,
              'Cuenta las baldosas de una columna y quítalas del total.',
            ],
      mercado: () => [
        'Si añado una bolsa que cuesta un euro, ¿cuántos euros de cambio quedan?',
        n - 1,
        'Pago con el mismo billete y gasto un euro más.',
      ],
      viaje: () => [
        'Si tomamos un atajo de diez minutos menos, ¿cuántos minutos durará el viaje?',
        n - 10,
        'El atajo acorta el viaje.',
      ],
      horno: () => [
        'Si ya tuviera 50 g más en el bol, ¿cuántos gramos faltaría añadir?',
        n - 50,
        'Ya hay más harina en el bol. Ahora hace falta menos.',
      ],
    }
    const [question, answer, why] = alternative[game]()
    task = { ...task, question, answer, why }
  }
  const step = game === 'horno' ? 50 : game === 'viaje' ? 5 : 1
  const n = task.answer
  const wrong = shuffle(
    rng,
    [n - step, n + step, n + 2 * step, n - 2 * step].filter((v) => v >= 0),
  )
  return { ...task, choices: shuffle(rng, [n, ...wrong.slice(0, 2)]) }
}
export function signature(t: Task) {
  return [t.start.length, t.start[0], sum(t.target), t.width, t.stock, t.clock].join('-')
}

// An optional conversation after the two scored steps. No microphone or scoring.
export function teachBack(game: Game, task: Task): [string, string] {
  const groups = task.target.length
  const each = task.target[0]
  switch (game) {
    case 'huerto':
      return [
        `He sumado ${groups} filas y ${each} fresas. ¿Por qué no me sale el total?`,
        `Cada una de las ${groups} filas tiene ${each} fresas. Hay que contar todas las filas completas.`,
      ]
    case 'reparto':
      return [
        'Si les doy todas las zanahorias al primer conejo, ya está hecho el reparto, ¿verdad?',
        `Los ${groups} conejos necesitan la misma ración. Hay ${each} para cada uno.`,
      ]
    case 'pizza':
      return [
        'Si corto una porción en dos, ¿hay más pizza?',
        'Hay más trozos, pero la pizza sigue ocupando lo mismo. Para contar fracciones iguales, los trozos deben ser iguales.',
      ]
    case 'torre':
      return [
        '¿Puedo contar los tramos de muralla para saber cuántas baldosas comprar?',
        'La muralla rodea el patio. Para cubrir el suelo cuento los cuadrados de dentro.',
      ]
    case 'horno':
      return [
        '¿Un kilo son cien gramos? Creo que he pesado muy poca harina.',
        'Diez paquetes de cien gramos hacen mil gramos. Eso es un kilo.',
      ]
    case 'refugio':
      return [
        'Si dos perros cambian de sitio en el patio, ¿tengo que sumar dos?',
        'Los dos ya estaban en el patio. Puedo moverlos sin cambiar cuántos hay.',
      ]
    case 'mercado':
      return [
        'Si pago con un billete más grande, ¿la compra también cuesta más?',
        'El precio sigue igual. Cambia el dinero que me devuelven.',
      ]
    case 'viaje':
      return [
        'Salimos a las nueve y cincuenta. Diez minutos más tarde, ¿son las nueve y sesenta?',
        'Al llegar a sesenta minutos cambia la hora. Ya son las diez en punto.',
      ]
  }
}
