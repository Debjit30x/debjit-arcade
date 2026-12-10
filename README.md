# Debjit Arcade

Ad-free, stark monochrome editorial static web gaming portal built with pure HTML, CSS, and vanilla ES Modules, featuring a client-side GitHub Git Tree API Admin CMS (`/admin/`).

## Structure

- `scripts/seed-games.mjs` — Builds sibling game projects for standalone web (`base: './'`), strips external SDK scripts, copies builds & `16:9` covers into `public/`, and generates `public/data/games.json`, `public/sitemap.xml`, and `public/robots.txt`.
- `public/index.html` — Featured hero spotlight + filterable catalog (`All`, `Arcade`, `Strategy`, `Runner`, `Rhythm`, `Puzzle`).
- `public/play/index.html?game=<slug>` — Fullscreen theater player with `touch-action: none`, `Desktop 16:9` / `Mobile 9:16` viewport toggle, desktop + mobile controls, and quick-switch bar.
- `public/admin/index.html` — 100% client-side GitHub-backed CMS using vendored `JSZip` and atomic Git Tree API commits.
- `public/about/`, `public/privacy-policy/`, `public/terms/`, `public/contact/` — Static compliance pages.

## Usage

```bash
npm install
npm run seed   # Build & seed all sibling games into public/
npm run dev    # Preview locally at http://127.0.0.1:8788/
```

Deploy `public/` directly to Cloudflare Pages with no build step required.
