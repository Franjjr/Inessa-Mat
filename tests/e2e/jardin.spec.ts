import { test, expect } from '@playwright/test'
import { createChildThroughOnboarding } from './helpers'
test('2.º · guarda una parada al salir y hace crecer el jardín', async ({ page }) => {
  await createChildThroughOnboarding(page, 'Ana', 2)
  const click = (name: RegExp | string) =>
    page
      .getByRole('button', { name, exact: typeof name === 'string' })
      .first()
      .click()
  await click(/El jardín de Lumi/)
  await click('5 min')
  await page.getByLabel('Quiero explorar').selectOption('math')
  await click(/Empezar misión/)
  await click(/Ahora yo/)
  for (const next of [/Siguiente reto/, /Ir al taller/]) {
    await expect(page.getByText(next.source.startsWith('Siguiente') ? 'Reto 1 de 2' : 'Reto 2 de 2')).toBeVisible()
    if (next.source.startsWith('Siguiente')) {
      await click('Una pista')
      await click('Ver la solución')
      await click(/Guardar y salir/)
      await page.reload()
      await click(/Continuar en la parada/)
      await expect(page.getByText('Reto 1 de 2')).toBeVisible()
    }
    const numbers = (await page.locator('strong').innerText()).match(/\d+/g)!.map(Number)
    await page.getByLabel('Tu respuesta').fill(String(numbers[0] + numbers[1]))
    await click('Comprobar')
    await click(next)
  }
  await expect(page.getByText('El vivero')).toBeVisible()
  await click(/Guardar y salir/)
  await page.reload()
  await click(/Continuar en la parada/)
  await click('Una pista')
  const [start, target] = (
    await page
      .locator('p')
      .filter({ hasText: /Ya hay .* flores/ })
      .innerText()
  )
    .match(/\d+/g)!
    .map(Number)
  for (let i = 1; i <= target - start; i++) await click('Hueco ' + i)
  await click('Comprobar jardín')
  await click(/Recoger semilla/)
  await expect(page.getByText('¡Ha florecido el jardín!')).toBeVisible()
  await page.reload()
  await expect(page.getByText('La puerta redonda', { exact: true })).toBeVisible()
  await expect(page.getByText(/Mi casita · 1 flor/)).toBeVisible()
  await page.goto('/adult')
  for (const action of ['Seguir', 'Confirmar']) {
    for (const d of '4812') await click(d)
    await click(action)
  }
  await click('Ver informe')
  const r = page.getByRole('region', { name: 'Correo del bosque' })
  await r.getByText(/Semana, libros/).click()
  await expect(r.getByText(/sin ayuda 0 de 1 práctica/)).toBeVisible()
  await expect(r.getByText(/En 1 usó una pista/)).toBeVisible()
})

test('4.º · del plan de Ciencias al laboratorio y lectura accesible', async ({ page }) => {
  await createChildThroughOnboarding(page, 'Ana', 4)
  const click = (name: RegExp | string) =>
    page
      .getByRole('button', { name, exact: typeof name === 'string' })
      .first()
      .click()
  await page.goto('/adult')
  for (const action of ['Seguir', 'Confirmar']) {
    for (const d of '4812') await click(d)
    await click(action)
  }
  await click('Ver informe')
  const r = page.getByRole('region', { name: 'Correo del bosque' })
  await r.getByText(/Semana, libros/).click()
  await r.getByRole('button', { name: 'Ciencias', exact: true }).click()
  await r.getByText(/Leer una foto/).click()
  await r.getByRole('textbox', { name: 'Títulos del índice' }).fill('1. Magnetismo')
  await r.getByRole('button', { name: 'Magnetismo' }).click()
  const date = await page.evaluate(() => {
    const d = new Date()
    d.setDate(d.getDate() + 1)
    return (
      d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
    )
  })
  await r.getByLabel('Examen', { exact: true }).fill(date)
  await click('Guardar plan de Ciencias')
  await expect(r.getByText(/Guardado para las próximas/)).toBeVisible()
  await page.goto('/play/jardin')
  await page.getByText('Lectura y sonido').click()
  await page.getByLabel('Letra grande').check()
  await page.getByLabel('Menos distracciones').check()
  await page.reload()
  await page.getByText('Lectura y sonido').click()
  await expect(page.getByLabel('Letra grande')).toBeChecked()
  await click(/Preparar examen de Ciencias/)
  await expect(page.getByRole('heading', { name: 'Magnetismo' })).toBeVisible()
  await click(/Ahora yo/)
  for (let i = 1; i <= 2; i++) {
    await expect(page.getByText('Reto ' + i + ' de 2')).toBeVisible()
    const prompt = await page.locator('strong').innerText()
    await click(prompt === 'Polos distintos' ? 'se atraen' : 'no se aprecia fuerza magnética')
    await click(i === 1 ? /Siguiente reto/ : /Ir al taller/)
  }
  await click('Acercar imán')
  await click('El clip de hierro')
  await click(/Recoger semilla/)
  await expect(page.getByText('¡Ha florecido el jardín!')).toBeVisible()
})

test('3.º · los controles caben en móvil y cerrar resiste una recarga inmediata', async ({ page }) => {
  await createChildThroughOnboarding(page, 'Ana', 3)
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/play/jardin')
  const click = (name: RegExp) => page.getByRole('button', { name }).first().click()
  await page.getByText('Lectura y sonido').click()
  await page.getByLabel('Letra grande').check()
  await page.getByText('Lectura y sonido').click()
  const start = page.getByRole('button', { name: /Empezar misión/ })
  await expect(start).toBeInViewport({ ratio: 1 })
  await click(/Ver lo de abajo/)
  await expect(page.getByRole('button', { name: /Subir/ }).first()).toBeInViewport()
  await click(/Subir/)
  await start.click()
  await click(/Ahora yo/)
  await click(/Guardar y salir/)
  await click(/Cambiar misión/)
  await click(/Cerrar misión/)
  await page.reload()
  await expect(start).toBeVisible()
  await expect(page.getByText(/Continuar en la parada/)).toHaveCount(0)
})
