/* Encuentra el error and Comprobar (docs/curriculum/PLAN_DOCENTE.md §5, DIDACTICA §1.3).
   - error-hunt: a column calculation is shown with its result. Sometimes the result is right; sometimes it carries
     the classic mistake of a bug model: the carry not added (carry-forgot), the borrow not paid back (borrow-forgot),
     a single-digit fact that is off (fact), or a digit written in the wrong column (place-value). The child decides,
     and when there is an error marks the column and writes the right result.
   - check-calc: a claim «left op right = claimed» (sometimes false, with one of the same kinds of error). The child
     writes the check operation (claimed − right, claimed + right, or divisor × quotient + remainder) and decides.
   Every wrong value is produced by a bug model and checked to be genuinely wrong. Errors are tagged with their type
   (ErrorType), so the adult report can say «en qué falla». Hints never state the right result. */
import type {
  Answer, CheckCalcExercise, CheckResult, ErrorHuntExercise, ErrorType, Hint, Rng,
} from '@/types'
import { digitAt, digitCount, fromDigits } from './arith'
import { columnWithArticle } from './feedback'
import { genAddOperands, genMul2x1, genSubPair } from './numbers'
import { pick, randInt, shuffle } from './rng'
import { checkSkill, huntSkill, type CheckOp, type HuntOp } from './skills'

// ---------------------------------------------------------------- bug models

/** Addition where no column passes a carry: each column keeps only its own units. */
export function addWithoutCarry(ops: readonly number[]): number {
  const cols = Math.max(...ops.map(digitCount))
  const digits: number[] = []
  for (let i = 0; i < cols; i++) digits.push(ops.reduce((s, n) => s + digitAt(n, i), 0) % 10)
  return fromDigits(digits)
}

/** Subtraction that borrows but never pays the ten back (the lender keeps its digit). */
export function subBorrowForgot(minuend: number, subtrahend: number): number {
  const cols = digitCount(minuend)
  const digits: number[] = []
  for (let i = 0; i < cols; i++) {
    const a = digitAt(minuend, i)
    const b = digitAt(subtrahend, i)
    digits.push(a >= b ? a - b : a + 10 - b)
  }
  return fromDigits(digits)
}

/** 2-digit × 1-digit where the carry of the units is never added to the tens. */
export function mulCarryForgot(top: number, bottom: number): number {
  const units = (top % 10) * bottom
  const tens = Math.floor(top / 10) * bottom
  return tens * 10 + (units % 10)
}

/** One digit of n moved by delta (±1) in column `col`; null when the digit would leave 0..9. */
export function nudgeDigit(n: number, col: number, delta: number): number | null {
  if (col >= digitCount(n)) return null
  const d = digitAt(n, col)
  const nd = d + delta
  if (nd < 0 || nd > 9) return null
  return n + (nd - d) * 10 ** col
}

/** Two neighbouring digits of n swapped (a digit written in the wrong column); null when they are equal. */
export function swapDigits(n: number, i: number, j: number): number | null {
  if (i >= digitCount(n) || j >= digitCount(n)) return null
  const a = digitAt(n, i)
  const b = digitAt(n, j)
  if (a === b) return null
  return n + (b - a) * 10 ** i + (a - b) * 10 ** j
}

/** First column (units = 0) where two numbers differ, or null when they are equal. */
export function firstDifferentColumn(a: number, b: number): number | null {
  const cols = Math.max(digitCount(a), digitCount(b))
  for (let i = 0; i < cols; i++) if (digitAt(a, i) !== digitAt(b, i)) return i
  return null
}

interface Bug { value: number; type: ErrorType }

/** The bugs that fit an operation, in random order, each one a genuinely different value. */
function bugsFor(op: 'add' | 'sub' | 'mul', operands: number[], rng: Rng): Bug[] {
  const out: Bug[] = []
  const add = (value: number, type: ErrorType) => {
    if (value >= 0) out.push({ value, type })
  }
  const [x, y] = operands
  if (op === 'add') add(addWithoutCarry([x, y]), 'carry-forgot')
  if (op === 'sub') add(subBorrowForgot(x, y), 'borrow-forgot')
  if (op === 'mul') add(mulCarryForgot(x, y), 'carry-forgot')
  return shuffle(rng, out)
}

