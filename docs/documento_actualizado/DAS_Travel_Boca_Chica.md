# Documento de Arquitectura de Software — Travel Boca Chica

**Sistema:** Travel Boca Chica — Sistema de Gestión de Reservas Turísticas  
**Versión:** 2.0 (documento actualizado)  
**Fecha:** 25 de noviembre de 2026  
**Antecedente:** DAS v1.0, 6 de julio de 2026, Alvin Pimentel y Ernesto Lezcano  
**Estado del sistema:** implementación operativa con limitaciones documentadas  
**Fuente principal de verdad:** código fuente y sistema en vivo; la auditoría técnica y el DAS anterior se usan como insumos de análisis.

---

## Tabla de contenido

1. Historia de revisiones  
2. Arquitectura de software  
   2.1 Introducción  
   2.1.1 Objetivo del documento  
   2.1.2 Descripción general del sistema  
   2.1.3 Definiciones, acrónimos y abreviaciones  
   2.1.4 Referencias  
   2.1.5 Identificación de actores del negocio  
   2.1.6 Identificación de las entidades del negocio  
   2.1.7 Modelo de análisis del negocio  
   2.1.8 Técnicas de recopilación de datos  
   2.1.9 Audiencia meta y perfil de usuario  
   2.1.10 Definición de la arquitectura del sistema  
   2.1.11 Tecnologías de software y hardware requeridas  
3. Modelo 4+1 de vistas de arquitectura  
   3.1 Vista de casos de uso  
   3.2 Vista lógica  
   3.3 Vista de procesos  
   3.4 Vista de despliegue  
   3.5 Escenarios (+1)  
4. Seguridad e integridad  
5. Interfaces  
6. Trazabilidad y control de calidad  
7. Limitaciones y trabajo pendiente  

---

# Capítulo 1. Historia de revisiones

**Tabla 1. Historial de revisiones del documento**

| Fecha | Versión | Descripción | Responsable |
|---|---|---|---|
| 24/06/2026 | v0.1 | Estructura inicial y recopilación preliminar de información de negocio | Alvin Pimentel |
| 01/07/2026 | v0.5 | Vista de casos de uso, escenarios y perfil de usuario | Ernesto Lezcano |
| 08/07/2026 | v1.0 | Versión final del DAS histórico | Alvin Pimentel y Ernesto Lezcano |
| 25/11/2026 | v2.0 | Actualización integral a partir de auditoría técnica, código actual y sistema en vivo. Se corrige la arquitectura real (sin backend Express), se amplían actores, casos de uso, datos, seguridad y despliegue | Equipo de arquitectura del proyecto; responsable nominal pendiente de confirmación |

La versión 2.0 no sustituye el valor histórico de la versión 1.0: conserva los antecedentes del negocio y la estructura académica, pero corrige aquellas descripciones que ya no corresponden a la implementación. Las discrepancias se registran en `docs/auditoria/diferencias_versiones.md`.

---

# Capítulo 2. Arquitectura de software

## 2.1 Introducción

### 2.1.1 Objetivo del documento

El presente Documento de Arquitectura de Software (DAS) describe la arquitectura efectivamente implementada en Travel Boca Chica, un sistema web para la gestión de reservas de tours marítimos en Boca Chica, Chiriquí, Panamá. Su propósito es servir de referencia técnica para el equipo de desarrollo y de entregable académico para la asignatura de Ingeniería de Software, manteniendo la estructura del documento histórico y actualizando su contenido con evidencia verificable.

El documento distingue tres estados para cada funcionalidad: implementada y operativa, implementada parcialmente y no implementada. Esta distinción evita presentar como existentes capacidades que solo aparecen en la interfaz o que fueron planificadas en versiones anteriores.

### 2.1.2 Descripción general del sistema

Travel Boca Chica digitaliza la captación, validación y seguimiento de reservas de pasadías y tours por el Golfo de Chiriquí. El sistema sustituye el registro manual en WhatsApp, libretas y hojas de cálculo por una plataforma centralizada en la que el turista selecciona un tour, paga el abono, adjunta su comprobante y recibe una factura digital; el operador y el administrador validan el pago, asignan lancha y guía, gestionan clientes y recursos, y consultan reportes.

Respecto al DAS anterior se incorporan tres cambios de negocio relevantes:

1. El pago y la carga del comprobante son obligatorios en el mismo formulario de reserva; la reserva nace en estado `pendiente_validacion`.
2. Se incorpora un esquema de fidelización: 1 punto por dólar pagado y canje de 15 puntos por USD 1.
3. Existen cuatro roles operativos reales —cliente, operador, administrador y aliado— y un visitante anónimo que puede reservar sin cuenta.

La comunicación con el cliente se realiza mediante enlaces de WhatsApp generados en el navegador (`wa.me` / `api.whatsapp.com`) y mediante correos de recuperación enviados por Gmail SMTP. No existe una API de WhatsApp ni un servicio de correo transaccional implementado en la aplicación.

### 2.1.3 Definiciones, acrónimos y abreviaciones

