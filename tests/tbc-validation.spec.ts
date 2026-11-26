import { test, expect } from '@playwright/test';

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => localStorage.clear());
});

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

async function irAlFormulario(page: import('@playwright/test').Page) {
  await page.goto('/');
  await page.locator('#client-subtab-catalog').first().click();
  await page.locator('[id^="btn-tour-reserve-"]').first().click();
}

async function avanzarAPago(page: import('@playwright/test').Page, nombre = 'Ana Prueba', telefono = '+507 6688-1234') {
  await page.getByRole('button', { name: /Continuar a tus datos/ }).click();
  await page.fill('#client-form-name', nombre);
  await page.fill('#client-form-phone', telefono);
  await page.getByRole('button', { name: /Continuar al pago/ }).click();
}

test('rechaza fecha pasada antes de permitir avanzar', async ({ page }) => {
  await irAlFormulario(page);
  await page.locator('#client-form-date').fill('2020-01-01');
  await expect(page.locator('#client-form-date')).toHaveJSProperty('validity.valid', false);
  await page.getByRole('button', { name: /Continuar a tus datos/ }).click();

  await expect(page.locator('#client-form-name')).toHaveCount(0);
  await expect(page.getByText('Selecciona una fecha válida')).toBeVisible();
  await expect(page.locator('#success-booking-id')).toHaveCount(0);
});

test('rechaza comprobante con formato inválido', async ({ page }) => {
  await irAlFormulario(page);
  await avanzarAPago(page);
  await page.locator('#client-form-receipt').setInputFiles({ name: 'nota.txt', mimeType: 'text/plain', buffer: Buffer.from('no es imagen') });

  await expect(page.locator('#custom-toast-container')).toContainText('Formato no válido');
  await expect(page.locator('#btn-client-form-submit')).toBeDisabled();
});

test('permite reservar aunque se supere la capacidad publicada', async ({ page }) => {
  await irAlFormulario(page);
  await page.fill('#client-form-adults', '20');
  await page.getByRole('button', { name: /Continuar a tus datos/ }).click();
  await page.fill('#client-form-name', 'Ana Prueba');
  await page.fill('#client-form-phone', '+507 6688-1234');
  await page.getByRole('button', { name: /Continuar al pago/ }).click();
  await page.locator('#client-form-receipt').setInputFiles({ name: 'comprobante.png', mimeType: 'image/png', buffer: PNG });
  await page.locator('#btn-client-form-submit').click();

  await expect(page.locator('#success-booking-id')).toBeVisible();
});

test('el catálogo oculta paquetes que no están publicados', async ({ page }) => {
  await page.addInitScript(() => {
    const publico = {
      id: 'tour-publico', nombre: 'Tour Público QA', descripcion: 'Visible', duracion: '1 día',
      precioAdulto: 25, precioNino: 10, capacidadMax: 10, imagen: '/ig/ig9.jpg',
      estadoPublicacion: 'publicado',
    };
    const pendiente = { ...publico, id: 'tour-pendiente', nombre: 'Tour Pendiente QA', estadoPublicacion: 'pendiente_aprobacion' };
    localStorage.setItem('tbc_tours_prod', JSON.stringify([publico, pendiente]));
  });
  await page.goto('/');
  await page.locator('#client-subtab-catalog').first().click();
  await expect(page.getByText('Tour Público QA').first()).toBeVisible();
  await expect(page.getByText('Tour Pendiente QA')).toHaveCount(0);
});

test('la consulta funciona solo con el código de reserva', async ({ page }) => {
  await irAlFormulario(page);
  await avanzarAPago(page, 'Ana Consulta', '+507 6688-4321');
  await page.locator('#client-form-receipt').setInputFiles({ name: 'comprobante.png', mimeType: 'image/png', buffer: PNG });
  await page.locator('#btn-client-form-submit').click();
  await expect(page.locator('#success-booking-id')).toBeVisible();
  const id = (await page.locator('#success-booking-id').innerText()).trim();

  await page.locator('#btn-goto-track-success').click();
  await expect(page.locator('#search-booking-phone')).toHaveCount(0);

  await page.fill('#search-booking-code', 'TBC-0000-0000');
  await page.locator('#btn-search-booking-submit').click();
  await expect(page.getByText('No se encontró ninguna reserva')).toBeVisible();

  await page.fill('#search-booking-code', id);
  await page.locator('#btn-search-booking-submit').click();
  await expect(page.locator('#tracked-booking-result')).toBeVisible();
});
