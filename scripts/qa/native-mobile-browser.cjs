/* Real browser layout and navigation regression with entirely synthetic API fixtures. */
const playwright = require('playwright');
const axePath = require.resolve('axe-core/axe.min.js');
const engine = process.env.QA_ENGINE || 'chromium';
const engineBrowser = playwright[engine];
assertEngine(engineBrowser);
function assertEngine(value) { if (!value?.launch) throw new Error('Unknown browser engine: ' + engine); }
const assert = require('node:assert/strict');
const fs = require('node:fs');
const dir = 'artifacts/native-browser/' + engine;
fs.mkdirSync(dir, { recursive: true });
const root = 'http://127.0.0.1:4173';
const id = '000000000000000000000001';
const customerId = '000000000000000000000002';
const deviceId = '000000000000000000000003';
const branchId = '000000000000000000000004';
const paymentId = '000000000000000000000005';
const date = '2026-12-09';
const time = date + 'T10:00:00.000Z';
const branch = { _id: branchId, name: 'Main branch', active: true };
const user = { _id: id, role: 'owner', fullName: 'Demo Owner', email: 'demo@example.invalid', emailVerifiedAt: time, mustChangePassword: false, googleLinked: true };
const org = { _id: id, name: 'Demo Mobile Shop', updatedAt: time, logoUpdatedAt: null, paymentMethods: [{ id: 'af2d744a-42ee-40b2-89f6-512008ddac0b', kind: 'cash', enabled: true }] };
const me = { user, org, branches: [branch] };
const session = { ...me, accessToken: 'fixture.' + Buffer.from(JSON.stringify({ exp: 4102444800 })).toString('base64url') + '.fixture' };
const customer = { _id: customerId, fullName: 'Ahmed Demo', cnic: '3310012345671', phone: '03001234567', altPhone: '', address: 'Demo address', homeBranch: branch, guarantors: [], createdAt: time };
const contract = { _id: id, orgId: id, branchId, branch, customerId, customerName: customer.fullName, customerCnic: customer.cnic, deviceId, deviceLabel: 'Samsung Galaxy A16', imeis: ['123456789012345'], cashPrice: 5000000, downPayment: 1000000, financedAmount: 4000000, markupPercent: 20, markupAmount: 800000, totalPayable: 4800000, paidTotal: 1200000, count: 4, frequency: 'monthly', firstDueDate: date, lateFees: 0, status: 'active', autoLockPausedUntil: null, pauseReason: '', cancelReason: '', createdAt: time, updatedAt: time };
const payment = { _id: paymentId, branch, contractId: id, customerName: customer.fullName, deviceLabel: contract.deviceLabel, receiptNumber: 'DEMO-001', amount: 1200000, method: 'cash', kind: 'installment', createdAt: time, receivedByName: user.fullName, allocations: [{ number: 1, amount: 1200000 }] };
const detail = { ...contract, deviceLockState: 'unlocked', deviceEnrollment: { enrolledAt: time, lastCheckInAt: '2026-12-09T11:00:00.000Z', appVersion: '0.2.2', factoryResetAllowed: false, factoryResetReported: false, factoryResetReportedAt: time }, installments: [{ _id: id, number: 1, dueDate: date, amount: 1200000, paidAmount: 1200000, lateFee: 0, status: 'paid' }], payments: [payment], commands: [] };
const device = { _id: deviceId, brand: 'Samsung', model: 'Galaxy A16', imeis: ['123456789012345'], branch, branchId, storage: '128 GB', color: 'Black', ptaApproved: true, stockStatus: 'in_stock', lockState: 'unlocked', costPrice: 4500000, enrollment: null };
const collections = { date, count: 12, total: 4850000, byMethod: [{ method: 'cash', total: 4850000 }], byStaff: [{ userId: id, name: user.fullName, total: 4850000 }] };
const overdue = { contractId: id, customerName: customer.fullName, deviceLabel: contract.deviceLabel, lockState: 'unlocked', daysOverdue: 5, overdueAmount: 450000, openCommand: null };
const paged = (items) => ({ items, nextCursor: null });
const responses = {
  '/auth/refresh': session, '/me': me, '/auth/google/config': { enabled: false, clientId: null },
  '/dashboard': { collections, overdue: [overdue], payments: [payment], contracts: [contract] },
  '/customers': paged([customer]), ['/customers/' + customerId]: customer,
  ['/customers/' + customerId + '/overview']: { customer, contracts: paged([contract]) },
  '/contracts': paged([contract]), ['/contracts/' + id]: detail,
  '/payments/overview': { ...paged([payment]), collections }, ['/payments/' + paymentId]: payment,
  '/devices': paged([device]), '/org': org, '/users/overview': { members: [], branches: [branch] },
  '/locks/overdue': [overdue], '/commands': paged([]), '/plans': [], '/branches': [branch],
  '/org/documents': { available: false, policy: { enabled: false, customerUploads: true, maxFileBytes: 10485760, maxFiles: 20, retentionDays: 365, retentionNotice: 'Documents are retained for the contract and the stated retention period.' } },
};
const screens = [
  ['dashboard', '/', 'Dashboard'], ['customers', '/customers', 'Customers'],
  ['contracts', '/contracts', 'Contracts'], ['contract', '/contracts/' + id, customer.fullName],
  ['payments', '/payments', 'Payments'], ['inventory', '/inventory', 'Inventory'],
  ['account', '/account', 'Account'], ['settings', '/settings', 'Settings'], ['sale', '/contracts/new', 'New contract'],
  ['customer', '/customers/' + customerId, customer.fullName], ['locks', '/lock-center', 'Lock Center'],
];
async function checkWidth(page, label) {
  const width = await page.evaluate(() => ({ page: document.documentElement.scrollWidth, viewport: document.documentElement.clientWidth }));
  assert.ok(width.page <= width.viewport + 1, label + ' horizontal overflow: ' + JSON.stringify(width));
}
async function run() {
  const browser = await engineBrowser.launch({ headless: true });
  try {
    const profiles = engine === 'chromium' ? [
      ['android-small', 360, 800, true, 'light'], ['android-modern', 412, 915, true, 'light'],
      ['tablet', 768, 1024, true, 'light'], ['desktop', 1440, 900, false, 'light'],
      ['android-dark', 412, 915, true, 'dark'],
    ] : engine === 'webkit' ? [
      ['iphone-light', 390, 844, true, 'light'], ['iphone-dark', 390, 844, true, 'dark'],
      ['desktop-safari', 1440, 900, false, 'light'],
    ] : [['firefox-desktop', 1366, 768, false, 'light'], ['firefox-dark', 1366, 768, false, 'dark']];
    const failures = [];
    for (const [name, width, height, mobile, colorScheme] of profiles) {
      const ctx = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, colorScheme, serviceWorkers: 'block', reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      const errors = [];
      const audit = [];
      const requests = [];
      let methods = org.paymentMethods;
      let role = 'owner';
      let authenticated = true;
      let failCustomers = false;
      await ctx.tracing.start({ screenshots: true, snapshots: true, sources: true });
      page.on('pageerror', error => errors.push(error.message));
      const snapshot = async (label) => {
        await checkWidth(page, name + '/' + label);
        await page.screenshot({ path: dir + '/' + name + '-' + label + '.png' });
        await page.addScriptTag({ path: axePath });
        const result = await page.evaluate(async () => {
          const result = await window.axe.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } });
          return result.violations.map(({ id, impact, description, nodes }) => ({ id, impact, description, targets: nodes.map(n => n.target) }));
        });
        audit.push({ screen: label, violations: result });
      };
      await page.route('**/api/v1/**', async route => {
        const url = new URL(route.request().url());
        const pathname = url.pathname.slice('/api/v1'.length);
        const method = route.request().method();
        requests.push({ method, path: pathname, search: url.search });
        const send = (data) => route.fulfill({ json: { data } });
        const deny = (status, message) => route.fulfill({ status, json: { error: { message } } });
        if (pathname === '/auth/refresh') return authenticated ? send({ ...session, user: { ...user, role } }) : deny(401, 'Please sign in');
        if (pathname === '/auth/login' && method === 'POST') {
          const body = route.request().postDataJSON();
          if (body.password !== 'SyntheticTestPassword123!') return deny(401, 'Invalid credentials');
          authenticated = true;
          return send({ ...session, user: { ...user, role } });
        }
        if (pathname === '/me') return send({ ...me, user: { ...user, role }, org: { ...org, paymentMethods: methods } });
        if (pathname === '/org') return send({ ...org, paymentMethods: methods });
        if (pathname === '/org/payment-methods' && method === 'PATCH') {
          methods = route.request().postDataJSON().paymentMethods;
          return send({ ...org, updatedAt: new Date().toISOString(), paymentMethods: methods });
        }
        if (pathname === '/customers' && failCustomers) return deny(503, 'Synthetic temporary failure');
        if (method !== 'GET') return deny(405, 'Unapproved fixture write');
        if (!Object.hasOwn(responses, pathname)) return deny(404, 'Unmocked API: ' + pathname);
        return send(responses[pathname]);
      });
      await page.route('https://accounts.google.com/**', route => route.abort());
      await page.addInitScript(({ session, colorScheme }) => {
        if (!localStorage.getItem('qa_no_seed')) localStorage.setItem('qist_session', JSON.stringify(session));
        localStorage.setItem('shop_theme', colorScheme);
      }, { session, colorScheme });
      try {
        for (const [screen, path, heading] of screens) {
          await page.goto(root + path, { waitUntil: 'networkidle' });
          await page.getByRole('heading', { name: heading, exact: true }).first().waitFor({ state: 'visible' });
          if (mobile && screen !== 'account') assert.equal(await page.getByRole('button', { name: /Account menu for/ }).isVisible(), false, 'no separate mobile account header');
          await snapshot(screen);
        }
        const themeColor = await page.locator('meta[name="theme-color"]').getAttribute('content');
        // The production CSS optimizer legitimately shortens #FFFFFF to #fff.
        const normalizeColor = (color) => color.toUpperCase().replace(/^#([0-9A-F])([0-9A-F])([0-9A-F])$/, '#$1$1$2$2$3$3');
        assert.equal(normalizeColor(themeColor), colorScheme === 'dark' ? '#242B36' : '#FFFFFF', name + ' theme chrome');
        for (const [tab, title, marker] of [
          ['organization', 'Business details', 'Business name'],
          ['payments', 'Payment methods', 'Save payment methods'],
          ['plans', 'Installment plans', 'No plans yet'],
          ['branches', 'Branches', 'Main branch'],
          ['team', 'Staff', 'Add member'],
          ['documents', 'Documents', 'Enable document uploads'],
        ]) {
          await page.goto(root + '/settings?tab=' + tab, { waitUntil: 'networkidle' });
          await page.getByRole('heading', { level: 1, name: mobile ? title : 'Settings', exact: true }).waitFor({ state: 'visible' });
          assert.equal(await page.getByRole('navigation', { name: 'Mobile main' }).isVisible(), false, name + ' settings nav ' + tab);
          // A populated form or list must be present, not merely a successful page heading.
          if (tab === 'organization' || tab === 'documents') await page.getByLabel(marker, { exact: false }).first().waitFor({ state: 'visible' });
          else if (tab === 'payments') await page.getByRole('button', { name: marker }).waitFor({ state: 'visible' });
          else if (tab === 'plans') await page.getByText(marker, { exact: true }).waitFor({ state: 'visible' });
          else if (tab === 'branches') await page.getByText(marker, { exact: true }).last().waitFor({ state: 'visible' });
          else await page.getByRole('button', { name: marker, exact: true }).waitFor({ state: 'visible' });
          assert.equal(await page.locator('h1:visible').count(), 1, name + ' duplicate settings title ' + tab);
          if (mobile) assert.equal(await page.getByRole('button', { name: 'Search', exact: true }).isVisible(), false);
          await snapshot('settings-' + tab);
          if (tab === 'payments') {
            const cash = page.getByRole('button', { name: /Cash at shop/ });
            assert.equal(await cash.getAttribute('aria-expanded'), 'false');
            await cash.click();
            await page.locator('fieldset:visible').getByLabel('Method', { exact: true }).waitFor({ state: 'visible' });
            await cash.click();
            await page.getByRole('button', { name: 'Add payment method' }).click();
            await page.locator('fieldset:visible').getByLabel('Method', { exact: true }).waitFor({ state: 'visible' });
            await page.locator('fieldset:visible').getByLabel('Method', { exact: true }).selectOption('jazzcash');
            await page.getByRole('button', { name: 'Save payment methods' }).click();
            await page.locator('fieldset:visible').getByLabel('Account title').waitFor({ state: 'visible' });
            assert.equal(requests.filter(x => x.path === '/org/payment-methods' && x.method === 'PATCH').length, 0, 'invalid method must not submit');
            await page.locator('fieldset:visible').getByLabel('Account title').fill('Fixture Account');
            await page.locator('fieldset:visible').getByLabel('Account mobile number').fill('03001234567');
            await snapshot('settings-payment-editor');
            const saved = page.waitForResponse(res => res.url().endsWith('/org/payment-methods') && res.request().method() === 'PATCH');
            await page.getByRole('button', { name: 'Save payment methods' }).click();
            assert.equal((await saved).status(), 200);
            assert.equal(methods.length, 2);
            assert.equal(methods[1].kind, 'jazzcash');
            assert.equal(requests.filter(x => x.path === '/org/payment-methods' && x.method === 'PATCH').length, 1);
          }
          if (mobile) {
            await page.getByRole('link', { name: 'All settings' }).click();
            await page.getByRole('heading', { level: 1, name: 'Settings', exact: true }).waitFor({ state: 'visible' });
          }
        }
        if (mobile) {
          await page.goto(root + '/settings', { waitUntil: 'networkidle' });
          await page.getByRole('navigation', { name: 'Mobile settings sections' }).getByRole('button', { name: 'Documents' }).click();
          await page.getByRole('heading', { level: 1, name: 'Documents' }).waitFor({ state: 'visible' });
          await page.goBack();
          await page.getByRole('heading', { level: 1, name: 'Settings' }).waitFor({ state: 'visible' });
          await page.goto(root + '/contracts/' + id, { waitUntil: 'networkidle' });
          await page.getByRole('button', { name: 'Device', exact: true }).click();
          await page.getByRole('heading', { name: 'Phone controls' }).waitFor({ state: 'visible' });
          await page.getByRole('button', { name: 'Allow reset', exact: true }).click();
          await page.getByRole('dialog').waitFor({ state: 'visible' });
          await page.screenshot({ path: dir + '/' + name + '-reset-sheet.png' });
          await page.getByRole('button', { name: 'Close modal' }).click();
          await page.getByRole('dialog').waitFor({ state: 'hidden' });
          await page.getByRole('button', { name: 'Installments', exact: true }).click();
          await page.getByRole('heading', { name: 'Installment schedule' }).waitFor({ state: 'visible' });
          await checkWidth(page, name + '/installments');
          await page.goto(root + '/', { waitUntil: 'networkidle' });
          await page.getByRole('link', { name: 'Account', exact: true }).click();
          await page.getByRole('heading', { name: 'Account', exact: true }).waitFor({ state: 'visible' });
          const accountSearch = page.locator('main header').getByRole('button', { name: 'Search pages and customers', exact: true });
          assert.equal(await accountSearch.innerText(), '');
          const navBorder = await page.getByRole('navigation', { name: 'Mobile main' }).evaluate(el => getComputedStyle(el).borderTopWidth);
          assert.equal(navBorder, '0px');
          await accountSearch.click();
          await page.getByRole('combobox', { name: 'Search pages and customers' }).waitFor({ state: 'visible' });
          await page.keyboard.press('Escape');
          await page.getByRole('dialog').waitFor({ state: 'hidden' });
          await snapshot('account');
          await page.getByRole('link', { name: 'Inventory', exact: true }).click();
          await page.getByRole('heading', { name: 'Inventory', exact: true }).waitFor({ state: 'visible' });
          await checkWidth(page, name + '/navigation');
        }
        // Receipt and agreement have their own shell and print layout.
        for (const [label, path] of [['receipt', '/payments/' + paymentId + '/receipt'], ['agreement', '/contracts/' + id + '/agreement']]) {
          await page.goto(root + path, { waitUntil: 'networkidle' });
          await page.getByRole('heading', { name: org.name }).waitFor({ state: 'visible' });
          await snapshot(label);
          await page.emulateMedia({ media: 'print' });
          assert.equal(await page.getByRole('button', { name: 'Print', exact: true }).isVisible(), false);
          await page.emulateMedia({ media: 'screen' });
        }
        // Verify real failure and explicit retry, not merely a successful screen heading.
        failCustomers = true;
        await page.goto(root + '/customers', { waitUntil: 'networkidle' });
        await page.getByRole('button', { name: 'Try again', exact: true }).waitFor({ state: 'visible' });
        const readsBefore = requests.filter(x => x.path === '/customers' && x.method === 'GET').length;
        failCustomers = false;
        await page.getByRole('button', { name: 'Try again', exact: true }).click();
        await page.getByRole('link', { name: customer.fullName, exact: true }).waitFor({ state: 'visible' });
        assert.equal(requests.filter(x => x.path === '/customers' && x.method === 'GET').length, readsBefore + 1);
        await page.getByRole('button', { name: 'Add customer', exact: true }).click();
        const drawer = page.getByRole('dialog');
        await drawer.waitFor({ state: 'visible' });
        await drawer.getByRole('button', { name: 'Add customer', exact: true }).click();
        assert.equal(requests.filter(x => x.path === '/customers' && x.method === 'POST').length, 0);
        await snapshot('customer-validation');
        await page.keyboard.press('Escape');
        await drawer.waitFor({ state: 'hidden' });
        // Isolated fixture role/guest transitions: not an authorization test of the real server.
        role = 'staff';
        await page.evaluate(() => { localStorage.setItem('qa_no_seed', '1'); localStorage.removeItem('qist_session'); });
        await page.goto(root + '/settings', { waitUntil: 'networkidle' });
        await page.getByText("You don't have access to this page", { exact: true }).waitFor({ state: 'visible' });
        role = 'owner';
        authenticated = false;
        await page.evaluate(() => localStorage.removeItem('qist_session'));
        await page.goto(root + '/customers', { waitUntil: 'networkidle' });
        await page.getByRole('heading', { name: 'Sign in to Qist', exact: true }).waitFor({ state: 'visible' });
        await page.getByLabel('Email address').fill('demo@example.invalid');
        await page.getByLabel('Password', { exact: true }).fill('wrong-password');
        await page.getByRole('button', { name: 'Sign in', exact: true }).click();
        await page.getByText('Invalid credentials', { exact: true }).waitFor({ state: 'visible' });
        await page.getByLabel('Password', { exact: true }).fill('SyntheticTestPassword123!');
        await page.getByRole('button', { name: 'Sign in', exact: true }).click();
        await page.getByRole('heading', { name: 'Customers', exact: true }).waitFor({ state: 'visible' });
        assert.deepEqual(errors, [], name + ' unhandled browser errors');
        console.log('Passed:', name);
      } catch (error) {
        await page.screenshot({ path: dir + '/' + name + '-failure.png', fullPage: true });
        failures.push(name + ': ' + error.message);
        console.error('FAILED:', name, error.message);
      } finally {
        fs.writeFileSync(dir + '/' + name + '-audit.json', JSON.stringify({ audit, requests, errors }, null, 2));
        await ctx.tracing.stop({ path: dir + '/' + name + '-trace.zip' });
        await ctx.close();
      }
    }
    assert.deepEqual(failures, [], 'Browser profile failures');
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
