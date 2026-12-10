/* Spanish descriptions for adult dashboards (families and teachers). */
import type { ErrorType, MeasureDimension, MeasureMode, MoneyMode, SkillKey } from '@/types'
import { SCIENCE_SKILL_TEXT } from './ciencias/skills'
import { GEO_OPS, parseSkill, type EnglishArea, type LenguaArea } from './skills'
import { DIMENSION_NAME } from './measure'

const llevadas = (n: number) => (n === 0 ? 'sin llevadas' : n === 1 ? 'con 1 llevada' : `con ${n} llevadas`)
const prestamos = (n: number) => (n === 0 ? 'sin préstamos' : n === 1 ? 'con 1 préstamo' : `con ${n} préstamos`)

const CONCEPT_TEXT: Record<string, string> = {
  groups: 'Multiplicar es sumar grupos iguales',
  array: 'Multiplicar con filas y columnas (matrices)',
  commutative: 'Propiedad conmutativa (la regla del espejo)',
  share: 'Dividir es repartir a partes iguales',
  family: 'Familias de operaciones (multiplicación y división)',
  placevalue: 'Valor posicional (unidades, decenas, centenas, millares)',
}

const PLACE_TEXT: Record<string, string> = {
  blocks: 'Números con bloques de millar, centena, decena y unidad',
  expanded: 'Descomponer números (4 325 = 4 000 + 300 + 20 + 5)',
  words: 'Leer y escribir números hasta',
}

/** The top of a number skill's range, as the adult reads it (no suffix = up to 9 999). */
const rangeWord = (max?: 999 | 19999 | 99999): string => (max === 999 ? '999' : max === 19999 ? '19 999' : max === 99999 ? '99 999' : '9 999')

const MENTAL_TEXT: Record<string, string> = {
  dobles: 'Dobles (de cabeza)',
  triples: 'Triples (de cabeza)',
  combinadas: 'Sumas y restas combinadas (de cabeza)',
  jerarquia: 'Orden de las operaciones: primero × y :',
  parentesis: 'Paréntesis: primero lo de dentro',
  asociativa: 'Propiedad asociativa: agrupar para que sea fácil',
  distributiva: 'Propiedad distributiva: partir un factor',
  estimar: 'Estimar redondeando a decenas y centenas',
  mitades: 'Mitades (de cabeza)',
  completar10: 'Completar hasta 10 y 100',
  completar100: 'Completar hasta 100',
  completar1000: 'Completar hasta 1 000',
  decenas: 'Sumar y restar decenas',
  centenas: 'Sumar y restar centenas',
  compensar: 'Compensar (+9 = +10 − 1)',
  por10: 'Multiplicar y dividir por 10, 100 y 1 000',
  romanos: 'Números romanos',
}

const WORD_TEXT: Record<string, string> = {
  add: 'Problemas de sumar',
  sub: 'Problemas de restar',
  mul: 'Problemas de multiplicar',
  div: 'Problemas de dividir',
}

const LENGUA_AREA_TEXT: Record<LenguaArea, string> = {
  gram: 'gramática', orto: 'ortografía', voc: 'vocabulario', lect: 'lectura', lit: 'literatura', escr: 'escritura',
}

const ENGLISH_AREA_TEXT: Record<EnglishArea, string> = { voc: 'vocabulario', frase: 'frases', num: 'números' }

