# ZeroFrame

Ad-free, dark-mode obsidian & carbon browser gaming portal (`zeroframeplay.pages.dev`, domain-ready for `zeroframeplay.com`) built with pure HTML, CSS, and vanilla ES Modules.

## Structure

- `scripts/seed-games.mjs` — Builds sibling game projects for standalone web (`base: './'`), strips external SDK scripts, copies builds & `16:9` covers into `public/`, generates dedicated SEO player pages at `public/play/<slug>/index.html`, and outputs `public/data/games.json`, `public/sitemap.xml`, and `public/robots.txt`.
- `public/index.html` — Dark cinema hero banner, instant search bar, genre filter pills, and visual-first `16:9` game grid.
- `public/play/<slug>/index.html` — Auto-detecting theater player (full-bleed `100dvw × 100dvh` portrait mode on mobile/touch; centered `16:9` cinema stage with bottom control bar, collapsible controls drawer, fullscreen, and quick-switch strip on desktop) with unique SEO & Open Graph metadata.
- `public/about/`, `public/privacy-policy/`, `public/terms/`, `public/contact/` — Static dark-mode compliance pages.

## Usage

```bash
npm install
npm run seed   # Build & seed sibling games + SEO /play/<slug>/ pages into public/
npm run dev    # Preview locally at http://127.0.0.1:8788/
```

Set `SITE_URL=https://zeroframeplay.com` before running `npm run seed` when switching canonicals/sitemap to the custom domain. Deploy `public/` directly to Cloudflare Pages with no build step required.
