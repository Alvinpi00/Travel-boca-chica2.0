import React, { useState, useEffect, useRef } from 'react';
import { Download, FileText, Maximize2, Receipt, RefreshCw, TrendingUp, X } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { Booking, Profile, Tour } from '../types';
import { puntosAaDolares, DIAS_CADUCIDAD_PUNTOS, MILISEGUNDOS_POR_DIA } from '../lib/points';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface MisPuntosViewProps {
  profile: Profile | null;
  movimientos: { id: string; tipo: 'acumulado' | 'canjeado' | 'reverso' | 'ajuste'; descripcion: string; puntos: number; createdAt: string; fechaCaducidad?: string | null }[];
  reservas: Booking[];
  tours: Tour[];
  onRefresh: () => void;
  cargando: boolean;
}

function generarPDFDeReserva(booking: Booking, tours: Tour[]): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const tour = tours.find((t) => t.id === booking.tourId) || {
    nombre: booking.isCustom ? booking.customTourName || 'Tour' : 'Tour',
  };
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text('TRAVEL BOCA CHICA, S.A.', 14, 20);
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Comprobante de Reserva', 14, 26);
  doc.text(`Número de Reserva: ${booking.id}`, 14, 40);
  doc.text(`Cliente: ${booking.nombreCliente}`, 14, 45);
  doc.text(`Teléfono: ${booking.telefonoCliente}`, 14, 50);
  doc.text(`Correo: ${booking.emailCliente || 'N/A'}`, 14, 55);
  doc.text(`Tour: ${tour.nombre}`, 14, 60);
  doc.text(`Fecha del Tour: ${booking.fechaTour} | Hora: ${booking.horaSalida}`, 14, 65);
  doc.text(`Personas: ${booking.cantidadAdultos} adultos / ${booking.cantidadNinos} niños`, 14, 70);
  doc.text(`Estado: ${booking.estado}`, 14, 75);
  if (booking.extrasSeleccionados && booking.extrasSeleccionados.length > 0) {
    doc.text('Extras:', 14, 80);
    booking.extrasSeleccionados.forEach((extra, i) => {
      doc.text(`  - ${extra.nombre} x${extra.cantidad} ($${extra.precioUnitario}): $${extra.subtotal.toFixed(2)}`, 14, 85 + i * 4);
    });
  }
  const y = 95;
  doc.text('Costo Total:', 14, y);
  doc.text(`$${booking.costoTotal.toFixed(2)}`, 100, y, { align: 'right' });
  doc.text('Abono:', 14, y + 5);
  doc.text(`$${booking.abono.toFixed(2)}`, 100, y + 5, { align: 'right' });
  doc.text('Saldo Pendiente:', 14, y + 10);
  doc.text(`$${booking.saldoPendiente.toFixed(2)}`, 100, y + 10, { align: 'right' });
  if (booking.puntosUsados) {
    doc.text('Puntos Canjeados (15 = $1.00):', 14, y + 15);
    doc.text(`${booking.puntosUsados} puntos`, 100, y + 15, { align: 'right' });
  }
  doc.text(`Código de Pase de Abordaje: ${booking.id}`, 14, y + 20);
  doc.save(`Comprobante-${booking.id}.pdf`);
}

