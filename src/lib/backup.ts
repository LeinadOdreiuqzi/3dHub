import JSZip from 'jszip';
import { db } from '../db/database';
import type {
  ChecklistItem,
  FilamentSpool,
  ModelFile,
  ModelFileFormat,
  PrinterProfile,
  PrintLogEntry,
  Project,
  ProjectLink,
  Shortcut,
} from '../types/models';

export interface BackupPayload {
  schemaVersion: 1;
  app: '3DHub';
  exportedAt: string;
  projects: Project[];
  projectLinks: ProjectLink[];
  checklistItems: ChecklistItem[];
  printLogs: PrintLogEntry[];
  shortcuts: Shortcut[];
  filaments: FilamentSpool[];
  printers: PrinterProfile[];
  modelFilesMeta?: Array<Omit<ModelFile, 'blob'> & { zipEntryPath: string }>;
}

export type ImportMode = 'merge' | 'replace';

export async function collectBackupPayload(): Promise<BackupPayload> {
  const [projects, projectLinks, checklistItems, printLogs, shortcuts, filaments, printers] =
    await Promise.all([
      db.projects.toArray(),
      db.projectLinks.toArray(),
      db.checklistItems.toArray(),
      db.printLogs.toArray(),
      db.shortcuts.toArray(),
      db.filaments.toArray(),
      db.printers.toArray(),
    ]);

  return {
    schemaVersion: 1,
    app: '3DHub',
    exportedAt: new Date().toISOString(),
    projects,
    projectLinks,
    checklistItems,
    printLogs,
    shortcuts,
    filaments,
    printers,
  };
}

export function triggerFileDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportJsonBackup(): Promise<void> {
  const payload = await collectBackupPayload();
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerFileDownload(blob, `3dhub-backup-${dateStamp}.json`);
}

export async function exportFullZipBackup(): Promise<{ fileCount: number }> {
  const payload = await collectBackupPayload();
  const modelFiles = await db.modelFiles.toArray();
  const zip = new JSZip();

  const filesMeta: Array<Omit<ModelFile, 'blob'> & { zipEntryPath: string }> = [];
  for (const mf of modelFiles) {
    const safeName = mf.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const entryPath = `files/${mf.id}-${safeName}`;
    zip.file(entryPath, mf.blob);
    filesMeta.push({
      id: mf.id,
      projectId: mf.projectId,
      name: mf.name,
      format: mf.format,
      sizeBytes: mf.sizeBytes,
      dimensions: mf.dimensions,
      gcodeMeta: mf.gcodeMeta,
      createdAt: mf.createdAt,
      zipEntryPath: entryPath,
    });
  }

  payload.modelFilesMeta = filesMeta;
  zip.file('data.json', JSON.stringify(payload, null, 2));

  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerFileDownload(zipBlob, `3dhub-full-backup-${dateStamp}.zip`);
  return { fileCount: modelFiles.length };
}

function validateBackupPayload(raw: unknown): BackupPayload {
  if (!raw || typeof raw !== 'object') {
    throw new Error('El archivo no contiene un JSON válido.');
  }
  const obj = raw as Partial<BackupPayload>;
  if (obj.app !== '3DHub' || !Array.isArray(obj.projects)) {
    throw new Error('Este archivo no parece ser un respaldo válido de 3DHub.');
  }
  return {
    schemaVersion: 1,
    app: '3DHub',
    exportedAt: obj.exportedAt || new Date().toISOString(),
    projects: obj.projects || [],
    projectLinks: obj.projectLinks || [],
    checklistItems: obj.checklistItems || [],
    printLogs: obj.printLogs || [],
    shortcuts: obj.shortcuts || [],
    filaments: obj.filaments || [],
    printers: obj.printers || [],
    modelFilesMeta: obj.modelFilesMeta,
  };
}

export async function importBackupFile(
  file: File,
  mode: ImportMode
): Promise<{ projects: number; files: number }> {
  const isZip = file.name.toLowerCase().endsWith('.zip') || file.type === 'application/zip';

  let payload: BackupPayload;
  const restoredFiles: ModelFile[] = [];

  if (isZip) {
    const zip = await JSZip.loadAsync(file);
    const dataEntry = zip.file('data.json');
    if (!dataEntry) {
      throw new Error('El archivo ZIP no contiene data.json de 3DHub.');
    }
    const jsonText = await dataEntry.async('text');
    payload = validateBackupPayload(JSON.parse(jsonText));

    if (payload.modelFilesMeta && payload.modelFilesMeta.length > 0) {
      for (const meta of payload.modelFilesMeta) {
        const entry = zip.file(meta.zipEntryPath);
        if (!entry) continue;
        const blob = await entry.async('blob');
        restoredFiles.push({
          id: meta.id,
          projectId: meta.projectId,
          name: meta.name,
          format: (meta.format || 'stl') as ModelFileFormat,
          sizeBytes: meta.sizeBytes || blob.size,
          blob,
          dimensions: meta.dimensions,
          gcodeMeta: meta.gcodeMeta,
          createdAt: meta.createdAt,
        });
      }
    }
  } else {
    const text = await file.text();
    payload = validateBackupPayload(JSON.parse(text));
  }

  await db.transaction(
    'rw',
    [
      db.projects,
      db.projectLinks,
      db.checklistItems,
      db.printLogs,
      db.modelFiles,
      db.shortcuts,
      db.filaments,
      db.printers,
    ],
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          db.projects.clear(),
          db.projectLinks.clear(),
          db.checklistItems.clear(),
          db.printLogs.clear(),
          db.shortcuts.clear(),
          db.filaments.clear(),
          db.printers.clear(),
          ...(isZip ? [db.modelFiles.clear()] : []),
        ]);
      }

      if (payload.projects.length) await db.projects.bulkPut(payload.projects);
      if (payload.projectLinks.length) await db.projectLinks.bulkPut(payload.projectLinks);
      if (payload.checklistItems.length) await db.checklistItems.bulkPut(payload.checklistItems);
      if (payload.printLogs.length) await db.printLogs.bulkPut(payload.printLogs);
      if (payload.shortcuts.length) await db.shortcuts.bulkPut(payload.shortcuts);
      if (payload.filaments.length) await db.filaments.bulkPut(payload.filaments);
      if (payload.printers.length) await db.printers.bulkPut(payload.printers);
      if (restoredFiles.length) await db.modelFiles.bulkPut(restoredFiles);
    }
  );

  return {
    projects: payload.projects.length,
    files: restoredFiles.length,
  };
}
