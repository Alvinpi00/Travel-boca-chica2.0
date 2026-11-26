# Archivos que puedes editar para mejorar la interfaz del visitante

Guía rápida para reorganizar/rediseñar la experiencia pública sin tocar la lógica de reservas, Supabase ni los paneles internos.

> Los números de línea son orientativos: usa los textos de búsqueda porque se mueven con cada cambio.

## Copias editables

Dentro de `archivos/` hay una copia completa de los archivos que puedes editar, con la misma estructura que el proyecto:

```text
docs/para-editar/archivos/
├── index.html
└── src/
    ├── index.css
    ├── components/
    │   ├── InteractivePrototype.tsx
    │   ├── ImageCarousel.tsx
    │   ├── ExtrasSelector.tsx
    │   ├── RegistroView.tsx
    │   ├── QRReservation.tsx
    │   └── ui/index.tsx
    ├── data/
    │   ├── toursData.ts
    │   └── mockData.ts
    ├── hooks/useScrollHeader.ts
    └── lib/motion.ts
```

**Importante:** son copias, no los archivos que usa la app. Puedes editarlas aquí y luego llevar los cambios al proyecto con:

```bash
bash docs/para-editar/sincronizar.sh
```

Después verifica:

```bash
export PATH=/tmp/opencode/node/bin:$PATH
npx tsc --noEmit && npm run build && npm test
```

También puedes editar directamente los archivos en `src/`; esta carpeta existe para tener el conjunto completo a mano.

---

## 1. Edición visual directa (lo más seguro)

| Archivo | Qué controla | Cómo ubicarse |
|---|---|---|
| `src/components/InteractivePrototype.tsx` | Toda la vista pública: menú, inicio, catálogo, formulario, éxito y consulta | `Navegación principal`, `clientSubTab === 'about'`, `clientSubTab === 'catalog'`, `clientSubTab === 'booking_form'`, `clientSubTab === 'success'`, `clientSubTab === 'track'` |
| `src/index.css` | Paleta, botones, tarjetas, keyframes, reveal y `prefers-reduced-motion` | `@theme`, `.tbc-btn`, `.tbc-card`, `@keyframes`, bloque final `motion-additions` |
| `src/components/ui/index.tsx` | Primitivas de movimiento reutilizables | `Reveal`, `Stagger`, `PageTransition`, `ScrollProgress`, `HeroLines`, `ModalShell`, `AnimatedTabs` |
| `src/hooks/useScrollHeader.ts` | Que la barra del visitante se oculte al bajar y vuelva al subir | `useScrollHeader()` |
| `src/components/ImageCarousel.tsx` | Carrusel de imágenes con swipe, pausa y accesibilidad | `ImageCarousel` |
| `src/components/ExtrasSelector.tsx` | Tarjetas de extras dentro del formulario de reserva | `ExtrasSelector` |

### Secciones del archivo principal

- **Menú del visitante:** `Navegación principal — barra teal estilo sitio oficial`.
- **Inicio / hero:** `clientSubTab === 'about'`.
  - Hero: `Siente la magia`, `Golfo de`, `Ver excursiones`, `Consultar mi reserva`.
  - Bienvenida: `BIENVENIDA EDITORIAL`.
  - Paquetes: `PAQUETES DESTACADOS`.
  - Islas e Instagram: `INSTAGRAM (DARK)`.
- **Catálogo:** `clientSubTab === 'catalog'`.
- **Formulario de reserva:** `clientSubTab === 'booking_form'`.
- **Éxito, factura y QR:** `clientSubTab === 'success'`.
- **Consultar reserva:** `clientSubTab === 'track'`.

---

## 2. Contenido e imágenes

| Archivo / carpeta | Qué editar |
|---|---|
| `src/data/toursData.ts` | Nombres, descripciones, precios, duración, capacidad, métodos de pago, datos iniciales |
| `src/data/mockData.ts` | Islas y extras del catálogo |
| `src/assets/images/` | Imagen principal del hero |
| `public/ig/` | Galería `ig1.jpg` … `ig12.jpg` y `logo.jpg` |
| `index.html` | Título del navegador, metadatos y fuentes |

---

## 3. Con cuidado (afecta comportamiento, no solo estilo)

| Archivo | Por qué tener cuidado |
|---|---|
| `src/lib/motion.ts` | `DUR`, `EASE` y `SPRING` cambian **todas** las animaciones |
| `src/lib/bookingRules.ts` | Validación de cupos, fechas y comprobantes |
| `src/lib/points.ts` | Reglas de puntos (1 punto/$1, 15 puntos = $1) |
| `src/lib/whatsapp.ts` | Construcción de enlaces `wa.me` |
| `src/App.tsx` | Header global y cambio de `persona`; afecta también a staff |
| `src/components/RegistroView.tsx` | Registro público crea cuentas reales en Supabase Auth |
| `src/components/QRReservation.tsx` | Pase de abordaje; el QR lleva el código de reserva |
| `src/components/MiniProfile.tsx`, `MisPuntosView.tsx` | Solo clientes con sesión iniciada |

---

## 4. No tocar para un rediseño visual

- `src/types.ts` — contratos de datos.
- `supabase/*.sql` — esquema, RLS y funciones.
- `src/lib/supabase.ts` — configuración y credenciales.
- `aplicables/` — material de referencia; ya está integrado en `src/`.
- Paneles de **operador** y **administrador** dentro de `InteractivePrototype.tsx` (ramas de `persona`).

---

## 5. Recetas rápidas

| Quieres cambiar | Edita |
|---|---|
| Texto del hero | Busca `Siente la magia` en `InteractivePrototype.tsx` |
| Botones del hero | Busca `Ver excursiones` y `Consultar mi reserva` |
| Colores de marca | `@theme` en `src/index.css` (`--color-sky-*`, `--color-ink-*`) |
| Velocidad de animaciones | `DUR` y `EASE` en `src/lib/motion.ts` |
| Fotos de la galería | `public/ig/` |
| Nombre/precio de un tour | `src/data/toursData.ts` |
| Estilo de una tarjeta | `.tbc-card` / `.tbc-card-hover` en `src/index.css` |

---

## 6. Verificación obligatoria

```bash
export PATH=/tmp/opencode/node/bin:$PATH
npx tsc --noEmit
npm run build
npm test
```

La versión compilada se ve en `http://localhost:4173/` (servidor `npm run preview`). Recuerda recargar después de cada `npm run build`.

Revisa también la pestaña “Reducer movimiento” del sistema: el bloque `@media (prefers-reduced-motion: reduce)` debe seguir presente al final de `src/index.css`.
