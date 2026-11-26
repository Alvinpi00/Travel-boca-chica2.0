import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion, type PanInfo } from 'motion/react';
import { ChevronLeft, ChevronRight, Image as ImageIcon } from 'lucide-react';
import { DUR, EASE, SPRING } from '../lib/motion';

interface ImageCarouselProps {
  images: string[];
  autoPlay?: boolean;
  autoPlayInterval?: number;
  className?: string;
  showControls?: boolean;
  showIndicators?: boolean;
  alt?: string;
}

const SWIPE_THRESHOLD = 60;

export const ImageCarousel: React.FC<ImageCarouselProps> = ({
  images,
  autoPlay = true,
  autoPlayInterval = 5000,
  className = 'h-48 w-full',
  showControls = true,
  showIndicators = true,
  alt = 'Paisaje de Boca Chica y el Golfo de Chiriquí',
}) => {
  const reduce = useReducedMotion();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const rootRef = useRef<HTMLDivElement>(null);

  const validImages = images.filter((img) => typeof img === 'string' && img.trim() !== '');
  const count = validImages.length;

  useEffect(() => { setCurrentIndex(0); }, [images]);

  // Solo reproduce cuando es visible en pantalla (ahorra CPU y evita cambios que nadie ve)
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const go = useCallback((dir: 1 | -1) => {
    setDirection(dir);
    setCurrentIndex((prev) => (prev + dir + count) % count);
  }, [count]);

  // Autoplay: se detiene con hover/foco/toque, pestaña oculta o reduced-motion
  useEffect(() => {
    if (!autoPlay || reduce || paused || !inView || count <= 1) return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') go(1);
    }, autoPlayInterval);
    return () => clearInterval(timer);
  }, [autoPlay, reduce, paused, inView, count, autoPlayInterval, go]);

  if (count === 0) {
    return (
      <div className={`${className} bg-slate-100 flex flex-col items-center justify-center text-slate-400 gap-2 border border-slate-200 rounded-lg`}>
        <ImageIcon size={28} className="stroke-1.5" />
        <span className="text-[10px] font-semibold tracking-wider uppercase">Sin imágenes</span>
      </div>
    );
  }

  const stop = (e: React.SyntheticEvent) => { e.stopPropagation(); e.preventDefault(); };

  const onDragEnd = (_: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    if (info.offset.x < -SWIPE_THRESHOLD || info.velocity.x < -500) go(1);
    else if (info.offset.x > SWIPE_THRESHOLD || info.velocity.x > 500) go(-1);
  };

  const variants = {
    enter: (dir: number) => ({ x: reduce ? 0 : dir > 0 ? '12%' : '-12%', opacity: 0 }),
    center: { x: 0, opacity: 1, transition: { duration: DUR.slow, ease: EASE.premium } },
    exit: (dir: number) => ({
      x: reduce ? 0 : dir > 0 ? '-12%' : '12%',
      opacity: 0,
      transition: { duration: DUR.base, ease: EASE.out },
    }),
  };

  return (
    <div
      ref={rootRef}
      className={`relative overflow-hidden group select-none ${className}`}
      role="group"
      aria-roledescription="carrusel"
      aria-label={alt}
      tabIndex={0}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1);
        if (e.key === 'ArrowLeft') go(-1);
      }}
    >
      <div className="absolute inset-0 w-full h-full bg-slate-900">
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
          <motion.img
            key={currentIndex}
            src={validImages[currentIndex]}
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            drag={count > 1 && !reduce ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.18}
            dragTransition={SPRING}
            onDragEnd={onDragEnd}
            draggable={false}
            className="w-full h-full object-cover touch-pan-y cursor-grab active:cursor-grabbing"
            loading={currentIndex === 0 ? 'eager' : 'lazy'}
            decoding="async"
            referrerPolicy="no-referrer"
            alt={alt}
          />
        </AnimatePresence>
      </div>

      {/* Degradado inferior: asegura legibilidad de los indicadores sobre cualquier foto */}
      {showIndicators && count > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/35 to-transparent" />
      )}

      {showControls && count > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => { stop(e); go(-1); }}
            className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 active:scale-90 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 transition-[opacity,transform,background-color] duration-200 backdrop-blur-sm z-10 cursor-pointer"
            aria-label="Imagen anterior"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={(e) => { stop(e); go(1); }}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 active:scale-90 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 transition-[opacity,transform,background-color] duration-200 backdrop-blur-sm z-10 cursor-pointer"
            aria-label="Imagen siguiente"
          >
            <ChevronRight size={16} />
          </button>
        </>
      )}

      {showIndicators && count > 1 && (
        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10 px-2 py-1 rounded-full bg-black/25 backdrop-blur-[2px]">
          {validImages.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={(e) => { stop(e); setDirection(idx > currentIndex ? 1 : -1); setCurrentIndex(idx); }}
              aria-label={`Ver imagen ${idx + 1}`}
              aria-current={idx === currentIndex}
              className="relative h-1.5 rounded-full bg-white/50 hover:bg-white/80 transition-[width,background-color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{ width: idx === currentIndex ? 16 : 6 }}
            >
              {idx === currentIndex && <span className="absolute inset-0 rounded-full bg-white" />}
            </button>
          ))}
        </div>
      )}

      {showIndicators && count > 1 && (
        <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/40 backdrop-blur-sm text-[10px] text-white font-mono font-medium tracking-wider z-10">
          {currentIndex + 1} / {count}
        </div>
      )}
    </div>
  );
};
