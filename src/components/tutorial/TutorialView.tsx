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
  ExternalLink,
  FileText,
  FolderKanban,
  HelpCircle,
  Printer,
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
  { id: 'search', label: 'Hacer tu primera búsqueda multi-portal en el Hub (incluye Creality Cloud)' },
  { id: 'project', label: 'Crear un proyecto pegando un enlace y una portada con Ctrl+V' },
  { id: 'bom', label: 'Agregar piezas 3D o tornillos en la pestaña Piezas / BOM' },
  { id: 'viewer', label: 'Subir un .stl, .3mf o .cxprj y probar el Visor 3D + "Abrir en Creality Print"' },
  { id: 'printer', label: 'Configurar tu impresora Creality (cama y IP web opcional) en Taller → Impresoras' },
  { id: 'backup', label: 'Probar Respaldo y datos locales (.json o .zip)' },
];

const FAQS = [
  {
    q: '¿Cómo abro mis modelos directamente en Creality Print en 1 clic?',
    a: 'Como 3DHub es una app web, usa la asociación de Windows + Chrome/Edge: 1) En Windows asocia .stl, .3mf y .cxprj con Creality Print (Clic derecho → Abrir con → Creality Print → Siempre). 2) En 3DHub pulsa "Abrir en Creality Print" en un archivo; en el aviso de descarga del navegador haz clic derecho y activa "Abrir siempre archivos de este tipo". Desde ese momento se abrirán solos en Creality Print.',
  },
  {
    q: '¿Dónde se guardan mis proyectos y archivos 3D?',
    a: 'Todo se guarda localmente en tu navegador (IndexedDB). No necesitas cuentas ni pagar servidores, y funciona incluso sin internet. Para mover tus datos entre PC y celular o guardar una copia segura, usa "Respaldo y datos locales" (.json o .zip).',
  },
  {
    q: 'Al buscar en varios portales a la vez solo se abre una pestaña, ¿por qué?',
    a: 'Por seguridad, Chrome y Edge bloquean múltiples pestañas emergentes la primera vez. Permite "ventanas emergentes" para 3DHub en el ícono de la barra de direcciones, o haz clic directo en los accesos individuales que aparecen debajo del buscador.',
  },
  {
    q: '¿Qué diferencia hay entre el respaldo .json y el .zip?',
    a: 'El respaldo .json es muy liviano y guarda proyectos, enlaces, portadas, BOM, bitácora, atajos, filamentos e impresoras. El respaldo .zip incluye todo eso más todos los archivos .stl, .3mf, .cxprj y .gcode que hayas subido.',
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
      subtitle: 'Encuentra modelos en segundos sin repetir la búsqueda pestaña por pestaña',
      icon: Compass,
      highlights: [
        'Escribe lo que quieres imprimir una sola vez en "Buscador Multi-Portal 3D" (Printables, MakerWorld, Creality Cloud, Thangs, Thingiverse, Cults3D, Yeggi y MyMiniFactory).',
        'Activa o desactiva portales tocando sus etiquetas, o usa los presets rápidos: Favoritos, Gratis o Todos.',
        'Personaliza el panel inferior con tus páginas, calculadoras o guías; puedes filtrarlas por categoría, marcarlas como favoritas y reordenarlas con las flechas.',
      ],
      tip: 'Si ya encontraste un modelo navegando, pega su URL en "Captura rápida por enlace" debajo del buscador para crear el proyecto en 1 clic.',
      actionLabel: 'Ir al Hub',
      onAction: () => onNavigate('hub'),
    },
    {
      id: 'projects',
      number: '02',
      title: 'Organizar proyectos en Kanban y Galería',
      subtitle: 'De idea suelta a pieza terminada, con múltiples enlaces y portada instantánea',
      icon: FolderKanban,
      highlights: [
        'Al pegar una URL de Printables, MakerWorld, Creality Cloud, Thingiverse, Thangs, Cults3D o MyMiniFactory, 3DHub detecta automáticamente la plataforma y sugiere el título.',
        'Pega cualquier imagen directamente con Ctrl+V dentro de "Nuevo proyecto" o de la ficha abierta para usarla como portada sin descargarla.',
        'Arrastra tarjetas entre columnas en Kanban (Idea → Por preparar → En cola → Imprimiendo → Terminado) o usa el selector rápido en cada tarjeta desde el celular.',
        'Dentro de "Resumen y Enlaces" puedes sumar varios links de distintas webs a un mismo proyecto y pulsar "Guardar cambios" cuando edites sus datos.',
      ],
      tip: 'Usa la barra de filtros en Proyectos para combinar texto, material (PLA, PETG, TPU, Resina), prioridad, portal y etiquetas (y presiona Esc para cerrar cualquier ficha).',
      actionLabel: 'Crear un proyecto',
      onAction: onNewProject,
    },
    {
      id: 'bom',
      number: '03',
      title: 'Lista de piezas y hardware extra (BOM)',
      subtitle: 'Controla qué falta imprimir y qué tornillos o imanes necesitas comprar',
      icon: CheckSquare,
      highlights: [
        'Abre cualquier proyecto y selecciona la pestaña "Piezas / BOM".',
        'Clasifica cada ítem como Pieza 3D (partes a imprimir), Hardware / Insumo (tornillos M3, imanes, insertos) o Tarea (lijar, pegar, pintar).',
        'Indica la cantidad (ej: ×4) y marca cada elemento al completarlo; la tarjeta mostrará una barra de progreso automática.',
      ],
      tip: 'Ideal para proyectos multi-pieza que mezclan modelos de distintas páginas y ferretería externa.',
      actionLabel: 'Ver mis proyectos',
      onAction: () => onNavigate('projects'),
    },
    {
      id: 'viewer3d',
      number: '04',
      title: 'Archivos locales y Visor 3D (.stl, .3mf, .cxprj y .gcode)',
      subtitle: 'Inspecciona tus mallas en 3D y verifica si entran en tu cama de impresión',
      icon: Box,
      highlights: [
        'En la pestaña "Archivos y 3D" de un proyecto, arrastra archivos .stl, .3mf, .cxprj (proyectos de Creality Print) o .gcode para guardarlos localmente en tu navegador.',
        'Pulsa "Ver 3D" en cualquier .stl o .3mf para rotar y acercar el modelo, activar Wireframe, cambiar el color del filamento y ver la cuadrícula real de tu cama.',
        'El visor mide automáticamente la pieza (X × Y × Z mm y volumen aproximado) y muestra un aviso rojo si excede el tamaño de tu impresora.',
        'Si subes un .gcode, 3DHub lee automáticamente el slicer, tiempo estimado, gramos y altura de capa.',
      ],
      tip: 'Pulsa "Usar como portada" en la barra inferior del Visor 3D para sacar una foto del modelo y asignarla como miniatura del proyecto.',
    },
    {
      id: 'creality',
      number: '05',
      title: 'Enlazar 3DHub con Creality Print e impresoras Creality',
      subtitle: 'Abre tus modelos directo en Creality Print en 1 clic y accede al panel Wi-Fi',
      icon: Printer,
      highlights: [
        'Paso A (Windows — solo una vez): haz clic derecho sobre cualquier .stl, .3mf o .cxprj → Abrir con → Elegir otra aplicación → Creality Print → Siempre.',
        'Paso B (Chrome / Edge — solo una vez): en un proyecto abre "Archivos y 3D" y pulsa "Abrir en Creality Print"; en la descarga del navegador haz clic derecho y activa "Abrir siempre archivos de este tipo".',
        'Desde ese momento, cada clic en "Abrir en Creality Print" dentro de 3DHub abrirá el archivo directamente en Creality Print.',
        'Si tu impresora Creality tiene Wi-Fi (K1, K1C, K1 Max, Ender-3 V3, Nebula/Sonic Pad), guarda su IP local en Taller → Impresoras (ej: http://192.168.1.50) para abrir su cámara y panel web en 1 clic desde cada proyecto.',
      ],
      tip: 'En Taller → Impresoras incluimos presets rápidos de Creality (K1/K1C, K1 Max, Ender-3 V3 y Creality Hi) y botón de lápiz para editar tu impresora principal.',
      actionLabel: 'Configurar mi impresora',
      onAction: () => onNavigate('workshop'),
    },
    {
      id: 'log-workshop',
      number: '06',
      title: 'Bitácora técnica, Taller, Respaldos y Extensión Chrome',
      subtitle: 'Registra parámetros, calcula costos, protege tus datos y captura desde la web',
      icon: Wrench,
      highlights: [
        'En la pestaña "Bitácora" anota resultado (Éxito/Parcial/Falló), material, boquilla, capa, relleno, soportes, tiempo, gramos y notas; si eliges una bobina, descuenta los gramos automáticamente.',
        'En Taller tienes Calculadora de costos (filamento + luz + margen de fallos + ganancia), Filamentos con catálogo oficial de 12 marcas (Printalot, Filanova, Grilon3, GST3D, Makerton, FilAr, Creality, Elegoo, Bambu Lab, eSUN) y muestras visuales Silk/Mate/Bicolor, Impresoras y Estadísticas.',
        'En "Respaldo y datos locales" descarga copias en .json (rápida) o .zip (con todos tus archivos .stl/.3mf/.cxprj/.gcode) y restáuralas con opción Fusionar o Reemplazar.',
        'Para capturar páginas 3D en 1 clic desde Chrome/Edge, carga la carpeta extension/ del repositorio en chrome://extensions (Modo desarrollador → Cargar descomprimida); ya apunta a tu web en Vercel.',
      ],
      tip: 'Haz un respaldo .zip cada cierto tiempo si guardas muchos modelos locales y piensas limpiar datos del navegador.',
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
              Domina tu flujo de impresión 3D con Creality Print en 5 minutos
            </h3>
            <p className="text-sm text-ink-500 dark:text-ink-300 leading-relaxed">
              3DHub une todo el recorrido de tus proyectos en un solo lugar: buscar modelos en múltiples portales, guardar ideas con portada y enlaces, preparar piezas y tornillos, inspeccionar archivos 3D, abrirlos en Creality Print y registrar tus resultados.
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
            { icon: Box, label: '4. Ver en 3D', desc: 'STL / 3MF y Creality' },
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
                <span>Cerrar ventanas o ficha abierta</span>
                <kbd className="rounded bg-surface-200 dark:bg-surface-800 px-2 py-0.5 font-mono text-[11px] font-semibold">
                  Esc
                </kbd>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-surface-50 dark:bg-surface-950 px-3 py-2 border border-surface-200/70 dark:border-surface-800">
                <span>Formatos admitidos</span>
                <span className="font-semibold text-brand-500">.stl · .3mf · .cxprj · .gcode</span>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-surface-50 dark:bg-surface-950 px-3 py-2 border border-surface-200/70 dark:border-surface-800">
                <span>Enviar archivo a Creality Print</span>
                <span className="inline-flex items-center gap-1 font-semibold text-brand-500">
                  <ExternalLink className="h-3 w-3" /> 1 clic
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-surface-50 dark:bg-surface-950 px-3 py-2 border border-surface-200/70 dark:border-surface-800">
                <span>Extensión Web Clipper (Chrome)</span>
                <span className="inline-flex items-center gap-1 font-semibold text-brand-500">
                  <Puzzle className="h-3 w-3" /> extension/
                </span>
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