/**
 * A wrong result of the same family as `answer`: one of three kinds, in a random order so every kind shows up: the bug
 * model of the operation (carry or borrow forgotten), one digit off by one («fact»), or two neighbouring digits swapped
 * («place-value»). The order is random; each kind is genuinely wrong.
 */
function wrongValue(answer: number, models: Bug[], rng: Rng): Bug | null {
  const fromModel = (): Bug | null => {
    const valid = models.filter((b) => b.value !== answer && b.value >= 0)
    return valid.length ? valid[0] : null
  }
  const fromFact = (): Bug | null => {
    const cols = digitCount(answer)
    for (const col of shuffle(rng, Array.from({ length: cols }, (_, i) => i))) {
      for (const delta of shuffle(rng, [1, -1])) {
        const v = nudgeDigit(answer, col, delta)
        if (v !== null && v !== answer && v >= 0) return { value: v, type: 'fact' }
      }
    }
    return null
  }
  const fromPlace = (): Bug | null => {
    const cols = digitCount(answer)
    for (const i of shuffle(rng, Array.from({ length: Math.max(0, cols - 1) }, (_, k) => k))) {
      const v = swapDigits(answer, i, i + 1)
      if (v !== null && v !== answer) return { value: v, type: 'place-value' }
    }
    return null
  }
  const order = pick(rng, [
    [fromModel, fromFact, fromPlace],
    [fromFact, fromPlace, fromModel],
    [fromPlace, fromModel, fromFact],
  ])
  for (const make of order) {
    const bug = make()
    if (bug) return bug
  }
  return null
  return null
}

// ---------------------------------------------------------------- encuentra el error

/** Two operands of the operation with the carries (add), borrows (sub) or the carry (mul) the bug needs. */
function operandsForHunt(op: HuntOp, rng: Rng): [number, number] | null {
  if (op === 'add') {
    const digits = pick(rng, [2, 3])
    // Capped: the sum keeps the digits of the operands (never past 999, the top of 2.º).
    return genAddOperands(rng, digits, randInt(rng, 1, digits - 1), digits, true)
  }
  if (op === 'sub') {
    const digits = pick(rng, [2, 3])
    return genSubPair(rng, digits, randInt(rng, 1, digits - 1))
  }
  return genMul2x1(rng, true)
}

const HUNT_SYMBOL: Record<HuntOp, string> = { add: '+', sub: '−', mul: '×' }

/** An encuentra el error. `wrong` decides whether the shown result carries an error (it is then tagged). */
export function genErrorHunt(op: HuntOp, rng: Rng, wrong: boolean): ErrorHuntExercise {
  for (let attempt = 0; attempt < 120; attempt++) {
    const pair = operandsForHunt(op, rng)
    if (!pair) continue
    const [top, bottom] = pair
    const answer = op === 'add' ? top + bottom : op === 'sub' ? top - bottom : top * bottom
    let shown = answer
    let errorType: ErrorType | null = null
    if (wrong) {
      const models = bugsFor(op, [top, bottom], rng)
      const bug = wrongValue(answer, models, rng)
      if (!bug) continue
      shown = bug.value
      errorType = bug.type
    }
    const wrongColumn = firstDifferentColumn(shown, answer)
    if (wrong !== (wrongColumn !== null)) continue
    const digits = Math.max(digitCount(top), digitCount(bottom), digitCount(answer))
    return {
      id: `error-hunt:${op}:${top}${HUNT_SYMBOL[op]}${bottom}=${shown}`,
      kind: 'error-hunt',
      skill: huntSkill(op),
      difficulty: op === 'mul' ? 3 : digits >= 3 ? 3 : 2,
      op, top, bottom, shown, answer, wrongColumn, errorType,
    }
  }
  throw new Error(`bugs: no ${op} calculation could be built`)
}

