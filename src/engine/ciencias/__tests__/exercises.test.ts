import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { check, createRng, describeError, generate, hintsFor, kindsForSkill, newMastery, statementOf } from '@/engine'
import { errorGroupOf, errorReport } from '@/engine/report'
import { scienceTopic } from '@/content/ciencias'
import { registerScienceBank, scienceBank, type ScienceBank } from '../bank'
import { buildScience, checkScience, hintsScience, rungFor, SCIENCE_KINDS, statementScience } from '../exercises'
import { normalizeScienceText } from '../text'
import type { Answer, AttemptRecord, ScienceExercise } from '@/types'

const EVAP = 'cie:agua:evaporacion'
const COND = 'cie:agua:condensacion'
const ORDEN = 'cie:agua:orden'

const BANK: ScienceBank = {
  [EVAP]: [
    { qid: 'e1', kind: 'sci-complete', skill: EVAP, topic: 'agua', rung: 1, why: 'El Sol calienta el agua.', focus: 'evaporacion', hint: 'Gotita sube como vapor.', sentence: 'El agua sube y se llama ___.', options: ['evaporación', 'condensación', 'precipitación'], answer: 'evaporación', alts: [] },
    { qid: 'e2', kind: 'sci-complete', skill: EVAP, topic: 'agua', rung: 2, why: 'El Sol calienta el agua.', focus: 'evaporacion', sentence: 'Cuando el Sol calienta el mar, ocurre la ___.', options: null, answer: 'evaporación', alts: ['evaporacion del agua'] },
    { qid: 'e3', kind: 'sci-choice', skill: EVAP, topic: 'agua', rung: 3, why: 'El vapor sube.', question: '¿El agua que sube es líquida?', options: ['Verdadero', 'Falso'], answer: 1 },
  ],
  [COND]: [
    { qid: 'c1', kind: 'sci-complete', skill: COND, topic: 'agua', rung: 1, why: 'El vapor se enfría.', sentence: 'El vapor se enfría: ___.', options: null, answer: 'condensación', alts: [] },
    { qid: 'c2', kind: 'sci-label', skill: COND, topic: 'agua', rung: 2, why: 'Mira el orden.', zones: ['evaporacion', 'condensacion'], bank: ['condensación', 'evaporación'], answer: ['evaporación', 'condensación'] },
    { qid: 'c3', kind: 'sci-match', skill: COND, topic: 'agua', rung: 2, why: 'Cada paso tiene su cosa.', left: ['sube', 'cae', 'se enfría'], right: ['evaporación', 'precipitación', 'condensación'], answer: [0, 1, 2] },
  ],
  [ORDEN]: ['o1', 'o2', 'o3', 'o4'].map((qid, i) => ({
    qid, kind: 'sci-order' as const, skill: ORDEN, topic: 'agua' as const, rung: ((i % 3) + 1) as 1 | 2 | 3, why: 'Así va el ciclo.',
    prompt: 'Ordena el viaje de Gotita.', cards: ['evaporación', 'condensación', 'precipitación', 'recogida'], answer: [0, 1, 2, 3],
  })),
}

// The real bank of the atmosphere, put back after each test.
const ATM_BANK = scienceTopic('cie-atm')!.bank
// Only the test bank of the water cycle: the real banks (registered when src/content is imported) are left out.
beforeEach(() => { registerScienceBank('agua', BANK); registerScienceBank('atm', {}) })
afterEach(() => { registerScienceBank('agua', {}); registerScienceBank('atm', ATM_BANK) })

const rng = (seed = 3) => createRng(seed)
/** The right answer of an exercise as the view would send it. */
function right(ex: ScienceExercise): Answer {
  switch (ex.kind) {
    case 'sci-label': return { type: 'facts', facts: ex.answer }
    case 'sci-order': case 'sci-match': return { type: 'numbers', values: ex.answer }
    case 'sci-choice': return { type: 'choice', index: ex.answer }
    case 'sci-complete': return ex.options ? { type: 'choice', index: ex.options.indexOf(ex.answer) } : { type: 'text', value: ex.answer }
  }
}
const typed = (value: string): Answer => ({ type: 'text', value })

