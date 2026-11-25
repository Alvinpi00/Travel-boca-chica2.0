# Inventario de funcionalidades — estado real

**Clasificación usada:**  
1 = Implementada y operativa · 2 = Implementada parcialmente · 3 = Interfaz visual sin funcionamiento completo · 4 = No implementada · 5 = Planificada/futura.

La evidencia se expresa como `ruta:línea` aproximada sobre el código actual. No se asume funcionamiento solo por existencia de texto en pantalla.

---

## 1. Portal público / turista

| ID | Funcionalidad | Actor | Módulo / componentes | Operaciones y tablas | Estado | Evidencia |
|---|---|---|---|---|---|---|
| F-01 | Inicio editorial full-bleed y navegación | Turista | `App.tsx:13-60`, `InteractivePrototype.tsx:4450-4520,5178-5476` | Scroll reveal, barra de progreso, enlaces a Tours/Consulta/Guía/Login | 1 | `captures/despues-hero.png` |
| F-02 | Explorar catálogo de tours publicados | Turista | `InteractivePrototype.tsx:5477-5579`; `toursPublicos` en `:657-659` | SELECT `tours` vía RLS pública; filtra `estado_publicacion='publicado'` | 1 | `captures/despues-tour-modal.png` |
| F-03 | Abrir ficha/detalle del tour al tocar tarjeta | Turista | Modal en `InteractivePrototype.tsx:11300-11350` | Muestra carrusel, precios, inclusión, capacidad | 1 | `id="tour-detail-modal"` |
| F-04 | Reserva pública con pago y comprobante obligatorio | Turista | `InteractivePrototype.tsx:5580-6037` | `validarComprobante`, upload a Storage (o dataURL), INSERT `bookings` con `pendiente_validacion` | 1 | `:723-777`, `:782-880` |
| F-05 | Disponibilidad por tour+fecha+hora | Turista/Operador | `src/lib/bookingRules.ts:34-60` | Cuenta bookings no cancelados para la misma salida | 1 | `tests/tbc-validation.spec.ts:39` |
| F-06 | Fecha futura obligatoria | Turista | `bookingRules.ts:21-28`, input `min` en formulario | Bloquea fechas pasadas | 1 | `tests/tbc-validation.spec.ts:18` |
| F-07 | Factura única con QR, PDF y WhatsApp | Turista | `InteractivePrototype.tsx:6038-6179`, `QRReservation.tsx`, `generateInvoicePDF :2818` | jsPDF dinámico, QR con `qrcode`, enlace wa.me | 1 | `captures/despues-factura.png` |
| F-08 | Consultar reserva por código + teléfono exactos | Turista | `InteractivePrototype.tsx:1547-1604` | RPC `track_reserva`; fallback local con coincidencia exacta de dígitos | 1 | `tests/tbc-validation.spec.ts:63` |
| F-09 | Registro público de cuenta | Turista | `RegistroView.tsx:12-95` | `supabase.auth.signUp`; trigger crea `profiles` | 1 | `tests/tbc-smoke.spec.ts:131` |
| F-10 | Iniciar sesión con roles | Cliente/Staff | `InteractivePrototype.tsx:4908-5075` | `signInWithPassword`, SELECT `profiles`, setPersona | 1 | Verificado con 4 cuentas reales |
| F-11 | Recuperación de contraseña por enlace | Cualquiera | `InteractivePrototype.tsx:3830-3860,4590-4775` | `resetPasswordForEmail`, detección de hash/`code`, `updateUser`, Gmail SMTP | 1 | HTTP 200 en correos externos |
| F-12 | Ojo de contraseña en login/registro/cambio | Cualquiera | `InteractivePrototype.tsx:145-146,5140`, `RegistroView.tsx:2,166-200` | Alternar type password/text | 1 | `captures/despues-login.png` |
| F-13 | Mini perfil con puntos y viajes | Cliente | `MiniProfile.tsx`, `InteractivePrototype.tsx:4510-4530` | Muestra puntos, viajes, crédito, cerrar sesión | 1 | Requiere sesión |
| F-14 | Mis Puntos: saldo, movimientos, reservas | Cliente | `MisPuntosView.tsx`, `InteractivePrototype.tsx:5118-5130` | SELECT `profiles` y `loyalty_transactions` | 2 | El filtro de reservas depende del estado local; tras recargar puede quedar vacío |
| F-15 | Canjear puntos en la reserva | Cliente | `InteractivePrototype.tsx:657-686,5750-5790,3193-3270` | Descuento al confirmar, movimientos `canjeado`/`acumulado`, UPDATE `profiles` | 1 | Verificado en código; movimientos vivos = 0 |
| F-16 | Guía local (hoteles/restaurantes) | Turista | Componente y pestaña eliminados | Ya no consume `local_recommendations` ni datos mock | 6 | Retirada el 25/11/2026 por decisión del producto |
| F-17 | Extras del tour (jet ski, snorkel, etc.) | Turista | `ExtrasSelector.tsx`, `tour_extras` | SELECT `tour_extras` con fallback a mock | 1 | `InteractivePrototype.tsx:3748-3773` |
| F-18 | Enviar factura por correo | Operador | Modal factura `:10309-10332` | Abre `mailto:`; no envío automático real | 3 |PDF sí se genera; correo depende del cliente de correo |
| F-19 | Enviar factura por WhatsApp | Operador | Modal factura `:10284-10307`, `handleConfirmValidation :3230-3265` | Abre `api.whatsapp.com/send`; no API de WhatsApp | 2 | Mensaje queda redactado para enviar |

