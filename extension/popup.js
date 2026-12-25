/**
 * 3DHub Web Clipper popup.
 * Metadata extraction strategy adapted from Printventory (MIT License, Copyright (c) 2026 Printventory).
 */

const DEFAULT_APP_URL = 'https://3dhub-ivory.vercel.app';

function extractPageMetadataInTab() {
  const getMeta = (attr, val) => {
    const el = document.querySelector(`meta[${attr}="${val}"]`);
    return el ? el.getAttribute('content')?.trim() || '' : '';
  };

  let title =
    getMeta('property', 'og:title') ||
    document.querySelector('main h1, article h1, h1')?.textContent?.trim() ||
    document.title ||
    '';

  let designer = '';
  let license = '';
  let notes = getMeta('property', 'og:description') || getMeta('name', 'description') || '';

  const ldScripts = document.querySelectorAll('script[type="application/ld+json"]');
  for (const sc of ldScripts) {
    try {
      const parsed = JSON.parse(sc.textContent || '{}');
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const node of items) {
        if (node?.name && !title) title = String(node.name).trim();
        if (node?.author) {
          designer = typeof node.author === 'string' ? node.author : node.author.name || '';
        }
        if (node?.license && !license) license = String(node.license);
        if (node?.description && !notes) notes = String(node.description).slice(0, 300);
      }
    } catch {
      // ignore invalid json-ld
    }
  }

  return {
    url: window.location.href,
    title: title
      .replace(
        /\s*[|–·-]\s*(Printables|MakerWorld|Creality\s*Cloud|Thingiverse|Thangs|Cults3D|MyMiniFactory).*$/i,
        ''
      )
      .trim(),
    designer: designer.trim(),
    license: license.trim(),
    notes: notes.slice(0, 300).trim(),
  };
}

document.addEventListener('DOMContentLoaded', async () => {
  const appUrlEl = document.getElementById('appUrl');
  const titleEl = document.getElementById('title');
  const urlEl = document.getElementById('url');
  const designerEl = document.getElementById('designer');
  const licenseEl = document.getElementById('license');
  const notesEl = document.getElementById('notes');
  const statusEl = document.getElementById('status');
  const sendBtn = document.getElementById('sendBtn');

  const stored = await chrome.storage.local.get(['threeDHubUrl']);
  appUrlEl.value = stored.threeDHubUrl || DEFAULT_APP_URL;

  appUrlEl.addEventListener('change', () => {
    chrome.storage.local.set({ threeDHubUrl: appUrlEl.value.trim() || DEFAULT_APP_URL });
  });

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id && tab.url && /^https?:\/\//i.test(tab.url)) {
    urlEl.value = tab.url;
    titleEl.value = tab.title || '';
    try {
      const [{ result }] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: extractPageMetadataInTab,
      });
      if (result) {
        if (result.url) urlEl.value = result.url;
        if (result.title) titleEl.value = result.title;
        if (result.designer) designerEl.value = result.designer;
        if (result.license) licenseEl.value = result.license;
        if (result.notes) notesEl.value = result.notes;
      }
    } catch {
      // fallback to basic tab url/title
    }
  }

  sendBtn.addEventListener('click', async () => {
    const base = (appUrlEl.value.trim() || DEFAULT_APP_URL).replace(/\/$/, '');
    await chrome.storage.local.set({ threeDHubUrl: base });

    const params = new URLSearchParams();
    if (urlEl.value.trim()) params.set('captureUrl', urlEl.value.trim());
    if (titleEl.value.trim()) params.set('captureTitle', titleEl.value.trim());
    if (designerEl.value.trim()) params.set('captureDesigner', designerEl.value.trim());
    if (licenseEl.value.trim()) params.set('captureLicense', licenseEl.value.trim());
    if (notesEl.value.trim()) params.set('captureNotes', notesEl.value.trim());

    await chrome.tabs.create({ url: `${base}/?${params.toString()}` });
    statusEl.textContent = 'Abierto en 3DHub.';
    window.close();
  });
});
