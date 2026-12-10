# Debjit Arcade

Ad-free, dark-mode obsidian & carbon browser gaming portal built with pure HTML, CSS, and vanilla ES Modules.

## Structure

- `scripts/seed-games.mjs` — Builds sibling game projects for standalone web (`base: './'`), strips external SDK scripts, copies builds & `16:9` covers into `public/`, and generates `public/data/games.json`, `public/sitemap.xml`, and `public/robots.txt`.
- `public/index.html` — Dark cinema hero banner, instant search bar, genre filter pills, and visual-first `16:9` game grid.
- `public/play/index.html?game=<slug>` — Auto-detecting theater player (full-bleed `100dvw × 100dvh` portrait mode on mobile/touch; centered `16:9` cinema stage with bottom control bar, collapsible controls drawer, fullscreen, and quick-switch strip on desktop).
- `public/about/`, `public/privacy-policy/`, `public/terms/`, `public/contact/` — Static compliance pages.

## Usage

```bash
npm install
npm run seed   # Build & seed sibling games into public/
npm run dev    # Preview locally at http://127.0.0.1:8788/
```

Deploy `public/` directly to Cloudflare Pages with no build step required.
