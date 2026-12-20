import { show, tryIt } from '../lessons/dsl'
import { clase, type ClassDef } from './dsl'
import type { LessonStep } from '@/types'

type Practice = [string, string]
const card = (text: string, words: string) => show('big-text', { text }, words)
function workshop(
  topicId: string,
  title: string,
  intro: LessonStep,
  example: LessonStep[],
  a: Practice,
  b: Practice,
  end: LessonStep,
): ClassDef {
  const practice = ([skill, words]: Practice) => tryIt('big-text', { text: title }, words, { skills: [skill] })
  const pools: Record<string, string[][]> = {
    'tablas-repaso': [
      ['mul:6x8', 'mul:6x9', 'mul:6x7'],
      ['mul:7x8', 'mul:7x9', 'mul:8x9'],
      ['mul:6x6', 'mul:7x7', 'mul:8x8', 'mul:9x9'],
    ],
    'fracciones-12': [
      ['frac:shade:5', 'frac:shade:6'],
      ['frac:read:8', 'frac:read:10'],
      ['frac:shade:12', 'frac:read:12'],
    ],
    'suma-resta-4d': [
      ['add:4d:c2', 'add:4d:c3'],
      ['sub:4d:b2', 'sub:4d:z'],
      ['sub:4d:b2', 'add:4d:c2'],
    ],
  }
  const independent = pools[topicId] ?? [[a[0]], [b[0]], [...new Set([a[0], b[0]])]]
  return clase({
    id: 'c4-' + topicId,
    topicId,
    title,
    para: [intro],
    ejemplo: example,
    guiada: [practice(a), practice(b)],
    sola: independent.map((skills) =>
      tryIt('big-text', { text: title }, 'Resuelve el reto y comprueba si el resultado tiene sentido.', { skills }),
    ),
    cierre: end,
  })
}

