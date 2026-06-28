import { Tour, Lancha, Guia, Booking } from '../types';

export const INITIAL_TOURS: Tour[] = [
  {
    id: 'tour-1',
    nombre: 'Tour Isla Bolaños y Gámez',
    descripcion: 'Explora las dos islas más paradisíacas del Golfo de Chiriquí. Aguas cristalinas, arena blanca, snorkel y senderos cortos de exploración. Ideal para toda la familia.',
    duracion: '5 horas',
    precioAdulto: 35.00,
    precioNino: 20.00,
    capacidadMax: 15,
    imagen: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'tour-2',
    nombre: 'Tour Avistamiento de Ballenas Jorobadas',
    descripcion: 'Observa de cerca a las espectaculares ballenas jorobadas que viajan desde la Antártida hasta las cálidas aguas de Boca Chica para reproducirse y dar a luz. Disponible de Julio a Octubre.',
    duracion: '4 horas',
    precioAdulto: 45.00,
    precioNino: 25.00,
    capacidadMax: 12,
    imagen: 'https://images.unsplash.com/photo-1507608869274-d3177c8bb4c7?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'tour-3',
    nombre: 'Tour de Pesca Deportiva en el Golfo',
    descripcion: 'Experiencia inolvidable de pesca artesanal y deportiva en zonas ricas del archipiélago. Incluye equipo de pesca básico, carnada, hielo y asistencia de capitán experimentado.',
    duracion: '6 horas',
    precioAdulto: 120.00,
    precioNino: 80.00,
    capacidadMax: 8,
    imagen: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'tour-4',
    nombre: 'Aventura de Manglares, Playas y Snorkel',
    descripcion: 'Paseo tranquilo por los laberintos de manglares protegidos de Boca Chica con paradas de snorkel en arrecifes de coral vivos y almuerzo ligero en playa local.',
    duracion: '4 horas',
    precioAdulto: 30.00,
    precioNino: 18.00,
    capacidadMax: 20,
    imagen: 'https://images.unsplash.com/photo-1506929562872-bb421503ef21?auto=format&fit=crop&w=800&q=80'
  }
];

export const INITIAL_LANCHAS: Lancha[] = [
  { id: 'boat-1', nombre: 'La Niña (Cap. 12)', capacidadMax: 12, estado: 'disponible' },
  { id: 'boat-2', nombre: 'La Pinta (Cap. 10)', capacidadMax: 10, estado: 'disponible' },
  { id: 'boat-3', nombre: 'Santa María (Cap. 15)', capacidadMax: 15, estado: 'disponible' },
  { id: 'boat-4', nombre: 'Boca Chica Queen (Cap. 20)', capacidadMax: 20, estado: 'disponible' },
  { id: 'boat-5', nombre: 'Delfín de Oro (Cap. 8)', capacidadMax: 8, estado: 'mantenimiento' }
];

export const INITIAL_GUIAS: Guia[] = [
  { id: 'guide-1', nombre: 'José Santos', estado: 'disponible' },
  { id: 'guide-2', nombre: 'Mario Espinoza', estado: 'disponible' },
  { id: 'guide-3', nombre: 'Ana Lorena Prado', estado: 'disponible' },
  { id: 'guide-4', nombre: 'Carlos Méndez (Capitán)', estado: 'disponible' }
];

