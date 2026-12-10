/* Real browser layout and navigation regression with entirely synthetic API fixtures. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const dir = 'artifacts/native-browser';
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
  ['settings', '/settings', 'Settings'], ['sale', '/contracts/new', 'New contract'],
  ['customer', '/customers/' + customerId, customer.fullName], ['locks', '/lock-center', 'Lock Center'],
];
async function checkWidth(page, label) {
  const width = await page.evaluate(() => ({ page: document.documentElement.scrollWidth, viewport: document.documentElement.clientWidth }));
  assert.ok(width.page <= width.viewport + 1, label + ' horizontal overflow: ' + JSON.stringify(width));
}
async function run() {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const [name, width, height, mobile, colorScheme] of [
      ['android-small', 360, 800, true, 'light'], ['android-modern', 412, 915, true, 'light'],
      ['tablet', 768, 1024, true, 'light'], ['desktop', 1440, 900, false, 'light'],
      ['android-dark', 412, 915, true, 'dark'],
    ]) {
      const ctx = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, colorScheme, serviceWorkers: 'block', reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/api/v1/**', async route => {
        const pathname = new URL(route.request().url()).pathname.slice('/api/v1'.length);
        if (!Object.hasOwn(responses, pathname)) return route.fulfill({ status: 404, json: { error: { message: 'Unmocked API: ' + pathname } } });
        return route.fulfill({ json: { data: responses[pathname] } });
      });
      await page.route('https://accounts.google.com/**', route => route.abort());
      await page.addInitScript(({ session, colorScheme }) => {
        localStorage.setItem('qist_session', JSON.stringify(session));
        localStorage.setItem('shop_theme', colorScheme);
      }, { session, colorScheme });
      try {
        for (const [screen, path, heading] of screens) {
          await page.goto(root + path, { waitUntil: 'networkidle' });
          await page.getByRole('heading', { name: heading, exact: true }).first().waitFor({ state: 'visible' });
          await checkWidth(page, name + '/' + screen);
          await page.screenshot({ path: dir + '/' + name + '-' + screen + '.png', fullPage: false });
        }
        const themeColor = await page.locator('meta[name="theme-color"]').getAttribute('content');
        assert.equal(themeColor.toUpperCase(), colorScheme === 'dark' ? '#242B36' : '#FFFFFF', name + ' theme chrome');
        for (const [tab, title, marker] of [
          ['organization', 'Business details', 'Business name'],
          ['payments', 'Payment methods', 'Save payment methods'],
          ['plans', 'Installment plans', 'No plans yet'],
          ['branches', 'Branches', 'Main branch'],
          ['team', 'Staff', 'Add staff'],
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
          else await page.getByRole('heading', { name: 'Team', exact: true }).waitFor({ state: mobile ? 'hidden' : 'visible' });
          await checkWidth(page, name + '/settings/' + tab);
          await page.screenshot({ path: dir + '/' + name + '-settings-' + tab + '.png' });
          if (tab === 'payments') {
            const cash = page.getByRole('button', { name: /Cash at shop/ });
            assert.equal(await cash.getAttribute('aria-expanded'), 'false');
            await cash.click();
            await page.getByLabel('Method', { exact: true }).waitFor({ state: 'visible' });
            await cash.click();
            await page.getByRole('button', { name: 'Add payment method' }).click();
            await page.locator('fieldset:visible').getByLabel('Method', { exact: true }).waitFor({ state: 'visible' });
            await page.screenshot({ path: dir + '/' + name + '-settings-payment-editor.png' });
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
          await page.getByRole('button', { name: 'More', exact: true }).click();
          await page.getByRole('dialog').waitFor({ state: 'visible' });
          await page.getByRole('link', { name: 'Inventory', exact: true }).last().click();
          await page.getByRole('heading', { name: 'Inventory', exact: true }).waitFor({ state: 'visible' });
          await checkWidth(page, name + '/navigation');
        }
        assert.deepEqual(errors, [], name + ' unhandled browser errors');
        console.log('Passed:', name);
      } catch (error) {
        await page.screenshot({ path: dir + '/' + name + '-failure.png', fullPage: true });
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
