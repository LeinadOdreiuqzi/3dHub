import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Pencil,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import { db } from '../../db/database';
import { useToast } from '../../hooks/useToast';
import type { Shortcut, ShortcutCategory } from '../../types/models';
import { ShortcutModal } from './ShortcutModal';

interface ShortcutsPanelProps {
  shortcuts: Shortcut[];
}

const CATEGORY_TABS: { id: 'all' | ShortcutCategory; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'repositorio', label: 'Repositorios 3D' },
  { id: 'herramienta', label: 'Herramientas' },
  { id: 'referencia', label: 'Guías y Referencias' },
];

export function ShortcutsPanel({ shortcuts }: ShortcutsPanelProps) {
  const [category, setCategory] = useState<'all' | ShortcutCategory>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Shortcut | null>(null);
  const { showToast } = useToast();

  const sorted = [...shortcuts].sort((a, b) => a.order - b.order);
  const filtered = category === 'all' ? sorted : sorted.filter((s) => s.category === category);

  const toggleFavorite = async (item: Shortcut) => {
    await db.shortcuts.update(item.id, { isFavorite: !item.isFavorite });
  };

  const handleMove = async (item: Shortcut, direction: -1 | 1) => {
    const idx = sorted.findIndex((s) => s.id === item.id);
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= sorted.length) return;
    const other = sorted[swapIdx];
    await db.transaction('rw', db.shortcuts, async () => {
      await db.shortcuts.update(item.id, { order: other.order });
      await db.shortcuts.update(other.id, { order: item.order });
    });
  };

  const handleDelete = async (item: Shortcut) => {
    if (!window.confirm(`¿Eliminar el atajo "${item.name}"?`)) return;
    await db.shortcuts.delete(item.id);
    showToast(`Atajo "${item.name}" eliminado.`, 'info');
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                category === tab.id
                  ? 'bg-brand-500 text-white shadow-2xs'
                  : 'bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700 text-ink-600 dark:text-ink-300 hover:border-brand-500/40'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="btn-secondary text-xs py-1.5"
        >
          <Plus className="h-3.5 w-3.5" />
          Añadir atajo
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {filtered.map((item) => {
          const globalIndex = sorted.findIndex((s) => s.id === item.id);
          return (
            <div
              key={item.id}
              className="card-surface p-3.5 flex flex-col justify-between gap-3 hover:border-brand-500/45 transition group"
            >
              <div className="flex items-start justify-between gap-2">
                <a
                  href={item.baseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 min-w-0 flex-1"
                >
                  <div
                    className="h-10 w-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-xs"
                    style={{ backgroundColor: item.color }}
                  >
                    {item.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-sm text-ink-900 dark:text-ink-50 group-hover:text-brand-500 transition truncate">
                        {item.name}
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 text-ink-400 shrink-0 opacity-0 group-hover:opacity-100 transition" />
                    </div>
                    <div className="text-xs text-ink-400 truncate">
                      {item.baseUrl.replace(/^https?:\/\/(www\.)?/, '')}
                    </div>
                  </div>
                </a>

                <button
                  type="button"
                  onClick={() => toggleFavorite(item)}
                  className={`p-1.5 rounded-lg transition cursor-pointer ${
                    item.isFavorite
                      ? 'text-amber-400 hover:bg-amber-500/10'
                      : 'text-ink-400 hover:text-amber-400 hover:bg-surface-100 dark:hover:bg-surface-800'
                  }`}
                  title={item.isFavorite ? 'Quitar de favoritos' : 'Marcar como favorito'}
                >
                  <Star className={`h-4 w-4 ${item.isFavorite ? 'fill-amber-400' : ''}`} />
                </button>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-surface-100 dark:border-surface-800">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-md bg-surface-100 dark:bg-surface-800 px-2 py-0.5 text-[11px] font-medium text-ink-500 dark:text-ink-300 capitalize">
                    {item.category}
                  </span>
                  {item.searchUrlTemplate && (
                    <span className="rounded-md bg-brand-500/10 px-2 py-0.5 text-[11px] font-medium text-brand-600 dark:text-brand-300">
                      Buscable
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    disabled={globalIndex <= 0}
                    onClick={() => handleMove(item, -1)}
                    className="p-1 rounded text-ink-400 hover:text-ink-100 disabled:opacity-30 cursor-pointer"
                    title="Subir orden"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={globalIndex >= sorted.length - 1}
                    onClick={() => handleMove(item, 1)}
                    className="p-1 rounded text-ink-400 hover:text-ink-100 disabled:opacity-30 cursor-pointer"
                    title="Bajar orden"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(item);
                      setModalOpen(true);
                    }}
                    className="p-1 rounded text-ink-400 hover:text-brand-400 cursor-pointer"
                    title="Editar atajo"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="p-1 rounded text-ink-400 hover:text-rose-400 cursor-pointer"
                    title="Eliminar atajo"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {modalOpen && (
        <ShortcutModal
          initial={editing}
          nextOrder={(sorted[sorted.length - 1]?.order ?? 0) + 1}
          onClose={() => setModalOpen(false)}
        />
      )}
    </section>
  );
}
