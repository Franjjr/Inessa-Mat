import { test, expect } from '@playwright/test'
import { createChildThroughOnboarding } from './helpers'
test('6.º · practica, guarda y retoma el temario', async ({ page }) => {
  await createChildThroughOnboarding(page, 'Ana', 6)
  const button = (name: RegExp) => page.getByRole('button', { name }).first()
  await button(/Hoy aprendemos/).click()
  await expect(page.getByText('Mira el ejemplo')).toBeVisible()
  await button(/Ahora yo/).click()
  for (const next of [/Siguiente reto/, /Terminar tema/]) {
    const text = await page.locator('strong').innerText()
    const numbers = text.match(/\d+/g)!.map(Number)
    await page.getByLabel('Tu respuesta').fill(String(numbers[0] + numbers[1]))
    await button(/Comprobar/).click()
    await button(next).click()
  }
  await button(/Ver mi temario/).click()
  await expect(page.getByText('1 de 36 temas')).toBeVisible()
  await button(/3.º trimestre/).click()
  await button(/Proyecto en familia/).click()
  await expect(button(/Guardar proyecto/)).toBeDisabled()
  for (const box of await page.getByRole('checkbox').all()) await box.check()
  await button(/Guardar proyecto/).click()
  await button(/Volver al inicio/).click()
  await button(/Mi temario/).click()
  await button(/3.º trimestre/).click()
  await expect(button(/✓ Proyecto/)).toBeVisible()
  await page.goto('/play/curso/history')
  await expect(page).toHaveURL(/\/play$/)
})

test('1.º · reconoce pistas de tres temas y las mezcla en el repaso', async ({ page }) => {
  await createChildThroughOnboarding(page, 'Ana', 1)
  await page
    .getByRole('button', { name: /Ciencias/ })
    .first()
    .click()
  await page.getByRole('button', { name: /Mi temario/ }).click()
  const pairs = [
    ['Color de una flor', 'vista'],
    ['Canto de un ave', 'oído'],
    ['Aroma de una rosa', 'olfato'],
    ['Superficie rugosa', 'tacto'],
    ['Sabor dulce', 'gusto'],
    ['Agarrar una pelota', 'mano'],
    ['Doblar el brazo', 'codo'],
    ['Doblar la pierna', 'rodilla'],
    ['Al nacer', 'bebé'],
    ['Cuando empieza Primaria', 'infancia'],
    ['Cuando es mayor de edad', 'edad adulta'],
  ]
  async function solve() {
    const clue = await page.locator('strong').innerText()
    const pair = pairs.find((x) => x.includes(clue))!
    await page.getByRole('button', { name: pair.find((x) => x !== clue)!, exact: true }).click()
  }
  for (const name of [/Observar con los sentidos/, /Mi cuerpo/, /Crecer/]) {
    await page.getByRole('button', { name }).click()
    await page.getByRole('button', { name: /Ahora yo/ }).click()
    await solve()
    await page.getByRole('button', { name: /Siguiente reto/ }).click()
    await solve()
    await page.getByRole('button', { name: /Terminar tema/ }).click()
    await page.getByRole('button', { name: /Ver mi temario/ }).click()
  }
  await page.getByRole('button', { name: /Mezclar tres/ }).click()
  for (let i = 1; i <= 3; i++) {
    await solve()
    await page.getByRole('button', { name: i === 3 ? /Terminar repaso/ : /Siguiente reto/ }).click()
  }
  await expect(page.getByText('¡Repaso terminado!')).toBeVisible()
})
