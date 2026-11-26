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
    id: 'extra-almuerzo-playa',
    nombre: 'Almuerzo Criollo en la Playa',
    descripcion: 'Delicioso almuerzo preparado (pescado frito del día o pollo, patacones y ensalada).',
    precio: 6, // $6.00 según flyer real de IG
    tipoCobro: 'por_persona',
    notaOperativa: 'Se coordina directamente con el restaurante en Isla Parida.',
    activo: true,
  },
  {
    id: 'extra-jet-ski-30m',
    nombre: 'Alquiler Jet Ski (30 minutos)',
    descripcion: 'Diversión sobre el agua con WaveRunner Yamaha de última generación.',
    precio: 45,
    tipoCobro: 'por_hora',
    notaOperativa: 'Disponible en la parada de playa designada.',
    activo: true,
  },
  {
    id: 'extra-jet-ski-1h',
    nombre: 'Alquiler Jet Ski (1 hora completa)',
    descripcion: 'Paseo libre en moto acuática en aguas calmas bajo supervisión del equipo.',
    precio: 85,
    tipoCobro: 'por_hora',
    notaOperativa: 'Incluye chaleco salvavidas de impacto y combustible.',
    activo: true,
  },
  {
    id: 'extra-snorkel',
    nombre: 'Kit de Snorkel Profesional',
    descripcion: 'Máscara panorámica y tubo de respiración para observar peces de colores y corales.',
    precio: 10,
    tipoCobro: 'por_dia',
    activo: true,
  },
  {
    id: 'extra-camisa-pesca',
    nombre: 'Camisa Oficial Travel Boca Chica (Protección UV)',
    descripcion: 'Camisa deportiva de secado rápido con diseño exclusivo de la fauna marina de Boca Chica.',
    precio: 25,
    tipoCobro: 'fijo',
    notaOperativa: 'Tallas S, M, L y XL disponibles para entrega en el muelle.',
    activo: true,
  },
  {
    id: 'extra-hielera',
    nombre: 'Hielera con Hielo & Bebidas Frías',
    descripcion: 'Hielera marina cargada con bolsas de hielo y agua para mantener frías sus provisiones.',
    precio: 15,
    tipoCobro: 'por_dia',
    activo: true,
  },
];
