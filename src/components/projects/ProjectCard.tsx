import {
  Box,
  CheckSquare,
  Clock,
  FileText,
  Link2,
} from 'lucide-react';
import { formatDuration } from '../../lib/format';
import { PLATFORM_META } from '../../lib/urlExtractor';
import {
  PRIORITIES,
  PROJECT_STATUSES,
  type ChecklistItem,
  type ModelFile,
  type PlatformId,
  type PrintLogEntry,
  type Project,
  type ProjectLink,
  type ProjectStatus,
} from '../../types/models';

export interface ProjectEnriched {
  project: Project;
  links: ProjectLink[];
  checklist: ChecklistItem[];
  logs: PrintLogEntry[];
  files: ModelFile[];
}

interface ProjectCardProps {
  item: ProjectEnriched;
  compact?: boolean;
  onSelect: (projectId: string) => void;
  onStatusChange: (projectId: string, nextStatus: ProjectStatus) => void;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent, projectId: string) => void;
}

export function ProjectCard({
  item,
  compact = false,
  onSelect,
  onStatusChange,
  draggable = false,
  onDragStart,
}: ProjectCardProps) {
  const { project, links, checklist, logs, files } = item;
  const priorityMeta = PRIORITIES.find((p) => p.id === project.priority);
  const statusMeta = PROJECT_STATUSES.find((s) => s.id === project.status);

  const completedTasks = checklist.filter((c) => c.completed).length;
  const uniquePlatforms = Array.from(new Set(links.map((l) => l.platform))) as PlatformId[];

  return (
    <article
      draggable={draggable}
      onDragStart={(e) => onDragStart?.(e, project.id)}
      onClick={() => onSelect(project.id)}
      className={`card-surface overflow-hidden hover:border-brand-500/50 hover:shadow-md transition cursor-pointer group flex flex-col ${
        draggable ? 'active:opacity-70' : ''
      }`}
    >
      {/* Cover */}
      <div
        className={`relative w-full overflow-hidden bg-surface-100 dark:bg-surface-950 ${
          compact ? 'h-32' : 'h-44'
        }`}
      >
        {project.coverDataUrl ? (
          <img
            src={project.coverDataUrl}
            alt={project.title}
            className="h-full w-full object-cover group-hover:scale-[1.03] transition duration-300"
            loading="lazy"
          />
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center text-ink-400/60 bg-gradient-to-br from-surface-100 to-surface-200/70 dark:from-surface-900 dark:to-surface-950">
            <Box className="h-8 w-8 mb-1 opacity-50" />
            <span className="text-[11px] font-medium">Sin portada</span>
          </div>
        )}

        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          {!compact && statusMeta && (
            <span
              className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold backdrop-blur-md bg-surface-950/70 text-white border-white/15`}
            >
              {statusMeta.shortLabel}
            </span>
          )}
          {priorityMeta && project.priority === 'high' && (
            <span className="rounded-md bg-rose-500/90 text-white px-1.5 py-0.5 text-[10px] font-semibold shadow-xs">
              Alta
            </span>
          )}
        </div>

        {files.length > 0 && (
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md bg-surface-950/80 backdrop-blur-xs px-2 py-0.5 text-[10px] font-semibold text-brand-300 border border-brand-500/30">
            <Box className="h-3 w-3" />
            {files.length} {files.length === 1 ? 'archivo' : 'archivos'}
          </span>
        )}
      </div>

      {/* Body */}
      <div className="p-3 flex-1 flex flex-col gap-2">
        <h4 className="text-sm font-bold text-ink-900 dark:text-ink-50 line-clamp-2 group-hover:text-brand-500 transition leading-snug">
          {project.title}
        </h4>

        {/* Materials & Platforms */}
        <div className="flex flex-wrap gap-1">
          {project.materials.slice(0, 3).map((mat) => (
            <span
              key={mat}
              className="rounded bg-surface-100 dark:bg-surface-800 px-1.5 py-0.5 text-[10px] font-semibold text-ink-600 dark:text-ink-300"
            >
              {mat}
            </span>
          ))}
          {uniquePlatforms.slice(0, 2).map((pid) => {
            const meta = PLATFORM_META[pid];
            return (
              <span
                key={pid}
                className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${meta.badgeBg}`}
              >
                {meta.label}
              </span>
            );
          })}
          {project.tags.slice(0, compact ? 2 : 3).map((tag) => (
            <span
              key={tag}
              className="rounded bg-brand-500/10 text-brand-600 dark:text-brand-300 px-1.5 py-0.5 text-[10px]"
            >
              #{tag}
            </span>
          ))}
        </div>

        {/* BOM progress */}
        {checklist.length > 0 && (
          <div className="space-y-1 pt-0.5">
            <div className="flex items-center justify-between text-[11px] text-ink-400">
              <span className="inline-flex items-center gap-1">
                <CheckSquare className="h-3 w-3" />
                BOM
              </span>
              <span>
                {completedTasks}/{checklist.length}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-surface-200 dark:bg-surface-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-brand-500 transition-all"
                style={{ width: `${Math.round((completedTasks / checklist.length) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Footer counters + quick status select for touch/mobile */}
        <div className="mt-auto pt-2 border-t border-surface-100 dark:border-surface-800 flex items-center justify-between gap-2 text-[11px] text-ink-400">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1" title="Enlaces guardados">
              <Link2 className="h-3 w-3" /> {links.length}
            </span>
            <span className="inline-flex items-center gap-1" title="Registros en bitácora">
              <FileText className="h-3 w-3" /> {logs.length}
            </span>
            {project.estimatedMinutes ? (
              <span className="inline-flex items-center gap-1" title="Tiempo estimado">
                <Clock className="h-3 w-3" /> {formatDuration(project.estimatedMinutes)}
              </span>
            ) : null}
          </div>

          <select
            value={project.status}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => {
              e.stopPropagation();
              onStatusChange(project.id, e.target.value as ProjectStatus);
            }}
            aria-label="Cambiar estado"
            className="rounded-md border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-950 px-1.5 py-0.5 text-[10px] font-medium text-ink-600 dark:text-ink-300 focus:border-brand-500 focus:outline-none cursor-pointer"
          >
            {PROJECT_STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.shortLabel}
              </option>
            ))}
          </select>
        </div>
      </div>
    </article>
  );
}
