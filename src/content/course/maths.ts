import { createRng, randInt, pick, shuffle } from '@/engine/rng'

// Each row is a generator. Keep the order stable, as the position identifies a lesson.
export function maths(g: number, seed: number, level = 0) {
  const rng = createRng(seed)
  const n = (lo: number, hi: number) => randInt(rng, lo, hi)
  const small = g <= 2,
    upper = g >= 5
  const scale = 10 ** g
  const a = n(2, 8),
    b = n(2, 9),
    c = n(2, 8)
  const x = n(scale, scale * (level === 0 ? 3 : level === 1 ? 6 : 9)),
    y = n(2, level === 0 ? Math.min(scale - 1, 9 * g) : scale - 1)
  const u = n(2, (level ? [0, 4, 10, 12, 30, 90, 150] : [0, 4, 6, 9, 10, 20, 50])[g]),
    v = g === 1 ? 2 : g === 2 ? pick(rng, [2, 3, 4, 5, 10]) : n(3, g < 5 ? 9 : 25)
  const m = n(2, 5),
    h = n(1, 6),
    k = n(2, 4),
    r = n(1, v - 1)
  const step = pick(rng, small ? [2, 5, 10] : upper ? [125, 250, 500] : [15, 20, 25, 50])
  const unit = 10 ** (g - 1),
    rounded = Math.round(x / unit) * unit
  const side = n(2, g === 1 ? 4 : 12)
  const cost = n(1, 8) * 10 + c
  const prob = a + b + c
  const places = ['', 'decenas', 'centenas', 'millares', 'decenas de millar', 'centenas de millar', 'millones'][g]
  const [bundle, items] = pick(rng, [
    ['cajas', 'lápices'],
    ['bolsas', 'canicas'],
    ['álbumes', 'fotos'],
    ['cestas', 'peras'],
    ['equipos', 'jugadores'],
  ])
  const [person, thing] = pick(rng, [
    ['Noa', 'pegatinas'],
    ['Leo', 'semillas'],
    ['Ada', 'cartas'],
    ['Dani', 'piezas'],
    ['Eva', 'fichas'],
  ])
  const row = (title: string, tip: string, prompt: string, value: number, why: string) => ({
    title,
    tip,
    prompt,
    answer: String(value),
    why,
    options: [] as string[],
  })
  const percent = pick(rng, [10, 20, 25, 50])
  const gcd = (l: number, j: number): number => (j ? gcd(j, l % j) : l)
  const blocks = g === 1 ? 1 : n(2, g + 1)
  const time = g === 1 ? 0 : n(1, 3) * 15
  const factor = 10
  const length = n(2, g === 1 ? 7 : 9)
  const width = n(2, g + 3)
  const distance = g === 1 ? 1 : g === 2 ? 10 : 100
  const faces = n(2, 6)
  const meters = upper ? 1000 : 100
  const order = shuffle(rng, [x, x + y, x - c])
  const angle = n(2, 8) * 10
  const denominator = n(3, 10)
  const missing = n(1, denominator - 1)
  const pack = pick(rng, ['cromos', 'globos', 'rotuladores', 'pines', 'cuadernos'])
  const mode = n(0, small ? 1 : g === 3 || (g === 4 && level === 0) ? 2 : 3)
  const scenes = [
    [person + ' trae ' + a + ' ' + pack + ' y su amiga trae ' + b + '. ¿Cuántos juntan?', a + b, a + ' + ' + b],
    ['De ' + (a + b) + ' ' + pack + ', ' + person + ' se lleva ' + b + '. ¿Cuántos quedan?', a, a + b + ' − ' + b],
    ['En cada una de las ' + b + ' cajas hay ' + a + ' ' + pack + '. ¿Cuántos hay en todas?', a * b, b + ' × ' + a],
    [
      'Hay ' + a * b + ' ' + pack + ' para ' + b + ' clases. Si reciben lo mismo, ¿cuántos tocan por clase?',
      a,
      a * b + ' ÷ ' + b,
    ],
  ] as const
  const [question, total, reason] = scenes[mode]
  const scene =
    level >= 2 && !small
      ? ([
          person +
            ' ha llenado ' +
            a +
            ' cajas de ' +
            b +
            ' ' +
            pack +
            ' y ha regalado ' +
            Math.min(c, a * b - 1) +
            ' de esos objetos. ¿Cuántos conserva?',
          a * b - Math.min(c, a * b - 1),
          a + ' × ' + b + ' − ' + Math.min(c, a * b - 1),
        ] as const)
      : ([(level > 0 ? person + ' tiene ' + (8 + h) + ' años. ' : '') + question, total, reason] as const)
  const extra = g === 1 ? n(2, 4) : n(11, 49)
  return [
    row(
      'Contar y avanzar',
      'Para avanzar, cuenta desde el número de salida.',
      'Desde ' + x + ' avanza ' + c + ' lugares. ¿Adónde llegas?',
      x + c,
      x + ' + ' + c,
    ),
    row(
      'El valor de las cifras',
      'Un grupo de ' +
        scale +
        ' unidades forma ' +
        (g === 1
          ? 'una decena'
          : g === 2
            ? 'una centena'
            : g === 3
              ? 'un millar'
              : g === 4
                ? 'una decena de millar'
                : g === 5
                  ? 'una centena de millar'
                  : 'un millón') +
        '.',
      ([1, 2, 4, 5].includes(g) ? '¿Cuántas ' : '¿Cuántos ') +
        places +
        ([1, 2, 4, 5].includes(g) ? ' completas' : ' completos') +
        ' hay en ' +
        x +
        '?',
      Math.floor(x / scale),
      Math.floor(x / scale) + ' grupos de ' + scale + ' y ' + (x % scale) + ' unidades',
    ),
    row(
      'Ordenar cantidades',
      'Compara desde la primera cifra de la izquierda.',
      order.join(' · ') + '. ¿Cuál es ' + (upper ? 'el número intermedio' : 'el mayor') + '?',
      upper ? x : x + y,
      [x - c, x, x + y].join(' < '),
    ),
    row(
      'Patrones',
      'Busca el salto que se repite.',
      [a, a + step, a + step * 2].join(' → ') + ' → ¿?',
      a + step * 3,
      'Cada vez sumas ' + step,
    ),
    row(
      'Juntar colecciones',
      'Dos partes forman un total.',
      person + ' guarda ' + x + ' ' + thing + ' y consigue ' + y + ' más. ¿Cuántas tiene ahora?',
      x + y,
      x + ' + ' + y,
    ),
    row(
      'Lo que queda',
      'Quita del total lo que sale.',
      person + ' tenía ' + x + ' ' + thing + '. Regala ' + y + '. ¿Cuántas conserva?',
      x - y,
      x + ' − ' + y,
    ),
    row(
      'La cantidad escondida',
      'Deshaz el último cambio.',
      person + ' recibe ' + y + ' ' + thing + ' y ahora tiene ' + (x + y) + '. ¿Cuántas tenía antes?',
      x,
      x + y + ' − ' + y,
    ),
    g === 1
      ? row(
          'Vecinos',
          'Antes de un número está su vecino menor.',
          '¿Qué número va justo antes del ' + x + '?',
          x - 1,
          x + ' − 1',
        )
      : row(
          'Redondear',
          'Mira si has llegado a la mitad del salto. Si empatas, sube.',
          'Aproxima ' + x + ' al múltiplo de ' + unit + ' más cercano.',
          rounded,
          'Entre ' + (x - (x % unit)) + ' y ' + (x - (x % unit) + unit) + ', el resto es ' + (x % unit),
        ),
    row(
      g === 1 ? 'Parejas' : 'Grupos iguales',
      'Suma la misma cantidad una vez por grupo.',
      'Hay ' + u + ' ' + bundle + ' con ' + v + ' ' + items + ' por grupo. ¿Cuántos hay en total?',
      u * v,
      g === 1 ? Array(u).fill(v).join(' + ') : u + ' × ' + v,
    ),
    row(
      'Reparto justo',
      'Entrega una pieza a cada grupo en cada vuelta.',
      'Reparte ' + v * u + ' fichas por igual entre ' + v + ' personas. ¿Cuántas recibe cada una?',
      u,
      u + ' por persona hacen ' + u * v + ' en total',
    ),
    small
      ? row(
          'Dobles',
          'Junta dos cantidades iguales.',
          'Hay ' + a + ' guantes izquierdos y otros tantos derechos. ¿Cuántos guantes hay?',
          2 * a,
          a + ' + ' + a,
        )
      : row(
          'Dividir con resto',
          'Forma tantos grupos completos como puedas.',
          'Con ' + (u * v + r) + ' ' + items + ' formas grupos de ' + v + '. ¿Cuántos elementos quedan sueltos?',
          r,
          u + ' grupos de ' + v + ' usan ' + u * v,
        ),
    small
      ? row(
          'Mitades',
          'Parte en dos grupos iguales.',
          '¿Cuál es la mitad de ' + 2 * b + '?',
          b,
          b + ' + ' + b + ' = ' + 2 * b,
        )
      : row(
          'Fracción de una cantidad',
          'Reparte entre las partes iguales y reúne las que te piden.',
          'Toma ' + r + '/' + v + ' de ' + u * v + ' semillas. ¿Cuántas tomas?',
          r * u,
          u + ' en cada parte, ' + r + ' partes',
        ),
    row(
      'Ir y volver',
      'Fíjate en lo que entra y lo que sale.',
      person + ' tiene ' + (a + b) + ' ' + thing + ', entrega ' + b + ' y gana ' + extra + '. ¿Con cuántas acaba?',
      a + extra,
      a + b + ' − ' + b + ' + ' + extra,
    ),
    row(
      'Medir distancias',
      'Cada ' + (g === 1 ? 'tira mide 10 cm' : upper ? 'kilómetro tiene 1000 m' : 'metro tiene 100 cm') + '.',
      length +
        (g === 1 ? ' tiras' : upper ? ' km' : ' m') +
        ' y ' +
        c +
        (upper ? ' m. ¿Cuántos metros son?' : ' cm. ¿Cuántos centímetros son?'),
      length * (g === 1 ? factor : meters) + c,
      length + ' × ' + (g === 1 ? factor : meters) + ' + ' + c,
    ),
    upper
      ? row(
          'Milésimas',
          'Cada litro contiene mil mililitros.',
          '¿Cuántos mililitros hay en ' + a + ',0' + b + c + ' litros?',
          a * 1000 + b * 10 + c,
          a + ' × 1000 + ' + (b * 10 + c),
        )
      : row(
          'La balanza',
          'Los dos platos pesan igual.',
          'Un lado pesa ' +
            (a + b) * distance +
            ' g. El otro tiene ' +
            a * distance +
            ' g y una pesa. ¿De cuántos gramos es la pesa?',
          b * distance,
          (a + b) * distance + ' − ' + a * distance,
        ),
    row(
      'Capacidad',
      'Cuenta cuántos vasos llenas por botella.',
      'Cada botella llena ' + v + ' vasos. ¿Cuántos vasos llenan ' + u + ' botellas?',
      u * v,
      u + ' veces ' + v,
    ),
    row(
      'El reloj',
      'Avanza las horas y después los minutos.',
      (h === 1 ? 'Es la ' : 'Son las ') +
        h +
        ':' +
        String(time).padStart(2, '0') +
        '. Pasan ' +
        k +
        ' horas' +
        (small ? '' : ' y 45 minutos') +
        '. ¿Qué hora marca el reloj? Escribe solo la hora sin los minutos.',
      h + k + (small ? 0 : 1),
      small ? 'Suma ' + k + ' a ' + h : time + ' + 45 minutos completan una hora y sobran ' + (time - 15) + ' minutos',
    ),
    small
      ? row(
          'La tienda',
          'Busca lo que falta hasta lo que pagaste.',
          'Pagas con 10 €. El cuento cuesta ' + a + ' €. ¿Cuántos euros te devuelven?',
          10 - a,
          '10 − ' + a,
        )
      : row(
          'Euros y decimales',
          'Un euro equivale a cien céntimos.',
          'Pagas ' + (a + 1) + ' €. Gastas ' + a + ',' + cost + ' €. ¿Cuántos céntimos te devuelven?',
          100 - cost,
          '100 − ' + cost,
        ),
    row(
      small ? 'Los lados' : 'Perímetro',
      'Recorre los cuatro bordes.',
      'Un rectángulo mide ' + side + ' cm por ' + width + ' cm. ¿Cuántos cm mide todo el borde?',
      2 * (side + width),
      [side, width, side, width].join(' + '),
    ),
    small
      ? row(
          'Formas planas',
          'Cada triángulo tiene tres esquinas.',
          'Dibuja ' + m + ' triángulos separados. ¿Cuántas esquinas hay?',
          m * 3,
          Array(m).fill(3).join(' + '),
        )
      : row(
          'Superficie',
          'Una fila de cuadrados por cada unidad de alto.',
          'Una alfombra rectangular mide ' + side + ' m por ' + width + ' m. ¿Cuántos m² cubre?',
          side * width,
          side + ' × ' + width,
        ),
    g === 6
      ? row(
          'Volumen',
          'Cuenta los cubos de cada piso y después todos los pisos.',
          'Una caja de ' + a + ' × ' + b + ' × ' + k + ' cm se llena con cubos de 1 cm³. ¿Cuántos caben?',
          a * b * k,
          a + ' × ' + b + ' × ' + k,
        )
      : row(
          'Cuerpos geométricos',
          'El cubo tiene seis caras.',
          'Pintas ' + faces + ' caras distintas de un cubo. ¿Cuántas faltan por pintar?',
          6 - faces,
          '6 − ' + faces,
        ),
    row(
      'Programar un robot',
      'Repite el bloque entero. Avanzar y retroceder un paso se compensan.',
      'Empieza en 0. Ejecuta ' +
        blocks +
        (blocks === 1 ? ' vez' : ' veces') +
        ' [avanza ' +
        a +
        ', retrocede 1]. ¿Dónde terminas?',
      blocks * (a - 1),
      blocks + ' veces (' + a + ' − 1)',
    ),
    upper
      ? row(
          'Mediana',
          'Ordena y toma el valor central.',
          'Ordena estas puntuaciones y calcula la mediana. ' +
            shuffle(rng, [a, a + c, a + c + k, a + c + k + b, a + c + k + b + h]).join(', '),
          a + c + k,
          [a, a + c, a + c + k, a + c + k + b, a + c + k + b + h].join(' < '),
        )
      : row(
          'Leer datos',
          'Elige solo los datos que te preguntan.',
          'Votos del lunes · rojo ' + a + ', azul ' + b + ', verde ' + c + '. ¿Cuántos votos suman rojo y verde?',
          a + c,
          a + ' + ' + c,
        ),
    upper
      ? row(
          'Probabilidad',
          'Divide los casos favorables entre los posibles y multiplica por cien.',
          'Una ruleta tiene 10 sectores iguales. Hay ' +
            a +
            ' verdes. ¿Qué porcentaje de probabilidad hay de caer en verde?',
          a * 10,
          a + ' de 10 equivale a ' + a * 10 + ' de 100',
        )
      : row(
          'Azar',
          'Cuenta solo los casos favorables.',
          'En una bolsa hay ' +
            a +
            ' bolas azules, ' +
            b +
            ' rojas y ' +
            c +
            ' verdes. ¿Cuántas de las ' +
            prob +
            ' bolas podrían salir si queremos cualquier color menos rojo?',
          a + c,
          prob + ' − ' + b,
        ),
    row('Elige cómo resolverlo', 'Imagina la escena. ¿Se juntan cosas, se quitan o hay grupos iguales?', ...scene),
    small
      ? row(
          'Saltos en el calendario',
          'Cada semana suma siete días.',
          'Hoy es día ' + a + '. ¿Qué día del mes será dentro de ' + (k - 1) * 7 + ' días si este mes tiene 31 días?',
          a + 7 * (k - 1),
          a + ' + 7 × ' + (k - 1),
        )
      : row(
          'Ángulos',
          'Un ángulo recto mide 90 grados.',
          'Giras ' + angle + ' grados. ¿Cuántos grados te faltan para completar un ángulo recto?',
          90 - angle,
          '90 − ' + angle,
        ),
    small
      ? row(
          'En el espejo',
          'Al reflejar una mitad, cada punto tiene su pareja.',
          'Dibuja ' +
            a +
            ' puntos a la izquierda de una línea y ninguno sobre ella. Añade su reflejo a la derecha. ¿Cuántos puntos hay ahora?',
          a * 2,
          a + ' + ' + a,
        )
      : row(
          'Coordenadas',
          'Al moverte a la derecha aumenta la primera coordenada.',
          'Desde (' +
            a +
            ', ' +
            b +
            ') avanzas ' +
            c +
            ' pasos a la derecha y dos arriba. ¿Cuál es la primera coordenada final?',
          a + c,
          a + ' + ' + c,
        ),
    small
      ? row(
          'Decenas y unidades',
          'Una decena es un grupo de diez.',
          'Tienes ' + a + ' decenas y ' + c + ' unidades. ¿Qué número forman?',
          a * 10 + c,
          a + ' × 10 + ' + c,
        )
      : row(
          'Fracciones equivalentes',
          'Multiplica las dos partes de la fracción por el mismo número.',
          'Completa la fracción equivalente. ' + missing + '/' + denominator + ' = ¿?/' + denominator * k,
          missing * k,
          'Multiplica ' + missing + ' por ' + k,
        ),
    small
      ? row(
          'Orden de llegada',
          'Cuenta a quienes van delante y después a quien buscas.',
          'En la fila hay ' + a + ' personas delante de ' + person + '. ¿Qué puesto ocupa? Escribe su número.',
          a + 1,
          a + ' + 1',
        )
      : row(
          'Sumar decimales',
          'Alinea las comas y reúne las décimas de diez en diez.',
          'Una ruta de ' + a + ',' + c + ' km y otra de ' + b + ',' + (10 - c) + ' km. ¿Cuántos kilómetros suman?',
          a + b + 1,
          'Las décimas forman otro kilómetro. Suma ' + a + ' + ' + b + ' + 1',
        ),
    small
      ? row(
          'Comparar colecciones',
          'Empareja una pieza de cada grupo y cuenta las que quedan.',
          'Hay ' + (a + b) + ' bolas y ' + a + ' aros. ¿Cuántas bolas más que aros hay?',
          b,
          a + b + ' − ' + a,
        )
      : row(
          'Escalas',
          'Cada centímetro del plano representa una longitud real.',
          'En el mapa, 1 cm representa ' + v + ' m. ¿Cuántos metros representan ' + a + ' cm?',
          v * a,
          a + ' × ' + v,
        ),
    ...(upper
      ? [
          row(
            'Temperaturas bajo cero',
            'Pasa por cero y sigue subiendo.',
            'De −' + a + ' °C hasta ' + b + ' °C. ¿Cuántos grados ha subido?',
            a + b,
            a + ' hasta cero y ' + b + ' más',
          ),
          row(
            'Porcentajes',
            'Por cada 100 se toman las partes indicadas.',
            'Una bici cuesta ' + a * 100 + ' €. ¿Cuántos euros ahorras con un ' + percent + ' % de descuento?',
            a * percent,
            a + ' × ' + percent,
          ),
          row(
            'Proporcionalidad',
            'Calcula primero el precio de una unidad.',
            m + ' entradas iguales cuestan ' + m * v + ' €. ¿Cuánto cuestan ' + (m + k) + ' en euros?',
            (m + k) * v,
            v + ' por entrada, ' + (m + k) + ' entradas',
          ),
          row(
            'Potencias',
            'El exponente indica cuántas veces aparece la base como factor.',
            'Calcula ' + a + (g === 5 ? '²' : '³'),
            a ** (g === 5 ? 2 : 3),
            Array(g === 5 ? 2 : 3)
              .fill(a)
              .join(' × '),
          ),
          row(
            'Divisores comunes',
            'Busca el mayor número que divide ambas cantidades sin resto.',
            'Con ' +
              a * k +
              ' rosas y ' +
              b * k +
              ' lirios, ¿cuántos ramos idénticos como máximo puedes hacer sin que sobre nada?',
            gcd(a * k, b * k),
            'Cada ramo lleva ' + a / gcd(a, b) + ' rosas y ' + b / gcd(a, b) + ' lirios',
          ),
          row(
            'Media aritmética',
            'Reparte el total entre los días.',
            'Leíste ' +
              a +
              ', ' +
              b +
              ' y ' +
              (3 * c + 3 * (a + b) - a - b) +
              ' páginas en tres días. ¿Cuántas al día de media?',
            a + b + c,
            'Suma las páginas y divide entre 3',
          ),
        ]
      : []),
  ]
}
