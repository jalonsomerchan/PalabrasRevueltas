import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch()
try {
  const page = await browser.newPage({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
    timezoneId: 'Europe/Madrid',
  })
  page.setDefaultTimeout(4000)
  await page.clock.install({ time: new Date('2026-12-27T12:00:00Z') })
  const get = (s) => page.locator(s)
  const profile = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('revueltas-v1')))
  await page.goto('http://127.0.0.1:4173')
  await get('.daily').tap()
  const first = await get('article h2').innerText()
  const end = (await profile()).daily.end
  for (let i = 0; i < 7; i++) await get('footer button').last().tap()
  assert.equal(await get('article h2').innerText(), first)
  await page.reload()
  await get('article').waitFor()
  assert.equal((await profile()).daily.end, end)
  for (let i = 0; i < 7; i++) {
    const id = (await profile()).daily.ids[0]
    for (const letter of id.toUpperCase())
      await get('.bank').getByText(letter, { exact: true }).first().tap()
    if (i < 6) await page.waitForTimeout(720)
  }
  await page.getByText('¡Reto perfecto!').waitFor()
  assert.equal((await profile()).history['2026-12-27'].score, 7)
  assert.deepEqual((await profile()).done, [])
  await get('dialog .cta').tap()
  await get('.daily').tap()
  await page.getByText('¡Reto perfecto!').waitFor()
  await get('dialog .cta').tap()
  await page.clock.fastForward(86400000)
  await get('.daily').tap()
  await page.getByText('Me rindo', { exact: true }).tap()
  await get('dialog .danger').tap()
  await get('dialog .cta').tap()
  await page.clock.fastForward(86400000)
  await get('.daily').tap()
  await page.clock.fastForward(121000)
  await get('dialog .cta').waitFor()
  const p = await profile()
  assert.equal(Object.keys(p.history).length, 3)
  assert.equal(p.history['2026-12-29'].elapsed, 120)
  assert.equal(p.games, 0)
  console.log(p.history)
} finally {
  await browser.close()
}
