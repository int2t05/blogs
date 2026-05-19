# Project Development Plan — Personal Blog

## Project Snapshot

| Item | Detail |
|------|--------|
| Project | Personal blog — Hexo static site with custom theme |
| Reference docs | [PRD.md](PRD.md) · [TECH.md](TECH.md) |
| Tech stack | Hexo 7 + EJS + Vanilla CSS/JS + Cloudflare Pages |
| Personnel | 1 developer (solo, part-time) |
| Budget | $0 (all free-tier services) |
| Target launch | 2 weeks (10 working days) |
| Repository | GitHub (to be created) |

## Milestone Map

```
 M0           M1            M2           M3          M4           M5           M6
Bootstrap → Design    →  Homepage  →  Post     →  Theme     →  CI/CD    →  Polish
(0.5d)      System       + Filter     Detail      Toggle       Deploy       & Launch
             (2d)         (2d)         + Pages     (1d)         (1d)         (2d)
                                       (1.5d)

  ██░░░░░░░░ ████████░░░ █████████░░ ██████████░ ███████████ ████████████ ██████████████
```

---

## M0 — Project Bootstrap

**Goal:** Hexo initialized, directory structure in place, local dev server running.

**Duration:** 0.5 day  
**Dependencies:** None  
**Deliverables:** `hexo server` starts successfully, sample "Hello World" post visible at `http://localhost:4000`.

### Files Created / Modified

| File | Action | Purpose |
|------|--------|---------|
| `package.json` | Create (via `hexo init`) | Declare Hexo and plugin dependencies |
| `_config.yml` | Modify (from Hexo default) | Site title, subtitle, description, language (`zh-CN`), timezone, URL placeholder, pagination (10/page), theme name (`landscape`) |
| `_config.landscape.yml` | Create | Theme override: nav menu items (`/`, `/about`, `/tags`), footer text, excerpt length |
| `.gitignore` | Create | Ignore `node_modules/`, `public/`, `.deploy_git/`, `db.json` |
| `scaffolds/post.md` | Modify | Default frontmatter template: `title`, `date`, `tags`, `categories`, `excerpt` |
| `scaffolds/page.md` | Modify | Default frontmatter template: `title`, `date` |
| `source/_posts/hello-world.md` | Create | First sample post with tags for testing |

### Acceptance

- [ ] `npm install` completes without errors
- [ ] `npx hexo server` starts at `http://localhost:4000`
- [ ] Default Hexo theme renders Hello World post
- [ ] `npx hexo generate` produces `public/` directory with static HTML

---

## M1 — Design System & Base Layout

**Goal:** Complete CSS design token system + base HTML shell. Every subsequent milestone builds on these foundations.

**Duration:** 2 days  
**Dependencies:** M0

### Files Created / Modified

| File | Action | Purpose |
|------|--------|---------|
| `themes/landscape/_config.yml` | Create | Theme defaults: enable tag page generation, set code highlight theme (`github` for light mode) |
| `themes/landscape/source/css/variables.css` | Create | **Single source of truth for all visual design.** CSS custom properties on `:root` for light mode (canvas `#faf9f5`, ink `#141413`, primary coral `#cc785c`, surface-card `#efe9de`, body `#3d3d3a`, muted `#6c6a64`, hairline `#e6dfd8`). Typography scale (h1 36px/400/1.15, h2 28px/400/1.2, h3 22px/400/1.3, body 16px/400/1.6, caption 13px/500/1.4, code 14px/400/1.6). Font stacks (serif display, sans body, mono code). Spacing scale (4px base). Border radius scale. Content max-width 720px. Dark mode overrides on `html[data-theme="dark"]` — see PRD §6.2 for exact token values. |
| `themes/landscape/source/css/base.css` | Create | Box-sizing reset, `body` defaults (font, color, background from variables), typography cascade (h1-h6, p, a, code, pre, blockquote), horizontal rule, selection color (coral tint). `.container` utility for max-width centering. `.sr-only` for screen-reader text. |
| `themes/landscape/source/css/header.css` | Create | Fixed/sticky top nav: site title (serif, left), nav links (sans, right). Cream background in light, dark-navy in dark. Hairline bottom border. Mobile: stacks vertically. |
| `themes/landscape/layout/layout.ejs` | Create | **Base HTML shell — renders `<html>`, `<head>`, `<body>` for every page.** `<head>` includes: charset, viewport meta, `<title>` (from page/site vars), `<link>` tags to all CSS files. `<body>` includes: header partial (site title + nav from `_config.landscape.yml`), `<%- body %>` content slot, footer partial (copyright + theme credit). `<script src="...main.js">` at end of body. This file is the single layout skeleton — every other template renders into its `<%- body %>` slot. |
| `themes/landscape/source/js/main.js` | Create | Shell only in this milestone: `DOMContentLoaded` handler, reads `localStorage` for theme preference, applies `data-theme` attribute. Theme toggle function stub. |