/** Plain adult label of every English skill of the temario (the child's word for it is in the exercise itself). */
export const ENGLISH_SKILL_TEXT: Record<string, string> = {
  'eng:voc:saludos': 'Palabras de saludos y cortesía',
  'eng:voc:colores': 'Palabras de colores y formas',
  'eng:voc:animales': 'Palabras de animales',
  'eng:voc:familia': 'Palabras de la familia',
  'eng:voc:comida': 'Palabras de comida',
  'eng:voc:ropa': 'Palabras de la ropa',
  'eng:voc:cole': 'Palabras del cole',
  'eng:voc:casa': 'Palabras de la casa',
  'eng:voc:cuerpo': 'Palabras del cuerpo',
  'eng:voc:tiempo': 'Palabras del tiempo y las estaciones',
  'eng:voc:dias': 'Días de la semana',
  'eng:frase:saludos': 'Frases para presentarse y decir la edad',
  'eng:frase:its-a': 'Frases para describir un animal',
  'eng:frase:this-is-my': 'Frases para presentar a alguien de la familia',
  'eng:frase:i-like': 'Frases para decir lo que te gusta',
  'eng:frase:can-i-have': 'Frases para pedir algo',
  'eng:frase:im-wearing': 'Frases para decir la ropa que llevas',
  'eng:frase:classroom': 'Órdenes de la clase',
  'eng:frase:where-is:in': 'Dónde está algo: dentro de (in)',
  'eng:frase:where-is:on': 'Dónde está algo: encima de (on)',
  'eng:frase:where-is:under': 'Dónde está algo: debajo de (under)',
  'eng:frase:ive-got': 'Frases para describir el cuerpo',
  'eng:frase:weather': 'Preguntar y decir qué tiempo hace',
  'eng:frase:what-day': 'Preguntar y decir qué día es',
  'eng:num:0-20': 'Números del 0 al 20',
  'eng:num:decenas': 'Decenas: 30, 40… 100',
  'eng:num:21-100': 'Números del 21 al 100',
  'eng:num:ops:plus': 'Sumas (plus)',
  'eng:num:ops:minus': 'Restas (minus)',
  'eng:num:ops:times': 'Multiplicaciones (times)',
}

/** Plain adult label of every Lengua skill of the temario (the child's word for it is in the exercise itself). */
export const LENGUA_SKILL_TEXT: Record<string, string> = {
  'lng:gram:silabas': 'Separar las palabras en sílabas',
  'lng:gram:sustantivo:clase': 'Sustantivo: común o propio',
  'lng:gram:sustantivo:genero': 'Sustantivo: masculino o femenino',
  'lng:gram:sustantivo:numero': 'Sustantivo: singular o plural',
  'lng:gram:sustantivo:colectivo': 'Sustantivo: individual o colectivo (oveja, rebaño)',
  'lng:gram:sustantivo:abstracto': 'Sustantivo: concreto o abstracto (mesa, alegría)',
  'lng:gram:articulo': 'Artículo: el, la, los, las, un, una',
  'lng:gram:adjetivo': 'Adjetivo: dice cómo es algo',
  'lng:gram:concordancia': 'Concordancia: artículo, sustantivo y adjetivo en el mismo género y número',
  'lng:gram:verbo:presente': 'Verbo en presente',
  'lng:gram:verbo:pasado': 'Verbo en pasado',
  'lng:gram:verbo:futuro': 'Verbo en futuro',
  'lng:gram:oracion:sujeto': 'Oración: encontrar el sujeto (quién hace la acción)',
  'lng:gram:oracion:predicado': 'Oración: encontrar el predicado (qué dice del sujeto)',
  'lng:orto:mayusculas': 'Mayúsculas: al empezar y en los nombres propios',
  'lng:orto:c-qu': 'Escribir c o qu (ca, co, cu, que, qui)',
  'lng:orto:z-c': 'Escribir z o c (za, zo, zu, ce, ci)',
  'lng:orto:g-gu': 'Escribir g, gu o güe (ga, gue, gui, güe)',
  'lng:orto:r-rr': 'Escribir r o rr',
  'lng:orto:mp-mb': 'Escribir mp o mb',
  'lng:orto:tonica': 'Sílaba tónica: la que suena más fuerte',
  'lng:orto:signos:punto': 'Usar el punto',
  'lng:orto:signos:coma': 'Usar la coma',
  'lng:orto:signos:pregunta': 'Usar los signos de pregunta (¿?)',
  'lng:orto:signos:exclamacion': 'Usar los signos de exclamación (¡!)',
  'lng:voc:abecedario': 'Ordenar palabras con el abecedario',
  'lng:voc:sinonimos': 'Sinónimos: palabras que significan lo mismo',
  'lng:voc:antonimos': 'Antónimos: palabras que significan lo contrario',
  'lng:voc:familias': 'Familias de palabras',
  'lng:voc:diminutivos': 'Diminutivos (-ito, -ita)',
  'lng:voc:aumentativos': 'Aumentativos (-ona, -ota, -ote, -azo)',
  'lng:voc:compuestas': 'Palabras compuestas (formadas por dos palabras)',
  'lng:voc:prefijos': 'Prefijos (des-, in-, re-, pre-, sub-)',
  'lng:voc:sufijos': 'Sufijos (-ero, -ería, -dor, -ista, -oso)',
  'lng:escr:dictado': 'Dictado: escribir lo que se oye',
  'lng:escr:copia': 'Copiar frases sin errores',
  'lng:escr:guiada': 'Escribir un texto corto guiado: invitación, nota, carta o descripción',
  'lng:lect:idea-principal': 'Idea principal de un texto',
  'lng:lect:preguntas': 'Responder preguntas sobre un texto',
  'lng:lect:ordenar': 'Ordenar lo que pasa en una historia',
  'lng:lit:rima': 'Rima: palabras que suenan igual al final',
  'lng:lit:fabula': 'Fábula: la historia y su moraleja',
  'lng:lit:adivinanzas': 'Adivinanzas',
  'lng:lit:trabalenguas': 'Trabalenguas',
}

