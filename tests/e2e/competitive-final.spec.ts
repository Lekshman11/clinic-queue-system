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

test.describe('MuraiCare Competitive Features & Final Evidence', () => {
  test('verifies Clinic Pulse, consultation timer, voice fallback, TV/mobile layouts, and captures 10 final screenshots', async ({
    browser,
  }) => {
    test.setTimeout(90000);
    const deskEmail = process.env.TEST_DESK1_EMAIL;
    const deskPass = process.env.TEST_DESK1_PASSWORD;
    const doc1Email = process.env.TEST_DOC1_EMAIL;
    const doc1Pass = process.env.TEST_DOC1_PASSWORD;

    test.skip(
      !deskEmail || !deskPass || !doc1Email || !doc1Pass,
      'Staff credentials not configured',
    );

    const outDir = 'docs/evidence/final';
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

    const errors: string[] = [];

    try {
      const deskPage = await deskCtx.newPage();
      const docPage = await docCtx.newPage();
      const displayPage = await displayCtx.newPage();

      for (const p of [deskPage, docPage, displayPage]) {
        p.on('pageerror', (e) => errors.push(e.message));
      }

      // 1. Landing page (verify clean production copy without competition jargon)
      await deskPage.goto('/');
      await expect(
        deskPage.getByRole('heading', { name: /Less waiting\. More caring\./i }),
      ).toBeVisible();
      const landingText = await deskPage.locator('body').innerText();
      expect(landingText).not.toMatch(/JJCET|48-Hour|Option A|Synthetic/i);
      await deskPage.screenshot({ path: `${outDir}/01_landing_page.png` });

      // 2. Staff login
      await deskPage.goto('/login');
      await expect(
        deskPage.getByText(/Sign in with your clinic staff account/i),
      ).toBeVisible();
      const loginText = await deskPage.locator('body').innerText();
      expect(loginText).not.toMatch(/JJCET|Option A|Synthetic/i);
      await deskPage.screenshot({ path: `${outDir}/02_staff_login.png` });

      // 3. Front-desk dashboard + register 1 synthetic visit
      await signInOnPage(deskPage, deskEmail!, deskPass!);
      await expect(deskPage).toHaveURL(/\/desk$/);
      await expect(
        deskPage.getByRole('status', { name: 'Loading visits' }),
      ).toHaveCount(0);

      const tag = String(Date.now()).slice(-4);
      const syntheticName = `Synthetic Final Demo ${tag}`;
      await deskPage
        .getByLabel('Patient Name', { exact: true })
        .fill(syntheticName);
      await deskPage.getByLabel('Age (Years)').fill('36');
      await deskPage.getByLabel('Mobile Number').fill('9876543222');
      await deskPage
        .getByLabel('Assigned Doctor')
        .selectOption({ label: 'Doctor 1' });
      await deskPage
        .getByRole('button', { name: 'Register & Issue Token' })
        .click();

      await expect(deskPage.getByTestId('issued-token')).toBeVisible();
      await deskPage.screenshot({
        path: `${outDir}/05_queue_ticket_confirmation.png`,
      });

      await deskPage
        .getByRole('button', { name: 'Register Next Patient' })
        .click();
      await deskPage.screenshot({ path: `${outDir}/03_desk_dashboard.png` });

      // 4. Clinic Pulse analytics (full section)
      const pulseSection = deskPage.locator(
        'section[aria-labelledby="clinic-pulse-heading"]',
      );
      await pulseSection.scrollIntoViewIfNeeded();
      await expect(
        deskPage.getByRole('heading', { name: 'Clinic Pulse' }),
      ).toBeVisible();
      await expect(
        deskPage.getByText('Hourly Patient Arrivals (IST)'),
      ).toBeVisible();
      await expect(deskPage.getByText('Doctor Workload')).toBeVisible();
      await pulseSection.screenshot({ path: `${outDir}/04_clinic_pulse.png` });

      // 6. Expanded patient timeline
      const viewTimelineBtn = deskPage
        .getByRole('button', { name: 'View' })
        .first();
      await viewTimelineBtn.scrollIntoViewIfNeeded();
      await viewTimelineBtn.click();
      await expect(
        deskPage
          .getByRole('list', { name: 'Visit lifecycle timeline' })
          .first(),
      ).toBeVisible();
      const historyRegion = deskPage.getByRole('region', {
        name: "Today's patient history table",
      });
      await historyRegion.evaluate((el) => {
        el.scrollLeft = 0;
      });
      await historyRegion.screenshot({
        path: `${outDir}/06_expanded_timeline.png`,
      });

      // 10. Mobile staff workspace
      await deskPage.setViewportSize({ width: 390, height: 844 });
      const deskOverflow = await deskPage.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(deskOverflow).toBe(false);
      await deskPage.screenshot({ path: `${outDir}/10_mobile_layout.png` });

      // 7. Doctor workspace with running consultation timer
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

      await callNextBtn.click();
      await expect(docPage.getByTestId('doctor-current-token')).toBeVisible();
      await expect(docPage.getByTestId('consultation-timer')).toBeVisible();

      // Verify Done button is visible in 1280x800 viewport without scrolling
      const doneBox = await doneBtn.boundingBox();
      expect(doneBox).not.toBeNull();
      expect(doneBox!.y + doneBox!.height).toBeLessThanOrEqual(800);

      // Wait ~1.2s to verify timer ticks
      const tBefore = await docPage
        .getByTestId('consultation-timer')
        .textContent();
      await docPage.waitForTimeout(1200);
      const tAfter = await docPage
        .getByTestId('consultation-timer')
        .textContent();
      expect(tAfter).not.toBe(tBefore);

      await docPage.screenshot({
        path: `${outDir}/07_doctor_serving_timer.png`,
      });

      // 8 & 9. Public display TV (1920x1080) EN, TA, and Mobile overflow check
      await displayPage.goto('/display');
      await expect(displayPage.getByTestId('display-status-badge')).toHaveText(
        /Live/i,
      );
      await expect(displayPage.getByTestId('display-ist-clock')).toBeVisible();

      const enBtn = displayPage.getByRole('button', { name: 'English' });
      const taBtn = displayPage.getByRole('button', { name: 'தமிழ்' });
      await expect(enBtn).toHaveAttribute('aria-pressed', 'true');
      await expect(taBtn).toHaveAttribute('aria-pressed', 'false');

      // Test sound toggle & confirm Test Sound button is removed
      const soundBtn = displayPage.getByTestId('sound-toggle-btn');
      if (await soundBtn.isEnabled()) {
        await soundBtn.click();
        await expect(soundBtn).toHaveAttribute('aria-pressed', 'true');
      }
      await expect(
        displayPage.getByRole('button', { name: 'Test Sound' }),
      ).toHaveCount(0);

      await displayPage.screenshot({
        path: `${outDir}/08_display_english_tv.png`,
      });

      // Switch to Tamil and verify active state settles before screenshot
      await taBtn.click();
      await expect(taBtn).toHaveAttribute('aria-pressed', 'true');
      await expect(enBtn).toHaveAttribute('aria-pressed', 'false');
      await expect(displayPage.locator('html')).toHaveAttribute('lang', 'ta');
      await expect(
        displayPage.getByRole('heading', { name: 'மருத்துவர் 1' }),
      ).toBeVisible();

      await displayPage.screenshot({
        path: `${outDir}/09_display_tamil_tv.png`,
      });

      await displayPage.setViewportSize({ width: 390, height: 844 });
      const dispOverflow = await displayPage.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(dispOverflow).toBe(false);

      // Cleanly complete the serving visit
      await doneBtn.click();
      await expect(docPage.getByTestId('doctor-current-token')).toHaveCount(0);

      expect(errors).toEqual([]);
    } finally {
      await deskCtx.close();
      await docCtx.close();
      await displayCtx.close();
    }
  });
});