**Tabla 2. Definiciones y acrónimos**

| Término | Definición |
|---|---|
| DAS | Documento de Arquitectura de Software |
| UML | *Unified Modeling Language*, lenguaje de modelado utilizado en los diagramas |
| 4+1 | Modelo de vistas de arquitectura propuesto por Philippe Kruchten |
| SPA | *Single Page Application*; aplicación web de una sola página |
| RLS | *Row Level Security*; mecanismo de PostgreSQL/Supabase para control de filas por política |
| RPC | *Remote Procedure Call*; aquí, función de PostgreSQL expuesta por PostgREST |
| ACH | *Automated Clearing House*; transferencia bancaria aceptada como método de pago |
| Yappy | Plataforma panameña de pagos móviles aceptada como método de pago |
| Back office | Panel interno utilizado por operador, administrador y aliado |
| Publishable key | Clave pública de Supabase, segura en el navegador cuando RLS está correctamente configurada |
| Storage | Servicio de almacenamiento de objetos de Supabase; aquí, bucket privado `comprobantes` |
| Mailto | Enlace que abre el cliente de correo del usuario; no constituye envío automático |
| wa.me | Enlace de WhatsApp que abre una conversación con un mensaje preescrito |

### 2.1.4 Referencias

Las referencias se organizan en `referencias.md`. Se distinguen tres grupos: referencias académicas y metodológicas, documentación oficial de tecnologías y evidencia interna del repositorio. El DAS histórico de julio de 2026 se conserva como referencia académica y de contexto, no como descripción vigente de la arquitectura.

### 2.1.5 Identificación de actores del negocio

**Tabla 3. Actores del sistema**

| Actor | Descripción | Responsabilidades verificadas |
|---|---|---|
| Turista / visitante | Persona que consulta la web y reserva sin iniciar sesión | Explora tours, abre fichas, solicita reserva, paga, sube comprobante, consulta su reserva con código y teléfono |
| Cliente registrado | Turista con cuenta en Supabase Auth | Conserva las capacidades anteriores y accede a Mi Perfil, Mis Puntos y canje en la reserva |
| Operador | Empleado que atiende reservas y opera el back office | Registra reservas manuales, valida comprobantes, asigna lancha y guía, gestiona clientes y propone paquetes |
| Administrador | Responsable de la gestión estratégica | Valida, gestiona agenda y clientes, publica o rechaza paquetes, administra lanchas y guías, consulta reportes y crea accesos de personal |
| Aliado / hotel | Socio comercial con acceso B2B | Crea reservas para huéspedes y consulta sus propias reservas y incentivos |

El DAS anterior indicaba que el Administrador heredaba todas las capacidades del Operador. En la implementación actual ambos roles tienen paneles propios con subpestañas similares pero no idénticas: el operador puede proponer paquetes, mientras que el administrador puede publicarlos, crear personal y ver reportes. Esta diferencia se documenta como actualización del modelo de roles.

### 2.1.6 Identificación de las entidades del negocio

**Tabla 4. Entidades del negocio y su correspondencia técnica**

| Entidad de negocio | Descripción | Entidad técnica / tabla |
|---|---|---|
| Reserva | Solicitud de tour con pasajeros, fecha, hora, pago y estado | `bookings` / `Booking` |
| Tour | Paquete turístico con precios, duración, capacidad e imágenes | `tours` / `Tour` |
| Lancha | Embarcación de la flota con capacidad y estado | `boats` / `Lancha` |
| Capitán / Guía | Personal operativo asignado a una salida | `guides` / `Guia` |
| Comprobante de pago | Archivo adjunto que respalda el abono | Campos `comprobante_*` de `bookings` y bucket `comprobantes` |
| Pago | Abonos registrados y su estado | `pagos` (JSONB en `bookings`) / `Pago` |
| Factura | Recibo digital generado en PDF | `generateInvoicePDF` en `InteractivePrototype.tsx` |
| Cliente | Catálogo unificado de personas atendidas | `clients` / `Client` |
| Perfil | Identidad, rol, puntos y estado de cuenta | `profiles` / `Profile` |
| Movimiento de puntos | Acumulación, canje o reversión | `loyalty_transactions` / `LoyaltyTransaction` |
| Aliado | Hotel socio con incentivo | `partners` / `Partner` |
| Extras | Servicios adicionales del tour | `tour_extras` / `TourExtra` |
| Isla | Destino con recargo de ruta | `islands` / `Island` |
| Recomendación local | Hotel o restaurante de la guía local | `local_recommendations` / `LocalRecommendation` |

Las entidades Reserva, Tour, Lancha, Capitán/Guía, Comprobante y Factura provienen del DAS anterior y siguen vigentes. El resto se incorpora a partir de la implementación actual.

### 2.1.7 Modelo de análisis del negocio

El flujo central se mantiene: una reserva incluye un tour, requiere recursos logísticos y se respalda con un comprobante; una vez verificado el pago, se genera la factura que el cliente puede descargar. Sobre ese núcleo se añaden tres relaciones nuevas:

1. El aliado puede originar reservas B2B vinculadas a un `partnerId`.
2. El pago confirmado produce movimientos de puntos que alteran `profiles.puntos_totales`.
3. El administrador controla la publicación de paquetes propuestos por el operador.

La figura correspondiente es el diagrama `diagramas/12_modelo_analisis_negocio.mmd`.

### 2.1.8 Técnicas de recopilación de datos

El DAS anterior documentó dos técnicas: **lluvia de ideas** y **entrevista estructural** al señor Carlos Méndez. Estas se conservan como antecedentes válidos del levantamiento original. En el repositorio actual no se encuentran las notas de la lluvia de ideas ni la transcripción de la entrevista, por lo que su contenido solo puede citarse a través del documento histórico.

Para la versión 2.0 se aplicaron técnicas diferentes, documentadas en `docs/auditoria/auditoria_tecnica.md`: análisis estático del código, revisión de migraciones SQL, consulta de metadatos en el sistema en vivo, ejecución de pruebas automatizadas y revisión de capturas reales. No se realizaron nuevas entrevistas ni encuestas, y por ello no se afirma información de negocio que no aparezca en las fuentes disponibles.

### 2.1.9 Audiencia meta y perfil de usuario

El DAS anterior definió como audiencia principal al personal operativo y administrativo, y elaboró el perfil de Carlos Méndez, operador de reservas. Ese perfil se conserva como antecedente histórico, con la salvedad de que su vigencia debe confirmarse (pendiente P-01 en `docs/auditoria/pendientes_confirmacion.md`).

La audiencia actual se amplía con dos perfiles derivados del código:

- **Turista que reserva en línea:** prioriza claridad, pago visible y comprobante en un solo formulario; no requiere cuenta.
- **Cliente registrado:** consulta puntos, viajes y puede aplicar crédito en nuevas reservas.
- **Aliado:** gestiona reservas de huéspedes desde un portal B2B con incentivos.

### 2.1.10 Definición de la arquitectura del sistema

La arquitectura real es de **aplicación web de una sola página con backend como servicio**. No existe un servidor Node.js/Express ni una API REST propia. La SPA, construida con React 19 y Vite 6, se comunica directamente con Supabase mediante `@supabase/supabase-js`: PostgREST para tablas y RPC, Supabase Auth para autenticación y Supabase Storage para comprobantes.

**Figura 1. Arquitectura general del sistema.** Código fuente en `diagramas/00_arquitectura_general.mmd`.

```mermaid
flowchart TB
  UI["SPA React 19 + Vite 6"] --> AUTH["Supabase Auth"]
  UI --> API["PostgREST /rest/v1"]
  UI --> STORAGE["Storage comprobantes"]
  AUTH --> PG[("PostgreSQL + RLS")]
  API --> PG
  STORAGE --> PG
  AUTH --> SMTP["Gmail SMTP"]
  UI --> WA["WhatsApp por enlace"]
```

La lógica de negocio se distribuye entre el componente central `InteractivePrototype.tsx`, las utilidades puras de `src/lib/` y las restricciones implementadas en PostgreSQL (triggers, funciones y RLS). El estado de la interfaz se mantiene en `useState` dentro del componente central; no se utiliza Context, Redux ni un enrutador declarativo. La navegación interna se resuelve con los estados `clientSubTab`, `operatorSubTab` y `adminSubTab`.

Esta arquitectura corrige de forma sustancial la descripción del DAS anterior, que indicaba una capa de lógica en Node/Express. La ausencia de `express` en `package.json` y de cualquier archivo de servidor constituye la evidencia principal.

### 2.1.11 Tecnologías de software y hardware requeridas

**Tabla 5. Tecnologías reales**

| Componente | Tecnología | Estado |
|---|---|---|
| Frontend | React 19, ReactDOM, TypeScript 5.8, Vite 6 | Utilizada |
| Estilos | Tailwind CSS 4, CSS global con tokens | Utilizada |
| Animaciones | `motion` 12, IntersectionObserver, keyframes CSS | Utilizada |
| Persistencia y API | Supabase JS 2.110 (PostgREST, Auth, Storage) | Utilizada |
| Base de datos | PostgreSQL administrado por Supabase | Utilizada |
| Generación de PDF | jsPDF 4.2 (import dinámico) | Utilizada |
| Generación de QR | qrcode 1.5 | Utilizada |
| Iconos | lucide-react 0.546 | Utilizada |
| Pruebas | Playwright 1.65 | Utilizada |
| Hosting | Vercel, rama `main` | Utilizada |
| Correo | Gmail SMTP con contraseña de aplicación | Utilizada |
| WhatsApp | Enlaces `wa.me` / `api.whatsapp.com` | Utilizada, sin API |
| Backend Node/Express | — | Obsoleto, no existe |

**Tabla 6. Requerimientos de hardware y acceso**