// ---------------------------------------------------------------- comprobar

/** A claim with the check operation the child writes. `ok` decides whether the claim is true. */
export function genCheckCalc(op: CheckOp, rng: Rng, ok: boolean): CheckCalcExercise {
  for (let attempt = 0; attempt < 120; attempt++) {
    if (op === 'div') {
      const d = randInt(rng, 2, 9)
      const q = randInt(rng, 2, Math.min(99, Math.floor(999 / d)))
      const r = randInt(rng, 0, d - 1)
      const dividend = d * q + r
      let claimedQ = q
      let claimedR = r
      let errorType: ErrorType | null = null
      if (!ok) {
        const kind = pick(rng, ['quotient-off', 'remainder-too-big', 'place-value'] as const)
        if (kind === 'quotient-off') { claimedQ = q + 1; errorType = 'quotient-off' }
        if (kind === 'remainder-too-big') { claimedR = r + d; errorType = 'remainder-too-big' }
        if (kind === 'place-value') {
          const v = q >= 10 ? swapDigits(q, 0, 1) : null
          if (v === null) continue
          claimedQ = v
          errorType = 'place-value'
        }
      }
      const isOk = claimedQ === q && claimedR === r
      if (isOk !== ok) continue
      return {
        id: `check-calc:div:${dividend}/${d}=${claimedQ}r${claimedR}`,
        kind: 'check-calc', skill: checkSkill('div'), difficulty: 3,
        op: 'div', left: dividend, right: d, claimed: claimedQ, remainder: claimedR,
        answer: d * claimedQ + claimedR, ok: isOk, errorType,
      }
    }
    if (op === 'add') {
      const digits = pick(rng, [2, 3])
      const pair = genAddOperands(rng, digits, randInt(rng, 0, digits - 1))
      if (!pair) continue
      const [l, r] = pair
      const sum = l + r
      // The check is «result − one addend = the other one»: it can never be negative (no minus key; «12 + 68 = 8»).
      let claimed = sum
      let errorType: ErrorType | null = null
      if (!ok) {
        const bug = wrongValue(sum, bugsFor('add', [l, r], rng), rng)
        if (!bug) continue
        claimed = bug.value
        errorType = bug.type
      }
      if ((claimed === sum) !== ok || claimed < Math.max(l, r)) continue
      return {
        id: `check-calc:add:${l}+${r}=${claimed}`, kind: 'check-calc', skill: checkSkill('add'), difficulty: digits === 3 ? 3 : 2,
        op: 'add', left: l, right: r, claimed, answer: claimed - r, ok, errorType,
      }
    }
    // sub
    const digits = pick(rng, [2, 3])
    const pair = genSubPair(rng, digits, randInt(rng, 0, digits - 1))
    if (!pair) continue
    const [m, s] = pair
    const diff = m - s
    let claimed = diff
    let errorType: ErrorType | null = null
    if (!ok) {
      const bug = wrongValue(diff, bugsFor('sub', [m, s], rng), rng)
      if (!bug) continue
      claimed = bug.value
      errorType = bug.type
    }
    if ((claimed === diff) !== ok) continue
    return {
      id: `check-calc:sub:${m}-${s}=${claimed}`, kind: 'check-calc', skill: checkSkill('sub'), difficulty: digits === 3 ? 3 : 2,
      op: 'sub', left: m, right: s, claimed, answer: claimed + s, ok, errorType,
    }
  }
  throw new Error(`bugs: no ${op} claim could be built`)
}

// ---------------------------------------------------------------- grading

