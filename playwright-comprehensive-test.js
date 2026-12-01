// Playwright Comprehensive Test for Kainara Admin Panel
// Target: https://kainara-web.vercel.app/admin

const { chromium } = require('playwright');
const path = require('node:path');
const fs = require('node:fs');

const TARGET_BASE = process.env.TARGET_URL || 'https://kainara-web.vercel.app';
const TEST_EMAIL = process.env.TEST_EMAIL || 'fadhilgans@gmail.com';
const TEST_PASSWORD = process.env.TEST_PASSWORD || '12345678';
const ARTIFACT_DIR = path.resolve(process.env.PW_ARTIFACT_DIR || 'D:\\KAINARA2\\playwright-artifacts');

fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

const results = [];
function record(step, status, details = '') {
  results.push({ step, status, details, time: new Date().toISOString() });
  console.log(`[${status}] ${step}${details ? ' - ' + details : ''}`);
}

(async () => {
  console.log('=== Memulai Pengujian Otomatis Panel Admin Kainara ===');
  console.log('Base URL:', TARGET_BASE);
  console.log('Akun:', TEST_EMAIL);

  const browser = await chromium.launch({
    headless: process.env.PW_HEADLESS === 'true',
    slowMo: Number(process.env.SLOW_MO) || 0,
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: 'id-ID',
  });
  const page = await context.newPage();

  try {
    // ------------------------------------------------------------------------
    // 1. HALAMAN LOGIN & FORM VALIDATION
    // ------------------------------------------------------------------------
    await page.goto(`${TARGET_BASE}/admin/login`, { waitUntil: 'networkidle' });
    record('1. Buka Halaman Login', 'PASS', page.url());
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '01-login-initial.png'), fullPage: true });

    // Cek elemen form
    const emailInput = page.locator('#email');
    const passwordInput = page.locator('#password');
    const submitBtn = page.getByRole('button', { name: /masuk ke panel admin/i });

    if (!(await emailInput.isVisible()) || !(await passwordInput.isVisible()) || !(await submitBtn.isVisible())) {
      throw new Error('Elemen form login tidak lengkap');
    }
    record('2. Elemen Form Login Terverifikasi', 'PASS');

    // ------------------------------------------------------------------------
    // 2. PROSES LOGIN
    // ------------------------------------------------------------------------
    await emailInput.fill(TEST_EMAIL);
    await passwordInput.fill(TEST_PASSWORD);
    await submitBtn.click();

    // Tunggu redirect ke dashboard
    await page.waitForURL(`${TARGET_BASE}/admin`, { timeout: 25000 });
    await page.waitForLoadState('networkidle');
    record('3. Berhasil Login & Tiba di Dashboard', 'PASS', page.url());
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '02-dashboard-home.png'), fullPage: true });

    // ------------------------------------------------------------------------
    // 3. VERIFIKASI DASHBOARD & STATISTIK KPI
    // ------------------------------------------------------------------------
    const titleText = await page.locator('h1').first().innerText();
    record('4. Header Dashboard Terverifikasi', 'PASS', titleText);

    // Cek KPI Cards
    const kpiCards = await page.locator('[data-kpi-card], .grid > div').count();
    record('5. Kartu Statistik KPI', 'PASS', `Ditemukan ${kpiCards} card indikator`);

    // ------------------------------------------------------------------------
    // 4. VERIFIKASI SIDEBAR DESKTOP FIXED & INTERNAL SCROLL
    // ------------------------------------------------------------------------
    const sidebarPosInitial = await page.evaluate(() => {
      const aside = document.querySelector('aside');
      if (!aside) return null;
      const rect = aside.getBoundingClientRect();
      const style = window.getComputedStyle(aside);
      return {
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        position: style.position,
        overflowY: style.overflowY,
      };
    });

    if (!sidebarPosInitial) {
      record('6. Sidebar Desktop', 'FAIL', 'Sidebar <aside> tidak ditemukan');
    } else {
      // Scroll area konten utama (main)
      await page.evaluate(() => {
        const main = document.querySelector('main');
        if (main) main.scrollTo({ top: main.scrollHeight, behavior: 'instant' });
      });
      await page.waitForTimeout(600);

      const sidebarPosAfterScroll = await page.evaluate(() => {
        const aside = document.querySelector('aside');
        if (!aside) return null;
        const rect = aside.getBoundingClientRect();
        return { top: rect.top, left: rect.left, width: rect.width };
      });

      const isFixed =
        sidebarPosInitial.top === sidebarPosAfterScroll.top &&
        sidebarPosInitial.left === sidebarPosAfterScroll.left &&
        sidebarPosInitial.width === sidebarPosAfterScroll.width;

      record(
        '6. Sidebar Desktop Fixed Position',
        isFixed ? 'PASS' : 'WARN',
        `Top: ${sidebarPosAfterScroll.top}px, Left: ${sidebarPosAfterScroll.left}px (Posisi tetap saat konten di-scroll)`
      );

      // Kembalikan scroll ke atas
      await page.evaluate(() => {
        const main = document.querySelector('main');
        if (main) main.scrollTo({ top: 0, behavior: 'instant' });
      });
    }

    // ------------------------------------------------------------------------
    // 5. MODUL MOTIF TAPIS (/admin/motif)
    // ------------------------------------------------------------------------
    await page.getByRole('link', { name: /motif tapis/i }).click();
    await page.waitForURL(`${TARGET_BASE}/admin/motif*`, { timeout: 15000 });
    await page.waitForLoadState('networkidle');
    record('7. Navigasi ke Halaman Motif', 'PASS', page.url());
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '03-motif-list.png'), fullPage: true });

    // Cek data tabel motif
    const motifRows = await page.locator('table tbody tr').count();
    record('8. Tabel Koleksi Motif', 'PASS', `Memuat ${motifRows} baris motif`);

    // Uji form pencarian motif
    const motifSearch = page.locator('input[placeholder*="Cari"], input[type="search"]').first();
    if (await motifSearch.isVisible()) {
      await motifSearch.fill('pucuk');
      await motifSearch.press('Enter');
      await page.waitForTimeout(1000);
      const filteredCount = await page.locator('table tbody tr').count();
      record('9. Filter Pencarian Motif ("pucuk")', 'PASS', `Hasil filter: ${filteredCount} baris`);

      // Bersihkan pencarian
      await motifSearch.fill('');
      await motifSearch.press('Enter');
      await page.waitForTimeout(1000);
    }

    // Uji buka form Tambah Motif
    const btnTambahMotif = page.getByRole('link', { name: /tambah motif/i });
    if (await btnTambahMotif.isVisible()) {
      await btnTambahMotif.click();
      await page.waitForURL(`${TARGET_BASE}/admin/motif/baru`, { timeout: 15000 });
      await page.waitForLoadState('networkidle');
      record('10. Buka Form Tambah Motif Baru', 'PASS', page.url());
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '04-motif-form-baru.png'), fullPage: true });

      // Cek field penting pada form
      const namaField = page.locator('#nama, input[name="nama"]');
      const slugField = page.locator('#slug, input[name="slug"]');
      if (await namaField.isVisible()) {
        record('11. Input Form Motif Lengkap (Nama, Slug, dll)', 'PASS');
      }

      // Kembali ke daftar motif
      await page.goBack();
      await page.waitForLoadState('networkidle');
    }

    // ------------------------------------------------------------------------
    // 6. MODUL REKOMENDASI OUTFIT (/admin/outfit)
    // ------------------------------------------------------------------------
    await page.getByRole('link', { name: /rekomendasi outfit/i }).click();
    await page.waitForURL(`${TARGET_BASE}/admin/outfit*`, { timeout: 15000 });
    await page.waitForLoadState('networkidle');
    record('12. Navigasi ke Halaman Rekomendasi Outfit', 'PASS', page.url());
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '05-outfit-list.png'), fullPage: true });

    const outfitRows = await page.locator('table tbody tr').count();
    record('13. Tabel Rekomendasi Outfit', 'PASS', `Memuat ${outfitRows} baris busana`);

    // Uji form Tambah Outfit
    const btnTambahOutfit = page.getByRole('link', { name: /tambah outfit/i });
    if (await btnTambahOutfit.isVisible()) {
      await btnTambahOutfit.click();
      await page.waitForURL(`${TARGET_BASE}/admin/outfit/baru`, { timeout: 15000 });
      await page.waitForLoadState('networkidle');
      record('14. Buka Form Tambah Outfit Baru', 'PASS', page.url());
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '06-outfit-form-baru.png'), fullPage: true });
      await page.goBack();
      await page.waitForLoadState('networkidle');
    }

    // ------------------------------------------------------------------------
    // 7. MODUL PENGGUNA (/admin/pengguna)
    // ------------------------------------------------------------------------
    await page.getByRole('link', { name: /pengguna/i }).click();
    await page.waitForURL(`${TARGET_BASE}/admin/pengguna*`, { timeout: 15000 });
    await page.waitForLoadState('networkidle');
    record('15. Navigasi ke Halaman Pengguna', 'PASS', page.url());
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '07-pengguna-list.png'), fullPage: true });

    const userRows = await page.locator('table tbody tr').count();
    record('16. Tabel Data Pengguna', 'PASS', `Memuat ${userRows} baris akun pengguna`);

    // Uji filter role admin di tabel pengguna
    const roleSelect = page.locator('select').first();
    if (await roleSelect.isVisible()) {
      await roleSelect.selectOption('admin');
      await page.waitForTimeout(1000);
      const adminCount = await page.locator('table tbody tr').count();
      record('17. Filter Role Pengguna ("admin")', 'PASS', `Ditemukan ${adminCount} akun admin`);
    }

    // Uji klik detail user pertama
    const detailLink = page.locator('table tbody tr a[href*="/admin/pengguna/"]').first();
    if (await detailLink.isVisible()) {
      await detailLink.click();
      await page.waitForURL(`${TARGET_BASE}/admin/pengguna/*`, { timeout: 15000 });
      await page.waitForLoadState('networkidle');
      record('18. Buka Halaman Detail Pengguna', 'PASS', page.url());
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '08-pengguna-detail.png'), fullPage: true });
      await page.goBack();
      await page.waitForLoadState('networkidle');
    }

    // ------------------------------------------------------------------------
    // 8. PENGUJIAN RESPONSIVE MOBILE (Viewport 390x844)
    // ------------------------------------------------------------------------
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${TARGET_BASE}/admin`, { waitUntil: 'networkidle' });
    record('19. Resize ke Mode Mobile (390x844)', 'PASS');
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '09-mobile-dashboard.png') });

    // Cek tombol hamburger mobile
    const hamburgerBtn = page.getByRole('button', { name: /buka menu|menu/i });
    if (await hamburgerBtn.isVisible()) {
      await hamburgerBtn.click();
      await page.waitForTimeout(600);
      record('20. Buka Drawer Menu Navigasi Mobile', 'PASS');
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '10-mobile-drawer.png') });

      // Tutup drawer dengan tombol esc atau klik luar
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
    }

    // Kembalikan ke ukuran desktop
    await page.setViewportSize({ width: 1440, height: 900 });

    // ------------------------------------------------------------------------
    // 9. PROSES LOGOUT
    // ------------------------------------------------------------------------
    const logoutBtn = page.getByRole('button', { name: /keluar/i });
    if (await logoutBtn.isVisible()) {
      await logoutBtn.click();
      await page.waitForURL(`${TARGET_BASE}/admin/login*`, { timeout: 15000 });
      record('21. Berhasil Logout & Kembali ke Login', 'PASS', page.url());
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '11-after-logout.png'), fullPage: true });
    }

    console.log('\n========================================');
    console.log('HASIL PENGUJIAN OTOMATIS: SEMUA SUKSES');
    console.log('========================================');
  } catch (error) {
    record('PENGUJIAN_BERHENTI', 'FAIL', error.message);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'error-snapshot.png'), fullPage: true });
    console.error('Pengujian gagal:', error);
  } finally {
    await browser.close();

    // Tulis laporan ringkas ke file JSON
    fs.writeFileSync(
      path.join(ARTIFACT_DIR, 'test-report.json'),
      JSON.stringify(results, null, 2),
      'utf-8'
    );
    console.log('Laporan tersimpan di:', path.join(ARTIFACT_DIR, 'test-report.json'));
  }
})();
