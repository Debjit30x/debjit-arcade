import {
  escapeHtml,
  loadCatalog,
  resolveSitePath
} from './common.js';

const state = {
  games: [],
  current: null,
  gameOrientation: 'adaptive',
  profile: {
    device: 'desktop',
    orientation: 'landscape',
    isTouch: false
  }
};

function getRequestedSlug() {
  const metaSlug = document.querySelector('meta[name="game-slug"]')?.getAttribute('content')?.trim();
  if (metaSlug) return metaSlug;

  const pathMatch = window.location.pathname.match(/\/play\/([^/]+)\/?$/i);
  if (pathMatch && pathMatch[1] && pathMatch[1] !== 'index.html') {
    return decodeURIComponent(pathMatch[1]).trim();
  }

  const params = new URLSearchParams(window.location.search);
  return (params.get('game') || '').trim();
}

function getGameOrientation() {
  return (
    state.current?.orientation ||
    document.querySelector('meta[name="game-orientation"]')?.getAttribute('content')?.trim() ||
    'adaptive'
  );
}

function detectDeviceProfile() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const isPortrait = h > w;
  const coarsePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const finePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: fine)').matches;
  const isTouchDevice = coarsePointer || (!finePointer && (navigator.maxTouchPoints || 0) > 0);
  const isNarrowPortrait = isPortrait && w <= 900;
  const isMobile = isTouchDevice
    ? (w < 1024 || Math.min(w, h) <= 600 || isPortrait)
    : (isPortrait ? w <= 900 : Math.min(w, h) <= 500);

  return {
    device: isMobile ? 'mobile' : 'desktop',
    orientation: isPortrait ? 'portrait' : 'landscape',
    isTouch: isTouchDevice
  };
}

function applyViewportMode({ notifyIframe = false } = {}) {
  const profile = detectDeviceProfile();
  const gameOrientation = getGameOrientation();
  state.profile = profile;
  state.gameOrientation = gameOrientation;

  document.body.dataset.deviceMode = profile.device;
  document.body.dataset.orientation = profile.orientation;
  document.body.dataset.gameOrientation = gameOrientation;

  const rotateOverlay = document.getElementById('rotate-overlay');
  if (rotateOverlay) {
    const showRotate =
      gameOrientation === 'landscape' &&
      window.innerHeight > window.innerWidth;
    rotateOverlay.hidden = !showRotate;
  }

  if (notifyIframe) {
    const iframe = document.getElementById('game-frame');
    try {
      iframe?.contentWindow?.postMessage(
        {
          type: 'ZEROFRAME_VIEWPORT',
          device: profile.device,
          orientation: profile.orientation,
          gameOrientation,
          isTouch: profile.isTouch,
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
    gameOrientation: getGameOrientation(),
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
    // Some mobile browsers restrict programmatic fullscreen
  }
}

async function enterFullscreenLandscape() {
  try {
    if (document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    } else if (document.documentElement.webkitRequestFullscreen) {
      document.documentElement.webkitRequestFullscreen();
    }
  } catch {
    // Fallback gracefully on iOS Safari or restricted webviews
  }

  try {
    await screen.orientation?.lock?.('landscape');
  } catch {
    // Orientation lock only works in fullscreen on supported browsers
  }

  applyViewportMode({ notifyIframe: true });
  focusGameFrame();
}

function renderQuickSwitch() {
  const strip = document.getElementById('switcher-strip');
  if (!strip) return;

  strip.innerHTML = state.games
    .map((game) => {
      const isCurrent = state.current && state.current.slug === game.slug;
      const href = resolveSitePath(`play/${encodeURIComponent(game.slug)}/`);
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
    document.title = 'Game Not Found — ZeroFrame';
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
  document.title = `${target.title} — Play Free on ZeroFrame`;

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

  let resizeTimer = null;
  const onViewportChange = () => {
    applyViewportMode({ notifyIframe: true });
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => applyViewportMode({ notifyIframe: true }), 120);
  };
  window.addEventListener('resize', onViewportChange, { passive: true });
  window.addEventListener('orientationchange', onViewportChange, { passive: true });
  if (screen.orientation && typeof screen.orientation.addEventListener === 'function') {
    screen.orientation.addEventListener('change', onViewportChange);
  }

  const iframe = document.getElementById('game-frame');
  const overlay = document.getElementById('stage-overlay');

  if (iframe && overlay) {
    iframe.addEventListener('load', () => {
      if (state.current && iframe.src && !iframe.src.endsWith('about:blank')) {
        overlay.hidden = true;
        applyViewportMode({ notifyIframe: true });
        if (state.profile.device === 'desktop') {
          focusGameFrame();
          setTimeout(focusGameFrame, 80);
        }
      }
    });
    iframe.addEventListener('pointerdown', () => focusGameFrame(), { passive: true });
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
  const btnLandscapeFs = document.getElementById('btn-landscape-fs');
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
  if (btnLandscapeFs) {
    btnLandscapeFs.addEventListener('click', enterFullscreenLandscape);
  }

  document.addEventListener('fullscreenchange', () => {
    updateFullscreenButtons();
    applyViewportMode({ notifyIframe: true });
  });
  document.addEventListener('webkitfullscreenchange', () => {
    updateFullscreenButtons();
    applyViewportMode({ notifyIframe: true });
  });

  window.addEventListener('keydown', (e) => {
    if (
      state.current?.slug === 'shardbound-3d' ||
      getGameOrientation() === 'landscape'
    ) {
      if (
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        focusGameFrame();
      }
      return;
    }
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

  try {
    const catalog = await loadCatalog();
    state.games = catalog.games.filter((g) => !g.hidden);
    selectGame(getRequestedSlug());
  } catch (err) {
    const overlayText = document.getElementById('stage-overlay-text');
    if (overlay && overlayText) {
      overlay.hidden = false;
      overlayText.textContent = `CATALOG ERROR: ${err.message}`;
    }
  }
}

init();
