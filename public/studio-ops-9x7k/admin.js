/**
 * ZeroFrame — 100% Client-Side GitHub-Backed Studio Ops Vault
 *
 * Uses vendored JSZip (`window.JSZip`) and GitHub REST + Git Data Tree API
 * to publish, update, feature, hide, or delete games in single atomic commits
 * (including dedicated SEO pages at public/play/<slug>/index.html and sitemap.xml).
 */

const STORAGE_KEY = 'zeroframe_ops_config_v1';
const LEGACY_STORAGE_KEY = 'debjit_arcade_cms_config_v1';
const SITE_URL = 'https://zeroframeplay.pages.dev';
const GAMES_JSON_PATH = 'public/data/games.json';
const SITEMAP_PATH = 'public/sitemap.xml';
const GENRES = ['All', 'RPG', 'Arcade', 'Strategy', 'Runner', 'Rhythm', 'Puzzle'];

const state = {
  token: '',
  owner: 'Debjit30x',
  repo: 'debjit-arcade',
  branch: 'main',
  userLogin: '',
  headSha: '',
  catalog: null,
  slugEditedManually: false,
  selectedCoverFile: null,
  parsedZipFiles: []
};

function $(id) {
  return document.getElementById(id);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function bytesToBase64(uint8) {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < uint8.length; i += chunkSize) {
    const slice = uint8.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, slice);
  }
  return btoa(binary);
}

function utf8ToBase64(str) {
  return bytesToBase64(new TextEncoder().encode(str));
}

function base64ToUtf8(b64) {
  const clean = String(b64 || '').replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function stripExternalSdkTags(html) {
  return html
    .replace(/<script\b[^>]*\bsrc\s*=\s*["'][^"']*(?:crazygames|poki|gamedistribution|googlesyndication|doubleclick|adservice)[^"']*["'][^>]*>\s*<\/script>\s*/gi, '')
    .replace(/<script\b[^>]*>[\s\S]*?(?:sdk\.crazygames\.com|crazygames-sdk)[\s\S]*?<\/script>\s*/gi, '');
}

function generateMonochromeSvgCover(title, genre) {
  const safeTitle = escapeXml(String(title || 'UNTITLED').toUpperCase());
  const safeGenre = escapeXml(String(genre || 'ARCADE').toUpperCase());
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">
  <rect width="1600" height="900" fill="#09090B"/>
  <rect x="48" y="48" width="1504" height="804" fill="none" stroke="#27272A" stroke-width="2"/>
  <rect x="96" y="96" width="240" height="48" rx="24" fill="#F4F4F5"/>
  <text x="216" y="128" fill="#09090B" font-family="Consolas, Menlo, monospace" font-size="22" font-weight="700" text-anchor="middle" letter-spacing="3">${safeGenre}</text>
  <text x="96" y="490" fill="#F4F4F5" font-family="Helvetica Neue, Arial, sans-serif" font-size="84" font-weight="800" letter-spacing="-2">${safeTitle}</text>
  <line x1="96" y1="540" x2="1504" y2="540" stroke="#27272A" stroke-width="2"/>
  <text x="96" y="610" fill="#A1A1AA" font-family="Consolas, Menlo, monospace" font-size="24" letter-spacing="4">ZEROFRAME // STANDALONE WEB BUILD</text>
</svg>
`;
}

function safeJsonLd(obj) {
  return JSON.stringify(obj, null, 2).replace(/<\//g, '<\\/');
}

function parseProTips(raw) {
  return String(raw || '')
    .split(/\r?\n/)
    .map((line) => line.replace(/^[\s\-*•\d.)]+/, '').trim())
    .filter(Boolean);
}

function parseFaqs(raw) {
  return String(raw || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const idx = line.indexOf('|');
      if (idx === -1) return null;
      const question = line.slice(0, idx).trim();
      const answer = line.slice(idx + 1).trim();
      if (!question || !answer) return null;
      return { question, answer };
    })
    .filter(Boolean);
}

function formatFaqsForTextarea(faqs) {
  if (!Array.isArray(faqs)) return '';
  return faqs
    .filter((f) => f && f.question && f.answer)
    .map((f) => `${f.question} | ${f.answer}`)
    .join('\n');
}

function generatePlayerPageHtml(game, siteUrl = SITE_URL) {
  const base = String(siteUrl || SITE_URL).replace(/\/+$/, '');
  const slug = game.slug;
  const pageUrl = `${base}/play/${encodeURIComponent(slug)}/`;
  const ogImage = `${base}/${String(game.cover || '').replace(/^\/+/, '')}`;
  const safeTitle = escapeHtml(game.title);
  const safeGenre = escapeHtml(game.genre || 'Arcade');
  const safeDesc = escapeHtml(game.description || `Play ${game.title} instantly in your browser on ZeroFrame — 100% ad-free.`);
  const safeDesktop = escapeHtml(game.controls?.desktop || 'Keyboard and mouse controls.');
  const safeMobile = escapeHtml(game.controls?.mobile || 'Touch and drag controls.');
  const safeOrientation = escapeHtml(game.orientation || 'adaptive');

  const longParagraphs = String(game.longDescription || game.description || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const proTips = Array.isArray(game.proTips) ? game.proTips.filter(Boolean) : [];
  const faqs = Array.isArray(game.faqs) ? game.faqs.filter((f) => f && f.question && f.answer) : [];

  const faqJsonLd = faqs.length
    ? `\n    <script type="application/ld+json">\n${safeJsonLd({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer
          }
        }))
      })}\n    </script>`
    : '';

  const tipsSectionHtml = proTips.length
    ? `
        <section class="article-panel" aria-label="${safeTitle} Pro Tips">
          <p class="article-kicker">Strategy &amp; Mastery</p>
          <h2 class="article-heading">${safeTitle} Pro Tips</h2>
          <ol class="tips-grid">
