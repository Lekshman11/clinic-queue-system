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

async function assertNoOverflow(page: Page, label: string) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(overflow, `Horizontal overflow detected on ${label}`).toBe(false);
}

test.describe('MuraiCare Redesign Visual, Responsive & Screenshot Verification', () => {
  test('verifies multi-viewport responsiveness, zero console errors, and captures all 12 redesign screenshots', async ({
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

    const outDir = 'docs/evidence/redesign';
    fs.mkdirSync(outDir, { recursive: true });

    const deskCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const docCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
    });
    const displayCtx = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
    });

    const consoleErrors: string[] = [];

    try {
      const deskPage = await deskCtx.newPage();
      const docPage = await docCtx.newPage();
      const displayPage = await displayCtx.newPage();

      for (const p of [deskPage, docPage, displayPage]) {
        p.on('pageerror', (e) => consoleErrors.push(e.message));
        p.on('console', (msg) => {
          if (msg.type() === 'error') consoleErrors.push(msg.text());
        });
      }

      // 1 & 2. Landing page desktop (1440x900) & mobile (390x844) + tablet/360 check
      await deskPage.goto('/');
      await expect(
        deskPage.getByRole('heading', { name: /Less waiting\. More caring\./i }),
      ).toBeVisible();
      await assertNoOverflow(deskPage, 'landing 1440x900');
      await deskPage.screenshot({ path: `${outDir}/01_landing_desktop.png` });

      await deskPage.setViewportSize({ width: 768, height: 1024 });
      await assertNoOverflow(deskPage, 'landing 768x1024');

      await deskPage.setViewportSize({ width: 390, height: 844 });
      await assertNoOverflow(deskPage, 'landing 390x844');
      await deskPage.screenshot({ path: `${outDir}/02_landing_mobile.png` });

      await deskPage.setViewportSize({ width: 360, height: 800 });
      await assertNoOverflow(deskPage, 'landing 360x800');

      // 3 & 4. Staff login desktop (1440x900) & mobile (390x844)
      await deskPage.setViewportSize({ width: 1440, height: 900 });
      await deskPage.goto('/login');
      await expect(
        deskPage.getByText(/Sign in with your clinic staff account/i),
      ).toBeVisible();
      await assertNoOverflow(deskPage, 'login 1440x900');
      await deskPage.screenshot({ path: `${outDir}/03_login_desktop.png` });

      await deskPage.setViewportSize({ width: 390, height: 844 });
      await assertNoOverflow(deskPage, 'login 390x844');
      await deskPage.screenshot({ path: `${outDir}/04_login_mobile.png` });

      // 5 & 6. Front-desk workspace desktop (1440x900) & mobile (390x844)
      await deskPage.setViewportSize({ width: 1440, height: 900 });
      await signInOnPage(deskPage, deskEmail!, deskPass!);
      await expect(deskPage).toHaveURL(/\/desk$/);
      await expect(
        deskPage.getByRole('status', { name: 'Loading visits' }),
      ).toHaveCount(0);
      await assertNoOverflow(deskPage, 'desk 1440x900');
      await deskPage.screenshot({ path: `${outDir}/05_desk_desktop.png` });

      await deskPage.setViewportSize({ width: 390, height: 844 });
      await assertNoOverflow(deskPage, 'desk 390x844');
      await deskPage.screenshot({ path: `${outDir}/06_desk_mobile.png` });

      // 7. Registration token confirmation (creates 1 synthetic patient for Doctor 1)
      await deskPage.setViewportSize({ width: 1280, height: 800 });
      const tag = String(Date.now()).slice(-4);
      await deskPage
        .getByLabel('Patient Name', { exact: true })
        .fill(`Synthetic MuraiCare ${tag}`);
      await deskPage.getByLabel('Age (Years)').fill('32');
      await deskPage.getByLabel('Mobile Number').fill('9876543111');
      await deskPage
        .getByLabel('Assigned Doctor')
        .selectOption({ label: 'Doctor 1' });
      await deskPage
        .getByRole('button', { name: 'Register & Issue Token' })
        .click();
      await expect(deskPage.getByTestId('issued-token')).toBeVisible();
      await deskPage.screenshot({
        path: `${outDir}/07_desk_token_confirmation.png`,
      });

      // 8 & 9. Doctor workspace idle & serving (1280x800)
      await signInOnPage(docPage, doc1Email!, doc1Pass!);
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

      await assertNoOverflow(docPage, 'doctor idle 1280x800');
      await docPage.screenshot({ path: `${outDir}/08_doctor_idle.png` });

      await callNextBtn.click();
      await expect(docPage.getByTestId('doctor-current-token')).toBeVisible();
      const activeToken = (
        await docPage.getByTestId('doctor-current-token').textContent()
      )?.trim();
      await docPage.screenshot({ path: `${outDir}/09_doctor_serving.png` });

      // 10, 11, 12. Public display English (1920x1080), Tamil (1920x1080), Mobile (390x844)
      await displayPage.goto('/display');
      await expect(displayPage.getByTestId('display-status-badge')).toHaveText(
        /Live/i,
      );
      await expect(
        displayPage.getByTestId('current-token-Doctor 1'),
      ).toHaveText(activeToken!, { timeout: 6000 });
      await assertNoOverflow(displayPage, 'display 1920x1080 EN');
      await displayPage.screenshot({ path: `${outDir}/10_display_english.png` });

      await displayPage.getByRole('button', { name: 'தமிழ்' }).click();
      await expect(displayPage.locator('html')).toHaveAttribute('lang', 'ta');
      await assertNoOverflow(displayPage, 'display 1920x1080 TA');
      await displayPage.screenshot({ path: `${outDir}/11_display_tamil.png` });

      await displayPage.setViewportSize({ width: 390, height: 844 });
      await assertNoOverflow(displayPage, 'display 390x844 TA');
      await displayPage.screenshot({
        path: `${outDir}/12_display_mobile.png`,
        fullPage: true,
      });

      // Cleanly complete the serving visit so Doctor 1 is back to idle
      await doneBtn.click();
      await expect(docPage.getByTestId('doctor-current-token')).toHaveCount(0);

      expect(consoleErrors).toEqual([]);
    } finally {
      await deskCtx.close();
      await docCtx.close();
      await displayCtx.close();
    }
  });
});

