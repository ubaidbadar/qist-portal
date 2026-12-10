# Portal QA

This suite builds the real application and uses Playwright browser engines with isolated, synthetic API fixtures. It never accesses production, uses real customer records, sends real device commands, or includes real login secrets.

- Chromium phone/tablet/desktop and light/dark; WebKit iPhone/desktop; Firefox desktop light/dark.
- Main app routes plus all six settings subpages, receipt and agreement (including print controls).
- Geometry, single visible settings heading, hidden detail navigation, theme meta color, browser Back, payment method validation/save, customer validation, failure/retry, guest login and staff route denial.
- axe-core WCAG 2/2.1 A/AA reports, screenshot evidence and browser traces for diagnosis. Accessibility reports are diagnostic until reviewed and baselined; a green workflow does not establish WCAG conformance.
- Existing TypeScript/lint/Vitest/PWA checks still run separately. Fixture requests and browser exceptions are included in per-profile reports.

## Remaining acceptance work

Test the deployed preview against a dedicated staging backend and authorized test user using secure environment variables or an interactive browser session. Do not commit a password, session token, or authenticated trace. Confirm backend role/tenant authorization separately (OWASP WSTG), test mutation workflows against disposable staging records, inspect screenshot evidence manually, exercise installed Android PWA system bars/keyboard and actual iOS Safari, and measure real-user Core Web Vitals. Never trigger a real device lock/reset, cancellation, or financial write as part of a routine smoke test.

References: https://playwright.dev/docs/best-practices ; https://playwright.dev/docs/accessibility-testing ; https://wstg.owasp.org/ ; https://web.dev/articles/vitals