${proTips
  .map(
    (tip, idx) => `            <li class="tip-card">
              <span class="tip-num">${String(idx + 1).padStart(2, '0')}</span>
              <p class="tip-text">${escapeHtml(tip)}</p>
            </li>`
  )
  .join('\n')}
          </ol>
        </section>`
    : '';

  const faqSectionHtml = faqs.length
    ? `
        <section class="article-panel" aria-label="${safeTitle} FAQ">
          <p class="article-kicker">Common Questions</p>
          <h2 class="article-heading">${safeTitle} FAQ</h2>
          <div class="faq-list">
${faqs
  .map(
    (item) => `            <details class="faq-item" open>
              <summary class="faq-question">${escapeHtml(item.question)}</summary>
              <div class="faq-answer">
                <p>${escapeHtml(item.answer)}</p>
              </div>
            </details>`
  )
  .join('\n')}
          </div>
        </section>`
    : '';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="site-base" content="../../" />
    <meta name="game-slug" content="${escapeHtml(slug)}" />
    <meta name="game-orientation" content="${safeOrientation}" />
    <meta name="description" content="${safeDesc}" />
    <meta name="theme-color" content="#09090B" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="ZeroFrame" />
    <meta property="og:title" content="${safeTitle} — Play Free on ZeroFrame" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:url" content="${escapeHtml(pageUrl)}" />
    <meta property="og:image" content="${escapeHtml(ogImage)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle} — Play Free on ZeroFrame" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="${escapeHtml(ogImage)}" />
    <link rel="canonical" href="${escapeHtml(pageUrl)}" />
    <title>${safeTitle} — Play Free on ZeroFrame</title>
    <link rel="icon" type="image/svg+xml" href="../../favicon.svg" />
    <link rel="stylesheet" href="../../assets/css/style.css" />${faqJsonLd}
  </head>
  <body class="player-page" data-game-orientation="${safeOrientation}">
    <script>
      (function () {
        var w = window.innerWidth;
        var h = window.innerHeight;
        var isPortrait = h > w;
        var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        var fine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
        var isTouch = coarse || (!fine && (navigator.maxTouchPoints || 0) > 0);
        var isMobile = isTouch ? (w < 1024 || Math.min(w, h) <= 600 || isPortrait) : (isPortrait ? w <= 900 : Math.min(w, h) <= 500);
        document.body.dataset.deviceMode = isMobile ? 'mobile' : 'desktop';
        document.body.dataset.orientation = isPortrait ? 'portrait' : 'landscape';
        document.body.dataset.gameOrientation = '${safeOrientation}';
      })();
    </script>

    <div id="rotate-overlay" class="rotate-overlay" hidden role="dialog" aria-modal="true" aria-labelledby="rotate-heading">
      <div class="rotate-card">
        <svg class="rotate-icon" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="14" y="6" width="20" height="36" rx="3.5" />
          <circle cx="24" cy="36" r="1.4" fill="currentColor" />
        </svg>
        <p class="rotate-kicker">16:9 WIDESCREEN ARENA</p>
        <h2 id="rotate-heading" class="rotate-heading">Rotate Device to Landscape for 16:9 Combat</h2>
        <p class="rotate-sub">${safeTitle} is built for horizontal 16:9 play with dual-thumb controls.</p>
        <button id="btn-landscape-fs" class="btn btn-primary rotate-cta" type="button">⛶ Enter Fullscreen Landscape</button>
        <a class="btn btn-ghost btn-sm rotate-back" href="../../">← Back to ZeroFrame</a>
      </div>
    </div>

    <div class="mobile-floating-bar" aria-label="Mobile quick controls">
      <a class="floating-pill" href="../../" aria-label="Back to Games">←</a>
      <button
        id="btn-mobile-fullscreen"
        class="floating-pill"
        type="button"
        aria-label="Toggle Fullscreen"
        title="Fullscreen"
      >
        ⛶
      </button>
    </div>

    <header class="site-header">
      <div class="container header-inner">
        <a class="brand" href="../../" aria-label="ZeroFrame Home">
          <img class="brand-logo" src="../../assets/logo.svg" alt="" width="34" height="34" />
          <span class="brand-text">ZEROFRAME</span>
        </a>
        <nav class="header-nav" aria-label="Primary Navigation">
          <a class="header-nav-link" href="../../">Games</a>
          <a class="header-nav-link" href="../../faq/">FAQ</a>
          <a class="header-nav-link" href="../../about/">About</a>
          <a class="header-nav-link" href="../../contact/">Contact</a>
        </nav>
      </div>
    </header>

    <main class="player-main">
      <section class="cinema-shell" aria-label="Game Theater">
        <div id="theater-stage" class="theater-stage">
          <div id="stage-overlay" class="stage-overlay">
            <div class="loading-bar" aria-hidden="true"></div>
            <span id="stage-overlay-text">LOADING ${safeTitle.toUpperCase()}...</span>
          </div>
          <iframe
            id="game-frame"
            class="game-iframe"
            title="${safeTitle} — Playable Build"
            allow="fullscreen; autoplay; gamepad; pointer-lock"
            allowfullscreen
            loading="eager"
          ></iframe>
        </div>

        <div class="theater-bar">
          <div class="theater-bar-left">
            <a class="btn btn-ghost btn-sm" href="../../" title="Back to catalog">← Back</a>
            <h1 id="player-title" class="theater-title">${safeTitle}</h1>
            <span id="player-genre" class="genre-pill">${safeGenre}</span>
          </div>

          <div class="theater-bar-right" role="toolbar" aria-label="Player Controls">
            <button
              id="btn-controls"
              type="button"
              class="btn btn-ghost btn-sm"
              aria-expanded="false"
              aria-controls="controls-drawer"
            >
              Controls
            </button>
            <button
              id="btn-reload"
              type="button"
              class="btn btn-ghost btn-sm"
              title="Reload game"
            >
              ↻ Reload
            </button>
            <button
              id="btn-fullscreen"
              type="button"
              class="btn btn-primary btn-sm"
              title="Toggle fullscreen (F)"
            >
              ⛶ Fullscreen
            </button>
          </div>
        </div>

        <div id="controls-drawer" class="controls-drawer" hidden>
          <div class="drawer-grid">
            <div class="drawer-card">
              <p class="drawer-label">About</p>
              <p id="dossier-desc" class="drawer-text">${safeDesc}</p>
            </div>
            <div class="drawer-card">
              <p class="drawer-label">Desktop Controls</p>
              <p id="controls-desktop" class="drawer-text">${safeDesktop}</p>
            </div>
            <div class="drawer-card">
              <p class="drawer-label">Mobile Controls</p>
              <p id="controls-mobile" class="drawer-text">${safeMobile}</p>
            </div>
          </div>
        </div>
      </section>

      <section class="switcher-section" aria-label="More Games">
        <div class="switcher-head">
          <h2 class="switcher-heading">More Games</h2>
          <a class="btn btn-ghost btn-sm" href="../../">View All</a>
        </div>
        <div id="switcher-strip" class="switcher-strip"></div>
      </section>

      <article class="game-article" aria-label="${safeTitle} Guide and FAQ">
        <section class="article-panel">
          <p class="article-kicker">Game Overview // ${safeGenre}</p>
          <h2 class="article-heading">About ${safeTitle}</h2>
          <div class="article-copy">
${longParagraphs.map((p) => `            <p>${escapeHtml(p)}</p>`).join('\n')}
          </div>
          <div class="article-controls-row">
            <div class="drawer-card">
              <p class="drawer-label">Desktop Controls</p>
              <p class="drawer-text">${safeDesktop}</p>
            </div>
            <div class="drawer-card">
              <p class="drawer-label">Mobile Controls</p>
              <p class="drawer-text">${safeMobile}</p>
            </div>
          </div>
        </section>${tipsSectionHtml}${faqSectionHtml}
      </article>
    </main>

    <footer class="site-footer">
      <div class="container footer-inner">
        <div class="footer-brand">
          <span class="footer-title">ZEROFRAME</span>
          <span class="footer-note">Original instant-play browser games · 100% ad-free</span>
        </div>
        <nav class="footer-nav" aria-label="Footer Links">
          <a href="../../about/">About</a>
          <a href="../../faq/">FAQ</a>
          <a href="../../updates/">Updates</a>
          <a href="../../privacy-policy/">Privacy Policy</a>
          <a href="../../terms/">Terms</a>
          <a href="../../contact/">Contact</a>
        </nav>
      </div>
    </footer>

    <script type="module" src="../../assets/js/player.js"></script>
  </body>
</html>
`;
}