describe('rungFor', () => {
  it('maps the box of the skill to the rung', () => {
    expect(rungFor(undefined)).toBe(1)
    expect(rungFor(null)).toBe(1)
    expect(rungFor(0)).toBe(1)
    expect(rungFor(1)).toBe(2)
    expect(rungFor(2)).toBe(3)
    expect(rungFor(4)).toBe(3)
  })
})

describe('the bank', () => {
  it('is replaced per topic and refuses a skill of another topic', () => {
    expect(Object.keys(scienceBank())).toContain(EVAP)
    expect(() => registerScienceBank('atm', BANK)).toThrow()
    registerScienceBank('agua', {})
    expect(scienceBank()).toEqual({})
  })
  it('gives kindsForSkill the kinds of the bank (Ruling C)', () => {
    expect(kindsForSkill(EVAP)).toEqual(['sci-complete', 'sci-choice'])
    expect(kindsForSkill('cie:atm:orden')).toEqual([])
    expect(SCIENCE_KINDS).toHaveLength(5)
  })
})

describe('buildScience', () => {
  it('picks a question of the rung, with the id of skill and qid', () => {
    const ex = buildScience(null, EVAP, rng(), { rung: 2 })
    expect(ex.rung).toBe(2)
    expect(ex.id).toBe(`${EVAP}#e2`)
    expect(ex.skill).toBe(EVAP)
    expect(ex.difficulty).toBe(2)
  })
  it('goes to the nearest rung below, then above, when the rung is missing', () => {
    expect(buildScience('sci-choice', EVAP, rng(), { rung: 1 }).rung).toBe(3) // only above
    expect(buildScience('sci-complete', EVAP, rng(), { rung: 3 }).rung).toBe(2) // below first
  })
  it('honours the kind and avoids the qids asked', () => {
    for (let seed = 1; seed < 10; seed++) expect(buildScience('sci-order', ORDEN, rng(seed)).kind).toBe('sci-order')
    expect(buildScience(null, EVAP, rng(), { rung: 2, avoid: ['e1', 'e2'] }).id).toBe(`${EVAP}#e3`)
    // every question avoided: it repeats rather than failing
    expect(buildScience(null, EVAP, rng(), { avoid: ['e1', 'e2', 'e3'] }).skill).toBe(EVAP)
  })
  it('keeps the answer coherent after shuffling, for every kind and seed', () => {
    for (let seed = 1; seed <= 30; seed++) {
      for (const skill of [EVAP, COND, ORDEN]) {
        for (const rung of [1, 2, 3] as const) {
          const ex = buildScience(null, skill, rng(seed), { rung })
          expect(checkScience(ex, right(ex)).correct).toBe(true)
        }
      }
    }
  })
  it('shuffles cards, pairs and options without ever leaving them solved', () => {
    const orders = new Set<string>()
    for (let seed = 1; seed <= 30; seed++) {
      const ex = buildScience('sci-order', ORDEN, rng(seed))
      if (ex.kind !== 'sci-order') throw new Error('kind')
      expect([...ex.cards].sort()).toEqual(['condensación', 'evaporación', 'precipitación', 'recogida'])
      expect(ex.answer.map((i) => ex.cards[i])).toEqual(['evaporación', 'condensación', 'precipitación', 'recogida'])
      expect(ex.answer).not.toEqual([0, 1, 2, 3])
      orders.add(ex.cards.join())
    }
    expect(orders.size).toBeGreaterThan(3)
  })
  it('keeps true or false in its order', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const ex = buildScience('sci-choice', EVAP, rng(seed))
      if (ex.kind !== 'sci-choice') throw new Error('kind')
      expect(ex.options).toEqual(['Verdadero', 'Falso'])
    }
  })
  it('throws for a skill that is not Ciencias or has no questions', () => {
    expect(() => buildScience(null, 'mul:6x7', rng())).toThrow()
    expect(() => buildScience(null, 'cie:agua:recogida', rng())).toThrow()
  })
})

