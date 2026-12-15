/* Problemas con barras (docs/curriculum/PLAN_DOCENTE.md §5). A story is drawn as a bar diagram: each number goes on
   the piece of the bar that it is (lo que tiene, lo que cambia, el total, una parte, cada grupo), and the unknown
   piece is the «?». Then the child chooses the operation and writes the result. The same problem can be asked
   without the drawing: that is the second rung of the ladder (withBar false).
   Kinds (PLAN §5): cambio (change), comparación (compare), combinación (combine), reparto (share and groups), and
   two-step problems (dos pasos) and three-step ones (varios pasos, bar:three). Pure: no React. Numbers are generated so
   that no result equals a number of the story, which keeps the hints free of the answer. */
import type {
  Answer, BarOp, BarProblemExercise, BarProblemKind, BarSlot, BarStep, CheckResult, Hint, Rng,
} from '@/types'
import { pick, randInt, shuffle } from './rng'
import type { BarSkillOp } from './skills'
import { barSkill } from './skills'

interface Built {
  text: string
  bar: BarSlot[]
  steps: BarStep[]
  unit: string
}

interface Variant {
  id: string
  problem: BarProblemKind
  /** `small`: the 2.º version (bar:mul:small), with groups of 2, 3, 4, 5 or 10 only. */
  build: (rng: Rng, small: boolean) => Built | null
}

const cell = (id: string, name: string, row: number, kind: BarSlot['kind'], value: number | null): BarSlot =>
  ({ id, name, row, kind, value })

const stepOf = (op: BarOp, a: number, b: number): BarStep => {
  const result = op === 'add' ? a + b : op === 'sub' ? a - b : op === 'mul' ? a * b : Math.floor(a / b)
  return { op, a, b, result }
}

/** A result that a child can meet on its own: positive and not one of the numbers of the story. */
const fine = (result: number, given: number[]) => result >= 1 && !given.includes(result)

/** A chain of steps where no intermediate or final result is one of the numbers of the story (the given ones). */
const chainFine = (steps: BarStep[], given: number[]) => steps.every((s) => fine(s.result, given))

/** Tries `make` a few times; the builders return null when the numbers do not read well. */
function tries(make: () => Built | null, n = 25): Built | null {
  for (let i = 0; i < n; i++) {
    const b = make()
    if (b) return b
  }
  return null
}

