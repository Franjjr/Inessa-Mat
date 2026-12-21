import { adjust } from '../feedback/logic'
import { localDay } from '@/content/progression'
import { createRng, hashString, pick, randInt, shuffle } from '@/engine/rng'
import { endings, measures, scenes } from './scenes'

export const operations = ['sumar', 'restar', 'multiplicar'] as const
export type Operation = typeof operations[number]
export const signs = { sumar: '+', restar: '−', multiplicar: '×' }
type Flags = Record<string, boolean>
type Step = { a: number; b: number; op: Operation; question: string; reason: string; hint: string; wrong: string[] }
export type Round = Step & {
  scene: number; story: string; unit: string; form: string; options: Operation[]; explanations: string[]
  follow?: Round; noise?: number; quantities?: number[]
}
export function solution({ a, b, op }: Step) {
  return op === 'sumar' ? a + b : op === 'restar' ? a - b : a * b
}

export type Evidence = {
  relaxed?: boolean
  day: string; scene: number; form: string; op: Operation; a: number; b: number
  choose: boolean; why: boolean; calc: boolean; last: boolean
}

export function evidence(round: Round, day: string, marks: boolean[], last: boolean): Evidence {
  const { scene, form, op, a, b } = round
  return { scene, form, op, a, b, day, choose: marks[0], why: marks[1], calc: marks[2], last }
}

// Append-only for the existing offline OR merge. No name, story, typed response or audio in the key.
export function evidenceKey(grade: number, time: number, e: Evidence) {
  return ['detectives', grade, time, e.day, e.scene, e.form, operations.indexOf(e.op), e.a, e.b,
    [e.choose, e.why, e.calc, e.last].map(Number).join(''), ...(e.relaxed ? [1] : [])].join(':')
}

export function history(flags: Flags, grade: number): Evidence[] {
  const result: Evidence[] = []
  for (const k of Object.keys(flags).sort()) {
    if (!flags[k] || !k.startsWith(`detectives:${grade}:`)) continue
    const [, , , day, scene, form, op, a, b, bits, easy] = k.split(':')
    if (!scenes[+scene] || !operations[+op] || !/^[01]{4}$/.test(bits)) continue
    result.push({ ...(easy === '1' ? { relaxed: true } : {}), day, scene: +scene, form, op: operations[+op], a: +a, b: +b,
      choose: bits[0] === '1', why: bits[1] === '1', calc: bits[2] === '1', last: bits[3] === '1' })
  }
  return result
}

export function visitInfo(flags: Flags, grade: number, now: Date) {
  const day = localDay(now)
  const done = history(flags, grade).some(e => e.day === day && e.last) ||
    Object.keys(flags).some(k => flags[k] && k.startsWith(`misterio:${grade}:${day}:`))
  return { day, done }
}

// Separate staircases: three independent successes move up, two misses or assisted attempts move down.
// At most one step per observation. Losing a calculation does not undo a well-reasoned choice.
export function levels(past: Evidence[], op: Operation) {
  const attempts = past.filter(e => !e.relaxed && e.op === op)
  function scale(stage: 'choose' | 'why' | 'calc') {
    let level = 0, missed = 0
    const distinct = new Set<string>()
    for (const e of attempts) {
      if (e[stage]) {
        missed = 0
        const operands = op === 'restar' ? [e.a,e.b] : [e.a,e.b].sort((a,b)=>a-b)
        distinct.add(stage === 'calc' ? operands.join(',') : String(e.scene))
        if (distinct.size === 3) { level = Math.min(3, level + 1); distinct.clear() }
      } else {
        distinct.clear()
        if (++missed === 2) { level = Math.max(0, level - 1); missed = 0 }
      }
    }
    return level
  }
  return { choose: scale('choose'), why: scale('why'), calc: scale('calc') }
}

