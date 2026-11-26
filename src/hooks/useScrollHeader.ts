import { useEffect, useRef, useState } from 'react';

/**
 * Estado del header según el scroll.
 *  - scrolled: ya salió del hero → compactar / fondo de cristal
 *  - hidden:   scroll hacia abajo pasado el umbral → ocultar; vuelve al subir
 * Listener pasivo + rAF: no provoca layout, solo un setState cuando cambia algo.
 */
export function useScrollHeader({ threshold = 24, hideAfter = 320, delta = 8 } = {}) {
  const [state, setState] = useState({ scrolled: false, hidden: false });
  // Ref: el cierre del efecto solo ve el estado inicial; sin esto `hidden` se reiniciaba en cada micro-scroll.
  const hiddenRef = useRef(false);

  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;

    const update = () => {
      const y = window.scrollY;
      const scrolled = y > threshold;
      let hidden = hiddenRef.current;
      if (Math.abs(y - lastY) > delta) {
        hidden = y > lastY && y > hideAfter;
        lastY = y;
      }
      hiddenRef.current = hidden;
      setState((prev) =>
        prev.scrolled === scrolled && prev.hidden === hidden ? prev : { scrolled, hidden }
      );
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threshold, hideAfter, delta]);

  return state;
}

/* Uso en el header:
 *
 *   const { scrolled, hidden } = useScrollHeader();
 *   <header className={`fixed inset-x-0 top-0 z-50 transition-[transform,background-color,box-shadow,padding]
 *       duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]
 *       ${hidden ? '-translate-y-full' : 'translate-y-0'}
 *       ${scrolled ? 'tbc-glass shadow-sm py-2' : 'bg-transparent py-4'}`}>
 *
 * Nota: no ocultes el header si hay un menú móvil abierto (`hidden && !menuOpen`).
 */
