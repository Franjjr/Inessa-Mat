/* «Exámenes del cole» de principio a fin, con una pantalla táctil: el adulto apunta en su zona un examen de las tablas del 6
   y del 7 y otro de Lengua con los temas nuevos (asignatura, día y temas con casillas), la niña ve los dos avisos arriba en
   su inicio, pulsa el de las tablas, abre «Examen de prueba»,
   contesta las 20 multiplicaciones con el teclado de números (una con «No lo sé»), ve su nota, el fallo con su respuesta
   correcta y pulsa «Otro examen», que empieza otro. Corre a 1000 × 490 (una tablet baja) y a 1280 × 800 con el puntero
   «coarse» emulado: los botones de la niña se pulsan tras comprobar con tapReachable que se alcanzan (en la ventana, o con
   «⬇ Más abajo»), nunca con el scroll de Playwright; «Volver» está a la vista en cada pregunta. La zona del adulto usa clics
   normales. El audio no suena: la voz está apagada y nunca se pulsa «Escuchar». */
import { expect, test, type Page } from '@playwright/test'
import { devSettings, seedDemo, settle } from './helpers'
import { inWindow, tapReachable } from './ingles-driver'

const VIEWPORTS = [{ width: 1000, height: 490 }, { width: 1280, height: 800 }]

async function coarsePointer(page: Page): Promise<void> {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'pointer', value: 'coarse' }, { name: 'any-pointer', value: 'coarse' },
      { name: 'hover', value: 'none' }, { name: 'any-hover', value: 'none' },
    ],
  })
}

