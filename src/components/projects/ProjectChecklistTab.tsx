import { useState } from 'react';
import { Box, Check, ClipboardList, Plus, Trash2, Wrench } from 'lucide-react';
import { db } from '../../db/database';
import { createId } from '../../lib/format';
import type { ChecklistItem, ChecklistItemType } from '../../types/models';

interface ProjectChecklistTabProps {
  projectId: string;
  items: ChecklistItem[];
}

const TYPE_META: Record<
  ChecklistItemType,
  { label: string; badgeClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  pieza_3d: {
    label: 'Pieza 3D',
    badgeClass: 'bg-brand-500/15 text-brand-600 dark:text-brand-300 border-brand-500/25',
    icon: Box,
  },
  hardware: {
    label: 'Hardware / Insumo',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/25',
    icon: Wrench,
  },
  tarea: {
    label: 'Tarea',
    badgeClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/25',
    icon: ClipboardList,
  },
};

export function ProjectChecklistTab({ projectId, items }: ProjectChecklistTabProps) {
  const [text, setText] = useState('');
  const [type, setType] = useState<ChecklistItemType>('pieza_3d');
  const [quantity, setQuantity] = useState(1);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean) return;
    const now = new Date().toISOString();
    await db.checklistItems.add({
      id: createId(),
      projectId,
      text: clean,
      type,
      quantity: Math.max(1, Number(quantity) || 1),
      completed: false,
      createdAt: now,
    });
    await db.projects.update(projectId, { updatedAt: now });
    setText('');
    setQuantity(1);
  };

  const toggleItem = async (item: ChecklistItem) => {
    await db.checklistItems.update(item.id, { completed: !item.completed });
    await db.projects.update(projectId, { updatedAt: new Date().toISOString() });
  };

  const deleteItem = async (id: string) => {
    await db.checklistItems.delete(id);
  };

  const completed = items.filter((i) => i.completed).length;
  const groups: ChecklistItemType[] = ['pieza_3d', 'hardware', 'tarea'];

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleAdd}
        className="rounded-xl border border-surface-200 dark:border-surface-700/80 bg-surface-50/70 dark:bg-surface-950/60 p-3.5 space-y-2.5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ej: Base principal, Tornillos M3×12, Imanes 6×3 mm, Lijar bordes..."
            className="input-field text-xs sm:col-span-6"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as ChecklistItemType)}
            className="input-field text-xs sm:col-span-3"
          >
            <option value="pieza_3d">Pieza 3D</option>
            <option value="hardware">Hardware / Insumo</option>
            <option value="tarea">Tarea</option>
          </select>
          <input
            type="number"
            min={1}
            max={999}
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
            className="input-field text-xs sm:col-span-1 text-center"
            title="Cantidad"
          />
          <button type="submit" disabled={!text.trim()} className="btn-primary text-xs py-1.5 sm:col-span-2">
            <Plus className="h-3.5 w-3.5" />
            Añadir
          </button>
        </div>
      </form>

      {items.length > 0 && (
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-ink-400">
            <span>Progreso total del BOM</span>
            <span className="font-semibold text-ink-700 dark:text-ink-200">
              {completed} / {items.length} ({Math.round((completed / items.length) * 100)}%)
            </span>
          </div>
          <div className="h-2 rounded-full bg-surface-200 dark:bg-surface-800 overflow-hidden">
            <div
              className="h-full bg-brand-500 transition-all"
              style={{ width: `${Math.round((completed / items.length) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <p className="text-center text-xs text-ink-400 py-6">
          Lista vacía. Usa el BOM para separar las piezas a imprimir de tornillos, imanes, insertos o pasos de post-procesado.
        </p>
      ) : (
        <div className="space-y-4">
          {groups.map((groupType) => {
            const groupItems = items.filter((i) => i.type === groupType);
            if (groupItems.length === 0) return null;
            const meta = TYPE_META[groupType];
            const Icon = meta.icon;
            return (
              <div key={groupType} className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-ink-500 dark:text-ink-300">
                  <Icon className="h-3.5 w-3.5 text-brand-500" />
                  <span>{meta.label}</span>
                  <span className="text-ink-400 font-normal">({groupItems.length})</span>
                </div>
                <div className="space-y-1.5">
                  {groupItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2.5 rounded-xl border border-surface-200 dark:border-surface-700/70 bg-white dark:bg-surface-900 px-3 py-2"
                    >
                      <button
                        type="button"
                        onClick={() => toggleItem(item)}
                        className="flex items-center gap-2.5 flex-1 text-left cursor-pointer"
                      >
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-md border transition shrink-0 ${
                            item.completed
                              ? 'bg-emerald-500 border-emerald-500 text-white'
                              : 'border-surface-300 dark:border-surface-600'
                          }`}
                        >
                          {item.completed && <Check className="h-3.5 w-3.5" />}
                        </span>
                        <span
                          className={`text-sm ${
                            item.completed
                              ? 'line-through text-ink-400'
                              : 'text-ink-900 dark:text-ink-100'
                          }`}
                        >
                          {item.text}
                        </span>
                        {item.quantity > 1 && (
                          <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}>
                            ×{item.quantity}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteItem(item.id)}
                        className="p-1 text-ink-400 hover:text-rose-400 cursor-pointer"
                        title="Eliminar elemento"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
