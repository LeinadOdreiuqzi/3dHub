import { useState } from 'react';
import { ExternalLink, Link2, Search, Sparkles, Star, Zap } from 'lucide-react';
import { db } from '../../db/database';
import { buildSearchUrl } from '../../lib/urlExtractor';
import { useToast } from '../../hooks/useToast';
import type { Shortcut } from '../../types/models';

interface MultiPortalSearchProps {
  shortcuts: Shortcut[];
  onQuickCaptureUrl: (url: string) => void;
}

export function MultiPortalSearch({ shortcuts, onQuickCaptureUrl }: MultiPortalSearchProps) {
  const [query, setQuery] = useState('');
  const [captureUrl, setCaptureUrl] = useState('');
  const [recentQuery, setRecentQuery] = useState('');
  const { showToast } = useToast();

  const searchablePortals = shortcuts
    .filter((s) => Boolean(s.searchUrlTemplate))
    .sort((a, b) => a.order - b.order);

  const activePortals = searchablePortals.filter((s) => s.activeInSearch);

  const togglePortal = async (portal: Shortcut) => {
    await db.shortcuts.update(portal.id, { activeInSearch: !portal.activeInSearch });
  };

  const applyPreset = async (preset: 'all' | 'free' | 'favorites') => {
    await db.transaction('rw', db.shortcuts, async () => {
      for (const portal of searchablePortals) {
        let active = false;
        if (preset === 'all') active = true;
        if (preset === 'free') active = Boolean(portal.isFreeFriendly);
        if (preset === 'favorites') active = portal.isFavorite;
        await db.shortcuts.update(portal.id, { activeInSearch: active });
      }
    });
    const labels = { all: 'Todos', free: 'Gratis', favorites: 'Favoritos' };
    showToast(`Preset aplicado: ${labels[preset]}`, 'info');
  };

  const handleLaunchSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      showToast('Escribe qué modelo quieres buscar primero.', 'warning');
      return;
    }
    if (activePortals.length === 0) {
      showToast('Selecciona al menos un portal para lanzar la búsqueda.', 'warning');
      return;
    }

    setRecentQuery(trimmed);
    let opened = 0;
    for (const portal of activePortals) {
      if (!portal.searchUrlTemplate) continue;
      const targetUrl = buildSearchUrl(portal.searchUrlTemplate, trimmed);
      // Do not pass 'noopener' in features string because modern browsers return null even on success
      const win = window.open(targetUrl, '_blank');
      if (win) {
        try {
          win.opener = null;
        } catch {
          // ignore cross-origin restrictions
        }
        opened++;
      }
    }

    if (opened < activePortals.length) {
      const blocked = activePortals.length - opened;
      showToast(
        `Se ${opened === 1 ? 'abrió 1 pestaña' : `abrieron ${opened} pestañas`} y el navegador bloqueó ${blocked}. Permite pop-ups para 3DHub o usa los accesos directos de abajo.`,
        'warning'
      );
    } else {
      showToast(`Búsqueda abierta en ${opened} ${opened === 1 ? 'portal' : 'portales'}.`, 'success');
    }
  };

  const handleCaptureSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = captureUrl.trim();
    if (!trimmed) return;
    onQuickCaptureUrl(trimmed);
    setCaptureUrl('');
  };

  const activeSearchTerm = query.trim() || recentQuery;

  return (
    <section className="space-y-4">
      <div className="card-surface p-5 sm:p-6 bg-gradient-to-br from-white via-white to-brand-50/40 dark:from-surface-900 dark:via-surface-900 dark:to-brand-500/[0.06]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-500/15 text-brand-500">
              <Search className="h-4 w-4" />
            </span>
            <h3 className="text-base font-bold text-ink-900 dark:text-ink-50">
              Buscador Multi-Portal 3D
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-ink-400 mr-1">Presets:</span>
            <button
              type="button"
              onClick={() => applyPreset('favorites')}
              className="inline-flex items-center gap-1 rounded-md border border-surface-200 dark:border-surface-700 px-2 py-1 hover:border-brand-500/50 hover:text-brand-500 transition cursor-pointer"
            >
              <Star className="h-3 w-3" /> Favoritos
            </button>
            <button
              type="button"
              onClick={() => applyPreset('free')}
              className="inline-flex items-center gap-1 rounded-md border border-surface-200 dark:border-surface-700 px-2 py-1 hover:border-brand-500/50 hover:text-brand-500 transition cursor-pointer"
            >
              <Sparkles className="h-3 w-3" /> Gratis
            </button>
            <button
              type="button"
              onClick={() => applyPreset('all')}
              className="inline-flex items-center gap-1 rounded-md border border-surface-200 dark:border-surface-700 px-2 py-1 hover:border-brand-500/50 hover:text-brand-500 transition cursor-pointer"
            >
              Todos
            </button>
          </div>
        </div>

        <form onSubmit={handleLaunchSearch} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ej: soporte auriculares, gridfinity 2x3, maceta geométrica..."
              className="input-field pl-10 pr-3.5 py-2.5 text-sm sm:text-base"
            />
          </div>
          <button type="submit" className="btn-primary py-2.5 px-5 shrink-0">
            <Zap className="h-4 w-4" />
            Buscar ({activePortals.length})
          </button>
        </form>

        <div className="mt-3.5 flex flex-wrap gap-2">
          {searchablePortals.map((portal) => {
            const active = portal.activeInSearch;
            return (
              <button
                key={portal.id}
                type="button"
                onClick={() => togglePortal(portal)}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'border-brand-500/50 bg-brand-500/12 text-ink-900 dark:text-ink-50 shadow-2xs'
                    : 'border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-950/60 text-ink-400 hover:text-ink-700 dark:hover:text-ink-200'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: portal.color, opacity: active ? 1 : 0.4 }}
                />
                {portal.name}
              </button>
            );
          })}
        </div>

        {activeSearchTerm && (
          <div className="mt-4 pt-3.5 border-t border-surface-200/70 dark:border-surface-700/60">
            <p className="text-xs text-ink-400 mb-2">
              Abrir búsqueda directa en 1 clic para{' '}
              <strong className="text-ink-700 dark:text-ink-200">“{activeSearchTerm}”</strong>:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {searchablePortals.map((portal) => (
                <a
                  key={portal.id}
                  href={buildSearchUrl(portal.searchUrlTemplate || portal.baseUrl, activeSearchTerm)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    portal.activeInSearch
                      ? 'bg-brand-500/12 text-brand-600 dark:text-brand-300 border border-brand-500/25 hover:bg-brand-500/20'
                      : 'bg-surface-100 dark:bg-surface-800 text-ink-700 dark:text-ink-200 hover:bg-brand-500/15 hover:text-brand-500'
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: portal.color }} />
                  {portal.name}
                  <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={handleCaptureSubmit}
        className="card-surface p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-ink-500 dark:text-ink-300 shrink-0">
          <Link2 className="h-4 w-4 text-brand-500" />
          <span>Captura rápida por enlace:</span>
        </div>
        <input
          type="text"
          value={captureUrl}
          onChange={(e) => setCaptureUrl(e.target.value)}
          placeholder="Pega una URL de Printables, MakerWorld, Creality Cloud, Thingiverse, Thangs..."
          className="input-field flex-1 py-1.5"
        />
        <button type="submit" disabled={!captureUrl.trim()} className="btn-secondary py-1.5 shrink-0">
          Crear proyecto
        </button>
      </form>
    </section>
  );
}