function generateSitemapXml(games, siteUrl = SITE_URL) {
  const base = String(siteUrl || SITE_URL).replace(/\/+$/, '');
  const lastmod = new Date().toISOString().slice(0, 10);
  const staticUrls = [
    { loc: `${base}/`, changefreq: 'weekly', priority: '1.0' },
    { loc: `${base}/faq/`, changefreq: 'monthly', priority: '0.7' },
    { loc: `${base}/updates/`, changefreq: 'weekly', priority: '0.7' },
    { loc: `${base}/about/`, changefreq: 'monthly', priority: '0.6' },
    { loc: `${base}/privacy-policy/`, changefreq: 'yearly', priority: '0.4' },
    { loc: `${base}/terms/`, changefreq: 'yearly', priority: '0.4' },
    { loc: `${base}/contact/`, changefreq: 'monthly', priority: '0.5' }
  ];

  const gameUrls = games
    .filter((g) => !g.hidden)
    .map((g) => ({
      loc: `${base}/play/${encodeURIComponent(g.slug)}/`,
      changefreq: 'monthly',
      priority: g.featured ? '0.9' : '0.8'
    }));

  const rows = [...staticUrls, ...gameUrls]
    .map(
      (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rows}
</urlset>
`;
}

function setStatus(el, text, inverted = false, allowHtml = false) {
  if (!el) return;
  el.hidden = !text;
  el.classList.toggle('is-inverted', Boolean(inverted));
  if (allowHtml) {
    el.innerHTML = text;
  } else {
    el.textContent = text;
  }
}

function appendLog(line, allowHtml = false) {
  const box = $('publish-log');
  if (!box) return;
  box.hidden = false;
  const div = document.createElement('div');
  if (allowHtml) {
    div.innerHTML = line;
  } else {
    div.textContent = line;
  }
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

function clearLog() {
  const box = $('publish-log');
  if (!box) return;
  box.innerHTML = '';
  box.hidden = true;
}

/* ==========================================================================
   GITHUB API CLIENT (REST + ATOMIC GIT TREE API)
   ========================================================================== */

async function ghRequest(endpoint, { method = 'GET', body = null } = {}) {
  const res = await fetch(`https://api.github.com${endpoint}`, {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${state.token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(body ? { 'Content-Type': 'application/json' } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (!res.ok) {
    const msg = json?.message || text || `HTTP ${res.status}`;
    throw new Error(`GitHub API ${res.status}: ${msg}`);
  }
  return json;
}

function repoPrefix() {
  return `/repos/${encodeURIComponent(state.owner)}/${encodeURIComponent(state.repo)}`;
}

async function fetchBranchHead() {
  const ref = await ghRequest(`${repoPrefix()}/git/ref/heads/${encodeURIComponent(state.branch)}`);
  const commitSha = ref.object.sha;
  const commit = await ghRequest(`${repoPrefix()}/git/commits/${commitSha}`);
  state.headSha = commitSha;
  return {
    commitSha,
    baseTreeSha: commit.tree.sha
  };
}

