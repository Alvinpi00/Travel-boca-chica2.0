import React, { useEffect, useRef, type ElementType, type ReactNode } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type Variants,
} from 'motion/react';
import { DUR, EASE, SPRING } from '../../lib/motion';

/* ───────────────────────────────────────────────────────────
   Reveal — entrada al hacer scroll (una vez).
   Úsalo con criterio: encabezados de sección y bloques clave,
   no cada párrafo ni cada tarjeta suelta.
   ─────────────────────────────────────────────────────────── */
interface RevealProps {
  children: ReactNode;
  className?: string;
  as?: ElementType;
  delay?: number;
  y?: number;
  x?: number;
  amount?: number;
  once?: boolean;
}

export function Reveal({
  children, className, as = 'div', delay = 0, y = 24, x = 0, amount = 0.2, once = true,
}: RevealProps) {
  const reduce = useReducedMotion();
  if (reduce) {
    const Static = as as ElementType;
    return <Static className={className}>{children}</Static>;
  }
  const Tag = (motion as any)[as] ?? motion.div;
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y, x }}
      whileInView={{ opacity: 1, y: 0, x: 0 }}
      viewport={{ once, amount, margin: '0px 0px -8% 0px' }}
      transition={{ duration: DUR.slow, delay, ease: EASE.premium }}
    >
      {children}
    </Tag>
  );
}

/* ───────────────────────────────────────────────────────────
   Stagger — grillas y listas: los hijos entran en cascada corta.
   La cascada comunica orden de lectura; máx. ~8 elementos animados.
   ─────────────────────────────────────────────────────────── */
const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: DUR.base + 0.1, ease: EASE.premium } },
};

export function Stagger({
  children, className, stagger = 0.07, delay = 0, amount = 0.15,
}: { children: ReactNode; className?: string; stagger?: number; delay?: number; amount?: number }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: stagger, delayChildren: delay } } }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return <motion.div className={className} variants={itemVariants}>{children}</motion.div>;
}

/* ───────────────────────────────────────────────────────────
   PageTransition — cambio de vista/persona/pestaña principal.
   Salida corta (160 ms) para no retrasar la acción; entrada 380 ms.
   ─────────────────────────────────────────────────────────── */
export function PageTransition({
  pageKey, children, className,
}: { pageKey: string; children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence
      mode="wait"
      initial={false}
      onExitComplete={() => window.scrollTo({ top: 0, behavior: 'auto' })}
    >
      <motion.div
        key={pageKey}
        className={className}
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0, transition: { duration: 0.38, ease: EASE.premium } }}
        exit={reduce ? undefined : { opacity: 0, transition: { duration: 0.16, ease: EASE.out } }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

/* ───────────────────────────────────────────────────────────
   ScrollProgress — barra fina solo con transform (scaleX).
   Aporta valor en páginas largas (tours, términos, historial).
   ─────────────────────────────────────────────────────────── */
export function ScrollProgress({ className = '' }: { className?: string }) {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.4 });
  if (reduce) return null;
  return (
    <motion.div
      aria-hidden
      style={{ scaleX }}
      className={`fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-gradient-to-r from-sky-600 to-sky-300 ${className}`}
    />
  );
}

/* ───────────────────────────────────────────────────────────
   ParallaxImage — desplazamiento vertical leve (transform).
   Pensado para banners e imágenes de gran formato, no para miniaturas.
   ─────────────────────────────────────────────────────────── */
export function ParallaxImage({
  src, alt = '', className = '', amount = 36, priority = false,
}: { src: string; alt?: string; className?: string; amount?: number; priority?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [-amount, amount]);
  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <motion.img
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        style={reduce ? undefined : { y, scale: 1.14 }}
        className="absolute inset-0 h-full w-full object-cover"
      />
    </div>
  );
}

/* ───────────────────────────────────────────────────────────
   HeroLines — el momento orquestado de cada página.
   Cada línea del título sube desde una máscara, en secuencia.
   ─────────────────────────────────────────────────────────── */
