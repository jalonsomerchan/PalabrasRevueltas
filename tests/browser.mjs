import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch()
try {
  for (const [width, height] of [
    [390, 844],
    [1280, 800],
    [768, 1024],
    [320, 568],
  ]) {
    const touch = width < 1000
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: touch,
    })
    page.setDefaultTimeout(4000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto('http://127.0.0.1:4173')
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
    const press = async (el) => (touch ? el.tap() : el.click())
    const get = (s) => page.locator(s)
    const profile = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem('revueltas-v1')))
    await press(get('.green'))
    await press(get('.bank .tile').first())
    const first = await get('article h2').innerText()
    await press(page.getByLabel('Inicio'))
    await press(get('.green'))
    assert.equal(await get('article h2').innerText(), first)
    assert.equal(await get('.rack:not(.bank) .tile').count(), 1)
    await press(get('footer button').last())
    assert.notEqual(await get('article h2').innerText(), first)
    await press(page.getByLabel('Inicio'))
    await page.evaluate(() => {
      const p = JSON.parse(localStorage.getItem('revueltas-v1'))
      Object.assign(p.free, {
        ids: ['brújula', 'liechtensteiniano', 'abeja'],
        slots: Array(7).fill(-1),
        tiles: [...'JÚLBARU'],
      })
      localStorage.setItem('revueltas-v1', JSON.stringify(p))
    })
    await page.context().setOffline(true)
    await page.reload()
    await press(get('.green'))
    await page.waitForTimeout(300)
    const source = get('.bank button').nth(3),
      dest = get('.rack').first().locator('button').first()
    if (touch) {
      const client = await page.context().newCDPSession(page)
      const a = await source.boundingBox(),
        b = await dest.boundingBox()
      for (const [type, box] of [
        ['touchStart', a],
        ['touchMove', b],
        ['touchEnd', null],
      ])
        await client.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: box ? [{ x: box.x + 15, y: box.y + 15 }] : [],
        })
    } else await source.dragTo(dest)
    await page.waitForTimeout(100)
    assert.equal(await dest.innerText(), 'B')
    await page.keyboard.type('r')
    await page.evaluate(() =>
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ú' })),
    )
    await page.keyboard.type('jual')
    await get('.wrong').waitFor()
    assert.equal((await profile()).done.length, 0)
    await page.waitForTimeout(350)
    const slots = get('.rack').first().locator('button')
    await slots.nth(5).dragTo(slots.nth(6))
    await page.waitForTimeout(800)
    assert((await profile()).done.includes('brújula'))
    assert.equal(await get('.bank button').count(), 17)
    await press(get('.bank .tile').first())
    await page.waitForTimeout(250)
    const cells = await get('.answer button').evaluateAll((buttons) =>
      buttons.map((b) => b.getBoundingClientRect().toJSON()),
    )
    assert.equal(cells.length, 17)
    assert(cells.every((cell) => cell.top === cells[0].top))
    assert(cells[0].left >= 0 && cells.at(-1).right <= width)
    assert(await page.evaluate(() => document.body.scrollWidth === innerWidth))
    await press(page.getByLabel('Inicio'))
    await page.clock.install()
    await press(get('.orange'))
    await press(page.getByLabel('Inicio'))
    await page.clock.fastForward(121000)
    await page.getByText('Fin de la partida').waitFor()
    await get('dialog').waitFor()
    assert.equal((await profile()).games, 1)
    assert.deepEqual(errors, [])
    console.log(width, height, 'OK')
    await page.close()
  }
} finally {
  await browser.close()
}