### Key Design Decisions (Locked at This Milestone)

- **All colors referenced via `var(--color-xxx)` only.** No hex value appears in any CSS file except `variables.css`. This is non-negotiable — it makes dark mode a one-file change and prevents color drift.
- **Typography uses font stacks from TECH.md §1 (Font Stack table).** Display serif stack, body Inter/sans stack, code mono stack. No web font imports yet.
- **Content max-width: 720px.** ~75 chars per line at 16px body. Applied via `.container` class on main content area.
- **Elevation is color-block, not shadow.** No `box-shadow` in the entire codebase. Depth comes from canvas ↔ surface-card contrast.

### Acceptance

- [ ] `variables.css` contains all tokens matching PRD §6.2 exactly
- [ ] `layout.ejs` renders valid HTML5 with all meta tags
- [ ] Browser shows cream canvas background + correct serif/sans font stacks
- [ ] Header renders site title + nav links from config
- [ ] No hardcoded hex values in any CSS file outside `variables.css`

---

## M2 — Homepage: Post List + Tag Filter

**Goal:** Homepage displays reverse-chronological post cards with a working tag filter bar. Matches PRD §5.2 (F05-F08).

**Duration:** 2 days  
**Dependencies:** M1

### Files Created / Modified

| File | Action | Purpose |
|------|--------|---------|
| `themes/landscape/layout/index.ejs` | Create | **Homepage template.** Top section: tag filter bar — "All" button + tag list generated from `site.tags` data. Active tag highlighted with coral accent. Main section: loops `page.posts` (Hexo's paginated post list), renders each as a card with title (h2, links to post permalink), date (formatted, muted), excerpt (from frontmatter or auto-truncated), and tag badges (small pills). Pagination nav at bottom: "← Older" / "Newer →" links. |
| `themes/landscape/source/css/post-list.css` | Create | Post card styles: `background: var(--color-surface-card)`, `border-radius: 12px` (`--rounded-lg`), `padding: 32px` (`--spacing-xl`). Card hover: subtle background shift (not shadow). Tag badge pills: `background: var(--color-canvas)`, `border: 1px solid var(--color-hairline)`, `border-radius: 9999px`. Active tag: `background: var(--color-primary)`, text white. Pagination: spaced "Previous / Next" links. |
| `themes/landscape/source/js/main.js` | Modify | Add `filterByTag(tag)` function: toggles `.hidden` class on post cards whose `data-tags` attribute doesn't include the selected tag. "All" clears filter. Reads initial tag from URL query param (`?tag=tech`). Updates URL on tag click via `history.pushState` (no page reload). |
| `source/_posts/` | Create 3-4 sample posts | Posts with varied tags (e.g., `tech`, `life`, `design`) to test tag filtering. Frontmatter includes `title`, `date`, `tags`, `excerpt`. Body has enough content to verify excerpt truncation. |

### Interactions (Client-Side Only)

```
Tag filter bar
  ┌──────────────────────────────────────────────┐
  │  [All]  [tech]  [design]  [life]  [travel]   │
  └──────────────────────────────────────────────┘

Click "tech"
  → JS adds `.hidden` to all cards without `data-tags~="tech"`
  → "tech" button gets `.active` (coral bg, white text)
  → URL updates to `/?tag=tech` (no page navigation)
  → "All" button loses `.active`

Click "All"
  → JS removes all `.hidden`
  → URL returns to `/`
```

### Acceptance

- [ ] Homepage lists all posts reverse-chronologically
- [ ] Each post card shows: title, date, excerpt, tag badges
- [ ] Clicking a tag filters posts (JS, no page reload)
- [ ] URL reflects active tag (`/?tag=tech`)
- [ ] "All" clears filter
- [ ] Pagination navigates between pages
- [ ] Page reload preserves filter state via URL query param
- [ ] Styling matches design tokens (cream cards, no shadows)

---

## M3 — Post Detail + Static Pages

**Goal:** Full article rendering, syntax-highlighted code blocks, responsive images, prev/next navigation, and generic page template for About. Matches PRD §5.3 (F09-F12) and §5.5 (F17-F18).

**Duration:** 1.5 days  
**Dependencies:** M2

### Files Created / Modified

| File | Action | Purpose |
|------|--------|---------|
| `themes/landscape/layout/post.ejs` | Create | **Article template.** Renders `page.title` as h1, `page.date` as muted caption, `page.content` as full article body, tags in footer linking to `/?tag=xxx`, prev/next post navigation using `page.prev` and `page.next` Hexo variables. |
| `themes/landscape/layout/page.ejs` | Create | **Generic static page template.** Same structure as post but without date, tags, or prev/next nav. Renders `page.title` + `page.content`. Used by `/about/` and any future static pages. |
| `themes/landscape/source/css/post-detail.css` | Create | Article typography: h2/h3 spacing, paragraph line-height (1.6 for readability), link color (coral), bold handling. Code blocks: dark background (`#1f1e1b` — surface-dark-soft), JetBrains Mono 14px, adequate padding, horizontal scroll on mobile (never wrap code lines). Inline code: subtle background on light, muted-on-dark. Images: `max-width: 100%`, `height: auto`, slight border-radius. Blockquotes: left coral border, subtle indent. Tables: hairline borders, striped rows. Post footer: tags as pill links, prev/next as spaced links. |
| `themes/landscape/source/css/about.css` | Create | Minimal. About page may have a profile photo (circular crop, 120px), bio text, social links. Uses same typography as post body. |
| `source/about/index.md` | Create | Placeholder author profile: name, short bio, avatar (from `/images/avatar.jpg`), social links. Content in Markdown. |
| `source/images/` | Create directory | Placeholder for local images. Add sample `avatar.jpg` and one test image for post content. |

### Key Template Logic

**post.ejs — Code Block Rendering**
Hexo's `highlight.js` integration auto-wraps code fences in `<figure class="highlight">` with line numbers. Post CSS targets these classes — no custom JS needed. The dark code-block background (`--color-surface-dark-soft`) mirrors the Claude Code product chrome aesthetic.

**post.ejs — Image Handling**
Hexo renders `![](url)` as `<img src="url">` by default. Post CSS enforces `max-width: 100%` for responsiveness. Explicit `width`/`height` on images in Markdown (via HTML if needed) prevents CLS.

### Acceptance

- [ ] Post detail page renders title, date, full body from Markdown
- [ ] Code blocks have syntax highlighting and dark background
- [ ] Inline code is visually distinct
- [ ] Images are responsive (no horizontal overflow on mobile)
- [ ] Post footer shows tag links + prev/next navigation
- [ ] `/about/` renders content from `source/about/index.md`
- [ ] Any new `source/xxx/index.md` renders automatically via `page.ejs`

---

## M4 — Theme Toggle + Dark Mode

**Goal:** Light/dark mode toggle in header. Preference persisted across sessions, first visit respects OS setting. Matches PRD §5.4 (F13-F16).

**Duration:** 1 day  
**Dependencies:** M3 (needs all pages built to verify complete coverage)

### Files Created / Modified

| File | Action | Purpose |
|------|--------|---------|
| `themes/landscape/source/css/variables.css` | Modify | Add `html[data-theme="dark"]` block with all dark-mode token overrides: `--color-canvas: #181715`, `--color-surface-card: #252320`, `--color-ink: #faf9f5`, `--color-body: #a09d96`, `--color-muted: #8e8b82`, `--color-hairline: #2a2825`. Coral (`--color-primary`) stays unchanged across modes. Code block background shifts darker. |
| `themes/landscape/source/js/main.js` | Modify | Implement theme toggle: `initTheme()` reads `localStorage.theme` → falls back to `prefers-color-scheme` media query → falls back to `light`. Sets `document.documentElement.dataset.theme`. `toggleTheme()` flips value, updates `localStorage`, updates DOM attribute. Theme toggle button event listener. |
| `themes/landscape/layout/layout.ejs` | Modify | Add theme toggle `<button>` in header (sun/moon icon via inline SVG or Unicode characters ☀/☾). Button is 36px circle with hairline border, coral on hover. No text label — icon only. |

### Theme Toggle Logic

```javascript
// On page load
const theme = localStorage.getItem('theme')
  || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
document.documentElement.dataset.theme = theme;

// On toggle click
const newTheme = current === 'dark' ? 'light' : 'dark';
document.documentElement.dataset.theme = newTheme;
localStorage.setItem('theme', newTheme);
```

**Why `data-theme` on `<html>` instead of class:** CSS attribute selector `html[data-theme="dark"]` is explicit and avoids class-name collisions. `localStorage` key is `theme`, value is `"light"` or `"dark"`.

### Acceptance

- [ ] Toggle button switches between cream-canvas (light) and dark-navy (dark) color schemes
- [ ] All pages work in both modes (homepage, post detail, about)
- [ ] Code blocks remain readable in both modes
- [ ] Page reload preserves theme choice
- [ ] First visit with no stored preference respects OS `prefers-color-scheme`
- [ ] No flash of wrong theme on page load (script runs before paint)

---

## M5 — CI/CD Pipeline & Deployment

**Goal:** Push to `main` triggers automated build and deploy to Cloudflare Pages. Live URL functional.

**Duration:** 1 day  
**Dependencies:** M4 (site must be feature-complete before wiring deploy)

### Files Created / Modified

| File | Action | Purpose |
|------|--------|---------|
| `.github/workflows/deploy.yml` | Create | **GitHub Actions workflow.** Trigger: `push` to `main` branch. Jobs: (1) `build-and-deploy` on `ubuntu-latest`. Steps: checkout repo → setup Node 22 (with npm cache) → `npm ci` → `npx hexo generate` → deploy `public/` to Cloudflare Pages via `cloudflare/wrangler-action@v3`. Cloudflare API token stored in GitHub Secrets as `CLOUDFLARE_API_TOKEN`. |
| `package.json` | Modify | Add `wrangler` to `devDependencies`. Add npm scripts: `"build": "hexo generate"`, `"server": "hexo server"`, `"deploy": "wrangler pages deploy public/"`. |
| `_config.yml` | Modify | Set `url:` to the Cloudflare Pages `.pages.dev` domain (or custom domain). Set `root: /`. |
| `README.md` | Create | Project overview, local dev setup instructions (`npm install`, `npx hexo server`), how to create a post (`npx hexo new post "Title"`), how to deploy (push to main), directory structure reference, link to PRD/TECH/PLAN docs. |

### CI/CD Workflow

```yaml
name: Deploy
on:
  push:
    branches: [main]
jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: 'npm'
      - run: npm ci
      - run: npx hexo generate
      - uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          command: pages deploy public/ --project-name=blog --branch=main
```

### Acceptance

- [ ] Push to `main` triggers GitHub Actions workflow
- [ ] `hexo generate` completes without errors in CI
- [ ] `public/` is deployed to Cloudflare Pages
- [ ] Live URL displays the blog correctly (all pages, both themes)
- [ ] Subsequent pushes update the live site within 60 seconds
- [ ] README has clear setup instructions a new developer can follow

---

## M6 — Polish, Performance & Launch

**Goal:** Responsive design verified, performance targets met, final testing complete. Ready for public access.

**Duration:** 2 days  
**Dependencies:** M5 (site live, can run Lighthouse against real URL)

### Files Modified

| File | Action | Purpose |
|------|--------|---------|
| `themes/landscape/source/css/base.css` | Modify | Add responsive breakpoints: `<768px` — reduce h1 to 28px, single-column layout, reduced card padding. `768-1024px` — intermediate sizing. `>1024px` — full desktop layout with 720px content width. Add `prefers-reduced-motion` media query disabling transitions. |
| `themes/landscape/source/css/post-list.css` | Modify | Responsive card grid: mobile single-column, desktop single-column (720px max). Cards reduce padding on mobile (32px → 24px). Tag bar wraps on narrow screens. |
| `themes/landscape/source/css/post-detail.css` | Modify | Code blocks get `overflow-x: auto` on mobile (no line wrapping). Image max-width ensures no horizontal scroll. |
| `themes/landscape/source/css/header.css` | Modify | Mobile: site title remains, nav collapses to minimal (or hidden behind simple menu). |
| `themes/landscape/layout/layout.ejs` | Modify | Add `<meta name="theme-color">` (dynamic via JS or static cream). Add `width`/`height` on any template-rendered images. Add `loading="lazy"` on post images. |
| `source/_posts/hello-world.md` + sample posts | Modify | Ensure sample posts exercise all content types: code blocks, images (local + external URL), blockquotes, lists, tables, inline formatting. |

### Performance Checklist (Target: Lighthouse 98+)

| Check | Action |
|-------|--------|
| No render-blocking resources | All CSS loaded via `<link>` in `<head>` — static site, minimal CSS. Verify no external fonts block FCP. |
| Minimal JS | `main.js` is the only script. Verify size <5KB. |
| Image optimization | All sample images <200KB, proper dimensions. Document WebP/AVIF recommendation in README. |
| Semantic HTML | `<main>`, `<article>`, `<nav>`, `<header>`, `<footer>` used correctly. |
| Meta tags | `description`, `viewport`, `theme-color` present. |

### Final Acceptance (Full PRD §9 Audit)

- [ ] **Publish flow:** Create new `.md` → `hexo generate` → post appears on homepage
- [ ] **Tag filtering:** Click tag → filter works → URL reflects state → refresh preserves filter
- [ ] **Theme toggle:** Click → switches modes → refresh preserves → OS preference respected on first visit
- [ ] **About page:** `/about/` renders profile content
- [ ] **Image rendering:** Local + external URL images render, are responsive, no layout shift
- [ ] **Responsive:** Readable and functional at 320px, 768px, 1024px, 1440px
- [ ] **Performance:** Lighthouse Performance ≥ 98, total page weight <100KB (excl. images), JS <5KB, CSS <15KB
- [ ] **Deployment:** Push to main → CI passes → live URL updated within 60s
- [ ] **Cross-browser:** Chrome, Firefox, Safari, Edge — all render correctly

---

## Risk Register

| # | Risk | Probability | Impact | Mitigation | Owner |
|---|------|------------|--------|------------|-------|
| R1 | Hexo plugin compatibility issues with Node 22 | Low | M | Pin Node version; test `hexo generate` in CI early (M0). Fallback: Node 20 LTS. | Dev |
| R2 | Dark mode color contrast fails WCAG AA on certain elements | Medium | L | Audit contrast ratios during M4. Coral on dark may need slight lightening. | Dev |
| R3 | Cloudflare Pages build limit (500/mo) exceeded | Very Low | M | Personal blog cadence (~8 pushes/mo) stays well under. Alert if build count approaches 400. | Dev |
| R4 | Code syntax highlighting theme conflicts with dark mode | Low | M | Hexo's default `highlight.js` supports theme switching. If needed, use `atom-one-dark` theme for dark mode via CSS overrides. | Dev |
| R5 | `localStorage` unavailable (private browsing, old browser) | Low | L | Theme toggle degrades gracefully: `try/catch` around `localStorage` access, falls back to `prefers-color-scheme` only. | Dev |
| R6 | Tag filter breaks with large number of posts/tags | Low | L | Vanilla JS `querySelectorAll` + class toggle handles thousands of DOM nodes efficiently. Test with 100 sample posts. If slow: virtual scrolling (unlikely needed at blog scale). | Dev |
| R7 | Cloudflare Pages global CDN propagation delay | Low | L | Cloudflare claims instant purge. If stale content observed: add cache-control headers via `_headers` file. | Dev |

## Progress Tracking Rules

1. **One milestone at a time.** Do not start M(N+1) until M(N) acceptance criteria are all checked.
2. **Commit per file or logical group.** No monolithic "finished milestone" commits. Each commit message references the file and its role.
3. **Test locally before pushing.** `npx hexo server` must show correct output before any commit.
4. **Acceptance criteria are binary.** A checkmark means the thing works, verified in browser. No "mostly works" or "should be fine."
5. **If blocked, flag immediately.** Don't work around — the milestone boundaries exist so problems surface early.

## Post-Launch (vNext Candidates)

These are deliberately excluded from v1 scope but noted here because the architecture supports them:

| Feature | Effort | Architecture readiness |
|---------|--------|----------------------|
| RSS/Atom feed | 1h | Add `hexo-generator-feed` plugin, config only |
| Giscus comments | 2h | Add `<script>` to `post.ejs` — no architecture change |
| Search (client-side) | 4h | Add `hexo-generator-search` → JSON index → vanilla JS search input |
| Google Analytics | 1h | Add `<script>` to `layout.ejs` — no architecture change |
| Custom domain | 2h | Cloudflare Pages dashboard + DNS config — no code change |
| Image optimization plugin | 2h | Add `hexo-image-resizer` or similar |