/** Child-facing comment for each kind of mistake (shown after a wrong verdict). */
export const MISSED: Record<ErrorType, string> = {
  'calig-shape': 'La forma de la letra no es la del modelo. Sigue el dibujo de la pauta.',
  'calig-line': 'La letra tiene que apoyarse en la línea de abajo.',
  'calig-size': 'La letra tiene que llegar hasta la línea de arriba, ni más ni menos.',
  'calig-start': 'Empieza la letra por el punto verde y sigue la flecha.',
  'carry-forgot': '¡Ojo con la mochila! Hay una llevada que no se ha sumado en esa cuenta.',
  'borrow-forgot': 'Si la vecina te presta, ella se queda con 1 menos. ¡Mira esa resta!',
  fact: 'Hay una cuenta de una sola cifra que no sale. Mira la cuenta columna a columna.',
  'place-value': 'Hay una cifra escrita en una columna que no le toca. Mira el sitio de cada cifra.',
  'clock-hour': 'La hora del reloj no es esa. Mira la aguja corta.',
  'clock-minute': 'Los minutos no son esos. Cuenta con la aguja larga de cinco en cinco.',
  'clock-period': 'Ese momento del día no es el que toca. Mira si es de la mañana, de la tarde o de la noche.',
  'quotient-off': 'Si el cociente (lo que le toca a cada uno) es demasiado grande o pequeño, lo que sobra no cuadra. Revisa la prueba.',
  'remainder-too-big': 'Lo que sobra (el resto) tiene que ser menor que el número entre el que repartes (el divisor). ¡Cabe una vez más!',
  'false-alarm': 'Esa cuenta estaba bien. Compruébala otra vez, columna a columna.',
  'bar-placement': 'Revisa el dibujo: cada número va en su parte.',
  step: 'Revisa el primer paso de la historia.',
  operation: 'Revisa la operación: ¿se juntan, se quitan, se repiten o se reparten?',
  other: 'Revisa la cuenta con calma.',
  'fraction-parts': 'Mira si las partes son del mismo tamaño antes de contarlas.',
  'fraction-count': 'Cuenta bien: arriba las partes de color, abajo todas las partes iguales.',
  'geo-name': 'Mira bien la figura: cuenta sus lados y esquinas, y fíjate en cómo es.',
  'geo-perimeter': 'Para el contorno hay que sumar todos los lados, ni uno más ni uno menos.',
  'left-right': 'Mira bien hacia qué lado está: izquierda o derecha.',
  'carry-wrong': 'En cada casa solo cabe una cifra: revisa las llevadas.',
  misaligned: 'Coloca las cifras empezando por la derecha: unidades debajo de unidades.',
  'smaller-from-larger': 'Resta siempre el número pequeño del grande, en cada columna.',
  'zero-borrow': 'Cuidado con el cero: no tiene nada que prestar. Pide a la casa siguiente.',
  incomplete: 'Te falta algo por escribir.',
  recognition: 'Revisa la cuenta con calma.',
  'dont-know': 'Revisa la cuenta con calma.',
  'word-class': 'Esa palabra no es de la clase que se pide. Mira otra vez qué hace o cómo es.',
  'word-form': 'La palabra cambiada no es esa. Revisa el género, el número o la terminación.',
  'sentence-part': 'Esa palabra no está en la parte de la frase que se pide. Piensa quién hace la acción.',
  'spelling': 'Revisa la letra que falta: di la palabra despacio y piensa qué letra suena.',
  'capital': 'Revisa la mayúscula: los nombres de personas y de lugares empiezan con mayúscula.',
  'punctuation': 'Revisa los signos: ¿falta alguno, o sobra?',
  'stress': 'Esa sílaba no es la fuerte. Dila despacio y busca la que suena más.',
  'syllable': 'Cuenta los golpes de voz: cada golpe es una sílaba.',
  'dictation': 'Escucha otra vez y piensa cómo se escribe cada sonido.',
  'alphabet': 'Mira la primera letra de cada palabra y, si es igual, la segunda.',
  'word-pair': 'Piensa en lo que quiere decir la palabra y vuelve a mirar las opciones.',
  'reading': 'Vuelve a leer el texto despacio y busca la frase que habla de eso.',
  'eng-spelling': 'Mira cada letra de la palabra en inglés y compárala con el dibujo.',
  'eng-near-miss': 'Casi: revisa una sola letra de la palabra.',
  'eng-listening': 'Escucha otra vez la palabra o el número antes de tocar.',
  'eng-number': 'Repasa la operación en inglés: primero el primer número, luego el signo y luego el segundo.',
  'sci-confusion': 'Mira otra vez el dibujo: cada nombre tiene su sitio y su porqué.',
  'sci-order': 'Cuenta el recorrido otra vez desde el principio, paso a paso.',
  'sci-spelling': 'Casi lo tienes: lee la palabra despacio y fíjate en cada letra.',
}

