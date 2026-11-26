# Auditoría técnica para la actualización del DAS — Travel Boca Chica
> **Nota de vigencia (25/11/2026):** los módulos de aliados/portal B2B y guía local fueron retirados. Las referencias a `partners`, `local_recommendations`, `B2BPortalView`, `GuiaLocalView` y al rol `aliado` en este documento corresponden al estado auditado originalmente y ya no describen la aplicación vigente.


**Tipo de entregable:** auditoría verificable, no documento de arquitectura definitivo.  
**Fecha:** 25 de noviembre de 2026.  
**Alcance:** estado actual del repositorio y del proyecto Supabase/Vercel, contrastado con el DAS histórico de julio de 2026.  
**Regla aplicada:** el código fuente y el sistema en vivo son la evidencia principal; el PDF es referencia histórica.

---

## 1. Metodología y fuentes

1. Se extrajo el texto completo del PDF histórico (39 páginas) con `pypdf`; el modelo no puede leer PDFs directamente, por lo que se trabajó sobre la transcripción temporal.
2. Se inventariaron todos los archivos del repositorio excluyendo `node_modules`, `.git`, `dist` y `test-results`.
3. Se revisaron dependencias, configuraciones, componentes, librerías, tipos, SQL, documentación y pruebas.
4. Se consultó el proyecto Supabase en modo **solo lectura** para verificar esquema vivo, políticas RLS, funciones, triggers, bucket y cantidades de datos.
5. Se ejecutaron las pruebas automatizadas y se revisaron capturas reales en `docs/captures/`.

No se modificó código, configuración, dependencias ni datos de producción durante la auditoría.

**Archivos generados en esta auditoría:**

- `auditoria_tecnica.md` (este documento)
- `inventario_funcionalidades.md`
- `modelo_datos.md`
- `diferencias_versiones.md`
- `pendientes_confirmacion.md`
- `diagramas/*.mmd` (8 diagramas editables Mermaid)

---

## 2. Análisis del DAS anterior

El PDF analizado es `docs/Documento de arquitectura de Software Travel Boca Chica (1).pdf`, titulado *“Travel Boca Chica — Sistema de Gestión de Reservas Turísticas”*, con fecha 6 de julio de 2026 y autores Alvin Pimentel y Ernesto Lezcano. El historial de revisiones registra v0.1 (24/06), v0.5 (01/07) y v1.0 (08/07).

### 2.1 Estructura del documento anterior

1. Historial de revisiones.
2. Arquitectura de software: objetivo, descripción general, definiciones, referencias, actores, entidades, modelo de análisis del negocio, técnicas de recopilación (brainstorming y entrevista), audiencia/persona, definición de arquitectura y tecnologías.
3. Modelo 4+1: vista de casos de uso (diagrama y 19 fichas CU-001..CU-019), vista lógica (interfaces y base de datos).

La estructura académica es válida y debe conservarse; el contenido requiere actualización.

### 2.2 Información de negocio y entrevista

La entrevista al señor Carlos Méndez describe el proceso manual actual: WhatsApp, llamadas, libreta y hojas de cálculo; problemas de duplicidad, reservas incompletas, comprobantes perdidos y falta de reportes. La transcripción completa está en las páginas 7-9 del PDF. **No existe un archivo con esa transcripción en el repositorio**, por lo que se clasifica como *no verificable/requiere confirmación*, aunque los hallazgos siguen siendo antecedentes válidos.

### 2.3 Actores, entidades y técnica de recopilación

- Actores PDF: Turista/Cliente, Operador, Administrador (con herencia Operador→Admin).
- Entidades PDF: Reserva, Tour, Lancha, Capitán, Comprobante de Pago, Factura.
- Técnicas: lluvia de ideas y entrevista.

Clasificación: actores *requieren actualización* (nuevo Aliado y Cliente registrado); entidades *requieren actualización* (nuevas tablas de soporte); técnicas *no verificables* como artefactos, aunque metodológicamente vigentes.

### 2.4 Clasificación global de elementos del PDF

La tabla completa está en `diferencias_versiones.md`. Resumen:

| Clasificación | Elementos principales |
|---|---|
| Vigente | Objetivo del DAS, entidades de negocio base, flujo reserva→pago→validación→factura, estructura de secciones, idioma español |
| Requiere actualización | Descripción general, actores, definiciones, CU-001..CU-019, interfaces, base de datos, tecnologías frontend |
| Obsoleto | Backend Node.js/Express, servidor de aplicación Node, tabla `change_history` como diseño vigente, “sin autorregistro” |
| No verificable | Transcripción de entrevista, notas de brainstorming, capturas originales de Supabase citadas en el PDF |
| Requiere confirmación del equipo | Carlos Méndez como persona activa, nombre canónico Capitán vs Guía, dominio de correo definitivo, responsables reales del tablero |

