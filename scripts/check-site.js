import assert from 'node:assert/strict'
import puppeteer from 'puppeteer'

const baseUrl = process.env.SITE_URL || 'http://127.0.0.1:4173'
const browser = await puppeteer.launch({ headless: true })
const consoleErrors = []
const desktopRepo = 'https://github.com/doXmind/doXmind'
const desktopLicense = `${desktopRepo}/blob/main/LICENSE`

async function checkDesktopLicense(page) {
  assert.match(await page.$eval('#download', (node) => node.innerText), /open source under Apache-2\.0/)
  assert.deepEqual(
    await page.$$eval('.download-license a', (links) => links.map((link) => link.href)),
    [desktopRepo, desktopLicense],
  )
  assert.ok(await page.$(`footer a[href="${desktopRepo}/blob/main/TRADEMARKS.md"]`))
}

async function openPage(path, viewport, { collectConsoleErrors = true } = {}) {
  const page = await browser.newPage()
  await page.setViewport(viewport)
  page.on('console', (message) => {
    if (collectConsoleErrors && message.type() === 'error') consoleErrors.push(message.text())
  })
  await page.goto(`${baseUrl}${path}`, { waitUntil: 'networkidle0' })
  return page
}

async function revealScrolledContent(page) {
  await page.evaluate(async () => {
    const pause = () => new Promise((resolve) => setTimeout(resolve, 90))
    const originalScrollBehavior = document.documentElement.style.scrollBehavior
    document.documentElement.style.scrollBehavior = 'auto'
    const lastScrollTop = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
    for (let scrollTop = 0; scrollTop < lastScrollTop; scrollTop += window.innerHeight * 0.7) {
      window.scrollTo(0, scrollTop)
      await pause()
    }
    window.scrollTo(0, lastScrollTop)
    await new Promise((resolve) => setTimeout(resolve, 850))
    window.scrollTo(0, 0)
    await pause()
    document.documentElement.style.scrollBehavior = originalScrollBehavior
  })
}

