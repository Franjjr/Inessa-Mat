import { createRng, shuffle, randInt, pick } from '@/engine/rng'
import type { SubjectId } from '@/types'
import { language } from './language'
import { english } from './english'
import { science } from './science'
import { historyCourse } from './history'

const banks = { language, english, science, history: historyCourse }
export type Skill = 'detail' | 'deduce' | 'proof' | 'strategy' | 'calculate' | 'link' | 'recall' | 'check' | 'support'
export type Question = {
  ask: string
  answer: string
  options: string[]
  skill: Skill
  hint: string
  why: string
  diagram?: string[]
}
export type Reading = { title: string; lines: string[]; questions: Question[]; talk: string; english: boolean }
export function reading(id: SubjectId, g: number, t: number, seed: number, level = 0): Reading {
  const rng = createRng(seed)
  if (id === 'math') return problem(g, t, seed, level)
  const [title, a, b, c, q, x, y, infer, u, v, pos, talk] = banks[id].split('\n')[(g - 1) * 3 + t].split('|')
  const lines = [a, b, c]
  const support = lines[Number(pos) - 1]
  const questions: Question[] = [
    {
      ask: q,
      answer: x,
      options: shuffle(rng, [x, y]),
      skill: 'detail',
      hint: 'Vuelve a leer despacio. Busca el dato que aparece escrito.',
      why: 'El dato que buscábamos es «' + x + '».',
    },
    {
      ask: infer,
      answer: u,
      options: shuffle(rng, [u, v]),
      skill: 'deduce',
      hint: '¿Qué ha cambiado o qué intenta decirnos el personaje? Compara las dos explicaciones.',
      why: 'La idea que mejor encaja es «' + u + '». Ahora busca la prueba.',
    },
    {
      ask: '¿Qué frase apoya mejor esta idea? «' + u + '»',
      answer: support,
      options: shuffle(rng, lines),
      skill: 'proof',
      hint: 'Compara lo que dice cada frase con la idea que acabas de elegir.',
      why: 'La pista «' + support + '» apoya esta idea → ' + u + '.',
    },
  ]
  return { title, lines, questions, talk, english: id === 'english' }
}

