import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Box,
  Calculator,
  Check,
  CheckSquare,
  ChevronDown,
  Clipboard,
  Compass,
  Download,
  FileText,
  FolderKanban,
  HelpCircle,
  Puzzle,
  Sparkles,
  Wrench,
} from 'lucide-react';
import type { NavSection } from '../layout/Sidebar';

interface TutorialViewProps {
  onNavigate: (section: NavSection) => void;
  onNewProject: () => void;
  onOpenBackup: () => void;
}

interface GuideStep {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  highlights: string[];
  tip: string;
  actionLabel?: string;
  onAction?: () => void;
}

const CHECKLIST_STORAGE_KEY = '3dhub-tutorial-checklist';

const STARTER_TASKS = [
  { id: 'search', label: 'Hacer tu primera búsqueda multi-portal en el Hub' },
  { id: 'project', label: 'Crear un proyecto pegando un enlace y una portada con Ctrl+V' },
  { id: 'bom', label: 'Agregar piezas 3D o tornillos en la pestaña BOM de un proyecto' },
  { id: 'viewer', label: 'Arrastrar un archivo .stl o .3mf y probar el Visor 3D' },
  { id: 'printer', label: 'Configurar el tamaño de cama de tu impresora en Taller' },
  { id: 'backup', label: 'Probar el botón de Respaldo (.json o .zip)' },
];

const FAQS = [
  {
    q: '¿Dónde se guardan mis proyectos y archivos 3D?',
    a: 'Todo se guarda localmente dentro de tu navegador (IndexedDB). No necesitas cuentas ni pagar servidores, y la app sigue funcionando incluso sin internet. Si usas varios dispositivos, puedes llevar tus datos con un respaldo .json o .zip.',
  },
  {
    q: 'Al buscar en varios portales a la vez solo se abre una pestaña, ¿por qué?',
    a: 'Por seguridad, Chrome/Edge suele bloquear múltiples ventanas emergentes la primera vez. Permite "ventanas emergentes" para la dirección de 3DHub o usa los enlaces directos que aparecen justo debajo de la barra de búsqueda.',
  },
  {
    q: '¿Qué diferencia hay entre el respaldo .json y el .zip?',
    a: 'El respaldo .json es muy liviano y guarda proyectos, enlaces, portadas, BOM, bitácora, atajos, filamentos e impresoras. El respaldo .zip incluye todo eso más todos los archivos .stl, .3mf y .gcode que hayas subido.',
  },
  {
    q: '¿Cómo instalo 3DHub como app en mi PC o celular?',
    a: 'En PC (Chrome/Edge) haz clic en el ícono de "Instalar app" a la derecha de la barra de direcciones. En Android/iPhone abre el menú del navegador y elige "Añadir a pantalla de inicio".',
  },
];

