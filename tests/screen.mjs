import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-dev-shm-usage'] })
const page = await browser.newPage()
page.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text())
})
page.on('pageerror', (e) => console.log(e))
for (const [path, name, width] of [
  ['/', 'home', 1440],
  ['/', 'mob', 390],
  ['/app', 'dashboard', 1360],
  ['/app/requests/PA-002', 'detail', 1360],
]) {
  await page.setViewportSize({ width, height: 930 })
  await page.goto('http://127.0.0.1:4173' + path)
  await page.waitForSelector('h1', { timeout: 5000 })
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: '/tmp/' + name + '.png' })
}
await browser.close()
