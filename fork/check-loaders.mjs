import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { chromium } from 'playwright'

const assets = 'out/renderer/assets'
const css = readdirSync(assets)
  .filter((name) => name.endsWith('.css'))
  .map((name) => readFileSync(`${assets}/${name}`, 'utf8'))
  .join('\n')
const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage({
    viewport: { width: 640, height: 360 },
    reducedMotion: 'no-preference'
  })
  await page.setContent(
    '<div><i class="agent-working-spinner"></i><i class="loading-spinner"></i></div>'
  )
  await page.addStyleTag({ content: css })
  const loaders = page.locator('i')
  const names = () =>
    loaders.evaluateAll((nodes) => nodes.map((n) => getComputedStyle(n).animationName))
  assert.deepEqual(await names(), ['agent-spinner-rotate', 'agent-spinner-rotate'])
  assert.deepEqual(
    await loaders.evaluateAll((nodes) =>
      nodes.map((n) => getComputedStyle(n).animationTimingFunction)
    ),
    ['linear', 'linear']
  )
  await page.locator('div').evaluate((n) => n.setAttribute('data-animation-offscreen', ''))
  assert.deepEqual(
    await loaders.evaluateAll((nodes) => nodes.map((n) => getComputedStyle(n).animationPlayState)),
    ['paused', 'paused']
  )
  await page.locator('div').evaluate((n) => n.removeAttribute('data-animation-offscreen'))
  await loaders.evaluateAll((nodes) =>
    nodes.forEach((n) => n.setAttribute('data-animation-offscreen', ''))
  )
  assert.deepEqual(await names(), ['none', 'none'])
  await loaders.evaluateAll((nodes) =>
    nodes.forEach((n) => n.removeAttribute('data-animation-offscreen'))
  )
  assert.deepEqual(await names(), ['agent-spinner-rotate', 'agent-spinner-rotate'])
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.deepEqual(await names(), ['none', 'none'])
  console.log('Both compiled loaders rotate linearly, pause offscreen and respect reduced motion.')
} finally {
  await browser.close()
}