async function fetchRepoCatalog() {
  try {
    const file = await ghRequest(
      `${repoPrefix()}/contents/${GAMES_JSON_PATH}?ref=${encodeURIComponent(state.branch)}`
    );
    const decoded = base64ToUtf8(file.content);
    const parsed = JSON.parse(decoded);
    const games = Array.isArray(parsed.games) ? parsed.games : [];
    games.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
    return {
      site: parsed.site || {
        name: 'ZEROFRAME',
        tagline: 'INSTANT BROWSER GAMES // ZERO ADS',
        url: SITE_URL
      },
      genres: Array.isArray(parsed.genres) && parsed.genres.length ? parsed.genres : GENRES,
      games
    };
  } catch (err) {
    if (String(err.message).includes('404')) {
      return {
        site: {
          name: 'ZEROFRAME',
          tagline: 'INSTANT BROWSER GAMES // ZERO ADS',
          url: SITE_URL,
          updatedAt: new Date().toISOString()
        },
        genres: GENRES,
        games: []
      };
    }
    throw err;
  }
}

async function createBlob(base64Content) {
  const blob = await ghRequest(`${repoPrefix()}/git/blobs`, {
    method: 'POST',
    body: {
      content: base64Content,
      encoding: 'base64'
    }
  });
  return blob.sha;
}

async function commitAtomicTree({
  uploads = [],
  deletePrefixes = [],
  deleteExactPaths = [],
  message,
  onProgress = () => {}
}) {
  onProgress(`Resolving branch HEAD (${state.owner}/${state.repo}@${state.branch})...`);
  const { commitSha, baseTreeSha } = await fetchBranchHead();

  const uploadPathSet = new Set(uploads.map((u) => u.path));
  const deleteEntries = [];

  if (deletePrefixes.length || deleteExactPaths.length) {
    onProgress('Scanning repository tree for replaced/deleted paths...');
    const treeData = await ghRequest(`${repoPrefix()}/git/trees/${baseTreeSha}?recursive=1`);
    const exactSet = new Set(deleteExactPaths);

    for (const item of treeData.tree || []) {
      if (item.type !== 'blob') continue;
      if (uploadPathSet.has(item.path)) continue;
      const matchesPrefix = deletePrefixes.some((p) => item.path.startsWith(p));
      if (matchesPrefix || exactSet.has(item.path)) {
        deleteEntries.push({
          path: item.path,
          mode: '100644',
          type: 'blob',
          sha: null
        });
      }
    }
  }

  const blobEntries = new Array(uploads.length);
  const concurrency = 4;
  let nextIdx = 0;
  let doneCount = 0;

  async function worker() {
    while (nextIdx < uploads.length) {
      const idx = nextIdx++;
      const file = uploads[idx];
      const sha = await createBlob(file.base64);
      blobEntries[idx] = {
        path: file.path,
        mode: '100644',
        type: 'blob',
        sha
      };
      doneCount++;
      onProgress(`[${doneCount}/${uploads.length}] Uploaded blob -> ${file.path}`);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, Math.max(1, uploads.length)) }, () =>
    worker()
  );
  await Promise.all(workers);

  const treeEntries = [...deleteEntries, ...blobEntries];
  onProgress(`Creating atomic Git Tree (${treeEntries.length} tree entries)...`);
  const newTree = await ghRequest(`${repoPrefix()}/git/trees`, {
    method: 'POST',
    body: {
      base_tree: baseTreeSha,
      tree: treeEntries
    }
  });

  onProgress('Creating commit object...');
  const newCommit = await ghRequest(`${repoPrefix()}/git/commits`, {
    method: 'POST',
    body: {
      message,
      tree: newTree.sha,
      parents: [commitSha]
    }
  });

  onProgress(`Updating ref heads/${state.branch} -> ${newCommit.sha.slice(0, 7)}...`);
  await ghRequest(`${repoPrefix()}/git/refs/heads/${encodeURIComponent(state.branch)}`, {
    method: 'PATCH',
    body: {
      sha: newCommit.sha,
      force: false
    }
  });

  state.headSha = newCommit.sha;
  return newCommit.sha;
}

/* ==========================================================================
   ZIP PARSING (JSZIP CLIENT-SIDE)
   ========================================================================== */

async function inspectZipFile(file) {
  if (!window.JSZip) {
    throw new Error('Bundled JSZip library failed to load.');
  }
  const zip = await window.JSZip.loadAsync(file);
  const rawEntries = [];

  zip.forEach((relativePath, entry) => {
    if (entry.dir) return;
    const norm = relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
    if (!norm || norm.startsWith('__MACOSX/') || norm.includes('/__MACOSX/')) return;
    const baseName = norm.split('/').pop() || '';
    if (baseName === '.DS_Store' || baseName === 'Thumbs.db') return;
    rawEntries.push({ norm, entry });
  });

  if (!rawEntries.length) {
    throw new Error('ZIP archive contains no usable files.');
  }

  const firstSegments = new Set(rawEntries.map((r) => (r.norm.includes('/') ? r.norm.split('/')[0] : '')));
  let stripPrefix = '';
  if (firstSegments.size === 1) {
    const onlySeg = [...firstSegments][0];
    if (onlySeg) {
      stripPrefix = `${onlySeg}/`;
    }
  }

  const parsed = [];
  let totalBytes = 0;
  let hasIndexHtml = false;

  for (const item of rawEntries) {
    const relPath = stripPrefix && item.norm.startsWith(stripPrefix)
      ? item.norm.slice(stripPrefix.length)
      : item.norm;
    if (!relPath) continue;

    let bytes = await item.entry.async('uint8array');
    const isIndex = relPath.toLowerCase() === 'index.html';
    if (isIndex) {
      hasIndexHtml = true;
      const html = new TextDecoder().decode(bytes);
      const cleaned = stripExternalSdkTags(html);
      bytes = new TextEncoder().encode(cleaned);
    }

    totalBytes += bytes.byteLength;
    parsed.push({ relPath, bytes, isIndex });
  }

  if (!hasIndexHtml) {
    throw new Error('ZIP archive must contain an index.html at its root (or inside a single top-level folder).');
  }

  return { files: parsed, totalBytes, stripPrefix };
}

/* ==========================================================================
   AUTH & SESSION FLOW
   ========================================================================== */

