import { test, expect } from '@playwright/test'

test('mobile navigation and editing keep the page within the viewport', async ({ page }, testInfo) => {
  await page.goto('/')
  const editor = page.getByRole('textbox', { name: 'Contenido del documento' })
  await expect(editor).toBeVisible()
  if (testInfo.project.name === 'mobile') {
    await page.getByRole('button', { name: 'Mostrar documentos', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Nuevo documento', exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Nuevo documento', exact: true }).click()
    await page.getByRole('button', { name: /Notas de reunión Decisiones/ }).click()
    await expect(editor.locator('h1')).toHaveText('Notas de reunión')
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  expect(overflow).toBe(false)
  await page.screenshot({ path: testInfo.outputPath(`${testInfo.project.name}.png`), fullPage: true })
})