function selectOperation(past: Evidence[], seed: number) {
  const rng = createRng(seed)
  const candidates = operations.filter(op => !past.slice(-2).every(e => e.op === op) || past.length < 2)
  const overdue = candidates.filter(op => !past.slice(-5).some(e => e.op === op))
  if (overdue.length && past.length >= 5) return pick(rng, overdue)
  const pool = candidates.flatMap(op => {
    const recent = past.filter(e => e.op === op).slice(-2)
    const needsReview = recent.some(e => !e.choose || !e.why || !e.calc)
    return Array<Operation>(1 + Number(!recent.length) + Number(needsReview && past.at(-1)?.op !== op) * 2).fill(op)
  })
  return pick(rng, pool)
}

// A seeded visit stays stable on rerender. New examples exclude recent settings and calculations.
export function challenge(grade: number, past: Evidence[], seed: number, offset = 0): Round {
  const rng = createRng(seed)
  const op = selectOperation(past, hashString('operation:' + seed))
  const level = levels(past, op)
  const difficulty = adjust(Math.min(level.choose,level.why),offset)
  const recent = new Set(past.filter(e => e.form !== 'second').slice(-12).map(e => e.scene))
  const available = scenes.map((_, i) => i).filter(i => !recent.has(i))
  const scene = pick(rng, available)
  const ctx = scenes[scene]
  const { unit, group, each, place } = ctx
  const mult = op === 'multiplicar'
  const add = op === 'sumar'
  const n = adjust(level.calc,offset)
  const max = (grade === 3 ? [16, 24, 35, 55] : [35, 40, 52, 65])[n]
  let a = 0, b = 0
  let fallback: [number, number] | undefined
  for (let tries = 0; tries < 60; tries++) {
    if (mult) {
      a = randInt(rng, [2, 2, 3, 4][n], [5, 6, 8, 9][n])
      b = randInt(rng, [2, 3, 4, 5][n], [5, 7, 8, 9][n])
      if (a === 2 && b === 2) continue // 2+2 and 2×2 would mask a wrong model.
    } else {
      a = randInt(rng, Math.max(grade === 3 ? 8 : 13, Math.floor(max / 2)), max)
      b = randInt(rng, 2, Math.min(a - 2, (grade === 3 ? [6, 9, 15, 24] : [14, 17, 22, 29])[n]))
      if (n === 0 && (add ? a % 10 + b % 10 >= 10 : a % 10 < b % 10)) continue
    }
    fallback = [a, b]
    if (!past.slice(-8).some(e => e.op === op && ((e.a === a && e.b === b) || (mult && e.a === b && e.b === a)))) break
  }
  ;[a, b] = fallback ?? (mult ? [4, 5] : [15, 3])
  const who = pick(rng, ['Luna', 'Vera', 'Inés', 'Noa', 'Leo', 'Dani', 'Hugo', 'Alba'])
  const other = pick(rng, ['Olga', 'Teo', 'Iris', 'Álex', 'Sara'])
  const count = ['pasajeros', 'euros', 'kilómetros', 'minutos', 'puntos', 'litros', 'centímetros', 'metros', 'perros', 'libros', 'balones', 'globos', 'tulipanes', 'cromos', 'peces', 'huevos', 'bocadillos', 'barcos'].includes(unit) ? 'Cuántos' : 'Cuántas'
  const total = 'Busco el total de dos cantidades distintas.'
  const missing = 'Conozco el total y quiero saber qué parte falta.'
  const times = 'La misma cantidad se repite en grupos iguales.'
  const compare = 'Comparo dos cantidades para saber cuánto se llevan.'
  const direct = (mult ? ctx.repeat : add ? ctx.join : ctx.remove).replace(/\bA\b/g, String(a)).replace(/\bB\b/g, String(b))
  const qty = `¿${count} ${unit}`
  const target = ctx.questions[operations.indexOf(op)]
  let story = direct
  let step: Step = { a, b, op, question: `${qty} ${target}?`,
    reason: mult ? `Hay ${a} grupos de ${b} ${unit}.` : add ? total : missing,
    hint: mult ? `Fíjate en lo que se repite en cada ${each}.` : add ? '¿Conoces el total o conoces las dos partes?' : 'El primer número ya incluye lo que sale. ¿Qué queda?',
    wrong: mult ? [total, compare] : add ? [missing, times] : [total, times] }
  if (!mult) {
    // At the entry level use the actual quantities, so a child cannot always pick a stock phrase.
    const together = `Junto ${a} ${unit} con ${b} más.`
    const part = `De ${a} ${unit} quito ${b}.`
    const swap = add ? part : together
    step.reason = pick(rng, add ? [total, together, `Las dos partes, ${a} y ${b}, cuentan para el resultado.`] :
      [missing, part, `El total de ${a} ya incluye la parte de ${b}.`])
    step.wrong = shuffle(rng, [swap, times, add ? missing : total])
    if (!add) step.hint = `¿Qué representa el total de ${a}? Piensa en la parte que ya conoces.`
  } else {
    step.reason = pick(rng, [step.reason, `Repito ${b} tantas veces como ${group} hay.`, times])
    step.wrong = shuffle(rng, [total, compare, `Solo cuento ${b} ${unit} una vez.`])
  }
  const measure = !!measures[unit]
  const forms = mult ? ['direct', 'rows', 'copies'] : add ? ['direct', 'more', 'before', 'fewer'] : ['direct', 'gap', 'before', 'more']
  // At higher levels keep an occasional straightforward transfer question.
  const allowed = forms.slice(0, difficulty === 0 ? 1 : difficulty === 1 ? 2 : forms.length)
  const previous = past.filter(e => e.op === op && e.form !== 'second').at(-1)?.form
  const form = measure ? 'measure' : pick(rng, allowed.length > 1 ? allowed.filter(f => f !== previous) : allowed)
  if (form === 'gap' || (form === 'direct' && add && difficulty > 0 && rng() < 0.5)) {
    // Explicit, disjoint quantities so the same story can ask for a total or a difference.
    story = `${place}, en una zona hay ${a} ${unit} y en otra hay ${b}.`
    if (add) step.question = `${qty} hay entre las dos zonas?`
    else step = { a, b, op, question: `${qty} más hay en la primera zona que en la otra?`,
      reason: compare, hint: 'Si formas parejas entre las dos zonas, ¿qué queda sin pareja?', wrong: [total, times] }
  } else if (form === 'more' || form === 'fewer') {
    const less = form === 'fewer'
    story = add
      ? less ? `${place}, ${who} cuenta ${a} ${unit}. ${who} cuenta ${b} menos que ${other}.`
        : `${place}, ${who} cuenta ${a} ${unit}. ${other} cuenta ${b} más que ${who}.`
      : `${place}, ${who} cuenta ${a} ${unit}. ${who} cuenta ${b} más que ${other}.`
    step = { a, b, op, question: `${qty} cuenta ${other}?`,
      reason: add ? `${other} cuenta más que ${who}. Añado la diferencia.` : `${other} cuenta menos que ${who}. Quito la diferencia.`,
      hint: `¿Quién cuenta más, ${who} o ${other}? Compara las dos cantidades.`,
      wrong: [add ? `${other} cuenta menos que ${who}. Quito la diferencia.` : `${other} cuenta más que ${who}. Añado la diferencia.`, total] }
  } else if (form === 'before') {
    story = add ? `${place}, ${b} ${unit} han desaparecido. Ahora se ven ${a}.` : `${place}, ahora se ven ${a} ${unit}. Antes de que llegara ${who} había ${b} menos.`
    step = { a, b, op, question: `${qty} había antes?`,
      reason: add ? 'Para volver al principio recupero lo que desapareció.' : 'Antes había menos. Quito la diferencia a lo que hay ahora.',
      hint: 'Piensa en el tiempo al revés. ¿Al principio había más o menos que ahora?',
      wrong: [add ? 'Al principio había menos que ahora.' : 'Al principio había más que ahora.', times] }
  } else if (form === 'rows') {
    story = `En cada ${each} hay ${b} ${unit}. ${who} cuenta ${a} ${group} iguales.`
    step.question = `${qty} hay en total?`
    step.reason = `Repito ${b} una vez por cada ${each}.`
  } else if (form === 'copies') {
    story = `${place}, ${who} dibuja ${b} ${unit} en una hoja. Hace ${a} copias de la hoja.`
    step.question = `${qty} aparecen en las copias sin contar el original?`
    step.reason = `Cada copia tiene ${b} dibujos. Cuento solo las ${a} copias.`
    step.hint = '¿Cuántos dibujos aparecen en una sola copia?'
    step.wrong = ['Cuento también la hoja original.', 'Sumo el número de hojas y el de dibujos de una hoja.']
  }
  function pack(s: Step, kind: string): Round {
    return { ...s, story, unit, scene, form: kind, options: shuffle(rng, operations),
      explanations: shuffle(rng, [s.reason, ...s.wrong.slice(0, levels(past, s.op).why ? 2 : 1)]) }
  }
  if (difficulty >= 3 && mult && previous !== 'double' && endings[unit]) {
    const [event, finalQuestion, nextOp] = endings[unit]
    const extra = randInt(rng, 2, Math.min(8, a * b - 2))
    story = direct + ' ' + event.replace(/\bN\b/, String(extra))
    const first = pack({ ...step, question: `Antes del último cambio, ¿${count.toLowerCase()} ${unit} hay en total?`,
      reason: times, wrong: [total, 'Incluyo ya el último cambio.'], hint: `Piensa solo en los ${a} grupos de ${b}.` }, 'double')
    const grows = nextOp === 'sumar'
    first.follow = pack({ op: nextOp, a: a * b, b: extra, question: `Partimos de ${a * b} ${unit}. ${qty} ${finalQuestion}?`,
      reason: grows ? `Añado ${extra} al total una sola vez.` : `Quito ${extra} del total una sola vez.`,
      hint: 'Lee la última frase. ¿Aumenta o disminuye el total?',
      wrong: [grows ? 'El total disminuye.' : 'El total aumenta.', 'Repito el cambio en cada grupo.'] }, 'second')
    return first
  }
  if (!measure && difficulty >= 3 && mult && previous !== 'double') {
    const extra = randInt(rng, 2, 8)
    story = `${who} prepara un mural. Dibuja ${a} filas con ${b} ${unit} en cada fila y añade ${extra} ${unit} en el centro, fuera de las filas.`
    const first = pack({ ...step, question: `Primero, ¿${count.toLowerCase()} ${unit} hay solo en las filas?`,
      reason: times, wrong: [total, 'Incluyo ya los dibujos del centro.'], hint: `Cuenta solo los grupos. En cada uno hay ${b}.` }, 'double')
    first.follow = pack({ op: 'sumar', a: a * b, b: extra, question: `Hay ${a * b} en las filas. ${qty} hay en todo el mural?`,
      reason: 'Añado una sola vez los dibujos del centro.', hint: 'Ya conoces el total de los grupos. ¿Qué falta?',
      wrong: ['Repito los dibujos del centro por cada fila.', 'Quito los dibujos del centro.'] }, 'second')
    return first
  }
  if (!measure && difficulty >= 3 && !mult && previous !== 'double' && rng() < 0.55) {
    // Known parts followed by a change. Explicitly ask for the subtotal to allow either mental strategy.
    const change = randInt(rng, 2, Math.min(7, a - b))
    story = add
      ? `${who} dibuja ${a} ${unit} por la mañana y ${b} por la tarde. Después borra ${change} dibujos.`
      : `${who} dibuja ${a} ${unit}. Borra ${b} y luego dibuja ${change} más.`
    const first = pack({ a, b, op, question: add ? '¿Cuántos dibujos había antes de borrar?' : '¿Cuántos dibujos quedaron justo después de borrar?',
      reason: add ? 'Junto los dibujos de la mañana y la tarde.' : 'Quito solo lo que ha borrado.',
      hint: 'Busca el momento que te piden. Aún no necesitas la última cantidad.',
      wrong: ['Cuento también el último cambio.', times] }, 'double')
    const subtotal = solution(first)
    first.follow = pack({ op: add ? 'restar' : 'sumar', a: subtotal, b: change,
      question: `En ese momento había ${subtotal} dibujos. ¿Cuántos hay al final?`,
      reason: add ? 'Falta quitar los dibujos borrados.' : 'Falta añadir los dibujos nuevos.',
      hint: 'Lee lo último que hizo. ¿Hay más dibujos o menos?',
      wrong: [add ? 'Al final añade más dibujos.' : 'Al final borra otros dibujos.', 'El último cambio ya está contado.'] }, 'second')
    return first
  }
  if (difficulty >= 2 && rng() < 0.65) {
    const noise = pick(rng, [3, 4, 5, 6, 7, 8, 9].filter(x => x !== a && x !== b))
    const extra = ctx.extra.replace(/\bN\b/, String(noise))
    story = rng() < 0.5 ? extra + ' ' + story : story + ' ' + extra
    return { ...pack(step, form), noise, quantities: shuffle(rng, [a, b, noise]) }
  }
  return pack(step, form)
}

