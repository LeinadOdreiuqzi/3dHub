import { lazy, Suspense, useState } from 'react';
import {
  Box,
  Download,
  Eye,
  FileCode2,
  Trash2,
  Upload,
} from 'lucide-react';
import { db } from '../../db/database';
import { triggerFileDownload } from '../../lib/backup';
import { createId, formatBytes, formatDuration } from '../../lib/format';
import { parseGcodeHeader } from '../../lib/gcodeParser';
import { useToast } from '../../hooks/useToast';
import type { ModelDimensions, ModelFile, ModelFileFormat, PrinterProfile } from '../../types/models';

const ModelViewer3D = lazy(() =>
  import('../viewer/ModelViewer3D').then((m) => ({ default: m.ModelViewer3D }))
);

interface ProjectFilesTabProps {
  projectId: string;
  files: ModelFile[];
  printer?: PrinterProfile;
}

const WARN_FILE_BYTES = 50 * 1024 * 1024;

function detectFormat(filename: string): ModelFileFormat | null {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.stl')) return 'stl';
  if (lower.endsWith('.3mf')) return '3mf';
  if (lower.endsWith('.gcode')) return 'gcode';
  return null;
}

export function ProjectFilesTab({ projectId, files, printer }: ProjectFilesTabProps) {
  const [selectedFileId, setSelectedFileId] = useState<string | null>(
    files.find((f) => f.format !== 'gcode')?.id ?? null
  );
  const [dragActive, setDragActive] = useState(false);
  const { showToast } = useToast();

  const selectedFile = files.find((f) => f.id === selectedFileId) ?? null;

  const processFiles = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    let addedCount = 0;
    let firstPreviewableId: string | null = null;

    for (const file of incoming) {
      const format = detectFormat(file.name);
      if (!format) {
        showToast(`Formato no soportado (${file.name}). Usa .stl, .3mf o .gcode.`, 'warning');
        continue;
      }

      if (file.size > WARN_FILE_BYTES) {
        showToast(
          `${file.name} pesa ${formatBytes(file.size)}. Archivos muy grandes pueden ir lentos en móvil.`,
          'warning'
        );
      }

      let gcodeMeta;
      if (format === 'gcode') {
        try {
          const headText = await file.slice(0, 64 * 1024).text();
          const tailText = file.size > 64 * 1024 ? await file.slice(file.size - 32 * 1024).text() : '';
          gcodeMeta = parseGcodeHeader(`${headText}\n${tailText}`);
        } catch {
          // ignore gcode parse failures
        }
      }

      const id = createId();
      const now = new Date().toISOString();
      await db.modelFiles.add({
        id,
        projectId,
        name: file.name,
        format,
        sizeBytes: file.size,
        blob: file,
        gcodeMeta,
        createdAt: now,
      });
      await db.projects.update(projectId, { updatedAt: now });

      if (format !== 'gcode' && !firstPreviewableId) {
        firstPreviewableId = id;
      }
      addedCount++;
    }

    if (addedCount > 0) {
      showToast(
        `${addedCount} ${addedCount === 1 ? 'archivo guardado' : 'archivos guardados'} localmente.`,
        'success'
      );
      if (firstPreviewableId) {
        setSelectedFileId(firstPreviewableId);
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files?.length) {
      processFiles(e.dataTransfer.files);
    }
  };

  const handleDimensionsComputed = async (fileId: string, dims: ModelDimensions) => {
    await db.modelFiles.update(fileId, { dimensions: dims });
  };

  const handleCaptureCover = async (dataUrl: string) => {
    await db.projects.update(projectId, {
      coverDataUrl: dataUrl,
      updatedAt: new Date().toISOString(),
    });
    showToast('Portada del proyecto actualizada desde el visor 3D.', 'success');
  };

  const handleDelete = async (file: ModelFile) => {
    await db.modelFiles.delete(file.id);
    if (selectedFileId === file.id) setSelectedFileId(null);
    showToast(`Archivo "${file.name}" eliminado.`, 'info');
  };

  return (
    <div className="space-y-4">
      {/* Dropzone */}
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-5 text-center transition cursor-pointer ${
          dragActive
            ? 'border-brand-500 bg-brand-500/10'
            : 'border-surface-200 dark:border-surface-700 hover:border-brand-500/60 bg-surface-50/60 dark:bg-surface-950/60'
        }`}
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/15 text-brand-500">
          <Upload className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-semibold text-ink-900 dark:text-ink-100">
            Arrastra tus archivos <span className="text-brand-500">.stl</span>,{' '}
            <span className="text-brand-500">.3mf</span> o <span className="text-brand-500">.gcode</span>
          </p>
          <p className="text-xs text-ink-400 mt-0.5">
            Se guardan localmente en tu navegador (IndexedDB) y se previsualizan sin subir nada a servidores externos.
          </p>
        </div>
        <input
          type="file"
          multiple
          accept=".stl,.3mf,.gcode"
          className="hidden"
          onChange={(e) => {
            if (e.target.files) processFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </label>

      {/* Lazy 3D Viewer */}
      {selectedFile && selectedFile.format !== 'gcode' && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-ink-700 dark:text-ink-200 truncate">
              Visor 3D: {selectedFile.name}
            </span>
            <button
              type="button"
              onClick={() => setSelectedFileId(null)}
              className="text-ink-400 hover:text-ink-200 cursor-pointer"
            >
              Ocultar visor
            </button>
          </div>
          <Suspense
            fallback={
              <div className="h-72 rounded-2xl border border-surface-700 bg-[#121621] flex items-center justify-center text-xs text-ink-300">
                Inicializando motor 3D...
              </div>
            }
          >
            <ModelViewer3D
              file={selectedFile}
              printer={printer}
              onDimensionsComputed={(dims) => handleDimensionsComputed(selectedFile.id, dims)}
              onCaptureCover={handleCaptureCover}
            />
          </Suspense>
        </div>
      )}

      {/* Attached files list */}
      {files.length === 0 ? (
        <p className="text-center text-xs text-ink-400 py-4">
          No hay archivos adjuntos todavía en este proyecto.
        </p>
      ) : (
        <div className="space-y-2">
          {files.map((file) => {
            const isSelected = selectedFile?.id === file.id;
            const is3d = file.format === 'stl' || file.format === '3mf';
            return (
              <div
                key={file.id}
                className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition ${
                  isSelected
                    ? 'border-brand-500 bg-brand-500/[0.06]'
                    : 'border-surface-200 dark:border-surface-700/70 bg-white dark:bg-surface-900'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-100 dark:bg-surface-800 text-brand-500 shrink-0">
                    {is3d ? <Box className="h-4 w-4" /> : <FileCode2 className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-ink-900 dark:text-ink-50 truncate">
                      {file.name}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-400">
                      <span className="uppercase font-semibold text-brand-500">{file.format}</span>
                      <span>{formatBytes(file.sizeBytes)}</span>
                      {file.dimensions && (
                        <span>
                          · {file.dimensions.x}×{file.dimensions.y}×{file.dimensions.z} mm
                        </span>
                      )}
                      {file.gcodeMeta?.slicer && <span>· {file.gcodeMeta.slicer}</span>}
                      {file.gcodeMeta?.estimatedTimeSec && (
                        <span>· {formatDuration(file.gcodeMeta.estimatedTimeSec / 60)}</span>
                      )}
                      {file.gcodeMeta?.filamentGrams && (
                        <span>· {file.gcodeMeta.filamentGrams} g</span>
                      )}
                      {file.gcodeMeta?.layerHeight && (
                        <span>· Capa {file.gcodeMeta.layerHeight}mm</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {is3d && (
                    <button
                      type="button"
                      onClick={() => setSelectedFileId(isSelected ? null : file.id)}
                      className="btn-secondary text-xs py-1 px-2.5"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {isSelected ? 'Cerrando' : 'Ver 3D'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => triggerFileDownload(file.blob, file.name)}
                    className="btn-ghost p-1.5"
                    title="Descargar archivo"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(file)}
                    className="btn-ghost p-1.5 hover:text-rose-400"
                    title="Eliminar archivo"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
