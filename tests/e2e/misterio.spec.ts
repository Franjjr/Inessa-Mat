import { expect, test } from '@playwright/test'
import { scenes } from '../../src/world/misterio/scenes'
import { createChildThroughOnboarding, tapButton } from './helpers'

test('4.º · resuelve y repite en el mismo día con otros escenarios', async ({ page }) => {
  await createChildThroughOnboarding(page, 'Eva', 4)
  await tapButton(page, /Resolver el misterio/)
  const visited = new Set<string>()
  for (let i = 0; i < 6; i++) {
    await expect(page.getByText('¿Qué operación usarías?')).toBeVisible()
    const title = await page.locator('h1').innerText()
    const scene = scenes.find(s => title.includes(s.title))!
    expect(visited.has(scene.title)).toBe(false)
    visited.add(scene.title)
    const story = await page.locator('section p').first().innerText()
    const [a, b] = story.match(/\d+/g)!.map(Number)
    const op = [scene.join, scene.remove, scene.repeat].findIndex(template => template.replace(/\bA\b/g, String(a)).replace(/\bB\b/g, String(b)) === story)
    expect(op).toBeGreaterThanOrEqual(0)
    const ops = ['Sumar', 'Restar', 'Multiplicar']
    await tapButton(page, ops[(op + 1) % 3])
    await expect(page.getByRole('status').first()).toBeVisible()
    await tapButton(page, ops[op])
    await expect(page.getByText(/¿Por qué quieres/)).toBeVisible()
    const choices = page.locator('section button').filter({ hasNotText: /pista|Ayuda/ })
    await choices.first().click()
    if (await page.getByText(/¿Por qué quieres/).isVisible()) await choices.last().click()
    const result = [a + b, a - b, a * b][op]
    for (const d of String(result)) await page.getByRole('button', { name: d, exact: true }).click()
    await tapButton(page, 'Comprobar')
    await expect(page.getByText(`¡${result} ${scene.unit}!`)).toBeVisible()
    await tapButton(page, i % 3 === 2 ? 'Terminar' : 'Otro reto')
    if (i === 2) await tapButton(page, 'Otros tres retos')
  }
  await tapButton(page, 'Volver al inicio')
  await expect(page.getByText(/Misterio resuelto/)).toBeVisible()
  await page.reload()
  await expect(page.getByText(/Misterio resuelto/)).toBeVisible()
  await page.goto('/play/clase/prob-sumar-restar')
  await tapButton(page, /Empezar la clase/)
  await tapButton(page, /Siguiente/)
  await expect(page.getByText(/Los 34 son todos mis libros/)).toBeVisible()
  await page.reload()
  await tapButton(page, 'Seguir desde el paso 2')
  await expect(page.getByText(/Los 34 son todos mis libros/)).toBeVisible()
})
