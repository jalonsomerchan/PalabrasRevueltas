import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch()
try {
  const page = await browser.newPage({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
  })
  page.setDefaultTimeout(5000)
  await page.goto('http://127.0.0.1:4173')
  await page.getByLabel('Rankings y cuenta').tap()
  await page.getByText('Continuar con Google').waitFor()
  assert(await page.evaluate(() => document.body.scrollWidth === innerWidth))
  await page.getByLabel('Cerrar', { exact: true }).tap()
  await page.locator('.green').tap()
  await page.locator('article').waitFor()
  console.log('Rankings y acceso sin cuenta OK')
} finally {
  await browser.close()
}
