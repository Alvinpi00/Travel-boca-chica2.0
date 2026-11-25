# Pendientes de confirmación del equipo

Preguntas que la auditoría **no pudo responder con evidencia del repositorio o del sistema en vivo**. Deben resolverse antes de redactar el DAS definitivo.

| # | Pregunta | Por qué no pudo verificarse | Impacto en el DAS |
|---|---|---|---|
| P-01 | ¿Carlos Méndez sigue siendo el usuario piloto / entrevistado? | El PDF lo nombra y el código conserva la cadena “Carlos Méndez (Operador)” en el historial (`InteractivePrototype.tsx:1182`), pero no hay evidencia de que siga vigente | Perfil de usuario y actores |
| P-02 | ¿Existe transcripción de la entrevista y notas del brainstorming originales? | El PDF los cita como insumos, pero no están en el repositorio (solo `specsData.ts` contiene especificaciones técnicas) | Técnicas de recopilación y trazabilidad de requerimientos |
| P-03 | ¿Se mantiene la entidad “Capitán” como nombre de negocio o se adopta “Guía”? | El PDF usa Capitán; el código usa `guides` y la UI alterna “Capitán / Guía” | Glosario y modelo de datos |
| P-04 | ¿El registro público de clientes está aprobado? | El PDF afirmaba “no existe autorregistro”; hoy `RegistroView.tsx:50` permite `signUp` | Caso de uso de registro y política de roles |
| P-05 | ¿Se requiere envío automático de correo y WhatsApp? | Hoy el correo abre `mailto:` y WhatsApp abre `wa.me`; no hay API de WhatsApp ni servicio de correo transaccional en el frontend | CU-010 y Marco de envíos |
| P-06 | ¿Se acepta Gmail como remitente definitivo o se adquirirá dominio propio? | Se configuró SMTP con Gmail; no hay dominio verificado en Resend | Vista de despliegue y continuidad del servicio |
| P-07 | ¿Deben crearse índices únicos en PostgreSQL para lancha/fecha y guía/fecha? | Hoy la prevención de doble asignación es solo una alerta en la UI; no se verificó restricción en BD | Seguridad e integridad |
| P-08 | ¿Debe persistirse el historial de cambios? | `bookings.historial_cambios` no existe en vivo; la tabla `change_history` del PDF tampoco; el historial vive en memoria | Modelo de datos y auditoría |
| P-09 | ¿Debe ampliarse la cola offline a reservas y pagos? | `tbc_offline_queue` solo cubre boats/guides (`:158-225`) | Vista de procesos y resiliencia |
| P-10 | ¿Debe eliminarse el bloque de SQL legacy que contiene `DISABLE ROW LEVEL SECURITY`? | Existe como texto copiable en el panel admin (`:4280-4322`); no se ejecuta automáticamente, pero contradice la política de seguridad | Seguridad y documentación |
| P-11 | ¿Debe `GuiaLocalView` consumir la tabla `local_recommendations` en lugar de datos mock? | La tabla existe y se carga en estado, pero el componente importa `INITIAL_LOCAL_RECOMMENDATIONS` (`GuiaLocalView.tsx:4`) | Estado de funcionalidad F-16 |
| P-12 | ¿Los clientes deben poder ver sus propias reservas tras recargar la página? | No hay `getSession()` al arrancar y la policy `bookings_select_own` está inactiva por `REVOKE SELECT ... FROM anon`; hoy solo se ve la reserva creada en la sesión actual | CU-014 y vista de procesos |
| P-13 | ¿Se confirmó que no se usará backend Node/Express? | No existe `server.js` ni dependencia `express`; el PDF lo describe como capa de lógica | Arquitectura tecnológica (punto crítico) |
| P-14 | ¿Se adoptarán rutas URL reales (react-router) en lugar de subtabs? | Hoy la navegación depende de estado en React | SEO, historial del navegador y vista lógica |
| P-15 | ¿Quiénes serán los responsables reales en Trello? | El tablero usa etiquetas simuladas “Compañero 1/2/General” y un solo miembro real invitado | Plan de trabajo del nuevo DAS |
| P-16 | ¿Se actualizará `SUPABASE_SETUP.md` y el README para reflejar bucket privado, Gmail SMTP y `auth_profiles_fix.sql`? | Hoy `SUPABASE_SETUP.md` describe el bucket como público y omite SMTP | Documentación operativa |
| P-17 | ¿Se conservan las columnas heredadas `is_custom`, `islas_seleccionadas` y `custom_*`? | Están en la BD pero la UI eliminó Tour Personalizado | Modelo de datos: deuda técnica |
| P-18 | ¿Qué alcance tendrá el módulo de aliados? | Existe portal B2B y tabla `partners`, pero no se verificaron reglas de negocio de incentivos más allá de mostrar porcentaje/monto fijo | CU B2B y reglas de negocio |
| P-19 | ¿Cuál es la fuente válida de los aliados? | `supabase/schema.sql:306` siembra “Hotel Butterworth L” con incentivo fijo 500 y eso es lo que existe en vivo, pero `src/data/mockData.ts:205-211` define “Resort Isla Palenque” con incentivo fijo 25 como dato local de respaldo | Inventario de aliados e incentivos |

---

## Decisiones registradas (25/11/2026)

- **P-11, P-18 y P-19 quedan resueltos por decisión del producto:** se retiran por completo los módulos de **Guía Local** y **Aliados / portal B2B**. Ya no se mantiene la pestaña de guía local, el rol `aliado` ni el portal B2B.
- Las tablas `partners` y `local_recommendations` y la columna `partner_id` se conservan como esquema heredado, sin consumo en la aplicación. Si se decide limpiarlas, se hará en una migración posterior.

---

## Elementos marcados como “No verificable” en la auditoría

- Transcripción original de la entrevista y material del brainstorming (solo referenciados en el PDF).
- Capturas originales de Supabase que acompañaban al PDF (no están en el repositorio; la auditoría usó consultas en vivo).
- Equivalencia exacta entre el modelo de análisis del PDF y las decisiones de diseño posteriores no documentadas en código.
- Versiones de hardware del cliente más allá de “navegador actualizado” (no hay métricas de dispositivos reales).

Todos estos puntos deben resolverse con el equipo antes de afirmar que el nuevo DAS está completo.
