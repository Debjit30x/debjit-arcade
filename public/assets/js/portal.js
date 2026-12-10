import {
  GENRES,
  escapeHtml,
  formatIndex,
  initNavToggle,
  loadCatalog,
  resolveSitePath
} from './common.js';

const state = {
  allGames: [],
  genres: GENRES,
  activeGenre: 'All',
  query: ''
};

function getVisibleGames() {
  return state.allGames.filter((g) => !g.hidden);
}

function renderHero(games) {
  const container = document.getElementById('hero-spotlight');
  if (!container) return;

  if (!games.length) {
    container.innerHTML = `
      <div class="hero-copy">
        <div class="hero-kicker">
          <span>FEATURED SPOTLIGHT</span>
          <span>CATALOG EMPTY</span>
        </div>
        <div>
          <h1 class="hero-title">NO GAMES PUBLISHED</h1>
          <p class="hero-desc">Publish your first title via the Admin CMS to populate the portal.</p>
        </div>
      </div>
      <div class="hero-media">
        <div class="hero-media-bar"><span>STATUS</span><span>STANDBY</span></div>
      </div>
    `;
    return;
  }

  const featuredIndex = Math.max(
    0,
    games.findIndex((g) => g.featured)
  );
  const game = games[featuredIndex] || games[0];
  const playHref = `./play/?game=${encodeURIComponent(game.slug)}`;
  const coverSrc = resolveSitePath(game.cover);

  container.innerHTML = `
    <div class="hero-copy">
      <div>
        <div class="hero-kicker">
          <span>FEATURED SPOTLIGHT // NO.${formatIndex(featuredIndex)}</span>
          <span class="tag tag-solid">${escapeHtml(game.genre)}</span>
        </div>
        <h1 class="hero-title" style="margin-top: 20px;">${escapeHtml(game.title)}</h1>
        <p class="hero-desc" style="margin-top: 16px;">${escapeHtml(game.description)}</p>
      </div>

      <div class="hero-specs">
        <div class="hero-spec">
          <span class="hero-spec-label">DESKTOP CONTROLS</span>
          <span class="hero-spec-value">${escapeHtml(game.controls?.desktop || 'Keyboard & Mouse')}</span>
        </div>
        <div class="hero-spec">
          <span class="hero-spec-label">MOBILE CONTROLS</span>
          <span class="hero-spec-value">${escapeHtml(game.controls?.mobile || 'Touch & Drag')}</span>
        </div>
      </div>

      <div class="hero-actions">
        <a class="btn btn-solid" href="${playHref}">PLAY ${escapeHtml(game.title)} ▶</a>
        <a class="btn" href="#catalog">BROWSE ALL [${String(games.length).padStart(2, '0')}]</a>
      </div>
    </div>

    <div class="hero-media">
      <a class="hero-cover-link" href="${playHref}" aria-label="Play ${escapeHtml(game.title)}">
        <img
          class="hero-cover-img"
          src="${escapeHtml(coverSrc)}"
          alt="${escapeHtml(game.title)} cover artwork"
          width="1600"
          height="900"
        />
        <div class="hero-cover-overlay">
          <span class="hero-cover-badge">${escapeHtml(game.aspect || '16:9')} // WEBGL</span>
          <span class="hero-cover-badge hero-cover-cta">LAUNCH ▶</span>
        </div>
      </a>
      <div class="hero-media-bar">
        <span>SLUG // ${escapeHtml(game.slug)}</span>
        <span>INSTANT BROWSER BUILD // NO DOWNLOAD</span>
      </div>
    </div>
  `;
}

function renderFilters(visibleGames) {
  const filterBar = document.getElementById('filter-bar');
  if (!filterBar) return;

  const counts = new Map();
  counts.set('All', visibleGames.length);
  for (const genre of state.genres) {
    if (genre === 'All') continue;
    counts.set(
      genre,
      visibleGames.filter((g) => g.genre.toLowerCase() === genre.toLowerCase()).length
    );
  }

  filterBar.innerHTML = state.genres
    .map((genre) => {
      const pressed = state.activeGenre.toLowerCase() === genre.toLowerCase();
      const count = String(counts.get(genre) ?? 0).padStart(2, '0');
      return `
        <button
          type="button"
          class="filter-btn"
          data-genre="${escapeHtml(genre)}"
          aria-pressed="${pressed ? 'true' : 'false'}"
        >
          <span>${escapeHtml(genre)}</span>
          <span>[${count}]</span>
        </button>
      `;
    })
    .join('');

  filterBar.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeGenre = btn.getAttribute('data-genre') || 'All';
      renderFilters(getVisibleGames());
      renderGrid();
    });
  });
}

