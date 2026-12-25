import { useEffect, useState } from 'react';
import {
  Archive,
  Database,
  Download,
  HardDrive,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import {
  exportFullZipBackup,
  exportJsonBackup,
  importBackupFile,
  type ImportMode,
} from '../../lib/backup';
import { formatBytes } from '../../lib/format';
import { useToast } from '../../hooks/useToast';

interface BackupModalProps {
  onClose: () => void;
}

export function BackupModal({ onClose }: BackupModalProps) {
  const [importMode, setImportMode] = useState<ImportMode>('merge');
  const [busy, setBusy] = useState(false);
  const [storageUsage, setStorageUsage] = useState<{ usage: number; quota: number } | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const { showToast } = useToast();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    if (navigator.storage?.estimate) {
      navigator.storage
        .estimate()
        .then((est) => setStorageUsage({ usage: est.usage || 0, quota: est.quota || 0 }))
        .catch(() => {});
    }
    if (navigator.storage?.persisted) {
      navigator.storage
        .persisted()
        .then(setPersisted)
        .catch(() => {});
    }
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleExportJson = async () => {
    setBusy(true);
    try {
      await exportJsonBackup();
      showToast('Respaldo .json descargado.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al exportar JSON.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleExportZip = async () => {
    setBusy(true);
    try {
      const { fileCount } = await exportFullZipBackup();
      showToast(`Respaldo completo .zip descargado (${fileCount} archivos 3D incluidos).`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al exportar ZIP.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    if (
      importMode === 'replace' &&
      !window.confirm('Esto reemplazará toda tu biblioteca actual por el respaldo. ¿Continuar?')
    ) {
      return;
    }
    setBusy(true);
    try {
      const res = await importBackupFile(file, importMode);
      showToast(
        `Respaldo restaurado: ${res.projects} proyectos${res.files ? ` y ${res.files} archivos 3D` : ''}.`,
        'success'
      );
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al importar respaldo.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="card-surface w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-surface-200 dark:border-surface-700/70">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-brand-500" />
            <h3 className="text-base font-bold text-ink-900 dark:text-ink-50">
              Respaldo y almacenamiento local
            </h3>
          </div>
          <button type="button" onClick={onClose} className="btn-ghost p-1">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Storage health */}
          <div className="rounded-xl border border-surface-200 dark:border-surface-700/70 bg-surface-50 dark:bg-surface-950 p-3.5 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink-700 dark:text-ink-200">
                <HardDrive className="h-3.5 w-3.5 text-brand-500" />
                Uso local en navegador (IndexedDB)
              </span>
              <span className="font-semibold text-ink-900 dark:text-ink-100">
                {storageUsage ? `${formatBytes(storageUsage.usage)} / ${formatBytes(storageUsage.quota)}` : 'Disponible'}
              </span>
            </div>
            {persisted !== null && (
              <div className="flex items-center gap-1.5 text-[11px] text-ink-400">
                <ShieldCheck className={`h-3.5 w-3.5 ${persisted ? 'text-emerald-500' : 'text-amber-500'}`} />
                {persisted
                  ? 'Almacenamiento persistente activado por el navegador.'
                  : 'Recomendación: haz un respaldo periódico si limpias datos del navegador.'}
              </div>
            )}
          </div>

          {/* Export */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-ink-400">
              Exportar copia de seguridad
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={handleExportJson}
                className="btn-secondary justify-start p-3 h-auto flex-col items-start gap-1 text-left"
              >
                <span className="inline-flex items-center gap-1.5 font-semibold text-ink-900 dark:text-ink-50">
                  <Download className="h-4 w-4 text-brand-500" />
                  Respaldo rápido (.json)
                </span>
                <span className="text-[11px] font-normal text-ink-400">
                  Proyectos, enlaces, portadas, BOM, bitácora, atajos y bobinas.
                </span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={handleExportZip}
                className="btn-secondary justify-start p-3 h-auto flex-col items-start gap-1 text-left"
              >
                <span className="inline-flex items-center gap-1.5 font-semibold text-ink-900 dark:text-ink-50">
                  <Archive className="h-4 w-4 text-brand-500" />
                  Respaldo completo (.zip)
                </span>
                <span className="text-[11px] font-normal text-ink-400">
                  Incluye además todos tus archivos .stl, .3mf, .cxprj y .gcode guardados.
                </span>
              </button>
            </div>
          </div>

          {/* Import */}
          <div className="space-y-2.5 pt-2 border-t border-surface-200 dark:border-surface-700/70">
            <h4 className="text-xs font-bold uppercase tracking-wider text-ink-400">
              Importar respaldo (.json o .zip)
            </h4>

            <div className="flex flex-wrap gap-3 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-ink-700 dark:text-ink-200">
                <input
                  type="radio"
                  name="import-mode"
                  checked={importMode === 'merge'}
                  onChange={() => setImportMode('merge')}
                  className="accent-brand-500"
                />
                Fusionar con mis datos actuales
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-ink-700 dark:text-ink-200">
                <input
                  type="radio"
                  name="import-mode"
                  checked={importMode === 'replace'}
                  onChange={() => setImportMode('replace')}
                  className="accent-brand-500"
                />
                Reemplazar toda la biblioteca
              </label>
            </div>

            <label className="btn-primary w-full justify-center py-2.5 cursor-pointer">
              <Upload className="h-4 w-4" />
              {busy ? 'Procesando...' : 'Seleccionar archivo .json o .zip'}
              <input
                type="file"
                accept=".json,.zip,application/json,application/zip"
                disabled={busy}
                className="hidden"
                onChange={(e) => {
                  handleImport(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
