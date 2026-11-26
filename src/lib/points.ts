// Fórmula de Puntos y Fidelización — definitiva
//
// Reglas (del informe):
//   - Acumulación: +1 punto por cada $1.00 PAGADO EN DINERO (solo cuando la
//     reserva pasa a 'confirmada' tras validar el pago). El crédito cubierto con
//     puntos canjeados NO genera puntos nuevos: solo se premia el dinero real.
//   - Canje: 15 puntos = $1.00 de crédito USD (retorno exacto del 6.67%).
//
// Ejemplo de verificación:
//   15 personas × $40 → 600 puntos → 600 / 15 = $40.00 (1 cupo gratis exacto).
//   15 personas × $65 → 975 puntos → 975 / 15 = $65.00 (1 cupo gratis exacto).

export const PUNTOS_POR_DOLLAR = 1; // 1 punto por cada $1.00 pagado
export const CUPOS_POR_CUOTA_15 = 15; // cada 15 puntos equivalen a $1.00 USD
export const DIAS_CADUCIDAD_PUNTOS = 60; // vigencia de cada acumulación
export const MILISEGUNDOS_POR_DIA = 24 * 60 * 60 * 1000;
export const TARJETA_GRATIS_DEL_CLIENTE = 'cupo_gratis_15_puntos';

/** Puntos acumulados a partir de un pago de $ X */
export function calcularPuntosPorPago(montoPagado: number): number {
  return Math.floor((montoPagado || 0) * PUNTOS_POR_DOLLAR);
}

/** Valor en dólares de los puntos acumulados (cupo de 15 = 1 dólar) */
export function puntosAaDolares(puntos: number): number {
  return (puntos || 0) / CUPOS_POR_CUOTA_15;
}

/** Cupos de $1.00 disponibles a partir de puntos */
export function cuposDisponibles(puntos: number): number {
  return Math.floor((puntos || 0) / CUPOS_POR_CUOTA_15);
}

/** Puntos disponibles = saldo actual - puntos ya canjeados en reservas activas */
export function puntosDisponibles(puntosTotales: number, puntosUsados: number): number {
  return Math.max(0, (puntosTotales || 0) - (puntosUsados || 0));
}

/** Aplica canje de puntos a una cotización */
export function aplicarCanjeAPuntosDisponibles(
  costoUSD: number,
  puntosDispon: number
): { descuento: number; puntosUsados: number; error?: string } {
  const cupos = cuposDisponibles(puntosDispon);
  if (cupos <= 0) {
    return { descuento: 0, puntosUsados: 0, error: 'Sin saldo disponible para canjear.' };
  }
  // $1 de crédito por cupo de 15 puntos
  const descuento = Math.min(costoUSD, cupos);
  return {
    descuento: descuento > 0 ? descuento : 0,
    puntosUsados: descuento > 0 ? descuento * CUPOS_POR_CUOTA_15 : 0,
  };
}

/** ¿Cómo se pasa a 'confirmada'? — disponibilidad frente al controlador de estado */
export const ESTADO_CONFIRMADO = 'confirmada';
export const ESTADO_CANCELADO = 'cancelada';
export const ESTADO_PENDIENTE_VALIDACION = 'pendiente_validacion';

/** ¿Se deben revertir puntos? — reserva confirmada pasa a cancelada */
export function reversalDePuntosSiCancelada(
  estadoPrevio: string,
  estadoNuevo: string
): boolean {
  return estadoPrevio === ESTADO_CONFIRMADO && estadoNuevo === ESTADO_CANCELADO;
}
