import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { SelectedExtra, TourExtra } from '../types';

interface ExtrasSelectorProps {
  extras: TourExtra[];
  selected: SelectedExtra[];
  onChange: (selected: SelectedExtra[]) => void;
  disabled?: boolean;
}

const TIPO_LABEL: Record<string, string> = {
  fijo: 'Precio fijo',
  por_hora: 'Por hora',
  por_dia: 'Por día',
  por_persona: 'Por persona',
};

export default function ExtrasSelector({ extras, selected, onChange, disabled }: ExtrasSelectorProps) {
  const subtotal = selected.reduce((acc, e) => acc + e.subtotal, 0);

  const addExtra = (extra: TourExtra) => {
    if (selected.some((e) => e.extraId === extra.id)) {
      removeExtra(extra.id);
      return;
    }
    onChange([
      ...selected,
      {
        extraId: extra.id,
        nombre: extra.nombre,
        cantidad: 1,
        precioUnitario: extra.precio,
        subtotal: extra.precio,
      },
    ]);
  };

  const changeQuantity = (id: string, delta: 1 | -1) => {
    const current = selected.find((e) => e.extraId === id);
    if (!current) return;
    const nuevaCantidad = current.cantidad + delta;
    if (nuevaCantidad <= 0) {
      onChange(selected.filter((e) => e.extraId !== id));
      return;
    }
    onChange(
      selected.map((e) =>
        e.extraId === id
          ? { ...e, cantidad: nuevaCantidad, subtotal: e.precioUnitario * nuevaCantidad }
          : e
      )
    );
  };

  const removeExtra = (id: string) => {
    onChange(selected.filter((e) => e.extraId !== id));
  };

  if (selected.length === 0 && extras.length === 0) return null;

  return (
    <div className="pt-4 border-t border-slate-100">
      <h5 className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-2">
        Extras Adicionales
      </h5>
      <div className="grid grid-cols-1 gap-2 mb-3">
        {extras.map((extra) => {
          const inSelected = selected.find((e) => e.extraId === extra.id);
          return (
            <div
              key={extra.id}
              id={`extra-card-${extra.id}`}
              className={`flex items-center justify-between border rounded-lg p-3 transition-colors cursor-pointer ${
                inSelected
                  ? 'border-sky-500 bg-sky-50'
                  : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white'
              }`}
              onClick={() => !disabled && addExtra(extra)}
            >
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-800">{extra.nombre}</div>
                <div className="text-[10px] text-slate-400">
                  ${extra.precio.toFixed(2)} · {TIPO_LABEL[extra.tipoCobro] || extra.tipoCobro}
                </div>
                {extra.notaOperativa && (
                  <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">{extra.notaOperativa}</div>
                )}
              </div>
              <div className="shrink-0 text-xs font-black text-slate-900">
                {inSelected ? `$${(inSelected.subtotal).toFixed(2)}` : `$${extra.precio.toFixed(2)}`}
              </div>
            </div>
          );
        })}
      </div>

      {selected.length > 0 && (
        <div className="rounded-lg border border-sky-100 bg-sky-50/50 p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Subtotal de Extras</span>
            <span className="font-mono text-slate-900 font-black">${subtotal.toFixed(2)}</span>
          </div>
          {selected.map((e) => (
            <div key={e.extraId} className="flex items-center justify-between text-[10px] text-slate-700">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => changeQuantity(e.extraId, -1)}
                  className="w-5 h-5 rounded border border-slate-300 flex items-center justify-center text-slate-600 cursor-pointer"
                  disabled={disabled}
                >
                  <Minus size={8} />
                </button>
                <span className="font-mono font-bold text-xs">{e.nombre}</span>
                <span className="text-slate-400">x{e.cantidad}</span>
                <button
                  type="button"
                  onClick={() => changeQuantity(e.extraId, 1)}
                  className="w-5 h-5 rounded border border-slate-300 flex items-center justify-center text-slate-600 cursor-pointer"
                  disabled={disabled}
                >
                  <Plus size={8} />
                </button>
              </div>
              <span className="font-mono font-bold text-slate-900">${e.subtotal.toFixed(2)}</span>
              <button
                type="button"
                id={`extra-remove-${e.extraId}`}
                onClick={() => removeExtra(e.extraId)}
                className="text-rose-500 font-bold cursor-pointer ml-2"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
