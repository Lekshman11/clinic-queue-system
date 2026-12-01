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

test.describe('Phase 4 Front-Desk Dashboard', () => {
  test('desk1 registers 1 synthetic patient, views token confirmation & history, filters, and checks mobile layout', async ({
    page,
  }) => {
    const email = process.env.TEST_DESK1_EMAIL;
    const password = process.env.TEST_DESK1_PASSWORD;
    test.skip(!email || !password, 'Desk 1 credentials not configured');

    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await signInOnPage(page, email!, password!);
    await expect(page).toHaveURL(/\/desk$/);

    // Wait for active doctors to load in dropdown
    const doctorSelect = page.getByLabel('Assigned Doctor');
    await expect(doctorSelect.locator('option', { hasText: 'Doctor 1' })).toBeAttached();
    await expect(doctorSelect.locator('option', { hasText: 'Doctor 2' })).toBeAttached();

    // Invalid form submission shows inline errors without issuing a token
    await page.getByLabel('Patient Name', { exact: true }).fill('   ');
    await page.getByLabel('Age (Years)').fill('25');
    await page.getByLabel('Mobile Number').fill('12345');
    await page.getByRole('button', { name: 'Register & Issue Token' }).click();
    await expect(
      page.getByText('Enter a patient name between 1 and 80 characters.'),
    ).toBeVisible();
    await expect(
      page.getByText('Enter a 10-digit numeric mobile number.'),
    ).toBeVisible();

    // Valid synthetic registration (creates 1 synthetic record)
    const uniqueSuffix = String(Date.now()).slice(-4);
    const syntheticName = `Synthetic Desk E2E ${uniqueSuffix}`;
    await page.getByLabel('Patient Name', { exact: true }).fill(syntheticName);
    await page.getByLabel('Age (Years)').fill('29');
    await page.getByLabel('Mobile Number').fill('9876543210');
    await doctorSelect.selectOption({ label: 'Doctor 1' });
    await page.getByRole('button', { name: 'Register & Issue Token' }).click();

    // Database-issued token confirmation displayed
    const issuedTokenEl = page.getByTestId('issued-token');
    await expect(issuedTokenEl).toBeVisible();
    const issuedTokenText = (await issuedTokenEl.textContent())?.trim() ?? '';
    expect(issuedTokenText).toMatch(/^\d{3,}$/);

    // Patient appears in Today's Patient History with Doctor 1
    await expect(page.getByText(syntheticName).first()).toBeVisible();

    // Search and status filtering
    await page.getByPlaceholder(/Search name or token/i).fill(syntheticName);
    await page.getByLabel('Filter by status').selectOption('waiting');
    await expect(page.getByText(syntheticName).first()).toBeVisible();

    await page.getByRole('button', { name: 'Clear filters' }).click();

    // Mobile responsiveness check (no horizontal overflow)
    await page.setViewportSize({ width: 390, height: 844 });
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);

    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('doctor1 is denied access to /desk and redirected to /doctor', async ({
    page,
  }) => {
    const email = process.env.TEST_DOC1_EMAIL;
    const password = process.env.TEST_DOC1_PASSWORD;
    test.skip(!email || !password, 'Doctor 1 credentials not configured');

    await signInOnPage(page, email!, password!);
    await expect(page).toHaveURL(/\/doctor$/);

    await page.goto('/desk');
    await expect(page).toHaveURL(/\/doctor$/);

    await page.getByRole('button', { name: 'Sign out' }).click();
  });
});

