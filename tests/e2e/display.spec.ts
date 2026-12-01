import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';

function loadEnvFile(filePath: string) {
  if (!fs.existsSync(filePath)) return;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2];
    }
  }
}

loadEnvFile('.env.local');
loadEnvFile('.env.test.local');

async function signInOnPage(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email address').fill(email);
  await page.locator('#staff-password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

test.describe('Phase 6 Public Display & Integrated E2E Workflow', () => {
  test('anonymous /display workflow updates live from desk & doctor actions, handles failure, and captures screenshots', async ({
    browser,
  }) => {
    const deskEmail = process.env.TEST_DESK1_EMAIL;
    const deskPass = process.env.TEST_DESK1_PASSWORD;
    const doc1Email = process.env.TEST_DOC1_EMAIL;
    const doc1Pass = process.env.TEST_DOC1_PASSWORD;

    test.skip(
      !deskEmail || !deskPass || !doc1Email || !doc1Pass,
      'Staff credentials not configured',
    );

    fs.mkdirSync('docs/evidence', { recursive: true });

    const anonCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
    });
    const deskCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
    });
    const docCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
    });

    try {
      const displayPage = await anonCtx.newPage();
      const deskPage = await deskCtx.newPage();
      const docPage = await docCtx.newPage();

      // Track all network requests made by /display to guarantee zero private table access
      const displayRequests: string[] = [];
      displayPage.on('request', (req) => {
        displayRequests.push(req.url());
      });

      await displayPage.goto('/display');
      await expect(displayPage.getByTestId('display-status-badge')).toHaveText(
        /Live/i,
      );
      await expect(
        displayPage.getByRole('heading', { name: 'Doctor 1' }),
      ).toBeVisible();
      await expect(
        displayPage.getByRole('heading', { name: 'Doctor 2' }),
      ).toBeVisible();

      // Verify no private table API requests were made by /display
      const privatePaths = ['/rest/v1/visits', '/rest/v1/profiles', '/rest/v1/doctors', 'daily_counters'];
      for (const url of displayRequests) {
        for (const p of privatePaths) {
          expect(url).not.toContain(p);
        }
      }
      expect(
        displayRequests.some((u) => u.includes('/rest/v1/rpc/get_public_queue')),
      ).toBe(true);

      // Sign in Desk and Doctor 1
      await signInOnPage(deskPage, deskEmail!, deskPass!);
      await expect(deskPage).toHaveURL(/\/desk$/);
      await expect(
        deskPage.getByRole('status', { name: 'Loading visits' }),
      ).toHaveCount(0);

      // Screenshot 1: Front-desk dashboard
      await deskPage.screenshot({
        path: 'docs/evidence/01_desk_dashboard.png',
        fullPage: false,
      });

      // Register 1 synthetic patient for Doctor 1
      const uniqueTag = String(Date.now()).slice(-4);
      const syntheticName = `Synthetic Live Display ${uniqueTag}`;
      const syntheticMobile = '9876543999';
      await deskPage
        .getByLabel('Patient Name', { exact: true })
        .fill(syntheticName);
      await deskPage.getByLabel('Age (Years)').fill('33');
      await deskPage.getByLabel('Mobile Number').fill(syntheticMobile);
      await deskPage
        .getByLabel('Assigned Doctor')
        .selectOption({ label: 'Doctor 1' });

      await deskPage
        .getByRole('button', { name: 'Register & Issue Token' })
        .click();
      await expect(deskPage.getByTestId('issued-token')).toBeVisible();
      const issuedToken = (
        await deskPage.getByTestId('issued-token').textContent()
      )?.trim();

      // Screenshot 2: Registration token confirmation
      await deskPage.screenshot({
        path: 'docs/evidence/02_desk_token_confirmation.png',
        fullPage: false,
      });

      // Verify /display contains zero patient PII
      const displayText = await displayPage.locator('body').innerText();
      expect(displayText).not.toContain(syntheticName);
      expect(displayText).not.toContain(syntheticMobile);
      expect(displayText).not.toContain('33');

      // Doctor 1 signs in
      await signInOnPage(docPage, doc1Email!, doc1Pass!);
      await expect(docPage).toHaveURL(/\/doctor$/);
      await expect(
        docPage.getByRole('status', { name: 'Loading consultation' }),
      ).toHaveCount(0);

      const callNextBtn = docPage.getByRole('button', { name: 'Call Next' });
      const doneBtn = docPage.getByRole('button', { name: 'Done' });

      // Clear any active serving patient first
      if (await doneBtn.isEnabled()) {
        await doneBtn.click();
        await expect(callNextBtn).toBeEnabled();
      }

      // Screenshot 3: Doctor dashboard with waiting queue
      await docPage.screenshot({
        path: 'docs/evidence/03_doctor_waiting_queue.png',
        fullPage: false,
      });

      // Doctor clicks Call Next and measure automatic update latency on /display
      const callStartMs = Date.now();
      await callNextBtn.click();
      await expect(docPage.getByTestId('doctor-current-token')).toBeVisible();
      const docCurrentToken = (
        await docPage.getByTestId('doctor-current-token').textContent()
      )?.trim();

      await expect(
        displayPage.getByTestId('current-token-Doctor 1'),
      ).toHaveText(docCurrentToken!, { timeout: 6000 });
      const callLatencyMs = Date.now() - callStartMs;
      console.log(`OBSERVED_DISPLAY_CALL_LATENCY_MS=${callLatencyMs}`);
      expect(issuedToken).toBeTruthy();

      // Screenshot 4: Doctor dashboard with serving patient
      await docPage.screenshot({
        path: 'docs/evidence/04_doctor_serving_patient.png',
        fullPage: false,
      });

      // Screenshot 5: Public display on desktop (with active serving token)
      await displayPage.screenshot({
        path: 'docs/evidence/05_public_display_desktop.png',
        fullPage: false,
      });

      // Doctor clicks Done and verify /display clears current token automatically
      const doneStartMs = Date.now();
      await doneBtn.click();
      await expect(docPage.getByTestId('doctor-current-token')).toHaveCount(0);
      await expect(
        displayPage.getByTestId('current-token-Doctor 1'),
      ).toHaveCount(0, { timeout: 6000 });
      const doneLatencyMs = Date.now() - doneStartMs;
      console.log(`OBSERVED_DISPLAY_DONE_LATENCY_MS=${doneLatencyMs}`);

      // Mobile layout & screenshot 6: Public display on mobile
      await displayPage.setViewportSize({ width: 390, height: 844 });
      const overflow = await displayPage.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);
      await displayPage.screenshot({
        path: 'docs/evidence/06_public_display_mobile.png',
        fullPage: true,
      });

      // Simulate temporary API failure -> RECONNECTING · STALE, then recover -> LIVE
      await displayPage.route('**/rest/v1/rpc/get_public_queue', (route) =>
        route.abort(),
      );
      await expect(displayPage.getByTestId('display-status-badge')).toHaveText(
        /Reconnecting/i,
        { timeout: 6000 },
      );

      await displayPage.unroute('**/rest/v1/rpc/get_public_queue');
      await expect(displayPage.getByTestId('display-status-badge')).toHaveText(
        /Live/i,
        { timeout: 6000 },
      );
    } finally {
      await anonCtx.close();
      await deskCtx.close();
      await docCtx.close();
    }
  });
});