const VARIANTS: Record<BarSkillOp, Variant[]> = {
  add: [
    {
      id: 'change-add', problem: 'change',
      build: (rng) => tries(() => {
        const a = randInt(rng, 12, 60)
        const b = randInt(rng, 4, 30)
        const s = stepOf('add', a, b)
        if (!fine(s.result, [a, b])) return null
        return {
          text: `{child} tenía ${a} cromos. Su hermano le da ${b} más. ¿Cuántos cromos tiene ahora?`,
          bar: [cell('start', 'Tenía', 0, 'segment', a), cell('change', 'Le dan', 0, 'segment', b), cell('end', 'Ahora', 0, 'total', null)],
          steps: [s], unit: 'cromos',
        }
      }),
    },
    {
      id: 'combine-total', problem: 'combine',
      build: (rng) => tries(() => {
        const p = randInt(rng, 8, 40)
        const q = randInt(rng, 5, 35)
        const s = stepOf('add', p, q)
        if (!fine(s.result, [p, q])) return null
        return {
          text: `En la clase hay ${p} niñas y ${q} niños. ¿Cuántos alumnos hay?`,
          bar: [cell('girls', 'Niñas', 0, 'segment', p), cell('boys', 'Niños', 0, 'segment', q), cell('all', 'Alumnos', 0, 'total', null)],
          steps: [s], unit: 'alumnos',
        }
      }),
    },
  ],
  sub: [
    {
      id: 'change-sub-end', problem: 'change',
      build: (rng) => tries(() => {
        const a = randInt(rng, 20, 80)
        const b = randInt(rng, 3, a - 5)
        const s = stepOf('sub', a, b)
        if (!fine(s.result, [a, b])) return null
        return {
          text: `{child} tenía ${a} canicas y en el recreo pierde ${b}. ¿Cuántas le quedan?`,
          // What she had is the whole bar; what she loses and what is left are its two pieces.
          bar: [cell('change', 'Pierde', 0, 'segment', b), cell('end', 'Le quedan', 0, 'segment', null), cell('start', 'Tenía', 0, 'total', a)],
          steps: [s], unit: 'canicas',
        }
      }),
    },
    {
      id: 'change-unknown', problem: 'change',
      build: (rng) => tries(() => {
        const a = randInt(rng, 10, 50)
        const k = randInt(rng, 4, 30)
        const c = a + k
        const s = stepOf('sub', c, a)
        if (!fine(s.result, [a, c])) return null
        return {
          text: `Al principio había ${a} estrellas en el cielo. Ahora hay ${c}. ¿Cuántas estrellas han salido?`,
          bar: [cell('before', 'Antes', 0, 'segment', a), cell('came', 'Han salido', 0, 'segment', null), cell('now', 'Ahora', 0, 'total', c)],
          steps: [s], unit: 'estrellas',
        }
      }),
    },
    {
      id: 'combine-part', problem: 'combine',
      build: (rng) => tries(() => {
        const t = randInt(rng, 30, 90)
        const p = randInt(rng, 8, t - 8)
        const s = stepOf('sub', t, p)
        if (!fine(s.result, [p, t])) return null
        return {
          text: `En la clase hay ${t} alumnos. ${p} son niñas. ¿Cuántos son niños?`,
          bar: [cell('girls', 'Niñas', 0, 'segment', p), cell('boys', 'Niños', 0, 'segment', null), cell('all', 'Alumnos', 0, 'total', t)],
          steps: [s], unit: 'niños',
        }
      }),
    },
    {
      id: 'compare-diff', problem: 'compare',
      build: (rng) => tries(() => {
        const a = randInt(rng, 20, 70)
        const b = randInt(rng, 5, a - 5)
        const s = stepOf('sub', a, b)
        if (!fine(s.result, [a, b])) return null
        return {
          text: `{child} tiene ${a} canicas y su amigo tiene ${b}. ¿Cuántas canicas más tiene {child}?`,
          // The pieces carry the names of the story (P3), not «Tú», «Amigo» or «Diferencia».
          bar: [cell('me', 'Sus canicas', 0, 'segment', a), cell('friend', 'Las de su amigo', 1, 'segment', b), cell('more', 'Las que tiene de más', 2, 'segment', null)],
          steps: [s], unit: 'canicas',
        }
      }),
    },
    {
      id: 'compare-small', problem: 'compare',
      build: (rng) => tries(() => {
        const a = randInt(rng, 20, 70)
        const d = randInt(rng, 3, a - 5)
        const s = stepOf('sub', a, d)
        if (!fine(s.result, [a, d])) return null
        return {
          text: `Ana tiene ${a} canicas, que son ${d} más que las de Luis. ¿Cuántas canicas tiene Luis?`,
          bar: [cell('ana', 'Canicas de Ana', 0, 'segment', a), cell('luis', 'Canicas de Luis', 1, 'segment', null), cell('more', 'Las que Ana tiene de más', 2, 'segment', d)],
          steps: [s], unit: 'canicas',
        }
      }),
    },
  ],
  mul: [
    {
      id: 'groups-total', problem: 'share',
      build: (rng, small) => tries(() => {
        const n = small ? randInt(rng, 2, 5) : randInt(rng, 3, 6)
        const p = small ? pick(rng, [2, 3, 4, 5, 10]) : randInt(rng, 3, 9)
        const s = stepOf('mul', n, p)
        if (!fine(s.result, [n, p])) return null
        return {
          text: `En la tienda hay ${n} cajas con ${p} lápices en cada una. ¿Cuántos lápices hay en total?`,
          bar: [cell('boxes', 'Cajas', 0, 'count', n), cell('each', 'Cada una', 0, 'segment', p), cell('all', 'Total', 0, 'total', null)],
          steps: [s], unit: 'lápices',
        }
      }),
    },
  ],
  div: [
    {
      id: 'share-each', problem: 'share',
      build: (rng) => tries(() => {
        const n = randInt(rng, 2, 6)
        const k = randInt(rng, 2, 9)
        const t = n * k
        const s = stepOf('div', t, n)
        if (k === n || !fine(s.result, [t, n])) return null
        return {
          text: `Hay ${t} caramelos para repartir entre ${n} amigos, todos con la misma cantidad. ¿Cuántos caramelos le tocan a cada uno?`,
          bar: [cell('all', 'Caramelos', 0, 'total', t), cell('friends', 'Amigos', 0, 'count', n), cell('each', 'Cada uno', 0, 'segment', null)],
          steps: [s], unit: 'caramelos',
        }
      }),
    },
  ],
  three: [
    {
      id: 'three-groups-sub-add', problem: 'multi-step',
      build: (rng) => tries(() => {
        const n = randInt(rng, 2, 5)
        const p = randInt(rng, 4, 9)
        const g = randInt(rng, 3, n * p - 3)
        const q = randInt(rng, 4, 20)
        const s1 = stepOf('mul', n, p)
        const s2 = stepOf('sub', s1.result, g)
        const s3 = stepOf('add', s2.result, q)
        if (!chainFine([s1, s2, s3], [n, p, g, q])) return null
        if (s3.result === s1.result || s3.result === s2.result) return null
        return {
          text: `{child} compra ${n} paquetes de ${p} cromos, luego regala ${g} y después le dan ${q} más. ¿Cuántos cromos tiene ahora?`,
          bar: [
            cell('packs', 'Paquetes', 0, 'count', n), cell('per', 'Cada paquete', 0, 'segment', p), cell('bought', 'Cromos', 0, 'total', null),
            cell('gave', 'Regala', 1, 'segment', g), cell('left', 'Le quedan', 1, 'segment', null), cell('had', 'Tenía', 1, 'total', null),
            cell('left2', 'Le quedan', 2, 'segment', null), cell('got', 'Le dan', 2, 'segment', q), cell('now', 'Ahora', 2, 'total', null),
          ],
          steps: [s1, s2, s3], unit: 'cromos',
        }
      }),
    },
    {
      id: 'three-bags-share-add', problem: 'multi-step',
      build: (rng) => tries(() => {
        const n = randInt(rng, 2, 5)
        const p = randInt(rng, 2, 9)
        const total = n * p
        const ks = [2, 3, 4, 5, 6].filter((k) => total % k === 0 && total / k >= 2 && total / k !== total)
        if (ks.length === 0) return null
        const k = pick(rng, ks)
        const q = randInt(rng, 2, 9)
        const s1 = stepOf('mul', n, p)
        const s2 = stepOf('div', total, k)
        const s3 = stepOf('add', s2.result, q)
        if (!chainFine([s1, s2, s3], [n, p, k, q]) || s3.result === s1.result) return null
        return {
          text: `En la tienda hay ${n} bolsas con ${p} caramelos en cada una. Se reparten por igual entre ${k} niños y, después, a cada niño le dan ${q} más. ¿Cuántos caramelos tiene cada niño ahora?`,
          bar: [
            cell('bags', 'Bolsas', 0, 'count', n), cell('each', 'Cada bolsa', 0, 'segment', p), cell('all', 'Caramelos', 0, 'total', null),
            cell('kids', 'Niños', 1, 'count', k), cell('share', 'Cada niño', 1, 'segment', null), cell('shared', 'Los reparten', 1, 'total', null),
            cell('share2', 'Cada niño', 2, 'segment', null), cell('extra', 'Le dan', 2, 'segment', q), cell('final', 'Ahora', 2, 'total', null),
          ],
          steps: [s1, s2, s3], unit: 'caramelos',
        }
      }),
    },
    {
      id: 'three-marbles-change', problem: 'multi-step',
      build: (rng) => tries(() => {
        const a = randInt(rng, 10, 40)
        const b = randInt(rng, 5, 30)
        const g = randInt(rng, 3, a + b - 3)
        const h = randInt(rng, 4, 30)
        const s1 = stepOf('add', a, b)
        const s2 = stepOf('sub', s1.result, g)
        const s3 = stepOf('add', s2.result, h)
        if (!chainFine([s1, s2, s3], [a, b, g, h]) || s3.result === s1.result) return null
        return {
          text: `{child} tiene ${a} canicas y en el recreo gana ${b}. Luego pierde ${g} y su hermano le da ${h}. ¿Cuántas canicas tiene ahora?`,
          bar: [
            cell('had', 'Tenía', 0, 'segment', a), cell('won', 'Gana', 0, 'segment', b), cell('total1', 'Tiene', 0, 'total', null),
            cell('lost', 'Pierde', 1, 'segment', g), cell('left', 'Le quedan', 1, 'segment', null), cell('before', 'Tenía', 1, 'total', null),
            cell('left2', 'Le quedan', 2, 'segment', null), cell('brother', 'Le da', 2, 'segment', h), cell('now', 'Ahora', 2, 'total', null),
          ],
          steps: [s1, s2, s3], unit: 'canicas',
        }
      }),
    },
  ],
  two: [
    {
      id: 'two-groups-sub', problem: 'two-step',
      build: (rng) => tries(() => {
        const n = randInt(rng, 2, 5)
        const p = randInt(rng, 4, 9)
        const total = n * p
        const g = randInt(rng, 3, total - 3)
        const s1 = stepOf('mul', n, p)
        const s2 = stepOf('sub', total, g)
        if (!fine(total, [n, p]) || !fine(s2.result, [n, p, g])) return null
        return {
          text: `{child} compra ${n} paquetes de ${p} cromos y luego regala ${g}. ¿Cuántos cromos le quedan?`,
          bar: [
            cell('packs', 'Paquetes', 0, 'count', n), cell('per', 'Cada paquete', 0, 'segment', p), cell('bought', 'Cromos', 0, 'total', null),
            cell('gave', 'Regala', 1, 'segment', g), cell('left', 'Le quedan', 1, 'segment', null), cell('had', 'Tenía', 1, 'total', null),
          ],
          steps: [s1, s2], unit: 'cromos',
        }
      }),
    },
    {
      id: 'two-add-share', problem: 'two-step',
      build: (rng) => tries(() => {
        const a = randInt(rng, 8, 30)
        const b = randInt(rng, 4, 20)
        const total = a + b
        const ns = [2, 3, 4, 5].filter((n) => total % n === 0 && total / n !== n && total / n >= 2)
        if (ns.length === 0) return null
        const n = pick(rng, ns)
        const s1 = stepOf('add', a, b)
        const s2 = stepOf('div', total, n)
        if (!fine(s2.result, [a, b, n, total])) return null
        return {
          text: `{child} tiene ${a} cromos y su amiga le da ${b}. Los reparte entre ${n} amigos, todos con la misma cantidad. ¿Cuántos cromos le tocan a cada amigo?`,
          bar: [
            cell('has', 'Tiene', 0, 'segment', a), cell('gives', 'Le da', 0, 'segment', b), cell('now', 'Ahora tiene', 0, 'total', null),
            cell('friends', 'Amigos', 1, 'count', n), cell('share', 'Cada uno', 1, 'segment', null), cell('shared', 'Los reparte', 1, 'total', null),
          ],
          steps: [s1, s2], unit: 'cromos',
        }
      }),
    },
  ],
}