---

## 3. Auditoría del repositorio

### 3.1 Estructura y responsabilidades

| Ruta | Responsabilidad verificada |
|---|---|
| `src/App.tsx` | Shell de la SPA: header oscuro, footer, scroll reveal, barra de progreso, control de portal de login; 273 líneas |
| `src/components/InteractivePrototype.tsx` | Componente central con casi todo el comportamiento: 11.391 líneas; contiene estados, sincronización Supabase, reservas, validación, puntos, paneles de operador/admin/aliado y modales |
| `src/components/MiniProfile.tsx` | Mini perfil del cliente con puntos, viajes y logout |
| `src/components/MisPuntosView.tsx` | Saldo, movimientos y reservas del cliente; genera PDF con jsPDF |
| `src/components/B2BPortalView.tsx` | Portal de hoteles aliados: alta de reservas B2B y PDF |
| `src/components/RegistroView.tsx` | Registro público con Supabase Auth y eye toggle |
| `src/components/GuiaLocalView.tsx` | Guía local desde datos **mock** (`INITIAL_LOCAL_RECOMMENDATIONS`) |
| `src/components/ExtrasSelector.tsx` | Selección de extras del tour |
| `src/components/ImageCarousel.tsx` | Carrusel con `motion`/`AnimatePresence` |
| `src/components/QRReservation.tsx` | Generación de QR y descarga con `qrcode` |
| `src/components/SpecsViewer.tsx` | Visor de especificaciones embebidas; **no referenciado** en el flujo principal |
| `src/lib/supabase.ts` | Cliente Supabase y detección de configuración por variables `VITE_*` |
| `src/lib/bookingRules.ts` | Reglas puras: fecha futura, cupos, validación de comprobante |
| `src/lib/points.ts` | Reglas de fidelización: 1 punto por USD, 15 puntos = USD 1 |
| `src/lib/whatsapp.ts` | Construcción de enlaces `wa.me` |
| `src/types.ts` | Contratos de dominio: Booking, Tour, Profile, Pago, Partner, etc. |
| `src/data/toursData.ts` | Tours iniciales, lanchas/guías vacías, PAYMENT_METHODS reales |
| `src/data/mockData.ts` | Islas, extras, recomendaciones y aliados de ejemplo |
| `src/data/specsData.ts` | Especificaciones técnicas embebidas (heredadas) |
| `supabase/*.sql` | Cinco migraciones ejecutadas en el proyecto real |
| `tests/*.spec.ts` | 13 pruebas Playwright |
| `docs/captures/` | Capturas reales antes/después usadas como evidencia visual |

### 3.2 Hallazgos de arquitectura interna

- No existe Context API, Redux ni gestor de estado externo; el estado vive en `useState` dentro de `InteractivePrototype`.
- No existe react-router; la “navegación” cambia `clientSubTab`, `operatorSubTab` y `adminSubTab` (`:150-153`).
- No existe backend propio: no hay `server.js`, `express` ni endpoints Node en `package.json`.
- Existe una cola offline `tbc_offline_queue` (`:158-246`), pero solo registra operaciones sobre `boats` y `guides` (`:2047-2223`).
- `onAuthStateChange` solo atiende `PASSWORD_RECOVERY` (`:248-260`); no hay restauración de sesión con `getSession()` al cargar la web.
- Existe un bloque de SQL de ejemplo con `DISABLE ROW LEVEL SECURITY` que se **copia** al portapapeles desde el panel admin (`:4280-4322`); no se ejecuta automáticamente, pero contradice la seguridad vigente.

---

## 4. Arquitectura tecnológica real

| Capa | Tecnología real | Evidencia |
|---|---|---|
| Cliente | React 19, ReactDOM, TypeScript 5.8, Vite 6 | `package.json`, `tsconfig.json` |
| Estilos | Tailwind CSS 4 vía plugin de Vite, CSS global con tokens | `src/index.css`, `vite.config.ts` |
| Animaciones | `motion` 12 (`motion/react`) en carrusel; IntersectionObserver e keyframes CSS | `ImageCarousel.tsx:2`, `App.tsx:18-41` |
| Gestión de estado | `useState`/`useMemo` locales | `InteractivePrototype.tsx:42-153` |
| Enrutamiento | Interno por subtabs, sin react-router | `:150-153` |
| Backend/API | Supabase JS 2.110 (PostgREST, Auth, Storage). No hay servidor propio | `src/lib/supabase.ts`, `package.json` |
| Base de datos | PostgreSQL administrado por Supabase | Migraciones y consultas en vivo |
| Storage | Bucket privado `comprobantes`; URLs firmadas para el visor admin | `hardening.sql:189-198`, `:2784-2800` |
| Autenticación | Supabase Auth (`signInWithPassword`, `signUp`, `resetPasswordForEmail`, `updateUser`, `exchangeCodeForSession`) | `:4590-4775`, `:4908+`, `RegistroView.tsx:50` |
| Correo | Gmail SMTP (`smtp.gmail.com:465`) con contraseña de aplicación | Configuración Auth verificada vía Management API |
| WhatsApp | Enlaces `wa.me` / `api.whatsapp.com/send`, no Business API | `whatsapp.ts`, `:10284-10307` |
| QR | `qrcode` 1.5 | `QRReservation.tsx` |
| PDF | `jspdf` 4.2, import dinámico en el modal principal | `:2818` |
| Pruebas | Playwright 1.65 (13 tests) | `tests/`, `playwright.config.ts` |
| Hosting | Vercel, rama `main` | Proyecto `travel-boca-chica2-0` en Vercel |

