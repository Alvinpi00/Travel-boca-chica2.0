# Comparación: DAS anterior vs. sistema actual
> **Nota de vigencia (25/11/2026):** los módulos de aliados/portal B2B y guía local fueron retirados. Las referencias a `partners`, `local_recommendations`, `B2BPortalView`, `GuiaLocalView` y al rol `aliado` en este documento corresponden al estado auditado originalmente y ya no describen la aplicación vigente.


**Documento anterior analizado:** `docs/Documento de arquitectura de Software Travel Boca Chica (1).pdf` (39 páginas, fecha 6 julio 2026, autores Alvin Pimentel y Ernesto Lezcano; historial v0.1/v0.5/v1.0 entre 24/06 y 08/07/2026).  
El usuario se refiere a él como `DAS_anterior.pdf`; en el repositorio existe con el nombre indicado arriba.

**Clasificación aplicada:** Vigente · Requiere actualización · Obsoleto · No verificable · Requiere confirmación del equipo.

---

## 1. Clasificación de elementos del PDF

| Elemento del PDF | Clasificación | Motivo / evidencia actual |
|---|---|---|
| Objetivo del documento (§2.1.1) | Vigente | Sigue siendo referencia técnica y comunicación con interesados |
| Descripción general del sistema (§2.1.2) | Requiere actualización | Ahora incluye pago online obligatorio, roles ampliados y fidelización (`InteractivePrototype.tsx:5580+`) |
| Definiciones y acrónimos (§2.1.3) | Requiere actualización | Faltan PayPal, RLS, RPC, SPA, publishable key, Motion, jsPDF |
| Referencias (§2.1.4) | No verificable / requiere confirmación | El PDF cita entrevista, brainstorming y capturas Supabase; en el repo solo hay `specsData.ts` y migraciones, no la transcripción ni las notas de ideación |
| Actores del negocio (§2.1.5) | Requiere actualización | Se añade **Aliado**; el Administrador no hereda literalmente el panel del Operador, tiene panel propio (`persona === 'administrador'`, `:7982+`) |
| Entidades del negocio (§2.1.6) | Requiere actualización | Siguen Reserva, Tour, Lancha, Capitán, Comprobante, Factura; se añaden `profiles`, `partners`, `loyalty_transactions`, `tour_extras`, `islands`, `local_recommendations` |
| Modelo de análisis del negocio (§2.1.7) | Vigente con cambios | El flujo reserva→pago→validación→factura sigue vigente; se añade aprobación de paquetes y puntos |
| Técnicas de recopilación (§2.1.8) | No verificable | Brainstorming y entrevista están documentados en el PDF pero no hay artefactos en el repo |
| Audiencia meta y persona “Carlos Méndez” (§2.1.9) | Requiere confirmación | El nombre sigue apareciendo en cadenas del código (`InteractivePrototype.tsx:1182`), pero no hay evidencia de que siga siendo el usuario piloto |
| Arquitectura cliente-servidor de tres capas con backend Node/Express (§2.1.10) | **Obsoleto** | No existe `server.js` ni dependencia `express`; la SPA se comunica directamente con Supabase (`src/lib/supabase.ts`) |
| Tecnologías (§2.1.11) | Requiere actualización | React 19/Vite/Tailwind/Supabase/Git vigentes; Node/Express y “servidor con Node.js” obsoletos; nuevos: TypeScript, Motion, jsPDF, qrcode, Playwright, Vercel, Gmail SMTP |
| Diagrama de casos de uso y generalización Admin→Operador (§3.1.1) | Requiere actualización | Diagrama editable actual en `diagramas/01_casos_de_uso.mmd`; la herencia se sustituye por roles con paneles propios |
| Escenarios CU-001 a CU-019 (§3.1.2) | Requiere actualización | La mayoría sigue vigente; ver matriz §2 abajo |
| Vista lógica / interfaces (§3.2.2) | Requiere actualización | Capturas reales nuevas en `docs/captures/`; se añaden modal de tour, mini perfil, portal B2B, recuperación |
| Base de datos (§3.2.3) | Requiere actualización | Esquema vivo verificado; nuevos campos y RLS; `clients.id` es bigint y `bookings.fecha_tour` es text, no DATE |
| Tabla `change_history` del PDF | Obsoleto / no implementada | No existe en el esquema vivo; solo aparece en un SQL de ejemplo copiable en la UI (`InteractivePrototype.tsx:4295-4309`) |

---

## 2. Matriz comparativa detallada

