# Modelo de datos

> **Nota de vigencia (25/11/2026):** los módulos de aliados y guía local fueron retirados. Las tablas `partners` y `local_recommendations`, la columna `partner_id` y el valor de rol `aliado` permanecen en el esquema como elementos heredados, pero ya no son consumidos por la aplicación.
 verificado — Travel Boca Chica

**Estado:** auditoría, no documento definitivo de arquitectura.  
**Fuentes:** migraciones en `supabase/*.sql`, tipos en `src/types.ts`, mapeo en `src/components/InteractivePrototype.tsx:390-430`, y consulta en vivo ejecutada en el proyecto Supabase `jjtmlehjfnryxmloqfhp` (`information_schema`, `pg_policies`, `pg_proc`, `pg_trigger`, `storage.buckets`).

> Limitación declarada: se tuvo acceso de lectura al proyecto Supabase mediante la sesión del dashboard. No se modificó ningún dato ni configuración durante la auditoría. Las consultas en vivo se ejecutaron en el SQL Editor y solo leyeron metadatos/count.

---

## 1. Inventario de tablas (esquema `public`)

Columnas obtenidas en vivo (`information_schema.columns`). TiposPG abreviados.

### 1.1 `profiles`

| Columna | Tipo | Observaciones |
|---|---|---|
| `id` | uuid | PK; referencia a `auth.users(id)` según `schema.sql:74-85` |
| `nombre` | text | nullable |
| `telefono` | text | nullable |
| `email` | text | único según migración; usado para emparejar clientes |
| `rol` | text | `CHECK rol IN ('cliente','aliado','operador','administrador')` |
| `partner_id` | uuid | FK a `partners(id)` (columna heredada; no consumida por la app) |
| `activo` | boolean | default true |
| `puntos_totales` | integer | default 0, `CHECK >= 0` |
| `created_at` | timestamptz | default now() |
| `debe_cambiar_contrasena` | boolean | añadida por `staff_management.sql:7-8` |

Cantidad viva por rol al momento de la auditoría: administrador 3, aliado 1, cliente 2, operador 3 (9 perfiles). Tras la depuración solicitada el 25/11/2026 queda **1 perfil**: `administrador` para `pimentelalvin1@gmail.com`. Las cuentas de prueba fueron eliminadas.

### 1.2 `clients`

| Columna | Tipo | Observaciones |
|---|---|---|
| `id` | **bigint** | PK (la migración base define TEXT; el esquema vivo es bigint) |
| `nombre` | text | |
| `telefono` | text | usado como clave de negocio para historicidad |
| `email` | text | |
| `created_at` | timestamptz | el código lo mapea a `fechaRegistro` |

Registros vivos: 8.

### 1.3 `tours`

| Columna | Tipo | Observaciones |
|---|---|---|
| `id` | text | PK |
| `nombre`, `descripcion`, `duracion` | text | |
| `precio_adulto`, `precio_nino` | numeric | precios reales |
| `capacidad_maxima` | integer | cupos globales por tour |
| `imagen` | text | imagen principal |
| `created_at` | timestamptz | |
| `imagenes` | ARRAY | carrusel |
| `incluye` | ARRAY | lista editable |
| `activo` | boolean | |
| `estado_publicacion` | text | `borrador|pendiente_aprobacion|publicado|rechazado` (`tour_approval.sql`) |
| `motivo_rechazo` | text | |
| `propuesto_por`, `revisado_por` | uuid | FK a `profiles` |
| `revisado_at` | timestamptz | |

Registros vivos: 4 (todos `publicado`).

### 1.4 `boats`

`id text PK`, `nombre text`, `capacidad integer`, `estado text`, `created_at timestamptz`. Registros vivos: 4.

### 1.5 `guides`

`id text PK`, `nombre text`, `estado text`, `created_at timestamptz`. Registros vivos: 3.

### 1.6 `bookings`