/** Skill keys of the bar problems, for the planner and the syllabus. */
export const BAR_OPS: BarSkillOp[] = ['add', 'sub', 'mul', 'div', 'two', 'three']

function difficultyOf(skill: BarSkillOp, steps: number): number {
  if (steps > 1) return 4
  return skill === 'add' || skill === 'sub' ? 2 : 3
}

/**
 * A bar problem of the skill. `withBar` false is the second rung (the same story without the drawing).
 * Deterministic for a given rng.
 */
export function genBarProblem(skill: BarSkillOp, rng: Rng, withBar = true, small = false): BarProblemExercise {
  const list = VARIANTS[skill]
  for (let attempt = 0; attempt < 60; attempt++) {
    const v = pick(rng, list)
    const built = v.build(rng, small && skill === 'mul')
    if (built) return makeBarProblem(skill, v, built, withBar, small && skill === 'mul')
  }
  throw new Error(`bars: no ${skill} problem could be built`)
}

function makeBarProblem(skill: BarSkillOp, v: Variant, built: Built, withBar: boolean, small: boolean): BarProblemExercise {
  const rows = Math.max(...built.bar.map((b) => b.row)) + 1
  const last = built.steps[built.steps.length - 1]
  const nums = built.steps.map((s) => `${s.a}.${s.b}`).join('-')
  return {
    id: `bar-problem:${v.id}:${nums}:${withBar ? 'bar' : 'plain'}`,
    kind: 'bar-problem',
    skill: barSkill(skill, small),
    difficulty: difficultyOf(skill, built.steps.length),
    text: built.text,
    problem: v.problem,
    withBar,
    bar: built.bar,
    rows,
    steps: built.steps,
    answer: last.result,
    unit: built.unit,
  }
}

