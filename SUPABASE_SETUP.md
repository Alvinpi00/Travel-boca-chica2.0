# Conectar la web a Supabase (reservas, comprobantes y disponibilidad)

La aplicación **ya está conectada** a Supabase con la URL y la publishable key que proporcionaste (guardadas en `.env.local`). Sin credenciales funciona con datos locales (`localStorage`), pero con Supabase las reservas y los cupos son reales y compartidos. Para completar todas las funciones vigentes (Storage de comprobantes, extras, puntos y panel de administrador) hay que ejecutar el SQL de abajo una sola vez. Los módulos de guía local y aliados fueron retirados; sus tablas se conservan solo como esquema heredado.

## 1. Datos que necesito (para dejarlo funcionando)

Entra a https://supabase.com/dashboard → tu proyecto → **Project Settings → API** y copia:

- **Project URL** (`https://xxxx.supabase.co`)
- **anon / public key** (`eyJhbGci...`)

Con esos dos valores completo `.env.local` y reinicio el servidor. Si prefieres hacerlo tú:

```bash
cp .env.example .env.local
# edita .env.local con URL y ANON KEY reales
npm run dev
```

> No uses la `service_role` key en el navegador. La anon key es pública y segura con RLS.

## 2. Ejecutar el SQL

En el panel de Supabase abre **SQL Editor → New query**, pega todo el contenido de
[`supabase/schema.sql`](./supabase/schema.sql) y pulsa **Run**. Después ejecuta
[`supabase/hardening.sql`](./supabase/hardening.sql) para activar RLS, la consulta
segura de reservas y la validación de montos. Por último ejecuta
[`supabase/tour_approval.sql`](./supabase/tour_approval.sql) para el flujo de paquetes. Ejecuta también
[`supabase/clients_directory_fix.sql`](./supabase/clients_directory_fix.sql): crea la RPC que guarda las fichas de cliente (incluye ID automático y evita duplicados), da permisos al equipo para verlas/editarlas y las añade a Realtime. Sin este script los clientes registrados desde la web o desde el panel no se persisten y el directorio parece vacío. Por último, [`supabase/points_expiry_60.sql`](./supabase/points_expiry_60.sql) acorta a **60 días** la caducidad de las acumulaciones ya existentes (los puntos nuevos ya se crean con 60 días desde la app) y actualiza las funciones de saldo/vencimiento para que los puntos devueltos al rechazar o cancelar una reserva también caduquen a los 60 días. Para que el administrador pueda asignar operadores con contraseña temporal ejecuta [`supabase/staff_management.sql`](./supabase/staff_management.sql) (vuelve a ejecutarlo tras una actualización para crear/actualizar las RPC de alta, suspensión y eliminación de personal). Si el login dice "sesión iniciada" pero no cambia la vista, ejecuta también [`supabase/auth_profiles_fix.sql`](./supabase/auth_profiles_fix.sql) (políticas de `profiles`para la sesión autenticada).

Ese script:

- crea `bookings` y `clients` si no existen;
- agrega todas las columnas que usa la web (`comprobante_url`, `comprobante_nombre`, `comprobante_tipo`, `pagos`, `user_id`, extras, puntos, etc.);
- habilita `PayPal` en `metodo_pago`;
- amplía los estados para `pendiente_validacion`;
- crea el bucket público **`comprobantes`** y sus políticas de subida/lectura;
- crea policies para que el visitante pueda insertar su reserva y su cliente con la anon key;
- siembra islas y extras (las recomendaciones y aliados quedan como datos heredados no consumidos por la app).

Si tu proyecto ya tenía tablas creadas, el script es **incremental** (`CREATE TABLE IF NOT EXISTS` / `ADD COLUMN IF NOT EXISTS`), así que no borra datos.

## 3. Verificación rápida

1. Reserva desde la web: elige tour, fecha, pasajeros, paga por Yappy / ACH / PayPal y sube la captura.
2. La reserva aparece en el panel del administrador en **Validación de comprobantes** con estado *Pendiente de validación*.
3. El administrador asigna lancha + guía y confirma: la reserva pasa a *Confirmada* y se abre WhatsApp con la factura/resumen para el cliente.
4. El cliente consulta con código + teléfono en **Consultar reserva** y descarga su factura/PDF y su QR.

## 4. WhatsApp

Los enlaces usan `https://wa.me/50762159610` (número real del negocio). Para **enviar** mensajes automáticos sin abrir el navegador se necesita WhatsApp Business API o un proveedor (Meta Cloud API / Twilio / Manychat). Hoy la confirmación abre WhatsApp con el resumen ya redactado para que el administrador lo envíe con un clic.

## 5. Estado actual del proyecto

- ✅ URL y publishable key de Supabase ya configuradas en `.env.local`.
- ✅ Reservas, clientes, tours, lanchas y guías **ya se guardan y leen desde Supabase** (verificado con una reserva real: estado `pendiente_validacion` y comprobante adjunto).
- ✅ Flujo completo de reserva, comprobante obligatorio y validación.
- ✅ Factura única en pantalla, PDF, QR y consulta por código + teléfono.
- ✅ Cupos por tour + fecha + hora; fechas pasadas bloqueadas.
- ✅ PayPal, Yappy y ACH con datos reales (Banco General / Ahorros / ALEXIS ORLANDO PUPIRO PIMENTEL / 0446963977451 y PayPal pimentelalvin1@gmail.com).
- ⏳ **Pendiente de ejecutar el SQL de arriba** en el proyecto actual: faltan columnas nuevas en `bookings` (`comprobante_tipo`, `pagos`, `user_id`, etc.), las tablas `islands`, `tour_extras`, `profiles`, `loyalty_transactions` y el bucket `comprobantes` (`partners` y `local_recommendations` son heredadas y ya no se usan). Mientras tanto la app usa datos locales para esas secciones y guarda los comprobantes dentro de la reserva; no se pierde ninguna reserva.
- ⏳ Para que el **panel de administración** sea accesible hay que crear un usuario en Supabase Auth y darle `rol = 'administrador'` en `public.profiles` (el SQL crea la tabla y el trigger de perfil).