export const HUNT_FEEDBACK = {
  right: '¡Muy bien! La cuenta está bien. Comprobarla también es aprender.',
  falseAlarm: 'Esta cuenta estaba bien. Compruébala otra vez, columna a columna.',
  wrongColumn: 'Mira otra vez: ¿en qué columna hay un número que no sale?',
  wrongValue: 'Escribe el resultado entero de la cuenta, bien hecho.',
  digitOnly: '¡Bien, esa cifra es la buena! Ahora escribe el resultado entero: todas las cifras.',
  incomplete: 'Primero di si la cuenta está bien. Si no lo está, marca la columna y escribe el resultado.',
  correct: '¡Lo has encontrado! Cada error tiene su columna.',
}

export const CHECK_FEEDBACK = {
  correct: '¡Muy bien! Has comprobado con la operación contraria.',
  falseAlarm: 'La cuenta estaba bien: la prueba sale igual. ¡No dudes de ti!',
  value: 'Escribe bien la cuenta de comprobación.',
  incomplete: 'Escribe la cuenta de comprobación y di si la cuenta está bien.',
}

/** Columns of the shown result that differ from the right one: any of them is a good place to say «aquí hay un error». */
function wrongColumnsOf(ex: ErrorHuntExercise): number[] {
  const cols = Math.max(digitCount(ex.shown), digitCount(ex.answer))
  return Array.from({ length: cols }, (_, i) => i).filter((i) => digitAt(ex.shown, i) !== digitAt(ex.answer, i))
}

/**
 * Grades an encuentra el error. The final answer decides (P1): when there is an error and the child writes the right
 * result, it is right, whatever column she tapped (the column only guides). Without the right result, the column and
 * the number she wrote say where to look.
 */
/* «Me llevo una abajo»: the same wrong digit of a subtraction is the 1 not added below in the next house (there is no
   neighbour that lends). The messages of the subtractions follow the method the adult chose. */
const MISSED_CARRY: Partial<Record<ErrorType, string>> = {
  'borrow-forgot': 'Con «me llevo una», la cifra de abajo de la casa de al lado tiene 1 más. ¡Mira esa resta!',
  'zero-borrow': 'Cuidado con las casas que tienen un 0 arriba: si arriba hay menos, súmale 10 y llévate una abajo.',
}
const HUNT_WORKED_CARRY: Partial<Record<ErrorType, string>> = {
  'borrow-forgot': 'Con «me llevo una», ¿se ha sumado 1 a la cifra de abajo de la casa de al lado?',
  'zero-borrow': 'Cuidado con el 0 de arriba: si arriba hay menos, súmale 10 y llévate una abajo.',
}
const carrySub = (ex: ErrorHuntExercise, method?: string) => ex.op === 'sub' && method === 'carry'