function saveConfigToLocalStorage() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      token: state.token,
      repo: `${state.owner}/${state.repo}`,
      branch: state.branch
    })
  );
}

function loadConfigFromLocalStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function updateConnectionReadout() {
  const badge = $('conn-badge');
  const headInfo = $('repo-head-info');
  const fullRepo = `${state.owner}/${state.repo}`;
  const shortSha = state.headSha ? state.headSha.slice(0, 7) : '-------';

  if (badge) {
    badge.textContent = state.token ? `${fullRepo}@${state.branch}` : 'DISCONNECTED';
  }
  if (headInfo) {
    headInfo.textContent = `${fullRepo}@${state.branch} · ${shortSha}`;
  }
  if ($('info-repo')) $('info-repo').textContent = fullRepo;
  if ($('info-branch')) $('info-branch').textContent = state.branch;
  if ($('info-user')) $('info-user').textContent = state.userLogin || 'Token Authenticated';
  if ($('info-sha')) $('info-sha').textContent = state.headSha || '—';
}

async function testAndConnect(token, repoInput, branchInput) {
  const authStatus = $('auth-status');
  const cleanRepo = String(repoInput || '')
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');
  const parts = cleanRepo.split('/');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new Error('Repository must be formatted as owner/repo.');
  }

  state.token = String(token || '').trim();
  state.owner = parts[0];
  state.repo = parts[1];
  state.branch = String(branchInput || 'main').trim() || 'main';

  if (!state.token) {
    throw new Error('Please paste a GitHub Fine-Grained Personal Access Token.');
  }

  setStatus(authStatus, `Testing connection to ${state.owner}/${state.repo}@${state.branch}...`, false);

  const repoData = await ghRequest(repoPrefix());
  if (repoData.permissions && repoData.permissions.push === false) {
    throw new Error('Token can read this repo, but lacks Contents: Read and write permission.');
  }

  try {
    const user = await ghRequest('/user');
    state.userLogin = user.login || '';
  } catch {
    state.userLogin = `${state.owner} (Fine-Grained PAT)`;
  }

  await fetchBranchHead();
  state.catalog = await fetchRepoCatalog();

  saveConfigToLocalStorage();
  updateConnectionReadout();
  renderManageList();

  $('auth-section').hidden = true;
  $('workspace-section').hidden = false;
  $('btn-logout').hidden = false;
  setStatus(authStatus, '');
}

function disconnect(clearStorage = false) {
  if (clearStorage) {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    state.token = '';
    if ($('cfg-token')) $('cfg-token').value = '';
  }
  $('workspace-section').hidden = true;
  $('auth-section').hidden = false;
  $('btn-logout').hidden = true;
  if ($('conn-badge')) $('conn-badge').textContent = 'DISCONNECTED';
}

function activateTab(tabName) {
  const tabs = ['upload', 'manage', 'settings'];
  for (const name of tabs) {
    const active = name === tabName;
    const btn = $(`tab-btn-${name}`);
    const panel = $(`tab-${name}`);
    if (btn) {
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    }
    if (panel) {
      panel.hidden = !active;
    }
  }
}

/* ==========================================================================
   UPLOAD & PUBLISH HANDLER
   ========================================================================== */