/**
 * The short name of a skill, for sentences that list several of them (the advice, the examples): Lengua and English drop
 * the explanation in brackets, «Oración: encontrar el sujeto (quién hace la acción)» → «Oración: encontrar el sujeto».
 * Maths keeps its full text, so «(exactas)» and the like stay.
 */
export function describeSkillShort(skill: SkillKey): string {
  const text = describeSkill(skill)
  if (skill.startsWith('cie:') && SCIENCE_SKILL_TEXT[skill]) return SCIENCE_SKILL_TEXT[skill].short
  return /^(lng|eng):/.test(skill) ? text.replace(/\s*\([^)]*\)$/, '') : text
}

/** Human description of a skill for adults (Spanish): 'mul:6x7' → '6 × 7', 'sub:4d:z' → 'Restas de 4 cifras con ceros'. */
export function describeSkill(skill: SkillKey): string {
  const p = parseSkill(skill)
  if (!p) return skill
  switch (p.type) {
    case 'mul': return `${p.a} × ${p.b}`
    case 'div': return `${p.p} ÷ ${p.d}`
    case 'skip': return `Contar de ${p.n} en ${p.n}`
    case 'add': return `Sumas de ${p.digits} cifras ${llevadas(p.carries)}`
    case 'sub': return p.zero ? `Restas de ${p.digits} cifras con ceros` : `Restas de ${p.digits} cifras ${prestamos(p.borrows ?? 0)}`
    case 'mul2x1': return `Multiplicaciones de 2 cifras × 1 cifra ${p.carry ? 'con llevada' : 'sin llevadas'}`
    case 'div2x1':
      return p.variant === 'exact' ? 'Divisiones de 2 cifras entre 1 cifra (exactas)'
        : p.variant === 'rem' ? 'Divisiones con resto (cociente de 1 cifra)'
          : 'Divisiones de 2 cifras bajando cifras (nivel experto)'
    case 'concept': return CONCEPT_TEXT[p.name]
    case 'word': return WORD_TEXT[p.op]
    case 'place': return p.mode === 'words' ? `${PLACE_TEXT.words} ${rangeWord(p.max)}` : PLACE_TEXT[p.mode]
    case 'compare': return `Comparar números hasta ${rangeWord(p.max)} con < > =`
    case 'order': return `Ordenar números hasta ${rangeWord(p.max)}`
    case 'round': return `Redondear a ${p.to === 10 ? 'las decenas' : p.to === 100 ? 'las centenas' : 'los millares'}`
    case 'line': return `Recta numérica: saltos de ${p.step}`
    case 'mental': return MENTAL_TEXT[p.family]
    case 'equation': return p.mode === 'same' ? 'Signo igual o distinto: ¿los dos lados valen lo mismo?' : 'Signo igual: los dos lados valen lo mismo'
    case 'mul3x1': return `Multiplicaciones de 3 cifras × 1 cifra ${p.carry ? 'con llevadas' : 'sin llevadas'}`
    case 'div4x1': return p.variant === 'exact' ? 'Divisiones de 4 cifras entre 1 cifra (exactas)' : 'Divisiones de 4 cifras entre 1 cifra con resto'
    case 'div3x2':
      if (p.variant === 'round') return 'Divisiones entre decenas redondas (20, 30… 90)'
      return p.variant === 'exact' ? 'Divisiones entre un número de 2 cifras (exactas)' : 'Divisiones entre un número de 2 cifras con resto'
    case 'mulParts': return `Multiplicar ${p.digits} cifras por un número de 2 cifras, por partes`
    case 'mulCol': return p.gentle ? 'Multiplicar 2 cifras por 2 cifras en columna (entrada suave de 3.º: decena 1 o llevadas pequeñas)' : `Multiplicar ${p.top} cifras por ${p.bottom} cifras en columna, con filas parciales`
    case 'decimal': return p.mode === 'shade' ? `Colorear y escribir ${p.places === 1 ? 'décimas' : 'centésimas'}`
      : p.mode === 'read' ? `Leer y escribir ${p.places === 1 ? 'décimas' : 'centésimas'}`
        : p.mode === 'compare' ? 'Comparar decimales con los signos < = >' : 'Euros y céntimos escritos como decimal (2,45 €)'
    case 'decimal-op': return `${p.op === 'add' ? 'Sumar' : 'Restar'} decimales en columna (${p.places === 1 ? 'décimas' : 'centésimas'})`
    case 'ordinal': return p.top === 10 ? 'Ordinales hasta el 10.º (tocar el lugar en una fila)' : `Ordinales hasta el ${p.top}.º (leer y escribir)`
    case 'div3x1': return p.variant === 'exact' ? 'Divisiones de 3 cifras entre 1 cifra (exactas)' : 'Divisiones de 3 cifras entre 1 cifra con resto'
    case 'bar': if (p.small) return 'Problemas con barras (grupos de 2, 3, 4, 5 y 10)'
      if (p.op === 'two') return 'Problemas de dos pasos con barras'
      return p.op === 'three' ? 'Problemas de tres pasos con barras' : `Problemas con barras (${WORD_TEXT[p.op].toLowerCase()})`
    case 'hunt': return `Encuentra el error en cuentas de ${HUNT_TEXT[p.op]}`
    case 'check': return `Comprobar resultados de ${HUNT_TEXT[p.op === 'div' ? 'mul' : p.op]}`
    case 'clock-read': return CLOCK_READ_TEXT[p.step]
    case 'clock-set': return p.step === 30 ? 'Poner la hora en el reloj: en punto, y media, cuartos' : 'Poner la hora en el reloj de cinco en cinco minutos'
    case 'clock-convert': return 'Reloj digital de 24 horas y frases (mañana, tarde, noche)'
    case 'time-duration': return p.ask === 'end' ? 'Duraciones: a qué hora acaba' : 'Duraciones: cuántos minutos pasan'
    case 'calendar': return CALENDAR_TEXT[p.topic]
    case 'fraction': return fractionText(p)
    case 'geo': return GEO_TEXT[p.op]
    case 'money': return MONEY_TEXT[p.mode]
    case 'word-sense': return '¿Tiene sentido la respuesta? Problemas con una solución propuesta'
    case 'measure': return measureText(p.mode, p.dimension, p.all === true)
    case 'chart': return CHART_TEXT[p.variant]
    case 'chance': return p.variant === 'likely' ? 'Qué color es más (o menos) probable sacar' : 'Seguro, posible o imposible'
    case 'pattern': return PATTERN_TEXT[p.variant]
    case 'position': return POSITION_TEXT[p.variant]
    case 'lengua': return LENGUA_SKILL_TEXT[skill] ?? `Lengua, ${LENGUA_AREA_TEXT[p.area]}: ${p.item}${p.level ? ` (${p.level})` : ''}`
    case 'ciencias': return SCIENCE_SKILL_TEXT[skill]?.long ?? `Ciencias, ${p.topic === 'agua' ? 'el ciclo del agua' : 'las capas de la atmósfera'}: ${p.idea}`
    case 'ingles': return ENGLISH_SKILL_TEXT[skill] ?? `Inglés, ${ENGLISH_AREA_TEXT[p.area]}: ${p.item}${p.level ? ` (${p.level})` : ''}`
  }
}

