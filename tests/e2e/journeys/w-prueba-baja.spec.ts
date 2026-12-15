/* Journey W: la prueba inicial de Matemáticas en una tablet baja (1000 × 490), con el dedo (puntero «coarse» emulado por
   CDP). Las 20 preguntas con «No lo sé»: al abrir cada pregunta, «No lo sé» está en la ventana (arriba, junto al número
   de la pregunta) o, si el teclado de números ha subido la página para verse, «Subir» lo trae; y tras contestar,
   «Siguiente» / «Terminar» está en la ventana sin bajar (antes, en 15 de 20 preguntas quedaba bajo la ventana). Nunca se
   pulsa con el scroll de Playwright: se comprueba la posición y se pulsa con dispatchEvent. El audio no suena. */
import { expect, test, type Page } from '@playwright/test'
import { devSettings, seedDemo, settle } from '../helpers'
import { inWindow, settleRect } from '../ingles-driver'

test.use({ viewport: { width: 1000, height: 490 }, hasTouch: true })

async function coarsePointer(page: Page): Promise<void> {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'pointer', value: 'coarse' }, { name: 'any-pointer', value: 'coarse' },
      { name: 'hover', value: 'none' }, { name: 'any-hover', value: 'none' },
    ],
  })
}

test('prueba inicial a 1000 × 490: «No lo sé» y «Siguiente» se alcanzan sin bajar en las 20 preguntas', async ({ page }) => {
  test.setTimeout(240_000)
  await coarsePointer(page)
  await seedDemo(page)
  await devSettings(page, { voice: false, storyVoice: false })
  await page.goto('/play/prueba')
  const problems: string[] = []
  for (let q = 0; q < 20; q++) {
    await expect(page.getByText(new RegExp(`· ${q + 1} de 20`))).toBeVisible()
    const dontKnow = page.getByRole('button', { name: 'No lo sé' })
    await settle(page, 500)
    await settleRect(dontKnow)
    if (!(await inWindow(dontKnow))) {
      // Only when the number keypad scrolled the page to show itself: then «Subir» is on screen and brings «No lo sé» back.
      const up = page.getByRole('button', { name: 'Subir' })
      if (await up.isVisible().catch(() => false)) {
        await up.dispatchEvent('click')
        await settleRect(dontKnow)
      }
      if (!(await inWindow(dontKnow))) problems.push(`pregunta ${q + 1}: «No lo sé» fuera de la ventana`)
    }
    await dontKnow.dispatchEvent('click')
    const next = page.getByRole('button', { name: q < 19 ? 'Siguiente' : 'Terminar' })
    await next.waitFor()
    await settle(page, 200)
    await settleRect(next)
    if (!(await inWindow(next))) problems.push(`pregunta ${q + 1}: «${q < 19 ? 'Siguiente' : 'Terminar'}» fuera de la ventana`)
    await next.dispatchEvent('click')
  }
  expect(problems).toEqual([])
  await expect(page.getByText(/¡Gracias, /)).toBeVisible()
})