export function checkErrorHunt(ex: ErrorHuntExercise, answer: Answer, method?: string): CheckResult {
  const expected = ex.wrongColumn === null ? 'bien' : `columna ${ex.wrongColumn + 1}: ${ex.answer}`
  const shown = String(ex.shown)
  if (answer.type !== 'hunt') return { correct: false, given: '', expected, errorType: 'other', feedback: '¿Me lo escribes otra vez?' }
  if (answer.ok === null || answer.ok === undefined) return { correct: false, given: '?', expected, errorType: 'incomplete', feedback: HUNT_FEEDBACK.incomplete }
  const right = ex.wrongColumn === null
  if (right) {
    if (answer.ok) return { correct: true, given: 'bien', expected, feedback: HUNT_FEEDBACK.right }
    return { correct: false, given: 'error', expected, errorType: 'false-alarm', feedback: HUNT_FEEDBACK.falseAlarm }
  }
  const type: ErrorType = ex.errorType ?? 'other'
  const missed = (carrySub(ex, method) && MISSED_CARRY[type]) || MISSED[type]
  if (answer.ok === true) return { correct: false, given: `bien (${shown})`, expected, errorType: type, feedback: missed }
  const column = answer.column ?? null
  const given = `error${column === null ? '' : ` en la columna ${column + 1}`}: ${answer.value ?? '?'}`
  if (answer.value === ex.answer) return { correct: true, given, expected, feedback: HUNT_FEEDBACK.correct }
  if (column === null) return { correct: false, given: 'error', expected, errorType: 'incomplete', feedback: HUNT_FEEDBACK.incomplete }
  const bad = wrongColumnsOf(ex)
  if (!bad.includes(column)) return { correct: false, given, expected, errorType: type, wrongColumns: [column], feedback: HUNT_FEEDBACK.wrongColumn }
  if (answer.value === null || answer.value === undefined) return { correct: false, given, expected, errorType: 'incomplete', feedback: HUNT_FEEDBACK.incomplete }
  const feedback = answer.value === digitAt(ex.answer, column) ? HUNT_FEEDBACK.digitOnly : HUNT_FEEDBACK.wrongValue
  return { correct: false, given, expected, errorType: type, wrongColumns: [column], feedback }
}

/** The check of a claim and the number it has to give back: the first number of the claim (sum: either addend). */
function proofOf(ex: CheckCalcExercise): { text: string; target: number } {
  if (ex.op === 'sub') return { text: `${ex.claimed} + ${ex.right}`, target: ex.left }
  if (ex.op === 'add') return { text: `${ex.claimed} − ${ex.right}`, target: ex.left }
  return { text: `${ex.right} × ${ex.claimed} + ${ex.remainder ?? 0}`, target: ex.left }
}

/** The values of a valid check: for a sum, «result − either addend» (it gives back the other one); for a difference,
    «result + the number taken away» (the first number) or «first number − result» (the number taken away). */
function validChecks(ex: CheckCalcExercise): number[] {
  if (ex.op === 'add') return [ex.claimed - ex.right, ex.claimed - ex.left]
  if (ex.op === 'sub') return [ex.answer, ex.left - ex.claimed]
  return [ex.answer]
}

/**
 * Grades a comprobar. The verdict is the final answer and decides alone (P1): the right verdict is right with the check
 * box empty, with any valid check (for a sum, subtracting either addend) or with a check that does not come out. The
 * check box is an intermediate step: it only guides, with a kind note that shows the check worked out.
 */
export function checkCheckCalc(ex: CheckCalcExercise, answer: Answer): CheckResult {
  const expected = `${ex.answer}; ${ex.ok ? 'bien' : 'mal'}`
  if (answer.type !== 'verdict') return { correct: false, given: '', expected, errorType: 'other', feedback: '¿Me lo escribes otra vez?' }
  if (answer.ok === null || answer.ok === undefined) {
    return { correct: false, given: '?', expected, errorType: 'incomplete', feedback: CHECK_FEEDBACK.incomplete }
  }
  const value = answer.value ?? null
  const given = `${value ?? '?'} ${answer.ok ? 'bien' : 'mal'}`
  const proof = proofOf(ex)
  if (answer.ok !== ex.ok) {
    if (ex.ok) return { correct: false, given, expected, errorType: 'false-alarm', feedback: CHECK_FEEDBACK.falseAlarm }
    const type: ErrorType = ex.errorType ?? 'other'
    // She said «bien» to a wrong claim. Her own check tells her so when it does not give back the first number (or,
    // with «first − result» for a difference, the number taken away).
    const otherSubCheck = ex.op === 'sub' && value === ex.left - ex.claimed
    const feedback = otherSubCheck && value !== ex.right
      ? `Tu prueba da ${value} y el número que restas es ${ex.right}: no coinciden, así que la cuenta está mal.`
      : value !== null && !otherSubCheck && value !== proof.target
        ? `Tu prueba da ${value} y arriba pone ${proof.target}: no coinciden, así que la cuenta está mal.`
        : `Haz la prueba con calma: ${proof.text} = ? Si no sale ${proof.target}, la cuenta está mal.`
    return { correct: false, given, expected, errorType: type, feedback }
  }
  if (value === null || validChecks(ex).includes(value)) return { correct: true, given, expected, feedback: CHECK_FEEDBACK.correct }
  // Right verdict, check that does not come out: still right; the note shows the check worked out.
  return { correct: true, given, expected, feedback: `¡Bien decidido! Repasa tu prueba: ${proof.text} = ${ex.answer}.` }
}

