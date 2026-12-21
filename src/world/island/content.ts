import { createRng, shuffle, randInt, pick } from '@/engine/rng'
import type { SubjectId } from '@/types'
import type { Skill } from '@/content/course/reading'

export const voyages = [
  {
    title: 'La isla que se borró',
    start: 'Una ola se ha llevado la tinta de nuestro mapa. Lumi aún recuerda dos caminos. ¿Por cuál buscamos la isla?',
    paths: ['Seguir las huellas', 'Seguir el canto'],
    places: ['la playa', 'el acantilado'],
    end: [
      'Las huellas acaban en una concha. Dentro está el trozo de mapa que faltaba.',
      'El canto era de una ballena. Su salto dibuja la silueta de la isla.',
    ],
    treasure: 'La brújula de coral',
  },
  {
    title: 'El faro de las nubes',
    start: 'El faro se ha apagado y una barca espera en la niebla. ¿Dónde buscamos una luz?',
    paths: ['Subir al molino', 'Cruzar el río'],
    places: ['el molino', 'el embarcadero'],
    end: [
      'Las aspas giran y el generador del molino enciende el faro. La barca responde con tres destellos.',
      'Una barquera nos presta su linterna. Al otro lado de la niebla aparece el puerto.',
    ],
    treasure: 'La linterna azul',
  },
  {
    title: 'La fiesta de los pájaros',
    start: 'Las aves viajeras vuelven esta noche. Lumi necesita un lugar donde darles la bienvenida.',
    paths: ['Preparar el bosque', 'Preparar el huerto'],
    places: ['el bosque', 'el huerto'],
    end: [
      'Los árboles se llenan de trinos. Una pluma cae sobre el mapa y señala una isla nueva.',
      'Las aves encuentran el huerto y dejan semillas. Al plantarlas nace una flor con forma de isla.',
    ],
    treasure: 'La pluma dorada',
  },
]
export const places: Record<SubjectId, string> = {
  math: 'El mercado',
  science: 'El laboratorio',
  language: 'La biblioteca',
  history: 'El museo',
  english: 'El aeropuerto',
}
export const projects: Record<SubjectId, string[]> = {
  math: [
    'Inventa una compra. ¿Qué monedas usarías?',
    'Cambia la cantidad del problema y resuélvelo.',
    'Inventa un problema con un dato que sobre. Escribe la solución.',
  ],
  language: [
    'Dibuja o cuenta otro final.',
    'Escribe otro final con «porque».',
    'Cambia de narrador y cuenta el final desde su punto de vista.',
  ],
  english: [
    'Dibuja un objeto y di su nombre en inglés.',
    'Describe en inglés dónde escondiste la pista.',
    'Escribe dos instrucciones en inglés para llegar al tesoro.',
  ],
  science: [
    'Dibuja el cambio que has observado.',
    'Propón una prueba cambiando una sola cosa.',
    'Escribe tu hipótesis y una observación que te haría cambiarla.',
  ],
  history: [
    'Cuenta qué había antes y qué hay ahora.',
    'Dibuja una calle de dos épocas distintas.',
    'Inventa una página de diario. ¿Qué fuente serviría para comprobarla?',
  ],
}
export const offline: Record<SubjectId, string> = {
  math: 'Preparad una tienda con monedas de papel. Cambiad el precio y pedidle que explique la cuenta.',
  language: 'Leed una nota en voz alta. Tapad una frase y preguntad qué dato falta.',
  english: 'Esconded un objeto. Dad una pista en inglés y después intercambiad los papeles.',
  science: 'Comparad dos hojas. Separad lo que se ve de lo que pensáis que ocurrió.',
  history: 'Ordenad tres fotos familiares. Preguntad qué detalle permite fechar cada una.',
}
export const focus: Record<SubjectId, [string, string, string]> = {
  math: ['Elegir la operación', 'Calcular y comprobar', 'Justificar el resultado'],
  language: ['Encontrar la intención', 'Ordenar el relato', 'Explicar causa y efecto'],
  english: ['Comprender la instrucción', 'Situar objetos', 'Precisar el vocabulario'],
  science: ['Predecir cambios', 'Probar una hipótesis', 'Distinguir causa y resultado'],
  history: ['Interpretar una fuente', 'Ordenar acontecimientos', 'Contrastar fechas'],
}
export const ladder = [
  'Busca el dibujo o la palabra que se repite.',
  'Piensa qué ocurre primero y qué cambia después.',
  'Une dos pistas para descubrir lo que falta.',
  'Localiza el dato que ayuda y deja a un lado el que sobra.',
  'Compara las dos explicaciones y busca una prueba.',
  'Pon a prueba la conclusión. ¿Cambiaría si quitases un dato?',
]
export interface Puzzle {
  title: string
  lines: string[]
  evidence: string
  ask: string
  right: string
  other: string
  action: string
  pieces: string[]
  solution: string[]
  reason: string
  falseClaim: string
  why: string
  mistake: string
  hint: string
  model: string
  skill: Skill
  mode: 'count' | 'order' | 'place' | 'switch'
  english?: boolean
  units?: number
  groups?: number
}
const words = [
  [
    'Nora vio un mapa en la arena.',
    'Lo guardó en un tubo para que no se mojara.',
    'Después llevó el mapa al puerto.',
    'proteger el mapa',
    'marcar un camino',
    'El tubo protege el papel del agua.',
    'La arena sirve de paraguas.',
  ],
  [
    'Teo oyó la campana de la barca.',
    'Encendió una luz para guiar a la tripulación.',
    'Al fin la barca llegó a la orilla.',
    'guiar a la barca',
    'despertar a los peces',
    'La luz indica por dónde volver.',
    'La campana enciende las luces.',
  ],
  [
    'Vera encontró un nido caído.',
    'Se alejó para que el ave volviera sin miedo.',
    'El ave regresó al nido.',
    'dejar tranquila al ave',
    'buscar flores',
    'Al darle espacio, el ave pudo volver.',
    'Vera asustó al ave para que volviera.',
  ],
]
const secondRoute = [
  [
    'Nora oyó un canto bajo el agua.',
    'Apagó el motor para escuchar mejor.',
    'Entonces reconoció a la ballena.',
    'oír el canto con claridad',
    'asustar a la ballena',
    'El ruido del motor tapaba el canto.',
    'El silencio hace que el motor suene más fuerte.',
  ],
  [
    'Teo vio una barca en la niebla.',
    'Agitó su linterna para señalar la orilla.',
    'La barca encontró el camino.',
    'mostrar dónde atracar',
    'iluminar el fondo del río',
    'La luz marca la posición de Teo.',
    'La barca busca peces bajo el agua.',
  ],
  [
    'Vera trajo semillas al huerto.',
    'Las puso en un comedero para alimentar a las aves.',
    'Al amanecer llegaron tres gorriones.',
    'dar comida a las aves',
    'plantar un árbol',
    'El comedero deja las semillas al alcance de los pájaros.',
    'Los árboles solo nacen en comederos.',
  ],
]
const nature = [
  [
    'La marea ha dejado arena en el agua.',
    'Queremos retener los granos y dejar pasar el agua.',
    'Filtrar',
    'Añadir sal',
    'Filtro de papel',
    'Cuchara',
    'La arena queda en el filtro.',
    'Toda el agua queda en el filtro.',
    'El filtro deja pasar el agua y retiene los granos.',
    'La sal disuelta se separa igual que la arena.',
    'Un colador separa piezas más grandes que sus agujeros.',
  ],
  [
    'La bombilla está conectada a un polo de la pila.',
    'Falta unir el otro polo para cerrar el circuito.',
    'Cerrar el circuito',
    'Quitar la pila',
    'Unir el cable',
    'Desconectar la pila',
    'La bombilla se enciende.',
    'La bombilla funciona sin pila.',
    'La corriente necesita un circuito cerrado y una fuente de energía.',
    'Un cable suelto basta.',
    'Imagina un camino de ida y vuelta sin huecos.',
  ],
  [
    'Dos plantas iguales reciben la misma agua.',
    'Una está a oscuras y la otra recibe luz.',
    'Comparar la luz',
    'Cambiar también el agua',
    'Abrir la persiana',
    'Tapar la ventana',
    'La planta recibe luz.',
    'La luz sustituye al agua.',
    'Las hojas usan la luz para fabricar alimento.',
    'El agua sola sustituye a la luz.',
    'Piensa qué cambia al levantar una persiana.',
  ],
]
const eras = [
  [
    ['Se dibuja la costa', 'Se copia el mapa', 'Se guarda la copia'],
    ['Se construye la torre', 'Se instala la lámpara', 'Se enciende el faro'],
    ['Se prepara el suelo', 'Se siembra', 'Se recoge la cosecha'],
  ],
  [
    ['Primer dibujo de la isla', 'Carta sobre el viaje', 'Foto de la costa'],
    ['Plano del faro', 'Obras en la torre', 'Primer encendido'],
    ['Anuncio de la fiesta', 'Concierto', 'Crónica del concierto'],
  ],
  [
    ['Caza y recolección en el Paleolítico', 'Agricultura en el Neolítico', 'Uso del bronce'],
    ['Paleolítico', 'Neolítico', 'Edad de los Metales'],
    ['Hispania romana', 'Reino visigodo de Toledo', 'Inicio de al-Ándalus'],
  ],
  [
    ['Caída de Constantinopla', 'Colón llega al Caribe', 'Se completa la primera vuelta al mundo'],
    ['Inicio de la Guerra de la Independencia española', 'Constitución de Cádiz', 'Primera República española'],
    [
      'Inicio de la Segunda República española',
      'Comienzo de la Guerra Civil española',
      'Constitución española de 1978',
    ],
  ],
]
export function puzzle(id: SubjectId, g: number, t: number, seed: number, advanced = false, path = 0): Puzzle {
  const rng = createRng(seed),
    mix = (xs: string[]) => shuffle(rng, xs)
  const extra =
    id === 'english'
      ? 'Today is Monday.'
      : g >= 4
        ? 'El cartel lleva el número ' + randInt(rng, 51, 98) + '.'
        : 'Hoy luce el sol.'

  function build(p: Omit<Puzzle, 'pieces' | 'lines'>, lines: string[], pieces = p.solution): Puzzle {
    const tiles = mix(pieces)
    if (tiles.length > 1 && tiles.every((x, i) => x === p.solution[i])) tiles.push(tiles.shift()!)
    return {
      ...p,
      pieces: tiles,
      lines:
        g === 1 && lines.length > 1
          ? mix(lines)
          : mix([
              ...lines,
              extra,
              ...(g >= 5 || advanced ? [id === 'english' ? 'The boat is green.' : 'La visita acaba a las cinco.'] : []),
            ]),
    }
  }
  if (id === 'math') {
    const b = randInt(rng, 2, Math.min(5, g + 2)),
      a = randInt(rng, 2, g === 1 ? 4 : 5)
    const item = ['mapas', 'faroles', 'nidos'][t]
    const multi = g >= 3 && t === 2
    const remove = !multi && (advanced ? randInt(rng, 0, 1) === 1 : path ? t !== 1 : t === 1)
    const cost = g >= 5 ? 2 + (g - 5) + (advanced ? 1 : 0) : 1
    const before = multi ? b * a : a + b
    const amount = remove ? before - b : before
    const first = multi ? 'Hay ' + b + ' cajas.' : 'En el puesto hay ' + (remove ? before : a) + ' ' + item + '.'
    const evidence = multi
      ? 'Cada caja tiene ' + a + ' ' + item + '.'
      : remove
        ? 'Se llevan ' + b + ' ' + item + '.'
        : 'Llegan otros ' + b + ' ' + item + '.'
    const lines = [first, evidence]
    if (cost > 1) lines.push('Cada objeto cuesta ' + cost + ' monedas.')
    const expr = multi ? b + ' × ' + a : remove ? before + ' − ' + b : a + ' + ' + b
    return build(
      {
        title: 'El puesto de ' + item,
        evidence,
        ask: 'Para saber cuántos ' + item + ' hay al final, ¿qué harías primero?',
        right: multi ? 'Multiplicar el número de cajas por los nidos de cada una' : remove ? 'Restar' : 'Sumar',
        other: multi ? 'Sumar el número de cajas y el de nidos de una caja' : remove ? 'Sumar' : 'Restar',
        action:
          cost === 1
            ? 'Marca un hueco por cada ' + item.slice(0, -1).replace('farole', 'farol') + ' que queda al final.'
            : 'Marca una pila de ' + cost + ' monedas por cada objeto. ¿Cuánto cuesta todo?',
        units: cost,
        groups: multi ? a : 5,
        solution: [String(amount * cost)],
        reason: expr + ' = ' + amount + (cost > 1 ? '. Después, ' + amount + ' × ' + cost + ' = ' + amount * cost : ''),
        falseClaim: 'Me salen ' + (amount + 1) * cost + (cost > 1 ? ' monedas.' : ' ' + item + '.'),
        why: multi
          ? 'Cada caja aporta el mismo número de objetos.'
          : remove
            ? 'Los que se llevan dejan de estar en el puesto.'
            : 'Los que llegan se unen a los primeros.',
        mistake: multi ? 'Las cajas también cuentan como objetos.' : 'Siempre se suman los números del cartel.',
        hint: multi
          ? 'Haz una fila por caja.'
          : remove
            ? 'Tacha mentalmente los que salen.'
            : 'Separa los que había y los nuevos.',
        model: multi
          ? 'Dos cajas con tres en cada una dan 3 + 3.'
          : 'Si tienes tres y das uno, quedan dos. Si recibes uno, tendrás cuatro.',
        skill: 'strategy',
        mode: 'count',
      },
      lines,
      [],
    )
  }
  if (id === 'language') {
    const [first, evidence, last, right, other, why, mistake] = (path ? secondRoute : words)[t]
    const solution = g === 1 ? [first, evidence] : [first, evidence, last]
    return build(
      {
        title: 'El mensaje perdido',
        evidence,
        ask: '¿Qué quería conseguir el personaje?',
        right,
        other,
        action: 'Ordena la historia desde el principio.',
        solution,
        reason: solution.join(' '),
        falseClaim: 'Creo que quería ' + other + '.',
        why,
        mistake,
        hint: 'Busca la frase que dice «para».',
        model: 'Si cierro la ventana para no mojarme, mi intención es seguir a salvo de la lluvia.',
        skill: 'deduce',
        mode: 'order',
      },
      [first, evidence, ...(g > 1 ? [last] : [])],
    )
  }
  if (id === 'english') {
    const [object, spanish] = pick(rng, [
      ['key', 'llave'],
      ['book', 'libro'],
      ['apple', 'manzana'],
      ['hat', 'sombrero'],
    ])
    const pos = (t + randInt(rng, 0, 2)) % 3
    const rel = ['on', 'under', 'next to'],
      where = ['Encima', 'Debajo', 'Al lado']
    const evidence =
      g >= 5
        ? 'Look for the ' + object + ' ' + rel[pos] + ' the box.'
        : 'The ' + object + ' is ' + rel[pos] + ' the box.'
    return build(
      {
        title: 'A message for Lumi',
        english: true,
        evidence,
        ask: '¿Qué objeto tienes que colocar?',
        right: spanish,
        other: spanish === 'llave' ? 'libro' : 'llave',
        action: 'Toca el lugar correcto con respecto a la caja.',
        solution: [where[pos]],
        reason: evidence,
        falseClaim: 'I think it is ' + rel[(pos + 1) % 3] + ' the box.',
        why: rel[pos] + ' significa «' + where[pos].toLowerCase() + '».',
        mistake: rel[pos] + ' significa «' + where[(pos + 1) % 3].toLowerCase() + '».',
        hint: 'Busca el nombre del objeto y después la palabra que indica el lugar.',
        model: 'A cat under a chair está debajo de una silla. A cat on a chair está encima.',
        skill: 'link',
        mode: 'place',
      },
      [evidence, ...(g >= 3 ? ['The box is blue.'] : [])],
      where,
    )
  }
  if (id === 'science') {
    const [first, evidence, right, other, yes, no, why, falseClaim, reason, mistake, model] = nature[t]
    return build(
      {
        title: ['Agua y arena', 'Un faro a oscuras', 'El invernadero'][t],
        evidence,
        ask: [
          '¿Cómo separarías los granos del agua?',
          '¿Cómo encenderías la bombilla?',
          '¿Cómo investigarías el efecto de la luz?',
        ][t],
        right,
        other,
        action: 'Prueba en el dibujo y observa qué cambia.',
        solution: [yes],
        reason,
        falseClaim,
        why,
        mistake,
        hint: '¿Qué falta para que funcione? Busca la frase que lo explica.',
        model,
        skill: 'deduce',
        mode: 'switch',
      },
      [first, evidence],
      [yes, no],
    )
  }
  const period = g <= 1 ? 0 : g <= 3 ? 1 : g === 4 ? 2 : 3
  const events = eras[period][t]
  const dates =
    period === 0
      ? ['Primero', 'Después', 'Al final']
      : period === 1
        ? ['1998', '2004', '2010']
        : period === 2
          ? ['Primero', 'Después', 'Más tarde']
          : [
              ['1453', '1492', '1522'],
              ['1808', '1812', '1873'],
              ['1931', '1936', '1978'],
            ][t]
  const lines = events.map((event, i) => dates[i] + ' · ' + event)
  const n = g > 1 ? randInt(rng, 0, 1) : 0
  const after = path === 1
  return build(
    {
      title: 'El archivo del puerto',
      evidence: lines[after ? n + 1 : n],
      ask: '¿Qué ocurrió justo ' + (after ? 'después' : 'antes') + ' de «' + events[after ? n : n + 1] + '»?',
      right: events[after ? n + 1 : n],
      other: events[after ? n : n + 1],
      action: 'Ordena los hechos del más antiguo al más reciente.',
      solution: events,
      reason: lines.join(' → '),
      falseClaim: 'El primer hecho fue «' + events[2] + '».',
      why: 'El orden empieza con «' + events[0] + '» y termina con «' + events[2] + '».',
      mistake: 'El último dato que leo siempre es el más antiguo.',
      hint: 'Busca las fechas o las palabras que marcan el paso del tiempo.',
      model: 'Una foto de 1980 es anterior a una de 2001.',
      skill: 'proof',
      mode: 'order',
    },
    lines,
  )
}
