import {
  BookOpen,
  Box,
  Compass,
  Download,
  FolderKanban,
  Home,
  Moon,
  Plus,
  Sun,
  Wrench,
} from 'lucide-react';
import type { ThemeMode } from '../../hooks/useTheme';

export type NavSection = 'home' | 'hub' | 'projects' | 'workshop' | 'tutorial';

interface SidebarProps {
  activeSection: NavSection;
  onChangeSection: (section: NavSection) => void;
  onNewProject: () => void;
  onOpenBackup: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  counts: {
    projects: number;
    printing: number;
    shortcuts: number;
    filaments: number;
  };
}

export function Sidebar({
  activeSection,
  onChangeSection,
  onNewProject,
  onOpenBackup,
  theme,
  onToggleTheme,
  counts,
}: SidebarProps) {
  const navItems: {
    id: NavSection;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number | string;
  }[] = [
    {
      id: 'home',
      label: 'Inicio',
      description: 'Resumen y flujo 3D',
      icon: Home,
    },
    {
      id: 'hub',
      label: 'Hub y Atajos',
      description: 'Buscador multi-portal',
      icon: Compass,
      badge: counts.shortcuts,
    },
    {
      id: 'projects',
      label: 'Proyectos',
      description: 'Kanban, BOM y 3D',
      icon: FolderKanban,
      badge: counts.projects,
    },
    {
      id: 'workshop',
      label: 'Taller',
      description: 'Costos, bobinas y stats',
      icon: Wrench,
      badge: counts.filaments,
    },
    {
      id: 'tutorial',
      label: 'Tutorial',
      description: 'Guía paso a paso',
      icon: BookOpen,
    },
  ];

  return (
    <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:shrink-0 border-r border-surface-200 dark:border-surface-700/70 bg-white dark:bg-surface-900">
      <div className="flex items-center gap-3 px-5 py-5 border-b border-surface-200 dark:border-surface-700/70">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/15 border border-brand-500/30 text-brand-500">
          <Box className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-base font-bold tracking-tight text-ink-900 dark:text-ink-50">
            3DHub
          </h1>
          <p className="text-xs text-ink-400">Taller de Impresión 3D</p>
        </div>
      </div>

      <div className="p-4">
        <button
          type="button"
          onClick={onNewProject}
          className="btn-primary w-full justify-center py-2.5 shadow-sm shadow-brand-500/20"
        >
          <Plus className="h-4 w-4" />
          Nuevo proyecto
        </button>
      </div>

      <nav className="flex-1 px-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeSection(item.id)}
              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition cursor-pointer ${
                active
                  ? 'bg-brand-500/12 text-brand-600 dark:text-brand-400 border border-brand-500/25'
                  : 'text-ink-700 dark:text-ink-300 hover:bg-surface-100 dark:hover:bg-surface-800 border border-transparent'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold leading-tight">{item.label}</div>
                <div className="text-[11px] text-ink-400 truncate">{item.description}</div>
              </div>
              {item.badge !== undefined && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    active
                      ? 'bg-brand-500/20 text-brand-600 dark:text-brand-300'
                      : 'bg-surface-100 dark:bg-surface-800 text-ink-400'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {counts.printing > 0 && (
        <div className="mx-3 mb-3 rounded-xl border border-brand-500/30 bg-brand-500/10 px-3.5 py-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-brand-600 dark:text-brand-300">
            <span className="h-2 w-2 rounded-full bg-brand-500 animate-pulse" />
            {counts.printing} {counts.printing === 1 ? 'proyecto imprimiendo' : 'proyectos imprimiendo'}
          </div>
        </div>
      )}

      <div className="border-t border-surface-200 dark:border-surface-700/70 p-3 space-y-1.5">
        <button
          type="button"
          onClick={onOpenBackup}
          className="btn-ghost w-full justify-start text-xs"
        >
          <Download className="h-4 w-4" />
          Respaldo y datos locales
        </button>
        <button
          type="button"
          onClick={onToggleTheme}
          className="btn-ghost w-full justify-start text-xs"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          {theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
        </button>
      </div>
    </aside>
  );
}
