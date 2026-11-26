import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, Minus, Plus } from 'lucide-react';
import { SelectedExtra, TourExtra } from '../types';
import { DUR, EASE } from '../lib/motion';

interface ExtrasSelectorProps {
  extras: TourExtra[];
  selected: SelectedExtra[];
  onChange: (selected: SelectedExtra[]) => void;
  disabled?: boolean;
}

const TIPO_LABEL: Record<string, string> = {
  fijo: 'Pago único',
  por_hora: 'Por hora',
  por_dia: 'Por día',
  por_persona: 'Por persona',
};

export default function ExtrasSelector({ extras, selected, onChange, disabled }: ExtrasSelectorProps) {
  const reduce = useReducedMotion();
  const subtotal = selected.reduce((acc, e) => acc + e.subtotal, 0);

  const removeExtra = (id: string) => onChange(selected.filter((e) => e.extraId !== id));

  const toggleExtra = (extra: TourExtra) => {
    if (selected.some((e) => e.extraId === extra.id)) {
      removeExtra(extra.id);
      return;
    }
    onChange([
      ...selected,
      { extraId: extra.id, nombre: extra.nombre, cantidad: 1, precioUnitario: extra.precio, subtotal: extra.precio },
    ]);
  };

  const changeQuantity = (id: string, delta: 1 | -1) => {
    const current = selected.find((e) => e.extraId === id);
    if (!current) return;
    const nuevaCantidad = current.cantidad + delta;
    if (nuevaCantidad <= 0) return removeExtra(id);
    onChange(
      selected.map((e) =>
        e.extraId === id ? { ...e, cantidad: nuevaCantidad, subtotal: e.precioUnitario * nuevaCantidad } : e
      )
    );
  };

  if (selected.length === 0 && extras.length === 0) return null;

  return (
    <div className="pt-4 border-t border-slate-100">
      <h5 className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-2">Extras adicionales</h5>

      <div className="grid grid-cols-1 gap-2 mb-3">
        {extras.map((extra) => {
          const inSelected = selected.find((e) => e.extraId === extra.id);
          const activate = () => !disabled && toggleExtra(extra);
          return (
            <div
              key={extra.id}
              id={`extra-card-${extra.id}`}
              role="button"
              tabIndex={disabled ? -1 : 0}
              aria-pressed={!!inSelected}
              aria-disabled={disabled}
              onClick={activate}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); }
              }}
              className={`flex items-center justify-between gap-3 border rounded-lg p-3 cursor-pointer select-none
                transition-[border-color,background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.33,1,0.68,1)]
                active:scale-[0.985] ${
                inSelected
                  ? 'border-sky-500 bg-sky-50 shadow-[0_6px_18px_-12px_rgba(13,48,52,0.5)]'
                  : 'border-slate-200 bg-slate-50 hover:border-sky-300 hover:bg-white'
              } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                {/* Casilla: el check se dibuja con scale → confirma la selección */}
                <span
                  className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors duration-200 ${
                    inSelected ? 'border-sky-600 bg-sky-600' : 'border-slate-300 bg-white'
                  }`}
                >
                  <Check
                    size={12}
                    strokeWidth={3}
                    className={`text-white transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                      inSelected ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
                    }`}
                  />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-800">{extra.nombre}</div>
                  <div className="text-[10px] text-slate-400">
                    ${extra.precio.toFixed(2)} · {TIPO_LABEL[extra.tipoCobro] || extra.tipoCobro}
                  </div>
                  {extra.notaOperativa && (
                    <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">{extra.notaOperativa}</div>
                  )}
                </div>
              </div>
              <div className="shrink-0 text-xs font-black text-slate-900 tabular-nums">
                ${(inSelected ? inSelected.subtotal : extra.precio).toFixed(2)}
              </div>
            </div>
          );
        })}
      </div>

      <AnimatePresence initial={false}>
        {selected.length > 0 && (
          <motion.div
            key="resumen"
            layout={!reduce}
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0, transition: { duration: DUR.base, ease: EASE.premium } }}
            exit={reduce ? undefined : { opacity: 0, y: 4, transition: { duration: DUR.micro } }}
            className="rounded-lg border border-sky-100 bg-sky-50/50 p-3 space-y-2"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800">Subtotal de extras</span>
              <span className="font-mono text-slate-900 font-black tabular-nums">${subtotal.toFixed(2)}</span>
            </div>

            <AnimatePresence initial={false}>
              {selected.map((e) => (
                <motion.div
                  key={e.extraId}
                  layout={!reduce}
                  initial={reduce ? false : { opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0, transition: { duration: DUR.fast, ease: EASE.premium } }}
                  exit={reduce ? undefined : { opacity: 0, x: 8, transition: { duration: DUR.micro } }}
                  className="flex items-center justify-between gap-2 text-[10px] text-slate-700"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {(() => {
                      const extraDef = extras.find((x) => x.id === e.extraId);
                      const esFijo = extraDef?.tipoCobro === 'fijo' || extraDef?.tipoCobro === 'por_dia';
                      if (esFijo) {
                        return <span className="text-slate-400 text-[10px] uppercase tracking-wide">Única</span>;
                      }
                      return (
                        <>
                          <button
                            type="button"
                            onClick={() => changeQuantity(e.extraId, -1)}
                            disabled={disabled}
                            aria-label={`Quitar una unidad de ${e.nombre}`}
                            className="w-6 h-6 rounded border border-slate-300 flex items-center justify-center text-slate-600 cursor-pointer transition-[transform,background-color] duration-150 hover:bg-white active:scale-90"
                          >
                            <Minus size={10} />
                          </button>
                          <span className="text-slate-400 tabular-nums">
                            {extraDef?.tipoCobro === 'por_hora' ? `${e.cantidad} h` : `x${e.cantidad}`}
                          </span>
                          <button
                            type="button"
                            onClick={() => changeQuantity(e.extraId, 1)}
                            disabled={disabled}
                            aria-label={`Agregar una unidad de ${e.nombre}`}
                            className="w-6 h-6 rounded border border-slate-300 flex items-center justify-center text-slate-600 cursor-pointer transition-[transform,background-color] duration-150 hover:bg-white active:scale-90"
                          >
                            <Plus size={10} />
                          </button>
                        </>
                      );
                    })()}
                    <span className="font-mono font-bold text-xs truncate">{e.nombre}</span>
                  </div>
                  <span className="ml-auto font-mono font-bold text-slate-900 tabular-nums">${e.subtotal.toFixed(2)}</span>
                  <button
                    type="button"
                    id={`extra-remove-${e.extraId}`}
                    onClick={() => removeExtra(e.extraId)}
                    disabled={disabled}
                    className="text-rose-500 font-bold cursor-pointer ml-2 hover:text-rose-600"
                  >
                    Quitar
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
