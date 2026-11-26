// Reglas de negocio puras del flujo de reservas.
// Se_extraen de InteractivePrototype para poder probarlas y reutilizarlas sin acoplamiento a React.

export interface CupoOcupado {
  tourId: string;
  fechaTour: string;
  horaSalida: string;
  estado: string;
  cantidadAdultos: number;
  cantidadNinos: number;
}

export interface Disponibilidad {
  capacidad: number;
  ocupados: number;
  disponibles: number;
  solicitados: number;
  suficiente: boolean;
  capacidadBarcos: number;
  sinLanchas: boolean;
}

export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function isValidFutureDate(fecha: string): boolean {
  return Boolean(fecha) && fecha >= todayISO();
}

export function normalizarTelefono(telefono: string): string {
  return String(telefono || '').replace(/\D/g, '');
}

export function calcularCupos(
  bookings: CupoOcupado[],
  tourId: string,
  fecha: string,
  hora: string,
  capacidadTour: number,
  adultos: number,
  ninos: number,
  barcos: Array<{ id: string; capacidadMax: number; estado: string }> = []
): Disponibilidad {
  const ocupados = bookings
    .filter(b =>
      b.tourId === tourId &&
      b.fechaTour === fecha &&
      b.horaSalida === hora &&
      b.estado !== 'cancelada'
    )
    .reduce((sum, b) => sum + b.cantidadAdultos + b.cantidadNinos, 0);
  const solicitados = Math.max(0, Number(adultos) || 0) + Math.max(0, Number(ninos) || 0);

  // Capacidad real del día: tour limitado por las lanchas libres en esa salida.
  const lanchasOcupadas = new Set(
    bookings
      .filter((b: any) =>
        b.lanchaId && b.fechaTour === fecha && b.horaSalida === hora && b.estado !== 'cancelada'
      )
      .map((b: any) => b.lanchaId)
  );
  const capacidadBarcos = barcos.length > 0
    ? barcos
        .filter(b => b.estado === 'disponible' && !lanchasOcupadas.has(b.id))
        .reduce((sum, b) => sum + Math.max(0, Number(b.capacidadMax) || 0), 0)
    : Number.POSITIVE_INFINITY;
  const sinLanchas = barcos.length > 0 && capacidadBarcos === 0;
  const capacidad = Math.max(0, Math.min(Math.max(0, Number(capacidadTour) || 0), capacidadBarcos));

  return {
    capacidad,
    ocupados,
    disponibles: Math.max(0, capacidad - ocupados),
    solicitados,
    suficiente: capacidad > 0 && !sinLanchas && ocupados + solicitados <= capacidad,
    capacidadBarcos: Number.isFinite(capacidadBarcos) ? capacidadBarcos : 0,
    sinLanchas,
  };
}

export const MAX_COMPROBANTE_BYTES = 5 * 1024 * 1024;

export function validarComprobante(file: File): { ok: boolean; mensaje?: string } {
  if (!file) return { ok: false, mensaje: 'Selecciona un archivo.' };
  if (file.size > MAX_COMPROBANTE_BYTES) {
    return { ok: false, mensaje: 'El comprobante no debe superar los 5 MB.' };
  }
  const tipo = (file.type || '').toLowerCase();
  const extension = file.name.split('.').pop()?.toLowerCase() || '';
  const permitido = tipo.startsWith('image/') || tipo === 'application/pdf' || ['jpg', 'jpeg', 'png', 'webp', 'pdf'].includes(extension);
  if (!permitido) {
    return { ok: false, mensaje: 'Formato no válido. Usa JPG, PNG, WEBP o PDF.' };
  }
  return { ok: true };
}
