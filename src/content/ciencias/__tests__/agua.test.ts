/* El ciclo del agua: «El viaje de Gotita» (spec §4.1), su explicación modelo y lo que el banco tiene que enseñar. */
import { describe, expect, it } from 'vitest'
import { WATER_LABEL_ZONES } from '@/art/science'
import { createRng, generate } from '@/engine'
import { checkScience } from '@/engine/ciencias/exercises'
import { normalizeScienceText } from '@/engine/ciencias/text'
import type { Answer, ScienceExercise, StoryDef } from '@/types'
import { scienceTopic, termLabels } from '..'

const agua = scienceTopic('cie-agua')!
const REFRAIN = 'sube, se junta, cae y vuelve'

/** Words as an early reader sees them: tokens with a letter, digit or placeholder. */
const words = (text: string) => text.split(/\s+/).filter((t) => /[\p{L}\p{N}{]/u.test(t)).length
const sceneText = (s: StoryDef, i: number) => s.scenes[i].lines.map((l) => l.text).join(' ')
const allText = (s: StoryDef) => s.scenes.map((_, i) => sceneText(s, i)).join(' ')

describe('the water cycle: the topic', () => {
  it('names the four steps in order, each on its zone, and the refrain', () => {
    expect(agua.topic).toBe('agua')
    expect(agua.art).toBe('agua')
    expect(agua.terms.map((t) => t.name)).toEqual(['evaporación', 'condensación', 'precipitación', 'recogida'])
    expect(agua.terms.map((t) => t.zone)).toEqual(WATER_LABEL_ZONES)
    expect(agua.mnemonic).toBe('Sube, se junta, cae y vuelve')
    expect(termLabels(agua)).toEqual({ evaporacion: 'Evaporación', condensacion: 'Condensación', precipitacion: 'Precipitación', recogida: 'Recogida' })
  })
})

describe('«El viaje de Gotita»', () => {
  const s = agua.story

  it('has five scenes of 80–150 words, with Lumi and {pet}, and the refrain in every one', () => {
    expect(s.id).toBe('cie-agua-cuento')
    expect(s.title).toBe('El viaje de Gotita')
    expect(s.scenes).toHaveLength(5)
    s.scenes.forEach((sc, i) => {
      const n = words(sceneText(s, i))
      expect(n, `scene ${i}: ${n} words`).toBeGreaterThanOrEqual(80)
      expect(n, `scene ${i}: ${n} words`).toBeLessThanOrEqual(150)
      expect(sc.cast.map((c) => c.id), `scene ${i}`).toEqual(expect.arrayContaining(['lumi', 'companion']))
      expect(sceneText(s, i).toLowerCase(), `scene ${i}`).toContain(REFRAIN)
    })
    expect(allText(s)).toContain('{pet}')
    expect(allText(s)).toContain('{child}')
  })

  it('lights its zone scene by scene (never one off again) and names the four steps on the drawing at the end', () => {
    const shown = s.scenes.map((sc) => (sc.diagram!.show === 'all' ? ['sol', 'mar', 'montana', 'rio', 'subterranea', ...WATER_LABEL_ZONES] : sc.diagram!.show))
    for (let i = 1; i < shown.length; i++) {
      for (const z of shown[i - 1]) expect(shown[i], `scene ${i} keeps ${z}`).toContain(z)
      expect(shown[i].length, `scene ${i} lights something new`).toBeGreaterThan(shown[i - 1].length)
    }
    // Each step lights up in the scene that tells it: evaporation in the 2nd, condensation in the 3rd…
    WATER_LABEL_ZONES.forEach((z, k) => {
      expect(shown[k + 1], z).toContain(z)
      expect(shown[k], z).not.toContain(z)
    })
    expect(s.scenes[4].diagram!.labels).toEqual(termLabels(agua))
  })

  it('says each name clearly in the scene that lights it, and the sun is the engine', () => {
    agua.terms.forEach((t, k) => {
      expect(normalizeScienceText(sceneText(s, k + 1)), t.name).toMatch(new RegExp(`se llama ${normalizeScienceText(t.name)}`))
    })
    const text = allText(s).toLowerCase()
    for (const idea of ['vapor de agua', 'no se ve', 'gotitas', 'nieve', 'granizo', 'aguas subterráneas', 'no se gasta', 'motor', 'ciclo', '¿otra vez? ¡otra vez!']) {
      expect(text, idea).toContain(idea)
    }
  })

  it('stops twice to predict: before the cloud and before the rain', () => {
    const stops = s.scenes.flatMap((sc, i) => sc.lines.filter((l) => l.predict).map((l) => ({ scene: i, line: l })))
    expect(stops).toHaveLength(2)
    expect(stops[0].line.text).toBe('¿Qué crees que le pasa a Gotita cuando llega arriba, donde hace frío?')
    // The stop comes before the scene that tells it.
    expect(stops[0].scene).toBe(1)
    expect(stops[1].scene).toBe(2)
    expect(stops[0].line.predict!.reveal).toMatch(/gotitas/)
    expect(stops[1].line.predict!.reveal).toMatch(/caen/)
  })
})

describe('the model explanation («Cuéntaselo a {pet}»)', () => {
  const e = agua.explain
  it('is short, on the whole drawing, in the voice of Lumi, and tells the four steps in order', () => {
    expect(e.id).toBe('cie-agua-explicacion')
    expect(e.scenes.length).toBeGreaterThanOrEqual(2)
    expect(e.scenes.length).toBeLessThanOrEqual(3)
    for (const sc of e.scenes) expect(sc.diagram!.show).toBe('all')
    expect(e.scenes.flatMap((sc) => sc.lines).filter((l) => l.speaker === 'lumi').length).toBeGreaterThanOrEqual(5)
    const text = normalizeScienceText(allText(e))
    const at = agua.terms.map((t) => text.indexOf(normalizeScienceText(t.name)))
    expect(at.every((x) => x >= 0)).toBe(true)
    expect([...at].sort((a, b) => a - b)).toEqual(at)
    for (const idea of ['sol', 'vapor', 'no se ve', 'gotitas', 'nubes', 'lluvia, nieve o granizo', 'rios', 'mar', 'ciclo', 'no se gasta']) expect(text, idea).toContain(idea)
  })
})

describe('the bank teaches what the exam asks', () => {
  const qs = Object.values(agua.bank).flat()
  const texts = (q: (typeof qs)[number]) => JSON.stringify(q).toLowerCase()

  it('uses the usual mistakes as distractors', () => {
    // evaporation ↔ condensation
    expect(qs.some((q) => q.skill === 'cie:agua:evaporacion' && q.kind === 'sci-choice' && q.options.includes('Condensación'))).toBe(true)
    // «the cloud is vapour» is false
    expect(qs.some((q) => q.kind === 'sci-choice' && /nubes.*vapor/i.test(q.question) && q.options[q.answer] === 'Falso')).toBe(true)
    // «water gets used up» is false
    expect(qs.some((q) => q.kind === 'sci-choice' && /se gasta/.test(q.question) && q.options[q.answer] === 'Falso')).toBe(true)
    // precipitation is not only rain
    expect(qs.some((q) => q.kind === 'sci-choice' && q.options.some((o) => /solo.*lluvia/i.test(o)) || q.kind === 'sci-choice' && /solo lluvia/i.test(q.question))).toBe(true)
  })

  it('has the formats of a school exam: label, order, match, true or false, complete and «¿cómo se llama…?»', () => {
    for (const kind of ['sci-label', 'sci-order', 'sci-match', 'sci-choice', 'sci-complete']) expect(qs.some((q) => q.kind === kind), kind).toBe(true)
    expect(qs.some((q) => q.kind === 'sci-choice' && q.options.join() === 'Verdadero,Falso')).toBe(true)
    expect(qs.some((q) => q.kind === 'sci-choice' && /cómo se llama/i.test(q.question))).toBe(true)
    expect(qs.some((q) => q.kind === 'sci-label' && q.zones.length === 4 && !q.bank)).toBe(true)
    expect(qs.filter((q) => texts(q).includes('subterráneas')).length).toBeGreaterThanOrEqual(2)
  })

  it('a question of one step points at its zone; one about the engine points at nothing (the sun is its answer)', () => {
    for (const t of agua.terms) {
      // co-4 pairs three steps with what happens in each: it points at none of them.
      for (const q of agua.bank[`cie:agua:${t.zone}`]) expect(q.focus, `${q.skill}#${q.qid}`).toBe(q.qid === 'co-4' ? undefined : t.zone)
    }
    for (const qid of ['id-1', 'id-6', 'id-9']) expect(agua.bank['cie:agua:ideas'].find((q) => q.qid === qid)?.focus, qid).toBeUndefined()
    // The ordering gives no zone away.
    for (const q of agua.bank['cie:agua:orden']) expect(q.focus, q.qid).toBeUndefined()
  })

  it('every question, built and shuffled by the engine, takes its right answer', () => {
    const right = (ex: ScienceExercise): Answer => {
      switch (ex.kind) {
        case 'sci-label': return { type: 'facts', facts: ex.answer }
        case 'sci-order': case 'sci-match': return { type: 'numbers', values: ex.answer }
        case 'sci-choice': return { type: 'choice', index: ex.answer }
        case 'sci-complete': return ex.options ? { type: 'choice', index: ex.options.indexOf(ex.answer) } : { type: 'text', value: ex.answer }
      }
    }
    const seen = new Set<string>()
    for (let seed = 1; seed <= 300; seed++) {
      for (const ex of generate({ skills: Object.keys(agua.bank) }, 6, { rng: createRng(seed) }) as ScienceExercise[]) {
        seen.add(ex.id)
        expect(checkScience(ex, right(ex)).correct, ex.id).toBe(true)
      }
    }
    expect(seen.size).toBeGreaterThan(10)
  })

  it('the state of ice takes «sólido» and «sólida» (the story says «sólida»)', () => {
    const q = Object.values(agua.bank).flat().find((x) => x.qid === 'id-11')
    if (!q || q.kind !== 'sci-complete') throw new Error('id-11')
    const ex = { ...q, id: 'id-11', difficulty: 2 } as ScienceExercise
    for (const value of ['sólido', 'sólida']) expect(checkScience(ex, { type: 'text', value }).correct, value).toBe(true)
  })
})
