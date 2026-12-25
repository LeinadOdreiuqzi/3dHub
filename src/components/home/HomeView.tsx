import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Box,
  Compass,
  FileText,
  FolderKanban,
  Link2,
  Plus,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import type { NavSection } from '../layout/Sidebar';

interface HomeViewProps {
  counts: {
    projects: number;
    printing: number;
    shortcuts: number;
    filaments: number;
  };
  onNavigate: (section: NavSection) => void;
  onNewProject: () => void;
}

interface FlowNode {
  step: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
  onClick: () => void;
}

export function HomeView({ counts, onNavigate, onNewProject }: HomeViewProps) {
  const flowNodes: FlowNode[] = [
    {
      step: '1',
      title: 'Buscar',
      subtitle: 'Printables, MakerWorld, Creality Cloud y más desde una barra',
      icon: Compass,
      accentClass: 'bg-sky-500/15 text-sky-500 border-sky-500/30',
      onClick: () => onNavigate('hub'),
    },
    {
      step: '2',
      title: 'Capturar',
      subtitle: 'Pega un enlace y una foto con Ctrl+V para guardar tu idea',
      icon: Link2,
      accentClass: 'bg-violet-500/15 text-violet-400 border-violet-500/30',
      onClick: onNewProject,
    },
    {
      step: '3',
      title: 'Organizar',
      subtitle: 'Mueve proyectos en Kanban y controla piezas o tornillos (BOM)',
      icon: FolderKanban,
      accentClass: 'bg-amber-500/15 text-amber-500 border-amber-500/30',
      onClick: () => onNavigate('projects'),
    },
    {
      step: '4',
      title: 'Revisar 3D',
      subtitle: 'Previsualiza .stl / .3mf en mm y ábrelos en Creality Print',
      icon: Box,
      accentClass: 'bg-brand-500/15 text-brand-500 border-brand-500/30',
      onClick: () => onNavigate('projects'),
    },
    {
      step: '5',
      title: 'Imprimir',
      subtitle: 'Registra tu bitácora, descuenta bobinas y calcula costos',
      icon: FileText,
      accentClass: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
      onClick: () => onNavigate('workshop'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Intro Hero */}
      <section className="card-surface p-6 sm:p-8 bg-gradient-to-br from-white via-white to-brand-50/60 dark:from-surface-900 dark:via-surface-900 dark:to-brand-500/[0.08]">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 px-3 py-1 text-xs font-semibold text-brand-600 dark:text-brand-300">
            <Sparkles className="h-3.5 w-3.5" />
            Bienvenido a 3DHub · App Web Local-First
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink-900 dark:text-ink-50 leading-tight">
            Centraliza tus búsquedas, proyectos y archivos de impresión 3D en un solo lugar
          </h2>

          <p className="text-sm sm:text-base text-ink-600 dark:text-ink-300 leading-relaxed">
            <strong>3DHub</strong> es tu espacio personal de trabajo para pasar de una idea en internet a una pieza impresa sin perder enlaces, archivos ni configuraciones. Busca en varios portales 3D a la vez, organiza tus proyectos en un tablero visual con listas de piezas y tornillos, revisa modelos{' '}
            <code className="rounded bg-surface-100 dark:bg-surface-800 px-1.5 py-0.5 text-xs font-semibold text-brand-600 dark:text-brand-300">.stl</code> /{' '}
            <code className="rounded bg-surface-100 dark:bg-surface-800 px-1.5 py-0.5 text-xs font-semibold text-brand-600 dark:text-brand-300">.3mf</code>{' '}
            en 3D y envíalos directo a <strong>Creality Print</strong>.
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('tutorial')}
              className="btn-primary py-2.5 px-5 shadow-sm shadow-brand-500/20"
            >
              <BookOpen className="h-4 w-4" />
              Seguir el Tutorial paso a paso
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('hub')}
              className="btn-secondary py-2.5 px-4"
            >
              <Compass className="h-4 w-4 text-brand-500" />
              Ir al Buscador Multi-Portal
            </button>
            <button
              type="button"
              onClick={onNewProject}
              className="btn-ghost py-2.5 px-3.5"
            >
              <Plus className="h-4 w-4 text-brand-500" />
              Nuevo proyecto
            </button>
          </div>
        </div>
      </section>

      {/* Simple Visual Flowchart */}
      <section className="card-surface p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-brand-500">
              ¿Cómo funciona?
            </span>
            <h3 className="text-lg font-bold text-ink-900 dark:text-ink-50">
              Flujo simple de trabajo en 5 pasos
            </h3>
          </div>
          <p className="text-xs text-ink-400">
            Haz clic en cualquier paso para ir directo a esa sección
          </p>
        </div>

        {/* Connected Flowchart Nodes */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2">
          {flowNodes.map((node, index) => {
            const Icon = node.icon;
            const isLast = index === flowNodes.length - 1;
            return (
              <div
                key={node.step}
                className="flex flex-col lg:flex-row items-center flex-1 gap-2 min-w-0"
              >
                <button
                  type="button"
                  onClick={node.onClick}
                  className="w-full h-full rounded-2xl border border-surface-200 dark:border-surface-700/80 bg-surface-50/70 dark:bg-surface-950/60 hover:border-brand-500/60 hover:bg-white dark:hover:bg-surface-900 p-4 text-left transition group cursor-pointer flex flex-col gap-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl border ${node.accentClass} shrink-0`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="rounded-full bg-surface-200/80 dark:bg-surface-800 px-2 py-0.5 text-[11px] font-bold text-ink-500 dark:text-ink-300">
                      Paso {node.step}
                    </span>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-ink-900 dark:text-ink-50 group-hover:text-brand-500 transition">
                      {node.title}
                    </div>
                    <p className="text-xs text-ink-500 dark:text-ink-400 mt-1 leading-relaxed">
                      {node.subtitle}
                    </p>
                  </div>
                </button>

                {!isLast && (
                  <div className="flex items-center justify-center text-brand-500/70 shrink-0 py-0.5 lg:py-0">
                    <ArrowRight className="hidden lg:block h-5 w-5" />
                    <ArrowDown className="lg:hidden h-4 w-4" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Invitation Banner to Tutorial */}
        <div className="rounded-2xl border border-brand-500/30 bg-brand-500/[0.08] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500 text-white shrink-0 shadow-xs">
              <BookOpen className="h-5 w-5" />
            </span>
            <div className="space-y-0.5">
              <h4 className="text-sm font-bold text-ink-900 dark:text-ink-50">
                ¿Quieres aprender a usar cada herramienta en detalle?
              </h4>
              <p className="text-xs text-ink-600 dark:text-ink-300 leading-relaxed">
                En el <strong>Tutorial</strong> encontrarás una guía rápida con checklist de primeros pasos, cómo enlazar tus archivos con <strong>Creality Print</strong> en 1 clic y preguntas frecuentes.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('tutorial')}
            className="btn-primary shrink-0 py-2 px-4 text-xs sm:text-sm"
          >
            Continuar en el Tutorial
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Quick status overview & Local-first note */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigate('hub')}
          className="card-surface p-4 text-left hover:border-brand-500/50 transition cursor-pointer flex items-center justify-between gap-3"
        >
          <div>
            <div className="text-xs text-ink-400">Hub y Atajos</div>
            <div className="text-xl font-extrabold text-ink-900 dark:text-ink-50 mt-0.5">
              {counts.shortcuts} sitios listos
            </div>
            <div className="text-[11px] text-ink-400 mt-0.5">
              Buscador multi-portal y herramientas 3D
            </div>
          </div>
          <Compass className="h-7 w-7 text-brand-500/80 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('projects')}
          className="card-surface p-4 text-left hover:border-brand-500/50 transition cursor-pointer flex items-center justify-between gap-3"
        >
          <div>
            <div className="text-xs text-ink-400">Mis Proyectos</div>
            <div className="text-xl font-extrabold text-ink-900 dark:text-ink-50 mt-0.5">
              {counts.projects} {counts.projects === 1 ? 'proyecto' : 'proyectos'}
            </div>
            <div className="text-[11px] text-ink-400 mt-0.5">
              {counts.printing > 0
                ? `${counts.printing} imprimiendo ahora`
                : 'Kanban, BOM, Visor 3D y bitácora'}
            </div>
          </div>
          <FolderKanban className="h-7 w-7 text-brand-500/80 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('workshop')}
          className="card-surface p-4 text-left hover:border-brand-500/50 transition cursor-pointer flex items-center justify-between gap-3"
        >
          <div>
            <div className="text-xs text-ink-400">Taller 3D</div>
            <div className="text-xl font-extrabold text-ink-900 dark:text-ink-50 mt-0.5">
              {counts.filaments} {counts.filaments === 1 ? 'bobina' : 'bobinas'}
            </div>
            <div className="text-[11px] text-ink-400 mt-0.5">
              Calculadora de costos, impresoras y stats
            </div>
          </div>
          <Wrench className="h-7 w-7 text-brand-500/80 shrink-0" />
        </button>
      </section>

      <div className="flex items-center gap-2 text-xs text-ink-400 px-1">
        <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
        <span>
          Tus datos y archivos 3D se guardan localmente en tu navegador (funciona sin conexión y puedes exportar respaldos en cualquier momento).
        </span>
      </div>
    </div>
  );
}