const OP_NAME: Record<BarOp, string> = { add: 'sumar', sub: 'restar', mul: 'multiplicar', div: 'dividir' }
const SYMBOL: Record<BarOp, string> = { add: '+', sub: '−', mul: '×', div: '÷' }

/** Strategy for the bar (hint level 1): the same for every problem of the kind, never the number. */
const STRATEGY: Record<BarProblemKind, string> = {
  change: 'Dibuja una barra para lo que tenía y otra para lo que cambia: la barra entera es lo que tiene al final.',
  compare: 'Dibuja las dos barras una debajo de otra, empezando igual: la parte que sobra de la larga es la diferencia.',
  combine: 'Dibuja una barra con sus partes: el total es la barra entera.',
  share: 'Dibuja la barra entera y repártela en partes iguales: ¿cuánto cabe en cada parte?',
  'two-step': 'Hazlo por pasos: primero la barra de la primera parte de la historia, después la de la segunda.',
  'multi-step': 'Hazlo por pasos: una barra por cada parte de la historia, y cada resultado es el punto de partida de la siguiente.',
}

/** Equal groups (groups-total): the whole bar is the total and it is made of equal pieces, nothing is shared out. */
const groupsStrategy = (n: number, p: number) => `Dibuja una barra con ${n} trozos iguales de ${p}: la barra entera es el total.`

