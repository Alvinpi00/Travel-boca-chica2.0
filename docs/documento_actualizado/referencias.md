# Referencias del DAS actualizado

## A. Referencias académicas y metodológicas

1. Kruchten, P. B. (1995). *The 4+1 View Model of Architecture*. IEEE Software, 12(6), 42–50.
2. Object Management Group. *Unified Modeling Language (UML) — Infrastructure and Superstructure Specifications*. Documento oficial disponible en https://www.omg.org/spec/UML/.
3. Pressman, R. S. y Maxim, B. R. (2020). *Software Engineering: A Practitioner’s Approach* (9.ª ed.). McGraw-Hill. Referencia metodológica general; no se utilizan datos de esta obra para afirmar decisiones del proyecto.
4. Sommerville, I. (2016). *Software Engineering* (10.ª ed.). Pearson. Referencia metodológica general.

## B. Documentación oficial de tecnologías utilizadas

5. React. *Documentación oficial*. https://react.dev/
6. Vite. *Documentación oficial*. https://vite.dev/
7. Tailwind CSS. *Documentación oficial*. https://tailwindcss.com/docs
8. TypeScript. *Handbook oficial*. https://www.typescriptlang.org/docs/
9. Supabase. *Documentación oficial de Auth, Database, Storage y REST*. https://supabase.com/docs
10. Supabase. *Management API*. https://supabase.com/docs/reference/api/introduction
11. Playwright. *Documentación oficial*. https://playwright.dev/docs/intro
12. jsPDF. *Documentación oficial*. https://github.com/parallax/jsPDF
13. qrcode (Node/browser). *Repositorio y documentación*. https://github.com/soldag/qrcode
14. Motion (React). *Documentación oficial*. https://motion.dev/docs/react
15. Vercel. *Documentación de despliegue y protección de despliegues*. https://vercel.com/docs

## C. Evidencia interna del repositorio

16. `README.md` — descripción general, flujo de reserva y comandos de verificación.
17. `SUPABASE_SETUP.md` — procedimientos de base de datos y configuración operativa.
18. `docs/INFORME_IMPLEMENTACION.md` — registro de implementaciones y comparación visual antes/después.
19. `docs/auditoria/auditoria_tecnica.md` — auditoría técnica completa.
20. `docs/auditoria/inventario_funcionalidades.md` — inventario funcional con estados.
21. `docs/auditoria/modelo_datos.md` — esquema vivo y relaciones verificadas.
22. `docs/auditoria/diferencias_versiones.md` — matriz DAS anterior vs. sistema actual.
23. `docs/auditoria/pendientes_confirmacion.md` — información pendiente de validación por el equipo.
24. `package.json`, `tsconfig.json`, `vite.config.ts`, `playwright.config.ts` — dependencias y configuración real.
25. `src/App.tsx`, `src/components/*.tsx`, `src/lib/*.ts`, `src/types.ts`, `src/data/*.ts` — implementación verificada.
26. `supabase/schema.sql`, `hardening.sql`, `tour_approval.sql`, `staff_management.sql`, `auth_profiles_fix.sql` — migraciones ejecutadas.
27. `tests/tbc-smoke.spec.ts`, `tests/tbc-qr.spec.ts`, `tests/tbc-validation.spec.ts` — evidencia de verificación automatizada.
28. `docs/captures/*.png` — capturas reales de interfaces.

## D. Referencia histórica

29. Pimentel, A. y Lezcano, E. (2026). *Documento de Arquitectura de Software: Travel Boca Chica — Sistema de Gestión de Reservas Turísticas*. Versión v1.0, 6 de julio de 2026. Archivo en el repositorio: `docs/Documento de arquitectura de Software Travel Boca Chica (1).pdf`.

> Nota de trazabilidad: el documento anterior cita una entrevista al señor Carlos Méndez, sesiones de lluvia de ideas y capturas de Supabase como insumos. Esos artefactos no se encuentran en el repositorio actual; por ello se conservan como antecedentes históricos y se marcan como no verificables en la auditoría.
