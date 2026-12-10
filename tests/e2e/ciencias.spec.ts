/* Ciencias de 3.º, el ciclo del agua de principio a fin (y, al final, que la atmósfera está en la estantería y su cuento se
   abre) con una pantalla táctil: el adulto ve Ciencias encendida en su zona, la niña la
   abre en la casa, ve el cuento entero tocando (con sus dos predicciones), juega los Juegos (al menos dos respuestas, y falla a
   propósito un «poner nombres» y un «ordenar» para ver que sus botones siguen al alcance), sale, recarga y ve sus pasos: el
   cuento hecho, los juegos y «Cuéntalo» abiertos. Corre a 1000 × 490 (una tablet baja) y a 1280 × 800 con una pantalla táctil
   (puntero «coarse» emulado): los botones de la niña se pulsan tras comprobar con tapReachable que se alcanzan, no con page.click.
   Lo que no es de la niña (la zona del adulto, el área del cuento, que ocupa toda la pantalla) usa clics normales. El audio no suena: la voz está
   apagada y nunca se pulsa «Escuchar». */
import { expect, test, type Locator, type Page } from '@playwright/test'
import { devFlag, devSettings, seedDemo, settle } from './helpers'
import { inWindow, settleRect, tapReachable as tapReachableDown } from './ingles-driver'

const VIEWPORTS = [{ width: 1000, height: 490 }, { width: 1280, height: 800 }]

/** Like tapReachable (a tap after checking the control can be reached, never a Playwright scroll), and also when the control is
    above the window: the child brings it back with the scroll assistant's «Subir» (the drawing of a naming question scrolls up
    out of sight while she types under it). */
async function tapReachable(page: Page, loc: Locator, label: string, opts: { click?: boolean } = {}): Promise<void> {
  await loc.waitFor({ state: 'attached', timeout: 15_000 })
  await settleRect(loc)
  // A new question keeps the old scroll for a moment and the assistant shows «Subir» at its next check (twice a second).
  const up = page.getByRole('button', { name: 'Subir' })
  for (let k = 0; k < 15 && !(await inWindow(loc)); k++) {
    const above = await loc.evaluate((el) => el.getBoundingClientRect().bottom <= 0).catch(() => false)
    if (above && (await up.isVisible().catch(() => false))) { await up.dispatchEvent('click'); await settle(page, 900); await settleRect(loc); continue }
    if (!above) break
    await settle(page, 200)
  }
  if (!(await inWindow(loc))) {
    const info = await page.evaluate(() => `scrollY=${Math.round(window.scrollY)} scrollHeight=${document.documentElement.scrollHeight} inner=${window.innerHeight} subir=${!!document.querySelector('[aria-label="Subir"]')} bajar=${!!document.querySelector('[aria-label="Ver lo de abajo"]')}`)
    console.log(`[ciencias.spec] ${label} no está en la ventana: ${info}`)
  }
  await tapReachableDown(page, loc, label, opts)
}

/** Emulates a coarse pointer (a touch screen, no hover) through CDP, as on a tablet. */
async function coarsePointer(page: Page): Promise<void> {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'pointer', value: 'coarse' }, { name: 'any-pointer', value: 'coarse' },
      { name: 'hover', value: 'none' }, { name: 'any-hover', value: 'none' },
    ],
  })
}

/** The adult area: creates the PIN and finds Ciencias already on for the first child (on for every child since 2026-12-09,
    the demo child included, saved with maths only); switching it off and on again saves the choice. Through the real screens. */
