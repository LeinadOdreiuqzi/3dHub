import { useState } from 'react';
import { Check, Plus, Printer, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import { createId } from '../../lib/format';
import { useToast } from '../../hooks/useToast';
import type { PrinterProfile } from '../../types/models';

interface PrinterProfilesProps {
  printers: PrinterProfile[];
}

export function PrinterProfiles({ printers }: PrinterProfilesProps) {
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [bedXMm, setBedXMm] = useState('256');
  const [bedYMm, setBedYMm] = useState('256');
  const [bedZMm, setBedZMm] = useState('256');
  const [nozzleMm, setNozzleMm] = useState('0.4');
  const [wattsAvg, setWattsAvg] = useState('120');
  const { showToast } = useToast();

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    await db.printers.add({
      id: createId(),
      name: cleanName,
      brand: brand.trim() || 'Personalizada',
      bedXMm: Math.max(50, Number(bedXMm) || 220),
      bedYMm: Math.max(50, Number(bedYMm) || 220),
      bedZMm: Math.max(50, Number(bedZMm) || 250),
      nozzleMm: Number(nozzleMm) || 0.4,
      wattsAvg: Number(wattsAvg) || 120,
      isDefault: printers.length === 0,
      createdAt: new Date().toISOString(),
    });
    setName('');
    setBrand('');
    showToast(`Impresora "${cleanName}" guardada.`, 'success');
  };

  const setDefault = async (printerId: string) => {
    await db.transaction('rw', db.printers, async () => {
      for (const p of printers) {
        await db.printers.update(p.id, { isDefault: p.id === printerId });
      }
    });
    showToast('Impresora principal actualizada.', 'success');
  };

  const handleDelete = async (printer: PrinterProfile) => {
    if (!window.confirm(`¿Eliminar el perfil "${printer.name}"?`)) return;
    await db.printers.delete(printer.id);
    showToast('Perfil de impresora eliminado.', 'info');
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleAdd} className="card-surface p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-ink-900 dark:text-ink-50">
            <Printer className="h-4 w-4 text-brand-500" />
            Añadir perfil de impresora 3D
          </div>
          <span className="text-[11px] text-ink-400">
            Se usa para la cama del Visor 3D y el cálculo eléctrico
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5 items-end">
          <div className="lg:col-span-2">
            <label className="block text-[11px] text-ink-400 mb-0.5">Nombre *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Bambu A1 Mini / Ender 3 V3"
              className="input-field text-xs"
              required
            />
          </div>
          <div>
            <label className="block text-[11px] text-ink-400 mb-0.5">Marca</label>
            <input
              type="text"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Bambu / Creality"
              className="input-field text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] text-ink-400 mb-0.5">Cama X (mm)</label>
            <input
              type="number"
              value={bedXMm}
              onChange={(e) => setBedXMm(e.target.value)}
              className="input-field text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] text-ink-400 mb-0.5">Cama Y (mm)</label>
            <input
              type="number"
              value={bedYMm}
              onChange={(e) => setBedYMm(e.target.value)}
              className="input-field text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] text-ink-400 mb-0.5">Alto Z (mm)</label>
            <input
              type="number"
              value={bedZMm}
              onChange={(e) => setBedZMm(e.target.value)}
              className="input-field text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <label className="block text-[11px] text-ink-400 mb-0.5">Nozzle</label>
              <input
                type="number"
                step="0.05"
                value={nozzleMm}
                onChange={(e) => setNozzleMm(e.target.value)}
                className="input-field text-xs px-2"
              />
            </div>
            <div>
              <label className="block text-[11px] text-ink-400 mb-0.5">Watts</label>
              <input
                type="number"
                value={wattsAvg}
                onChange={(e) => setWattsAvg(e.target.value)}
                className="input-field text-xs px-2"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" className="btn-primary text-xs py-1.5">
            <Plus className="h-3.5 w-3.5" />
            Añadir impresora
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {printers.map((printer) => (
          <div
            key={printer.id}
            className={`card-surface p-4 flex items-start justify-between gap-3 ${
              printer.isDefault ? 'border-brand-500/60' : ''
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-ink-900 dark:text-ink-50">
                  {printer.name}
                </h4>
                {printer.isDefault && (
                  <span className="rounded-md bg-brand-500/15 text-brand-500 px-2 py-0.5 text-[10px] font-semibold">
                    Principal
                  </span>
                )}
              </div>
              <p className="text-xs text-ink-400">{printer.brand}</p>
              <div className="flex flex-wrap gap-1.5 pt-1 text-[11px] text-ink-600 dark:text-ink-300">
                <span className="rounded bg-surface-100 dark:bg-surface-800 px-2 py-0.5 font-medium">
                  Volumen: {printer.bedXMm} × {printer.bedYMm} × {printer.bedZMm} mm
                </span>
                <span className="rounded bg-surface-100 dark:bg-surface-800 px-2 py-0.5">
                  Boquilla {printer.nozzleMm} mm
                </span>
                <span className="rounded bg-surface-100 dark:bg-surface-800 px-2 py-0.5">
                  ~{printer.wattsAvg} W
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {!printer.isDefault && (
                <button
                  type="button"
                  onClick={() => setDefault(printer.id)}
                  className="btn-secondary text-[11px] py-1 px-2"
                  title="Marcar como impresora principal"
                >
                  <Check className="h-3 w-3" /> Principal
                </button>
              )}
              <button
                type="button"
                onClick={() => handleDelete(printer)}
                className="p-1.5 text-ink-400 hover:text-rose-400 cursor-pointer"
                title="Eliminar impresora"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
