import React, { useState } from 'react';
import { ChevronDown, LogOut, Sparkles, UserRound } from 'lucide-react';
import type { Profile } from '../types';
import { puntosAaDolares } from '../lib/points';

interface MiniProfileProps {
  profile: Profile;
  viajes: number;
  onOpenPoints: () => void;
  onLogout: () => void;
}

const ROLES: Record<string, string> = {
  cliente: 'Cliente',
  administrador: 'Administrador',
  operador: 'Operador',
  aliado: 'Aliado',
};

export default function MiniProfile({ profile, viajes, onOpenPoints, onLogout }: MiniProfileProps) {
  const [abierto, setAbierto] = useState(false);
  const puntos = Math.max(0, profile.puntosTotales || 0);
  const inicial = (profile.nombre || profile.email || 'U').trim().charAt(0).toUpperCase();

  return (
    <div className="relative shrink-0" id="mini-profile">
      <button
        type="button"
        onClick={() => setAbierto(v => !v)}
        aria-expanded={abierto}
        className="flex items-center gap-2 rounded-full border border-white/25 bg-white/10 pl-1.5 pr-2.5 py-1.5 text-white hover:bg-white/20 transition-colors cursor-pointer"
      >
        <span className="h-7 w-7 rounded-full bg-sky-300 text-ink-900 flex items-center justify-center font-display font-bold text-xs shrink-0">
          {inicial}
        </span>
        <span className="hidden sm:flex flex-col items-start leading-tight">
          <span className="text-[11px] font-bold max-w-[110px] truncate">{profile.nombre || profile.email}</span>
          <span className="text-[9px] text-sky-300 font-display uppercase tracking-wider">{ROLES[profile.rol] || profile.rol}</span>
        </span>
        <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-sky-300/15 border border-sky-300/30 px-2 py-0.5 font-mono text-[10px] text-sky-200">
          <Sparkles size={10} /> {puntos}
        </span>
        <ChevronDown size={13} className={`transition-transform ${abierto ? 'rotate-180' : ''}`} />
      </button>

      {abierto && (
        <div className="absolute right-0 top-[calc(100%+10px)] z-50 w-64 rounded-2xl bg-white text-slate-800 shadow-[0_24px_60px_-20px_rgba(13,48,52,0.5)] border border-slate-100 p-4 flex flex-col gap-3 animate-scale-in">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <span className="h-9 w-9 rounded-full bg-ink-900 text-sky-300 flex items-center justify-center font-display font-bold">{inicial}</span>
            <div className="min-w-0">
              <div className="text-xs font-bold truncate">{profile.nombre || profile.email}</div>
              <div className="text-[10px] text-slate-400 truncate">{profile.email}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-sky-50 border border-sky-100 p-2.5">
              <div className="font-display font-black text-lg text-ink-900">{puntos}</div>
              <div className="text-[9px] uppercase tracking-wider text-slate-500 font-bold">Puntos</div>
            </div>
            <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-2.5">
              <div className="font-display font-black text-lg text-emerald-700">{viajes}</div>
              <div className="text-[9px] uppercase tracking-wider text-slate-500 font-bold">Viajes</div>
            </div>
          </div>
          <div className="text-[10px] text-slate-500">
            Crédito disponible: <span className="font-bold text-ink-900 font-mono">${puntosAaDolares(puntos).toFixed(2)}</span> · 15 pts = $1
          </div>

          <button
            type="button"
            onClick={() => { setAbierto(false); onOpenPoints(); }}
            className="w-full py-2 rounded-lg bg-ink-900 text-white text-[11px] font-display font-semibold uppercase tracking-wide flex items-center justify-center gap-2 cursor-pointer hover:bg-ink-800 transition-colors"
          >
            <UserRound size={13} /> Mi perfil y puntos
          </button>
          <button
            type="button"
            onClick={() => { setAbierto(false); onLogout(); }}
            className="w-full py-2 rounded-lg border border-slate-200 text-slate-600 text-[11px] font-bold flex items-center justify-center gap-2 cursor-pointer hover:bg-slate-50 transition-colors"
          >
            <LogOut size={13} /> Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );
}
