import { Compass, FolderKanban, Home, Plus, Wrench } from 'lucide-react';
import type { NavSection } from './Sidebar';

interface MobileNavProps {
  activeSection: NavSection;
  onChangeSection: (section: NavSection) => void;
  onNewProject: () => void;
}

export function MobileNav({ activeSection, onChangeSection, onNewProject }: MobileNavProps) {
  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-surface-200 dark:border-surface-700/80 bg-white/95 dark:bg-surface-900/95 backdrop-blur-md px-1 pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-5 items-center py-1.5">
        <button
          type="button"
          onClick={() => onChangeSection('home')}
          className={`flex flex-col items-center gap-0.5 py-1.5 rounded-lg text-[10px] font-medium cursor-pointer ${
            activeSection === 'home' ? 'text-brand-500' : 'text-ink-400'
          }`}
        >
          <Home className="h-5 w-5" />
          <span>Inicio</span>
        </button>
        <button
          type="button"
          onClick={() => onChangeSection('hub')}
          className={`flex flex-col items-center gap-0.5 py-1.5 rounded-lg text-[10px] font-medium cursor-pointer ${
            activeSection === 'hub' ? 'text-brand-500' : 'text-ink-400'
          }`}
        >
          <Compass className="h-5 w-5" />
          <span>Hub</span>
        </button>
        <button
          type="button"
          onClick={() => onChangeSection('projects')}
          className={`flex flex-col items-center gap-0.5 py-1.5 rounded-lg text-[10px] font-medium cursor-pointer ${
            activeSection === 'projects' ? 'text-brand-500' : 'text-ink-400'
          }`}
        >
          <FolderKanban className="h-5 w-5" />
          <span>Proyectos</span>
        </button>
        <button
          type="button"
          onClick={() => onChangeSection('workshop')}
          className={`flex flex-col items-center gap-0.5 py-1.5 rounded-lg text-[10px] font-medium cursor-pointer ${
            activeSection === 'workshop' ? 'text-brand-500' : 'text-ink-400'
          }`}
        >
          <Wrench className="h-5 w-5" />
          <span>Taller</span>
        </button>
        <button
          type="button"
          onClick={onNewProject}
          className="flex flex-col items-center gap-0.5 py-1.5 rounded-lg text-[10px] font-semibold text-brand-500 cursor-pointer"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-500 text-white">
            <Plus className="h-4 w-4" />
          </span>
          <span>Nuevo</span>
        </button>
      </div>
    </nav>
  );
}
