import {
  escapeHtml,
  initNavToggle,
  loadCatalog,
  resolveSitePath
} from './common.js';

const state = {
  games: [],
  current: null,
  viewMode: window.innerWidth <= 760 ? 'mobile' : 'desktop'
};

function getRequestedSlug() {
  const params = new URLSearchParams(window.location.search);
  return (params.get('game') || '').trim();
}

function setViewMode(mode) {
  state.viewMode = mode === 'mobile' ? 'mobile' : 'desktop';
  const stage = document.getElementById('theater-stage');
  const btnDesktop = document.getElementById('btn-view-desktop');
  const btnMobile = document.getElementById('btn-view-mobile');
  const statusLeft = document.getElementById('stage-status-left');

  if (stage) {
    stage.classList.toggle('view-desktop', state.viewMode === 'desktop');
    stage.classList.toggle('view-mobile', state.viewMode === 'mobile');
  }
  if (btnDesktop) {
    const active = state.viewMode === 'desktop';
    btnDesktop.classList.toggle('is-active', active);
    btnDesktop.setAttribute('aria-pressed', String(active));
  }
  if (btnMobile) {
    const active = state.viewMode === 'mobile';
    btnMobile.classList.toggle('is-active', active);
    btnMobile.setAttribute('aria-pressed', String(active));
  }
  if (statusLeft) {
    statusLeft.textContent =
      state.viewMode === 'mobile' ? 'VIEWPORT: MOBILE 9:16' : 'VIEWPORT: DESKTOP 16:9';
  }
}

function updateFullscreenButton() {
  const btn = document.getElementById('btn-fullscreen');
  if (!btn) return;
  const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  btn.textContent = isFs ? 'EXIT FULLSCREEN' : 'FULLSCREEN';
  btn.classList.toggle('is-active', isFs);
}

async function toggleFullscreen() {
  const stage = document.getElementById('theater-stage');
  const iframe = document.getElementById('game-frame');
  if (!stage) return;

  const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  try {
    if (isFs) {
      if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    } else if (stage.requestFullscreen) {
      await stage.requestFullscreen();
    } else if (stage.webkitRequestFullscreen) {
      stage.webkitRequestFullscreen();
    } else if (iframe && iframe.requestFullscreen) {
      await iframe.requestFullscreen();
    }
  } catch {
    // Some embedded mobile browsers restrict programmatic fullscreen.
  }
}

function renderQuickSwitch() {
  const strip = document.getElementById('switcher-strip');
  if (!strip) return;

  strip.innerHTML = state.games
    .map((game) => {
      const isCurrent = state.current && state.current.slug === game.slug;
      const href = `./?game=${encodeURIComponent(game.slug)}`;
      const coverSrc = resolveSitePath(game.cover);
      return `
        <a
          class="switcher-item${isCurrent ? ' is-active' : ''}"
          href="${href}"
          data-slug="${escapeHtml(game.slug)}"
          aria-current="${isCurrent ? 'true' : 'false'}"
        >
          <img
            class="switcher-thumb"
            src="${escapeHtml(coverSrc)}"
            alt="${escapeHtml(game.title)} thumbnail"
            loading="lazy"
            width="640"
            height="360"
          />
          <div class="switcher-meta">
            <span class="switcher-genre">${isCurrent ? 'PLAYING // ' : ''}${escapeHtml(game.genre)}</span>
            <span class="switcher-title">${escapeHtml(game.title)}</span>
          </div>
        </a>
      `;
    })
    .join('');

  strip.querySelectorAll('.switcher-item').forEach((link) => {
    link.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const slug = link.getAttribute('data-slug');
      if (!slug || (state.current && state.current.slug === slug)) return;
      const nextUrl = `./?game=${encodeURIComponent(slug)}`;
      window.history.pushState({ slug }, '', nextUrl);
      selectGame(slug);
    });
  });
}