| Elemento | Requerimiento real |
|---|---|
| Cliente | Navegador web actualizado en móvil, tablet o escritorio con acceso a internet |
| Personal | Navegador web actualizado; el back office es responsivo |
| Hosting | Proyecto Vercel que publica el build estático de Vite |
| Base de datos | Instancia administrada de PostgreSQL en Supabase |
| Almacenamiento | Bucket privado `comprobantes` en Supabase Storage |
| Correo | Cuenta Gmail con verificación en dos pasos y contraseña de aplicación |

---

# Capítulo 3. Modelo 4+1 de vistas de arquitectura del sistema

## 3.1 Vista de casos de uso

### 3.1.1 Diagramas de casos de uso

**Figura 2. Diagrama de casos de uso.** Código fuente en `diagramas/01_casos_de_uso.mmd`.

El diagrama considera cinco actores y agrupa los casos en dos dominios: portal público y back office. La administración no se modela como herencia directa del operador, sino como un rol con subpestañas propias.

### 3.1.2 Escenarios de casos de uso

A continuación se documentan los escenarios representativos. Se conserva la numeración CU-001 a CU-019 del documento anterior cuando existe correspondencia y se añaden los casos nuevos CU-020 a CU-024.

**Tabla 7. Resumen de casos de uso**

| ID | Nombre | Actor principal | Estado |
|---|---|---|---|
| CU-001 | Iniciar sesión | Cliente / staff / aliado | Operativo |
| CU-002 | Validar credenciales | Sistema | Operativo |
| CU-003 | Cerrar sesión | Staff / aliado / cliente | Operativo |
| CU-004 | Registrar reserva manual | Operador / administrador | Operativo |
| CU-005 | Editar reserva | Operador / administrador | Operativo |
| CU-006 | Cancelar reserva | Operador / administrador | Operativo |
| CU-007 | Validar reserva | Operador / administrador | Operativo |
| CU-008 | Validar pago | Operador / administrador | Operativo |
| CU-009 | Verificar comprobante | Operador / administrador | Operativo |
| CU-010 | Enviar factura | Operador / administrador | Parcial: abre `mailto:` / WhatsApp |
| CU-011 | Descargar factura | Cliente / staff | Operativo |
| CU-012 | Solicitar reserva | Turista / cliente | Operativo |
| CU-013 | Subir comprobante | Turista / cliente | Operativo, integrado en CU-012 |
| CU-014 | Ver estado de reserva | Turista / cliente | Operativo |
| CU-015 | Gestionar usuarios | Administrador | Parcial: solo alta de personal |
| CU-016 | Proponer y gestionar tours | Operador / administrador | Operativo con flujo de aprobación |
| CU-017 | Gestionar lanchas | Administrador | Operativo |
| CU-018 | Gestionar guías / capitanes | Administrador | Operativo |
| CU-019 | Generar reportes | Administrador | Operativo |
| CU-020 | Recuperar contraseña | Usuario | Operativo |
| CU-021 | Registrarse | Turista | Operativo |
| CU-022 | Crear reserva B2B | Aliado | Operativo |
| CU-023 | Canjear puntos | Cliente | Operativo |
| CU-024 | Publicar o rechazar paquete | Administrador | Operativo |

#### CU-001 — Iniciar sesión

- **Actores:** cliente registrado, operador, administrador, aliado.
- **Tipo:** primario.
- **Precondición:** existe una cuenta en Supabase Auth y un perfil en `profiles`.
- **Postcondición:** se establece la sesión y se carga el panel correspondiente al rol.
- **Descripción:** el usuario introduce correo y contraseña; Supabase Auth valida las credenciales y la aplicación consulta `profiles` para obtener rol y puntos.
- **Resumen:** acceso diferenciado por rol.
- **Curso normal:** (1) abrir portal; (2) introducir credenciales; (3) `signInWithPassword`; (4) SELECT en `profiles`; (5) cargar panel.
- **Cursos alternativos:** credenciales inválidas → mensaje de error; perfil inexistente o inactivo → se cierra sesión y se informa; `debe_cambiar_contrasena=true` → se fuerza el cambio antes de mostrar el panel.
- **Evidencia:** `InteractivePrototype.tsx:4908-5075`, `:4968`.

#### CU-002 — Validar credenciales

- **Actor:** sistema.
- **Tipo:** incluido por CU-001.
- **Precondición:** se han recibido correo y contraseña.
- **Postcondición:** se determina si la cuenta es válida, activa y qué rol posee.
- **Descripción:** Supabase Auth verifica la contraseña cifrada; la aplicación consulta `profiles` para el rol.
- **Curso alternativo:** fallo de Auth o error de lectura de perfil → mensaje acotado y cierre de sesión.
- **Evidencia:** `InteractivePrototype.tsx:4930-4950`.

#### CU-003 — Cerrar sesión

- **Actores:** cliente, operador, administrador, aliado.
- **Tipo:** secundario.
- **Precondición:** sesión activa.
- **Postcondición:** sesión finalizada y vista pública limpia.
- **Curso normal:** (1) pulsar Salir; (2) `supabase.auth.signOut()`; (3) recarga de la página para cliente/staff.
- **Cursos alternativos:** error de red al cerrar sesión se registra en consola y se continúa localmente.
- **Evidencia:** `:300-319`.

