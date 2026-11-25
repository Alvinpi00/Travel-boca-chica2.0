import React, { useState, useEffect } from 'react';
import InteractivePrototype from './components/InteractivePrototype';
import { Anchor, Lock, ArrowRight, Instagram, MessageCircle } from 'lucide-react';

const TikTokIcon = ({ size = 15 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.07-12.07z" />
  </svg>
);

const FOOTER_IG_SHOTS = ['/ig/ig9.jpg', '/ig/ig6.jpg', '/ig/ig11.jpg', '/ig/ig5.jpg', '/ig/ig7.jpg', '/ig/ig12.jpg'];

export default function App() {
  const [showLoginPortal, setShowLoginPortal] = useState(false);
  const [persona, setPersona] = useState<string>('cliente_invitado');
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  // Scroll reveal ligero: solo transform/opacity y una sola observación por elemento
  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (!('IntersectionObserver' in window)) {
      elements.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );
    elements.forEach((el) => {
      el.classList.add('tbc-reveal');
      observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Navega a "Tours": desde ahí el cliente elige su excursión y continúa a reserva
  const goToTours = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      document.querySelector<HTMLButtonElement>('#client-subtab-catalog')?.click();
    }, 250);
  };

  return (
    <div className="min-h-screen font-sans text-slate-800 antialiased">

      {/* ══════════ HEADER OSCURO ══════════ */}
      <header className={`sticky top-0 z-50 bg-ink-900 text-white transition-shadow duration-300 ${scrolled ? 'shadow-[0_18px_40px_-20px_rgba(13,48,52,0.95)]' : 'shadow-[0_6px_18px_-14px_rgba(13,48,52,0.7)]'}`}>
        <div className="absolute bottom-0 left-0 h-[2px] bg-sky-300/90 transition-[width] duration-150 ease-out" style={{ width: `${scrollProgress}%` }} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-[72px] gap-4">
            {/* Marca */}
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
            >
              {(() => {
                const logoUrl = (import.meta.env.VITE_LOGO_URL as string) || '/ig/logo.jpg';
                return logoUrl ? (
                  <img loading="lazy"
                    src={logoUrl}
                    alt="Travel Boca Chica"
                    className="h-12 w-12 shrink-0 rounded-full object-contain bg-white ring-2 ring-sky-300/60 shadow-[0_8px_20px_-10px_rgba(0,0,0,0.6)] p-[3px]"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="p-2.5 rounded-full bg-gradient-to-tr from-sky-500 to-cyan-400 text-white shadow-md">
                    <Anchor size={24} />
                  </div>
                );
              })()}
              <div className="min-w-0">
                <div className="font-display font-bold text-base sm:text-xl text-white tracking-tight leading-none truncate">
                  Travel <span className="text-sky-300">Boca Chica</span>
                </div>
                <p className="text-[10px] text-white/50 mt-1 font-display font-semibold uppercase tracking-[0.18em] hidden sm:block">
                  Golfo de Chiriquí · Panamá
                </p>
              </div>
            </button>

            {/* Acciones: solo redes sociales (IG + TikTok) */}
            <div className="flex items-center gap-2 shrink-0">
              <a
                href="https://www.instagram.com/travelbocachica"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center h-10 w-10 rounded-full border border-white/20 text-white/85 hover:bg-white/10 hover:text-white transition-all no-underline"
                aria-label="Instagram"
                title="Instagram"
              >
                <Instagram size={17} />
              </a>
              <a
                href="https://www.tiktok.com/@travelbocachica/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center h-10 w-10 rounded-full border border-white/20 text-white/85 hover:bg-white/10 hover:text-white transition-all no-underline"
                aria-label="TikTok"
                title="TikTok"
              >
                <TikTokIcon size={17} />
              </a>
              {!['administrador', 'operador', 'aliado'].includes(persona) && (
                <button
                  onClick={goToTours}
                  className="inline-flex items-center gap-1.5 rounded-full bg-sky-300 text-ink-900 hover:bg-white font-display font-semibold uppercase tracking-[0.06em] text-[11px] sm:text-sm px-3.5 sm:px-5 py-2.5 transition-colors cursor-pointer"
                >
                  <span className="hidden sm:inline">Ver tours</span>
                  <span className="sm:hidden">Tours</span>
                  <ArrowRight size={15} />
                </button>
              )}
            </div>
          </div>
        </div>
        <div className="h-px bg-gradient-to-r from-transparent via-sky-300/40 to-transparent" />
      </header>

      {/* ══════════ CONTENIDO ══════════ */}
      <main className="w-full px-4 sm:px-6 lg:px-8 py-7 sm:py-10">
        <div className="animate-fade-in">
          <InteractivePrototype
            showLoginPortal={showLoginPortal}
            onOpenLoginPortal={() => setShowLoginPortal(true)}
            onCloseLoginPortal={() => setShowLoginPortal(false)}
            onPersonaChange={setPersona}
          />
        </div>
      </main>

      {/* ══════════ FOOTER OSCURO PREMIUM ══════════ */}
      <footer className="relative mt-14 bg-ink-900 text-slate-300 overflow-hidden">
        {/* Brillo superior */}
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-400 to-transparent" />
        <div className="absolute -top-32 right-0 w-[480px] h-[480px] rounded-full bg-sky-500/10 blur-3xl pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8 flex flex-col gap-9">

          {/* Bloque principal */}
          <div className="flex flex-col md:flex-row gap-8 md:gap-12 justify-between">
            <div className="max-w-md">
              <div className="flex items-center gap-3">
                <img loading="lazy"
                  src="/ig/logo.jpg"
                  alt="Travel Boca Chica"
                  className="h-11 w-11 rounded-xl object-contain bg-white/95 p-1 shadow-lg"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <div className="font-display font-bold text-white text-lg leading-none uppercase tracking-wide">
                    Travel Boca Chica
                  </div>
                  <div className="text-[11px] text-white/60 mt-1">Boca Chica, Chiriquí · Panamá</div>
                </div>
              </div>
              <p className="text-sm text-white/70 leading-relaxed mt-4">
                Pasadías y recorridos por las islas del Golfo de Chiriquí desde el puerto de Boca Chica. Elige tu tour y reserva en línea.
              </p>
              <div className="flex flex-wrap gap-2 mt-5">
                <span className="text-[10px] font-display font-semibold uppercase tracking-wider text-sky-300 bg-sky-400/15 border border-sky-300/25 px-2.5 py-1 rounded-full">Chalecos salvavidas</span>
                <span className="text-[10px] font-display font-semibold uppercase tracking-wider text-sky-300 bg-sky-400/15 border border-sky-300/25 px-2.5 py-1 rounded-full">Botiquín y seguro</span>
                <span className="text-[10px] font-display font-semibold uppercase tracking-wider text-sky-300 bg-sky-400/15 border border-sky-300/25 px-2.5 py-1 rounded-full">Yappy · ACH · PayPal</span>
              </div>
              <a
                href="https://wa.me/50762159610"
                target="_blank"
                rel="noopener noreferrer"
                className="tbc-btn-light mt-5 px-5 py-2.5 text-xs"
              >
                <MessageCircle size={14} />
                +507 6215-9610
              </a>
            </div>

            {/* Galería Instagram en footer */}
            <div>
              <div className="flex items-center gap-2 mb-3.5">
                <Instagram size={15} className="text-pink-400" />
                <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
                  Desde nuestro Instagram
                </span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-3 gap-2.5">
                {FOOTER_IG_SHOTS.map((src) => (
                  <a
                    key={src}
                    href="https://www.instagram.com/travelbocachica"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-20 h-20 rounded-xl overflow-hidden ring-1 ring-white/10 group"
                  >
                    <img loading="lazy"
                      src={src}
                      alt="Instagram Travel Boca Chica"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110 opacity-90 group-hover:opacity-100"
                      referrerPolicy="no-referrer"
                    />
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Línea inferior */}
          <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
            <span className="text-[11px] text-slate-500 font-mono">
              © {new Date().getFullYear()} Travel Boca Chica. Todos los derechos reservados.
            </span>
            <div className="flex flex-wrap items-center justify-center gap-5">
              <a
                href="https://wa.me/50762159610"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-bold text-white/70 hover:text-white transition-colors flex items-center gap-1.5"
              >
                <MessageCircle size={13} className="text-sky-400" />
                WhatsApp 6215-9610
              </a>
              <a
                href="https://www.instagram.com/travelbocachica"
                target="_blank"
                rel="noopener noreferrer"
                className="h-8 w-8 rounded-full border border-white/15 flex items-center justify-center text-slate-400 hover:text-pink-400 hover:border-pink-400/40 transition-all"
                aria-label="Instagram"
                title="Instagram"
              >
                <Instagram size={14} />
              </a>
              <a
                href="https://www.tiktok.com/@travelbocachica/"
                target="_blank"
                rel="noopener noreferrer"
                className="h-8 w-8 rounded-full border border-white/15 flex items-center justify-center text-slate-400 hover:text-white hover:border-white/40 transition-all"
                aria-label="TikTok"
                title="TikTok"
              >
                <TikTokIcon size={14} />
              </a>
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  setShowLoginPortal(true);
                }}
                className="text-[11px] font-bold text-slate-400 hover:text-sky-400 transition-colors flex items-center gap-1.5"
              >
                <Lock size={13} className="text-sky-500" />
                Iniciar sesión
              </a>
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}
