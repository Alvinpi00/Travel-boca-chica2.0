/**
 * Tokens de movimiento: única fuente de verdad para duración, curvas y springs.
 * Jerarquía (de menor a mayor importancia visual):
 *   micro   150–250 ms  → hover, press, toggles
 *   base    250–450 ms  → cambios de estado, menús, modales
 *   slow    600–900 ms  → revelado de sección, hero (momentos escasos)
 */
export const DUR = { micro: 0.18, fast: 0.25, base: 0.4, slow: 0.7, hero: 0.9 } as const;

export const EASE = {
  /** Entradas: arranca rápido y aterriza suave */
  premium: [0.16, 1, 0.3, 1],
  /** Salidas y hover */
  out: [0.33, 1, 0.68, 1],
  /** Movimientos de ida y vuelta (indicadores) */
  inOut: [0.65, 0, 0.35, 1],
} as const;

/** Spring para elementos que siguen al usuario (indicador de pestañas, drag). */
export const SPRING = { type: 'spring', stiffness: 380, damping: 34, mass: 0.8 } as const;
