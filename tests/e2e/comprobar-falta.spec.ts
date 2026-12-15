/* «Comprobar» nunca es un botón muerto (un padre: su hija pulsó «Hay un error», escribió el resultado sin tocar la columna,
   y «Comprobar» estaba apagado sin decir por qué). En «Encuentra el error», en una tablet baja (1000 × 490) con el dedo y
   el puntero «coarse» emulado, por el arnés de pantallas de la sesión (src/activities/views/pantallas.gallery.tsx):
   - «Hay un error» y «Comprobar» sin columna: sale en la barra lo que falta (tocar la columna) y no se envía nada;
   - todavía no hay casilla para el resultado: se pide un paso cada vez;
   - al tocar la columna aparece la casilla; se escribe con el teclado de números y «Comprobar» envía.
   Cada botón se toca con el dedo (touchscreen) después de comprobar que se alcanza sin el scroll de Playwright. Playwright
   espera a que un botón no tenga aria-disabled antes de un click(): por eso el dedo, que toca aunque «Comprobar» espere.
   El audio no suena (la voz del arnés está apagada y nunca se pulsa «Escuchar»).
   Run: npx playwright test tests/e2e/comprobar-falta.spec.ts --project=ipad */
import { expect, test, type Locator, type Page } from '@playwright/test'
import { tapReachable } from './ingles-driver'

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

/** A finger on the element: first it must be in the window (or reachable with «⬇ Más abajo»), then a real tap. */
async function fingerTap(page: Page, loc: Locator, label: string): Promise<void> {
  await tapReachable(page, loc, label, { click: false })
  const box = (await loc.boundingBox())!
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
}

async function showHunt(page: Page): Promise<void> {
  await page.goto('/dev/gallery?only=pantallas&entry=Pantallas')
  await page.waitForFunction(() => !!window.__pantallas, undefined, { timeout: 30_000 })
  const cases = await page.evaluate(() => window.__pantallas!.cases)
  const id = cases.find((c) => c.startsWith('error-hunt__'))
  expect(id, 'el arnés tiene un «Encuentra el error»').toBeTruthy()
  await page.evaluate((caseId) => { window.scrollTo(0, 0); window.__pantallas!.show(caseId) }, id!)
  await page.waitForFunction((caseId) => document.querySelector(`[data-pantalla="${caseId}"] main`) !== null, id!)
  await page.waitForTimeout(600)
}

test('encuentra el error: «Comprobar» sin columna dice qué falta; con la columna sale la casilla y «Comprobar» envía', async ({ page }) => {
  await coarsePointer(page)
  await showHunt(page)
  const bar = page.getByRole('group', { name: 'Respuesta' })
  const check = bar.getByRole('button', { name: /Comprobar/ })
  const falta = page.locator('[data-falta]')

  await fingerTap(page, page.getByRole('button', { name: /Hay un error/ }), '«Hay un error»')
  // Step 2 of 3: the column. No box for the result yet, and «Comprobar» waits (soft, but it answers a tap).
  await expect(page.getByRole('textbox', { name: 'Resultado correcto' })).toHaveCount(0)
  await expect(check).toHaveAttribute('aria-disabled', 'true')
  await fingerTap(page, check, '«Comprobar» sin la columna')
  await expect(falta).toHaveText('Toca en la cuenta la columna donde está el error.')
  await expect(page.getByRole('button', { name: /Siguiente/ })).toHaveCount(0)
  await expect(check).toBeVisible()

  // Step 3: the column tapped, the box comes; the «falta» message is about the step now on screen.
  await fingerTap(page, page.getByRole('button', { name: /columna de las/ }).first(), 'una columna')
  const box = page.getByRole('textbox', { name: 'Resultado correcto' })
  await expect(box).toBeVisible()
  await fingerTap(page, check, '«Comprobar» sin el resultado')
  await expect(falta).toHaveText(/resultado/)

  // Written with the number keypad (the finger's way to type): the number counts and «Comprobar» sends it.
  const keypad = page.getByRole('group', { name: 'Teclado de números' })
  if (!(await keypad.isVisible().catch(() => false))) await fingerTap(page, page.getByRole('button', { name: 'Usar el teclado de números' }), '«123»')
  for (const d of '12') await fingerTap(page, keypad.getByRole('button', { name: d, exact: true }), `la cifra ${d}`)
  await expect(falta).toHaveCount(0)
  await expect(check).not.toHaveAttribute('aria-disabled', 'true')
  await fingerTap(page, check, '«Comprobar» con la respuesta')
  // Sent: the answer is graded (the session's frame shows the result) and the bar has no «Comprobar» any more.
  await expect(check).toHaveCount(0)
  await expect(falta).toHaveCount(0)
})