describe('checkScience', () => {
  const written = () => buildScience('sci-complete', EVAP, rng(), { rung: 2 })
  it('accepts the term without accents, capitals, spaces or article, and its alternatives', () => {
    expect(checkScience(written(), typed('Evaporacion')).correct).toBe(true)
    expect(checkScience(written(), typed('  la EVAPORACIÓN ')).correct).toBe(true)
    expect(checkScience(written(), typed('evaporacion del agua')).correct).toBe(true)
    expect(normalizeScienceText(' El  Ciclo ')).toBe('ciclo')
  })
  it('calls a letter away «¡Casi!» (sci-spelling)', () => {
    const r = checkScience(written(), typed('evaporasion'))
    expect(r).toMatchObject({ correct: false, errorType: 'sci-spelling', given: 'evaporasion', expected: 'evaporación' })
    expect(r.feedback).toBe('¡Casi! Se escribe «evaporación»')
  })
  it('calls another term of the topic sci-confusion, with readable given and expected', () => {
    expect(checkScience(written(), typed('condensación'))).toMatchObject({ correct: false, errorType: 'sci-confusion', given: 'condensación', expected: 'evaporación' })
    const chosen = buildScience('sci-complete', EVAP, rng(), { rung: 1 })
    if (chosen.kind !== 'sci-complete' || !chosen.options) throw new Error('options')
    const other = chosen.options.indexOf('condensación')
    expect(checkScience(chosen, { type: 'choice', index: other })).toMatchObject({ correct: false, errorType: 'sci-confusion', given: 'condensación', expected: 'evaporación' })
  })
  it('tells a blank or an unrelated word apart', () => {
    expect(checkScience(written(), typed('  ')).errorType).toBe('incomplete')
    expect(checkScience(written(), typed('zapato')).errorType).toBe('other')
  })
  it('says why on a mistake and never repeats the answer as feedback of a confusion', () => {
    expect(checkScience(written(), typed('condensación')).feedback).toBe('El Sol calienta el agua.')
  })
  it('flags a wrong order as sci-order, with the cards in order', () => {
    const ex = buildScience('sci-order', ORDEN, rng())
    if (ex.kind !== 'sci-order') throw new Error('kind')
    const wrong = [...ex.answer].reverse()
    const r = checkScience(ex, { type: 'numbers', values: wrong })
    expect(r).toMatchObject({ correct: false, errorType: 'sci-order', expected: 'evaporación → condensación → precipitación → recogida' })
    expect(r.given).toBe(wrong.map((i) => ex.cards[i]).join(' → '))
    expect(checkScience(ex, { type: 'numbers', values: [null, null, null, null] }).errorType).toBe('incomplete')
  })
  it('checks labels zone by zone', () => {
    const ex = buildScience('sci-label', COND, rng())
    if (ex.kind !== 'sci-label') throw new Error('kind')
    expect(checkScience(ex, { type: 'facts', facts: ['evaporación', 'condensación'] }).correct).toBe(true)
    expect(checkScience(ex, { type: 'facts', facts: ['condensación', 'evaporación'] })).toMatchObject({ errorType: 'sci-confusion', given: 'condensación, evaporación', expected: 'evaporación, condensación' })
    expect(checkScience(ex, { type: 'facts', facts: ['evaporacion', 'condensasion'] }).errorType).toBe('sci-spelling')
    expect(checkScience(ex, { type: 'facts', facts: ['', ''] }).errorType).toBe('incomplete')
  })
  it('checks pairs and choices', () => {
    const match = buildScience('sci-match', COND, rng())
    if (match.kind !== 'sci-match') throw new Error('kind')
    const swapped = [...match.answer]
    ;[swapped[0], swapped[1]] = [swapped[1], swapped[0]]
    expect(checkScience(match, { type: 'numbers', values: swapped })).toMatchObject({ correct: false, errorType: 'sci-confusion' })
    const choice = buildScience('sci-choice', EVAP, rng())
    if (choice.kind !== 'sci-choice') throw new Error('kind')
    expect(checkScience(choice, { type: 'choice', index: 0 })).toMatchObject({ correct: false, errorType: 'sci-confusion', given: 'Verdadero', expected: 'Falso' })
    expect(checkScience(choice, { type: 'choice', index: null }).errorType).toBe('incomplete')
  })
})