const CHART_TEXT = {
  pict: 'Leer pictogramas',
  'pict:x': 'Pictogramas en los que cada dibujo vale 2, 5 o 10',
  bars: 'Leer gráficas de barras',
  table: 'Leer tablas de doble entrada: grupos y opciones',
  freq: 'Frecuencia: cuántas veces sale cada dato de una lista',
  mode: 'La moda: el dato que más se repite',
}
const PATTERN_TEXT = {
  shapes: 'Series de figuras: qué va después',
  numbers: 'Series de números: el que falta',
  predict: 'Series: qué número habrá más adelante',
}
const POSITION_TEXT = {
  relative: 'Izquierda, derecha, encima y debajo',
  next: 'Qué hay al lado: izquierda y derecha',
  route: 'Recorridos en una cuadrícula con flechas',
}

const MONEY_TEXT: Record<MoneyMode, string> = {
  recognise: 'Reconocer monedas y billetes',
  pay: 'Pagar un precio exacto con monedas y billetes',
  change: 'Calcular el cambio',
  add: 'Sumar precios (euros y céntimos)',
  compare: 'Comparar precios: ¿qué cuesta más?',
  convert: 'Euros y céntimos: 1 € = 100 céntimos',
  budget: 'Presupuesto: ¿te llega el dinero? ¿cuánto falta o sobra?',
}

