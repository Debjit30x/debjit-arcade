/**
 * Shared portal helpers for ZeroFrame
 */

export const GENRES = ['All', 'RPG', 'Arcade', 'Strategy', 'Runner', 'Rhythm', 'Puzzle'];

export function getSiteBase() {
  const meta = document.querySelector('meta[name="site-base"]');
  return meta ? meta.getAttribute('content') || './' : './';
}

export function resolveSitePath(relPath) {
  const clean = String(relPath || '').replace(/^\/+/, '');
  return `${getSiteBase()}${clean}`;
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function loadCatalog() {
  const url = `${resolveSitePath('data/games.json')}?v=${Date.now()}`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Failed to load catalog (${res.status})`);
  }
  const payload = await res.json();
  const games = Array.isArray(payload.games) ? payload.games : [];
  games.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  return {
    site: payload.site || {
      name: 'ZEROFRAME',
      tagline: 'INSTANT BROWSER GAMES // ZERO ADS',
      url: 'https://zeroframeplay.pages.dev'
    },
    genres: Array.isArray(payload.genres) && payload.genres.length ? payload.genres : GENRES,
    games
  };
}

export function formatIndex(idx) {
  return String(idx + 1).padStart(2, '0');
}
