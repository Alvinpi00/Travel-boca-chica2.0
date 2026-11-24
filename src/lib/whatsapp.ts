// Enlaces de WhatsApp (wa.me) para botones de 1 clic
export function construirEnlaceWhatsApp(telefono: string, mensaje: string): string {
  const digitos = String(telefono || '').replace(/[^\d]/g, '');
  if (!digitos) {
    return `https://wa.me/?text=${encodeURIComponent(mensaje)}`;
  }
  let numero = digitos;
  // Normalizar prefijo de Panamá si falta
  if (numero.length === 8) numero = `+507${numero}`;
  else if (numero.startsWith('507') && !numero.startsWith('+507')) numero = `+${numero}`;
  else if (!numero.startsWith('+')) numero = `+${numero}`;
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
}

export function construirTextoConfirmacion(
  nombreCliente: string,
  idReserva: string
): string {
  return `Reserva ${idReserva} de Travel Boca Chica. ¡Confirmamos su turno para el tour ${idReserva}! ¡Bienvenidos a Boca Chica!`;
}
