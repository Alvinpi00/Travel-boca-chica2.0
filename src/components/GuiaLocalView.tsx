import React, { useMemo, useState } from 'react';
import { ChefHat, Hotel, MessageCircle, ExternalLink } from 'lucide-react';
import { INITIAL_LOCAL_RECOMMENDATIONS } from '../data/mockData';
import { construirEnlaceWhatsApp } from '../lib/whatsapp';

type FiltroGuia = 'todos' | 'hoteles' | 'restaurantes';

const ICONOS: Record<string, React.ReactNode> = {
  hotel: <Hotel size={15} className="text-sky-600" />,
  restaurante: <ChefHat size={15} className="text-sky-600" />,
};

export default function GuiaLocalView() {
  const [filtro, setFiltro] = useState<FiltroGuia>('todos');

  const recomendaciones = useMemo(() => {
    if (filtro === 'todos') return INITIAL_LOCAL_RECOMMENDATIONS;
    return INITIAL_LOCAL_RECOMMENDATIONS.filter((r) =>
      filtro === 'hoteles' ? r.tipo === 'hotel' : r.tipo === 'restaurante'
    );
  }, [filtro]);

  const hoteles = useMemo(
    () => INITIAL_LOCAL_RECOMMENDATIONS.filter((r) => r.tipo === 'hotel' && r.activo),
    []
  );

  const restaurantes = useMemo(
    () => INITIAL_LOCAL_RECOMMENDATIONS.filter((r) => r.tipo === 'restaurante' && r.activo),
    []
  );

  const filtroBtn = (activo: boolean) =>
    activo
      ? 'tbc-btn px-5 py-2.5 text-xs cursor-pointer'
      : 'px-5 py-2.5 rounded-full bg-white border border-slate-200 text-[11px] font-display font-semibold uppercase tracking-[0.1em] text-slate-600 hover:border-sky-300 hover:text-sky-700 transition-all cursor-pointer';

  return (
    <div id="guia-local-container" className="flex flex-col gap-7 max-w-5xl mx-auto">
      {/* Banner editorial a sangre — estilo referencia */}
      <div className="relative overflow-hidden rounded-[28px] h-52 md:h-72 shadow-[0_18px_40px_-16px_rgba(13,48,52,0.35)]">
        <img loading="lazy"
          src="/ig/ig4.jpg"
          alt="Alojamientos y playas de Boca Chica"
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(180deg, rgba(13,48,52,.28) 0%, rgba(13,48,52,.05) 32%, rgba(13,48,52,.88) 100%)' }}
        />
        <div className="absolute inset-0 flex items-end p-7 md:p-9">
          <div className="flex flex-col gap-1.5">
            <span className="self-start text-[11px] font-display font-semibold uppercase tracking-[0.16em] text-white bg-white/15 border border-white/25 rounded-full px-3.5 py-1.5 backdrop-blur-md">
              Guía Local
            </span>
            <span className="font-script text-sky-300 text-2xl md:text-3xl leading-none">Descubre Boca Chica</span>
            <h3 className="font-display font-bold uppercase text-white text-3xl md:text-4xl leading-none tracking-tight">
              Dónde dormir y comer
            </h3>
            <p className="text-white/80 text-sm mt-1">A minutos del muelle de Boca Chica</p>
          </div>
        </div>
      </div>

      {/* Encabezado editorial + filtros */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
        <div>
          <span className="tbc-section-label">Dónde ir</span>
          <h3 className="font-display font-bold uppercase text-2xl sm:text-3xl text-ink-900 mt-3 leading-none">
            Guía Local de <span className="text-sky-600">Boca Chica</span>
          </h3>
          <p className="text-sm text-slate-500 mt-2 max-w-2xl">
            Hoteles y restaurantes recomendados a unos minutos del muelle, listos para contactar por WhatsApp o abrir en Google Maps.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button id="filter-todos" onClick={() => setFiltro('todos')} className={filtroBtn(filtro === 'todos')}>
            Todos ({INITIAL_LOCAL_RECOMMENDATIONS.length})
          </button>
          <button id="filter-hoteles" onClick={() => setFiltro('hoteles')} className={filtroBtn(filtro === 'hoteles')}>
            {ICONOS.hotel} Hoteles ({hoteles.length})
          </button>
          <button id="filter-restaurantes" onClick={() => setFiltro('restaurantes')} className={filtroBtn(filtro === 'restaurantes')}>
            {ICONOS.restaurante} Restaurantes ({restaurantes.length})
          </button>
        </div>
      </div>

      {/* Tarjetas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {recomendaciones.map((rec) => (
          <div
            key={rec.id}
            className="group bg-white border border-slate-100 rounded-[28px] overflow-hidden shadow-[0_18px_40px_-20px_rgba(13,48,52,0.28)] hover:-translate-y-1 hover:shadow-[0_28px_56px_-22px_rgba(13,48,52,0.35)] transition-all duration-300"
            id={`guia-card-${rec.id}`}
          >
            <div className="h-44 overflow-hidden relative">
              <img loading="lazy"
                src={rec.imagen}
                alt={rec.nombre}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-[600ms] ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-105"
              />
              <span className="absolute top-3 right-3 text-[10px] font-display font-semibold uppercase tracking-[0.1em] px-3 py-1.5 rounded-full bg-white/20 border border-white/30 text-white backdrop-blur-md">
                {rec.tipo === 'hotel' ? 'Hotel' : 'Restaurante'}
              </span>
            </div>
            <div className="p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                {ICONOS[rec.tipo]}
                <h4 className="font-display font-bold text-ink-900 text-lg uppercase leading-tight">{rec.nombre}</h4>
              </div>
              <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed">{rec.descripcion}</p>
              <div className="flex flex-col gap-1 text-[10px] text-slate-400">
                <span>{rec.tipo === 'hotel' ? 'Hospedaje cercano al muelle · ' : ''}{rec.rangoPrecio}</span>
                <span>{rec.distanciaMuelle}</span>
              </div>
              <div className="flex gap-2 pt-1">
                <a
                  href={construirEnlaceWhatsApp(rec.whatsapp, `Hola, me interesa ${rec.nombre}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tbc-btn flex-1 py-2.5 text-[11px] no-underline"
                  id={`guia-wa-${rec.id}`}
                >
                  <MessageCircle size={13} />
                  WhatsApp
                </a>
                <a
                  href={rec.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 flex-1 py-2.5 rounded-full bg-white border border-slate-200 text-[11px] font-display font-semibold uppercase tracking-[0.08em] text-ink-900 hover:border-sky-300 hover:text-sky-700 transition-all no-underline"
                  id={`guia-maps-${rec.id}`}
                >
                  <ExternalLink size={13} />
                  Cómo llegar
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
