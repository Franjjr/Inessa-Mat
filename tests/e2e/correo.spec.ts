import { test, expect } from '@playwright/test'
import { createChildThroughOnboarding } from './helpers'

test('2.º · clases propias, dos soluciones y talleres bajo control de la familia', async ({ page }) => {
  await createChildThroughOnboarding(page, 'Ana', 2)
  const click = (name: string) => page.getByRole('button', { name, exact: true }).first().click()
  const mail = () => page.getByRole('button', { name: /Correo del bosque/ }).click()
  await mail()
  await expect(page.getByRole('button', { name: 'Historia' })).toHaveCount(0)
  await page.getByText('Clases de Matemáticas · 2.º').click()
  await page.locator('details details summary').first().click()
  await page.getByRole('button', { name: /Contar de 2 en 2/ }).click()
  await click('¡Empezar la clase!')
  await click('Salir de la lección')
  await expect(page).toHaveURL(/play\/correo$/)
  await click('Rana')
  await click('Inventar un problema ›')
  await click('Guardar mi idea')
  await click('Comprobar')
  await expect(page.getByText(/Cambiar solo el orden/)).toBeVisible()
  await click('Añadir · Al empezar')
  await click('Quitar · Me dan')
  await click('Comprobar')
  await expect(page.getByText(/4 \+ 2 = 6 y 5 \+ 1 = 6/)).toBeVisible()
  await page.goto('/adult')
  for (const action of ['Seguir', 'Confirmar']) {
    for (const d of '4812') await click(d)
    await click(action)
  }
  await click('Ver informe')
  const r = page.getByRole('region', { name: 'Correo del bosque' })
  const toggle = r.getByRole('switch', { name: 'Taller de Lengua' })
  await toggle.click()
  await expect(toggle).toBeChecked()
  await r.getByRole('combobox').selectOption('prob-sumar')
  await expect(r.getByRole('combobox')).toHaveValue('prob-sumar')
  await page.goto('/play')
  await expect(page.getByText('Problemas de juntar', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: /Lengua Taller/ }).click()
  await page.getByRole('button', { name: /El tren de las sílabas/ }).click()
  for (const step of ['Siguiente pareja', 'Entregar carta']) {
    const prompt = await page.locator('h2').innerText()
    await click(prompt === 'sol' ? '1 sílaba' : '2 sílabas')
    await click(step)
  }
  await expect(page.getByText('¡Carta entregada!')).toBeVisible()
  await page.reload()
  await click('Lengua')
  await expect(page.getByRole('button', { name: /✓ El tren/ })).toBeVisible()
})

for (const grade of [1, 3, 4, 5, 6])
  test(grade + '.º · abre su propia carta de Ciencias', async ({ page }) => {
    await createChildThroughOnboarding(page, 'Eva', grade)
    await page.getByRole('button', { name: /Correo del bosque/ }).click()
    await page.getByRole('button', { name: 'Ciencias', exact: true }).click()
    await page.getByRole('button', { name: /Para ti/ }).click()
    await expect(page.getByText(/Pareja 1 de 2/)).toContainText(
      [
        '',
        'Los cinco sentidos',
        '',
        'Viaje de una gota',
        'La cadena del bosque',
        'El laboratorio',
        'Una célula vegetal',
      ][grade],
    )
    await page.getByRole('button', { name: 'Una pista' }).click()
    await expect(page.getByRole('status').filter({ hasText: /./ }).first()).toBeVisible()
  })
