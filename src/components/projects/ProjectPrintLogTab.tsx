import { useState } from 'react';
import { CheckCircle2, Clock, Flame, Plus, Trash2, XCircle, AlertTriangle } from 'lucide-react';
import { db } from '../../db/database';
import { createId, formatDuration, formatShortDate } from '../../lib/format';
import { useToast } from '../../hooks/useToast';
import {
  MATERIALS,
  type FilamentSpool,
  type MaterialType,
  type PrinterProfile,
  type PrintLogEntry,
  type PrintOutcome,
} from '../../types/models';
import { FilamentSwatch } from '../workshop/FilamentSwatch';

interface ProjectPrintLogTabProps {
  projectId: string;
  logs: PrintLogEntry[];
  filaments: FilamentSpool[];
  printers: PrinterProfile[];
}

export function ProjectPrintLogTab({
  projectId,
  logs,
  filaments,
  printers,
}: ProjectPrintLogTabProps) {
  const [outcome, setOutcome] = useState<PrintOutcome>('exito');
  const [material, setMaterial] = useState<MaterialType>('PLA');
  const [filamentId, setFilamentId] = useState('');
  const [printerId, setPrinterId] = useState(printers.find((p) => p.isDefault)?.id ?? '');
  const [nozzleMm, setNozzleMm] = useState('0.4');
  const [layerHeightMm, setLayerHeightMm] = useState('0.2');
  const [infillPct, setInfillPct] = useState('15');
  const [supports, setSupports] = useState(false);
  const [actualMinutes, setActualMinutes] = useState('');
  const [gramsUsed, setGramsUsed] = useState('');
  const [deductSpool, setDeductSpool] = useState(true);
  const [notes, setNotes] = useState('');
  const { showToast } = useToast();

  const handleSelectFilament = (id: string) => {
    setFilamentId(id);
    const spool = filaments.find((f) => f.id === id);
    if (spool) setMaterial(spool.material);
  };

  const handleAddLog = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const gramsNum = gramsUsed.trim() ? Number(gramsUsed) : undefined;
    const spool = filaments.find((f) => f.id === filamentId);

    await db.transaction('rw', [db.printLogs, db.projects, db.filaments], async () => {
      await db.printLogs.add({
        id: createId(),
        projectId,
        date: now,
        outcome,
        material,
        filamentId: spool?.id,
        filamentColor: spool?.colorHex,
        printerId: printerId || undefined,
        nozzleMm: nozzleMm ? Number(nozzleMm) : undefined,
        layerHeightMm: layerHeightMm ? Number(layerHeightMm) : undefined,
        infillPct: infillPct ? Number(infillPct) : undefined,
        supports,
        actualMinutes: actualMinutes ? Number(actualMinutes) : undefined,
        gramsUsed: gramsNum,
        notes: notes.trim(),
        createdAt: now,
      });

      await db.projects.update(projectId, { updatedAt: now });

      if (deductSpool && spool && gramsNum && gramsNum > 0) {
        const nextRemaining = Math.max(0, Number((spool.remainingWeightG - gramsNum).toFixed(1)));
        await db.filaments.update(spool.id, {
          remainingWeightG: nextRemaining,
          updatedAt: now,
        });
      }
    });

    setNotes('');
    setActualMinutes('');
    setGramsUsed('');
    showToast(
      deductSpool && spool && gramsNum
        ? `Impresión registrada y -${gramsNum}g descontados de ${spool.name}.`
        : 'Registro añadido a la bitácora.',
      'success'
    );
  };

  const handleDelete = async (id: string) => {
    await db.printLogs.delete(id);
  };

  const sortedLogs = [...logs].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleAddLog}
        className="rounded-xl border border-surface-200 dark:border-surface-700/80 bg-surface-50/70 dark:bg-surface-950/60 p-3.5 space-y-3"
      >
        <div className="text-xs font-bold text-ink-700 dark:text-ink-200 flex items-center gap-1.5">
          <Flame className="h-3.5 w-3.5 text-brand-500" />
          Registrar impresión en bitácora
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <label className="block text-[11px] text-ink-400 mb-0.5">Resultado</label>
            <select
              value={outcome}
              onChange={(e) => setOutcome(e.target.value as PrintOutcome)}
              className="input-field text-xs py-1.5"
            >
              <option value="exito">Éxito</option>
              <option value="parcial">Parcial / con detalles</option>
              <option value="fallo">Falló</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-ink-400 mb-0.5">Bobina de filamento</label>
            <select
              value={filamentId}
              onChange={(e) => handleSelectFilament(e.target.value)}
              className="input-field text-xs py-1.5"
            >
              <option value="">Manual (sin vincular)</option>
              {filaments.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.remainingWeightG}g)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-ink-400 mb-0.5">Material</label>
            <select
              value={material}
              onChange={(e) => setMaterial(e.target.value as MaterialType)}
              className="input-field text-xs py-1.5"
            >
              {MATERIALS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <div>
            <label className="block text-[11px] text-ink-400 mb-0.5">Boquilla (mm)</label>
            <input
              type="number"
              step="0.05"
              value={nozzleMm}
              onChange={(e) => setNozzleMm(e.target.value)}
              className="input-field text-xs py-1.5"
            />
          </div>
          <div>
            <label className="block text-[11px] text-ink-400 mb-0.5">Capa (mm)</label>
            <input
              type="number"
              step="0.02"
              value={layerHeightMm}
              onChange={(e) => setLayerHeightMm(e.target.value)}
              className="input-field text-xs py-1.5"
            />
          </div>
          <div>
            <label className="block text-[11px] text-ink-400 mb-0.5">Relleno (%)</label>
            <input
              type="number"
              min={0}
              max={100}
              value={infillPct}
              onChange={(e) => setInfillPct(e.target.value)}
              className="input-field text-xs py-1.5"
            />
          </div>
          <div>
            <label className="block text-[11px] text-ink-400 mb-0.5">Tiempo (min)</label>
            <input
              type="number"
              min={1}
              value={actualMinutes}
              onChange={(e) => setActualMinutes(e.target.value)}
              placeholder="Ej: 135"
              className="input-field text-xs py-1.5"
            />
          </div>
          <div>
            <label className="block text-[11px] text-ink-400 mb-0.5">Gramos (g)</label>
            <input
              type="number"
              min={0}
              step="0.5"
              value={gramsUsed}
              onChange={(e) => setGramsUsed(e.target.value)}
              placeholder="Ej: 42"
              className="input-field text-xs py-1.5"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <select
              value={printerId}
              onChange={(e) => setPrinterId(e.target.value)}
              className="input-field text-xs py-1 w-44"
            >
              <option value="">Impresora (opcional)</option>
              {printers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-1.5 text-ink-600 dark:text-ink-300 cursor-pointer">
              <input
                type="checkbox"
                checked={supports}
                onChange={(e) => setSupports(e.target.checked)}
                className="accent-brand-500"
              />
              Con soportes
            </label>
            {filamentId && (
              <label className="inline-flex items-center gap-1.5 text-ink-600 dark:text-ink-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={deductSpool}
                  onChange={(e) => setDeductSpool(e.target.checked)}
                  className="accent-brand-500"
                />
                Descontar gramos de bobina
              </label>
            )}
          </div>
        </div>

        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="¿Qué funcionó o qué cambiarías la próxima vez? (brim, temperatura cama, orientación, tolerancias...)"
          className="input-field text-xs resize-y"
        />

        <div className="flex justify-end">
          <button type="submit" className="btn-primary text-xs py-1.5">
            <Plus className="h-3.5 w-3.5" />
            Guardar registro
          </button>
        </div>
      </form>

      {sortedLogs.length === 0 ? (
        <p className="text-center text-xs text-ink-400 py-6">
          Sin registros todavía. Anota tus parámetros y resultados para no repetir errores cuando vuelvas a imprimir esta pieza.
        </p>
      ) : (
        <div className="space-y-2.5">
          {sortedLogs.map((entry) => {
            const printer = printers.find((p) => p.id === entry.printerId);
            const spool = filaments.find((f) => f.id === entry.filamentId);
            const OutcomeIcon =
              entry.outcome === 'exito'
                ? CheckCircle2
                : entry.outcome === 'fallo'
                  ? XCircle
                  : AlertTriangle;
            const outcomeClass =
              entry.outcome === 'exito'
                ? 'text-emerald-500 bg-emerald-500/10 border-emerald-500/25'
                : entry.outcome === 'fallo'
                  ? 'text-rose-500 bg-rose-500/10 border-rose-500/25'
                  : 'text-amber-500 bg-amber-500/10 border-amber-500/25';

            return (
              <div
                key={entry.id}
                className="rounded-xl border border-surface-200 dark:border-surface-700/70 bg-white dark:bg-surface-900 p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold capitalize ${outcomeClass}`}
                    >
                      <OutcomeIcon className="h-3 w-3" />
                      {entry.outcome === 'exito' ? 'Éxito' : entry.outcome === 'fallo' ? 'Falló' : 'Parcial'}
                    </span>
                    <span className="text-xs font-medium text-ink-500 dark:text-ink-300">
                      {formatShortDate(entry.date)}
                    </span>
                    {spool && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-ink-600 dark:text-ink-300">
                        <FilamentSwatch
                          colorHex={spool.colorHex}
                          secondaryColorHex={spool.secondaryColorHex}
                          finish={spool.finish}
                          size="sm"
                          className="h-3.5 w-3.5"
                        />
                        {spool.brand} · {spool.name}
                      </span>
                    )}
                    {printer && (
                      <span className="text-[11px] text-ink-400">· {printer.name}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(entry.id)}
                    className="p-1 text-ink-400 hover:text-rose-400 cursor-pointer"
                    title="Eliminar registro"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px] text-ink-500 dark:text-ink-300">
                  <span className="rounded bg-surface-100 dark:bg-surface-800 px-2 py-0.5 font-semibold">
                    {entry.material}
                  </span>
                  {entry.nozzleMm && (
                    <span className="rounded bg-surface-100 dark:bg-surface-800 px-2 py-0.5">
                      Boquilla {entry.nozzleMm}mm
                    </span>
                  )}
                  {entry.layerHeightMm && (
                    <span className="rounded bg-surface-100 dark:bg-surface-800 px-2 py-0.5">
                      Capa {entry.layerHeightMm}mm
                    </span>
                  )}
                  {entry.infillPct !== undefined && (
                    <span className="rounded bg-surface-100 dark:bg-surface-800 px-2 py-0.5">
                      Relleno {entry.infillPct}%
                    </span>
                  )}
                  <span className="rounded bg-surface-100 dark:bg-surface-800 px-2 py-0.5">
                    {entry.supports ? 'Con soportes' : 'Sin soportes'}
                  </span>
                  {entry.actualMinutes && (
                    <span className="inline-flex items-center gap-1 rounded bg-surface-100 dark:bg-surface-800 px-2 py-0.5">
                      <Clock className="h-3 w-3" /> {formatDuration(entry.actualMinutes)}
                    </span>
                  )}
                  {entry.gramsUsed && (
                    <span className="rounded bg-brand-500/10 text-brand-600 dark:text-brand-300 px-2 py-0.5 font-medium">
                      {entry.gramsUsed} g
                    </span>
                  )}
                </div>

                {entry.notes && (
                  <p className="text-xs text-ink-700 dark:text-ink-200 whitespace-pre-wrap leading-relaxed">
                    {entry.notes}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
