import { useEffect, useMemo, useState } from 'react';
import { Check, Minus, Palette, Plus, Trash2, X } from 'lucide-react';
import { db } from '../../db/database';
import {
  FILAMENT_BRANDS,
  getCatalogByBrand,
  type FilamentCatalogPreset,
} from '../../data/filamentCatalog';
import { createId } from '../../lib/format';
import { useToast } from '../../hooks/useToast';
import {
  FILAMENT_FINISHES,
  MATERIALS,
  type FilamentFinish,
  type FilamentSpool,
  type MaterialType,
} from '../../types/models';
import { FilamentSwatch } from './FilamentSwatch';

interface FilamentModalProps {
  initial: FilamentSpool | null;
  onClose: () => void;
}

export function FilamentModal({ initial, onClose }: FilamentModalProps) {
  const [brand, setBrand] = useState(initial?.brand ?? 'Printalot');
  const [name, setName] = useState(initial?.name ?? '');
  const [material, setMaterial] = useState<MaterialType>(initial?.material ?? 'PLA');
  const [finish, setFinish] = useState<FilamentFinish>(initial?.finish ?? 'simple');
  const [colorHex, setColorHex] = useState(initial?.colorHex ?? '#f97316');
  const [secondaryColorHex, setSecondaryColorHex] = useState(
    initial?.secondaryColorHex ?? '#16a34a'
  );
  const [spoolCount, setSpoolCount] = useState(initial?.spoolCount ?? 1);
  const [pricePerKg, setPricePerKg] = useState(String(initial?.pricePerKg ?? 20));
  const [initialWeightG, setInitialWeightG] = useState(String(initial?.initialWeightG ?? 1000));
  const [remainingWeightG, setRemainingWeightG] = useState(
    String(initial?.remainingWeightG ?? 1000)
  );
  const [lowStockThresholdG, setLowStockThresholdG] = useState(
    String(initial?.lowStockThresholdG ?? 150)
  );
  const [catalogPresetId, setCatalogPresetId] = useState<string | undefined>(
    initial?.catalogPresetId
  );
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const { showToast } = useToast();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const brandPresets = useMemo(() => getCatalogByBrand(brand), [brand]);

  const applyPreset = (preset: FilamentCatalogPreset) => {
    setBrand(preset.brand);
    setName(preset.name);
    setMaterial(preset.material);
    setFinish(preset.finish);
    setColorHex(preset.colorHex);
    if (preset.secondaryColorHex) {
      setSecondaryColorHex(preset.secondaryColorHex);
    }
    setCatalogPresetId(preset.id);
  };

  const handleAdjustSpools = (delta: number) => {
    const nextCount = Math.max(0, spoolCount + delta);
    const perSpool = Math.max(100, Number(initialWeightG) || 1000);
    const currentRem = Number(remainingWeightG) || 0;
    const nextRem = Math.max(0, currentRem + delta * perSpool);
    setSpoolCount(nextCount);
    setRemainingWeightG(String(Math.round(nextRem)));
  };

  const handleAdjustWeight = (delta: number) => {
    const current = Number(remainingWeightG) || 0;
    setRemainingWeightG(String(Math.max(0, Math.round(current + delta))));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanBrand = brand.trim() || 'Genérico';
    if (!cleanName) {
      showToast('Indica el nombre del color o elige uno del catálogo de la marca.', 'warning');
      return;
    }

    const now = new Date().toISOString();
    const initW = Math.max(1, Number(initialWeightG) || 1000);
    const remW =
      remainingWeightG.trim() === '' ? initW : Math.max(0, Number(remainingWeightG) || 0);

    const record: FilamentSpool = {
      id: initial?.id ?? createId(),
      name: cleanName,
      brand: cleanBrand,
      material,
      finish,
      colorHex,
      secondaryColorHex: finish === 'bicolor' ? secondaryColorHex : undefined,
      diameterMm: initial?.diameterMm ?? 1.75,
      pricePerKg: Math.max(0, Number(pricePerKg) || 0),
      spoolCount: Math.max(0, spoolCount),
      initialWeightG: initW,
      remainingWeightG: remW,
      lowStockThresholdG: Math.max(0, Number(lowStockThresholdG) || 150),
      catalogPresetId,
      notes: notes.trim() || undefined,
      createdAt: initial?.createdAt ?? now,
      updatedAt: now,
    };

    await db.filaments.put(record);
    showToast(
      initial ? `Filamento "${cleanName}" actualizado.` : `Filamento "${cleanName}" añadido.`,
      'success'
    );
    onClose();
  };

  const handleDelete = async () => {
    if (!initial) return;
    if (!window.confirm(`¿Eliminar "${initial.name}" (${initial.brand}) de tu inventario?`)) return;
    await db.filaments.delete(initial.id);
    showToast('Filamento eliminado del inventario.', 'info');
    onClose();
  };

  const finishLabel =
    FILAMENT_FINISHES.find((f) => f.id === finish)?.label ?? 'Simple';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="card-surface w-full max-w-2xl my-auto overflow-hidden">
        {/* Header with live swatch preview */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-surface-200 dark:border-surface-700/70">
          <div className="flex items-center gap-3 min-w-0">
            <FilamentSwatch
              colorHex={colorHex}
              secondaryColorHex={finish === 'bicolor' ? secondaryColorHex : undefined}
              finish={finish}
              size="lg"
            />
            <div className="min-w-0">
              <h3 className="text-base font-bold text-ink-900 dark:text-ink-50 truncate">
                {name.trim() || (initial ? 'Editar filamento' : 'Nuevo filamento')}
              </h3>
              <p className="text-xs text-ink-400 truncate">
                {brand || 'Marca'} · {material} · {finishLabel} · {spoolCount}{' '}
                {spoolCount === 1 ? 'bobina' : 'bobinas'}
              </p>
            </div>
          </div>

          <button type="button" onClick={onClose} className="btn-ghost p-1.5" aria-label="Cerrar">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Brand + Material + Finish */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
                Marca
              </label>
              <input
                type="text"
                list="filament-brands-list"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Ej: Printalot, Filanova, Elegoo..."
                className="input-field text-xs"
              />
              <datalist id="filament-brands-list">
                {FILAMENT_BRANDS.map((b) => (
                  <option key={b.name} value={b.name} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
                Material
              </label>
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
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
                Acabado
              </label>
              <select
                value={finish}
                onChange={(e) => setFinish(e.target.value as FilamentFinish)}
                className="input-field text-xs"
              >
                {FILAMENT_FINISHES.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Fixed brand color selector */}
          {brandPresets.length > 0 && (
            <div className="rounded-xl border border-surface-200 dark:border-surface-700/80 bg-surface-50/70 dark:bg-surface-950/60 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-ink-700 dark:text-ink-200">
                  <Palette className="h-3.5 w-3.5 text-brand-500" />
                  Colores predeterminados de {brandPresets[0].brand} ({brandPresets.length})
                </span>
                <span className="text-[11px] text-ink-400">Tocá uno para aplicarlo</span>
              </div>

              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
                {brandPresets.map((preset) => {
                  const selected =
                    catalogPresetId === preset.id ||
                    (name.trim().toLowerCase() === preset.name.toLowerCase() &&
                      brand.trim().toLowerCase() === preset.brand.toLowerCase());
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                        selected
                          ? 'border-brand-500 bg-brand-500/15 text-ink-900 dark:text-ink-50'
                          : 'border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-ink-600 dark:text-ink-300 hover:border-brand-500/50'
                      }`}
                    >
                      <FilamentSwatch
                        colorHex={preset.colorHex}
                        secondaryColorHex={preset.secondaryColorHex}
                        finish={preset.finish}
                        size="sm"
                        className="h-4 w-4"
                      />
                      <span>{preset.name}</span>
                      {selected && <Check className="h-3 w-3 text-brand-500" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Color name & custom color pickers */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className={finish === 'bicolor' ? 'sm:col-span-6' : 'sm:col-span-8'}>
              <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
                Nombre del color / referencia *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Apple green, Nafta súper, Silk Gold..."
                className="input-field text-xs"
                required
              />
            </div>

            <div className={finish === 'bicolor' ? 'sm:col-span-3' : 'sm:col-span-4'}>
              <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
                {finish === 'bicolor' ? 'Color 1' : 'Tono orientativo'}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={colorHex}
                  onChange={(e) => setColorHex(e.target.value)}
                  className="h-9 w-11 rounded-lg border border-surface-200 dark:border-surface-700 bg-transparent cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  value={colorHex}
                  onChange={(e) => setColorHex(e.target.value)}
                  className="input-field text-xs font-mono px-2"
                />
              </div>
            </div>

            {finish === 'bicolor' && (
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
                  Color 2
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={secondaryColorHex}
                    onChange={(e) => setSecondaryColorHex(e.target.value)}
                    className="h-9 w-11 rounded-lg border border-surface-200 dark:border-surface-700 bg-transparent cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    value={secondaryColorHex}
                    onChange={(e) => setSecondaryColorHex(e.target.value)}
                    className="input-field text-xs font-mono px-2"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Spools & weight controls */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
                Bobinas
              </label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleAdjustSpools(-1)}
                  className="btn-secondary px-2 py-2"
                  aria-label="Restar bobina"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  type="number"
                  min={0}
                  value={spoolCount}
                  onChange={(e) => setSpoolCount(Math.max(0, Number(e.target.value) || 0))}
                  className="input-field text-xs text-center px-1"
                />
                <button
                  type="button"
                  onClick={() => handleAdjustSpools(1)}
                  className="btn-secondary px-2 py-2"
                  aria-label="Sumar bobina"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
                Restante total (g)
              </label>
              <input
                type="number"
                min={0}
                value={remainingWeightG}
                onChange={(e) => setRemainingWeightG(e.target.value)}
                className="input-field text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
                Peso / bobina (g)
              </label>
              <input
                type="number"
                min={50}
                value={initialWeightG}
                onChange={(e) => setInitialWeightG(e.target.value)}
                className="input-field text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
                Precio / kg ($)
              </label>
              <input
                type="number"
                min={0}
                step="0.5"
                value={pricePerKg}
                onChange={(e) => setPricePerKg(e.target.value)}
                className="input-field text-xs"
              />
            </div>
          </div>

          {/* Quick weight adjustments */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 px-3 py-2 text-xs">
            <span className="text-ink-400">Ajuste rápido de gramos:</span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleAdjustWeight(-100)}
                className="btn-secondary py-1 px-2 text-[11px]"
              >
                -100g
              </button>
              <button
                type="button"
                onClick={() => handleAdjustWeight(-50)}
                className="btn-secondary py-1 px-2 text-[11px]"
              >
                -50g
              </button>
              <button
                type="button"
                onClick={() => handleAdjustWeight(-10)}
                className="btn-secondary py-1 px-2 text-[11px]"
              >
                -10g
              </button>
              <button
                type="button"
                onClick={() => handleAdjustWeight(50)}
                className="btn-secondary py-1 px-2 text-[11px]"
              >
                +50g
              </button>
              <button
                type="button"
                onClick={() => {
                  const per = Math.max(100, Number(initialWeightG) || 1000);
                  setRemainingWeightG(String(per * Math.max(1, spoolCount)));
                }}
                className="btn-secondary py-1 px-2 text-[11px] text-brand-500"
              >
                Recargar ({Math.max(1, spoolCount)}×)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
                Aviso stock bajo (g)
              </label>
              <input
                type="number"
                min={0}
                value={lowStockThresholdG}
                onChange={(e) => setLowStockThresholdG(e.target.value)}
                className="input-field text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
                Notas (temperaturas, proveedor, uso habitual)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej: Boquilla 210°C / Cama 55°C · Ideal decoración"
                className="input-field text-xs"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-3 border-t border-surface-200 dark:border-surface-700/70">
            {initial ? (
              <button
                type="button"
                onClick={handleDelete}
                className="btn-ghost text-xs text-rose-500 hover:bg-rose-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Eliminar
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button type="button" onClick={onClose} className="btn-secondary">
                Cancelar
              </button>
              <button type="submit" className="btn-primary">
                {initial ? 'Guardar cambios' : 'Agregar al inventario'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