export function advice(flags: Flags, grade: number) {
  const past = history(flags, grade)
  const last = past.at(-1)
  const home = 'Con 15 cromos, ¿qué pasa si te presto 3? ¿Y si tú me prestas 3 a mí?'
  if (!last) {
    // Older versions stored one pair of bits per operation for the whole day.
    const key = Object.keys(flags).sort().reverse().find(k => flags[k] && k.startsWith(`misterio:${grade}:`) && /:[01]{6}$/.test(k))
    if (key) {
      const [, , day, bits] = key.split(':')
      const helped = operations.filter((_, i) => bits[2 * i] === '0' || bits[2 * i + 1] === '0')
      return { title: 'Detectives de problemas · ' + day.split('-').reverse().join('/'),
        detail: helped.length ? 'Usó ayuda o rectificó al ' + helped.join(', ') + '.' : 'Resolvió los tres retos a la primera.', home }
    }
    return { title: 'Para jugar en casa', detail: 'Primero deja que te cuente qué está pasando, sin hacer la cuenta.', home }
  }
  const today = past.filter(e => e.day === last.day)
  const count = (stage: 'choose' | 'why' | 'calc') => today.filter(e => e[stage]).length
  const hard = today.filter(e => !e.choose || !e.why || !e.calc).at(-1)
  const focus = hard ?? last
  const action = !focus.choose ? 'elegir la operación' : !focus.why ? 'explicar la elección' : 'hacer la cuenta'
  const detail = `Pasos acertados a la primera sin pedir ayuda en ese paso (de ${today.length}) · Elegir la operación ${count('choose')} · Explicar ${count('why')} · Calcular ${count('calc')}.` +
    (hard ? ` En «${scenes[hard.scene].title}» usó una pista o rectificó al ${action}.` : '')
  const prompts = {
    sumar: 'En una caja quedan 8 fichas después de sacar 5. ¿Cuántas había al empezar? Que te explique cómo volver atrás.',
    restar: 'Ana tiene 15 cromos y Leo tiene 9. ¿Cuántos más tiene Ana? ¿Y cuántos tienen entre los dos? ¿Por qué cambia la cuenta?',
    multiplicar: 'Prepara cuatro platos con tres fichas en cada uno. ¿Qué significa el cuatro? ¿Y el tres? ¿Qué pasa si añades un plato igual?',
  }
  return { title: 'Detectives de problemas · ' + last.day.split('-').reverse().join('/'), detail, home: prompts[focus.op] }
}