try {
  const desktop = await openPage('/', { width: 1440, height: 1000 })
  assert.match(await desktop.title(), /Fully Local Markdown Knowledge Workspace/)
  const heroHeading = await desktop.$eval('h1', (node) => node.textContent)
  assert.equal(heroHeading.trim(), 'doXmind')
  assert.deepEqual(
    await desktop.$$eval('.brand, #hero-title img', (nodes) =>
      nodes.map((node) => [node.getAttribute('src'), node.naturalWidth, node.naturalHeight]),
    ),
    [
      ['/doXmind-horizontal-white.svg', 144, 36],
      ['/doXmind-stacked-white.svg', 200, 140],
      ['/doXmind-horizontal-white.svg', 144, 36],
    ],
  )
  const macDownloadUrl =
    'https://github.com/doXmind/releases/releases/latest/download/doXmind-mac-arm64.dmg'
  assert.deepEqual(
    await desktop.$$eval('[data-testid="mac-download"]', (nodes) =>
      nodes.map((node) => node.href),
    ),
    Array(3).fill(macDownloadUrl),
  )
  assert.deepEqual(
    await desktop.$$eval('.frame img', (nodes) => nodes.map((node) => node.getAttribute('src'))),
    [
      '/doxmind-1.12.0-workspace-wide.png',
      '/doxmind-1.12.0-insert.png',
      '/doxmind-1.12.0-writing.png',
      '/doxmind-1.12.0-attachment.png',
    ],
  )
  assert.deepEqual(
    await desktop.$$eval('.frame img', (nodes) => nodes.map((node) => node.getAttribute('alt'))),
    [
      'A photo shoot plan in doXmind 1.12.0 with local notes, a shot list and linked references',
      'The searchable Insert block menu in the doXmind 1.12.0 dark editor',
      'A floating formatting toolbar and a Reading List wiki link in doXmind 1.12.0',
      'A read-only PDF attachment in doXmind 1.12.0 with Open externally and Reveal in Finder actions',
    ],
  )
  await revealScrolledContent(desktop)
  await desktop.waitForFunction(() => [...document.querySelectorAll('.frame img')].every((image) => image.complete && image.naturalWidth > 0))
  assert.equal(
    await desktop.$$eval('.frame img', (nodes) => nodes.every((node) => node.complete && node.naturalWidth > 0)),
    true,
  )

  const bodyText = await desktop.$eval('body', (node) => node.innerText)
  for (const requiredSurface of [
    'doXmind', 'A local Markdown workspace.',
    'Write naturally.', 'Keep it yours.', 'Bring your references.',
    'Originals stay untouched.', 'v1.12.1',
  ]) {
    assert.equal(bodyText.includes(requiredSurface), true, `${requiredSurface} should appear`)
  }
  for (const removedSurface of ['Log in', 'Sign up', 'Launch App', 'Try for free', 'Pricing']) {
    assert.equal(bodyText.includes(removedSurface), false, `${removedSurface} should not appear`)
  }
  for (const retiredClaim of [
    'desktop IDE for Markdown, PDF, and Excel',
    'Read, annotate and organize long documents',
    'Block-based annotation and edit surface',
    'A real formula engine, not a viewer',
    'spreadsheet editor',
    'Notion-style bubble menu',
  ]) {
    assert.equal(bodyText.includes(retiredClaim), false, `${retiredClaim} should not appear`)
  }
  const metadataText = await desktop.$$eval(
    'meta[name][content], meta[property][content]',
    (nodes) => nodes.map((node) => node.getAttribute('content')).join('\n'),
  )
  const structuredData = await desktop.$$eval('script[type="application/ld+json"]', (nodes) =>
    nodes.map((node) => JSON.parse(node.textContent)),
  )
  const productSurfaceText = [bodyText, metadataText, JSON.stringify(structuredData)]
    .join('\n')
    .toLowerCase()
  for (const forbiddenArchitectureTerm of [
    'sidecar',
    'localhost helper',
    'TipTap',
    'ProseMirror',
    'AI writing editor',
    'AI native editor',
    'PDF annotation',
    'Excel workbook editing',
  ]) {
    assert.equal(
      productSurfaceText.includes(forbiddenArchitectureTerm.toLowerCase()),
      false,
      `${forbiddenArchitectureTerm} should not appear in rendered copy, metadata, or structured data`,
    )
  }

  const softwareSchema = structuredData.find(
    (schema) => schema['@type'] === 'SoftwareApplication',
  )
  assert.ok(softwareSchema)
  assert.equal(softwareSchema.softwareVersion, '1.12.1')
  assert.equal(softwareSchema.license, desktopLicense)
  assert.ok(softwareSchema.sameAs.includes(desktopRepo))
  await checkDesktopLicense(desktop)
  assert.ok(softwareSchema.featureList.includes('Read-only PDF, spreadsheet, and HTML Attachments'))
  assert.equal(softwareSchema.featureList.includes('PDF annotation and document tools'), false)
  assert.equal(softwareSchema.featureList.includes('Excel workbook editing'), false)

  const hiddenRevealSections = await desktop.$$eval('.reveal', (nodes) =>
    nodes
      .map((node) => ({
        opacity: getComputedStyle(node).opacity,
        text: node.textContent.trim().replace(/\s+/g, ' ').slice(0, 80),
      }))
      .filter(({ opacity }) => !(Number.parseFloat(opacity) > 0.99)),
  )
  assert.deepEqual(hiddenRevealSections, [], 'all reveal sections should become visible while scrolling')
  await desktop.screenshot({ path: '/tmp/doxmind-midnight-desktop-viewport.png' })
  await desktop.screenshot({ path: '/tmp/doxmind-website-desktop.png', fullPage: true })
  await desktop.click('a[href="#product"]')
  await desktop.waitForFunction(() => Math.abs(document.querySelector('#product').getBoundingClientRect().top - 90) < 2)
  assert.ok(await desktop.$eval('.site-header', (node) => node.dataset.scrolled === 'true'))
  await desktop.close()

  const mobile = await openPage('/', { width: 390, height: 844, deviceScaleFactor: 1 })
  const overflow = await mobile.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  assert.ok(overflow <= 1, `mobile page overflows horizontally by ${overflow}px`)
  assert.equal(await mobile.$eval('.header-ghost', (node) => getComputedStyle(node).display), 'none')
  await revealScrolledContent(mobile)
  await checkDesktopLicense(mobile)
  await mobile.screenshot({ path: '/tmp/doxmind-website-mobile.png', fullPage: true })
  await mobile.close()

  const reduced = await browser.newPage()
  await reduced.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await reduced.goto(baseUrl, { waitUntil: 'networkidle0' })
  assert.equal(await reduced.$eval('html', (node) => getComputedStyle(node).scrollBehavior), 'auto')
  assert.equal(await reduced.$eval('h1', (node) => getComputedStyle(node).opacity), '1')
  await reduced.keyboard.press('Tab')
  assert.equal(await reduced.evaluate(() => document.activeElement.textContent), 'Skip to content')
  await reduced.keyboard.press('Enter')
  assert.equal(await reduced.evaluate(() => location.hash), '#main')
  await reduced.close()

  const download = await openPage('/download/', { width: 1280, height: 900 })
  await checkDesktopLicense(download)
  await new Promise((resolve) => setTimeout(resolve, 350))
  const downloadPosition = await download.$eval('#download', (node) => ({
    top: node.getBoundingClientRect().top,
    viewportHeight: window.innerHeight,
    scrollY: window.scrollY,
  }))
  assert.ok(
    downloadPosition.top < downloadPosition.viewportHeight && downloadPosition.scrollY > 1000,
    `/download did not reveal the download section (${JSON.stringify(downloadPosition)})`,
  )
  await download.close()

  assert.deepEqual(consoleErrors, [])

  const legacy = await openPage(
    '/login',
    { width: 1280, height: 900 },
    { collectConsoleErrors: false },
  )
  assert.equal(await legacy.$eval('h1', (node) => node.textContent.trim()), 'doXmind')
  assert.equal((await legacy.$$('input')).length, 0)
  await legacy.close()

  console.log('Site checks passed: 1.12.1 desktop license and product boundary, Block editing copy, 1.12.0 imagery, desktop, mobile, /download, and retired /login surface')
} finally {
  await browser.close()
}