async function adultFindsScienceOn(page: Page): Promise<void> {
  await seedDemo(page, '/adult')
  await expect(page.getByRole('heading', { name: 'Crea tu PIN' })).toBeVisible()
  const pad = page.getByRole('group', { name: 'Teclado numérico' })
  const digits = async (value: string) => { for (const d of value) await pad.getByRole('button', { name: d, exact: true }).click() }
  await digits('4812')
  await page.getByRole('button', { name: 'Seguir' }).click()
  await digits('4812')
  await page.getByRole('button', { name: 'Confirmar' }).click()
  await expect(page.getByRole('heading', { name: 'Zona de adultos' })).toBeVisible()
  await page.getByRole('button', { name: 'Ver informe' }).first().click()
  await expect(page).toHaveURL(/\/adult\/child\//)
  const science = page.getByRole('switch', { name: 'Ciencias' })
  await science.scrollIntoViewIfNeeded()
  await expect(science).toHaveAttribute('aria-checked', 'true')
  await science.click()
  await expect(science).toHaveAttribute('aria-checked', 'false')
  await science.click()
  await expect(science).toHaveAttribute('aria-checked', 'true')
}

/** Taps the story until it ends (the URL leaves /cuento): any option of a prediction, then on. Returns the predictions met. */
async function playStory(page: Page, endsAt: RegExp): Promise<number> {
  let predictions = 0
  for (let i = 0; i < 200 && !endsAt.test(new URL(page.url()).pathname); i++) {
    const options = page.getByRole('group', { name: 'Elige una respuesta' }).getByRole('button')
    if (await options.first().isVisible().catch(() => false)) {
      predictions++
      await tapReachable(page, options.first(), 'opción de una predicción')
      await settle(page, 250)
      continue
    }
    const stage = page.getByRole('button', { name: 'Seguir la historia' })
    if (await stage.isVisible().catch(() => false)) await stage.click({ position: { x: 20, y: 20 } })
    await settle(page, 150)
  }
  await expect(page).toHaveURL(endsAt)
  return predictions
}

/** Types a word with the letter keyboard (the on-screen one on a touch screen) or the physical keys, into the box the child writes in. */
async function typeLetters(page: Page, box: Locator, text: string): Promise<void> {
  const toggle = page.getByRole('button', { name: 'Usar el teclado de letras' })
  if (await toggle.isVisible().catch(() => false)) await tapReachable(page, toggle, '«Usar el teclado de letras»')
  const pad = page.getByRole('group', { name: 'Teclado de letras' })
  if (await pad.isVisible().catch(() => false)) {
    for (const ch of text) await tapReachable(page, pad.getByRole('button', { name: ch, exact: true }), `la letra «${ch}»`)
  } else {
    await box.evaluate((el) => (el as HTMLElement).focus())
    await page.keyboard.type(text)
  }
}

/** Dev-only: the water-cycle skills already known (box 2), so the games reach the harder rung (naming a drawing, written);
    the «orden» skill at box 1, whose rung (2) is the one with the cards to put in order, so every run brings some. */
async function devKnowsWater(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const data = await import('/src/data/index.ts')
    const syllabus = await import('/src/content/syllabus/index.ts')
    const dev = window.__numeriaDev
    if (!dev) throw new Error('window.__numeriaDev missing: run the dev server for seeded journeys')
    const child = (await dev.db.children.toArray()).find((c) => !c.deletedAt)
    if (!child) throw new Error('no child on this device')
    const topic = syllabus.CIENCIAS_SYLLABUS.blocks.flatMap((b) => b.topics).find((x) => x.id === 'cie-agua')!
    const rows = topic.skills.map((skill) => ({
      skill, box: (skill === 'cie:agua:orden' ? 1 : 2) as 1 | 2, attempts: 5, correct: 5, streak: 3, avgMs: null, lastSeenAt: null, dueAt: null, updatedAt: new Date().toISOString(),
    }))
    await data.saveMastery(child.id, rows)
  })
}

interface GamesSeen { answered: number; wrongKinds: Set<string>; kinds: Set<string>; sessions: number }

/** Plays «Juegos» like a child: answers each question as best it can (the order and label ones by tapping in the order the cards
    and words are shown, which is almost always a mistake), and after each answer the forward button («Siguiente →», or «Ver mi
    resultado» at the end) must be reachable. Stops when `stopWhen` says so; with `again`, a finished run is started anew. */
