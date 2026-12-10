/* Browser regression using a delayed SDK fixture, never a real Google account or API. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const dir = 'artifacts/google-signin';
fs.mkdirSync(dir, { recursive: true });

const sdk = `
window.__gisTargets = [];
window.__gisInitializations = 0;
window.google = { accounts: { id: {
  initialize() { window.__gisInitializations++; },
  renderButton(parent, options) {
    const frame = document.createElement('iframe');
    frame.title = 'Synthetic Google sign-in';
    frame.style.cssText = 'display:block;flex:none;border:0;height:40px;width:' + options.width + 'px';
    frame.srcdoc = '<button style="width:100%;height:32px">Continue with Google</button>';
    const record = { parent, frame, width: options.width };
    window.__gisTargets.push(record);
    setTimeout(() => parent.append(frame), 30);
  }
} } };
`;

async function bounds(page) {
  return Promise.all([
    page.getByRole('heading', { name: 'Sign in to Qist' }).boundingBox(),
    page.getByLabel('Email address').boundingBox(),
    page.locator('[data-google-signin-slot]').boundingBox(),
  ]);
}
async function assertLoginFits(page, label) {
  const result = await page.evaluate(() => {
    const root = document.documentElement;
    const main = document.querySelector('main');
    const logo = main.querySelector('svg');
    const footer = main.querySelector('footer');
    const heading = main.querySelector('h1');
    return {
      viewport: root.clientHeight, scrollHeight: root.scrollHeight, width: root.clientWidth, scrollWidth: root.scrollWidth,
      mainHeight: main.clientHeight, mainScrollHeight: main.scrollHeight,
      logoTop: logo.getBoundingClientRect().top, headingTop: heading.getBoundingClientRect().top,
      footerBottom: footer.getBoundingClientRect().bottom,
    };
  });
  assert.ok(result.scrollHeight <= result.viewport + 1, label + ' unnecessary scroll: ' + JSON.stringify(result));
  assert.ok(result.scrollWidth <= result.width + 1, label + ' horizontal overflow');
  assert.ok(result.mainScrollHeight <= result.mainHeight + 1, label + ' unnecessary inner scrolling: ' + JSON.stringify(result));
  assert.ok(result.logoTop >= 0 && result.headingTop < result.viewport * 0.35 && result.footerBottom <= result.viewport + 1,
    label + ' clipped logo or excessive spacing: ' + JSON.stringify(result));
  await page.evaluate(() => { window.scrollTo(0, 1000); document.querySelector('main').scrollTop = 1000; });
  assert.deepEqual(await page.evaluate(() => [window.scrollY, document.querySelector('main').scrollTop]), [0, 0], label + ' actual scroll movement');
  console.log('GEOMETRY:', label, JSON.stringify(result));
}

async function run() {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const [name, width, height, mobile] of [['phone', 390, 844, true], ['desktop', 1440, 900, false]]) {
      const ctx = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block' });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      let release;
      const gate = new Promise(resolve => { release = resolve; });
      await page.route('**/api/v1/**', async route => {
        const path = new URL(route.request().url()).pathname;
        if (path.endsWith('/auth/refresh')) {
          return route.fulfill({ status: 401, json: { error: { code: 'UNAUTHORIZED', message: 'Signed out' } } });
        }
        if (path.endsWith('/auth/google/config')) {
          await gate;
          return route.fulfill({ json: { data: { enabled: true, clientId: 'fixture.apps.googleusercontent.com' } } });
        }
        return route.fulfill({ status: 404, json: { error: { message: 'Unexpected request' } } });
      });
      await page.route('https://accounts.google.com/gsi/client', async route => {
        await gate;
        await route.fulfill({ contentType: 'application/javascript', body: sdk });
      });
      try {
        await page.goto('http://127.0.0.1:4173/login', { waitUntil: 'domcontentloaded' });
        await page.getByRole('status', { name: 'Loading Google sign-in' }).waitFor();
        await page.evaluate(() => document.fonts.ready);
        if (mobile) await assertLoginFits(page, name + ' loading');
        const before = await bounds(page);
        await page.getByLabel('Email address').fill('fixture@example.invalid');
        await page.screenshot({ path: dir + '/' + name + '-loading.png' });
        release();
        const slot = page.locator('[data-google-signin-slot]');
        await slot.locator('iframe').waitFor();
        const after = await bounds(page);
        for (let i = 0; i < before.length; i++) {
          assert.ok(Math.abs(before[i].y - after[i].y) <= 1, name + ' vertical layout shift: ' + JSON.stringify({ before, after }));
          assert.ok(Math.abs(before[i].height - after[i].height) <= 1, name + ' height shift');
        }
        assert.equal(await page.getByLabel('Email address').inputValue(), 'fixture@example.invalid');
        assert.equal(await slot.count(), 1);
        assert.equal(await slot.locator('iframe').count(), 1);
        assert.equal(await page.getByRole('button', { name: 'Continue with Google', exact: true }).count(), 0, 'no duplicate first-party Google trigger');
        assert.equal(await page.getByRole('dialog').count(), 0);
        assert.equal(await page.evaluate(() => window.__gisInitializations), 1);
        if (mobile) await assertLoginFits(page, name + ' loaded');
        await page.screenshot({ path: dir + '/' + name + '-loaded.png' });

        if (mobile) {
          await page.setViewportSize({ width: 360, height });
          await page.waitForFunction(() => window.__gisTargets.length === 2);
          await slot.locator('iframe').waitFor();
          const race = await page.evaluate(() => {
            const [old, current] = window.__gisTargets;
            const late = document.createElement('iframe');
            late.title = 'Stale SDK append';
            old.parent.append(late);
            return { oldConnected: old.parent.isConnected, currentConnected: current.parent.isConnected, oldWidth: old.width, newWidth: current.width };
          });
          assert.equal(race.oldConnected, false);
          assert.equal(race.currentConnected, true);
          assert.notEqual(race.oldWidth, race.newWidth);
          assert.equal(await slot.locator('iframe').count(), 1);
          assert.equal(await page.getByLabel('Email address').inputValue(), 'fixture@example.invalid');
          await page.screenshot({ path: dir + '/' + name + '-after-resize-race.png' });
          await page.getByLabel('Email address').blur();
          await page.setViewportSize({ width: 360, height: 640 });
          await page.evaluate(() => window.scrollTo(0, 0));
          await assertLoginFits(page, 'compact phone 360x640');
          await page.screenshot({ path: dir + '/compact-phone.png' });
          for (const [w, h] of [[360, 740], [393, 800], [412, 860], [360, 780]]) {
            await page.setViewportSize({ width: w, height: h });
            await page.evaluate(() => document.fonts.ready);
            await assertLoginFits(page, w + 'x' + h);
          }
          // Simulated reduced keyboard viewport: overflow is allowed when content no longer fits.
          await page.setViewportSize({ width: 360, height: 340 });
          const submit = page.getByRole('button', { name: 'Sign in', exact: true });
          await submit.scrollIntoViewIfNeeded();
          assert.ok(await page.locator('main').evaluate(el => el.scrollHeight > el.clientHeight), 'keyboard height must permit scrolling');
          assert.ok(await submit.evaluate(el => {
            const box = el.getBoundingClientRect();
            return box.top >= 0 && box.bottom <= window.innerHeight + 1;
          }));
          await page.setViewportSize({ width: 360, height: 640 });
          await page.evaluate(() => { window.scrollTo(0, 0); document.querySelector('main').scrollTop = 0; });
          await assertLoginFits(page, 'restored viewport');
        }
        assert.deepEqual(errors, []);
        console.log('PASS:', name, 'stable layout, one frame, preserved form field');
      } catch (error) {
        release();
        await page.screenshot({ path: dir + '/' + name + '-failure.png', fullPage: true }).catch(() => {});
        throw error;
      } finally {
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