export function HeroLines({
  lines, as = 'h1', className = '', lineClassName = '', delay = 0.15,
}: {
  lines: ReactNode[];
  as?: 'h1' | 'h2';
  className?: string;
  lineClassName?: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  const Tag = as as ElementType;
  return (
    <Tag className={className}>
      {lines.map((line, i) => (
        <span key={i} className={`block overflow-hidden pb-[0.12em] ${lineClassName}`}>
          {reduce ? (
            <span className="block">{line}</span>
          ) : (
            <motion.span
              className="block"
              initial={{ y: '108%' }}
              animate={{ y: 0 }}
              transition={{ duration: DUR.hero, delay: delay + i * 0.12, ease: EASE.premium }}
            >
              {line}
            </motion.span>
          )}
        </span>
      ))}
    </Tag>
  );
}

/** Aparición simple para elementos secundarios del hero (subtítulo, botones). */
export function HeroFade({
  children, delay = 0.6, className,
}: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DUR.slow, delay, ease: EASE.premium }}
    >
      {children}
    </motion.div>
  );
}

/** Indicador de scroll: late 3 veces y desaparece en cuanto el usuario baja. */
export function ScrollCue({ label = 'Desliza', className = '' }: { label?: string; className?: string }) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const opacity = useTransform(scrollY, [0, 120], [1, 0]);
  return (
    <motion.div
      aria-hidden
      style={{ opacity }}
      className={`pointer-events-none flex flex-col items-center gap-2 text-white/80 ${className}`}
    >
      <span className="font-display text-[11px] font-semibold uppercase tracking-[0.2em]">{label}</span>
      <span className="relative block h-9 w-px overflow-hidden bg-white/30">
        <motion.span
          className="absolute inset-x-0 top-0 h-3 bg-white"
          initial={{ y: '-100%' }}
          animate={reduce ? { y: '0%' } : { y: '300%' }}
          transition={{ duration: 1.4, ease: EASE.inOut, repeat: reduce ? 0 : 2, delay: 1.2 }}
        />
      </span>
    </motion.div>
  );
}

/* ───────────────────────────────────────────────────────────
   ModalShell — apertura/cierre consistentes en toda la app.
   Escritorio: escala + fade. Móvil: sube desde abajo (hoja).
   Incluye Esc, bloqueo de scroll y foco inicial.
   ─────────────────────────────────────────────────────────── */
export function ModalShell({
  open, onClose, children, labelledBy, className = '', panelClassName = 'sm:max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  labelledBy?: string;
  className?: string;
  panelClassName?: string;
}) {
  const reduce = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    panelRef.current?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={`fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-6 ${className}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: DUR.fast } }}
          exit={{ opacity: 0, transition: { duration: DUR.micro, delay: 0.05 } }}
        >
          <div className="absolute inset-0 bg-[#0d3034]/60 backdrop-blur-sm" onClick={onClose} aria-hidden />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
            tabIndex={-1}
            className={`relative max-h-[92dvh] w-full overflow-y-auto rounded-t-[28px] bg-white shadow-2xl outline-none sm:rounded-[28px] ${panelClassName}`}
            initial={reduce ? false : { opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: DUR.base, ease: EASE.premium } }}
            exit={reduce ? undefined : { opacity: 0, y: 14, scale: 0.985, transition: { duration: DUR.micro, ease: EASE.out } }}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ───────────────────────────────────────────────────────────
   Collapse — menús desplegables y acordeones sin medir alturas.
   Anima grid-template-rows 0fr → 1fr (sin JS de medición).
   ─────────────────────────────────────────────────────────── */
export function Collapse({
  open, children, className = '',
}: { open: boolean; children: ReactNode; className?: string }) {
  const inertProps = open ? {} : ({ inert: '' } as Record<string, string>);
  return (
    <div
      aria-hidden={!open}
      {...inertProps}
      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
        open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
      } ${className}`}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

/* ───────────────────────────────────────────────────────────
   AnimatedTabs — el indicador "viaja" entre pestañas (layoutId).
   ─────────────────────────────────────────────────────────── */
export interface TabItem<T extends string> { id: T; label: ReactNode }

export function AnimatedTabs<T extends string>({
  tabs, value, onChange, groupId, className = '',
}: {
  tabs: TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  groupId: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <div role="tablist" className={`inline-flex gap-1 rounded-full bg-sky-50 p-1 ${className}`}>
      {tabs.map((tab) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`relative rounded-full px-4 py-2 font-display text-sm font-semibold uppercase tracking-wide transition-colors duration-200 ${
              active ? 'text-white' : 'text-sky-800 hover:text-sky-950'
            }`}
          >
            {active && (
              <motion.span
                layoutId={`tabs-${groupId}`}
                className="absolute inset-0 rounded-full bg-sky-950"
                transition={reduce ? { duration: 0 } : SPRING}
              />
            )}
            <span className="relative z-10">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
