#!/usr/bin/env node
/**
 * seed-games.mjs
 *
 * Scans the 5 sibling game folders in `..`, builds each game for standalone web
 * (`base: './'`) with any CrazyGames SDK script tags stripped out, copies builds
 * into `public/games/<slug>/`, copies `store-assets/cover-16x9.png` into
 * `public/assets/covers/<slug>.png` (or generates a dark monochrome SVG cover
 * fallback), generates dedicated SEO player pages at `public/play/<slug>/index.html`,
 * vendors `jszip.min.js` into the private ops vault, and outputs
 * `public/data/games.json`, `public/sitemap.xml`, and `public/robots.txt`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PARENT_DIR = path.resolve(ROOT_DIR, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const GAMES_OUT_DIR = path.join(PUBLIC_DIR, 'games');
const PLAY_OUT_DIR = path.join(PUBLIC_DIR, 'play');
const COVERS_OUT_DIR = path.join(PUBLIC_DIR, 'assets', 'covers');
const DATA_OUT_DIR = path.join(PUBLIC_DIR, 'data');
const VENDOR_OUT_DIR = path.join(PUBLIC_DIR, 'studio-ops-9x7k', 'vendor');

const SITE_URL = (process.env.SITE_URL || 'https://zeroframeplay.pages.dev').replace(/\/+$/, '');

const GAME_SOURCES = [
  {
    folder: 'Bus 3d',
    slug: 'bus-rush-3d',
    genre: 'Arcade',
    featured: true,
    aspect: '16:9',
    order: 1,
    fallbackTitle: 'Bus Rush 3D',
    fallbackDescription:
      'Drive an open-top passenger bus across elevated sky highways, board commuters, dodge cross-traffic, and reach the arrival plaza.',
    fallbackControls: {
      desktop: 'W / Up Arrow to accelerate, S / Down Arrow to brake, A / D or Left / Right Arrows (or drag) to steer, H to honk, P / Esc to pause.',
      mobile: 'Hold Gas and Brake pedals for speed and drag left or right to switch lanes.'
    }
  },
  {
    folder: 'CrownHold',
    slug: 'crownhold',
    genre: 'Strategy',
    featured: false,
    aspect: '16:9',
    order: 2,
    fallbackTitle: 'Crownhold',
    fallbackDescription:
      'Command royal legions in a tactical 3D territory enclosure game. Link castle towers, close triangular loops, and seize rival strongholds.',
    fallbackControls: {
      desktop: 'Click and drag between towers to send troops, close loops to capture territory, swipe across a lane to cut it, R to restart, Esc to pause.',
      mobile: 'Touch and drag between towers to deploy supply lanes, close loops to enclose territory, and swipe across your lane to sever it.'
    }
  },
  {
    folder: 'Glacier rush 3d',
    slug: 'glacier-rush-3d',
    genre: 'Runner',
    featured: false,
    aspect: '16:9',
    order: 3,
    fallbackTitle: 'Glacier Rush 3D',
    fallbackDescription:
      'Carve down alpine peaks at full speed, dodge pines and boulders, launch off snow ramps, and hold mid-air spins for landing boosts.',
    fallbackControls: {
      desktop: 'Move mouse or press A / D or Left / Right Arrows to steer; hold Left Click or Spacebar mid-air to spin and release before landing.',
      mobile: 'Drag left or right to carve down the mountain and press and hold while airborne to spin before releasing for a boost.'
    }
  },
  {
    folder: 'mochi-cat-dance',
    slug: 'mochi-cat-dance',
    genre: 'Rhythm',
    featured: false,
    aspect: '16:9',
    order: 4,
    fallbackTitle: 'Mochi Cat Dance',
    fallbackDescription:
      'Tap four rhythm lanes on the beat with an expressive 3D chibi cat, stack Fever multipliers, and unlock playful wardrobe accessories.',
    fallbackControls: {
      desktop: 'Press A, S, D, W / Spacebar (or Arrow Keys) on the beat; press P or Esc to pause.',
      mobile: 'Tap the four bottom beat pads in time with incoming markers to chain Perfect combos.'
    }
  },
  {
    folder: 'Magnetic nut and bolt',
    slug: 'magnetic-nut-bolt-trail',
    genre: 'Puzzle',
    featured: false,
    aspect: '16:9',
    order: 5,
    fallbackTitle: 'Magnetic Nut & Bolt Trail',
    fallbackDescription:
      'Steer a magnetic chain of metallic nuts through multiplier and polarity gates, dodge workshop hazards, and thread giant bolts for torque bonuses.',
    fallbackControls: {
      desktop: 'Click and drag horizontally or use A / D or Left / Right Arrows to steer; P / Esc to pause, M to mute.',
      mobile: 'Touch and drag left or right anywhere on screen to steer through gates and avoid hazards.'
    }
  }
];

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function emptyDir(dir) {
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  fs.mkdirSync(dir, { recursive: true });
}

function copyDirRecursive(src, dest) {
  ensureDir(dest);
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function stripExternalSdkTags(html) {
  return html
    .replace(/<script\b[^>]*\bsrc\s*=\s*["'][^"']*(?:crazygames|poki|gamedistribution|googlesyndication|doubleclick|adservice)[^"']*["'][^>]*>\s*<\/script>\s*/gi, '')
    .replace(/<script\b[^>]*>[\s\S]*?(?:sdk\.crazygames\.com|crazygames-sdk)[\s\S]*?<\/script>\s*/gi, '');
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function generateMonochromeSvgCover(title, genre, index) {
  const num = String(index).padStart(2, '0');
  const safeTitle = escapeXml(title.toUpperCase());
  const safeGenre = escapeXml(genre.toUpperCase());
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">
  <rect width="1600" height="900" fill="#09090B"/>
  <rect x="48" y="48" width="1504" height="804" fill="none" stroke="#27272A" stroke-width="2"/>
  <rect x="96" y="96" width="220" height="48" rx="24" fill="#F4F4F5"/>
  <text x="206" y="128" fill="#09090B" font-family="Consolas, Menlo, monospace" font-size="22" font-weight="700" text-anchor="middle" letter-spacing="3">${safeGenre}</text>
  <text x="1504" y="132" fill="#A1A1AA" font-family="Consolas, Menlo, monospace" font-size="24" text-anchor="end" letter-spacing="4">ZF-${num} // 16:9</text>
  <text x="96" y="490" fill="#FFFFFF" font-family="Helvetica Neue, Arial, sans-serif" font-size="88" font-weight="800" letter-spacing="-2">${safeTitle}</text>
  <line x1="96" y1="540" x2="1504" y2="540" stroke="#27272A" stroke-width="2"/>
  <text x="96" y="610" fill="#A1A1AA" font-family="Consolas, Menlo, monospace" font-size="24" letter-spacing="4">ZEROFRAME // STANDALONE WEB EDITION // ZERO ADS</text>
</svg>
`;
}

function generatePlayerPageHtml(game) {
  const pageUrl = `${SITE_URL}/play/${encodeURIComponent(game.slug)}/`;
  const ogImage = `${SITE_URL}/${String(game.cover).replace(/^\/+/, '')}`;
  const safeTitle = escapeHtml(game.title);
  const safeGenre = escapeHtml(game.genre);
  const safeDesc = escapeHtml(game.description);
  const safeDesktop = escapeHtml(game.controls?.desktop || 'Keyboard and mouse controls.');
  const safeMobile = escapeHtml(game.controls?.mobile || 'Touch and drag controls.');

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="site-base" content="../../" />
    <meta name="game-slug" content="${escapeHtml(game.slug)}" />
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
    <link rel="stylesheet" href="../../assets/css/style.css" />
  </head>
  <body class="player-page">
    <script>
      (function () {
        var w = window.innerWidth;
        var h = window.innerHeight;
        var isPortrait = h > w || (window.matchMedia && window.matchMedia('(orientation: portrait)').matches);
        var isTouch = (navigator.maxTouchPoints || 0) > 0 || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
        var isMobile = isPortrait || (isTouch && w < 900);
        document.body.dataset.deviceMode = isMobile ? 'mobile' : 'desktop';
        document.body.dataset.orientation = isPortrait ? 'portrait' : 'landscape';
      })();
    </script>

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
          <a class="header-nav-link" href="../../">All Games</a>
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
    </main>

    <footer class="site-footer">
      <div class="container footer-inner">
        <div class="footer-brand">
          <span class="footer-title">ZEROFRAME</span>
          <span class="footer-note">Original instant-play browser games · 100% ad-free</span>
        </div>
        <nav class="footer-nav" aria-label="Footer Links">
          <a href="../../about/">About</a>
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

function buildGame(gameDir, slug) {
  const viteBin = path.join(gameDir, 'node_modules', 'vite', 'bin', 'vite.js');
  if (!fs.existsSync(viteBin)) {
    throw new Error(`Vite binary not found for ${slug} at ${viteBin}`);
  }
  console.log(`\n[BUILD] ${slug} (${gameDir})`);
  execFileSync(process.execPath, [viteBin, 'build', '--base=./', '--mode', 'web'], {
    cwd: gameDir,
    stdio: 'inherit',
    env: { ...process.env, NODE_ENV: 'production' }
  });
}

function readMetadata(gameDir, spec) {
  const metaPath = path.join(gameDir, 'store-assets', 'metadata.json');
  let raw = {};
  if (fs.existsSync(metaPath)) {
    try {
      raw = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    } catch (err) {
      console.warn(`[WARN] Failed to parse ${metaPath}: ${err.message}`);
    }
  }
  const tags = Array.isArray(raw.tags) && raw.tags.length > 0 ? raw.tags : [spec.genre, '3D', 'HTML5'];
  return {
    title: raw.title || spec.fallbackTitle,
    description: raw.description || spec.fallbackDescription,
    tags,
    controls: {
      desktop: raw.controls?.desktop || spec.fallbackControls.desktop,
      mobile: raw.controls?.mobile || spec.fallbackControls.mobile
    }
  };
}

function generateSitemapXml(games, lastmod) {
  const staticUrls = [
    { loc: `${SITE_URL}/`, changefreq: 'weekly', priority: '1.0' },
    { loc: `${SITE_URL}/about/`, changefreq: 'monthly', priority: '0.6' },
    { loc: `${SITE_URL}/privacy-policy/`, changefreq: 'yearly', priority: '0.4' },
    { loc: `${SITE_URL}/terms/`, changefreq: 'yearly', priority: '0.4' },
    { loc: `${SITE_URL}/contact/`, changefreq: 'monthly', priority: '0.5' }
  ];

  const gameUrls = games
    .filter((g) => !g.hidden)
    .map((g) => ({
      loc: `${SITE_URL}/play/${encodeURIComponent(g.slug)}/`,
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

function generateRobotsTxt() {
  return `User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;
}

