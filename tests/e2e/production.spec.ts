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

test.describe('Production Smoke Verification', () => {
  test('public routes, direct navigation, refresh, mobile layout, and console check', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    // Landing page opens publicly with no Vercel auth
    await page.goto('/');
    await expect(page.getByText('ClinicFlow').first()).toBeVisible();
    await page.reload();
    await expect(page.getByText('ClinicFlow').first()).toBeVisible();

    // Direct navigation & refresh on /login and /display
    await page.goto('/login');
    await expect(
      page.getByRole('heading', { name: 'Staff Sign-in' }),
    ).toBeVisible();
    await page.reload();
    await expect(
      page.getByRole('heading', { name: 'Staff Sign-in' }),
    ).toBeVisible();

    await page.goto('/display');
    await expect(
      page.getByRole('heading', { name: /Waiting Room/i }),
    ).toBeVisible();
    await expect(page.getByTestId('display-status-badge')).toHaveText(/Live/i);
    await page.reload();
    await expect(page.getByTestId('display-status-badge')).toHaveText(/Live/i);

    // Protected routes redirect unauthenticated users cleanly
    await page.goto('/desk');
    await expect(page).toHaveURL(/\/login$/);
    await page.goto('/doctor');
    await expect(page).toHaveURL(/\/login$/);

    // Mobile layout check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/display');
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
  });

  test('controlled integrated production workflow across desk, doctor, and public display', async ({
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

    const anonCtx = await browser.newContext();
    const deskCtx = await browser.newContext();
    const docCtx = await browser.newContext();

    try {
      const displayPage = await anonCtx.newPage();
      const deskPage = await deskCtx.newPage();
      const docPage = await docCtx.newPage();

      const prodErrors: string[] = [];
      for (const p of [displayPage, deskPage, docPage]) {
        p.on('pageerror', (e) => prodErrors.push(e.message));
      }

      await displayPage.goto('/display');
      await expect(displayPage.getByTestId('display-status-badge')).toHaveText(
        /Live/i,
      );

      // Desk signs in, survives refresh, cannot access /doctor, registers 1 synthetic patient
      await signInOnPage(deskPage, deskEmail!, deskPass!);
      await expect(deskPage).toHaveURL(/\/desk$/);
      await deskPage.reload();
      await expect(deskPage).toHaveURL(/\/desk$/);
      await deskPage.goto('/doctor');
      await expect(deskPage).toHaveURL(/\/desk$/);

      await expect(
        deskPage.getByRole('status', { name: 'Loading visits' }),
      ).toHaveCount(0);

      const uniqueTag = String(Date.now()).slice(-4);
      const syntheticName = `Synthetic Prod E2E ${uniqueTag}`;
      await deskPage
        .getByLabel('Patient Name', { exact: true })
        .fill(syntheticName);
      await deskPage.getByLabel('Age (Years)').fill('31');
      await deskPage.getByLabel('Mobile Number').fill('9876543219');
      await deskPage
        .getByLabel('Assigned Doctor')
        .selectOption({ label: 'Doctor 1' });
      await deskPage
        .getByRole('button', { name: 'Register & Issue Token' })
        .click();

      await expect(deskPage.getByTestId('issued-token')).toBeVisible();
      await expect(deskPage.getByText(syntheticName).first()).toBeVisible();

      // Doctor 1 signs in, survives refresh, cannot access /desk, calls next and completes
      await signInOnPage(docPage, doc1Email!, doc1Pass!);
      await expect(docPage).toHaveURL(/\/doctor$/);
      await docPage.reload();
      await expect(docPage).toHaveURL(/\/doctor$/);
      await docPage.goto('/desk');
      await expect(docPage).toHaveURL(/\/doctor$/);

      await expect(
        docPage.getByRole('status', { name: 'Loading consultation' }),
      ).toHaveCount(0);

      const callNextBtn = docPage.getByRole('button', { name: 'Call Next' });
      const doneBtn = docPage.getByRole('button', { name: 'Done' });

      if (await doneBtn.isEnabled()) {
        await doneBtn.click();
        await expect(callNextBtn).toBeEnabled();
      }

      const callStart = Date.now();
      await callNextBtn.click();
      await expect(docPage.getByTestId('doctor-current-token')).toBeVisible();
      const docToken = (
        await docPage.getByTestId('doctor-current-token').textContent()
      )?.trim();

      await expect(
        displayPage.getByTestId('current-token-Doctor 1'),
      ).toHaveText(docToken!, { timeout: 8000 });
      console.log(`PROD_DISPLAY_CALL_LATENCY_MS=${Date.now() - callStart}`);

      const doneStart = Date.now();
      await doneBtn.click();
      await expect(docPage.getByTestId('doctor-current-token')).toHaveCount(0);
      await expect(
        displayPage.getByTestId('current-token-Doctor 1'),
      ).toHaveCount(0, { timeout: 8000 });
      console.log(`PROD_DISPLAY_DONE_LATENCY_MS=${Date.now() - doneStart}`);

      expect(prodErrors).toEqual([]);
    } finally {
      await anonCtx.close();
      await deskCtx.close();
      await docCtx.close();
    }
  });
});

