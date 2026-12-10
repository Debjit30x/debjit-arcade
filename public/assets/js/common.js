/**
 * Shared portal helpers for Debjit Arcade
 */

export const GENRES = ['All', 'Arcade', 'Strategy', 'Runner', 'Rhythm', 'Puzzle'];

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
      name: 'DEBJIT ARCADE',
      tagline: 'INDEPENDENT WEB GAMES // ZERO ADS',
      url: 'https://debjit-arcade.pages.dev'
    },
    genres: Array.isArray(payload.genres) && payload.genres.length ? payload.genres : GENRES,
    games
  };
}

export function initNavToggle() {
  const toggle = document.getElementById('nav-toggle');
  const nav = document.getElementById('primary-nav');
  if (!toggle || !nav) return;

  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!expanded));
    nav.classList.toggle('is-open', !expanded);
    toggle.textContent = !expanded ? 'CLOSE' : 'MENU';
  });
}

export function formatIndex(idx) {
  return String(idx + 1).padStart(2, '0');
}
