import type { Card } from '@/content/course'
import type { Signal } from './coaching'

// Only describe an alternative operation when the written result really matches it.
export function diagnose(q: Card, v: string, english: boolean): { signal: Signal; text: string } {
  if (q.options.length && q.contrasts && Object.hasOwn(q.contrasts, v))
    return {
      signal: 'link',
      text:
        '«' +
        v +
        '» encaja con «' +
        q.contrasts[v] +
        '». ' +
        (english
          ? 'Escucha las dos expresiones y busca la diferencia.'
          : 'Compara esa pista con «' + q.prompt + '». ¿Qué cambia?'),
    }
  if (q.options.length)
    return {
      signal: 'link',
      text: english
        ? 'Escucha la pista otra vez. Busca quién habla y qué está haciendo.'
        : 'Prueba a unir la pista con tu respuesta en una frase. ¿Encajan todas las palabras?',
    }
  const m = /^(\d+) ([+−×÷]) (\d+)$/.exec(q.why)
  if (m && v) {
    const a = +m[1],
      b = +m[3],
      n = Number(v)
    const other = [
      ['+', a + b, 'sumar'],
      ['−', a - b, 'restar'],
      ['×', a * b, 'multiplicar'],
      ['÷', a / b, 'dividir'],
    ].find(([op, result]) => op !== m[2] && result === n)
    if (other)
      return {
        signal: 'strategy',
        text:
          'Ese número sale al ' +
          other[2] +
          '. Antes de hacer otra cuenta, dibuja lo que cambia y comprueba qué buscas.',
      }
    if (Math.abs(Number(q.answer) - n) === 1)
      return { signal: 'calculate', text: 'Comprueba el primer salto y el último. Señala cada unidad una sola vez.' }
  }
  return { signal: 'calculate', text: 'Separa las cantidades. Haz una estimación y después calcula por partes.' }
}
