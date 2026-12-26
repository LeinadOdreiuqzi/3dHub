import { BarChart3, CheckCircle2, Clock, Flame, FolderKanban } from 'lucide-react';
import { costForFilamentGrams } from '../../lib/filamentCost';
import { formatCurrency, formatDuration } from '../../lib/format';
import {
  MATERIALS,
  PROJECT_STATUSES,
  type FilamentSpool,
  type PrintLogEntry,
  type Project,
} from '../../types/models';

interface WorkshopStatsProps {
  projects: Project[];
  logs: PrintLogEntry[];
  filaments: FilamentSpool[];
}

export function WorkshopStats({ projects, logs, filaments }: WorkshopStatsProps) {
  const doneProjects = projects.filter((p) => p.status === 'done').length;
  const successLogs = logs.filter((l) => l.outcome === 'exito').length;
  const successRate = logs.length > 0 ? Math.round((successLogs / logs.length) * 100) : 0;

  const totalMinutes = logs.reduce((acc, l) => acc + (l.actualMinutes || 0), 0);
  const totalGramsLogged = logs.reduce((acc, l) => acc + (l.gramsUsed || 0), 0);

  const estimatedSpend = filaments.reduce((acc, f) => {
    const totalInitial = (f.initialWeightG || 1000) * Math.max(1, f.spoolCount ?? 1);
    const used = Math.max(0, totalInitial - f.remainingWeightG);
    return acc + costForFilamentGrams(used, f.pricePerKg);
  }, 0);

  const totalSpoolsCount = filaments.reduce((acc, f) => acc + (f.spoolCount ?? 1), 0);

  const materialCounts = MATERIALS.map((mat) => ({
    material: mat,
    count:
      logs.filter((l) => l.material === mat).length ||
      projects.filter((p) => p.materials.includes(mat)).length,
  })).filter((m) => m.count > 0);
  const maxMaterialCount = Math.max(1, ...materialCounts.map((m) => m.count));

  const maxStatusCount = Math.max(
    1,
    ...PROJECT_STATUSES.map((s) => projects.filter((p) => p.status === s.id).length)
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="card-surface p-4 space-y-1">
          <div className="flex items-center gap-2 text-xs text-ink-400">
            <FolderKanban className="h-4 w-4 text-brand-500" />
            Proyectos totales
          </div>
          <div className="text-2xl font-extrabold text-ink-900 dark:text-ink-50">
            {projects.length}
          </div>
          <div className="text-[11px] text-emerald-500 font-medium">
            {doneProjects} terminados
          </div>
        </div>

        <div className="card-surface p-4 space-y-1">
          <div className="flex items-center gap-2 text-xs text-ink-400">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            Tasa de éxito
          </div>
          <div className="text-2xl font-extrabold text-ink-900 dark:text-ink-50">
            {logs.length > 0 ? `${successRate}%` : '—'}
          </div>
          <div className="text-[11px] text-ink-400">
            {successLogs} de {logs.length} impresiones
          </div>
        </div>

        <div className="card-surface p-4 space-y-1">
          <div className="flex items-center gap-2 text-xs text-ink-400">
            <Clock className="h-4 w-4 text-sky-400" />
            Tiempo registrado
          </div>
          <div className="text-2xl font-extrabold text-ink-900 dark:text-ink-50">
            {formatDuration(totalMinutes)}
          </div>
          <div className="text-[11px] text-ink-400">
            {totalGramsLogged > 0 ? `${Math.round(totalGramsLogged)} g registrados` : 'Sin gramos aún'}
          </div>
        </div>

        <div className="card-surface p-4 space-y-1">
          <div className="flex items-center gap-2 text-xs text-ink-400">
            <Flame className="h-4 w-4 text-amber-500" />
            Consumo de bobinas
          </div>
          <div className="text-2xl font-extrabold text-ink-900 dark:text-ink-50">
            {formatCurrency(estimatedSpend)}
          </div>
          <div className="text-[11px] text-ink-400">
            {filaments.length} {filaments.length === 1 ? 'referencia' : 'referencias'} · {totalSpoolsCount}{' '}
            {totalSpoolsCount === 1 ? 'bobina' : 'bobinas'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card-surface p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-ink-900 dark:text-ink-50">
            <BarChart3 className="h-4 w-4 text-brand-500" />
            Proyectos por estado
          </div>
          <div className="space-y-2.5">
            {PROJECT_STATUSES.map((st) => {
              const count = projects.filter((p) => p.status === st.id).length;
              const pct = Math.round((count / maxStatusCount) * 100);
              return (
                <div key={st.id} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-ink-600 dark:text-ink-300 font-medium">{st.label}</span>
                    <span className="text-ink-400 font-semibold">{count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-100 dark:bg-surface-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${st.dotColor}`}
                      style={{ width: `${count > 0 ? Math.max(6, pct) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card-surface p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-ink-900 dark:text-ink-50">
            <Flame className="h-4 w-4 text-brand-500" />
            Materiales más usados
          </div>
          {materialCounts.length === 0 ? (
            <p className="text-xs text-ink-400 py-8 text-center">
              A medida que crees proyectos y registres impresiones verás aquí tus materiales principales.
            </p>
          ) : (
            <div className="space-y-2.5">
              {materialCounts.map((item) => (
                <div key={item.material} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-ink-600 dark:text-ink-300 font-semibold">
                      {item.material}
                    </span>
                    <span className="text-ink-400">{item.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-100 dark:bg-surface-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-brand-500 transition-all"
                      style={{ width: `${Math.round((item.count / maxMaterialCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