export const workshops: ClassDef[] = [
  workshop(
    'suma-resta-4d',
    'El marcador del torneo',
    card('2 475 + 1 368', 'Los equipos unen sus puntos. ¿Llegarán a cuatro mil?'),
    [
      show(
        'carry',
        { a: 2475, b: 1368 },
        'Cinco y ocho son trece. Escribo tres unidades y llevo una decena. Haz lo mismo en las siguientes columnas.',
      ),
      card(
        '3 843 − 1 368 = 2 475',
        'Quedaron por debajo de cuatro mil. Al quitar los puntos del segundo equipo, recupero los del primero.',
      ),
    ],
    ['add:4d:c2', 'Coloca las unidades con las unidades. ¿Qué columnas pasan de nueve?'],
    ['sub:4d:b2', 'Calcula la diferencia y comprueba sumando lo que has quitado.'],
    card('2 475 + 1 368 = 3 843', 'Si conoces el total y una parte, puedes recuperar la otra.'),
  ),
  workshop(
    'tablas-repaso',
    'El huerto al girar',
    show(
      'array-rotate',
      { rows: 6, cols: 7, emoji: '🍓' },
      '¿Cambian las fresas si miras el huerto desde la otra punta?',
      'owl',
    ),
    [
      card('5 × 7 = 35', 'Para contar seis filas de siete, empiezo con cinco filas.'),
      card('35 + 7 = 42', 'Una fila más son siete fresas más. Seis veces siete son cuarenta y dos.'),
    ],
    ['mul:6x7', 'Piensa en cinco grupos de siete y añade otro grupo.'],
    ['mul:8x9', 'Prueba con diez grupos de ocho y quita uno.'],
    card('6 × 7 = 7 × 6', 'Al girar el dibujo cambian las filas, pero seguimos contando las mismas fresas.'),
  ),
  workshop(
    'prob-dividir',
    'Invitados a merendar',
    show(
      'groups',
      { groups: 4, perGroup: 3, emoji: '🍇' },
      'Hay doce uvas para cuatro invitados. ¿Cómo puedes saber si es justo?',
      'frog',
    ),
    [
      card('12 ÷ 4 = 3', 'Reparte una uva a cada uno en cada vuelta. Después de tres vueltas no queda ninguna.'),
      card('4 × 3 = 12', 'Cada invitado recibe tres. Al volver a juntarlas recuperamos las doce.'),
    ],
    ['bar:div', '¿Cuál es el total? ¿Entre cuántos lo repartes?'],
    ['word:div', 'Piensa qué significa el resultado en esta historia.'],
    card('12 ÷ 3 = 4', 'Si ahora vienen solo tres invitados, ¿por qué recibe más cada uno?'),
  ),
  workshop(
    'cambio-presupuesto',
    'La vuelta del mercado',
    show(
      'money',
      { items: '500' },
      'Tengo cinco euros. Una bolsa de peras cuesta tres euros y cuarenta céntimos. ¿Cuánto me devuelven?',
      'ladybug',
    ),
    [
      card('3,40 € + 0,60 € = 4 €', 'Primero completo el euro siguiente con sesenta céntimos.'),
      show(
        'money',
        { items: '100,50,10' },
        'Añado un euro para llegar a cinco. La vuelta es de un euro y sesenta céntimos.',
      ),
    ],
    ['money:add', 'Calcula lo que cuestan las compras juntas. Recuerda que cien céntimos hacen un euro.'],
    ['money:change', 'Desde el precio, cuenta hasta lo que se entregó.'],
    card('3,40 € + 1,60 € = 5 €', 'El precio y la vuelta juntos deben dar lo que pagaste.'),
  ),
  workshop(
    'fracciones-12',
    'La pizza de los amigos',
    show(
      'fraction-shape',
      { parts: 8, shaded: 3, shape: 'circle' },
      'La pizza tiene ocho trozos iguales. Han elegido tres. ¿Qué parte han pedido?',
      'frog',
    ),
    [
      card('3/8', 'El ocho cuenta las partes iguales de la pizza entera. El tres cuenta las que eligieron.'),
      show(
        'fraction-shape',
        { parts: 8, shaded: 5, shape: 'circle' },
        'Si se llevan tres octavos, quedan cinco octavos.',
      ),
    ],
    ['frac:shade:8', 'Mira en cuántas partes iguales se ha dividido el dibujo. Colorea las que te piden.'],
    ['frac:read:12', 'Cuenta primero todas las partes y después solo las coloreadas.'],
    card('3/8 + 5/8 = 8/8', 'Las partes que se llevaron y las que quedan forman la pizza entera.'),
  ),
  workshop(
    'decimales',
    'La regla de las décimas',
    show(
      'fraction-shape',
      { parts: 10, shaded: 3, shape: 'bar' },
      'Esta barra vale uno. Si se divide en diez, cada parte vale una décima.',
      'owl',
    ),
    [
      card('3/10 = 0,3', 'La primera cifra después de la coma cuenta décimas.'),
      card('0,3 = 0,30', 'Si cada décima se parte en diez, las tres décimas ocupan treinta centésimas.'),
    ],
    ['dec:shade:1', 'Mira la cifra de las décimas y marca esa cantidad.'],
    ['dec:read:2', '¿Cuántas centésimas se ven? Fíjate en las dos cifras tras la coma.'],
    card('0,30 > 0,03', 'Treinta centésimas son más que tres. El sitio del cero importa.'),
  ),
  workshop(
    'duraciones-4',
    'El último autobús',
    show(
      'clock',
      { h: 9, m: 45 },
      'Salimos a las nueve y cuarenta y cinco. Llegamos a las diez y veinte. ¿Tardamos una hora?',
      'frog',
    ),
    [
      show('timeline', { start: 585, end: 600 }, 'Faltan quince minutos para las diez.'),
      show('timeline', { start: 600, end: 620 }, 'Desde las diez hasta las diez y veinte pasan otros veinte minutos.'),
    ],
    ['time:elapsed', 'Avanza primero hasta la hora en punto si la cruzas. Suma los minutos de cada salto.'],
    ['time:end', 'Empieza en la hora de salida y avanza lo que dura el trayecto.'],
    card('15 + 20 = 35 min', 'La hora cambió y solo pasaron treinta y cinco minutos.'),
  ),
  workshop(
    'perimetro',
    'La muralla de Aurora',
    show(
      'perimeter',
      { sides: '3,4,3,4' },
      'Aurora quiere poner una cinta alrededor del plano del patio. ¿Le bastan siete centímetros?',
      'queen',
    ),
    [
      card('3 + 4 = 7 cm', 'Siete centímetros solo cubren dos lados del plano.'),
      show(
        'perimeter',
        { sides: '3,4,3,4' },
        'Recorre los otros dos hasta volver al inicio. Tres más cuatro más tres más cuatro son catorce.',
      ),
    ],
    ['geo:perimeter', 'Empieza en una esquina y suma cada lado una sola vez.'],
    ['geo:perimeter', 'Comprueba que has vuelto al punto de partida.'],
    card('14 cm', 'El perímetro mide la longitud del borde.'),
  ),
  workshop(
    'area',
    'El mosaico del castillo',
    show(
      'array-rotate',
      { rows: 3, cols: 4, emoji: '🟦' },
      'Tenemos que cubrir el patio con baldosas cuadradas. ¿Cuántas necesitamos?',
      'queen',
    ),
    [
      card('4 + 4 + 4', 'Cada fila ocupa cuatro cuadrados. Hay tres filas.'),
      card('3 × 4 = 12', 'El patio se cubre con doce cuadrados sin dejar huecos.'),
    ],
    ['geo:area', 'Cuenta cada cuadrado del interior una vez.'],
    ['geo:area', 'Puedes agrupar cuadrados por filas. Vigila los huecos.'],
    card('12 cuadrados', 'El área mide la superficie cubierta. El perímetro sigue el borde.'),
  ),
  workshop(
    'masa-capacidad-4',
    'El pastel de la feria',
    card('1 kg de harina', 'La receta pide un kilo. Ya he pesado setecientos cincuenta gramos. ¿Cuánto falta?'),
    [
      card('750 g + 250 g = 1 000 g', 'Para llegar al kilo faltan doscientos cincuenta gramos.'),
      card(
        '1 l = 1 000 ml',
        'También necesitamos un litro de leche. Dos vasos de quinientos mililitros completan un litro.',
      ),
    ],
    ['measure:convert:mass', 'Un kilo equivale a mil gramos. Mira en qué unidad te piden la respuesta.'],
    ['measure:convert:capacity', 'Un litro equivale a mil mililitros. ¿En qué unidad está la cantidad inicial?'],
    card(
      '1 kg = 1 000 g · 1 l = 1 000 ml',
      'Para pesar usamos gramos y kilos. Para medir capacidad, litros y mililitros.',
    ),
  ),
  workshop(
    'prob-dos-pasos',
    'La función del teatro',
    card(
      '3 filas de 8 asientos',
      'El teatro tiene tres filas de ocho sitios. Ya han entrado diecisiete personas. ¿Cuántos sitios quedan?',
    ),
    [
      show(
        'groups',
        { groups: 3, perGroup: 8, emoji: '🪑' },
        'Primero necesito el total de sitios. Tres grupos de ocho dan veinticuatro.',
      ),
      show('bar-model', { total: 24, a: 17, b: 7 }, 'Ahora puedo quitar los diecisiete ocupados. Quedan siete vacíos.'),
    ],
    ['bar:two', '¿Qué cantidad necesitas averiguar para poder contestar?'],
    ['bar:two', 'Piensa qué representa el resultado de la primera cuenta.'],
    card('24 − 17 = 7', 'La primera cuenta averigua un dato que la segunda necesita.'),
  ),
]
