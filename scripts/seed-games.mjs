#!/usr/bin/env node
/**
 * seed-games.mjs
 *
 * Scans the 5 sibling game folders in `..`, builds each game for standalone web
 * (`base: './'`) with any CrazyGames SDK script tags stripped out, copies builds
 * into `public/games/<slug>/`, copies `store-assets/cover-16x9.png` into
 * `public/assets/covers/<slug>.png` (or generates a crisp monochrome SVG cover
 * fallback), bundles `jszip.min.js` for the client-side Admin CMS, and generates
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
const COVERS_OUT_DIR = path.join(PUBLIC_DIR, 'assets', 'covers');
const DATA_OUT_DIR = path.join(PUBLIC_DIR, 'data');
const VENDOR_OUT_DIR = path.join(PUBLIC_DIR, 'studio-ops-9x7k', 'vendor');

const SITE_URL = 'https://debjit-arcade.pages.dev';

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
  // Strip any CrazyGames, Poki, GameDistribution, or ad-network script tags defensively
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

function generateMonochromeSvgCover(title, genre, index) {
  const num = String(index).padStart(2, '0');
  const safeTitle = escapeXml(title.toUpperCase());
  const safeGenre = escapeXml(genre.toUpperCase());
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">
  <rect width="1600" height="900" fill="#000000"/>
  <g stroke="#FFFFFF" stroke-width="1" opacity="0.22">
    <line x1="0" y1="150" x2="1600" y2="150"/>
    <line x1="0" y1="300" x2="1600" y2="300"/>
    <line x1="0" y1="450" x2="1600" y2="450"/>
    <line x1="0" y1="600" x2="1600" y2="600"/>
    <line x1="0" y1="750" x2="1600" y2="750"/>
    <line x1="320" y1="0" x2="320" y2="900"/>
    <line x1="640" y1="0" x2="640" y2="900"/>
    <line x1="960" y1="0" x2="960" y2="900"/>
    <line x1="1280" y1="0" x2="1280" y2="900"/>
  </g>
  <rect x="48" y="48" width="1504" height="804" fill="none" stroke="#FFFFFF" stroke-width="2"/>
  <rect x="96" y="96" width="220" height="48" fill="#FFFFFF"/>
  <text x="206" y="128" fill="#000000" font-family="Consolas, Menlo, monospace" font-size="22" font-weight="700" text-anchor="middle" letter-spacing="3">${safeGenre}</text>
  <text x="1504" y="132" fill="#FFFFFF" font-family="Consolas, Menlo, monospace" font-size="26" text-anchor="end" letter-spacing="4">NO.${num} // 16:9</text>
  <text x="96" y="490" fill="#FFFFFF" font-family="Helvetica Neue, Arial, sans-serif" font-size="88" font-weight="800" letter-spacing="-2">${safeTitle}</text>
  <line x1="96" y1="540" x2="1504" y2="540" stroke="#FFFFFF" stroke-width="2"/>
  <text x="96" y="610" fill="#FFFFFF" font-family="Consolas, Menlo, monospace" font-size="24" letter-spacing="4">DEBJIT ARCADE // STANDALONE WEB EDITION // ZERO ADS</text>
  <rect x="96" y="704" width="260" height="72" fill="#FFFFFF"/>
  <text x="226" y="750" fill="#000000" font-family="Consolas, Menlo, monospace" font-size="26" font-weight="700" text-anchor="middle" letter-spacing="4">PLAY NOW</text>
</svg>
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
      loc: `${SITE_URL}/play/?game=${encodeURIComponent(g.slug)}`,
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
  console.log('=== Debjit Arcade :: Seeding Games ===');
  ensureDir(PUBLIC_DIR);
  ensureDir(GAMES_OUT_DIR);
  ensureDir(COVERS_OUT_DIR);
  ensureDir(DATA_OUT_DIR);

  const today = new Date().toISOString().slice(0, 10);
  const gamesCatalog = [];

  for (const spec of GAME_SOURCES) {
    const gameDir = path.join(PARENT_DIR, spec.folder);
    if (!fs.existsSync(gameDir)) {
      throw new Error(`Missing sibling game folder: ${gameDir}`);
    }

    // 1. Build standalone web version (`base: './'`, mode: 'web')
    buildGame(gameDir, spec.slug);

    // 2. Copy build output into public/games/<slug>/
    const distDir = path.join(gameDir, 'dist');
    const distIndex = path.join(distDir, 'index.html');
    if (!fs.existsSync(distIndex)) {
      throw new Error(`Build did not produce ${distIndex}`);
    }

    const outGameDir = path.join(GAMES_OUT_DIR, spec.slug);
    emptyDir(outGameDir);
    copyDirRecursive(distDir, outGameDir);

    // 3. Defensively strip CrazyGames / external ad SDK script tags from index.html
    const outIndexPath = path.join(outGameDir, 'index.html');
    const originalHtml = fs.readFileSync(outIndexPath, 'utf8');
    const cleanHtml = stripExternalSdkTags(originalHtml);
    if (/crazygames\.com/i.test(cleanHtml)) {
      throw new Error(`CrazyGames script reference still present in ${outIndexPath}`);
    }
    fs.writeFileSync(outIndexPath, cleanHtml, 'utf8');

    // 4. Read metadata
    const meta = readMetadata(gameDir, spec);

    // 5. Copy 16:9 cover PNG or generate monochrome SVG fallback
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

    gamesCatalog.push({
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
    });
  }

  // 6. Write public/data/games.json
  const catalogPayload = {
    site: {
      name: 'DEBJIT ARCADE',
      tagline: 'INDEPENDENT WEB GAMES // ZERO ADS',
      url: SITE_URL,
      updatedAt: new Date().toISOString()
    },
    genres: ['All', 'Arcade', 'Strategy', 'Runner', 'Rhythm', 'Puzzle'],
    games: gamesCatalog
  };
  const gamesJsonPath = path.join(DATA_OUT_DIR, 'games.json');
  fs.writeFileSync(gamesJsonPath, `${JSON.stringify(catalogPayload, null, 2)}\n`, 'utf8');
  console.log(`\n[DATA] Wrote ${gamesJsonPath} (${gamesCatalog.length} games)`);

  // 7. Write public/sitemap.xml & public/robots.txt
  const sitemapPath = path.join(PUBLIC_DIR, 'sitemap.xml');
  fs.writeFileSync(sitemapPath, generateSitemapXml(gamesCatalog, today), 'utf8');
  console.log(`[SEO]  Wrote ${sitemapPath}`);

  const robotsPath = path.join(PUBLIC_DIR, 'robots.txt');
  fs.writeFileSync(robotsPath, generateRobotsTxt(), 'utf8');
  console.log(`[SEO]  Wrote ${robotsPath}`);

  // 8. Copy vendored JSZip if available
  vendorJsZip();

  console.log('\n=== Seed complete: all 5 games ready in public/ ===');
}

main();
