import { FolderPlus } from 'lucide-react';
import type { ProjectStatus } from '../../types/models';
import { ProjectCard, type ProjectEnriched } from './ProjectCard';

interface ProjectGalleryProps {
  items: ProjectEnriched[];
  onSelectProject: (projectId: string) => void;
  onStatusChange: (projectId: string, nextStatus: ProjectStatus) => void;
  onNewProject: () => void;
}

export function ProjectGallery({
  items,
  onSelectProject,
  onStatusChange,
  onNewProject,
}: ProjectGalleryProps) {
  if (items.length === 0) {
    return (
      <div className="card-surface p-10 text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500/15 text-brand-500">
          <FolderPlus className="h-6 w-6" />
        </div>
        <h3 className="text-base font-bold text-ink-900 dark:text-ink-50">
          No hay proyectos que coincidan
        </h3>
        <p className="text-sm text-ink-400 max-w-md mx-auto">
          Pega el enlace de cualquier modelo de Printables, MakerWorld, Thingiverse o crea tu primera idea desde cero.
        </p>
        <button type="button" onClick={onNewProject} className="btn-primary mt-2">
          Crear proyecto
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {items.map((item) => (
        <ProjectCard
          key={item.project.id}
          item={item}
          onSelect={onSelectProject}
          onStatusChange={onStatusChange}
        />
      ))}
    </div>
  );
}