/** The concrete placement, with the names of the story: «Pon el 9 en «Niñas» y el 15 en «Niños».» */
function placeHint(ex: BarProblemExercise): string {
  const parts = ex.bar.flatMap((b) => (b.value === null ? [] : [`el ${b.value} en «${b.name}»`]))
  if (!parts.length) return 'Pon cada número en la parte de la barra que le toca.'
  const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} y ${parts[parts.length - 1]}`
  return `Pon ${list}.`
}

/** Hints for a bar problem: strategy → the drawing → the operation of the first step (the numbers, not the result). */
export function barHints(ex: BarProblemExercise): Hint[] {
  const first = ex.steps[0]
  const groups = ex.steps.length === 1 && first.op === 'mul'
  const l1 = groups ? groupsStrategy(first.a, first.b) : STRATEGY[ex.problem]
  const l2 = groups
    ? `La barra entera es el total (?); cada trozo vale ${first.b}; hay ${first.a} trozos.`
    : ex.withBar
      ? `${placeHint(ex)} El ? es lo que tienes que averiguar.`
      : 'Imagina la barra: cada número es una parte, y el ? el total o la parte que falta.'
  const l3 = `Lo que hay que hacer es ${OP_NAME[first.op]}: calcula ${first.a} ${SYMBOL[first.op]} ${first.b} = ?`
  return [
    { level: 1, text: l1, visual: 'none' },
    { level: 2, text: l2, visual: 'none' },
    { level: 3, text: l3, visual: 'none' },
  ]
}

export const BAR_FEEDBACK = {
  placement: 'Mira la barra: cada número va en la parte que le toca. Revisa los que has colocado.',
  incomplete: 'Te falta colocar algún número en la barra, o escribir una respuesta.',
  step: 'El primer paso de la historia no sale. Revisa esa cuenta.',
  result: 'Vas bien. Revisa la cuenta con calma.',
  correct: '¡Muy bien! La barra te ha ayudado a ver la historia.',
  correctNoBar: '¡Muy bien! Has leído la historia y has elegido la operación.',
}

/** Operation names for the feedback, shared with the word problems (juntar, quitar…). */
export const BAR_OPERATION_FEEDBACK: Record<BarOp, string> = {
  add: 'Esa operación no es. Lee otra vez: aquí se juntan cosas. ¿Qué operación junta?',
  sub: 'Esa operación no es. Lee otra vez: aquí se quitan o se comparan cosas. ¿Qué operación quita?',
  mul: 'Esa operación no es. Lee otra vez: hay grupos iguales que se repiten. ¿Qué operación es?',
  div: 'Esa operación no es. Lee otra vez: hay que repartir en partes iguales. ¿Qué operación reparte?',
}

const shapeWrong = (expected: string): CheckResult => ({ correct: false, given: '', expected, errorType: 'other', feedback: '¿Me lo escribes otra vez?' })

const apply = (op: BarOp, a: number, b: number): number | null =>
  op === 'add' ? a + b : op === 'sub' ? a - b : op === 'mul' ? a * b : b !== 0 && a % b === 0 ? a / b : null

/** How the child filled the drawing: every known number on its piece, some still in the pool, or some on another piece. */
function placementOf(ex: BarProblemExercise, answer: Answer & { type: 'bar' }): { state: 'ok' | 'incomplete' | 'wrong'; wrong: number[] } {
  const empty = (i: number) => answer.placed[i] === null || answer.placed[i] === undefined
  const known = ex.bar.map((_, i) => i).filter((i) => ex.bar[i].value !== null)
  const unknownUsed = ex.bar.map((_, i) => i).filter((i) => ex.bar[i].value === null && !empty(i))
  const wrong = known.filter((i) => !empty(i) && answer.placed[i] !== ex.bar[i].value)
  if (wrong.length || unknownUsed.length) return { state: 'wrong', wrong: [...wrong, ...unknownUsed].sort((x, y) => x - y) }
  if (known.some(empty)) return { state: 'incomplete', wrong: [] }
  return { state: 'ok', wrong: [] }
}

/**
 * A misplaced number that does not change the story: two pieces of the same row that are not the whole (the two
 * addends of a sum, the groups and the size of a product). Swapping the whole with a piece, or the rows of a
 * comparison, does change it.
 */
function harmlessSwap(ex: BarProblemExercise, answer: Answer & { type: 'bar' }, wrong: number[]): boolean {
  return wrong.every((i) => {
    const slot = ex.bar[i]
    if (slot.value === null || slot.kind === 'total') return false
    const from = ex.bar.findIndex((b, j) => j !== i && b.value === answer.placed[i])
    if (from < 0) return false
    const other = ex.bar[from]
    if (other.row !== slot.row || other.kind === 'total') return false
    const op = ex.steps[Math.min(slot.row, ex.steps.length - 1)].op
    return op === 'add' || op === 'mul'
  })
}

/** «El paso 2 no sale: 28 − 19 son 9, no 10.» Only for an intermediate step: the final result is never given away. */
const stepFeedback = (k: number, step: BarStep, wrote: number) =>
  `El paso ${k + 1} no sale: ${step.a} ${SYMBOL[step.op]} ${step.b} son ${step.result}, no ${wrote}.`

/**
 * Grades a bar problem. The final result decides (P1): when it is the answer, the problem is right, whatever order the
 * child chose for the steps or the pieces (a gentle note points to a piece of the drawing that tells another story).
 * Only when the final result is wrong do the drawing, the operations and the steps say where to look.
 */
export function checkBar(ex: BarProblemExercise, answer: Answer): CheckResult {
  const expected = String(ex.answer)
  if (answer.type !== 'bar') return shapeWrong(expected)
  const given = answer.results.map((r) => (r === null ? '?' : String(r))).join(' · ')
  const lastStep = ex.steps.length - 1
  const placement = ex.withBar ? placementOf(ex, answer) : { state: 'ok' as const, wrong: [] as number[] }

  if (answer.results[lastStep] === ex.answer) {
    if (placement.state === 'wrong' && !harmlessSwap(ex, answer, placement.wrong)) {
      const slot = ex.bar[placement.wrong[0]]
      const where = slot.value !== null
        ? `el ${slot.value} va en «${slot.name}»`
        : `«${slot.name}» es lo que hay que averiguar (el ?)`
      return { correct: true, given, expected, feedback: `¡Muy bien, son ${ex.answer} ${ex.unit}! Fíjate en la barra: ${where}.` }
    }
    return { correct: true, given, expected, feedback: ex.withBar ? BAR_FEEDBACK.correct : BAR_FEEDBACK.correctNoBar }
  }

  if (placement.state === 'incomplete') return { correct: false, given, expected, errorType: 'incomplete', feedback: BAR_FEEDBACK.incomplete }
  if (placement.state === 'wrong') {
    return { correct: false, given, expected, errorType: 'bar-placement', wrongColumns: placement.wrong, feedback: BAR_FEEDBACK.placement }
  }

  const missing = ex.steps.some((_, k) => !answer.ops[k] || answer.results[k] === null || answer.results[k] === undefined)
  if (missing) return { correct: false, given, expected, errorType: 'incomplete', feedback: BAR_FEEDBACK.incomplete }

  // Walk the child's chain: each step may use the numbers of the story or her earlier results, in any order.
  // The amounts she has: the starting numbers of the story (a first operand that no earlier step gave: a 9 in the story
  // stays even if a later step also gives 9), then each result she writes.
  const pool: number[] = []
  ex.steps.forEach((st, k) => {
    if (!ex.steps.slice(0, k).some((prev) => prev.result === st.a)) pool.push(st.a)
  })
  let onTrack = true // every step so far is the expected one
  for (let k = 0; k < ex.steps.length; k++) {
    const op = answer.ops[k] as BarOp
    const r = answer.results[k] as number
    const want = ex.steps[k]
    if (onTrack && op === want.op && r === want.result) { pool.push(r); continue }
    // Another valid step keeps the chain going: an action of the story (the operation with its number: «pierde 5» is
    // − 5) done on an amount she has, in another order. It is checked first, so a valid step with the expected operation
    // and a close result (50 − 5 for 50 − 8) is never called a slip. 33 + 8 when the story «pierde 8» is no action.
    const coherent = ex.steps.some((st) => st.op === op && pool.some((x) => apply(op, x, st.b) === r))
    if (coherent && k < lastStep) { onTrack = false; pool.push(r); continue }
    if (onTrack && op !== want.op) {
      return { correct: false, given, expected, errorType: 'operation', feedback: BAR_OPERATION_FEEDBACK[want.op] }
    }
    if (k < lastStep) {
      const feedback = onTrack ? stepFeedback(k, want, r) : `El paso ${k + 1} no sale: revisa esa cuenta con calma.`
      return { correct: false, given, expected, errorType: 'step', wrongColumns: [k], feedback }
    }
  }
  if (onTrack && ex.steps.some((st, k) => answer.ops[k] !== st.op)) {
    const k = ex.steps.findIndex((st, j) => answer.ops[j] !== st.op)
    return { correct: false, given, expected, errorType: 'operation', feedback: BAR_OPERATION_FEEDBACK[ex.steps[k].op] }
  }
  return { correct: false, given, expected, errorType: 'fact', feedback: BAR_FEEDBACK.result }
}

/** The chips to place: the given numbers, in a stable shuffled order (the same for the same exercise). */
export function barChips(ex: BarProblemExercise, seed: number): { slot: number; value: number }[] {
  const chips = ex.bar.flatMap((b, slot) => (b.value === null ? [] : [{ slot, value: b.value }]))
  let s = seed >>> 0
  const rng: Rng = () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return shuffle(rng, chips)
}