#### CU-004 — Registrar reserva manual

- **Actores:** operador, administrador.
- **Tipo:** primario.
- **Precondición:** sesión de staff activa y cupos disponibles.
- **Postcondición:** reserva creada en `bookings`.
- **Curso normal:** seleccionar tour, fecha, hora y pasajeros; introducir cliente; calcular costos; elegir método de pago; guardar.
- **Cursos alternativos:** cupos insuficientes → se informa; método no efectivo permite comprobante opcional.
- **Evidencia:** `handleManualBookingSubmit :2568-2783`.

#### CU-005 — Editar reserva

- **Actores:** operador, administrador.
- **Precondición:** reserva existente y no cancelada.
- **Postcondición:** datos actualizados e historial local actualizado.
- **Curso normal:** buscar, modificar, revalidar disponibilidad, guardar.
- **Curso alternativo:** cambio que excede cupos → se rechaza.
- **Evidencia:** `:3424-3560`.

#### CU-006 — Cancelar reserva

- **Actores:** operador, administrador.
- **Postcondición:** estado `cancelada`; los cupos se liberan al excluir canceladas del cálculo; se revierten puntos ganados si la reserva estaba confirmada.
- **Curso alternativo:** reserva confirmada y pagada → confirmación adicional.
- **Evidencia:** `handleCancelBooking :1636`, `points.ts:59-64`.

#### CU-007 — Validar reserva

- **Actores:** operador, administrador.
- **Tipo:** primario.
- **Precondición:** reserva en `pendiente_validacion` con comprobante.
- **Postcondición:** reserva confirmada o devuelta a `pendiente_pago`.
- **Curso normal:** seleccionar reserva; revisar datos; verificar pago; asignar lancha y guía; confirmar.
- **Cursos alternativos:** pago no verificable → rechazo; conflicto logístico → advertencia antes de forzar.
- **Evidencia:** `:3010-3370`, `:3371-3423`.

#### CU-008 — Validar pago

- **Actor:** sistema, solicitado por staff.
- **Tipo:** incluido por CU-007.
- **Precondición:** existen total, abono mínimo y abono registrado.
- **Postcondición:** pago suficiente o insuficiente.
- **Evidencia:** lógica en `handleConfirmValidation` y `handleRecordOperatorPayment :1085`.

#### CU-009 — Verificar comprobante

- **Actor:** sistema, con revisión humana del admin.
- **Precondición:** archivo adjunto.
- **Postcondición:** comprobante aceptado o rechazado.
- **Descripción:** el sistema muestra el archivo mediante URL firmada; el operador contrasta monto, fecha y referencia.
- **Evidencia:** `abrirComprobante :2784-2800`, bucket privado.

#### CU-010 — Enviar factura

- **Actores:** operador, administrador.
- **Estado:** parcial.
- **Descripción:** el modal de factura genera el PDF y ofrece botones de WhatsApp y correo. WhatsApp abre un enlace; correo abre `mailto:` con asunto y cuerpo precompuestos. No hay envío automático.
- **Evidencia:** `:10284-10332`.

#### CU-011 — Descargar factura

- **Actores:** cliente, operador, administrador.
- **Postcondición:** archivo PDF descargado.
- **Evidencia:** `generateInvoicePDF :2818`, `MisPuntosView.tsx:16-56`, `B2BPortalView.tsx:17-36`.

#### CU-012 — Solicitar reserva

- **Actores:** turista, cliente.
- **Tipo:** primario.
- **Precondición:** tour publicado y cupos disponibles.
- **Postcondición:** reserva en `pendiente_validacion` con comprobante adjunto.
- **Curso normal:** elegir salida; ver cupos; completar contacto; elegir método; pagar y adjuntar comprobante; enviar; ver factura.
- **Cursos alternativos:** fecha pasada, cupos agotados o comprobante inválido → se bloquea el envío.
- **Evidencia:** `:5580-6037`, `tests/tbc-validation.spec.ts`.

#### CU-013 — Subir comprobante

- **Actores:** turista, cliente; también staff en reservas manuales.
- **Tipo:** incluido en CU-012 en el flujo público.
- **Precondición:** pago realizado.
- **Postcondición:** archivo adjunto y reserva pendiente de validación.
- **Descripción:** valida formato JPG/PNG/WEBP/PDF y tamaño máximo de 5 MB; intenta Storage y usa dataURL como fallback.
- **Evidencia:** `bookingRules.ts:62-75`, `:723-777`.

#### CU-014 — Ver estado de reserva

- **Actor:** turista, cliente.
- **Precondición:** código `TBC-NNNN` y teléfono utilizado al reservar.
- **Postcondición:** se muestran tour, fecha, hora, estado y montos.
- **Descripción:** invoca la RPC `track_reserva` con normalización de teléfono.
- **Curso alternativo:** datos no coincidentes → mensaje de no encontrada.
- **Evidencia:** `:1547-1604`, `hardening.sql:76-116`.

