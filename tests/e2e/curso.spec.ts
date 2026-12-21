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
    const newClues: Record<string, string> = {
      vista: 'Forma de una nube',
      mano: 'Sujetar un lápiz',
      bebé: 'Acaba de nacer',
    }
    if (newClues[clue]) {
      await page.getByRole('button', { name: newClues[clue], exact: true }).click()
      return
    }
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

test('4.º · diferencia entre estrategia y cálculo y vuelve al paso que necesitó ayuda', async ({ page }) => {
  await createChildThroughOnboarding(page, 'Ana', 4)
  const click = (name: RegExp | string) =>
    page
      .getByRole('button', { name, exact: typeof name === 'string' })
      .first()
      .click()
  await click(/Mi temario/)
  await click(/Leer y descubrir/)
  const clue = await page
    .locator('p')
    .filter({ hasText: /Recibe \d+ / })
    .first()
    .innerText()
  const amounts = clue.match(/\d+/g)!.map(Number).slice(-2)
  await click(String(amounts[0]))
  await click(/Seguir/)
  await click('Sumar otra vez lo recibido')
  await expect(page.getByText(/Deshaz lo que llegó/)).toBeVisible()
  await click('Quitar del total lo que llega')
  await click(/Seguir/)
  await click(/^Recibe /)
  await click(/Seguir/)
  await page.getByLabel('Tu resultado').fill(String(amounts[1] - amounts[0]))
  await click('Comprobar')
  await click(/Terminar lectura/)
  await expect(page.getByText('¡Lectura completada!')).toBeVisible()
  await page.reload()
  await click(/Leer y descubrir/)
  const retry = await page
    .locator('p')
    .filter({ hasText: /Recibe \d+ / })
    .first()
    .innerText()
  await click(retry.match(/\d+/g)!.slice(-2)[0])
  await click(/Seguir/)
  await expect(page.getByText(/Dibuja lo que ocurre/)).toBeVisible()
})

test('2.º · cambia la tarea al repetir y permite volver a la ayuda', async ({ page }) => {
  await createChildThroughOnboarding(page, 'Ana', 2)
  const click = (name: RegExp | string) =>
    page
      .getByRole('button', { name, exact: typeof name === 'string' })
      .first()
      .click()
  await click(/Mi temario/)
  for (let round = 0; round <= 3; round++) {
    await click(/Contar y avanzar/)
    await click(/Ahora yo/)
    for (const next of [/Siguiente reto/, /Terminar tema/]) {
      const nums = (await page.locator('strong').innerText()).match(/\d+/g)!.map(Number)
      const answer = nums[0] + nums[1]
      if (round === 1) {
        const cut = await page.getByText(/¿El resultado es mayor/).innerText()
        await click(answer > Number(cut.match(/\d+/)![0]) ? 'Mayor' : 'Menor')
      } else if (round === 2) {
        const cut = await page.getByText(/¿Encaja esta respuesta/).innerText()
        await click(answer === Number(cut.match(/\d+/)![0]) ? 'Sí' : 'No')
      } else if (round === 3) {
        await expect(page.getByText(/Forma la respuesta/)).toBeVisible()
        await click('Usar una pista')
      }
      await page.getByLabel('Tu respuesta').fill(String(answer))
      await click('Comprobar')
      await click(next)
    }
    await click(/Ver mi temario/)
  }
  await expect(page.getByRole('button', { name: /Contar y avanzar/ })).toContainText('Volver con calma')
})