| Elemento | Versión anterior (PDF) | Estado actual | Diferencia | Acción documental | Evidencia |
|---|---|---|---|---|---|
| Arquitectura | 3 capas: React → Node/Express REST → PostgreSQL | SPA React → Supabase (PostgREST/Auth/Storage) → PostgreSQL | Desaparece backend propio | Reescribir vista de despliegue y lógica | `package.json` sin `express`; `src/lib/supabase.ts:1-27` |
| Gestión de estado | No documentada | `useState` local en `InteractivePrototype`; sin Context ni Redux | Estado centralizado en un componente grande | Documentar como deuda técnica | `:42-153` |
| Enrutamiento | No documentado | Cambio de vistas por `clientSubTab`/`operatorSubTab`/`adminSubTab`; sin react-router | Navegación por estado, no por URL | Registrar limitación para SEO/history | `:150-153`, `:4450-4520` |
| Autenticación | Personal interno, sin autorregistro | Supabase Auth; registro público permitido; 4 roles | Cambio de modelo de identidad | Actualizar CU-001 y política de roles | `RegistroView.tsx:50`, `:4908+` |
| Recuperación | No documentada | Enlace por correo vía Gmail SMTP | Funcionalidad nueva | Añadir caso de uso y secuencia | `:4590-4775`; `diagramas/04` |
| Roles | Turista, Operador, Administrador | + Cliente registrado + Aliado | Nuevo actor Aliado | Añadir actor y caso B2B | `B2BPortalView.tsx`, `:6498` |
| Alta de usuarios | Operador/Admin gestionan cuentas | Solo Admin crea personal con contraseña temporal | Reducción de permisos | Actualizar CU-015 a parcial | `handleCrearStaff :2509`, `staff_management.sql` |
| Tours | Admin crea/edita directamente | Operador propone → Admin publica/rechaza | Nuevo flujo de aprobación | Actualizar CU-016 | `tour_approval.sql`, `:2467-2508` |
| Reserva pública | Solicitud → luego subir comprobante | Pago + comprobante en el mismo formulario; estado inicial `pendiente_validacion` | Cambio de estado y orden | Actualizar CU-012/CU-013 | `:723-880` |
| Métodos de pago | Transferencia, Yappy, Efectivo | + PayPal; datos reales de Banco General y correo PayPal | Ampliación | Actualizar definiciones y reglas | `toursData.ts:53-80` |
| Validación de pago | Operador verifica comprobante | Operador/Admin valida, asigna lancha y guía, abre WhatsApp | Automatización parcial | Actualizar CU-007..CU-011 | `:3124-3370` |
| Factura por correo | “Envía automáticamente al correo/WhatsApp” | PDF real; correo = `mailto:`; WhatsApp = enlace wa.me | No hay envío automático | Marcar como parcial | `:10284-10332` |
| Cupos y duplicidad | Preocupación del cliente; prevista en BD | Control en aplicación por tour+fecha+hora; sin índice único en BD | Implementación parcial | Destacar riesgo | `bookingRules.ts:34-60` |
| Reportes | Ventas por día/semana/mes | Filtros Hoy/7 días/mes actual/rango, métricas y histograma | Vigente, fechas corregidas | Confirmar vigencia | `stats :3597-3685` |
| Logística | Lancha/capitán asignados en validación | Igual + prevención de conflictos en UI + cola offline parcial | Mejora parcial | Documentar offline limitado | `:158-225`, `:3010+` |
| Internacionalización/idioma | Español | Español | Sin cambio | Vigente | `index.html lang="es"` |
| Base de datos `bookings` | columnas de reserva, comprobante, recursos | + puntos, extras, `user_id`, `partner_id`, `pagos`, `estado_publicacion` en tours | Esquema ampliado | Rehacer ER | `modelo_datos.md` |
| Seguridad | No documentada en detalle | RLS, RPC SECURITY DEFINER, roles, bucket privado, trigger anti-escalada | Nueva sección obligatoria | Añadir capítulo de seguridad | `hardening.sql`, `auth_profiles_fix.sql` |
| Despliegue | Servidor Node en nube | Vercel estático + Supabase | Cambio de infraestructura | Rehacer vista de despliegue | `diagramas/06` |
| Pruebas | No documentadas | Playwright 13 pruebas | Nueva evidencia | Añadir capítulo de verificación | `tests/*.spec.ts` |

---

## 3. Elementos que deben conservarse del PDF

- La entrevista con Carlos Méndez y sus hallazgos siguen siendo antecedentes válidos del negocio: centralización, duplicidad, reservas incompletas, historial de clientes, comprobantes y reportes. Deben conservarse como contexto histórico, marcando explícitamente qué partes se implementaron y cuáles quedaron parciales.
- Entidades de negocio Reserva, Tour, Lancha, Capitán/Guía, Comprobante y Factura siguen siendo correctas.
- La estructura de secciones del PDF (introducción, actores, entidades, técnicas, audiencia, 4+1) es adecuada para el nuevo DAS; solo debe actualizarse su contenido.