function renderGrid() {
  const grid = document.getElementById('games-grid');
  const countEl = document.getElementById('catalog-count');
  if (!grid) return;

  const visible = getVisibleGames();
  const q = state.query.trim().toLowerCase();

  const filtered = visible.filter((game) => {
    const genreMatch =
      state.activeGenre === 'All' ||
      String(game.genre || '').toLowerCase() === state.activeGenre.toLowerCase();
    if (!genreMatch) return false;
    if (!q) return true;

    const haystack = [
      game.title,
      game.genre,
      game.description,
      ...(Array.isArray(game.tags) ? game.tags : [])
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });

  if (countEl) {
    countEl.textContent = `[${String(filtered.length).padStart(2, '0')} / ${String(visible.length).padStart(2, '0')}]`;
  }

  if (!filtered.length) {
    grid.innerHTML = `
      <div class="empty-state">
        <p>NO GAMES MATCH FILTER "${escapeHtml(state.activeGenre.toUpperCase())}"${q ? ` + "${escapeHtml(state.query.toUpperCase())}"` : ''}.</p>
        <button id="reset-filters-btn" type="button" class="btn" style="margin-top: 16px;">RESET FILTERS</button>
      </div>
    `;
    const resetBtn = document.getElementById('reset-filters-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        state.activeGenre = 'All';
        state.query = '';
        const input = document.getElementById('search-input');
        if (input) input.value = '';
        renderFilters(getVisibleGames());
        renderGrid();
      });
    }
    return;
  }

  grid.innerHTML = filtered
    .map((game) => {
      const globalIdx = visible.findIndex((g) => g.slug === game.slug);
      const playHref = `./play/?game=${encodeURIComponent(game.slug)}`;
      const coverSrc = resolveSitePath(game.cover);
      const tags = (Array.isArray(game.tags) ? game.tags : []).slice(0, 3);

      return `
        <article class="game-card">
          <div class="game-card-top">
            <span>NO.${formatIndex(globalIdx >= 0 ? globalIdx : 0)}</span>
            <span class="tag${game.featured ? ' tag-solid' : ''}">${escapeHtml(game.genre)}</span>
          </div>
          <a class="game-card-cover-link" href="${playHref}" aria-label="Play ${escapeHtml(game.title)}">
            <img
              class="game-card-cover"
              src="${escapeHtml(coverSrc)}"
              alt="${escapeHtml(game.title)} 16:9 cover"
              loading="lazy"
              width="1600"
              height="900"
            />
          </a>
          <div class="game-card-body">
            <h3 class="game-card-title">
              <a href="${playHref}">${escapeHtml(game.title)}</a>
            </h3>
            <p class="game-card-desc">${escapeHtml(game.description)}</p>
            <div class="game-card-tags">
              ${tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}
            </div>
          </div>
          <a class="game-card-play" href="${playHref}">
            <span>PLAY</span>
            <span aria-hidden="true">▶</span>
          </a>
        </article>
      `;
    })
    .join('');
}

async function init() {
  initNavToggle();

  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      state.query = e.target.value || '';
      renderGrid();
    });
  }

  try {
    const catalog = await loadCatalog();
    state.allGames = catalog.games;
    state.genres = catalog.genres;

    const visible = getVisibleGames();
    const topbarCount = document.getElementById('topbar-count');
    if (topbarCount) {
      topbarCount.textContent = `${String(visible.length).padStart(2, '0')} PLAYABLE TITLES`;
    }

    renderHero(visible);
    renderFilters(visible);
    renderGrid();
  } catch (err) {
    const grid = document.getElementById('games-grid');
    if (grid) {
      grid.innerHTML = `<div class="empty-state">ERROR LOADING CATALOG: ${escapeHtml(err.message)}</div>`;
    }
  }
}

init();