Tecnologías instaladas y no utilizadas en el flujo principal: `SpecsViewer` (componente huérfano), columnas heredadas de Tour Personalizado, y SQL legacy con RLS desactivado. Ya no están instaladas dependencias obsoletas como Express.

---

## 5. Funcionalidades del sistema

El inventario completo con clasificación 1-5 está en `inventario_funcionalidades.md`. Resumen:

- **Implementadas y operativas (30):** portal público, catálogo con ficha modal, reserva con comprobante, cupos, factura/QR/PDF, consulta por código+teléfono, login/registro/recuperación, puntos y mini perfil, paneles de operador/admin, validación, resolución logística, reportes, alta de personal, portal B2B, sincronización Realtime.
- **Parciales (5):** Mis Puntos tras recarga, Guía Local con mock, WhatsApp como enlace, cola offline solo para flota, SQL legacy copiable.
- **Solo interfaz (2):** envío de factura por correo (`mailto:`), SQL legacy con `DISABLE RLS`.
- **No implementadas (4):** edición/desactivación de usuarios desde el panel, restricciones DB de doble asignación, persistencia de historial de cambios, `SpecsViewer` en el flujo.
- **Planificadas/futuras:** ninguna registrada como funcionalidad; los pendientes están en `pendientes_confirmacion.md`.

---

## 6. Base de datos

El inventario completo está en `modelo_datos.md`. Puntos críticos verificados en vivo:

- 11 tablas en `public`: `profiles`, `clients`, `tours`, `boats`, `guides`, `bookings`, `loyalty_transactions`, `partners`, `islands`, `tour_extras`, `local_recommendations`.
- Datos vivos: 7 bookings, 8 clients, 4 tours, 4 boats, 3 guides, 9 profiles (3 admin, 3 operadores, 2 clientes, 1 aliado), 0 movimientos de puntos.
- `clients.id` es `bigint`, `bookings.client_id` es `bigint`; `bookings.fecha_tour` es `text`.
- No existe `bookings.historial_cambios` ni `change_history` en vivo.
- 23 políticas RLS; `anon` tiene `REVOKE SELECT` en bookings/clients.
- 6 funciones en `public` y 2 triggers en `public` (más `on_auth_user_created` en `auth`).
- Bucket `comprobantes` privado; política de subida anónima y lectura para staff.

---

## 7. Seguridad

### Implementado y verificado