describe('hintsScience', () => {
  it('has three levels and never says the answer', () => {
    for (let seed = 1; seed <= 12; seed++) {
      for (const skill of [EVAP, COND, ORDEN]) {
        const ex = buildScience(null, skill, rng(seed), { rung: ((seed % 3) + 1) as 1 | 2 | 3 })
        const hints = hintsScience(ex)
        expect(hints.map((h) => h.level)).toEqual([1, 2, 3])
        const answers = ex.kind === 'sci-complete' ? [ex.answer, ...ex.alts] : ex.kind === 'sci-label' ? ex.answer : ex.kind === 'sci-choice' ? [ex.options[ex.answer]] : []
        for (const h of hints) for (const a of answers) expect(normalizeScienceText(h.text)).not.toContain(normalizeScienceText(a))
      }
    }
  })
  it('uses the hint of the story, the rhyme of the topic and the zone', () => {
    const ex = buildScience('sci-complete', EVAP, rng(), { rung: 1 })
    const [h1, h2, h3] = hintsScience(ex)
    expect(h1.text).toBe('Gotita sube como vapor.')
    expect(h2.text).toMatch(/Gotita/)
    expect(h3.params).toEqual({ focus: 'evaporacion' })
    expect(hintsScience(buildScience('sci-complete', EVAP, rng(), { rung: 2 }))[0].text).toMatch(/cuento de Gotita/)
  })
  it('without a hint of its own, a question recalls the story of its topic (never Gotita in the atmosphere)', () => {
    const ex = buildScience('sci-complete', EVAP, rng(), { rung: 2 })
    expect(hintsScience({ ...ex, topic: 'atm' })[0].text).toMatch(/ascensor del cielo/)
    const order = buildScience('sci-order', ORDEN, rng(), { rung: 1 })
    expect(hintsScience({ ...order, topic: 'atm' })[0].text).toMatch(/ascensor del cielo/)
  })
  it('without a zone, the last hint asks to look at the drawing only where there is one (sci-label)', () => {
    const ex = buildScience('sci-complete', EVAP, rng(), { rung: 2 })
    const noFocus = { ...ex, focus: undefined }
    expect(hintsScience(noFocus)[2].text).not.toMatch(/dibujo/)
    expect(hintsScience(noFocus)[2].params).toBeUndefined()
    const lab: ScienceExercise = { ...ex, kind: 'sci-label', zones: ['evaporacion'], bank: null, answer: ['evaporación'], focus: undefined }
    expect(hintsScience(lab)[2].text).toMatch(/dibujo/)
  })
  it('the hint of an ordering speaks to the child in the generic masculine (no «segura»)', () => {
    const order = buildScience('sci-order', ORDEN, rng(), { rung: 1 })
    expect(hintsScience(order)[2].text).not.toMatch(/segura/)
  })
  it('is what hintsFor returns', () => {
    const ex = buildScience(null, EVAP, rng())
    expect(hintsFor(ex)).toEqual(hintsScience(ex))
  })
})

describe('round 1 fixes', () => {
  it('an ordering never gives the sequence away in any level', () => {
    registerScienceBank('agua', { ...BANK, [ORDEN]: [{ ...BANK[ORDEN][0], hint: 'Primero evaporación, luego condensación.' }] })
    for (const topic of ['agua', 'atm'] as const) {
      const ex = buildScience('sci-order', ORDEN, rng(), { rung: 1 })
      if (ex.kind !== 'sci-order') throw new Error('kind')
      for (const h of hintsScience({ ...ex, topic })) {
        const text = normalizeScienceText(h.text)
        for (const card of ex.cards) expect(text).not.toContain(normalizeScienceText(card))
        expect(h.params).toBeUndefined()
        for (const word of ['sube', 'enfria', 'cae', 'regresa', 'vuelve']) expect(text).not.toContain(word)
      }
    }
  })
  it('ignores the punctuation at the ends and keeps the tilde of the ñ', () => {
    expect(checkScience(buildScience('sci-complete', EVAP, rng(), { rung: 2 }), typed('evaporación.')).correct).toBe(true)
    expect(checkScience(buildScience('sci-complete', EVAP, rng(), { rung: 2 }), typed('¡Evaporación!')).correct).toBe(true)
    expect(normalizeScienceText('montaña')).toBe('montaña')
    expect(normalizeScienceText('montana')).not.toBe(normalizeScienceText('montaña'))
  })
  it('knows the terms of every kind of question as confusions', () => {
    registerScienceBank('agua', {
      ...BANK,
      'cie:agua:ideas': [
        { qid: 'i1', kind: 'sci-order', skill: 'cie:agua:ideas', topic: 'agua', rung: 1, why: 'x', prompt: 'p', cards: ['nube', 'lluvia'], answer: [0, 1] },
        { qid: 'i2', kind: 'sci-match', skill: 'cie:agua:ideas', topic: 'agua', rung: 1, why: 'x', left: ['a', 'b'], right: ['glaciar', 'rio'], answer: [0, 1] },
        { qid: 'i3', kind: 'sci-choice', skill: 'cie:agua:ideas', topic: 'agua', rung: 1, why: 'x', question: 'q', options: ['el viento', 'el hielo'], answer: 0 },
      ],
    })
    const ex = buildScience('sci-complete', EVAP, rng(), { rung: 2 })
    for (const word of ['nube', 'glaciar', 'el hielo']) expect(checkScience(ex, typed(word)).errorType, word).toBe('sci-confusion')
    expect(checkScience(ex, typed('verdadero')).errorType).toBe('other')
  })
  it('never hands over pairs already aligned', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const ex = buildScience('sci-match', COND, rng(seed))
      if (ex.kind !== 'sci-match') throw new Error('kind')
      expect(ex.answer).not.toEqual([0, 1, 2])
      expect(checkScience(ex, right(ex)).correct).toBe(true)
    }
  })
})

