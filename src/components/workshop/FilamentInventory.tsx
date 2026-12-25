import { useState } from 'react';
import { AlertTriangle, Disc3, Minus, Plus, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import { createId } from '../../lib/format';
import { useToast } from '../../hooks/useToast';
import { MATERIALS, type FilamentSpool, type MaterialType } from '../../types/models';

interface FilamentInventoryProps {
  filaments: FilamentSpool[];
}

export function FilamentInventory({ filaments }: FilamentInventoryProps) {
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [material, setMaterial] = useState<MaterialType>('PLA');
  const [colorHex, setColorHex] = useState('#f97316');
  const [pricePerKg, setPricePerKg] = useState('20');
  const [initialWeightG, setInitialWeightG] = useState('1000');
  const [remainingWeightG, setRemainingWeightG] = useState('1000');
  const [lowStockThresholdG, setLowStockThresholdG] = useState('150');
  const { showToast } = useToast();

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    const now = new Date().toISOString();
    const initW = Math.max(1, Number(initialWeightG) || 1000);
    const remW =
      remainingWeightG.trim() === '' ? initW : Math.max(0, Number(remainingWeightG) || 0);

    await db.filaments.add({
      id: createId(),
      name: cleanName,
      brand: brand.trim() || 'Genérico',
      material,
      colorHex,
      diameterMm: 1.75,
      pricePerKg: Math.max(0, Number(pricePerKg) || 0),
      initialWeightG: initW,
      remainingWeightG: remW,
      lowStockThresholdG: Math.max(0, Number(lowStockThresholdG) || 150),
      createdAt: now,
      updatedAt: now,
    });
    setName('');
    setBrand('');
    showToast(`Bobina "${cleanName}" añadida al inventario.`, 'success');
  };

  const adjustWeight = async (spool: FilamentSpool, deltaGrams: number) => {
    const next = Math.max(0, Math.min(spool.initialWeightG * 2, spool.remainingWeightG + deltaGrams));
    await db.filaments.update(spool.id, {
      remainingWeightG: Math.round(next),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDelete = async (spool: FilamentSpool) => {
    if (!window.confirm(`¿Eliminar la bobina "${spool.name}"?`)) return;
    await db.filaments.delete(spool.id);
    showToast('Bobina eliminada.', 'info');
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleAdd} className="card-surface p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-ink-900 dark:text-ink-50">
          <Disc3 className="h-4 w-4 text-brand-500" />
          Añadir bobina de filamento / resina
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre (ej: PLA+ Gris Espacial)"
            className="input-field text-xs"
            required
          />
          <input
            type="text"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="Marca (ej: eSUN, Sunlu, Bambu)"
            className="input-field text-xs"
          />
          <select
            value={material}
            onChange={(e) => setMaterial(e.target.value as MaterialType)}
            className="input-field text-xs"
          >
            {MATERIALS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={colorHex}
              onChange={(e) => setColorHex(e.target.value)}
              className="h-9 w-12 rounded-lg border border-surface-200 dark:border-surface-700 bg-transparent cursor-pointer"
              title="Color de la bobina"
            />
            <input
              type="number"
              min={0}
              step="0.5"
              value={pricePerKg}
              onChange={(e) => setPricePerKg(e.target.value)}
              placeholder="$/kg"
              className="input-field text-xs flex-1"
              title="Precio por kg"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 items-end">
          <div>
            <label className="block text-[11px] text-ink-400 mb-0.5">Peso inicial (g)</label>
            <input
              type="number"
              min={1}
              value={initialWeightG}
              onChange={(e) => {
                setInitialWeightG(e.target.value);
                setRemainingWeightG(e.target.value);
              }}
              className="input-field text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] text-ink-400 mb-0.5">Restante (g)</label>
            <input
              type="number"
              min={0}
              value={remainingWeightG}
              onChange={(e) => setRemainingWeightG(e.target.value)}
              className="input-field text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] text-ink-400 mb-0.5">Aviso stock bajo (g)</label>
            <input
              type="number"
              min={0}
              value={lowStockThresholdG}
              onChange={(e) => setLowStockThresholdG(e.target.value)}
              className="input-field text-xs"
            />
          </div>
          <button type="submit" className="btn-primary text-xs py-2 col-span-3 sm:col-span-1">
            <Plus className="h-3.5 w-3.5" />
            Guardar bobina
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {filaments.map((spool) => {
          const pct = Math.min(100, Math.round((spool.remainingWeightG / Math.max(1, spool.initialWeightG)) * 100));
          const isLow = spool.remainingWeightG <= spool.lowStockThresholdG;
          return (
            <div key={spool.id} className="card-surface p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="h-9 w-9 rounded-full border-2 border-white/20 shadow-xs shrink-0"
                    style={{ backgroundColor: spool.colorHex }}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-ink-900 dark:text-ink-50 truncate">
                      {spool.name}
                    </div>
                    <div className="text-xs text-ink-400">
                      {spool.brand} · {spool.material} · ${spool.pricePerKg}/kg
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(spool)}
                  className="p-1 text-ink-400 hover:text-rose-400 cursor-pointer"
                  title="Eliminar bobina"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-ink-700 dark:text-ink-200">
                    {spool.remainingWeightG} g / {spool.initialWeightG} g ({pct}%)
                  </span>
                  {isLow && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-500">
                      <AlertTriangle className="h-3 w-3" /> Stock bajo
                    </span>
                  )}
                </div>
                <div className="h-2 rounded-full bg-surface-200 dark:bg-surface-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      isLow ? 'bg-amber-500' : 'bg-brand-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 text-xs">
                <span className="text-ink-400">Ajuste rápido:</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => adjustWeight(spool, -50)}
                    className="btn-secondary py-1 px-2 text-[11px]"
                  >
                    <Minus className="h-3 w-3" /> 50g
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustWeight(spool, -10)}
                    className="btn-secondary py-1 px-2 text-[11px]"
                  >
                    -10g
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustWeight(spool, 50)}
                    className="btn-secondary py-1 px-2 text-[11px]"
                  >
                    +50g
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