export default function MisPuntosView({
  profile,
  movimientos,
  reservas,
  tours,
  onRefresh,
  cargando,
}: MisPuntosViewProps) {
  const [offset, setOffset] = useState(0);
  const [verTodos, setVerTodos] = useState(false);
  const [historialDirecto, setHistorialDirecto] = useState<any[]>([]);

  const puntos = profile?.puntosTotales || 0;
  const porcentajeRetorno = 6.67;
  const historialBase = historialDirecto.length > 0 ? historialDirecto : movimientos;

  // Si el saldo llega después de restaurar la sesión, pidamos el historial una sola vez.
  const historialPedido = useRef(false);
  useEffect(() => {
    if (historialPedido.current) return;
    if ((profile?.puntosTotales || 0) > 0 && historialBase.length === 0) {
      historialPedido.current = true;
      onRefresh();
    }
  }, [profile?.puntosTotales, historialBase.length, onRefresh]);

  // Consulta directa para que el cliente vea exactamente el mismo historial del panel de administración.
  useEffect(() => {
    if (!profile?.id || !isSupabaseConfigured || !supabase) return;
    let activo = true;
    (async () => {
      try {
        const { data, error } = await supabase.rpc('historial_puntos', {
          p_email: profile.email || '',
          p_telefono: profile.telefono || '',
        });
        if (error) throw error;
        if (activo) {
          setHistorialDirecto(
            (Array.isArray(data) ? data : []).map((t: any) => ({
              id: t.id,
              puntos: t.puntos,
              tipo: t.tipo,
              descripcion: t.descripcion || '',
              createdAt: t.createdAt || new Date().toISOString(),
              fechaCaducidad: t.fechaCaducidad || null,
            }))
          );
        }
      } catch (err) {
        console.warn('No se pudo cargar el historial directo de puntos:', err);
      }
    })();
    return () => { activo = false; };
  }, [profile?.id, profile?.email, profile?.telefono]);

  // Historial desde la primera transferencia/movimiento registrado.
  const movimientosOrdenados = [...historialBase].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  // Si la consulta al historial falla pero hay saldo, mostramos el registro inicial del saldo.
  const movimientosVisibles = movimientosOrdenados.length > 0
    ? movimientosOrdenados
    : puntos > 0
      ? [{
          id: 'saldo-inicial',
          tipo: 'acumulado' as const,
          descripcion: `Saldo acumulado (${puntos} puntos)`,
          puntos,
          createdAt: profile?.createdAt || new Date().toISOString(),
          fechaCaducidad: profile?.puntosCaducidad || null,
        }]
      : [];

  // Incluye tanto acumulaciones como puntos devueltos por rechazo/cancelación ('ajuste' positivo).
  const movimientosVigentes = historialBase
    .filter(m => m.puntos > 0 && (m.tipo === 'acumulado' || m.tipo === 'ajuste') && m.fechaCaducidad && new Date(m.fechaCaducidad).getTime() > Date.now())
    .sort((a, b) => new Date(a.fechaCaducidad!).getTime() - new Date(b.fechaCaducidad!).getTime());
  const proximoVencimiento = movimientosVigentes[0]?.fechaCaducidad || profile?.puntosCaducidad || null;
  const diasRestantes = proximoVencimiento
    ? Math.max(0, Math.ceil((new Date(proximoVencimiento).getTime() - Date.now()) / MILISEGUNDOS_POR_DIA))
    : null;

  const formatearFecha = (iso?: string | null) =>
    iso ? new Date(iso).toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }) : '—';

  return (
    <div id="mis-puntos-panel" className="flex flex-col gap-4">
      {/* Resumen de saldo */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-slate-900 text-xl">Mis Puntos</h3>
          <button
            onClick={onRefresh}
            disabled={cargando}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg"
          >
            <RefreshCw size={16} className={cargando ? 'animate-spin' : ''} />
          </button>
        </div>
        <div className="flex items-baseline gap-1">
          <span className="text-3xl font-black text-slate-900">{puntos}</span>
          <span className="text-sm font-bold text-slate-500">Puntos</span>
        </div>
        <div className="text-sm text-slate-500 mt-1">
          Equivalente a <span className="font-bold text-slate-900">${puntosAaDolares(puntos).toFixed(2)} USD</span> de crédito
        </div>
        <div className="mt-3 p-3 bg-emerald-50 border border-emerald-100 rounded-lg text-xs text-emerald-800 leading-relaxed">
          <span className="font-bold block mb-0.5">Regla de fidelización</span>
          Gana 1 punto por cada $1.00 pagado en tours (al confirmar el pago). Cada{' '}
          <span className="font-mono">15</span> puntos = <span className="font-mono">$1.00 USD</span> de crédito (~{porcentajeRetorno}% de retorno).
        </div>
        <div className="mt-2 p-3 bg-amber-50 border border-amber-100 rounded-lg text-[11px] text-amber-800 leading-relaxed">
          <span className="font-bold block mb-0.5">Vigencia de tus puntos</span>
          {proximoVencimiento && diasRestantes !== null ? (
            <>Tus puntos vencen en <strong>{diasRestantes} {diasRestantes === 1 ? 'día' : 'días'}</strong> ({formatearFecha(proximoVencimiento)}).</>
          ) : (
            <>Cada acumulación caduca a los <strong>{DIAS_CADUCIDAD_PUNTOS} días</strong> de acreditada.</>
          )}
        </div>
      </div>

      {/* Historial de movimientos */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm">
        <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-2">
          <TrendingUp size={14} className="text-slate-500" />
          <h4 className="font-bold text-slate-800 text-sm">Historial de Movimientos</h4>
          <button
            onClick={() => setVerTodos(true)}
            className="ml-auto inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-600 cursor-pointer"
            id="btn-ver-historial-completo"
          >
            <Maximize2 size={11} /> Ver todo
          </button>
        </div>
        {movimientosVisibles.length === 0 ? (
          <div className="px-5 py-8 text-center text-xs text-slate-500">
            Sin movimientos de puntos aún. Comienza tu primera reserva y empieza a acumular.
          </div>
        ) : (
          <div className="max-h-[260px] overflow-y-auto">
            {movimientosVisibles.slice(offset, offset + 10).map((m) => (
              <div
                key={m.id}
                className={`flex items-center justify-between px-5 py-3 border-b border-slate-50 ${
                  m.tipo === 'acumulado' ? 'text-emerald-700' : m.tipo === 'canjeado' ? 'text-amber-700' : 'text-rose-600'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-current shrink-0" />
                  <span className="text-xs font-bold">{m.descripcion}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`font-mono text-xs font-bold ${m.tipo === 'acumulado' ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {m.tipo === 'acumulado' ? '+' : ''}{m.puntos}
                  </span>
                  <span className="text-[10px] text-slate-400 text-right">
                    {formatearFecha(m.createdAt)}
                    {m.tipo === 'acumulado' && m.fechaCaducidad && (
                      <span className="block text-[9px] text-amber-600">Vence: {formatearFecha(m.fechaCaducidad)}</span>
                    )}
                  </span>
                </div>
              </div>
            ))}
            {movimientosVisibles.length > offset + 10 && (
              <div className="p-3 text-center text-[10px] text-slate-400">
                <button
                  onClick={() => setOffset((o) => o + 10)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg font-bold cursor-pointer"
                >
                  Ver más ({movimientosVisibles.length - offset - 10} más)
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mis reservas */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm">
        <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-2">
          <FileText size={14} className="text-slate-500" />
          <h4 className="font-bold text-slate-800 text-sm">Mis Reservas</h4>
        </div>
        <div className="divide-y divide-slate-50">
          {reservas.slice(0, 5).map((booking) => {
            const tour = tours.find((t) => t.id === booking.tourId);
            return (
              <div key={booking.id} className="flex items-center justify-between px-5 py-3 gap-4">
                <div className="min-w-0">
                  <div className="font-mono font-bold text-xs text-slate-800 truncate">
                    {booking.id} — {tour?.nombre || booking.customTourName || 'Tour'}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {booking.fechaTour} · {booking.cantidadAdultos} ad / {booking.cantidadNinos} ni
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    booking.estado === 'confirmada'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                      : booking.estado === 'pendiente_pago'
                        ? 'bg-amber-50 text-amber-700 border-amber-100'
                        : booking.estado === 'cancelada'
                          ? 'bg-rose-50 text-rose-700 border-rose-100'
                          : 'bg-slate-50 text-slate-600 border-slate-100'
                  }`}>
                    {booking.estado}
                  </span>
                  <button
                    onClick={() => generarPDFDeReserva(booking, tours)}
                    className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors"
                    title="Descargar PDF del comprobante"
                  >
                    <Download size={14} />
                  </button>
                </div>
              </div>
            );
          })}
          {reservas.length === 0 && (
            <div className="px-5 py-8 text-center text-xs text-slate-500">Sin reservas para mostrar.</div>
          )}
        </div>
      </div>
      {verTodos && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
          onClick={() => setVerTodos(false)}
          id="historial-completo-overlay"
        >
          <div
            className="w-full max-w-2xl max-h-[85vh] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 bg-slate-900 text-white">
              <div>
                <h4 className="font-bold text-sm">Historial completo de movimientos</h4>
                <p className="text-[10px] text-white/60 mt-0.5">
                  Del primero al más reciente · {movimientosVisibles.length} registro(s)
                </p>
              </div>
              <button
                onClick={() => setVerTodos(false)}
                className="p-2 rounded-lg hover:bg-white/10 cursor-pointer"
                aria-label="Cerrar historial"
              >
                <X size={16} />
              </button>
            </div>
            <div className="overflow-y-auto divide-y divide-slate-50">
              {movimientosVisibles.map((m) => (
                <div key={m.id} className="flex items-start justify-between gap-4 px-5 py-3">
                  <div className="min-w-0">
                    <span className={`inline-block text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded ${
                      m.tipo === 'acumulado' ? 'bg-emerald-50 text-emerald-700' :
                      m.tipo === 'canjeado' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'
                    }`}>
                      {m.tipo}
                    </span>
                    <p className="text-xs font-semibold text-slate-800 mt-1 break-words">{m.descripcion}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {formatearFecha(m.createdAt)}
                      {m.tipo === 'acumulado' && m.fechaCaducidad && (
                        <> · Vence: {formatearFecha(m.fechaCaducidad)}</>
                      )}
                    </p>
                  </div>
                  <span className={`font-mono text-sm font-black shrink-0 ${
                    m.tipo === 'acumulado' ? 'text-emerald-600' : 'text-rose-600'
                  }`}>
                    {m.tipo === 'acumulado' ? '+' : ''}{m.puntos}
                  </span>
                </div>
              ))}
            </div>
            <div className="px-5 py-3 border-t border-slate-100 text-[10px] text-slate-500 flex items-center justify-between">
              <span>Saldo actual: <strong className="text-slate-900">{puntos} puntos</strong></span>
              <button
                onClick={() => setVerTodos(false)}
                className="px-3 py-1.5 bg-slate-900 text-white rounded-lg font-bold cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="flex justify-center gap-2 text-[10px] text-slate-400 font-bold uppercase">
        <Receipt size={12} /> La regla de canje es exacta: 15 puntos = $1.00 USD de crédito
      </div>
    </div>
  );
}
