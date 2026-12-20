import { course } from './grade4-course'
import { workshops } from './grade4-workshops'
import { show, tryIt } from '../lessons/dsl'
import { clase, type ClassDef } from './dsl'

const review = (skill: string, text: string) => tryIt('place-value', undefined, text, { skills: [skill] })
const problem = (skill: string, text: string) => tryIt('bar-model', undefined, text, { skills: [skill] })

// Separate lesson ids keep method and completion tracking independent of the third-grade course.
export const GRADE4_CLASSES: ClassDef[] = [
  clase({
    id: 'c4-repaso-numeros', topicId: 'repaso-numeros', title: 'La cerradura del siete',
    para: [
      show('big-text', { text: '7 045 o 745', sub: '¿Qué cifra se ha perdido?' }, 'El búho dice «siete mil cuarenta y cinco». Borrón escribió 745. ¿Abrirá la puerta?', 'owl'),
    ],
    ejemplo: [
      show('place-value', { n: 7045 }, 'Hay siete millares, ninguna centena, cuatro decenas y cinco unidades. El cero guarda el sitio de las centenas.'),
      show('big-text', { text: '7 045 = 7 000 + 40 + 5' }, 'Si quito el cero, el siete pasa a valer setecientos. Ahora sí, con el cero, la puerta se abre.'),
    ],
    guiada: [
      review('num:place:expanded', 'Mira la casa de cada cifra. ¿Cuánto vale?'),
      review('num:place:words', 'Escucha el número. Si falta una casa en medio, guarda su sitio con un cero.'),
    ],
    sola: [review('num:compare', 'Compara los dos números.'), review('num:order', 'Ordena los números.'), review('num:place:expanded', 'Separa el número en sus partes.')],
    cierre: show('big-text', { text: '7 045 ≠ 745' }, 'El cero guarda un sitio. ¿Cuánto vale el siete en cada número?'),
  }),
  clase({
    id: 'c4-prob-sumar-restar', topicId: 'prob-sumar-restar', title: '¿Quién presta los libros?',
    para: [show('big-text', { text: '34 libros', sub: 'Le presto 12 al búho' }, 'Tengo 34 libros en casa. Le presto 12 al búho. ¿Tendré más o menos libros en casa?', 'owl')],
    ejemplo: [
      show('bar-model', { a: 12, b: 0, total: 34 }, 'Los 34 son todos mis libros. De ellos salen 12. Busco la parte que sigue en casa.'),
      show('big-text', { text: '34 − 12 = 22' }, 'Quedan 22 libros. Si vuelvo a juntar 22 y 12, recupero los 34 del principio.'),
      show('bar-model', { a: 34, b: 12, total: 46 }, 'Ahora tengo 34 y el búho me presta 12 a mí. Llegan libros a casa. Junto las dos partes. ¡Tengo 46!'),
    ],
    guiada: [problem('bar:sub', '¿Conoces el total o buscas el total? Toca cada número y después su lugar en la barra.'), problem('bar:add', 'Dibuja las dos partes en la barra. Piensa qué representa la incógnita.')],
    sola: [problem('word:add', 'Lee la pregunta. Decide la operación.'), problem('word:sub', '¿Qué cantidad te falta?'), tryIt('bar-model', undefined, 'Resuelve el problema y comprueba si tiene sentido.', { skills: ['bar:add', 'bar:sub'] })],
    cierre: show('big-text', { text: '¿Entran o salen?' }, 'La palabra «prestar» aparece en las dos historias. Fíjate en quién presta y qué cantidad buscas.'),
  }),
  clase({
    id: 'c4-prob-multiplicar', topicId: 'prob-multiplicar', title: 'La merienda de Borrón',
    para: [show('groups', { groups: 4, perGroup: 5, emoji: '🧁' }, 'Hay cuatro platos con cinco pasteles en cada uno. Borrón dice que hay nueve pasteles. ¿Qué ha contado?', 'owl')],
    ejemplo: [
      show('big-text', { text: '5 + 5 + 5 + 5', sub: 'Cuatro veces cinco' }, 'El cuatro cuenta platos. El cinco cuenta pasteles por plato. No podemos sumar platos y pasteles.'),
      show('big-text', { text: '4 × 5 = 20', sub: '20 pasteles' }, 'El cinco se repite cuatro veces. Multiplicamos para contar todos los pasteles.'),
      show('big-text', { text: '4 + 5 = 9', sub: '9 pasteles' }, 'Aquí sí. Si hay cuatro pasteles en una mesa y cinco en otra, juntamos los pasteles y salen nueve.'),
    ],
    guiada: [problem('bar:mul', 'Toca cada número y después su lugar en la barra. ¿Cuánto hay en cada grupo?'), problem('word:mul', '¿Cuántas veces se repite la cantidad?')],
    sola: [problem('word:mul', 'Lee la pregunta y responde.'), problem('bar:mul', 'Construye la barra.'), problem('word:mul', 'Resuelve el problema.')],
    cierre: show('big-text', { text: '4 × 5 = 20' }, 'Cuatro grupos iguales de cinco pasteles son veinte pasteles. ¿Y si fueran cinco grupos de cuatro?'),
  }),
  clase({
    id: 'c4-div-repaso', topicId: 'div-repaso', title: 'Repartir en partes iguales',
    para: [show('groups', { groups: 3, perGroup: 4, emoji: '🍓' }, 'Repartimos doce fresas entre tres cestas. Ponemos una en cada cesta y repetimos hasta que se acaben.', 'owl')],
    ejemplo: [
      show('big-text', { text: '12 ÷ 3 = 4', sub: '3 × 4 = 12' }, 'Cuatro en cada cesta. Si las juntamos de nuevo, tres grupos de cuatro son doce.'),
      show('big-text', { text: '13 = 3 × 4 + 1' }, 'Llega una fresa más. No podemos dar una más a cada cesta. Esa fresa que sobra es el resto.'),
      show('galera', { dividend: 17, divisor: 5, written: 1 }, 'Para 17 fresas y 5 cestas, tres en cada una son 15. Quedan dos. No bastan para otra ronda.'),
    ],
    guiada: [
      tryIt('galera', undefined, 'Reparte por igual. ¿Qué cantidad sobra?', { skills: ['div:2x1:rem'] }),
      tryIt('galera', undefined, 'Comprueba que el resto es menor que el divisor.', { skills: ['div:2x1:rem'] }),
    ],
    sola: [
      tryIt('galera', undefined, 'Divide y busca el resto.', { skills: ['div:2x1:rem'] }),
      tryIt('galera', undefined, 'Divide por partes. Baja una cifra cada vez.', { skills: ['div:3x1:rem'] }),
      tryIt('galera', undefined, 'Divide y comprueba el resultado.', { skills: ['div:3x1:rem'] }),
    ],
    cierre: show('big-text', { text: '5 × 3 + 2 = 17' }, 'Multiplica lo que recibe cada cesta por el número de cestas y suma lo que sobra. Recuperas el total.'),
  }),
  ...workshops,
  ...course,
]
