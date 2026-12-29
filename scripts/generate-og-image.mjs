import puppeteer from 'puppeteer'
import { fileURLToPath } from 'node:url'

const source = new URL('../public/og-image.svg', import.meta.url)
const browser = await puppeteer.launch({ headless: true })
try {
  const page = await browser.newPage()
  await page.setViewport({ width: 1200, height: 630 })
  await page.goto(source.href, { waitUntil: 'networkidle0' })
  await page.screenshot({ path: fileURLToPath(new URL('og-image.png', source)) })
} finally {
  await browser.close()
}
