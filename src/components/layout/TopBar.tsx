import { BookOpen, Box, Download, Moon, Plus, Search, Sun } from 'lucide-react';
import type { ThemeMode } from '../../hooks/useTheme';
import type { NavSection } from './Sidebar';

interface TopBarProps {
  activeSection: NavSection;
  onChangeSection: (section: NavSection) => void;
  globalQuery: string;
  onGlobalQueryChange: (value: string) => void;
  onNewProject: () => void;
  onOpenBackup: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const SECTION_TITLES: Record<NavSection, { title: string; subtitle: string }> = {
  hub: {
    title: 'Hub de Búsqueda y Atajos',
    subtitle: 'Busca en múltiples portales 3D a la vez y accede rápido a tus recursos',
  },
  projects: {
    title: 'Biblioteca de Proyectos',
    subtitle: 'Organiza ideas, enlaces multi-página, BOM, modelos 3D y bitácora',
  },
  workshop: {
    title: 'Herramientas de Taller',
    subtitle: 'Costos de impresión, inventario de filamentos, impresoras y estadísticas',
  },
  tutorial: {
    title: 'Tutorial y Guía de Uso',
    subtitle: 'Aprende paso a paso cómo aprovechar cada herramienta de 3DHub',
  },
};

export function TopBar({
  activeSection,
  onChangeSection,
  globalQuery,
  onGlobalQueryChange,
  onNewProject,
  onOpenBackup,
  theme,
  onToggleTheme,
}: TopBarProps) {
  const info = SECTION_TITLES[activeSection];

  return (
    <header className="sticky top-0 z-20 border-b border-surface-200 dark:border-surface-700/70 bg-white/90 dark:bg-surface-950/90 backdrop-blur-md px-4 sm:px-6 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex lg:hidden h-8 w-8 items-center justify-center rounded-lg bg-brand-500/15 border border-brand-500/30 text-brand-500 shrink-0">
            <Box className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-ink-900 dark:text-ink-50 truncate">
              {info.title}
            </h2>
            <p className="hidden sm:block text-xs text-ink-400 truncate">{info.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeSection === 'projects' && (
            <div className="relative hidden md:block w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
              <input
                type="search"
                value={globalQuery}
                onChange={(e) => onGlobalQueryChange(e.target.value)}
                placeholder="Filtrar proyectos..."
                className="input-field pl-9 py-1.5"
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => onChangeSection('tutorial')}
            className={`btn-ghost lg:hidden p-2 ${activeSection === 'tutorial' ? 'text-brand-500' : ''}`}
            title="Tutorial y guía de uso"
            aria-label="Tutorial y guía de uso"
          >
            <BookOpen className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onOpenBackup}
            className="btn-ghost lg:hidden p-2"
            title="Respaldo y datos"
            aria-label="Respaldo y datos"
          >
            <Download className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="btn-ghost lg:hidden p-2"
            title="Cambiar tema"
            aria-label="Cambiar tema"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onNewProject}
            className="btn-primary hidden sm:inline-flex lg:hidden py-1.5"
          >
            <Plus className="h-4 w-4" />
            Nuevo
          </button>
        </div>
      </div>
    </header>
  );
}
