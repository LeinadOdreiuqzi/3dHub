/**
 * Smart 3D portal URL detector & metadata parser.
 * Portions adapted from Printventory (MIT License, Copyright (c) 2026 Printventory).
 */

import type { PlatformId } from '../types/models';

export interface PlatformMeta {
  id: PlatformId;
  label: string;
  color: string;
  badgeBg: string;
}

export const PLATFORM_META: Record<PlatformId, PlatformMeta> = {
  printables: { id: 'printables', label: 'Printables', color: '#fa6831', badgeBg: 'bg-orange-500/15 text-orange-500 border-orange-500/25' },
  makerworld: { id: 'makerworld', label: 'MakerWorld', color: '#00ae42', badgeBg: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/25' },
  crealitycloud: { id: 'crealitycloud', label: 'Creality Cloud', color: '#0ea5e9', badgeBg: 'bg-sky-500/15 text-sky-500 border-sky-500/25' },
  thingiverse: { id: 'thingiverse', label: 'Thingiverse', color: '#248bfb', badgeBg: 'bg-blue-500/15 text-blue-500 border-blue-500/25' },
  thangs: { id: 'thangs', label: 'Thangs', color: '#7c3aed', badgeBg: 'bg-violet-500/15 text-violet-400 border-violet-500/25' },
  cults3d: { id: 'cults3d', label: 'Cults3D', color: '#8b5cf6', badgeBg: 'bg-purple-500/15 text-purple-400 border-purple-500/25' },
  myminifactory: { id: 'myminifactory', label: 'MyMiniFactory', color: '#14b8a6', badgeBg: 'bg-teal-500/15 text-teal-400 border-teal-500/25' },
  yeggi: { id: 'yeggi', label: 'Yeggi', color: '#eab308', badgeBg: 'bg-yellow-500/15 text-yellow-500 border-yellow-500/25' },
  github: { id: 'github', label: 'GitHub', color: '#64748b', badgeBg: 'bg-slate-500/15 text-slate-400 border-slate-500/25' },
  custom: { id: 'custom', label: 'Web', color: '#64748b', badgeBg: 'bg-slate-500/15 text-slate-400 border-slate-500/25' },
};

export interface ParsedModelUrl {
  valid: boolean;
  href: string;
  canonicalHref: string;
  host: string;
  platform: PlatformId;
  catalogId: string | null;
  suggestedTitle: string | null;
  isModelPage: boolean;
}

export function slugToTitle(slug: string | null | undefined): string | null {
  if (!slug) return null;
  let raw = String(slug).replace(/\+/g, ' ');
  try {
    raw = decodeURIComponent(raw);
  } catch {
    // keep raw
  }
  const cleaned = raw
    .replace(/\.[a-z0-9]{1,5}$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return null;
  return cleaned
    .split(' ')
    .map((word) => (word.length > 0 ? word[0].toUpperCase() + word.slice(1) : word))
    .join(' ');
}

export function normalizeLicense(text: string | null | undefined): string | null {
  if (!text) return null;
  const trimmed = String(text).replace(/\s+/g, ' ').trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (/standard digital file|personal use|non[-\s]?commercial/.test(lower)) return 'Uso personal';
  if (/creative commons|cc[-\s]?by|cc0/.test(lower)) return 'Creative Commons';
  if (/commercial/.test(lower)) return 'Uso comercial permitido';
  return trimmed.slice(0, 120);
}

export function normalizeUrlInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(trimmed)) return `https://${trimmed}`;
  return trimmed;
}