async function handlePublishSubmit(e) {
  e.preventDefault();
  clearLog();

  const title = $('up-title').value.trim();
  const slug = slugify($('up-slug').value.trim() || title);
  const genre = $('up-genre').value;
  const tagsRaw = $('up-tags').value.trim();
  const description = $('up-desc').value.trim();
  const longDescription = $('up-long-desc').value.trim() || description;
  const proTips = parseProTips($('up-tips').value);
  const faqs = parseFaqs($('up-faqs').value);
  const desktopControls = $('up-desktop').value.trim();
  const mobileControls = $('up-mobile').value.trim();
  const featured = $('up-featured').checked;

  if (!title || !slug || !description || !desktopControls || !mobileControls) {
    appendLog('[ERROR] Please fill in all required metadata fields (*).');
    return;
  }
  if (!state.parsedZipFiles.length) {
    appendLog('[ERROR] Please select a valid .zip game build containing index.html.');
    return;
  }

  const btn = $('btn-publish');
  btn.disabled = true;
  btn.textContent = 'Publishing to GitHub...';

  try {
    appendLog(`Starting atomic publish for "${title}" (${slug})...`);

    const catalog = await fetchRepoCatalog();
    const games = [...catalog.games];

    let coverExt = 'svg';
    let coverBase64 = '';
    if (state.selectedCoverFile) {
      const f = state.selectedCoverFile;
      const mime = (f.type || '').toLowerCase();
      if (mime.includes('png') || f.name.toLowerCase().endsWith('.png')) coverExt = 'png';
      else if (mime.includes('jpeg') || mime.includes('jpg') || /\.jpe?g$/i.test(f.name)) coverExt = 'jpg';
      else if (mime.includes('webp') || f.name.toLowerCase().endsWith('.webp')) coverExt = 'webp';
      else coverExt = 'svg';
      const buf = new Uint8Array(await f.arrayBuffer());
      coverBase64 = bytesToBase64(buf);
    } else {
      coverExt = 'svg';
      coverBase64 = utf8ToBase64(generateMonochromeSvgCover(title, genre));
      appendLog('No cover uploaded — generated dark monochrome 16:9 SVG cover.');
    }

    const coverRelPath = `assets/covers/${slug}.${coverExt}`;
    const gameIndexRelPath = `games/${slug}/index.html`;
    const today = new Date().toISOString().slice(0, 10);

    const tags = tagsRaw
      ? tagsRaw.split(',').map((t) => t.trim()).filter(Boolean)
      : [genre, 'HTML5'];

    if (featured) {
      for (const g of games) g.featured = false;
    }

    const existingIdx = games.findIndex((g) => g.slug === slug);
    const maxOrder = games.reduce((m, g) => Math.max(m, Number(g.order) || 0), 0);

    const record = {
      id: slug,
      slug,
      title,
      genre,
      category: genre,
      orientation: existingIdx >= 0 ? games[existingIdx].orientation || 'adaptive' : 'adaptive',
      tags,
      description,
      longDescription,
      proTips,
      faqs,
      controls: {
        desktop: desktopControls,
        mobile: mobileControls
      },
      cover: coverRelPath,
      path: gameIndexRelPath,
      aspect: '16:9',
      featured,
      hidden: false,
      addedAt: existingIdx >= 0 ? games[existingIdx].addedAt || today : today,
      order: existingIdx >= 0 ? games[existingIdx].order || maxOrder + 1 : maxOrder + 1
    };

    if (existingIdx >= 0) {
      games[existingIdx] = record;
    } else {
      games.push(record);
    }

    const siteUrl = catalog.site?.url || SITE_URL;
    const updatedCatalog = {
      site: {
        ...(catalog.site || {}),
        name: 'ZEROFRAME',
        tagline: 'INSTANT BROWSER GAMES // ZERO ADS',
        url: siteUrl,
        updatedAt: new Date().toISOString()
      },
      genres: catalog.genres?.length ? catalog.genres : GENRES,
      games
    };

    const uploads = [
      ...state.parsedZipFiles.map((f) => ({
        path: `public/games/${slug}/${f.relPath}`,
        base64: bytesToBase64(f.bytes)
      })),
      {
        path: `public/${coverRelPath}`,
        base64: coverBase64
      },
      {
        path: `public/play/${slug}/index.html`,
        base64: utf8ToBase64(generatePlayerPageHtml(record, siteUrl))
      },
      {
        path: GAMES_JSON_PATH,
        base64: utf8ToBase64(`${JSON.stringify(updatedCatalog, null, 2)}\n`)
      },
      {
        path: SITEMAP_PATH,
        base64: utf8ToBase64(generateSitemapXml(games, siteUrl))
      }
    ];

    const newSha = await commitAtomicTree({
      uploads,
      deletePrefixes: [`public/games/${slug}/`, `public/assets/covers/${slug}.`],
      message: `CMS: Publish ${title} (${slug})`,
      onProgress: (msg) => appendLog(msg)
    });

    state.catalog = updatedCatalog;
    updateConnectionReadout();
    renderManageList();

    const commitUrl = `https://github.com/${encodeURIComponent(state.owner)}/${encodeURIComponent(state.repo)}/commit/${newSha}`;
    const playUrl = `../play/${encodeURIComponent(slug)}/`;
    appendLog(
      `[SUCCESS] Atomic commit ${newSha.slice(0, 7)} pushed! <a href="${commitUrl}" target="_blank" rel="noopener noreferrer">View Commit ↗</a> | <a href="${playUrl}" target="_blank" rel="noopener noreferrer">Open Player ↗</a>`,
      true
    );
  } catch (err) {
    appendLog(`[ERROR] ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Publish Game to GitHub';
  }
}

/* ==========================================================================
   MANAGE TAB ACTIONS
   ========================================================================== */

async function commitCatalogUpdate(nextGames, commitMessage, extraUploads = [], deletePrefixes = []) {
  const manageStatus = $('manage-status');
  setStatus(manageStatus, `Committing "${commitMessage}"...`, false);

  const siteUrl = state.catalog?.site?.url || SITE_URL;
  const updatedCatalog = {
    site: {
      ...(state.catalog?.site || {}),
      name: 'ZEROFRAME',
      tagline: 'INSTANT BROWSER GAMES // ZERO ADS',
      url: siteUrl,
      updatedAt: new Date().toISOString()
    },
    genres: state.catalog?.genres?.length ? state.catalog.genres : GENRES,
    games: nextGames
  };

  const uploads = [
    ...extraUploads,
    {
      path: GAMES_JSON_PATH,
      base64: utf8ToBase64(`${JSON.stringify(updatedCatalog, null, 2)}\n`)
    },
    {
      path: SITEMAP_PATH,
      base64: utf8ToBase64(generateSitemapXml(nextGames, siteUrl))
    }
  ];

  const sha = await commitAtomicTree({
    uploads,
    deletePrefixes,
    message: commitMessage
  });

  state.catalog = updatedCatalog;
  updateConnectionReadout();
  renderManageList();

  const commitUrl = `https://github.com/${encodeURIComponent(state.owner)}/${encodeURIComponent(state.repo)}/commit/${sha}`;
  setStatus(
    manageStatus,
    `Committed ${sha.slice(0, 7)} — ${escapeHtml(commitMessage)} (<a href="${commitUrl}" target="_blank" rel="noopener noreferrer">View Commit ↗</a>)`,
    true,
    true
  );
}

function openEditModal(game) {
  $('ed-slug').value = game.slug;
  $('edit-slug-label').textContent = `SLUG // ${game.slug}`;
  $('edit-modal-title').textContent = `Edit ${game.title}`;
  $('ed-title').value = game.title || '';
  $('ed-genre').value = game.genre || 'Arcade';
  $('ed-tags').value = Array.isArray(game.tags) ? game.tags.join(', ') : '';
  $('ed-order').value = game.order ?? 1;
  $('ed-desc').value = game.description || '';
  $('ed-long-desc').value = game.longDescription || game.description || '';
  $('ed-tips').value = Array.isArray(game.proTips) ? game.proTips.join('\n') : '';
  $('ed-faqs').value = formatFaqsForTextarea(game.faqs);
  $('ed-desktop').value = game.controls?.desktop || '';
  $('ed-mobile').value = game.controls?.mobile || '';
  $('ed-cover').value = '';
  $('edit-modal').hidden = false;
}

function closeEditModal() {
  $('edit-modal').hidden = true;
}

function renderManageList() {
  const list = $('manage-list');
  const countEl = $('manage-count');
  const games = state.catalog?.games || [];

  if (countEl) {
    countEl.textContent = String(games.length);
  }
  if (!list) return;

  if (!games.length) {
    list.innerHTML = `<div class="status-box">No games found in ${escapeHtml(GAMES_JSON_PATH)}.</div>`;
    return;
  }

  list.innerHTML = games
    .map((game, idx) => {
      const coverSrc = `../${String(game.cover || '').replace(/^\/+/, '')}`;
      return `
        <article class="manage-row" data-slug="${escapeHtml(game.slug)}">
          <img class="manage-thumb" src="${escapeHtml(coverSrc)}" alt="${escapeHtml(game.title)} cover" />
          <div class="manage-info">
            <div class="manage-badges">
              <span class="pill">${escapeHtml(game.genre)}</span>
              ${game.featured ? '<span class="pill pill-solid">Featured</span>' : ''}
              ${game.hidden ? '<span class="pill pill-solid">Hidden</span>' : '<span class="pill">Live</span>'}
            </div>
            <h3 class="manage-title">${escapeHtml(game.title)}</h3>
            <p class="manage-sub">${escapeHtml(game.slug)} · Order ${escapeHtml(game.order ?? idx + 1)} · Added ${escapeHtml(game.addedAt || '—')}</p>
            <p class="manage-desc">${escapeHtml(game.description)}</p>
          </div>
          <div class="manage-actions">
            <button type="button" class="btn btn-ghost btn-sm" data-action="feature">${game.featured ? '★ Unfeature' : '☆ Feature'}</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="hide">${game.hidden ? 'Unhide' : 'Hide'}</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="edit">Edit Metadata</button>
            <a class="btn btn-ghost btn-sm" href="../play/${encodeURIComponent(game.slug)}/" target="_blank" rel="noopener noreferrer">Play ↗</a>
            <button type="button" class="btn btn-ghost btn-sm" data-action="delete">Delete</button>
          </div>
        </article>
      `;
    })
    .join('');

  list.querySelectorAll('.manage-row').forEach((row) => {
    const slug = row.getAttribute('data-slug');
    row.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const action = btn.getAttribute('data-action');
        const currentGames = (await fetchRepoCatalog()).games;
        const target = currentGames.find((g) => g.slug === slug);
        if (!target) return;

        if (action === 'edit') {
          openEditModal(target);
          return;
        }

        btn.disabled = true;
        try {
          if (action === 'feature') {
            const nextVal = !target.featured;
            const nextGames = currentGames.map((g) => ({
              ...g,
              featured: g.slug === slug ? nextVal : nextVal ? false : g.featured
            }));
            await commitCatalogUpdate(
              nextGames,
              `CMS: ${nextVal ? 'Feature' : 'Unfeature'} ${target.title} (${slug})`
            );
          } else if (action === 'hide') {
            const nextVal = !target.hidden;
            const nextGames = currentGames.map((g) =>
              g.slug === slug ? { ...g, hidden: nextVal } : g
            );
            await commitCatalogUpdate(
              nextGames,
              `CMS: ${nextVal ? 'Hide' : 'Unhide'} ${target.title} (${slug})`
            );
          } else if (action === 'delete') {
            const confirmed = window.confirm(
              `Permanently delete "${target.title}" (${slug}) including public/games/${slug}/, public/play/${slug}/, and its cover from GitHub?`
            );
            if (!confirmed) return;
            const nextGames = currentGames.filter((g) => g.slug !== slug);
            await commitCatalogUpdate(
              nextGames,
              `CMS: Delete ${target.title} (${slug})`,
              [],
              [`public/games/${slug}/`, `public/play/${slug}/`, `public/assets/covers/${slug}.`]
            );
          }
        } catch (err) {
          setStatus($('manage-status'), `ERROR: ${err.message}`, true);
        } finally {
          btn.disabled = false;
        }
      });
    });
  });
}

