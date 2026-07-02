import { Tour, Lancha, Guia, Booking } from '../types';

export const INITIAL_TOURS: Tour[] = [];

export const INITIAL_LANCHAS: Lancha[] = [];

export const INITIAL_GUIAS: Guia[] = [];

export const INITIAL_BOOKINGS: Booking[] = [];

export const MOCK_CLIENTS: any[] = [];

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
