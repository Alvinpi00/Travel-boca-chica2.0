import { Island, TourExtra } from '../types';

// Islas reales del Golfo de Chiriquí (Boca Chica)
export const INITIAL_ISLANDS: Island[] = [
  {
    id: 'isla-gamez',
    nombre: 'Isla Gámez',
    zona: 'cercana',
    recargoRuta: 0,
    descripcion: 'Una de las joyas del Golfo: arena blanca impecable, palmeras y aguas turquesa cristalinas ideales para baño.',
    activo: true,
  },
  {
    id: 'isla-bolanos',
    nombre: 'Isla Bolaños',
    zona: 'cercana',
    recargoRuta: 0,
    descripcion: 'Playa tranquila rodeada de vegetación tropical y formaciones rocosas excelentes para descanso y fotos.',
    activo: true,
  },
  {
    id: 'isla-paridas',
    nombre: 'Isla Parida',
    zona: 'cercana',
    recargoRuta: 0,
    descripcion: 'La isla más grande del Parque Marino, con senderos, restaurantes isleños de mariscos frescos y arrecifes.',
    activo: true,
  },
  {
    id: 'islas-secas',
    nombre: 'Islas Secas',
    zona: 'media',
    recargoRuta: 120,
    descripcion: 'Archipiélago virgen de aguas profundas, pesca deportiva y algunos de los mejores fondos de snorkel del país.',
    activo: true,
  },
  {
    id: 'isla-palenque',
    nombre: 'Isla Palenque & Saino',
    zona: 'cercana',
    recargoRuta: 0,
    descripcion: 'Ruta costera panorámica pasando por las formaciones de roca de Isla Ventanas, Saino y Palenque.',
    activo: true,
  },
];

// Extras reales basados en las publicaciones y servicios de Travel Boca Chica
export const INITIAL_TOUR_EXTRAS: TourExtra[] = [
  {
    id: 'extra-jet-ski-1h',
    nombre: 'Jet Ski (por hora)',
    descripcion: 'WaveRunner Yamaha con chaleco y combustible incluidos.',
    precio: 85,
    tipoCobro: 'por_hora',
    notaOperativa: 'Selecciona cuántas horas deseas alquilarlo.',
    activo: true,
  },
  {
    id: 'extra-jet-ski-dia',
    nombre: 'Jet Ski (día completo)',
    descripcion: 'Patinete disponible desde la salida hasta el regreso al muelle.',
    precio: 450,
    tipoCobro: 'fijo',
    notaOperativa: 'Una sola unidad por reserva; no requiere cantidad.',
    activo: true,
  },
  {
    id: 'extra-almuerzo',
    nombre: 'Almuerzo Típico',
    descripcion: 'Almuerzo criollo servido en la playa de la isla.',
    precio: 5,
    tipoCobro: 'por_persona',
    notaOperativa: 'Selecciona cuántos almuerzos necesitas.',
    activo: true,
  },
];
