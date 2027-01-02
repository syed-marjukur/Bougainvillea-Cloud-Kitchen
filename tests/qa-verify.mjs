import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const BASE_URL = 'http://localhost:3000';
const QA_DIR = path.resolve(process.cwd(), 'docs', 'qa');

function killProcessTree(pid) {
  if (!pid) return;
  try {
    if (process.platform === 'win32') {
      execFileSync('taskkill', ['/pid', String(pid), '/T', '/F'], {
        stdio: 'ignore',
      });
    } else {
      process.kill(-pid, 'SIGKILL');
    }
  } catch {
    // Process may already have exited
  }
}

async function waitForHealth(timeoutMs = 30000) {
  const start = Date.now();
  let lastError = null;
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE_URL}/api/health`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const json = await res.json();
        if (json && json.ok === true) {
          return { status: res.status, json };
        }
      }
      lastError = new Error(`Unexpected health response status ${res.status}`);
    } catch (err) {
      lastError = err;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(
    `Server failed to become healthy within ${timeoutMs}ms: ${lastError?.message ?? 'unknown'}`
  );
}

function isBenignWebGLMessage(text) {
  const lower = text.toLowerCase();
  return (
    lower.includes('swiftshader') ||
    lower.includes('software rendering') ||
    lower.includes('webgl') && (lower.includes('deprecated') || lower.includes('performance') || lower.includes('fallback')) ||
    lower.includes('readpixels') && lower.includes('slow')
  );
}

function isHydrationIssue(text) {
  return (
    /hydration failed/i.test(text) ||
    /did not match/i.test(text) ||
    /minified react error #(418|423|425)/i.test(text)
  );
}

function attachErrorTrackers(page, label, buckets) {
  page.on('pageerror', (err) => {
    buckets.pageErrors.push(`[${label}] ${err.stack || err.message}`);
  });
  page.on('console', (msg) => {
    const type = msg.type();
    const text = msg.text();
    if (isHydrationIssue(text)) {
      buckets.hydrationWarnings.push(`[${label}] (${type}) ${text}`);
      return;
    }
    if (type === 'error') {
      if (isBenignWebGLMessage(text)) {
        buckets.benignWebGLNotes.push(`[${label}] (${type}) ${text}`);
      } else {
        buckets.consoleErrors.push(`[${label}] ${text}`);
      }
    } else if (type === 'warning' && isBenignWebGLMessage(text)) {
      buckets.benignWebGLNotes.push(`[${label}] (warn) ${text}`);
    }
  });
}

async function run() {
  fs.mkdirSync(QA_DIR, { recursive: true });

  const results = [];
  const record = (name, passed, details) => {
    results.push({ name, passed, details });
    console.log(`${passed ? 'PASS' : 'FAIL'} | ${name} — ${details}`);
  };

  const buckets = {
    pageErrors: [],
    consoleErrors: [],
    hydrationWarnings: [],
    benignWebGLNotes: [],
  };

  const server = spawn('cmd.exe', ['/c', 'npx.cmd next start -p 3000'], {
    cwd: process.cwd(),
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env },
  });

  let serverLogs = '';
  server.stdout?.on('data', (d) => {
    serverLogs += d.toString();
  });
  server.stderr?.on('data', (d) => {
    serverLogs += d.toString();
  });

  let browser;
  try {
    console.log('Starting production server on port 3000...');
    const health = await waitForHealth(35000);
    assert.equal(health.status, 200, 'Expected HTTP 200 from /api/health');
    assert.equal(health.json.ok, true, 'Expected ok: true from /api/health');
    assert.equal(health.json.mode, 'mock', 'Expected mode: mock from /api/health');
    record(
      '1. Health API',
      true,
      `HTTP ${health.status}, ok=${health.json.ok}, mode=${health.json.mode}`
    );

    browser = await chromium.launch({
      headless: true,
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
      ],
    });

    // ── Check 2: Desktop (1440×900) Home & 3D Hero + Menu & Filters ──────────
    const desktopCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const desktopPage = await desktopCtx.newPage();
    attachErrorTrackers(desktopPage, 'desktop', buckets);

    await desktopPage.goto(BASE_URL, { waitUntil: 'networkidle' });
    await desktopPage.waitForTimeout(1800);

    const heroEl = desktopPage.locator('[data-hero-mode]');
    await heroEl.waitFor({ state: 'visible', timeout: 10000 });
    const heroMode = await heroEl.getAttribute('data-hero-mode');
    const canvasCount = await desktopPage.locator('[data-hero-mode] canvas').count();
    const heroScreenshot = path.join(QA_DIR, 'desktop-3d-hero.png');
    await desktopPage.screenshot({ path: heroScreenshot, fullPage: false });

    assert.ok(
      heroMode === '3d' || heroMode === 'fallback',
      `Unexpected data-hero-mode: ${heroMode}`
    );
    if (heroMode === '3d') {
      assert.ok(canvasCount >= 1, 'Expected <canvas> element in 3d hero mode');
    }
    record(
      '2a. Desktop Hero (1440x900)',
      true,
      `mode="${heroMode}", canvases=${canvasCount}, screenshot=${heroScreenshot}`
    );

    // Check all 22 seed menu items across 5 categories
    const allCards = desktopPage.locator('[data-testid^="dish-card-"]');
    const totalCards = await allCards.count();
    assert.equal(totalCards, 22, `Expected 22 dish cards, got ${totalCards}`);

    const categorySections = [
      'cat-snacks',
      'cat-thali',
      'cat-pulao-fried-rice',
      'cat-curry',
      'cat-sunday-special',
    ];
    for (const id of categorySections) {
      const visible = await desktopPage.locator(`#${id}`).isVisible();
      assert.equal(visible, true, `Expected category section #${id} to be visible`);
    }

    const expectedNames = [
      'Kabsa Pulao (Chicken)',
      'Chicken roll',
      'Veg thali',
      'Chicken korma',
      'Hyderabadi chicken biryani',
    ];
    for (const name of expectedNames) {
      const count = await desktopPage.getByText(name, { exact: false }).count();
      assert.ok(count >= 1, `Expected seed dish "${name}" to be rendered`);
    }
    record(
      '2b. Seed Menu Render (22 items / 5 categories)',
      true,
      `count=${totalCards}, all 5 category sections visible`
    );

    // Veg / Non-Veg filter check
    await desktopPage.locator('[data-testid="filter-diet-veg"]').click();
    await desktopPage.waitForTimeout(250);
    const vegCount = await allCards.count();
    assert.ok(vegCount > 0 && vegCount < 22, `Expected 0 < vegCount < 22, got ${vegCount}`);

    await desktopPage.locator('[data-testid="filter-diet-non_veg"]').click();
    await desktopPage.waitForTimeout(250);
    const nonVegCount = await allCards.count();
    assert.ok(
      nonVegCount > 0 && nonVegCount < 22,
      `Expected 0 < nonVegCount < 22, got ${nonVegCount}`
    );

    await desktopPage.locator('[data-testid="filter-diet-all"]').click();
    await desktopPage.waitForTimeout(250);
    const restoredCount = await allCards.count();
    assert.equal(restoredCount, 22, `Expected 22 restored cards, got ${restoredCount}`);

    // Category jump pill check
    await desktopPage.locator('[data-testid="cat-pill-pulao-fried-rice"]').click();
    await desktopPage.waitForTimeout(450);
    const pulaoCardVisible = await desktopPage
      .locator('[data-testid="dish-card-kabsa-pulao-chicken"]')
      .isVisible();
    assert.equal(pulaoCardVisible, true, 'Expected Kabsa Pulao card visible after category jump');
    const postJumpCount = await allCards.count();
    assert.equal(postJumpCount, 22, `Expected 22 cards after category jump, got ${postJumpCount}`);

    record(
      '2c. Dietary & Category Filters',
      true,
      `veg=${vegCount}, non_veg=${nonVegCount}, restored=${restoredCount}, categoryJumpOK=true`
    );

    await desktopCtx.close();

    // ── Check 3: Reduced-Motion Fallback Check ───────────────────────────────
    const reducedCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    });
    const reducedPage = await reducedCtx.newPage();
    attachErrorTrackers(reducedPage, 'reduced-motion', buckets);

    await reducedPage.goto(BASE_URL, { waitUntil: 'networkidle' });
    await reducedPage.waitForTimeout(800);
    const reducedMode = await reducedPage
      .locator('[data-hero-mode]')
      .getAttribute('data-hero-mode');
    assert.equal(
      reducedMode,
      'fallback',
      `Expected data-hero-mode="fallback" under reducedMotion:reduce, got "${reducedMode}"`
    );
    const reducedCanvasCount = await reducedPage.locator('[data-hero-mode] canvas').count();
    assert.equal(reducedCanvasCount, 0, 'Expected 0 canvases under reduced motion');
    record(
      '3. Reduced-Motion Fallback',
      true,
      `mode="${reducedMode}", canvases=${reducedCanvasCount}`
    );
    await reducedCtx.close();

    // ── Check 4: Mobile (375×812) Storefront, Cart & WhatsApp Checkout ───────
    const mobileCtx = await browser.newContext({
      viewport: { width: 375, height: 812 },
      isMobile: true,
      hasTouch: true,
    });
    const mobilePage = await mobileCtx.newPage();
    attachErrorTrackers(mobilePage, 'mobile', buckets);

    await mobilePage.addInitScript(() => {
      window.__capturedWaUrl = null;
      window.open = (url) => {
        window.__capturedWaUrl = typeof url === 'string' ? url : String(url);
        return null;
      };
    });

    await mobilePage.goto(BASE_URL, { waitUntil: 'networkidle' });
    await mobilePage.waitForTimeout(1000);

    const overflowMetrics = await mobilePage.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    assert.ok(
      overflowMetrics.scrollWidth <= 375,
      `Horizontal overflow detected on mobile: scrollWidth=${overflowMetrics.scrollWidth} > 375`
    );

    const mobileScreenshot = path.join(QA_DIR, 'mobile-storefront.png');
    await mobilePage.screenshot({ path: mobileScreenshot, fullPage: false });
    record(
      '4a. Mobile Storefront & Overflow (375x812)',
      true,
      `scrollWidth=${overflowMetrics.scrollWidth}px (<=375px), screenshot=${mobileScreenshot}`
    );

    // Add Kabsa Pulao (Chicken) -> Full plate (₹220) — Sub-₹350 direct WhatsApp test
    const kabsaFullVariant = mobilePage.locator(
      '[data-testid="variant-kabsa-pulao-chicken-full"]'
    );
    await kabsaFullVariant.scrollIntoViewIfNeeded();
    await kabsaFullVariant.click();
    await mobilePage.locator('[data-testid="add-kabsa-pulao-chicken"]').click();

    // Open Cart Drawer & verify pure Items Total (₹220 — ZERO hardcoded ₹30 fee)
    await mobilePage.locator('[data-testid="open-cart-btn"]').click();
    const totalEl = mobilePage.locator('[data-testid="cart-total"]');
    await totalEl.waitFor({ state: 'visible', timeout: 5000 });
    await mobilePage.waitForTimeout(350);

    const subTotalText = (await totalEl.innerText()).trim();
    const subFreeBarText = (
      await mobilePage.locator('[data-testid="free-delivery-bar"]').innerText()
    ).trim();
    const policyNoteText = (
      await mobilePage.locator('[data-testid="delivery-policy-note"]').innerText()
    ).trim();

    assert.ok(subTotalText.includes('220'), `Expected sub-350 total ₹220, got "${subTotalText}"`);
    assert.ok(!subTotalText.includes('250'), `Hardcoded ₹30 fee leaked into total: "${subTotalText}"`);
    assert.ok(
      /add\s*₹?130\s*more/i.test(subFreeBarText),
      `Expected "Add ₹130 more" in progress bar, got "${subFreeBarText}"`
    );
    assert.ok(
      /whatsapp/i.test(policyNoteText),
      `Expected delivery policy note to mention WhatsApp, got "${policyNoteText}"`
    );

    // 1-tap Place Order on WhatsApp (zero form fields!)
    await mobilePage.locator('[data-testid="whatsapp-order-submit"]').click();
    await mobilePage.waitForTimeout(350);
    const subWaUrl = await mobilePage.evaluate(() => window.__capturedWaUrl);
    assert.ok(subWaUrl && subWaUrl.startsWith('https://wa.me/916000828789?text='), `Unexpected sub-350 wa.me URL: ${subWaUrl}`);
    const subDecoded = decodeURIComponent(subWaUrl.slice('https://wa.me/916000828789?text='.length));
    for (const token of ['Kabsa Pulao', 'Full', '220', 'Items Total']) {
      assert.ok(subDecoded.includes(token), `Sub-350 WA text missing "${token}":\n${subDecoded}`);
    }
    assert.ok(!/payment mode/i.test(subDecoded), `WA text should not contain Payment Mode:\n${subDecoded}`);
    assert.ok(!subDecoded.includes('₹30'), `WA text should not contain ₹30 fee:\n${subDecoded}`);
    record(
      '4b. Sub-₹350 Direct Cart Order (No ₹30 Fee)',
      true,
      `total="${subTotalText}", policyNote OK, 1-tap wa.me OK (no Payment/₹30)`
    );

    // Close drawer, add Chicken roll x2 (+₹160 -> ₹380) for Free Delivery Eligible check
    await mobilePage.keyboard.press('Escape');
    await mobilePage.waitForTimeout(300);

    const addRollBtn = mobilePage.locator('[data-testid="add-chicken-roll"]');
    await addRollBtn.scrollIntoViewIfNeeded();
    await addRollBtn.click();
    await mobilePage.locator('[data-testid="inc-chicken-roll"]').click();

    await mobilePage.locator('[data-testid="open-cart-btn"]').click();
    await totalEl.waitFor({ state: 'visible', timeout: 5000 });
    await mobilePage.waitForTimeout(450);

    const totalText = (await totalEl.innerText()).trim();
    const freeDeliveryText = (
      await mobilePage.locator('[data-testid="free-delivery-bar"]').innerText()
    ).trim();

    assert.ok(totalText.includes('380'), `Expected total to contain 380, got "${totalText}"`);
    assert.ok(
      /free delivery eligible/i.test(freeDeliveryText),
      `Expected free delivery bar to contain "Free Delivery Eligible", got "${freeDeliveryText}"`
    );

    const cartScreenshot = path.join(QA_DIR, 'cart-drawer.png');
    await mobilePage.screenshot({ path: cartScreenshot, fullPage: false });

    // Expand optional note/locality accordion & fill note
    await mobilePage.locator('[data-testid="toggle-order-note"]').click();
    await mobilePage.fill('#cart-order-note', 'Near NH-37 Bus Stand, less spicy');
    await mobilePage.waitForTimeout(200);

    await mobilePage.evaluate(() => {
      window.__capturedWaUrl = null;
    });
    await mobilePage.locator('[data-testid="whatsapp-order-submit"]').click();
    await mobilePage.locator('[data-testid="whatsapp-fallback-link"]').waitFor({
      state: 'visible',
      timeout: 5000,
    });
    await mobilePage.waitForTimeout(350);

    const handoffScreenshot = path.join(QA_DIR, 'cart-handoff.png');
    await mobilePage.screenshot({ path: handoffScreenshot, fullPage: false });

    const capturedUrl = await mobilePage.evaluate(() => window.__capturedWaUrl);
    assert.ok(capturedUrl, 'Expected window.open to be called with WhatsApp URL');
    assert.ok(
      capturedUrl.startsWith('https://wa.me/916000828789?text='),
      `Unexpected WhatsApp URL prefix: ${capturedUrl.slice(0, 80)}`
    );

    const encodedPayload = capturedUrl.slice('https://wa.me/916000828789?text='.length);
    const decodedText = decodeURIComponent(encodedPayload);

    for (const expectedToken of [
      'Kabsa Pulao',
      'Full',
      'Chicken roll',
      '380',
      'FREE DELIVERY ELIGIBLE',
      'Near NH-37 Bus Stand',
    ]) {
      assert.ok(
        decodedText.includes(expectedToken),
        `Decoded WhatsApp text missing "${expectedToken}":\n${decodedText}`
      );
    }
    assert.ok(!/payment mode/i.test(decodedText), `WA text should not contain Payment Mode:\n${decodedText}`);
    assert.ok(!decodedText.includes('₹30'), `WA text should not contain ₹30 fee:\n${decodedText}`);

    record(
      '4c. ≥₹350 Direct WhatsApp Handoff & Note',
      true,
      `total="${totalText}", freeBar="${freeDeliveryText.replace(/\s+/g, ' ')}", wa.me OK (no Payment/₹30), screenshots=${cartScreenshot}, ${handoffScreenshot}`
    );

    // Scroll check: verify all 22 dish images load with zero broken images
    const imgCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const imgPage = await imgCtx.newPage();
    const img404s = [];
    imgPage.on('response', (res) => {
      if (res.status() >= 400 && res.url().includes('/images/')) {
        img404s.push(`${res.status()} ${res.url()}`);
      }
    });
    await imgPage.goto(BASE_URL, { waitUntil: 'networkidle' });
    await imgPage.evaluate(async () => {
      for (let y = 0; y <= document.body.scrollHeight; y += 450) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 100));
      }
    });
    await imgPage.waitForTimeout(500);
    const imgReport = await imgPage.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('img'));
      return {
        total: imgs.length,
        broken: imgs.filter((i) => !i.complete || i.naturalWidth === 0).length,
      };
    });
    assert.equal(imgReport.total, 22, `Expected 22 dish images, got ${imgReport.total}`);
    assert.equal(imgReport.broken, 0, `Expected 0 broken dish images, got ${imgReport.broken}`);
    assert.equal(img404s.length, 0, `Expected 0 image 404s, got ${img404s.join(', ')}`);
    record('4d. All 22 Dish Images Loaded', true, `total=22, broken=0, 404s=0`);
    await imgCtx.close();

    await mobileCtx.close();

    // ── Check 5: Admin Route Protection & Dev Notice ─────────────────────────
    const adminCtx = await browser.newContext({
      viewport: { width: 375, height: 812 },
      isMobile: true,
      hasTouch: true,
    });
    const adminPage = await adminCtx.newPage();
    attachErrorTrackers(adminPage, 'admin-login', buckets);

    await adminPage.goto(`${BASE_URL}/admin`, { waitUntil: 'networkidle' });
    await adminPage.waitForTimeout(500);

    const finalUrl = new URL(adminPage.url());
    assert.equal(
      finalUrl.pathname,
      '/admin/login',
      `Expected /admin redirect to /admin/login, landed on ${finalUrl.pathname}`
    );

    const banner = adminPage.locator('[data-testid="supabase-missing-banner"]');
    await banner.waitFor({ state: 'visible', timeout: 5000 });

    const adminOverflow = await adminPage.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(
      adminOverflow <= 375,
      `Horizontal overflow on /admin/login: scrollWidth=${adminOverflow}`
    );

    const adminScreenshot = path.join(QA_DIR, 'admin-login.png');
    await adminPage.screenshot({ path: adminScreenshot, fullPage: false });
    record(
      '5. Admin Auth Redirect & Banner',
      true,
      `landed on ${finalUrl.pathname}, supabase-missing-banner visible, scrollWidth=${adminOverflow}px, screenshot=${adminScreenshot}`
    );

    // Check 5b: Admin demo mode Categories tab & Add Category modal
    await adminPage.goto(`${BASE_URL}/admin?demo=1`, { waitUntil: 'networkidle' });
    await adminPage.locator('[data-testid="admin-tab-categories"]').click();
    await adminPage.locator('[data-testid="add-category-btn"]').waitFor({ state: 'visible', timeout: 5000 });
    await adminPage.waitForTimeout(250);
    const catCardsCount = await adminPage.locator('[data-testid^="admin-category-card-"]').count();
    assert.equal(catCardsCount, 5, `Expected 5 category cards in demo admin, got ${catCardsCount}`);
    const catAdminOverflow = await adminPage.evaluate(() => document.documentElement.scrollWidth);
    if (catAdminOverflow > 375) {
      const offenders = await adminPage.evaluate(() =>
        Array.from(document.querySelectorAll('*'))
          .filter((el) => el.getBoundingClientRect().right > 375.5)
          .slice(0, 8)
          .map((el) => ({
            tag: el.tagName,
            r: Math.round(el.getBoundingClientRect().right),
            txt: (el.textContent || '').trim().slice(0, 32),
          }))
      );
      console.log('Overflow offenders:', offenders);
    }
    assert.ok(catAdminOverflow <= 375, `Horizontal overflow on /admin?demo=1 Categories tab: ${catAdminOverflow}`);
    const adminCatScreenshot = path.join(QA_DIR, 'admin-categories.png');
    await adminPage.screenshot({ path: adminCatScreenshot, fullPage: false });

    await adminPage.locator('[data-testid="add-category-btn"]').click();
    await adminPage.locator('#cat-name').waitFor({ state: 'visible', timeout: 5000 });
    await adminPage.keyboard.press('Escape');
    record(
      '5b. Admin Categories Tab & Modal (375x812)',
      true,
      `cards=${catCardsCount}, scrollWidth=${catAdminOverflow}px, screenshot=${adminCatScreenshot}`
    );

    await adminCtx.close();

    // ── Check 6: Zero Errors / Hydration Warnings ────────────────────────────
    if (buckets.benignWebGLNotes.length > 0) {
      console.log('\n--- Benign WebGL / Software Renderer Notes ---');
      for (const note of buckets.benignWebGLNotes) console.log(note);
    }

    const totalHardErrors =
      buckets.pageErrors.length +
      buckets.consoleErrors.length +
      buckets.hydrationWarnings.length;

    if (totalHardErrors > 0) {
      console.error('\n--- Hard Errors Detected ---');
      for (const e of buckets.pageErrors) console.error('PAGEERROR:', e);
      for (const e of buckets.consoleErrors) console.error('CONSOLE.ERROR:', e);
      for (const e of buckets.hydrationWarnings) console.error('HYDRATION:', e);
    }

    assert.equal(
      buckets.pageErrors.length,
      0,
      `Expected 0 pageerror events, got ${buckets.pageErrors.length}`
    );
    assert.equal(
      buckets.consoleErrors.length,
      0,
      `Expected 0 unexpected console.error events, got ${buckets.consoleErrors.length}`
    );
    assert.equal(
      buckets.hydrationWarnings.length,
      0,
      `Expected 0 hydration warnings, got ${buckets.hydrationWarnings.length}`
    );

    record(
      '6. Zero Runtime / Hydration Errors',
      true,
      `pageErrors=0, consoleErrors=0, hydrationWarnings=0, benignWebGLNotes=${buckets.benignWebGLNotes.length}`
    );

    console.log(`\nALL ${results.length} QA CHECKS PASSED.`);
  } catch (err) {
    console.error('\nQA VERIFICATION FAILED:', err);
    if (serverLogs) {
      console.error('\n--- Server Logs ---\n', serverLogs.slice(-4000));
    }
    process.exitCode = 1;
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
    killProcessTree(server.pid);
    console.log('Cleaned up browser and production server process tree.');
  }
}

run();
