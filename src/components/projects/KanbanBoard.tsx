import { useState } from 'react';
import { Plus } from 'lucide-react';
import { PROJECT_STATUSES, type ProjectStatus } from '../../types/models';
import { ProjectCard, type ProjectEnriched } from './ProjectCard';

interface KanbanBoardProps {
  items: ProjectEnriched[];
  showPaused: boolean;
  onSelectProject: (projectId: string) => void;
  onStatusChange: (projectId: string, nextStatus: ProjectStatus) => void;
  onCreateInStatus: (status: ProjectStatus) => void;
}

export function KanbanBoard({
  items,
  showPaused,
  onSelectProject,
  onStatusChange,
  onCreateInStatus,
}: KanbanBoardProps) {
  const [dragOverCol, setDragOverCol] = useState<ProjectStatus | null>(null);

  const columns = showPaused
    ? PROJECT_STATUSES
    : PROJECT_STATUSES.filter((c) => c.id !== 'paused');

  const handleDragStart = (e: React.DragEvent, projectId: string) => {
    e.dataTransfer.setData('text/3dhub-project-id', projectId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (e: React.DragEvent, targetStatus: ProjectStatus) => {
    e.preventDefault();
    setDragOverCol(null);
    const projectId = e.dataTransfer.getData('text/3dhub-project-id');
    if (!projectId) return;
    const current = items.find((it) => it.project.id === projectId);
    if (current && current.project.status === targetStatus) return;
    onStatusChange(projectId, targetStatus);
  };

  return (
    <div className="flex gap-4 overflow-x-auto pb-4 items-start snap-x">
      {columns.map((col) => {
        const colItems = items.filter((it) => it.project.status === col.id);
        const isOver = dragOverCol === col.id;
        return (
          <div
            key={col.id}
            onDragOver={(e) => {
              e.preventDefault();
              if (dragOverCol !== col.id) setDragOverCol(col.id);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null) && dragOverCol === col.id) {
                setDragOverCol(null);
              }
            }}
            onDragEnd={() => setDragOverCol(null)}
            onDrop={(e) => handleDrop(e, col.id)}
            className={`snap-start w-[290px] sm:w-[305px] shrink-0 rounded-2xl border p-3 transition flex flex-col gap-3 min-h-[340px] ${
              isOver
                ? 'border-brand-500 bg-brand-500/[0.07]'
                : 'border-surface-200 dark:border-surface-700/70 bg-surface-100/70 dark:bg-surface-900/60'
            }`}
          >
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${col.dotColor}`} />
                <h3 className="text-sm font-bold text-ink-900 dark:text-ink-100">{col.label}</h3>
                <span className="rounded-full bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 px-2 py-0.5 text-[11px] font-semibold text-ink-500 dark:text-ink-300">
                  {colItems.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onCreateInStatus(col.id)}
                className="p-1 rounded-lg text-ink-400 hover:text-brand-500 hover:bg-white dark:hover:bg-surface-800 transition cursor-pointer"
                title={`Crear proyecto en ${col.label}`}
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5 flex-1">
              {colItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-surface-200 dark:border-surface-700/80 py-8 px-3 text-center text-xs text-ink-400">
                  Arrastra un proyecto aquí o pulsa +
                </div>
              ) : (
                colItems.map((item) => (
                  <ProjectCard
                    key={item.project.id}
                    item={item}
                    compact
                    draggable
                    onDragStart={handleDragStart}
                    onSelect={onSelectProject}
                    onStatusChange={onStatusChange}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