- RLS en tablas sensibles y `REVOKE SELECT` a anónimo en `bookings`/`clients`.
- RPC `track_reserva` para exponer solo la reserva que coincide con el código.
- RPC `crear_usuario_staff` restringida a administrador, con contraseña temporal y cambio obligatorio.
- Funciones `SECURITY DEFINER` (`es_staff`, `track_reserva`, `crear_usuario_staff`, `handle_new_user`, `prevent_role_escalation`).
- Trigger anti-escalada de roles y trigger de validación de montos.
- Bucket privado y URLs firmadas con expiración de 600 s.
- Validación de comprobantes: formato y tamaño máximo 5 MB.
- Variables de entorno (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`); la anon/publishable key es pública por diseño y está protegida por RLS.
- Ninguna credencial SMTP, token de GitHub ni key de API aparece en el repositorio.

### Implementado parcialmente o recomendado

- El control de cupos y la prevención de doble asignación son de aplicación; no se verificó índice único en BD.
- No hay envío transaccional de correo desde la app (mailto) ni WhatsApp Business API.
- No hay restauración de sesión al recargar (`getSession()` ausente).
- El panel admin ofrece copiar un SQL antiguo que desactiva RLS.
- La documentación operativa (`SUPABASE_SETUP.md`) describe el bucket como público, lo cual ya no es cierto.

---

## 8. Modelo 4+1 — información recopilada

| Vista | Evidencia / diagrama | Observaciones |
|---|---|---|
| Casos de uso | `diagramas/01_casos_de_uso.mmd`, `08_escenarios.mmd` | 5 actores reales;_admin no hereda panel, tiene propio; aliado adds B2B |
| Lógica | `diagramas/02_vista_logica.mmd` | Un componente central extenso; librerías puras extraídas; SpecsViewer huérfano |
| Procesos | `diagramas/03_secuencia_reserva.mmd`, `04_secuencia_recuperacion.mmd`, `05_procesos_estados.mmd` | Flujos reales de reserva, aprobación y recuperación; estados confirmados por tipos y handlers |
| Despliegue | `diagramas/06_despliegue.mmd` | Vercel + Supabase + Gmail SMTP + enlaces externos; sin servidor Node |
| Escenarios | `diagramas/08_escenarios.mmd` | Cuatro escenarios trazados entre las cuatro vistas |

---

## 9. Interfaces

Capturas reales disponibles en `docs/captures/`:

`antes-home.png`, `antes-formulario.png`, `despues-hero.png`, `despues-formulario.png`, `despues-tour-modal.png`, `despues-factura.png`, `despues-login.png`, `despues-recuperacion-enviado.png`.

Pantallas documentadas en el código:

| Pantalla | Usuario | Componente / evidencia | Datos y acciones |
|---|---|---|---|
| Inicio | Turista | `:5178-5476` | Marquee eliminado, hero a sangre, CTAs “Ver excursiones” y “Consultar mi reserva” |
| Catálogo + ficha | Turista | `:5477-5579`, modal `:11300+` | Tours publicados, carrusel, Reservar este tour |
| Reserva | Turista | `:5580-6037` | Tour/fecha/hora/pasajeros/contacto/pago/comprobante/cupos |
| Success / factura | Turista | `:6038-6179` | Código, total, abono, saldo, QR, PDF, WhatsApp, estado |
| Consultar reserva | Turista | `:6180-6497` | Código + teléfono exactos; RPC |
| Guía local | Turista | `GuiaLocalView.tsx` | Hoteles/restaurantes desde mock |
| Mis Puntos | Cliente | `MisPuntosView.tsx`, `:5118` | Puntos, movimientos, reservas filtradas, PDF |
| Login / recuperación | Todos | `:4454-5105` | Email/contraseña con ojo, enlace de recuperación |
| Registro | Turista | `RegistroView.tsx` | `signUp`, confirmación |
| Mini perfil | Cliente | `MiniProfile.tsx` | Puntos/viajes/crédito, logout |
| Portal aliado | Aliado | `B2BPortalView.tsx`, `:6498` | Reservas B2B, incentivos, PDF |
| Panel operador | Operador | `:6511-7981` | Dashboard, validación, agenda, nueva reserva, clientes, paquetes |
| Panel administrador | Admin | `:7982-10140` | Dashboard, validación, agenda, reportes, recursos, personal |
| Modal factura | Staff | `:10284+` | PDF, WhatsApp, correo (mailto) |
| Lightbox comprobante | Staff | `:10700+` | URL firmada, descarga |

---

## 10. Matriz comparativa y estado de verificación

La matriz completo está en `diferencias_versiones.md`. El hallazgo más importante es que **la capa de lógica de negocio con Node/Express descrita en el PDF no existe**: la SPA interactúa directamente con Supabase. También son obsoletos el modelo “sin autorregistro” y la tabla `change_history`; son nuevas la verificación RLS, los puntos, la aprobación de paquetes, el SMTP con Gmail y las pruebas Playwright.

### Verificación ejecutada durante la auditoría

- `tsc --noEmit` y `npm run build` ✓ (ejecutados previamente; no se repitieron para no modificar artefactos).
- `npm test` → 13/13 en verde (registro histórico de la sesión).
- Consultas SQL de solo lectura en Supabase para esquema, políticas, funciones, triggers, bucket y conteos ✓.
- Revisión de metadatos de Auth para SMTP y límite de correos ✓.

### Limitaciones

No se pudo leer el PDF directamente con el modelo; se usó extracción de texto. No hay transcripción de entrevista ni notas de brainstorming en el repositorio. No se verificó rendimiento en dispositivos reales más allá de las capturas y pruebas Playwright. No se modificó nada del sistema, por lo que las recomendaciones no deben interpretarse como funcionalidades existentes.

---

## 11. Conclusión de la auditoría

Existe evidencia suficiente para que otro especialista elabore el nuevo DAS sin repetir la investigación: hay inventario de dependencias, responsabilidades por archivo, funcionalidades con estado, esquema vivo, políticas, funciones, triggers, ocho diagramas Mermaid y matriz comparativa.

Antes de redactar el DAS definitivo deben resolverse los 18 puntos de `pendientes_confirmacion.md`, especialmente P-01 a P-05 y P-13.
