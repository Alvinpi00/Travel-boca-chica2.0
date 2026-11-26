import { test, expect } from '@playwright/test';

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    localStorage.clear();
  });
});

test('Pase de abordaje (QR): aparece en success y track', async ({ page }) => {
  await page.goto('/');
  await page.locator('#client-subtab-catalog').first().click();
  await page.locator('[id^="btn-tour-reserve-"]').first().click();

  await page.locator('#client-form-adults').fill('2');
  await page.getByRole('button', { name: /Continuar a tus datos/ }).click();
  await page.fill('#client-form-name', 'Test User');
  await page.fill('#client-form-phone', '+507 6689-1111');
  await page.fill('#client-form-email', 'test@example.com');
  await page.getByRole('button', { name: /Continuar al pago/ }).click();

  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  );
  await page.locator('#client-form-receipt').setInputFiles({
    name: 'comprobante.png',
    mimeType: 'image/png',
    buffer: png,
  });
  await page.locator('#btn-client-form-submit').click();
  await expect(page.locator('#success-booking-id')).toBeVisible();

  const id = await page.locator('#success-booking-id').first().textContent();
  expect(id).toMatch(/^TBC-[A-Z0-9]{4}-[A-Z0-9]{4}$/);

  // QR en la pantalla de éxito
  await expect(page.locator('#qr-reservation-' + id.trim())).toBeVisible();
  await expect(page.locator('#btn-success-invoice-pdf').first()).toBeVisible();
  await expect(page.locator('#btn-success-whatsapp').first()).toBeVisible();

  // Ir a consultar estado: QR en track
  await page.locator('#btn-goto-track-success').first().click();
  await expect(page.locator('#tracked-booking-result')).toBeVisible();
  await expect(page.locator('#qr-reservation-' + id.trim())).toBeVisible();
  await expect(page.locator('#btn-track-whatsapp').first()).toBeVisible();
});