#### CU-015 — Gestionar usuarios

- **Actor:** administrador.
- **Estado:** parcial.
- **Descripción:** el panel permite crear personal con correo, rol y contraseña temporal mediante la RPC `crear_usuario_staff`. No se verificó interfaz para editar roles ni desactivar cuentas.
- **Evidencia:** `:2509-2540`, `staff_management.sql`.

#### CU-016 — Proponer y gestionar tours

- **Actores:** operador propone; administrador gestiona catálogo.
- **Postcondición:** tour creado en estado `pendiente_aprobacion` si lo crea operador, o `publicado` si lo crea administrador.
- **Curso alternativo:** rechazo → estado `rechazado` con motivo.
- **Evidencia:** `:2314-2431`, `:2467-2508`, `tour_approval.sql`.

#### CU-017 — Gestionar lanchas

- **Actor:** administrador.
- **Operaciones:** alta, edición, cambio de estado y eliminación; registro en cola offline.
- **Evidencia:** `:2023-2165`.

#### CU-018 — Gestionar guías / capitanes

- **Actor:** administrador.
- **Operaciones:** alta, edición, cambio de estado y eliminación; registro en cola offline.
- **Evidencia:** `:2063-2223`.

#### CU-019 — Generar reportes

- **Actor:** administrador.
- **Descripción:** filtros Hoy, últimos 7 días, mes actual y rango personalizado; calcula reservas activas, ingresos, pendientes de validación, tours populares y ocupación.
- **Evidencia:** `stats :3597-3685`, vista `:8667+`.

#### CU-020 — Recuperar contraseña

- **Actor:** cualquier usuario con correo registrado.
- **Postcondición:** contraseña actualizada; si era temporal, se habilita el acceso al panel.
- **Curso normal:** solicitar enlace; abrir correo; detectar `type=recovery` o `?code=`; introducir nueva contraseña; `updateUser`.
- **Cursos alternativos:** límite de correos → mensaje explicativo; código expirado → solicitar nuevo enlace.
- **Evidencia:** `:4590-4775`, `diagramas/04_secuencia_recuperacion.mmd`.

#### CU-021 — Registrarse

- **Actor:** turista.
- **Postcondición:** usuario en Supabase Auth y perfil `cliente` creado por trigger.
- **Evidencia:** `RegistroView.tsx:12-95`, `schema.sql:137-154`.

#### CU-022 — Crear reserva B2B

- **Actor:** aliado.
- **Postcondición:** reserva en `pendiente_cotizacion` vinculada a `partnerId`.
- **Evidencia:** `B2BPortalView.tsx:78-97`, `handleCrearReservaB2B :3775-3819`.

#### CU-023 — Canjear puntos

- **Actor:** cliente autenticado.
- **Precondición:** puntos disponibles ≥ 15.
- **Postcondición:** descuento aplicado al total; puntos descontados al confirmar la reserva.
- **Evidencia:** `points.ts:37-52`, `InteractivePrototype.tsx:657-686`, `:3193-3270`.

#### CU-024 — Publicar o rechazar paquete

- **Actor:** administrador.
- **Precondición:** paquete en `pendiente_aprobacion`.
- **Postcondición:** `publicado` o `rechazado` con motivo.
- **Evidencia:** `handleReviewTour :2467-2508`.

## 3.2 Vista lógica

### 3.2.1 Sistema

La vista lógica se organiza en tres grupos:

1. **Componentes de aplicación:** `App`, `InteractivePrototype` y componentes visuales especializados.
2. **Servicios externos:** Supabase Auth/PostgREST/Storage, Gmail SMTP y enlaces de WhatsApp.
3. **Módulos puros:** `bookingRules`, `points` y `whatsapp`.

### 3.2.1.1 Diagrama de clases

**Figura 3. Diagrama de clases de dominio.** Código fuente en `diagramas/13_clases_dominio.mmd`. Las clases reflejan `src/types.ts`; las relaciones con tour, lancha y guía son lógicas porque no se verificó foreign key en el esquema vivo.

```mermaid
classDiagram
  class Booking
  class Tour
  class Profile
  class Pago
  class Lancha
  class Guia
  Booking "*" --> "1" Tour : tourId (lógico)
  Booking "*" --> "0..1" Lancha : lanchaId (lógico)
  Booking "1" *-- "0..*" Pago : pagos JSONB
```

### 3.2.1.2 Diagramas de interacción

#### 3.2.1.2.1 Diagramas de secuencia

**Figura 4. Secuencia de reserva y aprobación.** Código fuente en `diagramas/03_secuencia_reserva.mmd`.

**Figura 5. Secuencia de recuperación de contraseña.** Código fuente en `diagramas/04_secuencia_recuperacion.mmd`.

#### 3.2.1.2.2 Diagrama de colaboración o comunicación

**Figura 6. Colaboración en la validación.** Código fuente en `diagramas/09_colaboracion_validacion.mmd`.