| Columna | Tipo | Observaciones |
|---|---|---|
| `id` | text | PK; códigos nuevos `TBC-XXXX-XXXX` generados en frontend; se conservan los históricos `TBC-NNNN` |
| `client_id` | **bigint** | relación lógica con `clients.id`; FK no verificada en vivo |
| `nombre_cliente`, `telefono_cliente`, `email_cliente` | text | snapshot del cliente al reservar |
| `tour_id` | text | relación lógica; sin FK verificada |
| `fecha_tour` | **text** | se almacena como `YYYY-MM-DD`; en el PDF se describe como DATE |
| `hora_salida` | text | `HH:mm` |
| `cantidad_adultos`, `cantidad_ninos` | integer | |
| `costo_total`, `abono`, `saldo_pendiente` | numeric | validados por trigger |
| `estado` | text | CHECK con 5 estados (ver §3) |
| `metodo_pago` | text | CHECK `ACH|Yappy|PayPal|Efectivo` |
| `comprobante_url`, `comprobante_nombre`, `comprobante_tipo` | text | archivo o dataURL; bucket privado |
| `pagos` | jsonb | historial de pagos |
| `lancha_id`, `guia_id` | text |作為ignación logística (sin FK verificada) |
| `mensaje_rechazo`, `mensaje_confirmacion` | text | |
| `created_at` | timestamptz | el código lo mapea a `fechaCreacion` |
| `is_custom`, `custom_tour_name`, `custom_precio_adulto`, `custom_precio_nino` | — | columnas heredadas del antiguo “Tour Personalizado”, hoy no usadas en UI |
| `comprobante_tipo` | text | |
| `user_id`, `partner_id` | uuid | FK según migraciones |
| `islas_seleccionadas` | ARRAY | heredado, hoy no usado en UI |
| `extras_seleccionados` | jsonb | |
| `puntos_ganados`, `puntos_usados` | integer | fidelización |
| `descuento_puntos` | numeric | |
| `punto_recogida` | text | usado por B2B |

Registros vivos: 7.

> **No existe en vivo** la columna `historial_cambios` (sí aparece en `supabase/schema.sql:46` y en el tipo `Booking.historialCambios`). El historial se mantiene solo en el estado local de React y en `pagos`/`mensajeConfirmacion`.

### 1.7 Otras tablas

- `loyalty_transactions`: `id uuid PK`, `user_id uuid FK`, `booking_id text FK`, `puntos integer`, `tipo text`, `descripcion text`, `created_at timestamptz`. Registros vivos: 0.
- `partners`: `id uuid PK`, `nombre`, `codigo_ref`, `tipo_incentivo`, `valor_incentivo`, `contacto`, `activo` (tabla heredada; no consumida por la app).
- `islands`: `id text PK`, `nombre`, `zona`, `recargo_ruta`, `descripcion`, `activo`.
- `tour_extras`: `id text PK`, `nombre`, `descripcion`, `precio`, `tipo_cobro`, `nota_operativa`, `activo`.
- `local_recommendations`: `id text PK`, `tipo`, `nombre`, `zona`, `distancia_muelle`, `rango_precio`, `descripcion`, `imagen`, `whatsapp`, `maps_url`, `activo` (tabla heredada; no consumida por la app).

---

## 2. Relaciones

Relaciones confirmadas por FK en migraciones: `profiles.id → auth.users.id`, `profiles.partner_id → partners.id`, `loyalty_transactions.user_id → profiles.id`, `loyalty_transactions.booking_id → bookings.id`, `bookings.user_id → profiles.id`, `bookings.partner_id → partners.id`, `tours.propuesto_por / revisado_por → profiles.id`.

Relaciones lógicas usadas por el código sin FK verificada: `bookings.client_id ↔ clients.id`, `bookings.tour_id ↔ tours.id`, `bookings.lancha_id ↔ boats.id`, `bookings.guia_id ↔ guides.id`.

Diagrama editable: `diagramas/07_entidad_relacion.mmd`.

---

## 3. Restricciones e índices

- `bookings.estado`: `pendiente_cotizacion | pendiente_pago | pendiente_validacion | confirmada | cancelada` (`schema.sql:193-203`).
- `bookings.metodo_pago`: `ACH | Yappy | PayPal | Efectivo` (`schema.sql:315-321`).
- `tours.estado_publicacion`: `borrador | pendiente_aprobacion | publicado | rechazado` (`tour_approval.sql:7-9`).
- `profiles.rol` usado por la app: `cliente | operador | administrador` (el valor `aliado` queda solo en la restricción histórica de la BD).
- Índices definidos en migraciones: `idx_bookings_user_id`, `idx_bookings_estado`, `idx_loyalty_transactions_user_id`, `idx_tours_estado_publicacion`.
- No se verificaron vistas SQL en el proyecto; el código no consulta ninguna vista.