const inDays = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** The adult area: the PIN, then «Exámenes del cole» in the report of the demo child, through the real screens. */
async function adultAddsTablesExam(page: Page): Promise<void> {
  await seedDemo(page, '/adult')
  await expect(page.getByRole('heading', { name: 'Crea tu PIN' })).toBeVisible()
  const pad = page.getByRole('group', { name: 'Teclado numérico' })
  const digits = async (value: string) => { for (const d of value) await pad.getByRole('button', { name: d, exact: true }).click() }
  await digits('4812')
  await page.getByRole('button', { name: 'Seguir' }).click()
  await digits('4812')
  await page.getByRole('button', { name: 'Confirmar' }).click()
  await page.getByRole('button', { name: 'Ver informe' }).first().click()
  await expect(page).toHaveURL(/\/adult\/child\//)
  const add = page.getByRole('button', { name: 'Añadir un examen' })
  await add.scrollIntoViewIfNeeded()
  await add.click()
  await page.getByRole('radio', { name: 'Matemáticas' }).click()
  await page.getByLabel('Día del examen').fill(inDays(5))
  await page.getByRole('checkbox', { name: 'Tabla del 6' }).check()
  await page.getByRole('checkbox', { name: 'Tabla del 7' }).check()
  await page.getByRole('button', { name: 'Guardar el examen' }).click()
  const list = page.getByRole('list', { name: 'Exámenes apuntados' })
  await expect(list).toContainText('Tabla del 6, Tabla del 7')
  await expect(list).toContainText('quedan 5 días')

  // The day after, the Lengua exam with the new topics (prefijos y sufijos, clases de sustantivo, concordancia, z y c).
  await page.getByRole('button', { name: 'Añadir un examen' }).click()
  await page.getByRole('radio', { name: 'Lengua' }).click()
  await page.getByLabel('Día del examen').fill(inDays(6))
  for (const name of [/^Prefijos y sufijos$/, /^Clases de sustantivos/, /^Concordancia/, /^z y c/, /^c y qu/, /Punto, coma/]) {
    await page.getByRole('checkbox', { name }).check()
  }
  await page.getByRole('button', { name: 'Guardar el examen' }).click()
  await expect(list.getByRole('listitem')).toHaveCount(2)
  await expect(list).toContainText('Prefijos y sufijos')
}

/** One exam de prueba of 20 multiplications: the first with «No lo sé», the others right with the number keypad. */
async function playTablesExam(page: Page): Promise<void> {
  for (let q = 0; q < 20; q++) {
    await expect(page.getByText(new RegExp(`Pregunta ${q + 1} de 20`))).toBeVisible()
    // «Volver» and «No lo sé» in view as the question opens.
    expect(await inWindow(page.getByRole('button', { name: 'Volver' })), `«Volver» a la vista (pregunta ${q + 1})`).toBe(true)
    expect(await inWindow(page.getByRole('button', { name: 'No lo sé' })), `«No lo sé» a la vista (pregunta ${q + 1})`).toBe(true)
    if (q === 0) {
      await tapReachable(page, page.getByRole('button', { name: 'No lo sé' }), '«No lo sé»')
    } else {
      const box = page.getByRole('textbox', { name: /Producto de \d+ por \d+/ })
      const label = (await box.getAttribute('aria-label')) ?? ''
      const [, a, b] = /Producto de (\d+) por (\d+)/.exec(label)!
      const keypad = page.getByRole('group', { name: 'Teclado de números' })
      for (const ch of String(Number(a) * Number(b))) await tapReachable(page, keypad.getByRole('button', { name: ch, exact: true }), `el dígito ${ch}`)
      await tapReachable(page, page.getByRole('button', { name: /Comprobar/ }), '«Comprobar»')
    }
    await tapReachable(page, page.getByRole('button', { name: q < 19 ? 'Siguiente' : 'Terminar' }), q < 19 ? '«Siguiente»' : '«Terminar»')
  }
}

for (const viewport of VIEWPORTS) {
  test.describe(`Exámenes del cole · ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport, hasTouch: true })

    test('el adulto apunta el examen, la niña lo prepara desde el inicio, hace un examen de prueba entero y pulsa «Otro examen»', async ({ page }) => {
      test.setTimeout(240_000)
      await coarsePointer(page)
      await adultAddsTablesExam(page)
      await devSettings(page, { voice: false, storyVoice: false, inputPreference: 'keypad' })

      // The child's home: the notice on top, in the window without scrolling.
      await page.goto('/play')
      const notice = page.getByRole('button', { name: /Examen de Matemáticas el \S+ · quedan 5 días\s*Preparar ›/ })
      await notice.waitFor()
      expect(await inWindow(notice), 'el aviso del examen a la vista al abrir el inicio').toBe(true)
      // The Lengua exam of the next day is on the home too, also in view.
      const lengua = page.getByRole('button', { name: /Examen de Lengua el \S+ · quedan 6 días\s*Preparar ›/ })
      expect(await inWindow(lengua), 'el aviso del examen de Lengua a la vista').toBe(true)
      await tapReachable(page, notice, 'el aviso del examen')
      await expect(page).toHaveURL(/\/play\/examen\/[^/]+$/)
      await expect(page.getByText(/quedan 5 días/)).toBeVisible()
      await expect(page.getByRole('list', { name: 'Temas del examen' }).getByRole('button', { name: 'Practicar' })).toHaveCount(2)

      await tapReachable(page, page.getByRole('button', { name: /Examen de prueba/ }), '«Examen de prueba»')
      await expect(page).toHaveURL(/\/prueba$/)
      await playTablesExam(page)

      await expect(page.getByLabel('Nota: 9,5 sobre 10')).toBeVisible()
      const fails = page.getByRole('list', { name: 'Fallos' }).getByRole('listitem')
      await expect(fails).toHaveCount(1)
      await expect(fails.first()).toContainText(/¿Cuánto es \d+ × \d+\? Es \d+ × \d+ = \d+\./)
      await expect(page.getByText(/¡Primer sobresaliente!/)).toBeVisible()

      await tapReachable(page, page.getByRole('button', { name: 'Otro examen' }), '«Otro examen»')
      await expect(page.getByText(/Pregunta 1 de 20/)).toBeVisible()
      expect(await inWindow(page.getByRole('button', { name: 'Volver' }))).toBe(true)
      await tapReachable(page, page.getByRole('button', { name: 'Volver' }), '«Volver»')
      await expect(page).toHaveURL(/\/play\/examen\/[^/]+$/)
      await settle(page, 200)
    })
  })
}
