import React, { useMemo, useState } from 'react';
import { Landmark, Calendar, Download, FileCheck, MapPin, ShieldAlert, Upload, Wallet } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { Booking, Partner, Profile, Tour } from '../types';
import { construirEnlaceWhatsApp } from '../lib/whatsapp';

interface B2BPortalViewProps {
  profile: Profile | null;
  partners: Partner[];
  misReservas: Booking[];
  tours: Tour[];
  onCrearReserva: (reserva: Partial<Booking>) => void;
  onRegistrarPago: (bookingId: string, monto: number, archivo?: File) => void;
  onRefresh: () => void;
  cargando: boolean;
}

function generarPDFDeReserva(booking: Booking, tours: Tour[]): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const tour = tours.find((t) => t.id === booking.tourId);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(15, 23, 42);
  doc.text('TRAVEL BOCA CHICA — RESERVA ALIADO', 14, 18);
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Número de Reserva: ${booking.id}`, 14, 25);
  doc.text(`Hotel: ${partnerNombre(booking)}`, 14, 30);
  doc.text(`Cliente: ${booking.nombreCliente}`, 14, 35);
  doc.text(`Fecha del Tour: ${booking.fechaTour} · ${booking.horaSalida}`, 14, 40);
  doc.text(`Personas: ${booking.cantidadAdultos} adultos / ${booking.cantidadNinos} niños`, 14, 45);
  doc.text(`Tour: ${tour?.nombre || 'Tour'}`, 14, 50);
  doc.text(`Estado: ${booking.estado}`, 14, 55);
  doc.text(`Costo Total: $${booking.costoTotal.toFixed(2)}`, 14, 60);
  doc.text(`Código de Pase de Abordaje: ${booking.id}`, 14, 68);
  doc.save(`Reserva-${booking.id}.pdf`);
}

function partnerNombre(booking: Booking): string {
  return booking.partnerId ? 'Hotel Aliado' : 'N/A';
}

const FORM = {
  b2b_tour: '',
  b2b_date: '',
  b2b_time: '09:00',
  b2b_adults: 2,
  b2b_kids: 0,
  b2b_name: '',
  b2b_phone: '',
  b2b_notes: '',
};

export default function B2BPortalView({
  profile,
  partners,
  misReservas,
  tours,
  onCrearReserva,
  onRegistrarPago,
  onRefresh,
  cargando,
}: B2BPortalViewProps) {
  const [form, setForm] = useState(FORM);
  const [pagoReservaId, setPagoReservaId] = useState('');
  const [pagoMonto, setPagoMonto] = useState('');
  const [pagoArchivo, setPagoArchivo] = useState<File | undefined>();

  const partner = useMemo(() => {
    if (!profile?.partnerId) return null;
    return partners.find((p) => p.id === profile.partnerId) || null;
  }, [partners, profile]);

  const porcentajeAplicado = (p: Partner | null): string => {
    if (!p) return '';
    if (p.tipoIncentivo === 'porcentaje') return `${p.valorIncentivo}%`;
    if (p.tipoIncentivo === 'fijo') return `$${p.valorIncentivo} USD`;
    return 'Intercambio';
  };

  const valido = Boolean(form.b2b_tour && form.b2b_date && form.b2b_name && form.b2b_phone);

  const crearReserva = () => {
    if (!valido) return;
    onCrearReserva({
      nombreCliente: form.b2b_name,
      telefonoCliente: form.b2b_phone,
      tourId: form.b2b_tour,
      fechaTour: form.b2b_date,
      horaSalida: form.b2b_time,
      cantidadAdultos: Number(form.b2b_adults) || 0,
      cantidadNinos: Number(form.b2b_kids) || 0,
      notasEspeciales: form.b2b_notes || undefined,
      partnerId: profile?.partnerId,
      puntoRecogida: 'Muelle del Hotel (defecto: Muelle de Boca Chica)',
      estado: 'pendiente_cotizacion',
      metodoPago: 'Efectivo',
      comprobante_tipo: 'YAPPY',
      fechaCreacion: new Date().toISOString(),
    } as Partial<Booking>);
    setForm({ ...FORM, b2b_tour: '', b2b_date: '', b2b_name: '', b2b_phone: '' });
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Encabezado del portal */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center gap-2.5 mb-1">
          <Landmark size={20} className="text-sky-600" />
          <h3 className="font-black text-slate-900 text-xl">Portal de Hoteles Aliados</h3>
        </div>
        <p className="text-xs text-slate-500 mt-1 leading-relaxed max-w-2xl">
          Bienvenido, hotel <span className="font-bold text-slate-800">{partner?.nombre || 'Aliado'}</span>.
          Podrá crear reservas para sus huéspedes y consultar solo las reservas generadas
          por su hotel.
        </p>
        {partner && (
          <div className="flex items-center gap-3 mt-4">
            <div className="px-3 py-1.5 bg-sky-50 text-sky-700 rounded-lg text-[10px] font-bold border border-sky-100">
              Incentivo: {porcentajeAplicado(partner)}
            </div>
            <div className="px-3 py-1.5 bg-slate-50 text-slate-600 rounded-lg text-[10px] font-bold border border-slate-100">
              Contacto: {partner.contacto || '—'}
            </div>
          </div>
        )}
      </div>

      {/* Crear Reserva (restringido a swagger). Restrinjimos comprobante a Yappy */}

      {/* Deuda del aliado */}
      <div className="bg-white border border-indigo-100 rounded-2xl p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <Wallet size={18} className="text-indigo-600" />
          <h4 className="font-bold text-slate-900 text-sm">Mi deuda con Travel Boca Chica</h4>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Total facturado</div>
            <div className="font-mono text-xl font-bold text-slate-900">${misReservas.reduce((s, b) => s + (b.costoTotal || 0), 0).toFixed(2)}</div>
          </div>
          <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Abonado</div>
            <div className="font-mono text-xl font-bold text-emerald-700">${misReservas.reduce((s, b) => s + (b.abono || 0), 0).toFixed(2)}</div>
          </div>
          <div className="rounded-xl bg-indigo-50 border border-indigo-100 p-3">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Saldo pendiente</div>
            <div className="font-mono text-xl font-bold text-indigo-700">${misReservas.reduce((s, b) => s + (b.saldoPendiente || 0), 0).toFixed(2)}</div>
          </div>
        </div>
        <p className="text-[10px] text-slate-500 mt-3 leading-relaxed">
          Puedes abonar por reserva con transferencia, Yappy o efectivo. El comprobante queda en revisión del operador.
        </p>
      </div>

      {/* Formulario de reserva rápida */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <FileCheck size={16} className="text-sky-600" />
          <h4 className="font-bold text-slate-800 text-sm">Crear Reserva Rápida</h4>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            crearReserva();
          }}
          className="flex flex-col gap-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Tour</label>
              <select
                value={form.b2b_tour}
                onChange={(e) => setForm({ ...form, b2b_tour: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-sm text-slate-800"
                id="b2b-tour"
                required
              >
                <option value="">Seleccionar tour...</option>
                {tours.filter((t) => t.activo !== false).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre} — ${t.precioAdulto.toFixed(2)} adulto
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Fecha del Tour</label>
              <input
                type="date"
                value={form.b2b_date}
                onChange={(e) => setForm({ ...form, b2b_date: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-sm text-slate-800"
                id="b2b-date"
                required
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Hora</label>
              <select
                value={form.b2b_time}
                onChange={(e) => setForm({ ...form, b2b_time: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-sm text-slate-800"
                id="b2b-time"
              >
                <option value="09:00">09:00 AM</option>
                <option value="10:30">10:30 AM</option>
                <option value="14:00">02:00 PM</option>
                <option value="17:30">05:30 PM</option>
              </select>
            </div>
            <div className="md:col-span-1">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Adultos</label>
              <input
                type="number"
                min="0"
                value={form.b2b_adults}
                onChange={(e) => setForm({ ...form, b2b_adults: Number(e.target.value) || 0 })}
                className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-sm text-slate-800 text-center"
                id="b2b-adults"
              />
            </div>
            <div className="md:col-span-1">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Niños</label>
              <input
                type="number"
                min="0"
                value={form.b2b_kids}
                onChange={(e) => setForm({ ...form, b2b_kids: Number(e.target.value) || 0 })}
                className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-sm text-slate-800 text-center"
                id="b2b-kids"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Nombre del Huésped</label>
              <input
                type="text"
                value={form.b2b_name}
                onChange={(e) => setForm({ ...form, b2b_name: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-sm text-slate-800"
                id="b2b-name"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Teléfono (WhatsApp)</label>
              <input
                type="tel"
                value={form.b2b_phone}
                onChange={(e) => setForm({ ...form, b2b_phone: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-sm text-slate-800"
                id="b2b-phone"
                required
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Notas</label>
              <textarea
                value={form.b2b_notes}
                onChange={(e) => setForm({ ...form, b2b_notes: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-sm text-slate-800 h-16"
                id="b2b-notes"
              />
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 text-[10px] text-slate-500">
            <ShieldAlert size={12} className="inline mr-1" /> Restricciones: solo reservas directas de sus
            huéspedes, punto de recogida estándar (muelle de Boca Chica) y sin reportes financieros.
          </div>

          <button
            type="submit"
            disabled={!valido || cargando}
            className="w-full py-3 mt-2 bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm rounded-lg disabled:bg-slate-300 transition-colors"
            id="b2b-create-reservation"
          >
            Crear Reserva de Tour (Pendiente de Validación)
          </button>
        </form>
      </div>

      {/* Mis Reservas del Hotel */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm">
        <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-2">
          <MapPin size={14} className="text-slate-500" />
          <h4 className="font-bold text-slate-800 text-sm">Reservas de Mi Hotel</h4>
        </div>
        {misReservas.length === 0 ? (
          <div className="px-5 py-8 text-center text-xs text-slate-500">Sin reservas aún.</div>
        ) : (
          <div className="divide-y divide-slate-50">
            {misReservas.map((b) => (
              <div key={b.id} className="flex items-center justify-between px-5 py-3 gap-4">
                <div className="min-w-0">
                  <div className="font-mono font-bold text-xs text-slate-800">{b.id}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {b.fechaTour} · {b.cantidadAdultos} ad / {b.cantidadNinos} ni · {b.nombreCliente}
                  </div>
                  <div className="text-[10px] font-mono text-slate-600 mt-1">
                    Total ${(b.costoTotal || 0).toFixed(2)} · Abonado ${(b.abono || 0).toFixed(2)} · <strong className="text-indigo-700">Saldo ${(b.saldoPendiente || 0).toFixed(2)}</strong>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                  {(b.saldoPendiente || 0) > 0 && (
                    <button
                      onClick={() => { setPagoReservaId(b.id); setPagoMonto(String(b.saldoPendiente || 0)); setPagoArchivo(undefined); }}
                      className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold rounded-lg cursor-pointer"
                    >
                      Pagar
                    </button>
                  )}
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    b.estado === 'confirmada'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                      : b.estado === 'pendiente_cotizacion'
                        ? 'bg-amber-50 text-amber-700 border-amber-100'
                        : b.estado === 'pendiente_validacion'
                          ? 'bg-blue-50 text-blue-700 border-blue-100'
                          : 'bg-rose-50 text-rose-700 border-rose-100'
                  }`}>
                    {b.estado}
                  </span>
                  <button
                    onClick={() => generarPDFDeReserva(b, tours)}
                    className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors"
                    title="Descargar PDF"
                  >
                    <Download size={14} />
                  </button>
                  <button
                    onClick={() => window.open(construirEnlaceWhatsApp(b.telefonoCliente, `Travel Boca Chica — Reserva ${b.id}`), '_blank')}
                    className="p-2 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-lg transition-colors"
                  >
                    WhatsApp
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        <button
          onClick={onRefresh}
          className="w-full py-2 text-[10px] font-bold text-slate-500 hover:bg-slate-50 rounded-lg cursor-pointer border-t border-slate-50"
        >
          Actualizar lista
        </button>
      </div>

      {pagoReservaId && (
        <div className="bg-indigo-50/60 border border-indigo-200 rounded-2xl p-5 shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Upload size={16} className="text-indigo-600" />
              <h4 className="font-bold text-slate-900 text-sm">Registrar abono — {pagoReservaId}</h4>
            </div>
            <button
              type="button"
              onClick={() => { setPagoReservaId(''); setPagoArchivo(undefined); }}
              className="text-[10px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Cancelar
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Monto a abonar ($)</label>
              <input
                type="number"
                min="1"
                step="0.01"
                value={pagoMonto}
                onChange={(e) => setPagoMonto(e.target.value)}
                className="w-full bg-white border border-slate-200 p-2.5 rounded-lg text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Comprobante de pago</label>
              <label className="relative flex items-center gap-2 bg-white border border-dashed border-indigo-300 p-2.5 rounded-lg cursor-pointer hover:border-indigo-500">
                <Upload size={14} className="text-indigo-500" />
                <span className="text-[11px] text-slate-600 truncate">{pagoArchivo?.name || 'JPG, PNG o PDF · máx. 5 MB'}</span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => setPagoArchivo(e.target.files?.[0])}
                  className="sr-only"
                  id="b2b-payment-receipt"
                />
              </label>
            </div>
          </div>
          <button
            type="button"
            disabled={!pagoArchivo || Number(pagoMonto) <= 0}
            onClick={() => {
              onRegistrarPago(pagoReservaId, Number(pagoMonto), pagoArchivo);
              setPagoReservaId('');
              setPagoArchivo(undefined);
            }}
            className="self-start px-4 py-2.5 bg-indigo-700 hover:bg-indigo-800 disabled:bg-slate-300 text-white text-[11px] font-bold rounded-lg cursor-pointer"
          >
            Enviar comprobante para validación
          </button>
        </div>
      )}

      <div className="flex items-center gap-2 text-[10px] text-slate-400 uppercase font-bold">
        <Calendar size={12} /> Restringido a: reservas directas · punto estándar · sin reportes financieros
      </div>
    </div>
  );
}
