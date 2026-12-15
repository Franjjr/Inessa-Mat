/* Journey X: el primer «¡Te toca!» de una lección («¡Me llevo una!», una suma en columna) en una tablet baja (1000 × 490)
   con el dedo (puntero «coarse» emulado por CDP: se contesta con el teclado de números). Al abrir el ejercicio, la suma,
   «Comprobar» y «No lo sé» están a la vista y nada los tapa: antes, el teclado de números se traía a la vista con
   scrollIntoView, que también desplazaba el tablero de la lección, y la suma, «Comprobar» y «No lo sé» quedaban ocultos
   por encima (solo se veía el teclado). Y «Siguiente» antes de contestar no es un botón mudo: dice qué falta. Nunca se
   pulsa con el scroll de Playwright. El audio no suena. */
import { expect, test, type Page } from '@playwright/test'

test.use({ viewport: { width: 1000, height: 490 }, hasTouch: true })

async function openLesson(page: Page, world: string, node: string): Promise<void> {
  await page.goto('/kids')
  await page.waitForFunction(() => !!(window as any).__numeriaDev, null, { timeout: 60_000 })
  await page.evaluate(async () => { await (window as any).__numeriaDev.seed() })
  await page.evaluate(async (w) => {
    const data = await import(/* @vite-ignore */ '/src/data/index.ts')
    const content = await import(/* @vite-ignore */ '/src/content/index.ts')
    const dev = (window as any).__numeriaDev
    const child = (await dev.db.children.toArray()).find((c: { deletedAt?: unknown }) => !c.deletedAt)
    await data.updateProgress(child.id, (p: unknown) => content.unlockThroughWorld(p, w))
    await data.updateChild(child.id, { settings: { ...child.settings, voice: false, storyVoice: false } })
  }, world)
  await page.goto(`/play/w/${world}/${node}`)
}

test('lección a 1000 × 490 con el teclado de números: la suma, «Comprobar» y «No lo sé» a la vista; «Siguiente» dice qué falta', async ({ page }) => {
  test.setTimeout(120_000)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'pointer', value: 'coarse' }, { name: 'any-pointer', value: 'coarse' }, { name: 'hover', value: 'none' }, { name: 'any-hover', value: 'none' }],
  })
  await openLesson(page, 'w2', 'lesson-carry')
  const column = page.locator('section[aria-label="Operación en columna"]')
  const next = page.getByRole('button', { name: 'Siguiente ›' })
  for (let i = 0; i < 30 && !(await column.isVisible().catch(() => false)); i++) {
    if (await next.isEnabled().catch(() => false)) await next.dispatchEvent('click')
    await page.waitForTimeout(400)
  }
  await expect(column).toBeVisible()
  await page.waitForTimeout(1200)

  // In the window and not covered (the centre of each one hits it), without any scroll by the test.
  const seen = await page.evaluate(() => {
    const check = (el: Element | null | undefined) => {
      if (!el) return 'missing'
      const r = el.getBoundingClientRect()
      if (r.top < 0 || r.bottom > window.innerHeight || r.width === 0) return `out ${Math.round(r.top)}-${Math.round(r.bottom)}`
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      return hit && el.contains(hit) ? 'ok' : 'covered'
    }
    const button = (text: string) => [...document.querySelectorAll('button')].find((b) => (b.textContent ?? '').includes(text))
    return {
      comprobar: check(button('Comprobar')),
      noLoSe: check(button('No lo sé')),
      suma: check(document.querySelector('section[aria-label="Operación en columna"] [aria-label^="unidades de "]')),
    }
  })
  expect(seen).toEqual({ comprobar: 'ok', noLoSe: 'ok', suma: 'ok' })

  // «Siguiente» before answering says what is missing (it is aria-disabled, never a silent dead button).
  expect(await next.isEnabled()).toBe(false)
  await next.dispatchEvent('click')
  await expect(page.getByText(/Primero haz el ejercicio de arriba/)).toBeVisible()
})