export function parseModelUrl(rawInput: string): ParsedModelUrl {
  const normalized = normalizeUrlInput(rawInput);
  let u: URL;
  try {
    u = new URL(normalized);
  } catch {
    return {
      valid: false,
      href: rawInput.trim(),
      canonicalHref: rawInput.trim(),
      host: '',
      platform: 'custom',
      catalogId: null,
      suggestedTitle: null,
      isModelPage: false,
    };
  }

  const host = u.hostname.toLowerCase();
  const pathname = u.pathname;
  const base: ParsedModelUrl = {
    valid: true,
    href: u.href,
    canonicalHref: u.href,
    host,
    platform: 'custom',
    catalogId: null,
    suggestedTitle: null,
    isModelPage: false,
  };

  if (host.includes('makerworld.com')) {
    base.platform = 'makerworld';
    const m = pathname.match(/^((?:\/[a-z]{2})?\/models\/(\d+)(?:-([^/?#]+))?)/i);
    if (m) {
      base.catalogId = m[2];
      base.suggestedTitle = slugToTitle(m[3]) || `Modelo MakerWorld #${m[2]}`;
      base.isModelPage = true;
      base.canonicalHref = u.origin + m[1];
    }
    return base;
  }

  if (host.includes('printables.com')) {
    base.platform = 'printables';
    const m = pathname.match(/^((?:\/[a-z]{2})?\/(?:prints|model)\/(\d+)(?:-([^/?#]+))?)/i);
    if (m) {
      base.catalogId = m[2];
      base.suggestedTitle = slugToTitle(m[3]) || `Modelo Printables #${m[2]}`;
      base.isModelPage = true;
      base.canonicalHref = u.origin + m[1];
    }
    return base;
  }

  if (host.includes('crealitycloud.com')) {
    base.platform = 'crealitycloud';
    const m = pathname.match(/\/model-detail\/([^/?#]+)/i);
    if (m) {
      base.isModelPage = true;
      base.catalogId = m[1];
      const slugMatch = m[1].match(/^[a-f0-9]{16,}$/i) ? null : m[1];
      base.suggestedTitle = slugMatch ? slugToTitle(slugMatch) : `Modelo Creality Cloud`;
      base.canonicalHref = `${u.origin}/model-detail/${m[1]}`;
    }
    return base;
  }

  if (host.includes('thingiverse.com')) {
    base.platform = 'thingiverse';
    const m = pathname.match(/\/thing[:/](\d+)/i);
    if (m) {
      base.catalogId = m[1];
      base.suggestedTitle = `Thingiverse #${m[1]}`;
      base.isModelPage = true;
      base.canonicalHref = `${u.origin}/thing:${m[1]}`;
    }
    return base;
  }

  if (host.includes('thangs.com')) {
    base.platform = 'thangs';
    const m = pathname.match(/\/(?:model|design|3d-model)\/([^/?#]+)/i);
    if (m) {
      base.isModelPage = true;
      // Strip trailing numeric IDs common on Thangs slugs (e.g. phone-stand-123456)
      const cleanedSlug = m[1].replace(/-\d{5,}$/, '');
      base.suggestedTitle = slugToTitle(cleanedSlug);
    }
    return base;
  }

  if (host.includes('cults3d.com')) {
    base.platform = 'cults3d';
    const m = pathname.match(/\/(?:3d-model|design)\/(?:[^/]+\/)?([^/?#]+)/i);
    if (m) {
      base.isModelPage = true;
      base.suggestedTitle = slugToTitle(m[1]);
    }
    return base;
  }

  if (host.includes('myminifactory.com')) {
    base.platform = 'myminifactory';
    const m = pathname.match(/\/object\/([^/?#]+)/i);
    if (m) {
      base.isModelPage = true;
      const cleanedSlug = m[1].replace(/^3d-print-/, '').replace(/-\d+$/, '');
      base.suggestedTitle = slugToTitle(cleanedSlug);
    }
    return base;
  }

  if (host.includes('yeggi.com')) {
    base.platform = 'yeggi';
    const m = pathname.match(/\/q\/([^/?#]+)/i);
    if (m) base.suggestedTitle = slugToTitle(m[1]);
    return base;
  }

  if (host.includes('github.com')) {
    base.platform = 'github';
    const parts = pathname.split('/').filter(Boolean);
    if (parts.length >= 2) {
      base.suggestedTitle = slugToTitle(parts[1]);
    }
    return base;
  }

  // Fallback: last meaningful path segment
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length > 0) {
    base.suggestedTitle = slugToTitle(segments[segments.length - 1]);
  }
  return base;
}

export function buildSearchUrl(template: string, query: string): string {
  const encoded = encodeURIComponent(query.trim());
  if (template.includes('{query}')) {
    return template.replace(/\{query\}/g, encoded);
  }
  return template;
}
