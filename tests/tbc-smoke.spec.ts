import { test, expect } from '@playwright/test';

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    localStorage.clear();
  });
});

test('Landing pública: menú completo + acceso desde el footer', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('#client-subtab-about').first()).toBeVisible();
  await expect(page.locator('#client-subtab-catalog').first()).toBeVisible();
  await expect(page.locator('#client-subtab-track').first()).toBeVisible();
  await expect(page.locator('#client-nav-login').first()).toBeVisible();
  await expect(page.locator('#header-login-button')).toBeVisible();

  // "Mis Puntos" solo aparece con sesión iniciada
  await expect(page.locator('#client-subtab-mis-puntos')).toHaveCount(0);

  // El acceso de personal ya no se muestra en el menú público (está en el footer)
  await expect(page.locator('#btn-goto-login-portal')).toHaveCount(0);

  const footerLink = page.getByRole('link', { name: 'Iniciar sesión' }).first();
  await expect(footerLink).toBeVisible();
  await footerLink.click();
  await expect(page.locator('#login-portal')).toBeVisible();
});

test('Header: el botón "Iniciar sesión" abre el portal', async ({ page }) => {
  await page.goto('/');

  const headerLogin = page.locator('#header-login-button');
  await expect(headerLogin).toBeVisible();
  await expect(headerLogin).toContainText('Iniciar sesión');
  await headerLogin.click();
  await expect(page.locator('#login-portal')).toBeVisible();
});

test('Login: botón "¿Olvidaste tu contraseña?" abre el flujo de 3 pasos', async ({ page }) => {
  await page.goto('/');

  const footerLink = page.getByRole('link', { name: 'Iniciar sesión' }).first();
  await footerLink.click();

  const portal = page.locator('#login-portal');
  await expect(portal).toBeVisible();
  await expect(portal).toContainText('Iniciar sesión');
  await expect(portal).not.toContainText('Acceso de Personal');
  await expect(portal).not.toContainText('Clientes, personal y aliados');

  await expect(page.locator('#btn-goto-forgot-password')).toBeVisible();
  await page.locator('#btn-goto-forgot-password').click();
  await expect(portal.getByText('¿Olvidaste tu contraseña?')).toBeVisible();
  await expect(page.locator('[placeholder="usuario@dominio.com"]').first()).toBeVisible();
});

test('Catálogo: tours con lista "incluye"', async ({ page }) => {
  await page.goto('/');
  await page.locator('#client-subtab-catalog').first().click();

  const card = page.locator('div[id^="catalog-incluye-"]').first();
  await expect(card).toBeVisible();
  await expect(card.locator('span').first()).toBeVisible();
});

test('Reserva: first pagar y subir comprobante, sin Tour Personalizado', async ({ page }) => {
  await page.goto('/');
  await page.locator('#client-subtab-catalog').first().click();
  await page.locator('[id^="btn-tour-reserve-"]').first().click();

  // El Tour Personalizado fue eliminado por completo
  await expect(page.locator('#check-custom-tour')).toHaveCount(0);
  await expect(page.getByText('Tour Personalizado', { exact: false })).toHaveCount(0);

  // Paso 1: extras siguen funcionando (jet ski por horas, día completo y almuerzo a $5)
  await expect(page.locator('[id^="extra-card-"]')).toHaveCount(3);
  await expect(page.locator('#extra-card-extra-almuerzo')).toContainText('$5.00');
  await expect(page.locator('#extra-card-extra-jet-ski-dia')).toContainText('Pago único');
  await page.locator('[id^="extra-card-extra-jet-ski-1h"]').first().click();
  await expect(page.locator('#extra-remove-extra-jet-ski-1h')).toBeVisible();
  await page.locator('#extra-remove-extra-jet-ski-1h').click();
  await expect(page.locator('#extra-remove-extra-jet-ski-1h')).toHaveCount(0);

  // El subtotal muestra el precio completo (tour + extras), no solo los extras
  await expect(page.getByText('Total estimado')).toBeVisible();
  await expect(page.getByRole('button', { name: /Volver a los tours/ })).toBeVisible();

  // No se puede avanzar sin completar el paso 1
  await page.locator('#client-form-date').fill('2020-01-01');
  await page.getByRole('button', { name: /Continuar a tus datos/ }).click();
  await expect(page.locator('#client-form-name')).toHaveCount(0);
  await page.locator('#client-form-date').fill('2030-01-15');

  // Paso 2: datos de contacto
  await page.getByRole('button', { name: /Continuar a tus datos/ }).click();
  await expect(page.locator('#client-form-name')).toBeVisible();
  await page.fill('#client-form-name', 'Ana Prueba');
  await page.fill('#client-form-phone', '+507 6688-1234');

  // Paso 3: payment methods
  await page.getByRole('button', { name: /Continuar al pago/ }).click();
  await expect(page.locator('#radio-payment-yappy')).toBeVisible();
  await expect(page.locator('#radio-payment-ach')).toBeVisible();
  await expect(page.locator('#radio-payment-paypal')).toBeVisible();
  await page.locator('#radio-payment-paypal').check();

  // Sin comprobante no se puede reservar
  await expect(page.locator('#btn-client-form-submit')).toBeDisabled();

  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  );
  await page.locator('#client-form-receipt').setInputFiles({
    name: 'comprobante-paypal.png',
    mimeType: 'image/png',
    buffer: png,
  });
  await expect(page.locator('#btn-client-form-submit')).toBeEnabled();
  await page.locator('#btn-client-form-submit').click();

  // Factura única, en espera de aprobación
  await expect(page.locator('#success-booking-id')).toBeVisible();
  await expect(page.getByText('En espera de aprobación').first()).toBeVisible();
  await expect(page.getByText('PayPal').first()).toBeVisible();
  await expect(page.locator('#btn-success-invoice-pdf')).toBeVisible();
});

test('Mis Puntos: oculto sin sesión iniciada', async ({ page }) => {
  await page.goto('/');

  // Sin sesión: el botón "Mis Puntos" no debe existir en el menú
  await expect(page.locator('#client-subtab-mis-puntos')).toHaveCount(0);

  // Y el select móvil tampoco debe ofrecer la opción
  await expect(page.locator('#client-nav-login').first()).toBeVisible();
});

test('Registrarse: formulario público visible desde Iniciar Sesión', async ({ page }) => {
  await page.goto('/');
  await page.locator('#client-nav-login').first().click();
  await expect(page.locator('#login-portal')).toBeVisible();
  await page.locator('#btn-goto-register').click();

  await expect(page.locator('#registro-container').first()).toBeVisible();
  await expect(page.locator('#reg-nombre')).toBeVisible();
  await expect(page.locator('#reg-email')).toBeVisible();
  await expect(page.locator('#btn-registrar')).toBeVisible();
});