### 3.2.2 Interfaces

Las pantallas se documentan en el Capítulo 5 con capturas reales. La vista lógica las vincula con los componentes que las producen:

- Portal público: `InteractivePrototype.tsx:5178-6497`.
- Panel operador: `:6511-7981`.
- Panel administrador: `:7982-10140`.
- Portal aliado: `B2BPortalView.tsx`.

### 3.2.3 Base de datos

El modelo de datos completo se documenta en `docs/auditoria/modelo_datos.md` y se resume aquí:

**Figura 7. Diagrama entidad-relación.** Código fuente en `diagramas/07_entidad_relacion.mmd`.

**Tabla 8. Tablas verificadas en vivo**

| Tabla | Registros observados | Función principal |
|---|---|---|
| `profiles` | 1 (tras depuración; 9 al momento de la auditoría) | Identidad, rol y puntos |
| `clients` | 8 | Catálogo de clientes |
| `tours` | 4 | Catálogo de paquetes |
| `boats` | 4 | Flota |
| `guides` | 3 | Capitanes / guías |
| `bookings` | 7 | Reservas |
| `loyalty_transactions` | 0 | Movimientos de puntos |
| `partners`, `islands`, `tour_extras`, `local_recommendations` | catálogos | Soporte de negocio |

Se verificaron 23 políticas RLS, 6 funciones en `public`, 2 triggers en `public` y el bucket `comprobantes` en modo privado. El campo `fecha_tour` es de tipo texto en la base de datos viva y `clients.id` es `bigint`; ambas características difieren del modelo descrito en el DAS anterior.

## 3.3 Vista de procesos

La vista de procesos describe la ejecución temporal y el manejo de estados:

- La reserva pública pasa de `pendiente_validacion` a `confirmada`, `pendiente_pago` o `cancelada`.
- La reserva B2B nace en `pendiente_cotizacion`.
- La cola offline reintenta operaciones sobre lanchas y guías cada 10 segundos y al evento `online`.
- El programa de sincronización Realtime vuelve a cargar bookings y clients cuando cambian esas tablas.
- La recuperación de contraseña es un proceso asíncrono que depende del correo externo.

**Figura 8. Estados de la reserva.** Código en `diagramas/05_procesos_estados.mmd`.

**Figura 9. Actividad de reserva.** Código en `diagramas/10_actividad_reserva.mmd`.

**Figura 10. Actividad de recuperación.** Código en `diagramas/11_actividad_recuperacion.mmd`.

## 3.4 Vista de despliegue

**Figura 11. Despliegue real.** Código fuente en `diagramas/06_despliegue.mmd`.

La SPA se publica en Vercel desde la rama `main`. Supabase concentra PostgreSQL, Auth, PostgREST y Storage. Los correos de recuperación salen por Gmail SMTP. WhatsApp e Instagram/TikTok son enlaces externos, no integraciones de servidor. No existe servidor de aplicación desplegado por el equipo.

```mermaid
flowchart TB
  NAV["Navegador"] --> VERCEL["Vercel SPA"]
  VERCEL --> SUPA["Supabase Auth / PostgREST / Storage / PostgreSQL"]
  SUPA --> SMTP["Gmail SMTP"]
  NAV --> WA["WhatsApp por enlace"]
```

## 3.5 Escenarios (+1)

**Figura 12. Trazabilidad de escenarios.** Código en `diagramas/08_escenarios.mmd`.

**Tabla 9. Escenarios representativos y vistas relacionadas**

| Escenario | Casos de uso | Vista lógica | Vista de procesos | Vista de despliegue |
|---|---|---|---|---|
| Reserva pública con comprobante | CU-012, CU-013 | `InteractivePrototype`, `bookingRules`, Storage | `03_secuencia_reserva`, `10_actividad_reserva` | Vercel → Supabase |
| Aprobación y factura | CU-007, CU-009, CU-011 | Validación, puntos, jsPDF | `09_colaboracion_validacion` | Supabase → wa.me |
| Recuperación de contraseña | CU-020 | Auth, `profiles` | `04_secuencia_recuperacion`, `11_actividad_recuperacion` | Supabase → Gmail → Vercel |
| Reserva B2B | CU-022 | `B2BPortalView`, `partners` | INSERT `pendiente_cotizacion` | Supabase |

---

# Capítulo 4. Seguridad e integridad

La autenticación se apoya en Supabase Auth. La autorización se expresa en dos niveles: el frontend selecciona panel según `profile.rol`, y PostgreSQL aplica RLS con políticas por rol. La clave anon/publishable es pública y está protegida por las políticas; no se usa la clave `service_role` en el navegador.

Las medidas implementadas y verificadas son:

- `REVOKE SELECT` a anónimo en `bookings` y `clients`.
- RPC `track_reserva` para consulta pública controlada por código y teléfono.
- Funciones `SECURITY DEFINER` con ámbito restringido.
- Trigger que impide el auto-cambio de rol.
- Trigger que valida montos y recalcula saldo.
- Bucket privado y URL firmada con expiración de 600 segundos.
- Cambio obligatorio de contraseña para personal creado por el administrador.
- Validación de comprobantes por formato y tamaño.

