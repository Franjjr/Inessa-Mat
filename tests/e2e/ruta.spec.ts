import { expect, test } from '@playwright/test'
import { createChildThroughOnboarding } from './helpers'

test('2.º · corrige el orden, completa tres paradas y repara el error de Rana', async ({ page }) => {
  await createChildThroughOnboarding(page, 'Ana', 2)
  const tap = (name: string) => page.getByRole('button', { name, exact: true }).click()
  const enter = () => page.getByRole('button', { name: /Ruta de pistas/ }).click()
  await page.getByRole('button', { name: /Correo del bosque/ }).click()
  await tap('Ciencias')
  await tap('Rana')
  await enter()
  const first = ['Semilla de judía', 'Asoma la raíz', 'Sale el tallo', 'Se abren las primeras hojas']
  const sequence = page.getByRole('group', { name: 'Tu secuencia' })
  for (const name of [first[0], first[2], first[1], first[3]]) await tap(name)
  await tap('Comprobar')
  await expect(page.getByText(/Hasta aquí vas bien/)).toBeVisible()
  await expect(sequence).toContainText(first[0])
  for (const name of first.slice(1)) await tap(name)
  await tap('Comprobar')
  await tap('Por los pétalos')
  await expect(page.getByText(/Vuelve a elegir/)).toBeVisible()
  await tap('Por las raíces')
  await tap('Otra carta')
  for (const [a, b, c, d, answer] of [
    ['Huevo de rana', 'Renacuajo sin patas', 'Renacuajo con patas', 'Rana adulta', 'La cola'],
    ['Cubo de hielo', 'Hielo medio derretido', 'Charco de agua', 'Suelo seco', 'Al aire como vapor'],
  ]) {
    await enter()
    for (const name of [a, b, c, d]) await tap(name)
    await tap('Comprobar')
    await tap(answer)
    await tap('Otra carta')
  }
  await enter()
  await expect(page.getByText(/Rana intercambió/)).toBeVisible()
  const chips = sequence.getByRole('button')
  const mismatched = (await chips.allTextContents()).filter((value, i) => value !== first[i])
  expect(mismatched).toHaveLength(2)
  for (const x of mismatched) await tap(x)
  await expect(chips).toHaveText(first)
  await tap('Comprobar')
  await tap('Por las raíces')
  await expect(page.getByText('¡Carta entregada!')).toBeVisible()
  await page.goto('/adult')
  for (const action of ['Seguir', 'Confirmar']) {
    for (const d of '4812') await tap(d)
    await tap(action)
  }
  await page.getByRole('button', { name: 'Ver informe' }).last().click()
  await page.getByText('Ruta de pistas · Últimos siete días').click()
  await expect(page.getByText(/Ordenar 3 de 4 · Razonar 3 de 4/)).toBeVisible()
})