function problem(g: number, t: number, seed: number, level: number): Reading {
  const rng = createRng(seed)
  const n = (a: number, b: number) => randInt(rng, a, b)
  const who = pick(rng, ['Vera', 'Dani', 'Lucas', 'Inés', 'Amir', 'Sol'])
  const [title, thing, place, box] = pick(rng, [
    ['El puesto del mercado', 'naranjas', 'en el mercado', 'cestas'],
    ['Tarde de juegos', 'fichas', 'en el patio', 'bolsas'],
    ['La feria del cómic', 'cómics', 'en la feria', 'cajas'],
    ['El mural', 'estrellas', 'en el taller', 'filas'],
    ['La colección', 'cromos', 'en el club', 'sobres'],
    ['El jardín', 'semillas', 'en el vivero', 'macetas'],
    ['La exposición', 'fotos', 'en la sala', 'paneles'],
    ['El ensayo', 'sillas', 'en el teatro', 'filas'],
  ])
  const base = [
    [0, 1, 2],
    [1, 2, 3],
    [2, 3, 5],
    [2, 5, 4],
    [5, 4, 6],
    [4, 6, 7],
  ][g - 1][t]
  // Introduce a change of operation only after an independent visit.
  const mode =
    level === 0
      ? (g === 4 && base === 4 ? 3 : base)
      : pick(
          rng,
          [
            [0, 1],
            [0, 1, 2],
            [0, 1, 2],
            [0, 1, 2, 3],
            [0, 1, 2, 3, 4],
            [1, 2, 3, 5],
            [2, 3, 4, 5, 6],
            [4, 5, 6, 7],
          ][base],
        )
  const b = n(2, Math.min(9, 3 + g + level))
  const a = n(b + 1, (mode === 3 ? 10 : [0, 9, 16, 12, 16, 40, 65][g]) + Math.min(3, level) * g)
  const c = n(2, b)
  const initial = who + ' tiene ' + a + ' ' + thing + ' ' + place + '.'
  const groups = 'Hay ' + b + ' ' + box + ' con ' + a + ' ' + thing + ' en cada grupo.'
  const left = '¿Cuántos objetos quedan?'
  const many = '¿Cuántos elementos hay en total?'
  const rows: [string, string, string, string, string, string, number, string, string][] = [
    [
      initial,
      'Le dan ' + b + ' más.',
      many,
      '¿Cuántos objetos recibe?',
      'Juntar',
      'Quitar',
      a + b,
      a + ' + ' + b,
      'El grupo crece.',
    ],
    [
      initial,
      'Regala ' + b + ' a una amiga.',
      left,
      '¿Cuántos objetos regala?',
      'Quitar',
      'Juntar',
      a - b,
      a + ' − ' + b,
      'Una parte sale del grupo.',
    ],
    [
      who + ' tenía ' + thing + ' ' + place + '.',
      'Recibe ' + b + ' ' + thing + ' y ahora tiene ' + (a + b) + '.',
      '¿Cuántos objetos tenía al principio?',
      '¿Cuántos objetos recibe?',
      'Quitar del total lo que llega',
      'Sumar otra vez lo recibido',
      a,
      a + b + ' − ' + b,
      'Deshaz lo que llegó al final.',
    ],
    [
      groups,
      'Cada grupo tiene la misma cantidad.',
      many,
      '¿Cuántos grupos hay?',
      'Sumar grupos iguales',
      'Quitar un grupo',
      a * b,
      Array(b).fill(a).join(' + '),
      'Repite la misma cantidad por cada grupo.',
    ],
    [
      who + ' tiene ' + a * b + ' ' + thing + ' ' + place + '.',
      'Hace un reparto por igual entre ' + b + ' personas.',
      '¿Cuántos objetos recibe cada persona?',
      '¿Cuántas personas reciben algo?',
      'Repartir en partes iguales',
      'Multiplicar el total por las personas',
      a,
      a * b + ' ÷ ' + b,
      'El total ya se conoce. Busca la parte de una persona.',
    ],
    [
      groups,
      'Se retiran ' + c + ' ' + thing + '.',
      left,
      '¿Cuántos grupos había?',
      'Multiplicar y después restar',
      'Restar en cada grupo y multiplicar',
      a * b - c,
      a + ' × ' + b + ' − ' + c,
      'Lo retirado se quita una vez del total.',
    ],
    [
      groups,
      'Se añaden ' + c + ' ' + thing + ' a cada grupo.',
      many,
      '¿Cuántos grupos hay?',
      'Sumar en cada grupo y multiplicar',
      'Multiplicar y sumar una sola vez',
      b * (a + c),
      '(' + a + ' + ' + c + ') × ' + b,
      'La misma cantidad nueva llega a cada grupo.',
    ],
    [
      who + ' prepara ' + (a * c + b) + ' ' + thing + ' ' + place + '.',
      'Reserva ' + b + ' y reparte el resto por igual entre ' + c + ' equipos.',
      '¿Cuántos objetos recibe cada equipo?',
      '¿Cuántos elementos reserva?',
      'Restar y después repartir',
      'Repartir todo y luego quitar a cada equipo',
      a,
      '(' + (a * c + b) + ' − ' + b + ') ÷ ' + c,
      'Lo reservado queda fuera del reparto.',
    ],
  ]
  const [first, second, ask, detail, plan, other, value, why, hint] = rows[mode]
  const distractor = n(a + 1, a + 8)
  const aside = level > 0 || g >= 3 ? 'El cartel lleva el número ' + distractor + '.' : 'Es un día de sol.'
  const lines = rng() < 0.5 ? [first, aside, second] : [first, second, aside]
  const evidence = mode === 3 ? first : second
  const diagrams = [
    [String(a), 'llegan ' + b],
    [String(a), 'salen ' + b],
    ['¿?', 'llegan ' + b, 'final ' + (a + b)],
    Array(b).fill(String(a)),
    ['total ' + a * b, ...Array(b).fill('¿?')],
    [...Array(b).fill(String(a)), 'salen ' + c],
    Array(b).fill(a + ' + ' + c),
    ['total ' + (a * c + b), 'reserva ' + b, ...Array(c).fill('¿?')],
  ]
  const diagram: string[] = diagrams[mode]
  const questions: Question[] = [
    {
      ask: detail,
      answer: String(b),
      options: shuffle(rng, [String(b), String(mode === 7 ? a * c + b : mode === 2 ? a + b : mode === 4 ? a * b : a)]),
      skill: 'detail',
      hint: 'Busca qué representa cada número. Lee la pregunta otra vez.',
      why: 'El dato pedido es ' + b + '.',
    },
    {
      ask: '¿Qué plan sirve para responder? ' + ask,
      answer: plan,
      options: shuffle(rng, [plan, other]),
      skill: 'strategy',
      diagram,
      hint,
      why: plan + '. ' + hint,
    },
    {
      ask:
        mode === 3
          ? '¿Qué frase indica el número de grupos y lo que hay en cada uno?'
          : mode === 5 || mode === 6
            ? '¿Qué frase indica cómo cambia la cantidad?'
            : '¿Qué frase explica por qué conviene usar ese plan?',
      answer: evidence,
      options: shuffle(rng, lines),
      skill: 'proof',
      hint: 'Fíjate en lo que cambia o se repite.',
      why: evidence + ' ' + hint,
    },
    { ask, answer: String(value), options: [], skill: 'calculate', diagram, hint: why, why: why + ' = ' + value },
  ]
  return { title, lines, questions, english: false, talk: 'Cambia un dato y explica cómo cambiaría el resultado.' }
}