export const INITIAL_BOOKINGS: Booking[] = [
  {
    id: 'TBC-8501',
    clienteId: 'cli-1',
    nombreCliente: 'Eduardo Valenzuela',
    telefonoCliente: '+507 6234-5678',
    emailCliente: 'eduardo@gmail.com',
    tourId: 'tour-1',
    fechaTour: '2026-07-01',
    horaSalida: '08:30',
    cantidadAdultos: 4,
    cantidadNinos: 2,
    costoTotal: 180.00, // 4 * 35 + 2 * 20 = 140 + 40 = 180
    abono: 90.00,
    saldoPendiente: 90.00,
    estado: 'confirmada',
    metodoPago: 'Yappy',
    comprobanteUrl: 'https://mock-storage.travelbocachica.com/receipts/yappy_8501.jpg',
    lanchaId: 'boat-1',
    guiaId: 'guide-1',
    notasEspeciales: 'Dos adultos mayores en el grupo. Requieren embarque asistido y chalecos especiales.',
    fechaCreacion: '2026-06-25T14:20:00Z',
    historialCambios: [
      { fecha: '2026-06-25T14:20:00Z', usuario: 'Carlos Méndez (Operador)', accion: 'Creación de reserva como pendiente de validación.' },
      { fecha: '2026-06-26T09:15:00Z', usuario: 'Admin - Travel Boca Chica', accion: 'Comprobante validado y lancha La Niña asignada. Estado cambiado a CONFIRMADA.' }
    ]
  },
  {
    id: 'TBC-8502',
    clienteId: 'cli-2',
    nombreCliente: 'María Elena Ortiz',
    telefonoCliente: '+507 6599-2341',
    tourId: 'tour-2',
    fechaTour: '2026-07-02',
    horaSalida: '09:00',
    cantidadAdultos: 2,
    cantidadNinos: 0,
    costoTotal: 90.00, // 2 * 45 = 90
    abono: 45.00,
    saldoPendiente: 45.00,
    estado: 'pendiente_validacion',
    metodoPago: 'ACH',
    comprobanteUrl: 'https://mock-storage.travelbocachica.com/receipts/ach_8502.pdf',
    lanchaId: 'boat-2',
    guiaId: 'guide-2',
    fechaCreacion: '2026-06-27T10:05:00Z',
    historialCambios: [
      { fecha: '2026-06-27T10:05:00Z', usuario: 'Registro Invitado Web', accion: 'El cliente creó la reserva desde el formulario y subió comprobante de pago.' }
    ]
  },
  {
    id: 'TBC-8503',
    clienteId: 'cli-3',
    nombreCliente: 'John Doe (Turista Extranjero)',
    telefonoCliente: '+1 (555) 019-2834',
    emailCliente: 'johndoe@hotmail.com',
    tourId: 'tour-3',
    fechaTour: '2026-07-01',
    horaSalida: '07:00',
    cantidadAdultos: 2,
    cantidadNinos: 0,
    costoTotal: 240.00, // 2 * 120 = 240
    abono: 0,
    saldoPendiente: 240.00,
    estado: 'pendiente_pago',
    metodoPago: 'Efectivo',
    notasEspeciales: 'Se pagará en efectivo directamente al operador antes del zarpe en el muelle de Boca Chica.',
    fechaCreacion: '2026-06-27T16:45:00Z',
    historialCambios: [
      { fecha: '2026-06-27T16:45:00Z', usuario: 'Carlos Méndez (Operador)', accion: 'Creación manual de reserva por llamada. Cliente pagará en efectivo el día del tour.' }
    ]
  },
  {
    id: 'TBC-8504',
    clienteId: 'cli-4',
    nombreCliente: 'Patricia Villalaz',
    telefonoCliente: '+507 6891-1122',
    tourId: 'tour-4',
    fechaTour: '2026-07-03',
    horaSalida: '10:00',
    cantidadAdultos: 6,
    cantidadNinos: 4,
    costoTotal: 252.00, // 6 * 30 + 4 * 18 = 180 + 72 = 252
    abono: 252.00,
    saldoPendiente: 0,
    estado: 'confirmada',
    metodoPago: 'Yappy',
    comprobanteUrl: 'https://mock-storage.travelbocachica.com/receipts/yappy_8504.jpg',
    lanchaId: 'boat-3',
    guiaId: 'guide-3',
    fechaCreacion: '2026-06-26T08:00:00Z',
    historialCambios: [
      { fecha: '2026-06-26T08:00:00Z', usuario: 'Carlos Méndez (Operador)', accion: 'Ingreso manual por WhatsApp. Cliente realizó abono del 100% por Yappy.' },
      { fecha: '2026-06-26T11:00:00Z', usuario: 'Admin - Travel Boca Chica', accion: 'Aprobación de pago total. Lancha Santa María asignada.' }
    ]
  }
];

export const MOCK_CLIENTS = [
  { id: 'cli-1', nombre: 'Eduardo Valenzuela', telefono: '+507 6234-5678', email: 'eduardo@gmail.com', fechaRegistro: '2026-06-25', notas: 'Cliente recurrente, prefiere lanchas con sombra', registradoPor: 'operador' },
  { id: 'cli-2', nombre: 'María Elena Ortiz', telefono: '+507 6599-2341', email: 'maria@ortiz.com', fechaRegistro: '2026-06-27', registradoPor: 'invitado' },
  { id: 'cli-3', nombre: 'John Doe (Turista Extranjero)', telefono: '+1 (555) 019-2834', email: 'johndoe@hotmail.com', fechaRegistro: '2026-06-27', notas: 'Habla poco español, requiere guía bilingüe', registradoPor: 'operador' },
  { id: 'cli-4', nombre: 'Patricia Villalaz', telefono: '+507 6891-1122', email: 'patricia@villalaz.com', fechaRegistro: '2026-06-26', registradoPor: 'operador' }
];

export const PAYMENT_METHODS = {
  ACH: {
    metodo: 'ACH',
    detalles: 'Banco General - Cuenta Corriente\nNúmero: 03-72-01-123456-7\nA nombre de: Travel Boca Chica S.A.\nCorreo: pagos@travelbocachica.com',
    instrucciones: 'Realice la transferencia bancaria y suba una captura de pantalla clara del comprobante que muestre el número de confirmación, la fecha y el monto.'
  },
  Yappy: {
    metodo: 'Yappy',
    detalles: 'Directorio Yappy: @travelbocachica\nTeléfono: +507 6999-1234',
    instrucciones: 'Envíe el abono por Yappy y suba la captura de pantalla de la confirmación de pago mostrando la referencia.'
  },
  Efectivo: {
    metodo: 'Efectivo',
    detalles: 'Pago en muelle de Boca Chica',
    instrucciones: 'El pago en efectivo solo está disponible para reservas directas gestionadas por un operador o en casos autorizados. Deberá pagar antes de abordar la lancha.'
  }
} as const;