function vendorJsZip() {
  const jszipSrc = path.join(ROOT_DIR, 'node_modules', 'jszip', 'dist', 'jszip.min.js');
  if (fs.existsSync(jszipSrc)) {
    ensureDir(VENDOR_OUT_DIR);
    fs.copyFileSync(jszipSrc, path.join(VENDOR_OUT_DIR, 'jszip.min.js'));
    console.log('[VENDOR] Copied jszip.min.js -> public/studio-ops-9x7k/vendor/jszip.min.js');
  } else {
    console.warn('[WARN] node_modules/jszip/dist/jszip.min.js not found. Run npm install first.');
  }
}

function main() {
  console.log(`=== ZeroFrame :: Seeding Games (${SITE_URL}) ===`);
  ensureDir(PUBLIC_DIR);
  ensureDir(GAMES_OUT_DIR);
  ensureDir(PLAY_OUT_DIR);
  ensureDir(COVERS_OUT_DIR);
  ensureDir(DATA_OUT_DIR);

  const today = new Date().toISOString().slice(0, 10);
  const gamesCatalog = [];

  for (const spec of GAME_SOURCES) {
    const gameDir = path.join(PARENT_DIR, spec.folder);
    if (!fs.existsSync(gameDir)) {
      throw new Error(`Missing sibling game folder: ${gameDir}`);
    }

    buildGame(gameDir, spec.slug);

    const distDir = path.join(gameDir, 'dist');
    const distIndex = path.join(distDir, 'index.html');
    if (!fs.existsSync(distIndex)) {
      throw new Error(`Build did not produce ${distIndex}`);
    }

    const outGameDir = path.join(GAMES_OUT_DIR, spec.slug);
    emptyDir(outGameDir);
    copyDirRecursive(distDir, outGameDir);

    const outIndexPath = path.join(outGameDir, 'index.html');
    const originalHtml = fs.readFileSync(outIndexPath, 'utf8');
    const cleanHtml = stripExternalSdkTags(originalHtml);
    if (/crazygames\.com/i.test(cleanHtml)) {
      throw new Error(`CrazyGames script reference still present in ${outIndexPath}`);
    }
    fs.writeFileSync(outIndexPath, cleanHtml, 'utf8');

    const meta = readMetadata(gameDir, spec);

    const srcCoverPng = path.join(gameDir, 'store-assets', 'cover-16x9.png');
    let coverRelPath;
    if (fs.existsSync(srcCoverPng)) {
      const destCoverPng = path.join(COVERS_OUT_DIR, `${spec.slug}.png`);
      fs.copyFileSync(srcCoverPng, destCoverPng);
      coverRelPath = `assets/covers/${spec.slug}.png`;
      console.log(`[COVER] Copied ${spec.folder}/store-assets/cover-16x9.png -> public/${coverRelPath}`);
    } else {
      const destCoverSvg = path.join(COVERS_OUT_DIR, `${spec.slug}.svg`);
      fs.writeFileSync(destCoverSvg, generateMonochromeSvgCover(meta.title, spec.genre, spec.order), 'utf8');
      coverRelPath = `assets/covers/${spec.slug}.svg`;
      console.log(`[COVER] Generated SVG fallback -> public/${coverRelPath}`);
    }

    const record = {
      id: spec.slug,
      slug: spec.slug,
      title: meta.title,
      genre: spec.genre,
      tags: meta.tags,
      description: meta.description,
      controls: meta.controls,
      cover: coverRelPath,
      path: `games/${spec.slug}/index.html`,
      aspect: spec.aspect,
      featured: spec.featured,
      hidden: false,
      addedAt: today,
      order: spec.order
    };

    // Generate dedicated static SEO player page at public/play/<slug>/index.html
    const playSlugDir = path.join(PLAY_OUT_DIR, spec.slug);
    ensureDir(playSlugDir);
    fs.writeFileSync(path.join(playSlugDir, 'index.html'), generatePlayerPageHtml(record), 'utf8');
    console.log(`[PLAY]  Generated public/play/${spec.slug}/index.html`);

    gamesCatalog.push(record);
  }

  const catalogPayload = {
    site: {
      name: 'ZEROFRAME',
      tagline: 'INSTANT BROWSER GAMES // ZERO ADS',
      url: SITE_URL,
      updatedAt: new Date().toISOString()
    },
    genres: ['All', 'Arcade', 'Strategy', 'Runner', 'Rhythm', 'Puzzle'],
    games: gamesCatalog
  };
  const gamesJsonPath = path.join(DATA_OUT_DIR, 'games.json');
  fs.writeFileSync(gamesJsonPath, `${JSON.stringify(catalogPayload, null, 2)}\n`, 'utf8');
  console.log(`\n[DATA] Wrote ${gamesJsonPath} (${gamesCatalog.length} games)`);

  const sitemapPath = path.join(PUBLIC_DIR, 'sitemap.xml');
  fs.writeFileSync(sitemapPath, generateSitemapXml(gamesCatalog, today), 'utf8');
  console.log(`[SEO]  Wrote ${sitemapPath}`);

  const robotsPath = path.join(PUBLIC_DIR, 'robots.txt');
  fs.writeFileSync(robotsPath, generateRobotsTxt(), 'utf8');
  console.log(`[SEO]  Wrote ${robotsPath}`);

  vendorJsZip();

  console.log('\n=== ZeroFrame seed complete: all 5 games & SEO player pages ready ===');
}

main();
