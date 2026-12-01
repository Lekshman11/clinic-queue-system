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

test.describe('Phase 5 Doctor Dashboard', () => {
  test('desk cannot access /doctor and is redirected to /desk', async ({
    page,
  }) => {
    const email = process.env.TEST_DESK1_EMAIL;
    const password = process.env.TEST_DESK1_PASSWORD;
    test.skip(!email || !password, 'Desk 1 credentials not configured');

    await signInOnPage(page, email!, password!);
    await expect(page).toHaveURL(/\/desk$/);

    await page.goto('/doctor');
    await expect(page).toHaveURL(/\/desk$/);

    await page.getByRole('button', { name: 'Sign out' }).click();
  });

  test('doctor1 and doctor2 see isolated queues; doctor1 calls next in FIFO order and completes exact patient', async ({
    browser,
  }) => {
    const deskEmail = process.env.TEST_DESK1_EMAIL;
    const deskPass = process.env.TEST_DESK1_PASSWORD;
    const doc1Email = process.env.TEST_DOC1_EMAIL;
    const doc1Pass = process.env.TEST_DOC1_PASSWORD;
    const doc2Email = process.env.TEST_DOC2_EMAIL;
    const doc2Pass = process.env.TEST_DOC2_PASSWORD;

    test.skip(
      !deskEmail || !deskPass || !doc1Email || !doc1Pass || !doc2Email || !doc2Pass,
      'Staff credentials not configured',
    );

    const deskCtx = await browser.newContext();
    const doc1Ctx = await browser.newContext();
    const doc2Ctx = await browser.newContext();

    try {
      const deskPage = await deskCtx.newPage();
      const doc1Page = await doc1Ctx.newPage();
      const doc2Page = await doc2Ctx.newPage();

      // Ensure Doctor 1 has at least 2 waiting patients via authorized desk session
      await signInOnPage(deskPage, deskEmail!, deskPass!);
      await expect(deskPage).toHaveURL(/\/desk$/);

      const uniqueTag = String(Date.now()).slice(-4);
      const doc2OnlyName = `Synthetic Doc2 Isolation ${uniqueTag}`;
      await deskPage.getByLabel('Patient Name', { exact: true }).fill(doc2OnlyName);
      await deskPage.getByLabel('Age (Years)').fill('44');
      await deskPage.getByLabel('Mobile Number').fill('9876500002');
      await deskPage.getByLabel('Assigned Doctor').selectOption({ label: 'Doctor 2' });
      await deskPage.getByRole('button', { name: 'Register & Issue Token' }).click();
      await expect(deskPage.getByTestId('issued-token')).toBeVisible();
      await deskPage.getByRole('button', { name: 'Register Next Patient' }).click();

      // Register 2 patients for Doctor 1
      for (const idx of [1, 2]) {
        await deskPage
          .getByLabel('Patient Name', { exact: true })
          .fill(`Synthetic Doc1 Queue ${uniqueTag}-${idx}`);
        await deskPage.getByLabel('Age (Years)').fill(String(25 + idx));
        await deskPage.getByLabel('Mobile Number').fill(`987650001${idx}`);
        await deskPage.getByLabel('Assigned Doctor').selectOption({ label: 'Doctor 1' });
        await deskPage.getByRole('button', { name: 'Register & Issue Token' }).click();
        await expect(deskPage.getByTestId('issued-token')).toBeVisible();
        if (idx === 1) {
          await deskPage.getByRole('button', { name: 'Register Next Patient' }).click();
        }
      }

      // Doctor 2 logs in: sees Doctor 2 label & doc2OnlyName, never Doctor 1 patients
      await signInOnPage(doc2Page, doc2Email!, doc2Pass!);
      await expect(doc2Page).toHaveURL(/\/doctor$/);
      await expect(doc2Page.getByText('Doctor 2').first()).toBeVisible();
      await expect(doc2Page.getByText(doc2OnlyName).first()).toBeVisible();
      await expect(
        doc2Page.getByText(`Synthetic Doc1 Queue ${uniqueTag}-1`),
      ).toHaveCount(0);

      // Doctor 1 logs in: sees Doctor 1 label, never doc2OnlyName
      await signInOnPage(doc1Page, doc1Email!, doc1Pass!);
      await expect(doc1Page).toHaveURL(/\/doctor$/);
      await expect(doc1Page.getByText('Doctor 1').first()).toBeVisible();
      await expect(doc1Page.getByText(doc2OnlyName)).toHaveCount(0);

      const callNextBtn = doc1Page.getByRole('button', { name: 'Call Next' });
      const doneBtn = doc1Page.getByRole('button', { name: 'Done' });

      // Wait until initial consultation & queue data have finished loading
      await expect(
        doc1Page.getByRole('status', { name: 'Loading consultation' }),
      ).toHaveCount(0);
      await expect(
        doc1Page.getByRole('status', { name: 'Loading waiting queue' }),
      ).toHaveCount(0);

      // If Doctor 1 already has a serving visit from earlier, complete it first
      if (await doneBtn.isEnabled()) {
        await doneBtn.click();
        await expect(callNextBtn).toBeEnabled();
      }

      // Capture earliest waiting token in Doctor 1's FIFO list
      const firstWaitingBadge = doc1Page
        .locator('ul li span.tabular-nums')
        .first();
      const expectedFirstToken = (await firstWaitingBadge.textContent())?.trim();
      expect(expectedFirstToken).toMatch(/^\d{3,}$/);

      // Call Next -> selects earliest waiting token, Call Next becomes disabled
      await callNextBtn.click();
      await expect(doc1Page.getByTestId('doctor-current-token')).toHaveText(
        expectedFirstToken!,
      );
      await expect(callNextBtn).toBeDisabled();
      await expect(doneBtn).toBeEnabled();

      // Done -> completes exact patient, appears in Completed Today, Call Next re-enabled
      await doneBtn.click();
      await expect(doc1Page.getByTestId('doctor-current-token')).toHaveCount(0);
      await expect(callNextBtn).toBeEnabled();
      await expect(
        doc1Page.getByText(expectedFirstToken!).first(),
      ).toBeVisible();

      // Next patient can subsequently be called
      await callNextBtn.click();
      await expect(doc1Page.getByTestId('doctor-current-token')).toBeVisible();

      // Mobile layout check
      await doc1Page.setViewportSize({ width: 390, height: 844 });
      const overflow = await doc1Page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);
    } finally {
      await deskCtx.close();
      await doc1Ctx.close();
      await doc2Ctx.close();
    }
  });
});