Limitaciones: la prevención de doble asignación de lancha/guía es una alerta de aplicación, no una restricción de base de datos verificada; no existe envío automático de WhatsApp; no hay restauración de sesión al recargar; el panel admin permite copiar un SQL histórico con `DISABLE ROW LEVEL SECURITY`. Estos puntos se documentan como pendientes y no como decisiones implementadas.

---

# Capítulo 5. Interfaces

Las figuras siguientes utilizan capturas reales del sistema. Las capturas históricas se identifican explícitamente como tales y no se usan para representar el estado actual.

**Figura 13. Inicio actual.**  
`figuras/despues-hero.png`. Muestra el hero a sangre completo, navegación superior y botones de excursiones. Relación: Capítulo 2 y vista de casos de uso.

**Figura 14. Ficha de tour.**  
`figuras/despues-tour-modal.png`. Modal abierto al seleccionar una tarjeta del catálogo. Relación: CU-012 y vista lógica.

**Figura 15. Formulario de reserva.**  
`figuras/despues-formulario.png`. Pasos, pago y comprobante obligatorio. Relación: CU-012, CU-013.

**Figura 16. Factura única.**  
`figuras/despues-factura.png`. Estado en espera de aprobación, total, abono, saldo y QR. Relación: CU-011 y CU-012.

**Figura 17. Portal de acceso.**  
`figuras/despues-login.png`. Inicio de sesión con controles de visibilidad de contraseña. Relación: CU-001 y CU-020.

**Figura 18. Recuperación enviada.**  
`figuras/despues-recuperacion-enviado.png`. Confirmación de envío de enlace; la transición posterior a nueva contraseña se documenta en `04_secuencia_recuperacion.mmd`. Relación: CU-020.

**Figura 19. Inicio histórico.**  
`figuras/antes-home.png`. Evidencia del estado previo al rediseño; no representa la interfaz actual.

**Figura 20. Formulario histórico.**  
`figuras/antes-formulario.png`. Evidencia comparativa del formulario antes de la reorganización.

---

# Capítulo 6. Trazabilidad y control de calidad

## 6.1 Coherencia verificada

- La arquitectura descrita coincide con `package.json` y `src/lib/supabase.ts`: no hay backend propio.
- Los casos de uso se corresponden con los handlers documentados en `InteractivePrototype.tsx`.
- El diagrama de clases se deriva de `src/types.ts`.
- El diagrama ER se deriva de las migraciones y de la consulta en vivo a `information_schema`.
- Las secuencias reproducen los handlers de reserva, aprobación y recuperación.
- El despliegue corresponde a Vercel y Supabase.

## 6.2 Discrepancias registradas

| Fuente anterior | Situación actual | Tratamiento en este DAS |
|---|---|---|
| Backend Node/Express | No existe | Corregido en capítulo 2 y vistas lógica/despliegue |
| Sin autorregistro | Registro público activo | CU-021 añadido |
| Administrador hereda operador | Paneles propios | Matriz de actores actualizada |
| Comprobante después de reservar | Comprobante en el formulario | CU-012/CU-013 actualizados |
| Envío automático de factura | `mailto:` y wa.me | CU-010 marcado como parcial |
| `change_history` | No existe | No se documenta como tabla vigente |

## 6.3 Pruebas y evidencia

El sistema cuenta con 13 pruebas Playwright que cubren landing, login, catálogo, reserva con comprobante, QR, fechas inválidas, formato de comprobante, cupos agotados, ocultación de paquetes no publicados, guía local, puntos sin sesión, registro y búsqueda por teléfono exacto. El resultado registrado fue 13/13 en verde.

---

# Capítulo 7. Limitaciones y trabajo pendiente

El documento no afirma que el sistema esté libre de deuda técnica. Para completar el ciclo documental y técnico, el equipo debe resolver los puntos registrados en `docs/auditoria/pendientes_confirmacion.md`, entre ellos:

1. Confirmar la vigencia del perfil de Carlos Méndez y la denominación Capitán/Guía.
2. Definir si se implementará envío automático de correo y WhatsApp Business API.
3. Decidir si se crearán índices únicos para prevenir doble asignación en base de datos.
4. Persistir el historial de cambios o retirar definitivamente la referencia histórica.
5. Ampliar la cola offline a reservas y pagos si la operación en el muelle lo requiere.
6. Eliminar el SQL histórico con `DISABLE ROW LEVEL SECURITY` del panel administrativo.
7. Hacer que Guía Local consuma `local_recommendations` en lugar de datos mock.
8. Restaurar la sesión del usuario al recargar la página.
9. Actualizar `SUPABASE_SETUP.md` para reflejar bucket privado y SMTP real.
10. Asignar responsables reales en el tablero de trabajo.

Mientras esos puntos permanezcan abiertos, este DAS describe la arquitectura verificada y no una propuesta de diseño futuro.
