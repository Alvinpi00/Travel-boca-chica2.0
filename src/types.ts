export type UserRole = 'operador' | 'administrador' | 'cliente_invitado' | 'aliado' | 'cliente';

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
  duracion: string; // ej., "4 horas" o "Día completo"
  precioAdulto: number;
  precioNino: number;
  capacidadMax: number;
  imagen: string;
  imagenes?: string[];
  incluye?: string[]; // incluye: chalecos, capitanes, hielera, etc. (editable por Admin)
  activo?: boolean; // activo en DB (máscara en prototipo)
  estadoPublicacion?: TourPublicationStatus;
  motivoRechazo?: string;
  propuestoPor?: string;
}

export type TourPublicationStatus = 'borrador' | 'pendiente_aprobacion' | 'publicado' | 'rechazado';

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

export type PaymentMethod = 'ACH' | 'Yappy' | 'Efectivo' | 'PayPal';

export interface Pago {
  id: string;
  fecha: string;
  monto: number;
  metodo: PaymentMethod;
  comprobanteUrl?: string;
  comprobanteName?: string;
  comprobanteType?: string;
  estado: 'pendiente' | 'aprobado' | 'rechazado';
  mensajeRechazo?: string;
  comentarios?: string;
}

export type BookingStatus =
  | 'pendiente_cotizacion'
  | 'pendiente_pago'
  | 'pendiente_validacion'
  | 'confirmada'
  | 'cancelada';

export interface Booking {
  id: string;
  clienteId?: string;
  userId?: string; // id de profiles (si está autenticado)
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
  metodoPago: PaymentMethod;
  comprobanteUrl?: string;
  comprobanteName?: string;
  comprobanteType?: string;
  pagos?: Pago[];
  lanchaId?: string;
  guiaId?: string;
  notasEspeciales?: string;
  mensajeConfirmacion?: string;
  mensajeRechazo?: string;
  fechaCreacion: string;
  historialCambios?: Array<{ fecha: string; usuario: string; action: string }>;
  // Nuevas columnas (actual): Extras, Puntos y Aliados
  extrasSeleccionados?: SelectedExtra[];
  islasSeleccionadas?: string[];
  puntosGanados?: number;
  puntosUsados?: number;
  descuentoPuntos?: number;
  puntoRecogida?: string;
  partnerId?: string;
  comprobanteTipo?: string;
}

export interface SelectedExtra {
  extraId: string;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface Profile {
  id: string;
  nombre?: string | null;
  telefono?: string | null;
  email: string;
  rol: 'cliente' | 'aliado' | 'operador' | 'administrador';
  partnerId?: string | null;
  activo: boolean;
  puntosTotales: number;
  puntosUsados?: number;
  createdAt?: string | null;
  debeCambiarContrasena?: boolean;
}

export interface LoyaltyTransaction {
  id: string;
  userId: string;
  bookingId?: string | null;
  puntos: number;
  tipo: 'acumulado' | 'canjeado' | 'reverso' | 'ajuste';
  descripcion: string;
  createdAt: string;
}

export interface Island {
  id: string;
  nombre: string;
  zona: 'cercana' | 'media' | 'lejana';
  recargoRuta: number; // $ USD
  descripcion?: string | null;
  activo: boolean;
}

export interface TourExtra {
  id: string;
  nombre: string;
  descripcion?: string | null;
  precio: number; // USD
  tipoCobro: 'fijo' | 'por_hora' | 'por_dia' | 'por_persona';
  notaOperativa?: string | null;
  activo: boolean;
}

export interface LocalRecommendation {
  id: string;
  tipo: 'hotel' | 'restaurante';
  nombre: string;
  zona: string;
  distanciaMuelle: string;
  rangoPrecio: string;
  descripcion: string;
  imagen: string;
  whatsapp: string;
  mapsUrl: string;
  activo: boolean;
}

export interface Partner {
  id: string;
  nombre: string;
  codigoRef?: string | null;
  tipoIncentivo: 'intercambio' | 'porcentaje' | 'fijo';
  valorIncentivo: number;
  contacto?: string | null;
  activo: boolean;
}

export interface BusinessPartnerInfo extends Partner {
  identificador?: string; // identificador público del hotel (codigoRef)
  contactoHotel?: string;
}

export interface PaymentInfo {
  metodo: PaymentMethod;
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
