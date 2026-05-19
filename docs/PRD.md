# Product Requirements Document — Personal Blog

## 1. Product Overview

A minimalist, high-performance personal blog built on [Hexo](https://hexo.io/). All content lives as Markdown files in a GitHub repository, deployed via serverless/static hosting. The author writes a Markdown file, pushes to GitHub, and the blog updates automatically.

The visual identity follows the Claude design language: warm cream canvas, coral accent, dark navy product surfaces, slab-serif display headlines paired with humanist sans body. The reading experience feels editorial — like a literary column, not a SaaS template.

## 2. Goals

- **Zero-friction publishing.** Write a `.md` file, commit, push — live in seconds.
- **All content is Markdown.** Blog posts, personal profile, navigation, even structured metadata — all MD-driven. Adding, editing, and removing content is a file operation.
- **Tag-based filtering.** Readers filter posts by tag; the UI stays clean and simple.
- **Light/Dark mode.** Toggle between a cream-canvas reading surface and a dark navy reading surface.
- **Extreme performance.** Static output, minimal JS, no heavy frameworks. Loads near-instantly.
- **Modular architecture.** Theme and configuration structured so that new features (search, RSS, i18n) can be added without rewriting the core.

## 3. Non-Goals

- No CMS, no admin panel, no WYSIWYG editor.
- No comments system (can be added later via third-party).
- No user authentication or multi-user support.
- No analytics dashboard (can be added via lightweight script).

## 4. User Stories

### 4.1 Author

- As an author, I add a new blog post by creating a `.md` file in `source/_posts/`.
- As an author, I update my personal info by editing `source/about/index.md`.
- As an author, I run `hexo generate && hexo deploy` (or push to trigger CI/CD) to publish.
- As an author, I embed images via local files or external URLs.

### 4.2 Reader

- As a reader, I land on a clean post list with titles, dates, excerpts, and tags.
- As a reader, I click a tag to filter posts matching that tag.
- As a reader, I click a post to read it on a dedicated page.
- As a reader, I toggle between light and dark reading modes.
- As a reader, I visit `/about` to see the author's profile.

## 5. Functional Requirements

### 5.1 Content Management (Hexo Core)

| ID | Requirement |
|----|-------------|
| F01 | Blog posts stored as `source/_posts/{slug}.md` with YAML frontmatter (`title`, `date`, `tags`, `categories`, `excerpt`). |
| F02 | Static pages (e.g., About) stored as `source/{page}/index.md`. |
| F03 | `_config.yml` controls site metadata, navigation, and theme settings. |
| F04 | Images placed in `source/images/` or referenced by external URL. |

### 5.2 Post Listing (Homepage)

| ID | Requirement |
|----|-------------|
| F05 | Reverse-chronological list of all published posts. |
| F06 | Each post card shows: title, date, excerpt (auto-generated or from frontmatter), and tag badges. |
| F07 | Pagination: N posts per page (configurable, default 10). |
| F08 | Tag filter bar: clicking a tag filters the post list to only posts with that tag. Active tag is visually distinct. Selecting "All" clears the filter. |

### 5.3 Post Detail

| ID | Requirement |
|----|-------------|
| F09 | Full post rendered from Markdown with syntax-highlighted code blocks. |
| F10 | Images render responsively. |
| F11 | Post footer shows tags; each tag links back to the filtered homepage. |
| F12 | Post footer shows previous/next post navigation. |

### 5.4 Theme

| ID | Requirement |
|----|-------------|
| F13 | Light mode uses cream canvas (`#faf9f5`) with warm ink text (`#141413`). |
| F14 | Dark mode uses dark navy surfaces (`#181715`) with cream-tinted text (`#faf9f5`). |
| F15 | Theme toggle button in the header. Preference persists via `localStorage`. |
| F16 | First-visit theme respects `prefers-color-scheme`. |

### 5.5 About Page

| ID | Requirement |
|----|-------------|
| F17 | Single page rendering `source/about/index.md`. |
| F18 | Supports same Markdown features as posts (images, code, links). |

## 6. Technical Architecture

```
blogs/
├── _config.yml              # Hexo site config
├── _config.landscape.yml    # Theme override config
├── source/
│   ├── _posts/              # Blog posts (*.md)
│   ├── about/
│   │   └── index.md         # Personal profile
│   └── images/              # Local images
├── themes/
│   └── landscape/           # Custom theme (extends/rewrites default)
│       ├── _config.yml
│       ├── layout/
│       │   ├── layout.ejs   # Base shell (head, header, footer)
│       │   ├── index.ejs    # Post list + tag filter
│       │   ├── post.ejs     # Post detail
│       │   ├── page.ejs     # Static pages
│       │   └── tag.ejs      # Tag-filtered listing
│       └── source/
│           ├── css/
│           │   ├── variables.css   # Design tokens
│           │   ├── base.css        # Reset, typography, layout
│           │   ├── header.css
│           │   ├── post-list.css
│           │   ├── post-detail.css
│           │   ├── about.css
│           │   └── theme-toggle.css
│           └── js/
│               └── main.js          # Tag filter + theme toggle
└── .github/
    └── workflows/
        └── deploy.yml       # CI/CD: hexo generate + deploy
```

### 6.1 Technology Stack

| Layer | Choice | Rationale |
|-------|--------|-----------|
| Static generator | Hexo 7.x | Mature, Node.js, Markdown-native, large plugin ecosystem |
| Template engine | EJS (Hexo default) | Ships with Hexo, zero-config |
| CSS | Plain CSS with custom properties | No build step for styles; `variables.css` defines the design tokens |
| JavaScript | Vanilla JS, no framework | Tag filtering + theme toggle need ~100 lines total; a framework is unnecessary weight |
| Hosting | GitHub Pages / Vercel | Static files, free tier, auto-deploy on push |
| CI/CD | GitHub Actions | `hexo generate` on push, deploy to hosting |

### 6.2 Design Tokens

Derived from the Claude design system, adapted for long-form reading.

**Light Mode:**

```
--color-canvas:        #faf9f5   /* Page background */
--color-surface-card:  #efe9de   /* Post card background */
--color-primary:       #cc785c   /* Coral accent — links, active tags, CTA */
--color-ink:           #141413   /* Headlines */
--color-body:          #3d3d3a   /* Body text */
--color-muted:         #6c6a64   /* Dates, meta */
--color-hairline:      #e6dfd8   /* Borders, dividers */
```

**Dark Mode:**

```
--color-canvas:        #181715   /* Page background (surface-dark) */
--color-surface-card:  #252320   /* Card background (surface-dark-elevated) */
--color-primary:       #cc785c   /* Coral — unchanged between modes */
--color-ink:           #faf9f5   /* Headlines (on-dark) */
--color-body:          #a09d96   /* Body text (on-dark-soft) */
--color-muted:         #8e8b82   /* Meta */
--color-hairline:      #2a2825   /* Borders on dark */
```

**Typography:**

| Use | Font Stack |
|-----|-----------|
| Headlines (h1–h3) | `"Tiempos Headline", "Cormorant Garamond", "EB Garamond", Garamond, serif` |
| Body | `Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` |
| Code | `"JetBrains Mono", "Fira Code", Consolas, monospace` |

**Typography Scale:**

| Token | Size / Weight / Line-height |
|-------|----------------------------|
| h1 (post title) | 36px / 400 / 1.15 |
| h2 | 28px / 400 / 1.2 |
| h3 | 22px / 400 / 1.3 |
| Body | 16px / 400 / 1.6 (generous for reading) |
| Caption / Meta | 13px / 500 / 1.4 |
| Code | 14px / 400 / 1.6 |

**Spacing:** 4px base unit. Section gaps: 48px. Card padding: 32px. Content max-width: 720px (optimal reading measure).

### 6.3 Key Design Decisions

- **Serif headlines, sans body.** The visual voice is literary and editorial, not technical documentation. This is the defining brand characteristic.
- **Coral is scarce.** Coral (`#cc785c`) appears only on links, the active tag indicator, and the theme toggle. It is never used as a background fill — the brand uses cream and dark navy for surfaces.
- **No shadows.** Depth comes from surface-color contrast (cream → cream-card → dark), not box-shadows. This keeps the UI flat, fast to render, and clean.
- **Content max-width 720px.** ~75 characters per line at 16px — the typographic ideal for extended reading.
- **No web fonts at runtime unless proven needed.** System fonts (Inter via `-apple-system`, serif fallbacks) load instantly. Evaluate adding Google Fonts or self-hosted fonts only if the fallback quality is unacceptable.

## 7. Performance Requirements

| ID | Metric | Target |
|----|--------|--------|
| P01 | Time to First Byte | < 200ms (static CDN) |
| P02 | First Contentful Paint | < 1.0s on 3G |
| P03 | Largest Contentful Paint | < 1.5s on 3G |
| P04 | Total JS size | < 5 KB (minified) |
| P05 | Total CSS size | < 15 KB (minified) |
| P06 | Lighthouse Performance score | 98+ |
| P07 | No JS framework dependency | Zero |
| P08 | No CSS framework dependency | Zero |

**How:**
- Hexo outputs static HTML. No runtime generation.
- CSS is hand-written, no preprocessor required at this scale. Custom properties handle theming.
- JS is a single vanilla file: tag filter click handler + theme toggle (set CSS class on `<html>`).
- No webfont load blocks rendering. System font stack renders immediately.
- Images: use responsive `<img>` with explicit `width`/`height` to prevent layout shift.

## 8. Browser & Device Support

- Modern evergreen browsers (Chrome, Firefox, Safari, Edge — last 2 versions).
- Mobile-first responsive: single-column on small screens, content width capped at 720px on desktop.
- No IE support.

## 9. Acceptance Criteria

1. **Publish flow:** Create `source/_posts/hello-world.md`, run `hexo generate`, confirm `public/index.html` lists the post.
2. **Tag filtering:** Homepage shows all posts. Click tag "tech" → only posts tagged "tech" visible. URL reflects `?tag=tech` or `/tags/tech/`.
3. **Theme toggle:** Click toggle → page switches between cream and dark navy. Reload → preference preserved.
4. **About page:** Navigate to `/about` → renders `source/about/index.md` content.
5. **Image rendering:** Post with `![](/images/photo.jpg)` and `![](https://example.com/img.jpg)` — both render correctly.
6. **Responsive:** Post list and post detail are readable on 320px–1440px+ widths.
7. **Performance:** Lighthouse Performance ≥ 98. Total page weight < 100 KB (excluding images).
8. **Deployment:** Push to `main` branch → GitHub Actions runs `hexo generate` → deploys to hosting → live URL reflects changes within 60 seconds.

## 10. Out of Scope (v1)

- Search (can add via Hexo plugin or client-side search index later)
- RSS/Atom feed (can add via `hexo-generator-feed`)
- Comments (can add via Giscus/Utterances later)
- Analytics
- i18n / multi-language
- Custom domain management (handled at hosting layer, not blog code)
