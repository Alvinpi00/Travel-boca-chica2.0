export type UserRole = 'operador' | 'administrador' | 'cliente_invitado';

export interface User {
  id: string;
  nombre: string;
  email: string;
  rol: UserRole;
  estado: 'activo' | 'inactivo';
}

export interface Client {
  id: string;
  nombre: string;
  telefono: string;
  email?: string;
  fechaRegistro: string;
  notas?: string;
  registradoPor: 'operador' | 'administrador' | 'invitado';
  creadoPorUsuarioId?: string;
}

export interface Tour {
  id: string;
  nombre: string;
  descripcion: string;
  duracion: string; // e.g., "4 horas" o "Día completo"
  precioAdulto: number;
  precioNino: number;
  capacidadMax: number;
  imagen: string;
  imagenes?: string[];
}

export interface Lancha {
  id: string;
  nombre: string;
  capacidadMax: number;
  estado: 'disponible' | 'mantenimiento';
}

export interface Guia {
  id: string;
  nombre: string;
  estado: 'disponible' | 'ocupado';
}

export interface Pago {
  id: string;
  fecha: string;
  monto: number;
  metodo: 'ACH' | 'Yappy' | 'Efectivo';
  comprobanteUrl?: string; // Base64 or mock url
  comprobanteName?: string;
  comprobanteType?: string;
  estado: 'pendiente' | 'aprobado' | 'rechazado';
  mensajeRechazo?: string;
  comentarios?: string;
}

export type BookingStatus = 'pendiente_pago' | 'pendiente_validacion' | 'confirmada' | 'cancelada';

export interface Booking {
  id: string; // Código único (e.g., TBC-1024)
  clienteId?: string; // Puede ser undefined si es invitado no guardado todavía en DB central
  nombreCliente: string;
  telefonoCliente: string;
  emailCliente?: string;
  tourId: string;
  isCustom?: boolean;
  customTourName?: string;
  customPrecioAdulto?: number;
  customPrecioNino?: number;
  fechaTour: string;
  horaSalida: string;
  cantidadAdultos: number;
  cantidadNinos: number;
  costoTotal: number;
  abono: number;
  saldoPendiente: number;
  estado: BookingStatus;
  metodoPago: 'ACH' | 'Yappy' | 'Efectivo';
  comprobanteUrl?: string; // Mock o Base64 de archivo subido (Legacy - first payment)
  comprobanteName?: string; // Nombre del archivo real
  comprobanteType?: string; // Tipo de archivo real (Mime Type)
  pagos?: Pago[]; // Multiple payments history
  lanchaId?: string; // Recurso asignado para logística
  guiaId?: string; // Recurso asignado para logística
  notasEspeciales?: string;
  mensajeConfirmacion?: string;
  mensajeRechazo?: string;
  fechaCreacion: string;
  historialCambios?: Array<{
    fecha: string;
    usuario: string;
    accion: string;
  }>;
}

export interface PaymentInfo {
  metodo: 'ACH' | 'Yappy' | 'Efectivo';
  detalles: string;
  instrucciones: string;
}

export interface UserStory {
  id: string;
  rol: string;
  quiero: string;
  para: string;
  criteriosAceptacion: string[];
}

export interface TechnicalEndpoint {
  metodo: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  ruta: string;
  descripcion: string;
  requestExample?: string;
  responseExample: string;
}