describe('statements', () => {
  it('has a statement for every kind', () => {
    for (const skill of [EVAP, COND, ORDEN]) {
      for (let seed = 1; seed <= 6; seed++) {
        const ex = buildScience(null, skill, rng(seed))
        expect(statementScience(ex).length).toBeGreaterThan(5)
        expect(statementOf(ex)).toBe(statementScience(ex))
      }
    }
  })
})

describe('generate and check', () => {
  it('generates distinct sci-* exercises for a skill', () => {
    const out = generate({ skills: [ORDEN] }, 3, { rng: rng(5) })
    expect(out).toHaveLength(3)
    expect(new Set(out.map((e) => e.id)).size).toBe(3)
    for (const ex of out) expect(ex.kind).toBe('sci-order')
  })
  it('generates by kind over the skills with questions of that kind', () => {
    const out = generate({ kinds: ['sci-match'] }, 2, { rng: rng(2) })
    expect(out.length).toBe(2)
    for (const ex of out) expect(ex.skill).toBe(COND)
  })
  it('check routes to checkScience', () => {
    const ex = buildScience('sci-complete', EVAP, rng(), { rung: 2 })
    expect(check(ex, typed('evaporación')).correct).toBe(true)
  })
  it('uses the rung of the box of the child', () => {
    const mastery = { [ORDEN]: { ...newMastery(ORDEN), box: 2 as const } }
    const [ex] = generate({ skills: [ORDEN], adaptive: false }, 1, { rng: rng(), mastery })
    expect((ex as ScienceExercise).rung).toBe(3)
  })
})

describe('errors', () => {
  it('describes the three errors in Spanish', () => {
    for (const t of ['sci-confusion', 'sci-order', 'sci-spelling'] as const) expect(describeError(t)).toMatch(/[a-záéíóú]{4,}/)
    expect(describeError('sci-confusion')).not.toBe(describeError('other'))
  })
  it('groups the three errors under Ciencias in the report', () => {
    expect(errorGroupOf('sci-confusion', 'science')).toBe('ciencias-confusion')
    expect(errorGroupOf('sci-order', 'science')).toBe('ciencias-orden')
    expect(errorGroupOf('sci-spelling', 'science')).toBe('ciencias-escritura')
    expect(errorGroupOf('other', 'science')).toBe('ciencias-otros')
    const attempt = (errorType: AttemptRecord['errorType'], id: number): AttemptRecord => ({
      id: String(id), childId: 'c', sessionId: null, skill: EVAP, kind: 'sci-complete', correct: false, given: 'a', expected: 'b', ms: 1000,
      inputMode: 'tap', hintsUsed: 0, errorType, context: {}, createdAt: '2026-12-04T10:00:00.000Z',
    })
    const report = errorReport([attempt('sci-confusion', 1), attempt('sci-order', 2)], new Date('2026-12-05T10:00:00.000Z'), 30, 'science')
    expect(report.groups.map((g) => g.id).sort()).toEqual(['ciencias-confusion', 'ciencias-orden'])
    expect(errorReport([attempt('sci-order', 3)], new Date('2026-12-05T10:00:00.000Z'), 30, 'math').groups).toEqual([])
  })
})
