// Playwright automated test for Kainara admin panel
// Run with: TEST_EMAIL=fadhilgans@gmail.com TEST_PASSWORD=12345678 node "D:\KAINARA2\playwright-test-admin.js"

const { chromium } = require('playwright');
const helpers = require('C:\\Users\\Lenovo\\.config\\opencode\\skills\\playwright-skill\\lib\\helpers');

const TARGET_URL = process.env.TARGET_URL || 'https://kainara-web.vercel.app/admin';
const TEST_EMAIL = process.env.TEST_EMAIL || 'fadhilgans@gmail.com';
const TEST_PASSWORD = process.env.TEST_PASSWORD || '12345678';
const ARTIFACT_DIR = process.env.PW_ARTIFACT_DIR || require('node:os').tmpdir();

(async () => {
  console.log('=== Playwright Admin Test Starting ===');
  console.log('Target URL:', TARGET_URL);

  const browser = await chromium.launch({
    headless: process.env.PW_HEADLESS !== 'true',
    slowMo: Number(process.env.SLOW_MO) || 0,
  });

  const context = await helpers.createContext(browser, { viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  // 1. Go to login page
  console.log('Step 1: Navigating to login page');
  await page.goto(`${TARGET_URL}/login`);
  await page.waitForLoadState('networkidle');

  // 2. Handle cookie banner if present
  console.log('Step 2: Handling cookie banner');
  await helpers.handleCookieBanner(page);

  // 3. Fill login form
  console.log('Step 3: Filling login form');
  await page.getByLabel('Email').fill(TEST_EMAIL);
  await page.getByLabel('Password').fill(TEST_PASSWORD);
  await page.getByRole('button', { name: /sign in|log in|masuk/i }).click();

  // Wait for dashboard redirect
  console.log('Step 4: Waiting for dashboard redirect');
  await page.waitForURL(/.*\/admin.*/, { timeout: 15000 });
  await page.getByRole('heading', { name: /dashboard|panel|admin/i }).waitFor({ timeout: 5000 });
  console.log('Login successful, current title:', await page.title());

  // 4. Verify KPI cards visible
  console.log('Step 5: Verifying KPI cards');
  try {
    await page.getByText('Total Pengguna').waitFor({ timeout: 5000 });
    await page.getByText('Total Motif').wait({ timeout: 5000 });
    await page.getByText('Total Outfit').wait({ timeout: 5000 });
    console.log('KPI cards visible');
  } catch (e) {
    console.warn('Some KPI cards not found:', e.message);
  }

  // 5. Check sidebar fixed behavior on desktop
  console.log('Step 6: Testing sidebar fixed behavior');
  await page.evaluate(async () => {
    const sidebar = document.querySelector('aside');
    const main = document.querySelector('main');
    if (!sidebar || !main) {
      console.log('Sidebar or main not found');
      return;
    }
    // Record initial sidebar rect
    const beforeRect = sidebar.getBoundingClientRect();
    console.log('Sidebar before scroll rect:', { width: beforeRect.width, height: beforeRect.height, top: beforeRect.top, left: beforeRect.left });

    // Scroll main content down
    main.scrollTo({ top: main.scrollHeight, behavior: 'instant' });
    await new Promise(r => setTimeout(r, 300));

    const afterRect = sidebar.getBoundingClientRect();
    console.log('Sidebar after scroll rect:', { width: afterRect.width, height: afterRect.height, top: afterRect.top, left: afterRect.left });

    // Scroll back to top
    main.scrollTo({ top: 0, behavior: 'instant' });
    await new Promise(r => setTimeout(r, 300));

    const finalRect = sidebar.getBoundingClientRect();
    console.log('Sidebar final rect:', { width: finalRect.width, height: finalRect.height, top: finalRect.top, left: finalRect.left });

    // Verify width is stable
    const widthStable = beforeRect.width === afterRect.width && afterRect.width === finalRect.width;
    console.log('Sidebar width stable:', widthStable);
  });

  // 6. Navigate to Motif list
  console.log('Step 7: Navigating to Motif list');
  await page.goto(`${TARGET_URL}/admin/motif`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Motif Tapis' }).click();
  await page.waitForLoadState('networkidle');

  // 7. Test search filter
  console.log('Step 8: Testing motif search filter');
  const searchInput = page.getByLabel('Cari motif');
  if (await searchInput.isVisible()) {
    await searchInput.fill('pucuk rebung');
    await page.waitForTimeout(500);
    console.log('Search executed, checking results count');
    const resultCount = await page.locator('table tbody tr').count();
    console.log('Motif rows after search:', resultCount);
  } else {
    console.log('Search input not visible on this page layout');
  }

  // 8. Navigate to Pengguna list
  console.log('Step 9: Navigating to Pengguna list');
  await page.goto(`${TARGET_URL}/admin/pengguna`, { waitUntil: 'networkidle' });
  await page.waitForLoadState('networkidle');
  // Test role filter
  const roleFilter = page.getByLabel('Role');
  if (await roleFilter.isVisible()) {
    await roleFilter.selectOption('admin');
    await page.waitForTimeout(500);
    const rowCount = await page.locator('table tbody tr').count();
    console.log('Pengguna rows after admin filter:', rowCount);
  }

  // 9. Logout
  console.log('Step 10: Logging out');
  await page.getByLabel('Keluar').click({ timeout: 5000 });
  await page.waitForURL(/.*\/admin\/login/, { timeout: 10000 });
  console.log('Logout successful');

  // 10. Final screenshot
  console.log('Step 11: Taking final screenshot');
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'admin-test-final.png'), fullPage: true });
  console.log('Screenshot saved to:', path.join(ARTIFACT_DIR, 'admin-test-final.png'));

  await browser.close();
  console.log('=== Playwright Admin Test Completed ===');
})().catch(error => {
  console.error('Test failed with error:', error.stack || error.message);
  try { browser.close(); } catch (_) {}
  process.exitCode = 1;
});
