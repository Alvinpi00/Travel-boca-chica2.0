import React, { useEffect, useState } from 'react';
import { Download, QrCode } from 'lucide-react';
import QRCode from 'qrcode';

export function buildQrText(bookingId: string, detalle?: string): string {
  const base = `Travel Boca Chica — Reserva ${bookingId}\nPase de abordaje: ${bookingId}`;
  return detalle
    ? `${base}\n${detalle}\nPresente este código al operador en el muelle.`
    : `${base}\nPresente este código al operador en el muelle.`;
}

interface QrReservationProps {
  bookingId: string;
  detalle?: string;
}

export function QrReservation({ bookingId, detalle }: QrReservationProps) {
  const [dataUrl, setDataUrl] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!bookingId) {
      setDataUrl('');
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    QRCode.toDataURL(buildQrText(bookingId, detalle), {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 170,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url: string) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setDataUrl('');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [bookingId, detalle]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-2 text-slate-800">
        <QrCode size={18} className="text-sky-600" />
        <span className="font-bold text-sm">Pase de Abordaje — {bookingId}</span>
      </div>
      {loading ? (
        <div className="text-[10px] text-slate-400">Generando QR...</div>
      ) : (
        dataUrl && (
          <img
            src={dataUrl}
            alt={`Código QR de la reserva ${bookingId}`}
            className="rounded-xl border border-slate-200 shadow-md bg-white p-1.5"
            id={`qr-reservation-${bookingId}`}
          />
        )
      )}
      {dataUrl && (
        <a
          href={dataUrl}
          download={`TBC-QR-${bookingId}.png`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold bg-slate-950 text-white rounded-lg hover:bg-slate-850 transition-colors"
        >
          <Download size={12} />
          Descargar QR ({bookingId})
        </a>
      )}
    </div>
  );
}
