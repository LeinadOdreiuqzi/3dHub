import { useState } from 'react';
import { ExternalLink, Link2, Plus, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import { createId } from '../../lib/format';
import { PLATFORM_META, parseModelUrl } from '../../lib/urlExtractor';
import { useToast } from '../../hooks/useToast';
import type { ProjectLink } from '../../types/models';

interface ProjectLinksTabProps {
  projectId: string;
  links: ProjectLink[];
}

export function ProjectLinksTab({ projectId, links }: ProjectLinksTabProps) {
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const { showToast } = useToast();

  const parsed = url.trim() ? parseModelUrl(url) : null;

  const handleAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed || !parsed.valid) {
      showToast('Ingresa una URL válida (ej: https://printables.com/...).', 'warning');
      return;
    }

    const now = new Date().toISOString();
    await db.projectLinks.add({
      id: createId(),
      projectId,
      url: parsed.canonicalHref || parsed.href,
      platform: parsed.platform,
      title: title.trim() || parsed.suggestedTitle || parsed.host,
      note: note.trim() || undefined,
      createdAt: now,
    });
    await db.projects.update(projectId, { updatedAt: now });

    setUrl('');
    setTitle('');
    setNote('');
    showToast('Enlace añadido al proyecto.', 'success');
  };

  const handleDelete = async (linkId: string) => {
    await db.projectLinks.delete(linkId);
    await db.projects.update(projectId, { updatedAt: new Date().toISOString() });
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleAddLink} className="rounded-xl border border-surface-200 dark:border-surface-700/80 bg-surface-50/70 dark:bg-surface-950/60 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between text-xs font-semibold text-ink-600 dark:text-ink-300">
          <span className="inline-flex items-center gap-1.5">
            <Link2 className="h-3.5 w-3.5 text-brand-500" />
            Agregar enlace de modelo o recurso
          </span>
          {parsed?.valid && (
            <span className={`rounded border px-1.5 py-0.5 text-[10px] ${PLATFORM_META[parsed.platform].badgeBg}`}>
              {PLATFORM_META[parsed.platform].label}
            </span>
          )}
        </div>

        <input
          type="text"
          value={url}
          onChange={(e) => {
            const v = e.target.value;
            setUrl(v);
            const info = parseModelUrl(v);
            if (info.valid && info.suggestedTitle && !title.trim()) {
              setTitle(info.suggestedTitle);
            }
          }}
          placeholder="Pega una URL de MakerWorld, Printables, Thingiverse, Thangs..."
          className="input-field text-xs"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título del enlace (auto-detectado)"
            className="input-field text-xs"
          />
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Nota (ej: versión reforzada, tapa v2...)"
            className="input-field text-xs"
          />
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={!url.trim()} className="btn-primary text-xs py-1.5">
            <Plus className="h-3.5 w-3.5" />
            Añadir enlace
          </button>
        </div>
      </form>

      {links.length === 0 ? (
        <p className="text-center text-xs text-ink-400 py-6">
          Aún no hay enlaces en este proyecto. Puedes juntar links de varias páginas 3D en un solo lugar.
        </p>
      ) : (
        <div className="space-y-2">
          {links.map((link) => {
            const meta = PLATFORM_META[link.platform];
            return (
              <div
                key={link.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-surface-200 dark:border-surface-700/70 bg-white dark:bg-surface-900 p-3"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${meta.badgeBg}`}>
                      {meta.label}
                    </span>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-semibold text-ink-900 dark:text-ink-50 hover:text-brand-500 inline-flex items-center gap-1 truncate"
                    >
                      {link.title}
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </div>
                  <p className="text-[11px] text-ink-400 truncate">{link.url}</p>
                  {link.note && (
                    <p className="text-xs text-ink-600 dark:text-ink-300">{link.note}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(link.id)}
                  className="p-1.5 rounded-lg text-ink-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                  title="Eliminar enlace"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
