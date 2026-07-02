import React from 'react';
import InteractivePrototype from './components/InteractivePrototype';
import { Anchor, Check, ShieldCheck, WifiOff } from 'lucide-react';

export default function App() {
  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-800">
      
      {/* TOP BRAND BAR */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20">
            {/* Logo and Brand */}
            <div className="flex items-center gap-3">
              {import.meta.env.VITE_LOGO_URL ? (
                <img 
                  src={import.meta.env.VITE_LOGO_URL} 
                  alt="Travel Boca Chica Logo" 
                  className="h-10 sm:h-12 w-auto rounded-lg object-contain" 
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="p-2.5 bg-gradient-to-tr from-sky-500 to-indigo-600 text-white rounded-xl shadow-md">
                  <Anchor size={24} className="animate-pulse" />
                </div>
              )}
              <div>
                <h1 className="font-display font-black text-xl sm:text-2xl text-slate-900 tracking-tight leading-none flex items-center gap-2">
                  Travel Boca Chica
                  <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-100 font-mono">
                    OFICIAL
                  </span>
                </h1>
                <p className="text-[10px] sm:text-xs text-slate-500 mt-1 font-medium">
                  Portal de Reservas y Excursiones en Boca Chica, Chiriquí
                </p>
              </div>
            </div>

            {/* Live Indicators */}
            <div className="hidden lg:flex items-center gap-2.5 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-50 text-sky-800 border border-sky-100 shadow-sm">
                <ShieldCheck size={13} />
                Pagos Seguros vía Yappy / ACH
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN SCREEN FRAME */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        
        {/* COMPONENT VIEWER */}
        <div className="animate-fade-in">
          <InteractivePrototype />
        </div>

      </main>

      {/* FOOTER */}
      <footer className="bg-slate-900 text-slate-500 py-12 mt-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center flex flex-col items-center gap-3">
          <div className="flex items-center gap-1.5 text-slate-300 font-semibold text-sm">
            <Anchor size={16} className="text-sky-400" />
            Travel Boca Chica S.A.
          </div>
          <p className="text-xs max-w-md leading-relaxed text-slate-400">
            Servicio de transporte marítimo, avistamiento de ballenas, pesca deportiva y excursiones a las islas del Golfo de Chiriquí. Boca Chica, Chiriquí, República de Panamá.
          </p>
          <div className="text-[10px] text-slate-600 font-mono mt-4">
            &copy; {new Date().getFullYear()} Travel Boca Chica. Todos los derechos reservados.
          </div>
        </div>
      </footer>

    </div>
  );
}