function selectGame(slug) {
  const visible = state.games;
  const target = slug
    ? visible.find((g) => g.slug === slug)
    : visible.find((g) => g.featured) || visible[0];

  const titleEl = document.getElementById('player-title');
  const genreEl = document.getElementById('player-genre');
  const slugEl = document.getElementById('topbar-game-slug');
  const descEl = document.getElementById('dossier-desc');
  const tagsEl = document.getElementById('dossier-tags');
  const desktopEl = document.getElementById('controls-desktop');
  const mobileEl = document.getElementById('controls-mobile');
  const overlay = document.getElementById('stage-overlay');
  const overlayText = document.getElementById('stage-overlay-text');
  const iframe = document.getElementById('game-frame');

  if (!target) {
    state.current = null;
    document.title = 'GAME NOT FOUND — DEBJIT ARCADE';
    if (titleEl) titleEl.textContent = 'GAME NOT FOUND';
    if (genreEl) genreEl.textContent = '404';
    if (slugEl) slugEl.textContent = `UNKNOWN SLUG: ${slug || 'NONE'}`;
    if (descEl) descEl.textContent = 'The requested game slug could not be found in the catalog. Pick a title from the quick-switch bar below.';
    if (tagsEl) tagsEl.innerHTML = '';
    if (desktopEl) desktopEl.textContent = '—';
    if (mobileEl) mobileEl.textContent = '—';
    if (iframe) iframe.src = 'about:blank';
    if (overlay && overlayText) {
      overlay.hidden = false;
      overlayText.textContent = `TITLE "${slug}" NOT FOUND. SELECT A GAME BELOW.`;
    }
    renderQuickSwitch();
    return;
  }

  state.current = target;
  document.title = `${target.title.toUpperCase()} — DEBJIT ARCADE`;

  if (titleEl) titleEl.textContent = target.title;
  if (genreEl) genreEl.textContent = target.genre;
  if (slugEl) slugEl.textContent = `BUILD // ${target.slug}`;
  if (descEl) descEl.textContent = target.description || '';
  if (tagsEl) {
    const tags = Array.isArray(target.tags) ? target.tags : [];
    tagsEl.innerHTML = [
      `<span class="tag tag-solid">${escapeHtml(target.genre)}</span>`,
      ...tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`),
      `<span class="tag">ZERO ADS</span>`
    ].join('');
  }
  if (desktopEl) desktopEl.textContent = target.controls?.desktop || 'Keyboard and mouse controls.';
  if (mobileEl) mobileEl.textContent = target.controls?.mobile || 'Touch and drag controls.';

  if (overlay && overlayText) {
    overlay.hidden = false;
    overlayText.textContent = `LOADING ${target.title.toUpperCase()}...`;
  }

  if (iframe) {
    iframe.title = `${target.title} — Playable Build`;
    iframe.src = resolveSitePath(target.path);
  }

  renderQuickSwitch();
}

async function init() {
  initNavToggle();
  setViewMode(state.viewMode);

  const iframe = document.getElementById('game-frame');
  const overlay = document.getElementById('stage-overlay');

  if (iframe && overlay) {
    iframe.addEventListener('load', () => {
      if (state.current && iframe.src && !iframe.src.endsWith('about:blank')) {
        overlay.hidden = true;
        try {
          iframe.focus();
        } catch {
          // ignore
        }
      }
    });
  }

  const btnDesktop = document.getElementById('btn-view-desktop');
  const btnMobile = document.getElementById('btn-view-mobile');
  const btnReload = document.getElementById('btn-reload');
  const btnFullscreen = document.getElementById('btn-fullscreen');

  if (btnDesktop) btnDesktop.addEventListener('click', () => setViewMode('desktop'));
  if (btnMobile) btnMobile.addEventListener('click', () => setViewMode('mobile'));
  if (btnReload) {
    btnReload.addEventListener('click', () => {
      if (!state.current || !iframe) return;
      if (overlay) overlay.hidden = false;
      iframe.src = `${resolveSitePath(state.current.path)}?r=${Date.now()}`;
    });
  }
  if (btnFullscreen) btnFullscreen.addEventListener('click', toggleFullscreen);

  document.addEventListener('fullscreenchange', updateFullscreenButton);
  document.addEventListener('webkitfullscreenchange', updateFullscreenButton);

  window.addEventListener('keydown', (e) => {
    if (
      e.key.toLowerCase() === 'f' &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      document.activeElement?.tagName !== 'INPUT' &&
      document.activeElement?.tagName !== 'TEXTAREA'
    ) {
      e.preventDefault();
      toggleFullscreen();
    }
  });

  window.addEventListener('popstate', () => {
    selectGame(getRequestedSlug());
  });

  try {
    const catalog = await loadCatalog();
    state.games = catalog.games.filter((g) => !g.hidden);
    const requested = getRequestedSlug();
    if (!requested && state.games.length) {
      const initial = state.games.find((g) => g.featured) || state.games[0];
      window.history.replaceState({ slug: initial.slug }, '', `./?game=${encodeURIComponent(initial.slug)}`);
      selectGame(initial.slug);
    } else {
      selectGame(requested);
    }
  } catch (err) {
    const overlayText = document.getElementById('stage-overlay-text');
    if (overlay && overlayText) {
      overlay.hidden = false;
      overlayText.textContent = `CATALOG ERROR: ${err.message}`;
    }
  }
}

init();
