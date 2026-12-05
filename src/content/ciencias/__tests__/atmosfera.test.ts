/* Las capas de la atmósfera: «El ascensor del cielo» (spec §4.2), su explicación modelo y lo que el banco tiene que enseñar.
   La estructura (escalones, explicaciones, pistas que no dan la respuesta) la cubre bank.structure.test.ts para todos los temas. */
import { describe, expect, it } from 'vitest'
import { ATM_LABEL_ZONES } from '@/art/science'
import { createRng, generate } from '@/engine'
import { checkScience } from '@/engine/ciencias/exercises'
import { normalizeScienceText } from '@/engine/ciencias/text'
import type { Answer, ScienceExercise, StoryDef } from '@/types'
import { scienceTopic, termLabels } from '..'

const atm = scienceTopic('cie-atm')!
const n = normalizeScienceText

/** Words as an early reader sees them: tokens with a letter, digit or placeholder. */
const words = (text: string) => text.split(/\s+/).filter((t) => /[\p{L}\p{N}{]/u.test(t)).length
const sceneText = (s: StoryDef, i: number) => s.scenes[i].lines.map((l) => l.text).join(' ')
const allText = (s: StoryDef) => s.scenes.map((_, i) => sceneText(s, i)).join(' ')
const ALL = ['tierra', ...ATM_LABEL_ZONES]

describe('the atmosphere: the topic', () => {
  it('names the five layers from the ground up, each on its zone, and the mnemonic', () => {
    expect(atm.topic).toBe('atm')
    expect(atm.art).toBe('atm')
    expect(atm.title).toBe('Las capas de la atmósfera')
    expect(atm.terms.map((t) => t.name)).toEqual(['troposfera', 'estratosfera', 'mesosfera', 'termosfera', 'exosfera'])
    expect(atm.terms.map((t) => t.zone)).toEqual(ATM_LABEL_ZONES)
    expect(atm.mnemonic).toBe('Tres Elefantes Miran Tus Estrellas')
    // Each word of the mnemonic starts as its layer.
    expect(atm.mnemonic.split(' ').map((w) => w[0])).toEqual(atm.terms.map((t) => t.name[0].toUpperCase()))
    expect(termLabels(atm)).toEqual({ troposfera: 'Troposfera', estratosfera: 'Estratosfera', mesosfera: 'Mesosfera', termosfera: 'Termosfera', exosfera: 'Exosfera' })
  })

  it('the idea of each layer is the one the school asks', () => {
    const idea = (id: string) => n(atm.terms.find((t) => t.id === id)!.idea)
    for (const w of ['respiramos', 'nubes', 'lluvia']) expect(idea('troposfera'), w).toContain(w)
    for (const w of ['ozono', 'aviones']) expect(idea('estratosfera'), w).toContain(w)
    for (const w of ['mas fria', 'estrellas fugaces']) expect(idea('mesosfera'), w).toContain(w)
    for (const w of ['caliente', 'auroras', 'estacion espacial']) expect(idea('termosfera'), w).toContain(w)
    for (const w of ['ultima', 'satelites', 'poco a poco']) expect(idea('exosfera'), w).toContain(w)
  })
})

describe('«El ascensor del cielo»', () => {
  const s = atm.story

  it('has six scenes of 80–150 words (not close to the limit), with Lumi and {pet}', () => {
    expect(s.id).toBe('cie-atm-cuento')
    expect(s.title).toBe('El ascensor del cielo')
    expect(s.scenes).toHaveLength(6)
    s.scenes.forEach((sc, i) => {
      const count = words(sceneText(s, i))
      expect(count, `scene ${i}: ${count} words`).toBeGreaterThanOrEqual(80)
      expect(count, `scene ${i}: ${count} words`).toBeLessThanOrEqual(135)
      expect(sc.cast.map((c) => c.id), `scene ${i}`).toEqual(expect.arrayContaining(['lumi', 'companion']))
    })
    expect(allText(s)).toContain('{pet}')
    expect(allText(s)).toContain('{child}')
    expect(n(allText(s))).toContain('cinco botones')
  })

  it('lights one more layer on every floor (never one off again), with its name, and all of them on the way down', () => {
    const shown = s.scenes.map((sc) => (sc.diagram!.show === 'all' ? ALL : sc.diagram!.show))
    ATM_LABEL_ZONES.forEach((z, k) => {
      expect(shown[k], `floor ${k + 1} lights ${z}`).toContain(z)
      if (k > 0) expect(shown[k - 1], `${z} is off before floor ${k + 1}`).not.toContain(z)
      expect(Object.keys(s.scenes[k].diagram!.labels ?? {}), `floor ${k + 1}`).toEqual(ATM_LABEL_ZONES.slice(0, k + 1))
    })
    for (let i = 1; i < shown.length; i++) for (const z of shown[i - 1]) expect(shown[i], `scene ${i} keeps ${z}`).toContain(z)
    expect(shown[0]).toContain('tierra')
    expect(s.scenes[5].diagram!.show).toBe('all')
    expect(s.scenes[5].diagram!.labels).toEqual(termLabels(atm))
  })

  it('says each name clearly on its floor, with what happens there', () => {
    atm.terms.forEach((t, k) => expect(n(sceneText(s, k)), t.name).toMatch(new RegExp(`se llama ${n(t.name)}`)))
    const floor = (k: number) => n(sceneText(s, k))
    for (const w of ['llueve', 'nubes', 'viento', 'gotita']) expect(floor(0), w).toContain(w)
    for (const w of ['sombrilla', 'ozono', 'avion']) expect(floor(1), w).toContain(w)
    for (const w of ['frio', 'estrella fugaz', 'en medio']) expect(floor(2), w).toContain(w)
    for (const w of ['calor', 'auroras', 'estacion espacial']) expect(floor(3), w).toContain(w)
    for (const w of ['ultima', 'fuera', 'espacio', 'satelite', 'poco a poco']) expect(floor(4), w).toContain(w)
  })

  it('stops to predict on floors 3 and 4: the cold of the mesosphere and the heat of the thermosphere', () => {
    const stops = s.scenes.flatMap((sc, i) => sc.lines.filter((l) => l.predict).map((l) => ({ scene: i, line: l })))
    expect(stops.map((x) => x.scene)).toEqual([2, 3])
    expect(stops[0].line.text).toBe('¿Hará frío o calor aquí arriba?')
    const right = (k: number) => n(stops[k].line.predict!.options[stops[k].line.predict!.answer])
    expect(right(0)).toContain('frio')
    expect(right(1)).toContain('calor')
    // Each stop is asked before the scene says the answer.
    for (const { scene, line } of stops) {
      const before = s.scenes[scene].lines.slice(0, s.scenes[scene].lines.indexOf(line)).map((l) => n(l.text)).join(' ')
      expect(before, `scene ${scene}`).not.toMatch(/se llama/)
    }
  })

  it('on the way down, the mnemonic with the initial of each layer', () => {
    const down = sceneText(s, 5)
    expect(down).toContain('«Tres Elefantes Miran Tus Estrellas»')
    const mnemonic = atm.mnemonic.split(' ')
    atm.terms.forEach((t, k) => {
      expect(down, t.name).toContain(`${mnemonic[k]}, con la ${t.name[0].toUpperCase()} de ${t.name}`)
    })
  })

  it('tells the roots of the names: meso, termo and exo', () => {
    const text = n(allText(s))
    expect(text).toMatch(/meso quiere decir «en medio»/)
    expect(text).toMatch(/termo quiere decir «calor»/)
    expect(text).toMatch(/exo quiere decir «fuera»/)
  })

  it('links with the water cycle: Gotita lives on the first floor', () => {
    expect(n(sceneText(s, 0))).toMatch(/gotita/)
    expect(n(sceneText(s, 0))).toMatch(/ciclo del agua/)
  })
})

describe('the model explanation («Cuéntaselo a {pet}»)', () => {
  const e = atm.explain
  it('is short, on the whole drawing, in the voice of Lumi, and tells the five layers in order with one thing of each', () => {
    expect(e.id).toBe('cie-atm-explicacion')
    expect(e.scenes.length).toBeGreaterThanOrEqual(2)
    expect(e.scenes.length).toBeLessThanOrEqual(3)
    for (const sc of e.scenes) expect(sc.diagram!.show).toBe('all')
    expect(e.scenes.flatMap((sc) => sc.lines).filter((l) => l.speaker === 'lumi').length).toBeGreaterThanOrEqual(5)
    const text = n(allText(e))
    const at = atm.terms.map((t) => text.indexOf(`la ${n(t.name)}:`))
    expect(at.every((x) => x >= 0), JSON.stringify(at)).toBe(true)
    expect([...at].sort((a, b) => a - b)).toEqual(at)
    for (const idea of ['capa de aire', 'respiramos', 'nubes', 'ozono', 'aviones', 'mas fria', 'estrellas fugaces', 'caliente', 'auroras',
      'satelites', 'poco a poco', 'espacio', 'tres elefantes miran tus estrellas']) expect(text, idea).toContain(idea)
    expect(atm.retell).toMatch(/\{pet\}/)
  })
})

describe('the bank teaches what the exam asks', () => {
  const qs = Object.values(atm.bank).flat()
  const choices = qs.filter((q) => q.kind === 'sci-choice')
  const right = (q: (typeof choices)[number]) => q.options[q.answer]

  it('the aeroplane flies in the stratosphere, and the troposphere is not a distractor there (ruling E)', () => {
    const plane = choices.filter((q) => /aviones|avión/.test(q.question))
    expect(plane.length).toBeGreaterThanOrEqual(1)
    for (const q of plane) {
      expect(right(q), q.qid).toBe('Estratosfera')
      expect(q.options, q.qid).not.toContain('Troposfera')
    }
  })

  it('uses the usual mistakes as distractors', () => {
    // mesosphere ↔ stratosphere
    expect(qs.some((q) => q.skill === 'cie:atm:mesosfera' && (q.kind === 'sci-choice' || q.kind === 'sci-complete') && q.options?.some((o) => n(o) === 'estratosfera'))).toBe(true)
    expect(qs.some((q) => q.skill === 'cie:atm:estratosfera' && q.kind === 'sci-complete' && q.options?.includes('mesosfera'))).toBe(true)
    // «the thermosphere is cold because it is high» is false
    expect(choices.some((q) => /termosfera.*fría.*alta/i.test(q.question) && right(q) === 'Falso')).toBe(true)
    // «the ozone layer is in the troposphere» is false
    expect(choices.some((q) => /ozono.*troposfera/i.test(q.question) && right(q) === 'Falso')).toBe(true)
    // the coldest layer is the mesosphere
    expect(choices.some((q) => /más fría/.test(q.question) && right(q) === 'Mesosfera')).toBe(true)
    // a shooting star is not a star
    expect(choices.some((q) => /estrella fugaz/i.test(q.question) && right(q) === 'Falso')).toBe(true)
  })

  it('has the formats of a school exam: label, order, match, true or false, complete', () => {
    for (const kind of ['sci-label', 'sci-order', 'sci-match', 'sci-choice', 'sci-complete']) expect(qs.some((q) => q.kind === kind), kind).toBe(true)
    expect(choices.some((q) => q.options.join() === 'Verdadero,Falso')).toBe(true)
    expect(qs.some((q) => q.kind === 'sci-label' && q.zones.length === 5 && !q.bank)).toBe(true)
    expect(qs.some((q) => q.kind === 'sci-order' && q.cards.join() === 'Troposfera,Estratosfera,Mesosfera,Termosfera,Exosfera')).toBe(true)
  })

  it('has enough questions on every rung, with varied kinds, so the games need not jump rungs (lesson of the water cycle)', () => {
    for (const rung of [1, 2, 3] as const) {
      const at = qs.filter((q) => q.rung === rung)
      expect(at.length, `rung ${rung}`).toBeGreaterThanOrEqual(14)
      const kinds = new Map<string, number>()
      for (const q of at) kinds.set(q.kind, (kinds.get(q.kind) ?? 0) + 1)
      // On rungs 2 and 3 no kind takes more than two thirds of the rung (rung 1 only has choice and match: see below).
      if (rung > 1) for (const [kind, count] of kinds) expect(count, `rung ${rung} ${kind}`).toBeLessThanOrEqual(Math.ceil((at.length * 2) / 3))
    }
    // Rung 1 is choice and match: enough matches to alternate in a run of 14.
    expect(qs.filter((q) => q.rung === 1 && q.kind === 'sci-match').length).toBeGreaterThanOrEqual(7)
    // Rungs 2 and 3 have label, order or complete in every skill.
    for (const [skill, list] of Object.entries(atm.bank)) {
      for (const rung of [2, 3]) expect(list.filter((q) => q.rung === rung).length, `${skill} rung ${rung}`).toBeGreaterThanOrEqual(2)
    }
    expect(qs.filter((q) => q.rung === 2 && q.kind === 'sci-order').length).toBeGreaterThanOrEqual(5)
    expect(qs.filter((q) => q.rung === 3 && q.kind === 'sci-label').length).toBeGreaterThanOrEqual(7)
  })

  it('no hint of an ordering gives the order', () => {
    for (const q of qs) if (q.kind === 'sci-order') expect(q.hint, q.qid).toBeUndefined()
  })

  it('a question of one layer points at its layer; the order gives no zone away', () => {
    for (const t of atm.terms) {
      for (const q of atm.bank[`cie:atm:${t.zone}`]) {
        // A match or an ordering about several layers points at none.
        const several = q.kind === 'sci-match' || q.kind === 'sci-order'
        expect(q.focus, `${q.skill}#${q.qid}`).toBe(several ? undefined : t.zone)
      }
    }
    for (const q of atm.bank['cie:atm:orden']) expect(q.focus, q.qid).toBeUndefined()
  })

  it('every question, built and shuffled by the engine, takes its right answer', () => {
    const rightAnswer = (ex: ScienceExercise): Answer => {
      switch (ex.kind) {
        case 'sci-label': return { type: 'facts', facts: ex.answer }
        case 'sci-order': case 'sci-match': return { type: 'numbers', values: ex.answer }
        case 'sci-choice': return { type: 'choice', index: ex.answer }
        case 'sci-complete': return ex.options ? { type: 'choice', index: ex.options.indexOf(ex.answer) } : { type: 'text', value: ex.answer }
      }
    }
    const seen = new Set<string>()
    for (let seed = 1; seed <= 300; seed++) {
      for (const ex of generate({ skills: Object.keys(atm.bank) }, 6, { rng: createRng(seed) }) as ScienceExercise[]) {
        seen.add(ex.id)
        expect(checkScience(ex, rightAnswer(ex)).correct, ex.id).toBe(true)
      }
    }
    expect(seen.size).toBeGreaterThan(10)
  })
})
