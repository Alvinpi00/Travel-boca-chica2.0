# Travel Boca Chica

Web de reservas de pasadías por el Golfo de Chiriquí (Boca Chica, Panamá).

## Arrancar

```bash
npm install
npm run dev
```

## Base de datos

La app funciona sin Supabase usando almacenamiento local, pero para reservas reales hay que conectar Supabase. Ver [SUPABASE_SETUP.md](./SUPABASE_SETUP.md), ejecutar [supabase/schema.sql](./supabase/schema.sql), [supabase/hardening.sql](./supabase/hardening.sql), [supabase/tour_approval.sql](./supabase/tour_approval.sql), [supabase/clients_directory_fix.sql](./supabase/clients_directory_fix.sql) (hace que los clientes registrados se guarden y aparezcan en **Clientes**) y [supabase/points_expiry_60.sql](./supabase/points_expiry_60.sql) (ajusta la vigencia de los puntos existentes a 60 días).

## Flujo de reserva

1. El cliente elige tour, fecha, hora y pasajeros (cupos en tiempo real por salida).
2. Paga el abono del 50% por Yappy, ACH o PayPal y **sube el comprobante en el mismo formulario** (obligatorio).
3. La reserva queda en **espera de aprobación** con su factura y QR.
4. El administrador valida el comprobante, asigna lancha y guía y confirma; se abre WhatsApp con la factura/resumen para enviar al cliente.
5. El cliente consulta su reserva con código + teléfono y descarga su factura/PDF.

## Verificación

```bash
npx tsc --noEmit
npm run build
npx playwright test
```