async function playGames(page: Page, stopWhen: (seen: GamesSeen) => boolean, again = false): Promise<GamesSeen> {
  const seen: GamesSeen = { answered: 0, wrongKinds: new Set(), kinds: new Set(), sessions: 1 }
  for (let step = 0; step < 400 && !stopWhen(seen); step++) {
    const back = page.getByRole('button', { name: 'Volver al tema' })
    if (await back.isVisible().catch(() => false)) {
      if (!again) break
      seen.sessions++
      await page.goto('/play/ciencias/cie-agua/juegos')
      await tapReachable(page, page.getByRole('button', { name: '¡Empezar!' }), '«¡Empezar!»')
      continue
    }
    const view = page.locator('section[data-kind]').first()
    if (!(await view.isVisible().catch(() => false))) { await settle(page, 300); continue }
    const kind = (await view.getAttribute('data-kind')) ?? ''
    seen.kinds.add(kind)
    const status = (await view.getAttribute('data-status')) ?? 'idle'
    if (status !== 'idle') {
      if (status === 'wrong') seen.wrongKinds.add(kind)
      await tapReachable(page, page.getByRole('button', { name: /Siguiente|Ver mi resultado/ }).last(), `botón para seguir tras ${status === 'wrong' ? 'fallar' : 'acertar'} (${kind})`)
      seen.answered++
      await settle(page, 300)
      continue
    }
    const check = page.getByRole('button', { name: /Comprobar/ }).last()
    if (kind === 'sci-order') {
      const cards = view.getByRole('group', { name: 'Tarjetas' }).getByRole('button')
      for (let i = 0, n = await cards.count(); i < n; i++) await tapReachable(page, cards.nth(i), `tarjeta ${i + 1}`)
    } else if (kind === 'sci-label') {
      const words = view.getByRole('group', { name: 'Palabras' }).getByRole('button')
      const holes = view.locator('button[aria-label^="Hueco"]')
      const n = await holes.count()
      const typed = !(await view.getByRole('group', { name: 'Palabras' }).isVisible().catch(() => false))
      for (let i = 0; i < n; i++) {
        // On a short tablet the drawing with the gaps and the keyboard are side by side: no swiping back up to the next gap.
        await tapReachable(page, holes.nth(i), `hueco ${i + 1}`)
        if (typed) await typeLetters(page, view.getByRole('textbox', { name: /^Escribe el nombre del hueco/ }), 'ab')
        else await tapReachable(page, words.first(), 'palabra')
      }
    } else if (kind === 'sci-match') {
      const left = view.getByRole('group', { name: 'Izquierda' }).getByRole('button')
      const right = view.getByRole('group', { name: 'Derecha' }).getByRole('button')
      for (let i = 0, n = await left.count(); i < n; i++) {
        await tapReachable(page, left.nth(i), `izquierda ${i + 1}`)
        await tapReachable(page, right.nth(i), `derecha ${i + 1}`)
      }
    } else if (await view.getByRole('textbox').isVisible().catch(() => false)) {
      await typeLetters(page, view.getByRole('textbox'), 'ab')
    } else {
      const options: Locator = view.locator('[role="group"] button').first()
      await tapReachable(page, options, 'primera opción')
    }
    await tapReachable(page, check, '«Comprobar»')
    await settle(page, 300)
  }
  return seen
}