function measureText(mode: MeasureMode, dimension: MeasureDimension | null, all: boolean): string {
  switch (mode) {
    case 'unit': return `Elegir la unidad de ${DIMENSION_NAME[dimension ?? 'length']}`
    case 'convert': return all
      ? `Cambiar unidades de ${DIMENSION_NAME[dimension ?? 'length']}: todos los múltiplos y submúltiplos`
      : `Cambiar unidades de ${DIMENSION_NAME[dimension ?? 'length']}`
    case 'ruler': return 'Medir con la regla (cm)'
    case 'add': return 'Sumar medidas con unidades distintas'
    case 'estimate': return '¿Es razonable? Estimar medidas'
  }
}

const CLOCK_READ_TEXT: Record<30 | 15 | 5, string> = {
  30: 'Leer el reloj: en punto y media',
  15: 'Leer el reloj: cuartos (y cuarto, menos cuarto)',
  5: 'Leer el reloj de cinco en cinco minutos',
}
const CALENDAR_TEXT: Record<'units' | 'weekday' | 'month' | 'seconds', string> = {
  units: 'Unidades de tiempo: hora, minuto, día, semana',
  weekday: 'Días de la semana: qué día será dentro de unos días',
  month: 'Días de cada mes',
  seconds: 'Minutos y segundos: pasar de minutos a segundos y al revés',
}

const HUNT_TEXT: Record<'add' | 'sub' | 'mul', string> = { add: 'sumar', sub: 'restar', mul: 'multiplicar' }

/** Adult description of a fraction skill: 'frac:read:4' → 'Leer fracciones de 4 partes'. */
function fractionText(p: { op: 'shade' | 'read' | 'name' | 'of' | 'equal' | 'compare' | 'add' | 'sub'; d?: number }): string {
  switch (p.op) {
    case 'shade': return `Colorear fracciones de ${p.d} partes`
    case 'read': return `Leer fracciones de ${p.d} partes`
    case 'name': return `Nombres de fracciones de ${p.d} partes`
    case 'of': return `Fracción de una cantidad (denominador ${p.d})`
    case 'equal': return 'Figuras partidas en partes iguales'
    case 'compare': return 'Comparar fracciones con dibujos'
    case 'add': return 'Sumar fracciones de igual denominador'
    case 'sub': return 'Restar fracciones de igual denominador'
  }
}

const GEO_TEXT: Record<(typeof GEO_OPS)[number], string> = {
  'poly:name': 'Nombre de polígonos (triángulo, cuadrado, rectángulo, pentágono, hexágono)',
  'poly:sides': 'Contar lados y esquinas de polígonos',
  'line:type': 'Tipos de línea: recta, curva y poligonal',
  'line:rel': 'Rectas paralelas, perpendiculares y que se cruzan',
  'angle:type': 'Ángulos: recto, menor o mayor que un recto',
  'angle:tap': 'Encontrar los ángulos rectos de una figura',
  circle: 'Círculo y circunferencia',
  'solid:name': 'Nombre de cuerpos (cubo, prisma, pirámide, cilindro, cono, esfera)',
  'solid:roll': 'Qué cuerpos ruedan',
  'solid:faces': 'Caras planas de los cuerpos',
  perimeter: 'Perímetro: sumar los lados',
  area: 'Área: contar los cuadraditos',
  symmetry: 'Ejes de simetría',
  'line:kind': 'Recta, semirrecta y segmento',
  'angle:class': 'Ángulos: agudo, recto y obtuso',
  'tri:sides': 'Triángulos por sus lados: equilátero, isósceles y escaleno',
  'tri:angles': 'Triángulos por sus ángulos: acutángulo, rectángulo y obtusángulo',
  'quad:name': 'Cuadriláteros: cuadrado, rectángulo, rombo, romboide y trapecio',
  'circle:parts': 'Radio, diámetro, cuerda y arco de una circunferencia',
  translate: 'Traslación: mover una figura en una cuadrícula',
  'solid:count': 'Contar caras, vértices y aristas de cubo, prisma y pirámide',
}

