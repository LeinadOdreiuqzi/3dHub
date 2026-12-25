import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { db } from '../../db/database';
import { createId } from '../../lib/format';
import { normalizeUrlInput, parseModelUrl } from '../../lib/urlExtractor';
import { useToast } from '../../hooks/useToast';
import type { Shortcut, ShortcutCategory } from '../../types/models';

interface ShortcutModalProps {
  initial: Shortcut | null;
  nextOrder: number;
  onClose: () => void;
}

const PRESET_COLORS = ['#f97316', '#00ae42', '#248bfb', '#7c3aed', '#14b8a6', '#eab308', '#ec4899', '#64748b'];

export function ShortcutModal({ initial, nextOrder, onClose }: ShortcutModalProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [baseUrl, setBaseUrl] = useState(initial?.baseUrl ?? '');
  const [searchUrlTemplate, setSearchUrlTemplate] = useState(initial?.searchUrlTemplate ?? '');
  const [category, setCategory] = useState<ShortcutCategory>(initial?.category ?? 'repositorio');
  const [color, setColor] = useState(initial?.color ?? '#f97316');
  const [isFavorite, setIsFavorite] = useState(initial?.isFavorite ?? false);
  const [isFreeFriendly, setIsFreeFriendly] = useState(initial?.isFreeFriendly ?? true);
  const { showToast } = useToast();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanBase = normalizeUrlInput(baseUrl);
    if (!cleanName || !cleanBase) {
      showToast('Nombre y URL principal son obligatorios.', 'warning');
      return;
    }

    const parsed = parseModelUrl(cleanBase);
    const cleanSearch = searchUrlTemplate.trim() ? normalizeUrlInput(searchUrlTemplate) : undefined;

    const record: Shortcut = {
      id: initial?.id ?? createId(),
      name: cleanName,
      baseUrl: cleanBase,
      searchUrlTemplate: cleanSearch,
      category,
      platform: parsed.platform,
      color,
      isFavorite,
      isFreeFriendly,
      activeInSearch: initial?.activeInSearch ?? Boolean(cleanSearch),
      order: initial?.order ?? nextOrder,
    };

    await db.shortcuts.put(record);
    showToast(initial ? 'Atajo actualizado.' : 'Atajo agregado al Hub.', 'success');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="card-surface w-full max-w-md p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-ink-900 dark:text-ink-50">
            {initial ? 'Editar atajo' : 'Nuevo atajo'}
          </h3>
          <button type="button" onClick={onClose} className="btn-ghost p-1">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
              Nombre *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: MakerOnline, Calibración Retracción..."
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
              URL principal *
            </label>
            <input
              type="text"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://..."
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
              URL de búsqueda (opcional, usa {'{query}'})
            </label>
            <input
              type="text"
              value={searchUrlTemplate}
              onChange={(e) => setSearchUrlTemplate(e.target.value)}
              placeholder="https://sitio.com/search?q={query}"
              className="input-field"
            />
            <p className="text-[11px] text-ink-400 mt-1">
              Si agregas {'{query}'}, este sitio aparecerá en el Buscador Multi-Portal.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
                Categoría
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ShortcutCategory)}
                className="input-field"
              >
                <option value="repositorio">Repositorio 3D</option>
                <option value="herramienta">Herramienta</option>
                <option value="referencia">Guía / Referencia</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-500 dark:text-ink-300 mb-1">
                Color
              </label>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`h-6 w-6 rounded-full cursor-pointer transition ${
                      color === c ? 'ring-2 ring-offset-2 ring-brand-500 dark:ring-offset-surface-900' : ''
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-ink-700 dark:text-ink-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isFavorite}
                onChange={(e) => setIsFavorite(e.target.checked)}
                className="accent-brand-500"
              />
              Favorito
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-ink-700 dark:text-ink-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isFreeFriendly}
                onChange={(e) => setIsFreeFriendly(e.target.checked)}
                className="accent-brand-500"
              />
              Incluir en preset "Gratis"
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              Guardar atajo
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
