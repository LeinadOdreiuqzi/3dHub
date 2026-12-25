import Dexie, { type Table } from 'dexie';
import type {
  ChecklistItem,
  FilamentSpool,
  ModelFile,
  PrinterProfile,
  PrintLogEntry,
  Project,
  ProjectLink,
  Shortcut,
} from '../types/models';
import { DEFAULT_FILAMENTS, DEFAULT_PRINTERS, DEFAULT_SHORTCUTS } from './seed';

export class ThreeDHubDB extends Dexie {
  projects!: Table<Project, string>;
  projectLinks!: Table<ProjectLink, string>;
  checklistItems!: Table<ChecklistItem, string>;
  printLogs!: Table<PrintLogEntry, string>;
  modelFiles!: Table<ModelFile, string>;
  shortcuts!: Table<Shortcut, string>;
  filaments!: Table<FilamentSpool, string>;
  printers!: Table<PrinterProfile, string>;

  constructor() {
    super('3DHubDatabase');
    this.version(1).stores({
      projects: 'id, status, priority, createdAt, updatedAt, *tags, *materials',
      projectLinks: 'id, projectId, platform, createdAt',
      checklistItems: 'id, projectId, type, completed, createdAt',
      printLogs: 'id, projectId, date, outcome, filamentId, printerId, createdAt',
      modelFiles: 'id, projectId, format, createdAt',
      shortcuts: 'id, category, order, activeInSearch, isFavorite',
      filaments: 'id, material, brand, remainingWeightG',
      printers: 'id, isDefault, name',
    });
  }
}

export const db = new ThreeDHubDB();

let seededPromise: Promise<void> | null = null;

export function ensureSeeded(): Promise<void> {
  if (!seededPromise) {
    seededPromise = (async () => {
      const [shortcutCount, printerCount, filamentCount] = await Promise.all([
        db.shortcuts.count(),
        db.printers.count(),
        db.filaments.count(),
      ]);

      if (shortcutCount === 0) {
        await db.shortcuts.bulkPut(DEFAULT_SHORTCUTS);
      } else {
        // Non-destructive migration: add Creality Cloud / Creality Print shortcuts once for existing users
        const migrationKey = '3dhub-migrated-creality-v1';
        let alreadyMigrated = false;
        try {
          alreadyMigrated = localStorage.getItem(migrationKey) === '1';
        } catch {
          // ignore storage errors
        }
        if (!alreadyMigrated) {
          const crealityDefaults = DEFAULT_SHORTCUTS.filter(
            (s) => s.id === 'portal-crealitycloud' || s.id === 'tool-crealityprint'
          );
          for (const item of crealityDefaults) {
            const exists = await db.shortcuts.get(item.id);
            if (!exists) await db.shortcuts.put(item);
          }
          try {
            localStorage.setItem(migrationKey, '1');
          } catch {
            // ignore storage errors
          }
        }
      }
      if (printerCount === 0) {
        await db.printers.bulkPut(DEFAULT_PRINTERS);
      }
      if (filamentCount === 0) {
        await db.filaments.bulkPut(DEFAULT_FILAMENTS);
      }
    })();
  }
  return seededPromise;
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      const already = await navigator.storage.persisted();
      if (already) return true;
      return await navigator.storage.persist();
    }
  } catch {
    // ignore browser restrictions
  }
  return false;
}

export async function deleteProjectCascade(projectId: string): Promise<void> {
  await db.transaction(
    'rw',
    [db.projects, db.projectLinks, db.checklistItems, db.printLogs, db.modelFiles],
    async () => {
      await Promise.all([
        db.projects.delete(projectId),
        db.projectLinks.where('projectId').equals(projectId).delete(),
        db.checklistItems.where('projectId').equals(projectId).delete(),
        db.printLogs.where('projectId').equals(projectId).delete(),
        db.modelFiles.where('projectId').equals(projectId).delete(),
      ]);
    }
  );
}