for (const viewport of VIEWPORTS) {
  test.describe(`Ciencias · ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport, hasTouch: true })
    test.beforeEach(({}, testInfo) => { test.skip(testInfo.project.name !== 'ipad', 'el viewport lo fija el propio test') })

    test('el adulto la encuentra encendida, la niña ve el cuento, juega y los pasos quedan hechos tras recargar', async ({ page }) => {
      await coarsePointer(page)
      await adultFindsScienceOn(page)
      await devSettings(page, { voice: false, storyVoice: false })

      // The child's home: the picker has Ciencias; «Hoy» offers the story.
      await page.goto('/play')
      await expect(page.getByRole('heading', { name: /¡Hola, Lía!/ })).toBeVisible()
      await tapReachable(page, page.getByRole('navigation', { name: 'Asignaturas' }).getByRole('button', { name: /Ciencias/ }), 'selector «Ciencias»')
      await expect(page.locator('[aria-current="page"]')).toContainText('Ciencias')
      await expect(page.getByRole('button', { name: /Mi aventura/ })).toHaveCount(0)
      const today = page.getByRole('button', { name: /Ahora, Ciencias/ })
      await expect(today).toContainText('El cuento')
      await expect(page.getByRole('button', { name: 'Mis temas' })).toBeVisible()
      await expect(page.getByRole('button', { name: /^Repasar/ })).toHaveCount(0)
      await tapReachable(page, today, '«Hoy» de Ciencias')
      await expect(page).toHaveURL(/\/play\/ciencias\/cie-agua\/cuento$/)

      // The whole story, tapping, with its two predictions.
      expect(await playStory(page, /\/play\/ciencias\/cie-agua$/)).toBe(2)

      // The topic: the story is done, the games and «Cuéntalo» are open, and the exam is always open.
      const step = (name: string) => page.locator(`[data-step="${name}"]`)
      await expect(step('cuento')).toHaveAttribute('data-state', 'hecho')
      await expect(step('juegos')).toHaveAttribute('data-state', 'abierto')
      await expect(step('contado')).toHaveAttribute('data-state', 'abierto')
      await expect(step('examen')).toBeEnabled()

      // «Cuéntalo»: the silent drawing and the big button can be reached; leaving without telling it marks nothing.
      await tapReachable(page, step('contado'), '«Cuéntalo»')
      await expect(page).toHaveURL(/\/play\/ciencias\/cie-agua\/cuentalo$/)
      await expect(page.getByText(/^Cuéntale a Luna el viaje de Gotita/)).toBeVisible()
      await tapReachable(page, page.getByRole('button', { name: 'Ya se lo he contado' }), '«Ya se lo he contado»', { click: false })
      await tapReachable(page, page.getByRole('button', { name: /Salir/ }), '«Salir» de Cuéntalo')
      await expect(page).toHaveURL(/\/play\/ciencias\/cie-agua$/)
      await expect(step('contado')).toHaveAttribute('data-state', 'abierto')

      // The games: two answers, then out before the end (so «Juegos» stays open).
      await tapReachable(page, step('juegos'), '«Juegos»')
      await expect(page).toHaveURL(/\/play\/ciencias\/cie-agua\/juegos$/)
      await tapReachable(page, page.getByRole('button', { name: '¡Empezar!' }), '«¡Empezar!»')
      const seen = await playGames(page, (s) => s.answered >= 2)
      expect(seen.answered).toBeGreaterThanOrEqual(2)

      // Out of the games: the pause menu, «Salir por hoy», back to the topic.
      await tapReachable(page, page.getByRole('button', { name: /Salir/ }).first(), '«Salir»')
      await tapReachable(page, page.getByRole('button', { name: 'Salir por hoy' }), '«Salir por hoy»')
      await expect(page).toHaveURL(/\/play\/ciencias\/cie-agua$/)

      // After a reload the shelf and the topic remember the story; «Hoy» goes on with the games.
      await page.goto('/play')
      await tapReachable(page, page.getByRole('navigation', { name: 'Asignaturas' }).getByRole('button', { name: /Ciencias/ }), 'selector «Ciencias»')
      await expect(page.getByRole('button', { name: /Ahora, Ciencias/ })).toContainText('Los juegos')
      await tapReachable(page, page.getByRole('button', { name: 'Mis temas' }), '«Mis temas»')
      await expect(page).toHaveURL(/\/play\/ciencias$/)
      await expect(page.getByRole('button', { name: /El ciclo del agua/ })).toContainText('1 de 4 pasos')
      await tapReachable(page, page.getByRole('button', { name: /El ciclo del agua/ }), 'tarjeta del tema')
      await expect(step('cuento')).toHaveAttribute('data-state', 'hecho')
      await expect(step('juegos')).toHaveAttribute('data-state', 'abierto')
      await expect(step('contado')).toHaveAttribute('data-state', 'abierto')
      await expect(step('examen')).toBeEnabled()

      // The atmosphere is on the shelf too, with nothing done, and its story opens with its drawing.
      await page.goto('/play/ciencias')
      const atm = page.getByRole('button', { name: /Las capas de la atmósfera/ })
      await expect(atm).toContainText('0 de 4 pasos')
      await tapReachable(page, atm, 'tarjeta de la atmósfera')
      await expect(page).toHaveURL(/\/play\/ciencias\/cie-atm$/)
      await tapReachable(page, step('cuento'), '«Cuento» de la atmósfera')
      await expect(page).toHaveURL(/\/play\/ciencias\/cie-atm\/cuento$/)
      await expect(page.getByRole('heading', { name: 'El ascensor del cielo' })).toBeVisible()
      await expect(page.getByRole('img', { name: 'Las capas de la atmósfera' })).toBeVisible()
      await expect(page.locator('[data-label-zone="troposfera"]')).toContainText('Troposfera')
    })

    test('tras fallar al poner nombres y al ordenar, los botones siguen al alcance', async ({ page }) => {
      test.setTimeout(480_000)
      await coarsePointer(page)
      await seedDemo(page)
      await devSettings(page, { subjects: ['math', 'science'], voice: false, storyVoice: false })
      await devFlag(page, 'cie:agua:cuento')
      await devKnowsWater(page)
      await page.goto('/play/ciencias/cie-agua/juegos')
      await tapReachable(page, page.getByRole('button', { name: '¡Empezar!' }), '«¡Empezar!»')
      // Sessions are drawn at random: runs are played, and started anew, until each of the two kinds has been failed.
      const seen = await playGames(page, (s) => s.wrongKinds.has('sci-order') && s.wrongKinds.has('sci-label'), true)
      expect({ wrong: [...seen.wrongKinds].sort(), seen: [...seen.kinds].sort(), sessions: seen.sessions }).toMatchObject({ wrong: expect.arrayContaining(['sci-order', 'sci-label']) })
    })

    test('jugar los juegos hasta el final los deja hechos', async ({ page }) => {
      test.setTimeout(480_000)
      await coarsePointer(page)
      await seedDemo(page)
      await devSettings(page, { subjects: ['math', 'science'], voice: false, storyVoice: false })
      await devFlag(page, 'cie:agua:cuento')
      await page.goto('/play/ciencias/cie-agua/juegos')
      await tapReachable(page, page.getByRole('button', { name: '¡Empezar!' }), '«¡Empezar!»')
      const seen = await playGames(page, () => false)
      expect(seen.answered).toBeGreaterThanOrEqual(5)
      await expect(page.getByRole('button', { name: 'Volver al tema' })).toBeVisible()
      await settle(page, 800)
      await page.goto('/play/ciencias/cie-agua')
      const step = (name: string) => page.locator(`[data-step="${name}"]`)
      await expect(step('juegos')).toHaveAttribute('data-state', 'hecho')
    })

    test('el examen entero con el dedo, también el «poner nombres» escrito, hasta la nota', async ({ page }) => {
      test.setTimeout(300_000)
      await coarsePointer(page)
      await seedDemo(page)
      await devSettings(page, { subjects: ['math', 'science'], voice: false, storyVoice: false })
      await devFlag(page, 'cie:agua:cuento')
      await devFlag(page, 'cie:agua:juegos')
      await page.goto('/play/ciencias/cie-agua/examen')
      let written = 0
      for (let q = 0; q < 10; q++) {
        await expect(page.getByText(new RegExp(`Pregunta ${q + 1} de 10`))).toBeVisible()
        const view = page.locator('section[data-kind]').first()
        const kind = (await view.getAttribute('data-kind')) ?? ''
        const check = view.getByRole('button', { name: /Comprobar/ }).last()
        // «No lo sé» in the window as the question opens, with no «Más abajo» (the question may not fit, it may).
        const dontKnow = page.getByRole('button', { name: 'No lo sé' })
        await settleRect(dontKnow)
        expect(await inWindow(dontKnow), `«No lo sé» a la vista al abrir la pregunta ${q + 1} (${kind})`).toBe(true)
        if (kind === 'sci-label' && !(await view.getByRole('group', { name: 'Palabras' }).isVisible().catch(() => false))) {
          // Written: the first gap, then ✓ on the keyboard moves to the next empty one, which stays in view with the keys.
          written++
          const holes = view.locator('button[aria-label^="Hueco"]')
          const n = await holes.count()
          await tapReachable(page, holes.first(), 'hueco 1')
          const pad = page.getByRole('group', { name: 'Teclado de letras' })
          for (let i = 0; i < n; i++) {
            await expect(view.getByRole('textbox', { name: `Escribe el nombre del hueco ${i + 1}` })).toBeVisible()
            await settleRect(holes.nth(i))
            expect(await inWindow(holes.nth(i)), `el hueco ${i + 1} a la vista con el teclado abierto`).toBe(true)
            for (const ch of 'nube') await tapReachable(page, pad.getByRole('button', { name: ch, exact: true }), `la letra «${ch}»`)
            await tapReachable(page, pad.getByRole('button', { name: 'Comprobar' }), '✓ del teclado')
          }
        } else {
          if (kind === 'sci-order') {
            const cards = view.getByRole('group', { name: 'Tarjetas' }).getByRole('button')
            for (let i = 0, n = await cards.count(); i < n; i++) await tapReachable(page, cards.nth(i), `tarjeta ${i + 1}`)
          } else if (kind === 'sci-label') {
            const holes = view.locator('button[aria-label^="Hueco"]')
            const words = view.getByRole('group', { name: 'Palabras' }).getByRole('button')
            for (let i = 0, n = await holes.count(); i < n; i++) {
              await tapReachable(page, holes.nth(i), `hueco ${i + 1}`)
              await tapReachable(page, words.first(), 'palabra')
            }
          } else if (kind === 'sci-match') {
            const left = view.getByRole('group', { name: 'Izquierda' }).getByRole('button')
            const right = view.getByRole('group', { name: 'Derecha' }).getByRole('button')
            for (let i = 0, n = await left.count(); i < n; i++) {
              await tapReachable(page, left.nth(i), `izquierda ${i + 1}`)
              await tapReachable(page, right.nth(i), `derecha ${i + 1}`)
            }
          } else if (await view.getByRole('textbox').isVisible().catch(() => false)) {
            await typeLetters(page, view.getByRole('textbox'), 'ab')
          } else {
            await tapReachable(page, view.locator('[role="group"] button').first(), 'primera opción')
          }
          await tapReachable(page, check, `«Comprobar» (${kind})`)
        }
        await tapReachable(page, page.getByRole('button', { name: q < 9 ? 'Siguiente' : 'Terminar' }), q < 9 ? '«Siguiente»' : '«Terminar»')
      }
      expect(written).toBeGreaterThanOrEqual(1)
      await expect(page.getByLabel(/^Nota: .* sobre 10$/)).toBeVisible()
      await tapReachable(page, page.getByRole('button', { name: 'Volver' }), '«Volver» tras la nota', { click: false })
    })

    test('en el examen, «No lo sé» se pulsa sin bajar en cada pregunta y lleva a la nota', async ({ page }) => {
      test.setTimeout(120_000)
      await coarsePointer(page)
      await seedDemo(page)
      await devSettings(page, { subjects: ['math', 'science'], voice: false, storyVoice: false })
      await devFlag(page, 'cie:agua:cuento')
      await devFlag(page, 'cie:agua:juegos')
      await page.goto('/play/ciencias/cie-agua/examen')
      for (let q = 0; q < 10; q++) {
        await expect(page.getByText(new RegExp(`Pregunta ${q + 1} de 10`))).toBeVisible()
        const dontKnow = page.getByRole('button', { name: 'No lo sé' })
        await settleRect(dontKnow)
        expect(await inWindow(dontKnow), `«No lo sé» a la vista en la pregunta ${q + 1}`).toBe(true)
        await tapReachableDown(page, dontKnow, `«No lo sé» (pregunta ${q + 1})`)
        await tapReachable(page, page.getByRole('button', { name: q < 9 ? 'Siguiente' : 'Terminar' }), q < 9 ? '«Siguiente»' : '«Terminar»')
      }
      await expect(page.getByLabel('Nota: 0 sobre 10')).toBeVisible()
    })

    test('sin hacer nada antes, el examen se abre desde el tema y «Otro examen» empieza otro con preguntas nuevas', async ({ page }) => {
      test.setTimeout(180_000)
      await coarsePointer(page)
      await seedDemo(page)
      await devSettings(page, { subjects: ['math', 'science'], voice: false, storyVoice: false })
      await page.goto('/play/ciencias/cie-atm')
      const exam = page.locator('[data-step="examen"]')
      await expect(exam).toBeEnabled()
      await expect(page.getByText(/saca 9 o más en dos exámenes/)).toBeVisible()
      await tapReachable(page, exam, '«Examen»')
      await expect(page).toHaveURL(/\/play\/ciencias\/cie-atm\/examen$/)
      const ids: string[][] = []
      for (let round = 0; round < 2; round++) {
        const seen: string[] = []
        for (let q = 0; q < 10; q++) {
          await expect(page.getByText(new RegExp(`Pregunta ${q + 1} de 10`))).toBeVisible()
          seen.push((await page.locator('section[data-kind]').first().textContent()) ?? '')
          await tapReachableDown(page, page.getByRole('button', { name: 'No lo sé' }), `«No lo sé» (pregunta ${q + 1})`)
          await tapReachable(page, page.getByRole('button', { name: q < 9 ? 'Siguiente' : 'Terminar' }), q < 9 ? '«Siguiente»' : '«Terminar»')
        }
        ids.push(seen)
        await expect(page.getByLabel('Nota: 0 sobre 10')).toBeVisible()
        await expect(page.getByText(/saca 9 o más en dos exámenes/)).toBeVisible()
        if (round === 0) await tapReachable(page, page.getByRole('button', { name: 'Otro examen' }), '«Otro examen»')
      }
      // Most questions of the second exam are new (the bank gives other ones).
      expect(ids[1].filter((t) => ids[0].includes(t)).length).toBeLessThanOrEqual(3)
      await tapReachable(page, page.getByRole('button', { name: 'Volver' }), '«Volver»')
      await expect(page.locator('[data-step="examen"]')).toContainText('Hecho · otro examen')
    })
  })
}
