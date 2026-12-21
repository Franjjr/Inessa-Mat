import type { SubjectId } from '@/types'
export const kits: Record<SubjectId, string[][]> = {
  math: [
    ['2 mapas', '3 mapas', '5 mapas'],
    ['1 moneda', '2 monedas', '3 monedas'],
  ],
  language: [
    ['Nora', 'Teo', 'Vera'],
    ['encontró una carta', 'descubrió un túnel', 'oyó un canto'],
    ['en el bosque', 'en el puerto', 'en el faro'],
  ],
  english: [
    ['key', 'apple', 'book'],
    ['on', 'under', 'next to'],
    ['box', 'chair', 'table'],
  ],
  science: [
    ['una planta', 'dos plantas', 'tres plantas'],
    ['sin luz', 'con luz'],
    ['sin agua', 'con agua'],
  ],
  history: [
    ['Hace cien años', 'Hoy', 'Dentro de cien años'],
    ['a pie', 'en tren', 'en una nave espacial'],
    ['una fotografía', 'una carta', 'un vídeo del móvil'],
  ],
}
export function parts(id: SubjectId, code: number) {
  return kits[id].map((row, i) => row[Math.floor(code / 3 ** i) % 3] ?? row[0])
}
export function designText(id: SubjectId, code: number) {
  const [a, b, c] = parts(id, code)
  switch (id) {
    case 'math':
      return a + ' a ' + b + ' por mapa. En total pago ' + parseInt(a) * parseInt(b) + ' monedas.'
    case 'language':
      return a + ' ' + b + ' ' + c + '.'
    case 'english':
      return 'The ' + a + ' is ' + b + ' the ' + c + '.'
    case 'science':
      return (
        'Cultivo ' +
        a +
        ' ' +
        b +
        ' y ' +
        c +
        '. ' +
        (b === 'sin luz'
          ? 'Sin luz se detiene la fotosíntesis.'
          : c === 'sin agua'
            ? 'Sin agua las hojas se secan.'
            : 'Hay agua y luz. ¿Qué más hace falta?')
      )
    case 'history':
      return a + ' · Viaje ' + b + ' · Recuerdo guardado en ' + c + '.'
  }
}