---

## 4. Funciones y triggers (verificados en vivo)

Funciones en `public`: `crear_usuario_staff`, `es_staff`, `handle_new_user`, `prevent_role_escalation`, `track_reserva`, `validate_booking_amounts`.

Triggers en `public`: `profiles_prevent_role_escalation` (antes de UPDATE en `profiles`), `bookings_validate_amounts` (INSERT/UPDATE de montos en `bookings`). El trigger `on_auth_user_created` vive en el esquema `auth` y no aparece en la consulta de `public`, pero está definido en `schema.sql:152-154`.

Responsabilidades:
- `track_reserva(codigo)`: SECURITY DEFINER, devuelve JSON con la reserva solo si coincide el código (`hardening.sql:76-117`).
- `es_staff(uid)`: SECURITY DEFINER, evita recursión RLS al consultar roles (`auth_profiles_fix.sql:31-39`).
- `crear_usuario_staff(...)`: SECURITY DEFINER, crea usuario en `auth.users` y perfil con `debe_cambiar_contrasena=true`; solo administrador (`staff_management.sql`).
- `validate_booking_amounts()`: impide montos negativos, exige al menos 1 adulto y limita el total frente al precio del tour; recalcula `saldo_pendiente`.
- `prevent_role_escalation()`: impide que un usuario cambie su propio rol.

---

## 5. RLS y políticas (verificado en vivo)

23 políticas. Resumen por tabla:

| Tabla | Políticas |
|---|---|
| `bookings` | `bookings_delete_admin` (DELETE authenticated), `bookings_insert_auth`, `bookings_insert_public` (INSERT anon), `bookings_public_insert` (INSERT anon, duplicada), `bookings_select_own` (SELECT anon; inactiva por REVOKE), `bookings_select_staff` (SELECT authenticated), `bookings_update_staff` (UPDATE authenticated) |
| `clients` | `clients_insert_public`, `clients_public_insert` (duplicadas), `clients_select_staff` |
| `profiles` | `profiles_select_self` (anon+authenticated), `profiles_update_self`, `profiles_staff_read` (authenticated) |
| `tours` | `tours_public_read` (anon), `tours_client_read`, `tours_admin_all` (ALL), `tours_operator_insert`, `tours_operator_update` |
| `loyalty_transactions` | `loyalty_select_self` (anon+authenticated) |
| `islands`, `tour_extras`, `local_recommendations`, `partners` | `*_public_read` (public) |

Además: `REVOKE SELECT ON public.bookings FROM anon` y `REVOKE SELECT ON public.clients FROM anon` (`hardening.sql:15-16`). Verificación directa: `GET /rest/v1/bookings` con clave anon devuelve 401/permission denied; `POST /rest/v1/rpc/track_reserva` con `{"p_codigo":"TBC-..."}` devuelve 200 con los datos correctos.

Duplicidades a documentar: `bookings_insert_public` + `bookings_public_insert`; `clients_insert_public` + `clients_public_insert`; `bookings_select_own` queda inactiva pero sigue declarada.

---

## 6. Storage

Bucket `comprobantes`, **privado** (`public=false`, verificado en vivo). Políticas: subida anónima (`comprobantes_anon_upload`) y lectura para personal-autenticado (`comprobantes_staff_read`). El visor admin usa `createSignedUrl(..., 600)` (`InteractivePrototype.tsx:2784-2800`). Si falla Storage, la app guarda la imagen como dataURL dentro de `bookings.comprobante_url` (`InteractivePrototype.tsx:723-777`).

> Incoherencia documental: `SUPABASE_SETUP.md` todavía describe el bucket como público, mientras la política vigente lo hace privado.

---

## 7. Migrations

`supabase/schema.sql`, `hardening.sql`, `tour_approval.sql`, `staff_management.sql`, `auth_profiles_fix.sql`. Todas fueron ejecutadas en el proyecto real durante el trabajo previo y están versionadas. `src/data/schema.sql` y `src/data/specsData.ts` son artefactos históricos/de especificación, no se ejecutan desde la app.
