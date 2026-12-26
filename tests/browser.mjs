import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { writeFile, readFile } from 'node:fs/promises'
const base = process.env.TEST_ORIGIN || 'http://127.0.0.1:4173'
const paths = [
  '/',
  '/app',
  '/app/requests/PA-001',
  '/app/eligibility',
  '/app/documents',
  '/app/copilot',
  '/app/payer',
  '/app/appeals',
  '/app/escalations',
  '/app/analytics',
  '/features',
  '/demo-user',
  '/demo-admin',
  '/admin',
  '/data',
  '/security',
  '/architecture',
  '/presentation',
  '/pitchdeck',
  '/audit',
  '/launch',
]
const browser = await chromium.launch({ channel: 'chrome' })
const errors = [],
  features = [],
  routes = []
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 } })
  page.setDefaultTimeout(4500)
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('dialog', (d) => d.accept())
  const get = (text) => page.getByText(text, { exact: false }).first()
  const see = async (text) => {
    try {
      await get(text).waitFor({ state: 'visible' })
    } catch {
      throw Error(
        'Missing visible result ' +
          text +
          ' at ' +
          page.url() +
          ' · ' +
          (await page.locator('body').innerText()).slice(0, 1200),
      )
    }
  }
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
  const role = (name) => page.getByLabel('Demo role').selectOption(name)
  const go = async (path) => {
    const resp = await page.goto(base + path)
    assert.equal(resp.status(), 200, path)
    await page.locator('h1').waitFor()
    assert.doesNotMatch(await page.locator('h1').innerText(), /not found/i)
    await page.evaluate(() => document.fonts.ready)
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      'Overflow on ' + path + ' at ' + page.viewportSize().width,
    )
  }
  const verify = (name) => {
    features.push(name)
    console.log(name, 'pass')
  }
  for (const p of paths) {
    await go(p)
    routes.push(p)
  }
  console.log('Desktop', routes.length)
  await go('/app')
  await page.getByLabel('Search requests').fill('PA-002')
  assert.equal(await page.locator('tbody tr').count(), 1)
  await page.getByRole('link', { name: 'PA-002', exact: true }).click()
  await see('Eli Brooks')
  await see('Needs information')
  await see('Missing · Prior treatment history')
  verify('F1')
  for (const [p, id, button, terms, num] of [
    [
      'eligibility',
      'PA-003',
      'Verify',
      ['Inactive', 'Service falls outside', 'Submission blocked'],
      'F2',
    ],
    [
      'documents',
      'PA-002',
      'Analyze',
      ['75% complete', 'Prior treatment history', 'Missing', 'DEMO-LMR-01 v1.0'],
      'F3',
    ],
    [
      'copilot',
      'PA-002',
      'Assess',
      ['40 / 100', 'Medium risk', '+35', 'Collect the missing records'],
      'F4',
    ],
  ]) {
    await go('/app/' + p)
    await page.getByLabel('Select case').selectOption(id)
    await click(button)
    await see(button + ' · ')
    for (const t of terms) await see(t)
    verify(num)
  }
  await go('/app/requests/PA-001')
  await click('Run Copilot')
  await click('Generate packet')
  await see('DRAFT\nPRIOR AUTHORIZATION REQUEST')
  await see('DOC-001')
  await role('Clinical Reviewer')
  await click('Approve')
  await see('Clinical Reviewer · Approved')
  await click('Simulate submission')
  await see('Acknowledgment · SIM-PA-001')
  await see('Submitted')
  verify('F5')
  await role('Coordinator')
  await go('/app/payer')
  await page.getByLabel('Scenario').selectOption('Additional information')
  await click('Run scenario')
  await see('Simulated · Additional information requested')
  await see('Payer timeline')
  verify('F6')
  await go('/app/appeals')
  await page.getByLabel('Select case').selectOption('PA-005')
  await click('Generate appeal')
  await see('treatment history attachment')
  await see('REQUEST FOR RECONSIDERATION')
  const file = page.waitForEvent('download')
  await click('Download text')
  const draft = await readFile(await (await file).path(), 'utf8')
  assert.match(draft, /DOC-010/)
  assert.match(draft, /treatment history attachment/)
  verify('F7')
  await go('/app/escalations')
  await page.getByLabel('Select case').selectOption('PA-004')
  await role('Supervisor')
  await click('Escalate')
  await see('Supervisor escalation ·')
  await see('PA-004 · Escalate')
  await see('PENDING')
  verify('F8')
  await go('/admin')
  await role('Admin')
  const threshold = page.getByLabel('Escalation threshold (hours)')
  await threshold.fill('48')
  await click('Save settings')
  await see('Settings saved')
  await page.reload()
  assert.equal(await threshold.inputValue(), '48')
  await go('/app/escalations')
  await page.getByLabel('Select case').selectOption('PA-010')
  await see('Due soon')
  assert.match(await page.locator('.card').first().innerText(), /Due soon/)
  await go('/audit')
  await see('Save settings · Admin')
  await see('48h')
  assert.match(await page.locator('.event').first().innerText(), /\d{4}-\d\d-\d\dT/)
  verify('F9')
  await click('Run AI Evaluation')
  await see('100.0% pass rate')
  await go('/features')
  await click('Reset sample data')
  await see('Sample data restored')
  await click('Use Coordinator')
  await go('/app')
  await click('New request')
  await page
    .getByLabel('Service date')
    .fill(new Date(Date.now() + 864000000).toISOString().slice(0, 10))
  await page.getByRole('checkbox').check()
  await click('Create request')
  await see('PA-025 · Lumbar MRI')
  await page.setViewportSize({ width: 390, height: 844 })
  for (const p of paths) await go(p)
  await go('/app')
  await click('Workspace navigation')
  await page.getByRole('link', { name: 'Eligibility', exact: true }).click()
  await see('Eligibility Verification')
  console.log('Mobile', paths.length, 'errors', errors)
  assert.deepEqual(errors, [])
  if (process.argv.includes('--record') && base === 'http://127.0.0.1:4173')
    await writeFile(
      'src/qa.json',
      JSON.stringify(
        { features, routes, mobile: true, time: new Date().toISOString(), errors },
        null,
        2,
      ) + '\n',
    )
} finally {
  await browser.close()
}