const HUNT_RESULT_SYMBOL: Record<ErrorHuntExercise['op'], string> = { add: '+', sub: '−', mul: '×' }

/** The solution of an encuentra el error, for the solution panel: «La cuenta estaba bien: 75 × 4 = 300» or
    «El error está en las centenas: 73 × 4 = 292». */
export function explainHunt(ex: ErrorHuntExercise): string {
  const calc = `${ex.top} ${HUNT_RESULT_SYMBOL[ex.op]} ${ex.bottom} = ${ex.answer}`
  if (ex.wrongColumn === null) return `La cuenta estaba bien: ${calc}`
  return `El error está en ${columnWithArticle(ex.wrongColumn)}: ${calc}`
}

// ---------------------------------------------------------------- hints

export const HUNT_WORKED: Record<ErrorType, string> = {
  'calig-shape': 'Compara la forma con el modelo de la pauta.',
  'calig-line': 'Mira si la letra se apoya en la línea de abajo.',
  'calig-size': 'Mira si la letra llega solo hasta la línea de arriba.',
  'calig-start': 'Mira por dónde empieza la letra y hacia dónde va.',
  'carry-forgot': 'Mira las llevadas: ¿has sumado la que viene de la columna de la derecha?',
  'borrow-forgot': 'Si la vecina te presta, ¿se queda con 1 menos?',
  fact: 'Revisa una sola cuenta de una cifra: ¿cuánto da de verdad?',
  'place-value': 'Revisa en qué columna está cada cifra del resultado.',
  'clock-hour': 'Revisa la aguja corta: ¿qué hora marca?',
  'clock-minute': 'Revisa la aguja larga: ¿cuántos minutos cuenta?',
  'clock-period': 'Revisa el momento del día.',
  'quotient-off': 'Revisa cuántas veces cabe el divisor en el número que repartes. El divisor es el número entre el que repartes.',
  'remainder-too-big': 'Revisa que lo que sobra (el resto) sea menor que el número entre el que repartes (el divisor).',
  'false-alarm': 'Repasa la cuenta columna a columna.',
  'bar-placement': 'Repasa la cuenta columna a columna.',
  step: 'Repasa la cuenta columna a columna.',
  operation: 'Repasa la cuenta columna a columna.',
  other: 'Repasa la cuenta columna a columna.',
  'fraction-parts': 'Repasa si las partes son iguales.',
  'fraction-count': 'Repasa qué número va arriba y cuál abajo.',
  'geo-name': 'Repasa la figura lado a lado.',
  'geo-perimeter': 'Repasa que has sumado todos los lados.',
  'left-right': 'Repasa hacia qué lado está cada cosa.',
  'carry-wrong': 'Repasa las llevadas, una a una.',
  misaligned: 'Repasa que cada cifra esté en su columna.',
  'smaller-from-larger': 'Resta siempre el número pequeño del grande, en cada columna.',
  'zero-borrow': 'Cuidado con el cero al pedir prestado.',
  incomplete: 'Repasa la cuenta columna a columna.',
  recognition: 'Repasa la cuenta columna a columna.',
  'dont-know': 'Repasa la cuenta columna a columna.',
  'word-class': 'Mira qué hace la palabra o cómo es: ¿responde a qué pregunta?',
  'word-form': 'Cambia solo lo que se pide (género, número o tiempo) y revisa la terminación.',
  'sentence-part': 'Pregúntate quién hace la acción: esa parte es el sujeto.',
  'spelling': 'Que diga la palabra despacio y piense qué letra suena.',
  'capital': 'Que mire la primera letra de los nombres propios y del principio de cada frase.',
  'punctuation': 'Que lea la frase en voz alta y se fije en cómo suena al final.',
  'stress': 'Que diga la palabra con palmadas y note la sílaba que suena más fuerte.',
  'syllable': 'Que cuente las sílabas con palmadas antes de responder.',
  'dictation': 'Que repita la palabra en voz baja, sílaba a sílaba, antes de escribirla.',
  'alphabet': 'Que compare la primera letra de cada palabra con el abecedario.',
  'word-pair': 'Que diga cada opción en una frase para ver cuál encaja.',
  'reading': 'Que vuelva al texto y compruebe cada opción con la frase donde se habla de eso.',
  'eng-spelling': 'Que deletree la palabra letra a letra y la compare con el dibujo.',
  'eng-near-miss': 'Que revise una sola letra: casi está bien.',
  'eng-listening': 'Que vuelva a oír la palabra o el número y lo diga en voz alta.',
  'eng-number': 'Que diga la operación en inglés y haga la cuenta paso a paso.',
  'sci-confusion': 'Que señale en el dibujo la zona de cada término y diga con sus palabras qué pasa allí.',
  'sci-order': 'Que cuente el recorrido en voz alta, paso a paso, y después ordene las tarjetas.',
  'sci-spelling': 'Que lea la palabra en voz alta, por sílabas, y la escriba despacio.',
}

