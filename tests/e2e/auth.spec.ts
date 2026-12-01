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

test.describe('Phase 3 Authentication & Role-Based Routing', () => {
  test('public routes (/ and /display) work without auth and have no horizontal overflow on desktop/mobile', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /Clinic queue management/i }),
    ).toBeVisible();

    await page.goto('/display');
    await expect(
      page.getByRole('heading', { name: 'ClinicFlow Waiting Room' }),
    ).toBeVisible();

    // Mobile viewport check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/login');
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
  });

  test('unauthenticated access to /desk and /doctor redirects to /login', async ({
    page,
  }) => {
    await page.goto('/desk');
    await expect(page).toHaveURL(/\/login$/);

    await page.goto('/doctor');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('incorrect password is rejected with generic error', async ({ page }) => {
    const email = process.env.TEST_DESK1_EMAIL;
    test.skip(!email, 'TEST_DESK1_EMAIL not configured');

    await signInOnPage(page, email!, 'definitely-wrong-password-123');
    await expect(page.getByRole('alert')).toContainText(
      'Invalid email or password.',
    );
    await expect(page).toHaveURL(/\/login$/);
  });

  test('desk1 logs into /desk, survives refresh, cannot access /doctor, and signs out', async ({
    page,
  }) => {
    const email = process.env.TEST_DESK1_EMAIL;
    const password = process.env.TEST_DESK1_PASSWORD;
    test.skip(!email || !password, 'Desk 1 credentials not configured');

    await signInOnPage(page, email!, password!);
    await expect(page).toHaveURL(/\/desk$/);
    await expect(
      page.getByRole('heading', { name: 'Front Desk Workspace' }),
    ).toBeVisible();

    // Survives browser refresh
    await page.reload();
    await expect(page).toHaveURL(/\/desk$/);
    await expect(
      page.getByRole('heading', { name: 'Front Desk Workspace' }),
    ).toBeVisible();

    // Desk cannot access /doctor
    await page.goto('/doctor');
    await expect(page).toHaveURL(/\/desk$/);

    // Sign out
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('desk2 logs into /desk', async ({ page }) => {
    const email = process.env.TEST_DESK2_EMAIL;
    const password = process.env.TEST_DESK2_PASSWORD;
    test.skip(!email || !password, 'Desk 2 credentials not configured');

    await signInOnPage(page, email!, password!);
    await expect(page).toHaveURL(/\/desk$/);
    await page.getByRole('button', { name: 'Sign out' }).click();
  });

  test('doctor1 logs into /doctor, sees Doctor 1 label, survives refresh, cannot access /desk, and signs out', async ({
    page,
  }) => {
    const email = process.env.TEST_DOC1_EMAIL;
    const password = process.env.TEST_DOC1_PASSWORD;
    test.skip(!email || !password, 'Doctor 1 credentials not configured');

    await signInOnPage(page, email!, password!);
    await expect(page).toHaveURL(/\/doctor$/);
    await expect(
      page.getByRole('heading', { name: 'Doctor Queue Workspace' }),
    ).toBeVisible();
    await expect(page.getByText('Doctor 1').first()).toBeVisible();

    // Survives browser refresh
    await page.reload();
    await expect(page).toHaveURL(/\/doctor$/);

    // Doctor cannot access /desk
    await page.goto('/desk');
    await expect(page).toHaveURL(/\/doctor$/);

    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('doctor2 logs into /doctor and sees Doctor 2 label', async ({ page }) => {
    const email = process.env.TEST_DOC2_EMAIL;
    const password = process.env.TEST_DOC2_PASSWORD;
    test.skip(!email || !password, 'Doctor 2 credentials not configured');

    await signInOnPage(page, email!, password!);
    await expect(page).toHaveURL(/\/doctor$/);
    await expect(page.getByText('Doctor 2').first()).toBeVisible();
    await page.getByRole('button', { name: 'Sign out' }).click();
  });

  test('unprofiled user receives Access Denied and cannot reach /desk or /doctor', async ({
    page,
  }) => {
    const email = process.env.TEST_UNPROFILED_EMAIL;
    const password = process.env.TEST_UNPROFILED_PASSWORD;
    test.skip(!email || !password, 'Unprofiled credentials not configured');

    await signInOnPage(page, email!, password!);
    await expect(
      page.getByRole('heading', { name: 'Staff profile not authorized' }),
    ).toBeVisible();

    await page.goto('/desk');
    await expect(
      page.getByRole('heading', { name: 'Staff profile not authorized' }),
    ).toBeVisible();

    await page.goto('/doctor');
    await expect(
      page.getByRole('heading', { name: 'Staff profile not authorized' }),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });
});