export function TutorialView({ onNavigate, onNewProject, onOpenBackup }: TutorialViewProps) {
  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const toggleTask = (id: string) => {
    setCheckedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const progressPct = Math.round((checkedIds.length / STARTER_TASKS.length) * 100);

  const steps: GuideStep[] = [
    {
      id: 'hub',
      number: '01',
      title: 'Buscar en múltiples portales y usar atajos',
      subtitle: 'Encuentra modelos en segundos sin repetir la búsqueda en 5 pestañas',
      icon: Compass,
      highlights: [
        'Escribe lo que quieres imprimir una sola vez en el Buscador Multi-Portal (ej: "soporte auriculares").',
        'Activa o desactiva portales tocando sus etiquetas, o usa los presets rápidos: Favoritos, Gratis o Todos.',
        'Personaliza el panel inferior con tus propias páginas 3D, calculadoras o guías de calibración; puedes reordenarlas y marcarlas como favoritas.',
      ],
      tip: 'Si ya encontraste un modelo navegando, pega su enlace en la barra "Captura rápida por enlace" del Hub para crear el proyecto en 1 clic.',
      actionLabel: 'Ir al Hub',
      onAction: () => onNavigate('hub'),
    },
    {
      id: 'projects',
      number: '02',
      title: 'Organizar proyectos en Kanban y Galería',
      subtitle: 'De idea suelta a pieza terminada, con múltiples links y portada rápida',
      icon: FolderKanban,
      highlights: [
        'Al pegar una URL de Printables, MakerWorld, Thingiverse, Thangs, Cults3D o MyMiniFactory, 3DHub detecta automáticamente la plataforma y sugiere el título.',
        'Pega cualquier imagen directamente con Ctrl+V dentro de "Nuevo proyecto" o de la ficha del proyecto para ponerle portada sin descargarla.',
        'Arrastra tarjetas entre columnas en el tablero Kanban (Idea → Por preparar → En cola → Imprimiendo → Terminado) o usa el selector rápido en móvil.',
        'Un mismo proyecto puede agrupar varios enlaces de distintas webs dentro de la pestaña "Resumen y Enlaces".',
      ],
      tip: 'Usa los filtros superiores en Proyectos para buscar por material (PLA, PETG, TPU, Resina), prioridad, portal o etiquetas.',
      actionLabel: 'Crear un proyecto',
      onAction: onNewProject,
    },
    {
      id: 'bom',
      number: '03',
      title: 'Lista de piezas y hardware extra (BOM)',
      subtitle: 'Controla qué falta imprimir y qué tornillos o imanes necesitas',
      icon: CheckSquare,
      highlights: [
        'Abre cualquier proyecto y entra en la pestaña "Piezas / BOM".',
        'Separa elementos en tres tipos: Pieza 3D (partes a imprimir), Hardware / Insumo (tornillos M3, imanes, rodamientos) y Tarea (lijar, pegar, pintar).',
        'Define cantidades (ej: ×4) y ve marcando cada ítem; la tarjeta del proyecto mostrará una barra de progreso automática.',
      ],
      tip: 'Ideal para proyectos complejos que combinan modelos de varias páginas y ferretería externa.',
      actionLabel: 'Ver mis proyectos',
      onAction: () => onNavigate('projects'),
    },
    {
      id: 'viewer3d',
      number: '04',
      title: 'Archivos locales y Visor 3D (.stl, .3mf y .gcode)',
      subtitle: 'Inspecciona tus mallas en 3D y verifica si entran en tu cama',
      icon: Box,
      highlights: [
        'En la pestaña "Archivos y 3D" de un proyecto, arrastra archivos .stl, .3mf o .gcode para guardarlos localmente en tu navegador.',
        'Pulsa "Ver 3D" para rotar y hacer zoom sobre el modelo, alternar modo Wireframe, cambiar el color del filamento y activar la cuadrícula de cama de tu impresora.',
        'El visor calcula automáticamente las medidas X × Y × Z mm y el volumen aproximado, y te avisa en rojo si la pieza supera el tamaño de tu impresora.',
        'Si subes un archivo .gcode, 3DHub extrae automáticamente el slicer, tiempo estimado, gramos y altura de capa.',
      ],
      tip: 'Presiona "Usar como portada" en la barra inferior del Visor 3D para tomar una foto exacta del modelo y asignarla al proyecto.',
    },
    {
      id: 'log-workshop',
      number: '05',
      title: 'Bitácora de impresión y Herramientas de Taller',
      subtitle: 'Registra parámetros aprendidos, calcula costos y controla tus bobinas',
      icon: Wrench,
      highlights: [
        'En la pestaña "Bitácora" de cada proyecto guarda si la impresión salió bien o falló, boquilla, altura de capa, relleno, soportes, tiempo, gramos y notas.',
        'Si vinculas una bobina de tu inventario al registrar una impresión, 3DHub descuenta automáticamente los gramos usados del peso restante.',
        'En la sección Taller tienes Calculadora de costos (filamento + electricidad + margen de fallos + ganancia), Inventario de filamentos, Perfiles de impresora y Estadísticas.',
      ],
      tip: 'Configura el tamaño real de cama y consumo (Watts) de tu impresora en Taller → Impresoras para que tanto el Visor 3D como la Calculadora usen tus datos.',
      actionLabel: 'Abrir Taller',
      onAction: () => onNavigate('workshop'),
    },
    {
      id: 'backup-extension',
      number: '06',
      title: 'Respaldos y Extensión de Chrome (Web Clipper)',
      subtitle: 'Protege tu biblioteca y guarda modelos desde internet en 1 clic',
      icon: Puzzle,
      highlights: [
        'Usa "Respaldo y datos locales" en la barra lateral para descargar una copia en .json (rápida) o .zip (con todos tus .stl/.3mf) y restaurarla cuando quieras.',
        'La carpeta extension/ del repositorio incluye la extensión "3DHub Web Clipper" para Chrome y Edge.',
        'Para instalarla: abre chrome://extensions, activa "Modo de desarrollador", pulsa "Cargar descomprimida" y selecciona la carpeta extension/.',
        'En el popup de la extensión pega la URL de tu 3DHub (por ejemplo tu link de Vercel) y guarda cualquier página 3D en 1 clic.',
      ],
      tip: 'Al importar un respaldo puedes elegir "Fusionar" para no perder tus proyectos actuales o "Reemplazar" para restaurar todo desde cero.',
      actionLabel: 'Abrir Respaldo',
      onAction: onOpenBackup,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="card-surface p-5 sm:p-6 bg-gradient-to-br from-white via-white to-brand-50/50 dark:from-surface-900 dark:via-surface-900 dark:to-brand-500/[0.08]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-brand-500/30 bg-brand-500/10 px-3 py-1 text-xs font-semibold text-brand-600 dark:text-brand-300">
              <BookOpen className="h-3.5 w-3.5" />
              Guía interactiva de 3DHub
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight text-ink-900 dark:text-ink-50">
              Domina tu flujo de impresión 3D en 5 minutos
            </h3>
            <p className="text-sm text-ink-500 dark:text-ink-300 leading-relaxed">
              3DHub une todo el recorrido de tus proyectos en un solo lugar: buscar modelos en varias webs, guardar ideas con portada y enlaces, preparar piezas y tornillos, inspeccionar archivos 3D y registrar tus resultados.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button type="button" onClick={() => onNavigate('hub')} className="btn-secondary">
              <Compass className="h-4 w-4 text-brand-500" />
              Ir al Hub
            </button>
            <button type="button" onClick={onNewProject} className="btn-primary">
              <Sparkles className="h-4 w-4" />
              Crear primer proyecto
            </button>
          </div>
        </div>

        {/* Visual 5-step flow */}
        <div className="mt-5 pt-5 border-t border-surface-200/80 dark:border-surface-700/60 grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
          {[
            { icon: Compass, label: '1. Descubrir', desc: 'Buscador multi-portal' },
            { icon: Clipboard, label: '2. Capturar', desc: 'URL + portada Ctrl+V' },
            { icon: FolderKanban, label: '3. Organizar', desc: 'Kanban + BOM' },
            { icon: Box, label: '4. Ver en 3D', desc: 'STL / 3MF y medidas' },
            { icon: FileText, label: '5. Imprimir', desc: 'Bitácora + costos' },
          ].map((flow) => {
            const Icon = flow.icon;
            return (
              <div
                key={flow.label}
                className="rounded-xl border border-surface-200 dark:border-surface-700/70 bg-white/80 dark:bg-surface-950/60 p-3 flex items-center gap-2.5"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500/15 text-brand-500 shrink-0">
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="font-bold text-ink-900 dark:text-ink-100 truncate">
                    {flow.label}
                  </div>
                  <div className="text-[11px] text-ink-400 truncate">{flow.desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive First-Steps Checklist */}
      <section className="card-surface p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-ink-900 dark:text-ink-50">
              Checklist de primeros pasos
            </h4>
            <p className="text-xs text-ink-400">
              Marca cada acción a medida que pruebas las funciones principales de 3DHub.
            </p>
          </div>
          <span className="rounded-full bg-brand-500/15 text-brand-600 dark:text-brand-300 px-3 py-1 text-xs font-bold">
            {checkedIds.length} / {STARTER_TASKS.length} ({progressPct}%)
          </span>
        </div>

        <div className="h-2 rounded-full bg-surface-100 dark:bg-surface-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-brand-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {STARTER_TASKS.map((task) => {
            const done = checkedIds.includes(task.id);
            return (
              <button
                key={task.id}
                type="button"
                onClick={() => toggleTask(task.id)}
                className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs transition cursor-pointer ${
                  done
                    ? 'border-emerald-500/35 bg-emerald-500/[0.06] text-ink-500 dark:text-ink-400 line-through'
                    : 'border-surface-200 dark:border-surface-700/70 bg-surface-50/70 dark:bg-surface-950/50 text-ink-800 dark:text-ink-100 hover:border-brand-500/40'
                }`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-md border shrink-0 transition ${
                    done
                      ? 'bg-emerald-500 border-emerald-500 text-white'
                      : 'border-surface-300 dark:border-surface-600'
                  }`}
                >
                  {done && <Check className="h-3.5 w-3.5" />}
                </span>
                <span>{task.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Detailed Step-by-step Modules */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <article key={step.id} className="card-surface p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/15 border border-brand-500/25 text-brand-500 shrink-0">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-brand-500">
                        Paso {step.number}
                      </span>
                      <h4 className="text-base font-bold text-ink-900 dark:text-ink-50 leading-snug">
                        {step.title}
                      </h4>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-ink-400">{step.subtitle}</p>

                <ul className="space-y-2 text-xs sm:text-sm text-ink-700 dark:text-ink-200">
                  {step.highlights.map((line, i) => (
                    <li key={i} className="flex items-start gap-2 leading-relaxed">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-brand-500 shrink-0" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3 pt-3 border-t border-surface-100 dark:border-surface-800">
                <div className="rounded-xl bg-brand-500/[0.08] border border-brand-500/20 px-3 py-2 text-xs text-ink-700 dark:text-ink-200">
                  <strong className="text-brand-600 dark:text-brand-300">Consejo: </strong>
                  {step.tip}
                </div>

                {step.actionLabel && step.onAction && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={step.onAction}
                      className="btn-secondary text-xs py-1.5"
                    >
                      {step.actionLabel}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </section>

      {/* Quick shortcuts & FAQs */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="card-surface p-5 lg:col-span-7 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-ink-900 dark:text-ink-50">
            <HelpCircle className="h-4 w-4 text-brand-500" />
            Preguntas frecuentes
          </div>
          <div className="space-y-2">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.q}
                  className="rounded-xl border border-surface-200 dark:border-surface-700/70 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs sm:text-sm font-semibold text-ink-900 dark:text-ink-100 hover:bg-surface-50 dark:hover:bg-surface-800/70 transition cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-ink-400 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-3.5 pb-3 text-xs text-ink-500 dark:text-ink-300 leading-relaxed border-t border-surface-100 dark:border-surface-800 pt-2">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="card-surface p-5 lg:col-span-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-ink-900 dark:text-ink-50">
              <Calculator className="h-4 w-4 text-brand-500" />
              Atajos prácticos de uso diario
            </div>
            <div className="space-y-2 text-xs text-ink-600 dark:text-ink-300">
              <div className="flex items-center justify-between gap-2 rounded-lg bg-surface-50 dark:bg-surface-950 px-3 py-2 border border-surface-200/70 dark:border-surface-800">
                <span>Pegar captura como portada</span>
                <kbd className="rounded bg-surface-200 dark:bg-surface-800 px-2 py-0.5 font-mono text-[11px] font-semibold">
                  Ctrl + V
                </kbd>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-surface-50 dark:bg-surface-950 px-3 py-2 border border-surface-200/70 dark:border-surface-800">
                <span>Mover tarjeta en Kanban (PC)</span>
                <span className="font-semibold text-brand-500">Arrastrar y soltar</span>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-surface-50 dark:bg-surface-950 px-3 py-2 border border-surface-200/70 dark:border-surface-800">
                <span>Subir modelos 3D al proyecto</span>
                <span className="font-semibold text-brand-500">.stl · .3mf · .gcode</span>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-surface-50 dark:bg-surface-950 px-3 py-2 border border-surface-200/70 dark:border-surface-800">
                <span>Respaldo con archivos incluidos</span>
                <span className="font-semibold text-brand-500">Exportar .ZIP</span>
              </div>
            </div>
          </div>

          <button type="button" onClick={onOpenBackup} className="btn-secondary w-full justify-center text-xs">
            <Download className="h-4 w-4 text-brand-500" />
            Ir a Respaldo y datos locales
          </button>
        </div>
      </section>
    </div>
  );
}
