import {
  escapeHtml,
  loadCatalog,
  resolveSitePath
} from './common.js';

const state = {
  games: [],
  current: null,
  profile: {
    device: 'desktop',
    orientation: 'landscape'
  }
};

function getRequestedSlug() {
  const params = new URLSearchParams(window.location.search);
  return (params.get('game') || '').trim();
}

function detectDeviceProfile() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const portraitMedia =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(orientation: portrait)').matches;
  const isPortrait = h > w || portraitMedia;
  const coarsePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const isTouchPrimary = (navigator.maxTouchPoints || 0) > 0 || coarsePointer;
  const isMobile = isPortrait || (isTouchPrimary && w < 900);

  return {
    device: isMobile ? 'mobile' : 'desktop',
    orientation: isPortrait ? 'portrait' : 'landscape'
  };
}

function applyViewportMode({ notifyIframe = false } = {}) {
  const profile = detectDeviceProfile();
  state.profile = profile;
  document.body.dataset.deviceMode = profile.device;
  document.body.dataset.orientation = profile.orientation;

  if (notifyIframe) {
    const iframe = document.getElementById('game-frame');
    try {
      iframe?.contentWindow?.postMessage(
        {
          type: 'DEBJIT_ARCADE_VIEWPORT',
          device: profile.device,
          orientation: profile.orientation,
          width: window.innerWidth,
          height: window.innerHeight
        },
        '*'
      );
    } catch {
      // Ignore cross-frame timing errors before load completes
    }
  }
}

function buildIframeSrc(gamePath, extraParams = {}) {
  const base = resolveSitePath(gamePath);
  const sep = base.includes('?') ? '&' : '?';
  const params = new URLSearchParams({
    device: state.profile.device,
    orientation: state.profile.orientation,
    ...extraParams
  });
  return `${base}${sep}${params.toString()}`;
}

function focusGameFrame() {
  const iframe = document.getElementById('game-frame');
  if (!iframe) return;
  try {
    iframe.focus();
    iframe.contentWindow?.focus?.();
  } catch {
    // Ignore browser focus restrictions
  }
}