---

## 2. Back office / operación

| ID | Funcionalidad | Actor | Módulo / componentes | Operaciones y tablas | Estado | Evidencia |
|---|---|---|---|---|---|---|
| F-20 | Panel del operador (dashboard/validación/agenda/nueva reserva/clientes/paquetes) | Operador | `InteractivePrototype.tsx:6511-7981` | SELECT/UPDATE `bookings`, `clients`, `boats`, `guides`, `tours` | 1 | `:6498-6610` |
| F-21 | Panel del administrador (dashboard/validación/agenda/nueva reserva/clientes/reportes/recursos) | Administrador | `InteractivePrototype.tsx:7982-10140` | Igual que operador + reportes + recursos + personal | 1 | `:7982-8080` |
| F-22 | Registrar reserva manual | Operador/Admin | `handleManualBookingSubmit :2568-2783` | INSERT `bookings`, comprobante opcional, cupos | 1 | |
| F-23 | Validar comprobantes y confirmar | Operador/Admin | `handleSelectValidation :3010`, `handleConfirmValidation :3124` | UPDATE `bookings`, asigna lancha/guía, abre WhatsApp | 1 | |
| F-24 | Rechazar comprobante | Operador/Admin | `handleRejectValidation :3371` | UPDATE `bookings` a `pendiente_pago`, limpia comprobante | 1 | |
| F-25 | Editar / cancelar reserva | Staff | `handleStartEditBooking :3424`, `handleSaveEditBooking :3452`, `handleCancelBooking :1636` | UPDATE `bookings`, revalida cupos, revierte puntos | 1 | |
| F-26 | Registrar pagos parciales y saldar | Operador/Admin | `handleRecordOperatorPayment :1085`, `handleSettlePendingBalance :1709` | UPDATE `bookings.pagos`, `abono`, `saldo_pendiente` | 1 | |
| F-27 | Directorio de clientes con columna de puntos | Staff | `InteractivePrototype.tsx:7436-7570,10140-10140` | SELECT `clients` + `profiles` (policy `profiles_staff_read`) | 1 | |
| F-28 | Alta de personal con contraseña temporal | Administrador | `handleCrearStaff :2509-2540`, RPC `crear_usuario_staff` | INSERT `auth.users` + `profiles`, flag de cambio obligatorio | 1 | Verificado con cuenta de prueba |
| F-29 | Edición/desactivación de usuarios | Admin | `interfaz de recursos/clientes` | No hay UI para UPDATE `profiles.activo` ni rol desde el panel | 4 | El PDF lo describe (CU-015) |
| F-30 | Proponer paquetes | Operador | `operatorSubTab === 'tours' :7571-7620`, `handleCreateTour :2314` | INSERT `tours` con `pendiente_aprobacion` | 1 | `tour_approval.sql` |
| F-31 | Publicar / rechazar paquetes | Administrador | `handleReviewTour :2467-2508`, panel recursos `:8866+` | UPDATE `tours.estado_publicacion` | 1 | |
| F-32 | Gestionar lanchas y guías (CRUD + estado) | Admin | `handleCreateBoat :2023`, `handleCreateGuide :2063`, `handleDelete*` | INSERT/UPDATE/DELETE `boats`/`guides`; con indicador de conflictos | 1 | |
| F-33 | Cola offline de sync para flota | Admin | `queueOfflineSync :158-176`, `triggerQueueSync :178-225` | Reintenta INSERT/UPDATE/DELETE cada 10 s y al event 'online' | 2 | Solo cubre boats/guides; no bookings |
| F-34 | Reportes (hoy/semana/mes/rango) | Admin | `stats :3597-3685`, UI `:8667+` | Agrega `bookings` en estado; fechas calculadas en vivo | 1 | `tests` + código |
| F-35 | Facturación PDF en admin/operador | Staff | `generateInvoicePDF :2818-3010`, modal `:10284+` | jsPDF bajo demanda | 1 | |
| F-36 | Visor de comprobantes con URL firmada | Staff | `abrirComprobante :2784-2800` | `createSignedUrl` (bucket privado) | 1 | |
| F-37 | Portal B2B de aliado | Aliado | Componente y handlers eliminados | Ya no inserta reservas `pendiente_cotizacion` ni usa `partner_id` | 6 | Retirada el 25/11/2026 por decisión del producto |
| F-38 | Gestión logística: asignación de lancha/capitán | Operador/Admin | Formulario de validación `:3124+` | Actualiza `lancha_id`/`guia_id`; detector de conflictos | 1 | |
| F-39 | Prevención de doble asignación en BD | — | Migraciones | No hay índice único en vivo para lancha/fecha/guía; alerta es solo de aplicación | 4 | Pendiente confirmación |
| F-40 | Sincronización Realtime bookings/clients | Staff | `supabase.channel(...) :498-507` | `syncAndSeed()` al cambiar tablas | 1 | |
| F-41 | Visor de especificaciones técnicas (`SpecsViewer`) | — | `SpecsViewer.tsx`, `specsData.ts` | Componente no referenciado en el flujo principal | 4 | Documentación embebida sin uso |
| F-42 | Copiar SQL legacy desde admin (incluye `DISABLE RLS`) | Admin | `InteractivePrototype.tsx:4280-4322` | Botón copia texto al portapapeles, **no ejecuta SQL** | 3 | Riesgo: texto desactualizado |

---

## 3. Resumen por clasificación

| Clasificación | IDs principales |
|---|---|
| 1 — Implementada y operativa | F-01..F-13, F-15, F-17, F-20..F-28, F-30..F-35, F-38, F-40 |
| 2 — Parcial | F-14 (reservas tras recarga), F-19 (WhatsApp por enlace), F-33 (cola offline solo flota) |
| 3 — Interfaz sin funcionamiento completo | F-18 (correo por `mailto:`), F-42 (SQL legacy copiable con `DISABLE RLS`) |
| 4 — No implementada | F-29 (edición/desactivación de usuarios), F-39 (índices DB de doble asignación), F-41 (`SpecsViewer` sin uso en flujo), F-08 de persistencia de historial (ver `modelo_datos.md`) |
| 5 — Planificada | Ninguna funcionalidad nueva registrada; ver `pendientes_confirmacion.md` |
| 6 — Retirada | F-16 (Guía Local), F-37 (portal B2B de aliado) |

> F-42 se clasifica como nivel 3 porque la interfaz existe y copia texto al portapapeles, pero no ejecuta SQL ni forma parte del flujo operativo.
