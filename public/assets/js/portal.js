import {
  GENRES,
  escapeHtml,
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
      <div class="hero-scrim" aria-hidden="true"></div>
      <div class="hero-content">
        <div class="hero-badges"><span class="badge badge-solid">Arcade</span></div>
        <h1 class="hero-title">No Games Published Yet</h1>
        <p class="hero-desc">Check back soon for new playable releases.</p>
      </div>
    `;
    return;
  }

  const featured = games.find((g) => g.featured) || games[0];
  const playHref = `./play/?game=${encodeURIComponent(featured.slug)}`;
  const coverSrc = resolveSitePath(featured.cover);

  container.innerHTML = `
    <img
      class="hero-artwork"
      src="${escapeHtml(coverSrc)}"
      alt="${escapeHtml(featured.title)} cover artwork"
      width="1600"
      height="900"
    />
    <div class="hero-scrim" aria-hidden="true"></div>
    <div class="hero-content">
      <div class="hero-badges">
        <span class="badge badge-solid">Featured</span>
        <span class="badge">${escapeHtml(featured.genre)}</span>
      </div>
      <h1 class="hero-title">${escapeHtml(featured.title)}</h1>
      <p class="hero-desc">${escapeHtml(featured.description)}</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="${playHref}">▶ PLAY NOW</a>
      </div>
    </div>
  `;
}

function renderFilters(visibleGames) {
  const filterBar = document.getElementById('filter-bar');
  if (!filterBar) return;

  filterBar.innerHTML = state.genres
    .map((genre) => {
      const pressed = state.activeGenre.toLowerCase() === genre.toLowerCase();
      return `
        <button
          type="button"
          class="filter-pill"
          data-genre="${escapeHtml(genre)}"
          aria-pressed="${pressed ? 'true' : 'false'}"
        >
          ${escapeHtml(genre)}
        </button>
      `;
    })
    .join('');

  filterBar.querySelectorAll('.filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeGenre = btn.getAttribute('data-genre') || 'All';
      renderFilters(visibleGames);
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
      ...(Array.isArray(game.tags) ? game.tags : [])
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });

  if (countEl) {
    countEl.textContent = `${filtered.length} ${filtered.length === 1 ? 'game' : 'games'}`;
  }

  if (!filtered.length) {
    grid.innerHTML = `
      <div class="empty-state">
        <p>No games found${q ? ` for "${escapeHtml(state.query)}"` : ''}.</p>
        <button id="reset-filters-btn" type="button" class="btn btn-ghost btn-sm" style="margin-top: 12px;">Show All Games</button>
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
      const playHref = `./play/?game=${encodeURIComponent(game.slug)}`;
      const coverSrc = resolveSitePath(game.cover);

      return `
        <a class="game-card" href="${playHref}" aria-label="Play ${escapeHtml(game.title)}">
          <div class="game-card-media">
            <img
              class="game-card-cover"
              src="${escapeHtml(coverSrc)}"
              alt="${escapeHtml(game.title)}"
              loading="lazy"
              width="1600"
              height="900"
            />
            <div class="game-card-overlay" aria-hidden="true">
              <span class="play-pill">▶ PLAY</span>
            </div>
          </div>
          <div class="game-card-footer">
            <h2 class="game-card-title">${escapeHtml(game.title)}</h2>
            <span class="genre-pill">${escapeHtml(game.genre)}</span>
          </div>
        </a>
      `;
    })
    .join('');
}

async function init() {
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
    renderHero(visible);
    renderFilters(visible);
    renderGrid();
  } catch (err) {
    const grid = document.getElementById('games-grid');
    if (grid) {
      grid.innerHTML = `<div class="empty-state">Unable to load games catalog: ${escapeHtml(err.message)}</div>`;
    }
  }
}

init();