function updateFullscreenButtons() {
  const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  const desktopBtn = document.getElementById('btn-fullscreen');
  const mobileBtn = document.getElementById('btn-mobile-fullscreen');

  if (desktopBtn) {
    desktopBtn.textContent = isFs ? '✕ Exit Fullscreen' : '⛶ Fullscreen';
  }
  if (mobileBtn) {
    mobileBtn.textContent = isFs ? '✕' : '⛶';
    mobileBtn.setAttribute('aria-label', isFs ? 'Exit Fullscreen' : 'Enter Fullscreen');
  }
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
    } else if (iframe?.requestFullscreen) {
      await iframe.requestFullscreen();
    }
    focusGameFrame();
  } catch {
    // Some mobile browsers (e.g. iOS Safari) restrict programmatic fullscreen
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
          class="switcher-card${isCurrent ? ' is-active' : ''}"
          href="${href}"
          data-slug="${escapeHtml(game.slug)}"
          aria-current="${isCurrent ? 'true' : 'false'}"
        >
          <img
            class="switcher-thumb"
            src="${escapeHtml(coverSrc)}"
            alt="${escapeHtml(game.title)}"
            loading="lazy"
            width="640"
            height="360"
          />
          <div class="switcher-meta">
            <span class="switcher-title">${escapeHtml(game.title)}</span>
            <span class="switcher-status">${isCurrent ? 'Playing' : escapeHtml(game.genre)}</span>
          </div>
        </a>
      `;
    })
    .join('');

  strip.querySelectorAll('.switcher-card').forEach((link) => {
    link.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const slug = link.getAttribute('data-slug');
      if (!slug || (state.current && state.current.slug === slug)) return;
      window.history.pushState({ slug }, '', `./?game=${encodeURIComponent(slug)}`);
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
  const descEl = document.getElementById('dossier-desc');
  const desktopEl = document.getElementById('controls-desktop');
  const mobileEl = document.getElementById('controls-mobile');
  const overlay = document.getElementById('stage-overlay');
  const overlayText = document.getElementById('stage-overlay-text');
  const iframe = document.getElementById('game-frame');

  if (!target) {
    state.current = null;
    document.title = 'Game Not Found — Debjit Arcade';
    if (titleEl) titleEl.textContent = 'Game Not Found';
    if (genreEl) genreEl.textContent = '404';
    if (descEl) descEl.textContent = 'The requested game could not be found. Pick another title below.';
    if (desktopEl) desktopEl.textContent = '—';
    if (mobileEl) mobileEl.textContent = '—';
    if (iframe) iframe.src = 'about:blank';
    if (overlay && overlayText) {
      overlay.hidden = false;
      overlayText.textContent = `GAME "${slug}" NOT FOUND`;
    }
    renderQuickSwitch();
    return;
  }

  state.current = target;
  document.title = `${target.title} — Debjit Arcade`;

  if (titleEl) titleEl.textContent = target.title;
  if (genreEl) genreEl.textContent = target.genre;
  if (descEl) descEl.textContent = target.description || '';
  if (desktopEl) desktopEl.textContent = target.controls?.desktop || 'Keyboard and mouse controls.';
  if (mobileEl) mobileEl.textContent = target.controls?.mobile || 'Touch and drag controls.';

  if (overlay && overlayText) {
    overlay.hidden = false;
    overlayText.textContent = `LOADING ${target.title.toUpperCase()}...`;
  }

  applyViewportMode({ notifyIframe: false });

  if (iframe) {
    iframe.title = `${target.title} — Playable Build`;
    iframe.src = buildIframeSrc(target.path);
  }

  renderQuickSwitch();
}

async function init() {
  applyViewportMode({ notifyIframe: false });

  // Dynamically re-fit iframe container on resize or orientation change without reloading
  let resizeTimer = null;
  const onViewportChange = () => {
    applyViewportMode({ notifyIframe: true });
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => applyViewportMode({ notifyIframe: true }), 120);
  };
  window.addEventListener('resize', onViewportChange, { passive: true });
  window.addEventListener('orientationchange', onViewportChange, { passive: true });

  const iframe = document.getElementById('game-frame');
  const overlay = document.getElementById('stage-overlay');

  if (iframe && overlay) {
    iframe.addEventListener('load', () => {
      if (state.current && iframe.src && !iframe.src.endsWith('about:blank')) {
        overlay.hidden = true;
        if (state.profile.device === 'desktop') {
          focusGameFrame();
          setTimeout(focusGameFrame, 80);
        }
      }
    });
  }

  const btnControls = document.getElementById('btn-controls');
  const drawer = document.getElementById('controls-drawer');
  if (btnControls && drawer) {
    btnControls.addEventListener('click', () => {
      const open = drawer.hidden;
      drawer.hidden = !open;
      btnControls.setAttribute('aria-expanded', String(open));
      btnControls.textContent = open ? 'Hide Controls' : 'Controls';
    });
  }

  const btnReload = document.getElementById('btn-reload');
  if (btnReload) {
    btnReload.addEventListener('click', () => {
      if (!state.current || !iframe) return;
      if (overlay) overlay.hidden = false;
      iframe.src = buildIframeSrc(state.current.path, { r: String(Date.now()) });
    });
  }

  const btnFullscreen = document.getElementById('btn-fullscreen');
  const btnMobileFullscreen = document.getElementById('btn-mobile-fullscreen');
  const canFullscreen = Boolean(
    document.fullscreenEnabled || document.webkitFullscreenEnabled
  );
  if (btnFullscreen) {
    btnFullscreen.addEventListener('click', toggleFullscreen);
  }
  if (btnMobileFullscreen) {
    if (!canFullscreen) {
      btnMobileFullscreen.hidden = true;
    } else {
      btnMobileFullscreen.addEventListener('click', toggleFullscreen);
    }
  }

  document.addEventListener('fullscreenchange', updateFullscreenButtons);
  document.addEventListener('webkitfullscreenchange', updateFullscreenButtons);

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
