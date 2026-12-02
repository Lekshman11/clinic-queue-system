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

test.describe('Bilingual Public Display & Updated Evidence Screenshots', () => {
  test('bilingual EN/Tamil toggle, persistence, responsive layout, and polling continuity (non-mutating)', async ({
    page,
  }) => {
    await page.goto('/display');
    await expect(page.getByTestId('display-status-badge')).toHaveText(/Live/);
    await expect(page.getByTestId('display-instruction')).toHaveText(
      'Please proceed when your token is called',
    );

    // Capture 6: English public display
    fs.mkdirSync('docs/evidence', { recursive: true });
    await page.screenshot({
      path: 'docs/evidence/06_public_display_english.png',
      fullPage: false,
    });

    // Switch to Tamil
    await page.getByRole('button', { name: 'தமிழ்' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ta');
    await expect(
      page.getByRole('heading', { name: /காத்திருப்பு அறை/ }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'மருத்துவர் 1' }),
    ).toBeVisible();
    await expect(page.getByTestId('display-instruction')).toHaveText(
      'உங்கள் எண் அழைக்கப்படும்போது செல்லவும்',
    );
    await expect(page.getByTestId('display-status-badge')).toHaveText(/நேரலை/);

    // Capture 7: Tamil public display
    await page.screenshot({
      path: 'docs/evidence/07_public_display_tamil.png',
      fullPage: false,
    });

    // Persistence across page reload + polling continues
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ta');
    await expect(page.getByTestId('display-status-badge')).toHaveText(/நேரலை/);

    // Mobile Tamil layout check + Capture 8
    await page.setViewportSize({ width: 390, height: 844 });
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    await page.screenshot({
      path: 'docs/evidence/08_public_display_mobile.png',
      fullPage: true,
    });
  });

  test('capture updated landing, login, desk, and doctor screenshots (non-mutating)', async ({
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
    const deskCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
    });
    const docCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
    });

    try {
      const deskPage = await deskCtx.newPage();
      const docPage = await docCtx.newPage();

      // 1. Finished landing page
      await deskPage.goto('/');
      await expect(
        deskPage.getByRole('heading', { name: /Less waiting\. More caring\./i }),
      ).toBeVisible();
      await deskPage.screenshot({
        path: 'docs/evidence/01_landing_page.png',
        fullPage: false,
      });

      // 2. Staff login
      await deskPage.goto('/login');
      await expect(
        deskPage.getByText(/Sign in with your clinic staff account/i),
      ).toBeVisible();
      await deskPage.screenshot({
        path: 'docs/evidence/02_staff_login.png',
        fullPage: false,
      });

      // 3. Front-desk dashboard
      await signInOnPage(deskPage, deskEmail!, deskPass!);
      await expect(deskPage).toHaveURL(/\/desk$/);
      await expect(
        deskPage.getByRole('status', { name: 'Loading visits' }),
      ).toHaveCount(0);
      await deskPage.screenshot({
        path: 'docs/evidence/03_desk_dashboard.png',
        fullPage: false,
      });

      // 5. Doctor dashboard (separate browser context)
      await signInOnPage(docPage, doc1Email!, doc1Pass!);
      await expect(docPage).toHaveURL(/\/doctor$/);
      await expect(
        docPage.getByRole('status', { name: 'Loading consultation' }),
      ).toHaveCount(0);
      await docPage.screenshot({
        path: 'docs/evidence/05_doctor_dashboard.png',
        fullPage: false,
      });
    } finally {
      await deskCtx.close();
      await docCtx.close();
    }
  });
});