function setupDropzone(zoneEl, inputEl, onFile) {
  if (!zoneEl || !inputEl) return;

  inputEl.addEventListener('change', () => {
    const file = inputEl.files?.[0];
    if (file) onFile(file);
  });

  ['dragenter', 'dragover'].forEach((ev) => {
    zoneEl.addEventListener(ev, (e) => {
      e.preventDefault();
      zoneEl.classList.add('is-dragover');
    });
  });

  ['dragleave', 'drop'].forEach((ev) => {
    zoneEl.addEventListener(ev, (e) => {
      e.preventDefault();
      zoneEl.classList.remove('is-dragover');
    });
  });

  zoneEl.addEventListener('drop', (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (file) onFile(file);
  });
}

function init() {
  const saved = loadConfigFromLocalStorage();
  if (saved) {
    if (saved.token) $('cfg-token').value = saved.token;
    if (saved.repo) $('cfg-repo').value = saved.repo;
    if (saved.branch) $('cfg-branch').value = saved.branch;
  }

  $('btn-toggle-token').addEventListener('click', () => {
    const input = $('cfg-token');
    const isHidden = input.type === 'password';
    input.type = isHidden ? 'text' : 'password';
    $('btn-toggle-token').textContent = isHidden ? 'Hide' : 'Show';
  });

  $('btn-clear-cfg').addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    $('cfg-token').value = '';
    setStatus($('auth-status'), 'Cleared saved credentials from localStorage.');
  });

  $('auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('btn-test-conn');
    btn.disabled = true;
    try {
      await testAndConnect($('cfg-token').value, $('cfg-repo').value, $('cfg-branch').value);
    } catch (err) {
      setStatus($('auth-status'), `CONNECTION FAILED: ${err.message}`, true);
    } finally {
      btn.disabled = false;
    }
  });

  $('btn-logout').addEventListener('click', () => disconnect(false));
  $('btn-switch-conn').addEventListener('click', () => disconnect(false));
  $('btn-disconnect-2').addEventListener('click', () => disconnect(true));

  $('tab-btn-upload').addEventListener('click', () => activateTab('upload'));
  $('tab-btn-manage').addEventListener('click', () => activateTab('manage'));
  $('tab-btn-settings').addEventListener('click', () => activateTab('settings'));

  $('btn-refresh-repo').addEventListener('click', async () => {
    const btn = $('btn-refresh-repo');
    btn.disabled = true;
    try {
      await fetchBranchHead();
      state.catalog = await fetchRepoCatalog();
      updateConnectionReadout();
      renderManageList();
      setStatus($('manage-status'), `Refreshed catalog from GitHub HEAD ${state.headSha.slice(0, 7)}.`);
    } catch (err) {
      setStatus($('manage-status'), `REFRESH ERROR: ${err.message}`, true);
    } finally {
      btn.disabled = false;
    }
  });

  $('up-title').addEventListener('input', (e) => {
    if (!state.slugEditedManually) {
      $('up-slug').value = slugify(e.target.value);
    }
  });
  $('up-slug').addEventListener('input', () => {
    state.slugEditedManually = Boolean($('up-slug').value.trim());
  });

  setupDropzone($('cover-dropzone'), $('up-cover'), (file) => {
    state.selectedCoverFile = file;
    $('cover-status').textContent = `Selected: ${file.name} (${formatBytes(file.size)})`;
    const reader = new FileReader();
    reader.onload = () => {
      $('cover-preview').src = reader.result;
      $('cover-preview-wrap').hidden = false;
    };
    reader.readAsDataURL(file);
  });

  setupDropzone($('zip-dropzone'), $('up-zip'), async (file) => {
    $('zip-status').textContent = `Inspecting ${file.name}...`;
    $('zip-summary').hidden = true;
    state.parsedZipFiles = [];
    try {
      const result = await inspectZipFile(file);
      state.parsedZipFiles = result.files;
      $('zip-status').textContent = `Ready: ${file.name} (${result.files.length} files)`;
      const previewList = result.files
        .slice(0, 8)
        .map((f) => `  - ${f.relPath} (${formatBytes(f.bytes.byteLength)})`)
        .join('\n');
      const more = result.files.length > 8 ? `\n  ... +${result.files.length - 8} more files` : '';
      $('zip-summary').textContent =
        `Extracted: ${result.files.length} files (${formatBytes(result.totalBytes)})\n` +
        `Root stripped: ${result.stripPrefix || '(none)'}\n` +
        `index.html: Verified (SDK-clean)\n` +
        `${previewList}${more}`;
      $('zip-summary').hidden = false;
    } catch (err) {
      $('zip-status').textContent = 'Invalid ZIP — click to try again';
      $('zip-summary').textContent = `Error: ${err.message}`;
      $('zip-summary').hidden = false;
    }
  });

  $('upload-form').addEventListener('submit', handlePublishSubmit);

  $('btn-reset-upload').addEventListener('click', () => {
    $('upload-form').reset();
    state.slugEditedManually = false;
    state.selectedCoverFile = null;
    state.parsedZipFiles = [];
    $('cover-status').textContent = 'Drop 16:9 cover image here or click to browse';
    $('cover-preview-wrap').hidden = true;
    $('zip-status').textContent = 'Drop .ZIP build here or click to browse';
    $('zip-summary').hidden = true;
    clearLog();
  });

  $('btn-close-edit').addEventListener('click', closeEditModal);
  $('btn-cancel-edit').addEventListener('click', closeEditModal);
  $('edit-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const slug = $('ed-slug').value;
    const saveBtn = $('btn-save-edit');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Committing...';
    try {
      const catalog = await fetchRepoCatalog();
      const siteUrl = catalog.site?.url || SITE_URL;
      const extraUploads = [];
      const deletePrefixes = [];
      let newCoverRel = null;

      const coverFile = $('ed-cover').files?.[0];
      if (coverFile) {
        const mime = (coverFile.type || '').toLowerCase();
        const ext = mime.includes('png')
          ? 'png'
          : mime.includes('jpeg') || mime.includes('jpg')
            ? 'jpg'
            : mime.includes('webp')
              ? 'webp'
              : 'svg';
        newCoverRel = `assets/covers/${slug}.${ext}`;
        const buf = new Uint8Array(await coverFile.arrayBuffer());
        extraUploads.push({ path: `public/${newCoverRel}`, base64: bytesToBase64(buf) });
        deletePrefixes.push(`public/assets/covers/${slug}.`);
      }

      const tags = $('ed-tags')
        .value.split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      let updatedGame = null;
      const nextGames = catalog.games
        .map((g) => {
          if (g.slug !== slug) return g;
          updatedGame = {
            ...g,
            title: $('ed-title').value.trim() || g.title,
            genre: $('ed-genre').value || g.genre,
            category: $('ed-genre').value || g.category || g.genre,
            orientation: g.orientation || 'adaptive',
            tags,
            order: Number($('ed-order').value) || g.order || 1,
            description: $('ed-desc').value.trim(),
            longDescription: $('ed-long-desc').value.trim() || $('ed-desc').value.trim(),
            proTips: parseProTips($('ed-tips').value),
            faqs: parseFaqs($('ed-faqs').value),
            controls: {
              desktop: $('ed-desktop').value.trim(),
              mobile: $('ed-mobile').value.trim()
            },
            cover: newCoverRel || g.cover
          };
          return updatedGame;
        })
        .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));

      if (updatedGame) {
        extraUploads.push({
          path: `public/play/${slug}/index.html`,
          base64: utf8ToBase64(generatePlayerPageHtml(updatedGame, siteUrl))
        });
      }

      await commitCatalogUpdate(
        nextGames,
        `CMS: Update metadata for ${$('ed-title').value.trim()} (${slug})`,
        extraUploads,
        deletePrefixes
      );
      closeEditModal();
    } catch (err) {
      setStatus($('manage-status'), `EDIT ERROR: ${err.message}`, true);
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Commit Changes';
    }
  });

  if (saved?.token && saved?.repo) {
    testAndConnect(saved.token, saved.repo, saved.branch || 'main').catch((err) => {
      setStatus($('auth-status'), `Saved session expired: ${err.message}`, true);
    });
  }
}

init();
