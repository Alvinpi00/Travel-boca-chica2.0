# Checklist antes de dar por terminado un cambio visual

Cópiala o síguela cada vez que edites la interfaz del visitante.

## Diseño

- [ ] El cambio se hizo en los archivos reales de `src/` o en las copias de `archivos/` y luego se sincronizó con `bash docs/para-editar/sincronizar.sh`.
- [ ] No se tocó lógica de reservas, Supabase ni los paneles de operador/administrador.
- [ ] El hero tiene un solo CTA principal y el secundario lleva a otro destino (`Ver excursiones` / `Consultar mi reserva`).
- [ ] La navegación móvil sigue Visible y deslizable.
- [ ] Las imágenes nuevas están en `public/ig/` o `src/assets/images/`.

## Accesibilidad y movimiento

- [ ] Los botones conservan `id` y texto claro.
- [ ] Las animaciones usan `transform`/`opacity`, no propiedades que fuercen layout.
- [ ] El bloque `@media (prefers-reduced-motion: reduce)` sigue al final de `src/index.css`.
- [ ] El carrusel sigue pausando al pasar el mouse, enfocar o tocar.
- [ ] Los iconos decorativos llevan `aria-hidden` o `alt=""` cuando corresponde.

## Verificación

- [ ] `export PATH=/tmp/opencode/node/bin:$PATH`
- [ ] `npx tsc --noEmit`
- [ ] `npm run build`
- [ ] `npm test` → 12/12
- [ ] Recargar `http://localhost:4173/` y revisar el resultado compilado.
- [ ] Commit y push a `main` y `master`.
