import { Columns3, Filter, LayoutGrid, RotateCcw, Search } from 'lucide-react';
import { PLATFORM_META } from '../../lib/urlExtractor';
import {
  MATERIALS,
  PRIORITIES,
  PROJECT_STATUSES,
  type MaterialType,
  type PlatformId,
  type ProjectPriority,
  type ProjectStatus,
} from '../../types/models';

export interface ProjectFilters {
  query: string;
  status: 'all' | ProjectStatus;
  material: 'all' | MaterialType;
  priority: 'all' | ProjectPriority;
  platform: 'all' | PlatformId;
  tag: string;
  showPaused: boolean;
}

interface ProjectFiltersBarProps {
  viewMode: 'kanban' | 'gallery';
  onViewModeChange: (mode: 'kanban' | 'gallery') => void;
  filters: ProjectFilters;
  onFiltersChange: (next: ProjectFilters) => void;
  allTags: string[];
  totalCount: number;
  visibleCount: number;
}

export function ProjectFiltersBar({
  viewMode,
  onViewModeChange,
  filters,
  onFiltersChange,
  allTags,
  totalCount,
  visibleCount,
}: ProjectFiltersBarProps) {
  const hasActiveFilter =
    Boolean(filters.query.trim()) ||
    filters.status !== 'all' ||
    filters.material !== 'all' ||
    filters.priority !== 'all' ||
    filters.platform !== 'all' ||
    filters.tag !== 'all';

  const resetFilters = () => {
    onFiltersChange({
      query: '',
      status: 'all',
      material: 'all',
      priority: 'all',
      platform: 'all',
      tag: 'all',
      showPaused: filters.showPaused,
    });
  };

  return (
    <div className="card-surface p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-950 p-0.5">
          <button
            type="button"
            onClick={() => onViewModeChange('kanban')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              viewMode === 'kanban'
                ? 'bg-brand-500 text-white shadow-2xs'
                : 'text-ink-500 dark:text-ink-300 hover:text-ink-900 dark:hover:text-ink-100'
            }`}
          >
            <Columns3 className="h-3.5 w-3.5" />
            Kanban
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('gallery')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              viewMode === 'gallery'
                ? 'bg-brand-500 text-white shadow-2xs'
                : 'text-ink-500 dark:text-ink-300 hover:text-ink-900 dark:hover:text-ink-100'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Galería
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-400">
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={filters.showPaused}
              onChange={(e) => onFiltersChange({ ...filters, showPaused: e.target.checked })}
              className="accent-brand-500"
            />
            Mostrar pausados
          </label>
          <span className="hidden sm:inline">·</span>
          <span>
            {visibleCount} de {totalCount} {totalCount === 1 ? 'proyecto' : 'proyectos'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2">
        <div className="relative sm:col-span-2 lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-400" />
          <input
            type="search"
            value={filters.query}
            onChange={(e) => onFiltersChange({ ...filters, query: e.target.value })}
            placeholder="Buscar título, notas, diseñador, etiqueta..."
            className="input-field pl-8 py-1.5 text-xs"
          />
        </div>

        <select
          value={filters.material}
          onChange={(e) =>
            onFiltersChange({ ...filters, material: e.target.value as ProjectFilters['material'] })
          }
          className="input-field py-1.5 text-xs"
          aria-label="Filtrar por material"
        >
          <option value="all">Material: Todos</option>
          {MATERIALS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <select
          value={filters.priority}
          onChange={(e) =>
            onFiltersChange({ ...filters, priority: e.target.value as ProjectFilters['priority'] })
          }
          className="input-field py-1.5 text-xs"
          aria-label="Filtrar por prioridad"
        >
          <option value="all">Prioridad: Todas</option>
          {PRIORITIES.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>

        <select
          value={filters.platform}
          onChange={(e) =>
            onFiltersChange({ ...filters, platform: e.target.value as ProjectFilters['platform'] })
          }
          className="input-field py-1.5 text-xs"
          aria-label="Filtrar por portal"
        >
          <option value="all">Portal: Todos</option>
          {Object.values(PLATFORM_META).map((pl) => (
            <option key={pl.id} value={pl.id}>
              {pl.label}
            </option>
          ))}
        </select>

        {viewMode === 'gallery' ? (
          <select
            value={filters.status}
            onChange={(e) =>
              onFiltersChange({ ...filters, status: e.target.value as ProjectFilters['status'] })
            }
            className="input-field py-1.5 text-xs"
            aria-label="Filtrar por estado"
          >
            <option value="all">Estado: Todos</option>
            {PROJECT_STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        ) : (
          <select
            value={filters.tag}
            onChange={(e) => onFiltersChange({ ...filters, tag: e.target.value })}
            className="input-field py-1.5 text-xs"
            aria-label="Filtrar por etiqueta"
          >
            <option value="all">Etiqueta: Todas</option>
            {allTags.map((t) => (
              <option key={t} value={t}>
                #{t}
              </option>
            ))}
          </select>
        )}
      </div>

      {hasActiveFilter && (
        <div className="flex items-center justify-between pt-1">
          <div className="inline-flex items-center gap-1.5 text-xs text-brand-500">
            <Filter className="h-3.5 w-3.5" />
            Filtros activos
          </div>
          <button type="button" onClick={resetFilters} className="btn-ghost text-xs py-1">
            <RotateCcw className="h-3.5 w-3.5" />
            Limpiar filtros
          </button>
        </div>
      )}
    </div>
  );
}