export const ERROR_TEXT: Record<ErrorType, string> = {
  'fact': 'Resultado de la tabla o cálculo básico incorrecto',
  'carry-forgot': 'Olvida sumar la llevada',
  'carry-wrong': 'Escribe mal la llevada (o la coloca en otra columna)',
  'borrow-forgot': 'Pide prestado pero no se lo resta a la vecina (o no lo pide)',
  'smaller-from-larger': 'Resta la cifra pequeña de la grande en vez de pedir prestado',
  'zero-borrow': 'Se lía al pedir prestado a un cero',
  'misaligned': 'Coloca las cifras en columnas equivocadas',
  'remainder-too-big': 'Deja un resto igual o mayor que el divisor',
  'quotient-off': 'El cociente sale uno de más o uno de menos',
  'operation': 'Elige la operación equivocada',
  'incomplete': 'Deja casillas sin completar',
  'recognition': 'La letra se reconoció mal (no es un error de cálculo)',
  'calig-shape': 'La forma de la letra no es la del modelo',
  'calig-line': 'La letra no se apoya en la línea de abajo',
  'calig-size': 'El tamaño de la letra no es el de la pauta',
  'calig-start': 'Empieza la letra en otro sitio o con otra dirección',
  'dont-know': 'Dice que todavía no lo sabe',
  'eng-spelling': 'Escribe mal una palabra en inglés: le falta, le sobra o cambia una letra',
  'eng-near-miss': 'Escribe una palabra en inglés a una letra de la correcta («¡Casi!»)',
  'eng-listening': 'Confunde la palabra o el número que oye en inglés',
  'eng-number': 'Se equivoca en el resultado de una operación dicha en inglés',
  'sci-confusion': 'Confunde un término de Ciencias con otro del mismo tema (un paso, una capa, una pareja o una opción)',
  'sci-order': 'Pone en otro orden los pasos del ciclo del agua o las capas de la atmósfera',
  'sci-spelling': 'Escribe un término de Ciencias a una letra del correcto («¡Casi!»)',
  'bar-placement': 'Pone una cantidad en la parte equivocada de la barra',
  'place-value': 'Escribe una cifra en una columna que no le toca (valor posicional)',
  'step': 'Se equivoca en el primer paso de un problema de dos pasos',
  'false-alarm': 'Dice que hay un error cuando la cuenta está bien',
  'fraction-parts': 'Toma como partes iguales una figura que no está partida en partes iguales',
  'fraction-count': 'Confunde el número de arriba con el de abajo, o cuenta mal las partes',
  'geo-name': 'Confunde una figura, una línea, un ángulo o un cuerpo con otro',
  'geo-perimeter': 'Al sumar los lados del contorno se deja alguno',
  'left-right': 'Confunde la izquierda con la derecha (o encima con debajo)',
  'other': 'Otro tipo de error',
  'clock-hour': 'Lee mal la hora del reloj (la aguja corta)',
  'clock-minute': 'Lee mal los minutos del reloj (la aguja larga, de cinco en cinco)',
  'clock-period': 'Confunde el momento del día (mañana, tarde o noche)',
  'word-class': 'Confunde la clase de palabra (sustantivo, adjetivo, verbo o artículo, o común y propio)',
  'word-form': 'Escribe mal la palabra cambiada: el género, el número o el tiempo, o la tilde',
  'sentence-part': 'Confunde el sujeto con el predicado',
  'spelling': 'Escribe mal una letra: c/qu, g/gu/gü, r/rr o mp/mb',
  'capital': 'Olvida una mayúscula o la pone donde no va',
  'punctuation': 'Pone mal los signos o no los pone',
  'stress': 'Toca otra sílaba como la fuerte',
  'syllable': 'Cuenta mal las sílabas o las corta mal',
  'dictation': 'Escribe mal lo que oye',
  'alphabet': 'Ordena mal las palabras del abecedario',
  'word-pair': 'Confunde sinónimos, antónimos, familias o la forma de la palabra',
  'reading': 'No encuentra en el texto la frase que responde a la pregunta, o confunde el orden de lo que pasa',
}

/** Spanish description of an error type for adult dashboards. */
export function describeError(errorType: ErrorType): string {
  return ERROR_TEXT[errorType] ?? errorType
}