/** Hints of an encuentra el error: the method, the column, then the kind of mistake, never the right result. */
export function huntHints(ex: ErrorHuntExercise, method?: string): Hint[] {
  const where = ex.wrongColumn !== null ? ` Mira bien ${columnWithArticle(ex.wrongColumn)}.` : ' Si todas las columnas salen bien, la cuenta está bien.'
  const params = { a: ex.top, b: ex.bottom, digits: Math.max(digitCount(ex.top), digitCount(ex.bottom), digitCount(ex.shown)) }
  return [
    { level: 1, text: 'Repasa la cuenta desde las unidades, columna a columna. Puede haber un solo error.', visual: 'none' },
    { level: 2, text: 'Mira cada columna: ¿lo que se escribe es lo que sale de hacer esa columna?', visual: 'place-value', params },
    { level: 3, text: `${ex.errorType ? (carrySub(ex, method) && HUNT_WORKED_CARRY[ex.errorType]) || HUNT_WORKED[ex.errorType] : 'Repasa la cuenta columna a columna.'}${where}`, visual: 'none' },
  ]
}

/** Hints of a comprobar: which operation checks which, then the check written out (the number is the child's). */
export function checkHints(ex: CheckCalcExercise): Hint[] {
  const l1 = ex.op === 'sub'
    ? 'Para comprobar una resta, suma el resultado y el número de abajo: ¿sale el de arriba?'
    : ex.op === 'add'
      ? 'Para comprobar una suma, resta el número de abajo al resultado: ¿sale el otro número?'
      : 'Multiplica el resultado por el número entre el que repartes y suma lo que sobra: ¿te sale el número del principio?'
  const l3 = ex.op === 'sub'
    ? `${ex.claimed} + ${ex.right} = ?`
    : ex.op === 'add'
      ? `${ex.claimed} − ${ex.right} = ?`
      : `${ex.right} × ${ex.claimed} + ${ex.remainder ?? 0} = ?`
  return [
    { level: 1, text: l1, visual: 'none' },
    { level: 2, text: 'Escribe la cuenta de comprobación. Después decide si la cuenta de arriba está bien.', visual: 'none' },
    { level: 3, text: `Cuenta: ${l3}`, visual: 'none' },
  ]
}
