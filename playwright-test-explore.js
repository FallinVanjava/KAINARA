const { chromium } = require('playwright');
const helpers = require('C:\\Users\\Lenovo\\.config\\opencode\\skills\\playwright-skill\\lib\\helpers');
const os = require('node:os');
const path = require('node:path');

const TARGET_URL = process.env.TARGET_URL || 'https://kainara-web.vercel.app/admin';
const TEST_EMAIL = process.env.TEST_EMAIL || 'fadhilgans@gmail.com';
const TEST_PASSWORD = process.env.TEST_PASSWORD || '12345678';
const ARTIFACT_DIR = process.env.PW_ARTIFACT_DIR || os.tmpdir();

(async () => {
  const browser = await chromium.launch({ headless: process.env.PW_HEADLESS !== 'true' });
  const context = await helpers.createContext(browser, { viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  await page.goto(`${TARGET_URL}/login`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '01-login.png'), fullPage: true });
  console.log('LOGIN URL:', page.url());
  console.log('LOGIN TITLE:', await page.title());
  console.log('--- LOGIN BODY TEXT ---');
  console.log((await page.locator('body').innerText()).slice(0, 2000));

  // print input labels/placeholders/buttons
  const inputs = await page.locator('input').evaluateAll(nodes => nodes.map(n => ({ name: n.name, type: n.type, placeholder: n.placeholder, ariaLabel: n.getAttribute('aria-label'), id: n.id })));
  console.log('INPUTS:', JSON.stringify(inputs));
  const buttons = await page.locator('button').evaluateAll(nodes => nodes.map(n => (n.innerText || n.getAttribute('aria-label') || '').trim()).filter(Boolean));
  console.log('BUTTONS:', JSON.stringify(buttons));

  await page.getByLabel('Email').fill(TEST_EMAIL);
  await page.getByLabel('Password').fill(TEST_PASSWORD);
  await page.getByRole('button', { name: /masuk|sign in|log in/i }).click();
  await page.waitForURL(/.*\/admin.*/, { timeout: 20000 });
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '02-dashboard.png'), fullPage: true });
  console.log('DASHBOARD URL:', page.url());
  console.log('DASHBOARD TITLE:', await page.title());
  console.log('--- DASHBOARD BODY TEXT ---');
  console.log((await page.locator('body').innerText()).slice(0, 3000));

  for (const route of ['motif', 'outfit', 'pengguna']) {
    await page.goto(`${TARGET_URL}/${route}`, { waitUntil: 'networkidle' });
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: path.join(ARTIFACT_DIR, `03-${route}.png`), fullPage: true });
    console.log(`--- ${route.toUpperCase()} URL:`, page.url());
    console.log(`--- ${route.toUpperCase()} TITLE:`, await page.title());
    console.log((await page.locator('body').innerText()).slice(0, 2500));
    const pageInputs = await page.locator('input, select').evaluateAll(nodes => nodes.map(n => ({ tag: n.tagName, name: n.name, type: n.type, placeholder: n.placeholder, ariaLabel: n.getAttribute('aria-label'), id: n.id })));
    console.log(`${route.toUpperCase()} INPUTS:`, JSON.stringify(pageInputs));
  }

  await browser.close();
})().catch(err => { console.error(err.stack || err.message); process.exitCode = 1; });
