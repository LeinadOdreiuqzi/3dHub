import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Disc3,
  Layers,
  Minus,
  Palette,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import { db } from '../../db/database';
import {
  FILAMENT_BRANDS,
  FILAMENT_CATALOG,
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
import { FilamentModal } from './FilamentModal';
import { FilamentSwatch } from './FilamentSwatch';

interface FilamentInventoryProps {
  filaments: FilamentSpool[];
}

type FilamentViewMode = 'inventory' | 'catalog';

function getFinishLabel(finish?: FilamentFinish): string {
  return FILAMENT_FINISHES.find((f) => f.id === (finish ?? 'simple'))?.label ?? 'Simple';
}

function getEffectiveSpoolCount(spool: FilamentSpool): number {
  return spool.spoolCount !== undefined ? spool.spoolCount : 1;
}

export function FilamentInventory({ filaments }: FilamentInventoryProps) {
  const [view, setView] = useState<FilamentViewMode>('inventory');
  const [query, setQuery] = useState('');
  const [brandFilter, setBrandFilter] = useState('all');
  const [finishFilter, setFinishFilter] = useState<'all' | FilamentFinish>('all');
  const [materialFilter, setMaterialFilter] = useState<'all' | MaterialType>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSpool, setEditingSpool] = useState<FilamentSpool | null>(null);
  const { showToast } = useToast();

  // Summary metrics (similar to reference layout)
  const totalReferences = filaments.length;
  const totalSpools = filaments.reduce((sum, f) => sum + getEffectiveSpoolCount(f), 0);
  const lowStockCount = filaments.filter(
    (f) => f.remainingWeightG <= f.lowStockThresholdG || getEffectiveSpoolCount(f) === 0
  ).length;
  const totalKg = (
    filaments.reduce((sum, f) => sum + Math.max(0, f.remainingWeightG), 0) / 1000
  ).toFixed(2);

  // Build quick lookup from catalog preset -> existing spool in inventory
  const inventoryByPreset = useMemo(() => {
    const map = new Map<string, FilamentSpool>();
    for (const sp of filaments) {
      if (sp.catalogPresetId) map.set(sp.catalogPresetId, sp);
      const fallbackKey = `${sp.brand.trim().toLowerCase()}::${sp.name.trim().toLowerCase()}`;
      if (!map.has(fallbackKey)) map.set(fallbackKey, sp);
    }
    return map;
  }, [filaments]);

  const findMatchingSpool = (preset: FilamentCatalogPreset): FilamentSpool | undefined => {
    return (
      inventoryByPreset.get(preset.id) ??
      inventoryByPreset.get(`${preset.brand.toLowerCase()}::${preset.name.toLowerCase()}`)
    );
  };

  // All brands available for dropdown depending on active tab
  const availableBrands = useMemo(() => {
    if (view === 'catalog') {
      return FILAMENT_BRANDS.map((b) => b.name);
    }
    const set = new Set<string>();
    filaments.forEach((f) => set.add(f.brand || 'Sin marca'));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [view, filaments]);

  // Filtered & grouped inventory
  const groupedInventory = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = filaments.filter((sp) => {
      const spFinish = sp.finish ?? 'simple';
      if (brandFilter !== 'all' && (sp.brand || 'Sin marca') !== brandFilter) return false;
      if (finishFilter !== 'all' && spFinish !== finishFilter) return false;
      if (materialFilter !== 'all' && sp.material !== materialFilter) return false;
      if (q) {
        const hay = `${sp.name} ${sp.brand} ${sp.material} ${getFinishLabel(spFinish)} ${sp.notes ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const groups = new Map<string, FilamentSpool[]>();
    for (const sp of filtered) {
      const key = sp.brand?.trim() || 'Sin marca';
      const arr = groups.get(key) ?? [];
      arr.push(sp);
      groups.set(key, arr);
    }
    return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [filaments, query, brandFilter, finishFilter, materialFilter]);

  // Filtered & grouped official catalog
  const groupedCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = FILAMENT_CATALOG.filter((item) => {
      if (brandFilter !== 'all' && item.brand !== brandFilter) return false;
      if (finishFilter !== 'all' && item.finish !== finishFilter) return false;
      if (materialFilter !== 'all' && item.material !== materialFilter) return false;
      if (q) {
        const hay = `${item.name} ${item.brand} ${item.material} ${getFinishLabel(item.finish)} ${item.line ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const groups = new Map<string, FilamentCatalogPreset[]>();
    for (const item of filtered) {
      const arr = groups.get(item.brand) ?? [];
      arr.push(item);
      groups.set(item.brand, arr);
    }
    return Array.from(groups.entries());
  }, [query, brandFilter, finishFilter, materialFilter]);

  const handleAddFromCatalog = async (preset: FilamentCatalogPreset) => {
    const existing = findMatchingSpool(preset);
    const now = new Date().toISOString();

    if (existing) {
      const nextCount = getEffectiveSpoolCount(existing) + 1;
      const nextWeight = existing.remainingWeightG + (existing.initialWeightG || 1000);
      await db.filaments.update(existing.id, {
        spoolCount: nextCount,
        remainingWeightG: nextWeight,
        updatedAt: now,
      });
      showToast(
        `+1 bobina sumada a ${preset.brand} · ${preset.name} (${nextCount} bobinas).`,
        'success'
      );
      return;
    }

    await db.filaments.add({
      id: createId(),
      name: preset.name,
      brand: preset.brand,
      material: preset.material,
      finish: preset.finish,
      colorHex: preset.colorHex,
      secondaryColorHex: preset.secondaryColorHex,
      diameterMm: 1.75,
      pricePerKg: 20,
      spoolCount: 1,
      initialWeightG: 1000,
      remainingWeightG: 1000,
      lowStockThresholdG: 150,
      catalogPresetId: preset.id,
      notes: preset.line ? `Línea ${preset.line}` : undefined,
      createdAt: now,
      updatedAt: now,
    });
    showToast(`${preset.brand} · ${preset.name} añadido a tu inventario.`, 'success');
  };

  const handleQuickSpoolDelta = async (
    e: React.MouseEvent,
    spool: FilamentSpool,
    delta: number
  ) => {
    e.stopPropagation();
    const current = getEffectiveSpoolCount(spool);
    const nextCount = Math.max(0, current + delta);
    const perSpool = spool.initialWeightG || 1000;
    const nextWeight = Math.max(0, spool.remainingWeightG + delta * perSpool);
    await db.filaments.update(spool.id, {
      spoolCount: nextCount,
      remainingWeightG: nextWeight,
      updatedAt: new Date().toISOString(),
    });
  };

  const switchView = (next: FilamentViewMode) => {
    setView(next);
    setBrandFilter('all');
  };

  return (
    <div className="space-y-5">
      {/* Header panel inspired by clean studio swatch catalog */}
      <div className="card-surface p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Disc3 className="h-5 w-5 text-brand-500" />
              <h3 className="text-xl font-extrabold tracking-tight text-ink-900 dark:text-ink-50">
                Filamentos
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-ink-500 dark:text-ink-300">
              <strong className="text-ink-800 dark:text-ink-100">{totalReferences}</strong>{' '}
              {totalReferences === 1 ? 'referencia' : 'referencias'} ·{' '}
              <strong className="text-ink-800 dark:text-ink-100">{totalSpools}</strong>{' '}
              {totalSpools === 1 ? 'bobina registrada' : 'bobinas registradas'} ·{' '}
              <strong className="text-ink-800 dark:text-ink-100">{totalKg} kg</strong> en stock
              {lowStockCount > 0 && (
                <span className="ml-1.5 inline-flex items-center gap-1 text-amber-500 font-semibold">
                  · <AlertTriangle className="h-3.5 w-3.5" /> {lowStockCount} en stock bajo
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingSpool(null);
                setModalOpen(true);
              }}
              className="btn-primary text-xs py-2"
            >
              <Plus className="h-4 w-4" />
              Nuevo filamento
            </button>
          </div>
        </div>

        <p className="text-xs text-ink-400 leading-relaxed">
          Los tonos son orientativos. El catálogo muestra los acabados <strong>Silk</strong> y{' '}
          <strong>Metalizado</strong> con efecto metálico y los <strong>Bicolor / Dual</strong>{' '}
          divididos. Tocá una muestra de tu inventario para ajustar el color, el acabado, el peso o
          la cantidad de bobinas.
        </p>

        {/* Sub-tabs: My Inventory vs Official Brand Catalog */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="inline-flex rounded-xl border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-950 p-1">
            <button
              type="button"
              onClick={() => switchView('inventory')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                view === 'inventory'
                  ? 'bg-brand-500 text-white shadow-2xs'
                  : 'text-ink-500 dark:text-ink-300 hover:text-ink-900 dark:hover:text-ink-100'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Mi inventario ({totalReferences})
            </button>
            <button
              type="button"
              onClick={() => switchView('catalog')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                view === 'catalog'
                  ? 'bg-brand-500 text-white shadow-2xs'
                  : 'text-ink-500 dark:text-ink-300 hover:text-ink-900 dark:hover:text-ink-100'
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
              Catálogo de marcas ({FILAMENT_BRANDS.length} marcas · {FILAMENT_CATALOG.length})
            </button>
          </div>
        </div>

        {/* Filter bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 pt-1">
          <div className="relative sm:col-span-2 lg:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar color o marca..."
              className="input-field pl-10 py-2 text-xs sm:text-sm"
            />
          </div>

          <select
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            className="input-field lg:col-span-3 py-2 text-xs sm:text-sm"
            aria-label="Filtrar por marca"
          >
            <option value="all">Todas las marcas</option>
            {availableBrands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <select
            value={finishFilter}
            onChange={(e) => setFinishFilter(e.target.value as 'all' | FilamentFinish)}
            className="input-field lg:col-span-2 py-2 text-xs sm:text-sm"
            aria-label="Filtrar por acabado"
          >
            <option value="all">Todos los acabados</option>
            {FILAMENT_FINISHES.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>

          <select
            value={materialFilter}
            onChange={(e) => setMaterialFilter(e.target.value as 'all' | MaterialType)}
            className="input-field lg:col-span-2 py-2 text-xs sm:text-sm"
            aria-label="Filtrar por material"
          >
            <option value="all">Todos los materiales</option>
            {MATERIALS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        {/* Quick brand chips in Catalog mode */}
        {view === 'catalog' && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setBrandFilter('all')}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                brandFilter === 'all'
                  ? 'border-brand-500 bg-brand-500/15 text-brand-600 dark:text-brand-300'
                  : 'border-surface-200 dark:border-surface-700 text-ink-500 dark:text-ink-300 hover:border-brand-500/40'
              }`}
            >
              Todas ({FILAMENT_CATALOG.length})
            </button>
            {FILAMENT_BRANDS.map((b) => {
              const count = FILAMENT_CATALOG.filter((c) => c.brand === b.name).length;
              const active = brandFilter === b.name;
              return (
                <button
                  key={b.name}
                  type="button"
                  onClick={() => setBrandFilter(active ? 'all' : b.name)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                    active
                      ? 'border-brand-500 bg-brand-500/15 text-brand-600 dark:text-brand-300'
                      : 'border-surface-200 dark:border-surface-700 text-ink-500 dark:text-ink-300 hover:border-brand-500/40'
                  }`}
                >
                  {b.name} <span className="opacity-60">({count})</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ===================== VIEW 1: MY INVENTORY (GROUPED BY BRAND) ===================== */}
      {view === 'inventory' && (
        <div className="space-y-6">
          {filaments.length <= 1 && (
            <div className="rounded-2xl border border-brand-500/30 bg-brand-500/[0.07] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-ink-700 dark:text-ink-200">
                <Sparkles className="h-4 w-4 text-brand-500 shrink-0 mt-0.5" />
                <span>
                  ¿Querés cargar rápido tus bobinas de <strong>Printalot, Filanova, GST3D, Grilon3, Elegoo, Makerton, FilAr, Creality o Bambu Lab</strong>? Abrí el <strong>Catálogo de marcas</strong> y sumalas en 1 clic.
                </span>
              </div>
              <button
                type="button"
                onClick={() => switchView('catalog')}
                className="btn-primary text-xs py-1.5 shrink-0"
              >
                <Palette className="h-3.5 w-3.5" />
                Explorar catálogo
              </button>
            </div>
          )}

          {groupedInventory.length === 0 ? (
            <div className="card-surface p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-ink-700 dark:text-ink-200">
                No se encontraron filamentos con los filtros actuales.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => switchView('catalog')}
                  className="btn-primary text-xs"
                >
                  <Palette className="h-3.5 w-3.5" />
                  Agregar desde el Catálogo de marcas
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setBrandFilter('all');
                    setFinishFilter('all');
                    setMaterialFilter('all');
                  }}
                  className="btn-secondary text-xs"
                >
                  Limpiar filtros
                </button>
              </div>
            </div>
          ) : (
            groupedInventory.map(([brandName, brandSpools]) => {
              const brandTotalSpools = brandSpools.reduce(
                (acc, s) => acc + getEffectiveSpoolCount(s),
                0
              );
              return (
                <section key={brandName} className="space-y-3">
                  <div className="flex items-baseline justify-between gap-2 px-1">
                    <h4 className="text-lg font-bold tracking-tight text-ink-900 dark:text-ink-50">
                      {brandName}
                    </h4>
                    <span className="text-xs text-ink-400">
                      {brandSpools.length}{' '}
                      {brandSpools.length === 1 ? 'color' : 'colores'} · {brandTotalSpools}{' '}
                      {brandTotalSpools === 1 ? 'bobina' : 'bobinas'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {brandSpools.map((spool) => {
                      const count = getEffectiveSpoolCount(spool);
                      const finish = spool.finish ?? 'simple';
                      const maxCapacity = Math.max(
                        1,
                        (spool.initialWeightG || 1000) * Math.max(1, count)
                      );
                      const pct = Math.min(
                        100,
                        Math.round((spool.remainingWeightG / maxCapacity) * 100)
                      );
                      const isLow =
                        spool.remainingWeightG <= spool.lowStockThresholdG || count === 0;

                      return (
                        <div
                          key={spool.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => {
                            setEditingSpool(spool);
                            setModalOpen(true);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setEditingSpool(spool);
                              setModalOpen(true);
                            }
                          }}
                          className="card-surface p-4 hover:border-brand-500/60 hover:shadow-md transition cursor-pointer flex flex-col justify-between gap-3 group"
                        >
                          <div className="flex items-center gap-3.5">
                            <FilamentSwatch
                              colorHex={spool.colorHex}
                              secondaryColorHex={spool.secondaryColorHex}
                              finish={finish}
                              size="lg"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-bold text-ink-900 dark:text-ink-50 group-hover:text-brand-500 transition truncate">
                                  {spool.name}
                                </span>
                                <span className="rounded bg-surface-100 dark:bg-surface-800 px-1.5 py-0.5 text-[10px] font-semibold text-ink-500 dark:text-ink-300 shrink-0">
                                  {spool.material}
                                </span>
                              </div>
                              <div className="text-xs text-ink-500 dark:text-ink-400 mt-0.5 flex flex-wrap items-center gap-1.5">
                                <span>{getFinishLabel(finish)}</span>
                                <span>·</span>
                                <span className="font-semibold text-ink-700 dark:text-ink-200">
                                  {count} {count === 1 ? 'bobina' : 'bobinas'}
                                </span>
                                <span>·</span>
                                <span>${spool.pricePerKg}/kg</span>
                              </div>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-ink-500 dark:text-ink-300 font-medium">
                                {spool.remainingWeightG} g restantes
                              </span>
                              <div className="flex items-center gap-1.5">
                                {isLow && (
                                  <span className="inline-flex items-center gap-1 text-amber-500 font-semibold">
                                    <AlertTriangle className="h-3 w-3" /> Bajo
                                  </span>
                                )}
                                <div className="inline-flex items-center gap-1 ml-1">
                                  <button
                                    type="button"
                                    onClick={(e) => handleQuickSpoolDelta(e, spool, -1)}
                                    className="rounded-md border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-950 p-1 text-ink-500 hover:text-brand-500 hover:border-brand-500/50 cursor-pointer"
                                    title="Restar 1 bobina"
                                  >
                                    <Minus className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => handleQuickSpoolDelta(e, spool, 1)}
                                    className="rounded-md border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-950 p-1 text-ink-500 hover:text-brand-500 hover:border-brand-500/50 cursor-pointer"
                                    title="Sumar 1 bobina"
                                  >
                                    <Plus className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                            </div>

                            <div className="h-1.5 rounded-full bg-surface-100 dark:bg-surface-800 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  isLow ? 'bg-amber-500' : 'bg-brand-500'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })
          )}
        </div>
      )}

      {/* ===================== VIEW 2: OFFICIAL BRAND COLOR CATALOG ===================== */}
      {view === 'catalog' && (
        <div className="space-y-6">
          {groupedCatalog.length === 0 ? (
            <div className="card-surface p-10 text-center text-sm text-ink-400">
              No hay colores en el catálogo que coincidan con ese filtro.
            </div>
          ) : (
            groupedCatalog.map(([brandName, presets]) => {
              const meta = FILAMENT_BRANDS.find((b) => b.name === brandName);
              return (
                <section key={brandName} className="space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
                    <div className="flex items-baseline gap-2.5">
                      <h4 className="text-lg font-bold tracking-tight text-ink-900 dark:text-ink-50">
                        {brandName}
                      </h4>
                      {meta && (
                        <span className="rounded-full bg-surface-100 dark:bg-surface-800 px-2 py-0.5 text-[11px] font-medium text-ink-500 dark:text-ink-300">
                          {meta.origin}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-ink-400">
                      {meta?.summary} · {presets.length} tonos
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                    {presets.map((preset) => {
                      const inStock = findMatchingSpool(preset);
                      const stockCount = inStock ? getEffectiveSpoolCount(inStock) : 0;

                      return (
                        <div
                          key={preset.id}
                          className={`card-surface p-3.5 flex items-center justify-between gap-3 transition ${
                            inStock
                              ? 'border-emerald-500/40 bg-emerald-500/[0.03]'
                              : 'hover:border-brand-500/45'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <FilamentSwatch
                              colorHex={preset.colorHex}
                              secondaryColorHex={preset.secondaryColorHex}
                              finish={preset.finish}
                              size="md"
                            />
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-ink-900 dark:text-ink-50 truncate">
                                {preset.name}
                              </div>
                              <div className="text-xs text-ink-400 flex items-center gap-1.5 flex-wrap">
                                <span>{getFinishLabel(preset.finish)}</span>
                                <span>·</span>
                                <span>{preset.material}</span>
                                {preset.line && (
                                  <>
                                    <span>·</span>
                                    <span className="text-ink-500 dark:text-ink-300">
                                      {preset.line}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {inStock ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingSpool(inStock);
                                    setModalOpen(true);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-2 py-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/20 transition cursor-pointer"
                                  title="Editar esta referencia en tu inventario"
                                >
                                  <Check className="h-3 w-3" />
                                  {stockCount} bob.
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleAddFromCatalog(preset)}
                                  className="btn-secondary text-[11px] py-1 px-2"
                                  title="Sumar 1 bobina más a tu inventario"
                                >
                                  +1
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleAddFromCatalog(preset)}
                                className="btn-secondary text-xs py-1.5 px-2.5 hover:border-brand-500 hover:text-brand-500"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                Agregar
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })
          )}
        </div>
      )}

      {modalOpen && (
        <FilamentModal
          initial={editingSpool}
          onClose={() => {
            setModalOpen(false);
            setEditingSpool(null);
          }}
        />
      )}
    </div>
  );
}
