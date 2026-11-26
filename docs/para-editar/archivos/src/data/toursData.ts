import { Tour, Lancha, Guia, Booking } from '../types';

export const INITIAL_TOURS: Tour[] = [
  {
    id: 'tour-1',
    nombre: 'Pasadía 3 Islas · Bolaños, Gámez y Paridas',
    descripcion: 'Pasadía por las islas más visitadas del Golfo de Chiriquí: Bolaños, Gámez y Paridas, con parada fotográfica en Isla Ventanas. Salida del puerto de Boca Chica a las 9:00 a.m. y regreso a las 3:00 p.m.',
    duracion: '9:00 AM – 3:00 PM',
    precioAdulto: 25,
    precioNino: 12.5,
    capacidadMax: 14,
    estadoPublicacion: 'publicado',
    imagen: '/ig/ig9.jpg',
    imagenes: ['/ig/ig9.jpg', '/ig/ig1.jpg', '/ig/ig5.jpg', '/ig/ig4.jpg'],
    incluye: ['Isla Ventanas (parada fotográfica)', 'Pasadía en Isla Bolaños', 'Pasadía en Isla Gámez', 'Pasadía en Isla Paridas', 'Chalecos salvavidas y botiquín', 'Seguro al pasajero', 'Almuerzo disponible (+$6)'],
  },
  {
    id: 'tour-2',
    nombre: 'Recorrido 6 Islas del Golfo',
    descripcion: 'Recorrido completo por Boca Brava, Isla Ventanas, Saino, San José, Pájaro y Palenque. Aguas cristalinas, playas vírgenes y la naturaleza del Parque Nacional Marino Golfo de Chiriquí.',
    duracion: '9:00 AM – 3:00 PM',
    precioAdulto: 25,
    precioNino: 12.5,
    capacidadMax: 14,
    estadoPublicacion: 'publicado',
    imagen: '/ig/ig6.jpg',
    imagenes: ['/ig/ig6.jpg', '/ig/ig3.jpg', '/ig/ig10.jpg', '/ig/ig4.jpg'],
    incluye: ['Isla Boca Brava', 'Isla Ventanas', 'Isla Saino', 'Isla San José', 'Isla Pájaro', 'Isla Palenque', 'Chalecos salvavidas y botiquín'],
  },
  {
    id: 'tour-3',
    nombre: 'Pasadía Días Feriados · $25 p/p',
    descripcion: 'Pasadía especial en días feriados: Isla Ventanas, Isla Gámez e Isla Paridas. Niños de 4 a 8 años pagan mitad de precio. Cupos limitados: reserva con anticipación por WhatsApp.',
    duracion: '9:00 AM – 3:00 PM',
    precioAdulto: 25,
    precioNino: 12.5,
    capacidadMax: 14,
    estadoPublicacion: 'publicado',
    imagen: '/ig/ig5.jpg',
    imagenes: ['/ig/ig5.jpg', '/ig/ig3.jpg', '/ig/ig9.jpg', '/ig/ig1.jpg'],
    incluye: ['Isla Ventanas', 'Pasadía en Isla Gámez', 'Pasadía en Isla Paridas', 'Chalecos salvavidas', 'Botiquín', 'Seguro al pasajero', 'Niños 4 a 8 años: mitad de precio'],
  },
];

export const INITIAL_LANCHAS: Lancha[] = [];

export const INITIAL_GUIAS: Guia[] = [];

export const INITIAL_BOOKINGS: Booking[] = [];

export const MOCK_CLIENTS: any[] = [];

export const PAYMENT_METHODS = {
  ACH: {
    metodo: 'Transferencia',
    detalles: 'Banco: Banco General\nTipo de cuenta: Ahorros\nTitular: ALEXIS ORLANDO PUPIRO PIMENTEL\nN.º de cuenta: 0446963977451\nTambién recibimos pagos por ACH / Express.',
    instrucciones: 'Transfiere el abono con los datos anteriores y sube el comprobante en el formulario. En el concepto escribe el nombre del titular de la reserva.'
  },
  Yappy: {
    metodo: 'Yappy',
    detalles: 'Directorio Yappy: @travelbocachica\nTeléfono: +507 6215-9610',
    instrucciones: 'Envía el abono por Yappy y sube la captura de pantalla de la confirmación de pago mostrando la referencia.'
  },
  Efectivo: {
    metodo: 'Efectivo',
    detalles: 'Pago en el muelle de Boca Chica',
    instrucciones: 'El pago en efectivo solo está disponible para reservas gestionadas directamente por nuestro equipo. Deberá pagar antes de abordar la lancha.'
  },
  PayPal: {
    metodo: 'PayPal',
    detalles: 'Correo PayPal: pimentelalvin1@gmail.com',
    instrucciones: 'Envía el abono por PayPal a ese correo y sube la captura o el recibo de la transacción mostrando el monto y la referencia.'
  },
  Puntos: {
    metodo: 'Puntos',
    detalles: 'Tu reserva está cubierta por tus puntos de fidelización.',
    instrucciones: 'No necesitas pagar ni subir comprobante; la reserva se confirma al enviarla.'
  }
} as const;
