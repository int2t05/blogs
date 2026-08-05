# Technical Architecture Document — Personal Blog

## 1. Technology Selection

### Selection Process

The PRD defines a **Markdown-driven, statically-generated, performance-first personal blog**. The core constraints are: (a) all content as `.md` files, (b) deploy to static/serverless hosting, (c) zero JS framework overhead, (d) modular theme architecture for future extensibility.

Selection criteria weighted as: **performance (40%) > simplicity (30%) > extensibility (20%) > ecosystem (10%)**.

### Static Site Generator

| Framework | Build 1K pages | Language | JS payload | Learning curve | Best for |
|-----------|---------------|----------|------------|----------------|----------|
| **Hexo 8** | ~45s | Node.js (EJS) | Minimal | Low | Medium blogs, rich CN ecosystem |
| Hugo | **<1s** | Go (Go templates) | Minimal | Moderate | Large content sites, raw speed |
| Astro | 15-25s | JS/TS (multi-framework) | **Zero by default** | Low (JS devs) | Performance + component flexibility |
| Next.js | 45-90s | React/TS | React runtime (~40KB) | Low (React devs) | Dynamic applications |
| Eleventy | 10-20s | Node.js (multi-template) | Minimal | Low | Flexible static sites |
| Jekyll | ~187s | Ruby (Liquid) | Minimal | Low | GitHub-native, stable but declining |

**Selection: Hexo 8**

Rationale:
- **Mature in the Node.js ecosystem** — 39K+ GitHub stars, active plugin ecosystem, battle-tested for blogs.
- **Native Markdown + frontmatter** — no custom MDX syntax, no component imports in content. Pure `.md` files with YAML headers.
- **EJS templating** — ships with Hexo; no extra template engine to learn. Sufficiently expressive for blog layouts without the overhead of React/Vue components.
- **Build speed adequate for personal scale** — Hexo builds 1,000 pages in ~45 seconds. At this blog's scale (10s-100s of posts), build time is measured in single-digit seconds — well within CI pipeline tolerance.
- **Rich Chinese-language resources** — the Hexo community has extensive Chinese documentation and plugins, directly relevant to this project's context.

Why not Hugo: Go template syntax is a meaningful onboarding cost for a Node.js team. Build speed advantage (1ms/page vs 45ms/page) is irrelevant at personal-blog scale.
Why not Astro: `.astro` file format has smaller AI training corpus; component model is overkill for a blog with vanilla CSS/JS. The "zero JS by default" benefit is moot when we already ship zero JS framework code.
Why not Next.js: React runtime (~40KB gzipped) contradicts the performance requirement. Static export mode is a second-class feature compared to SSR/ISR.

### Hosting

| Platform | Free bandwidth | Global TTFB | Build minutes | Custom domain + HTTPS | Business use |
|----------|---------------|-------------|---------------|----------------------|--------------|
| **Vercel** | 100 GB | ~100ms (region-dependent) | 6,000 min/mo | Yes | Hobby only |
| Cloudflare Pages | Unlimited | <60ms globally | 500 builds/mo | Yes | Allowed |
| Netlify | 100 GB | ~175ms (weaker edge) | 300 min/mo | Yes | Allowed |
| GitHub Pages | No formal cap | ~1.4s (no global CDN) | N/A (static push) | Yes | Allowed |

**Selection: Vercel** (actual deployment)

Rationale:
- **Git integration, zero repo config** — push to `main` triggers build + deploy automatically; the repo carries no deployment configuration at all.
- **Generous free tier** — 100 GB bandwidth and 6,000 build minutes per month are far beyond personal-blog needs.
- **Custom domain + HTTPS** managed by the platform.

### CI/CD

**Selection: Vercel Git integration** (actual deployment)

Rationale:
- Push to `main` triggers an automatic Vercel build and deploy via Vercel's GitHub integration — no workflow file in the repo, no extra CI service.
- The repository itself stays pure static: no deploy config, no wrangler, no GitHub Actions workflow (the only workflow, `weekly-blog.yml`, automates content generation, not deployment).

### Font Stack

| Role | Primary | Fallback | Rationale |
|------|---------|----------|-----------|
| Display (h1-h3) | Tiempos Headline | Cormorant Garamond → EB Garamond → Garamond → serif | Slab-serif editorial voice; matches Claude design language |
| Body | Inter | -apple-system → BlinkMacSystemFont → Segoe UI → Roboto → sans-serif | Humanist sans, excellent screen readability, system-font fast path |
| Code | JetBrains Mono | Fira Code → Consolas → monospace | Ligature support, clear at small sizes |

**Font delivery decision: system fonts first, evaluate adding Google Fonts later.**
Inter is available on 90%+ of devices via system font stack alone. Cormorant Garamond may need a Google Fonts `@import` — measure the performance impact before deciding. Default position: no web font requests that block First Contentful Paint.

### Summary Table

| Layer | Selection | Rationale | Expected outcome | Alternatives considered |
|-------|-----------|-----------|-----------------|------------------------|
| Static generator | Hexo 8.x | Node.js native, EJS templates, Markdown-first, rich plugin ecosystem | Single-digit-second builds at blog scale | Hugo, Astro, Next.js, Eleventy |
| Template engine | EJS (Hexo default) | Ships with Hexo, zero config, sufficient for blog layouts | No additional dependencies | Pug, Nunjucks, Handlebars |
| CSS | Vanilla CSS + custom properties | No build step; custom properties handle theming; ~15KB total | Instant style resolution, no preprocessor overhead | Tailwind, Sass, CSS Modules |
| JavaScript | Vanilla JS (按需加载) | 基础交互 + 全站搜索 + 图表/公式渲染（mermaid/katex 仅含相应内容的页面加载） | 基础 JS < 12KB，无框架 | Alpine.js, HTMX, React |
| Hosting | Vercel | Git 集成自动构建部署，零仓库配置 | 95+ Lighthouse, sub-second LCP | GitHub Pages, Cloudflare Pages, Netlify |
| CI/CD | Vercel Git integration | GitHub push triggers Vercel build + deploy, zero repo config | Push → live in <60 seconds | GitHub Actions, Cloudflare Pages |
| Fonts (display) | System serif stack | No web font request blocks rendering | Instant text rendering | Google Fonts, self-hosted |
| Fonts (body) | System sans stack | Inter is pre-installed on most devices | Instant text rendering | Google Fonts, self-hosted |
| Syntax highlighting | Hexo built-in (highlight.js) | Ships with Hexo, supports 190+ languages | Code blocks render with zero additional setup | Prism, Shiki |

### Key Tradeoff: Simplicity over Flexibility

This stack deliberately avoids:
- **CSS preprocessors** — custom properties handle theming; nesting is not needed at this CSS volume.
- **JS bundlers** — several hand-written vanilla `<script>` files with no imports between them need no build pipeline.
- **Component frameworks** — EJS partials provide sufficient template composition for a blog's layout surface area.

The cost of these omissions: if the blog later needs interactive components (search UI with autocomplete, real-time comments), vanilla JS will hit a ceiling. At that point, evaluate Astro's islands architecture for incremental migration. For v1, simplicity wins.

---

## 2. System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         AUTHOR WORKFLOW                              │
│                                                                      │
│  ┌──────────┐    ┌──────────┐    ┌─────────────────────┐           │
│  │ Write .md │───▶│ git push │───▶│  Vercel Git 集成    │           │
│  │ in source/│    │ to main  │    │  (hexo generate +   │           │
│  └──────────┘    └──────────┘    │   build + deploy)   │           │
│                                  └─────────────────────┘           │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                         READER REQUEST                               │
│                                                                      │
│  ┌──────────┐    ┌──────────────┐    ┌──────────────────────────┐   │
│  │ Browser  │───▶│ Vercel       │───▶│ Static HTML/CSS/JS       │   │
│  │          │◀───│ Edge (CDN)   │◀───│ (no server, no database) │   │
│  └──────────┘    └──────────────┘    └──────────────────────────┘   │
│                                                                      │
│  All pages are pre-rendered HTML. Theme toggle and tag filtering     │
│  are client-side only — no server round-trips after initial load.   │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                      HEXO BUILD PIPELINE                             │
│                                                                      │
│  source/_posts/*.md──┐                                               │
│  source/about/*.md──┤                                               │
│  source/images/*────┤     ┌──────────┐     ┌──────────────────┐     │
│  themes/landscape/──┼────▶│ hexo     │────▶│ public/           │     │
│  _config.yml───────┘     │ generate │     │  index.html       │     │
│                          │          │     │  post/*.html       │     │
│                          └──────────┘     │  about/index.html  │     │
│                                           │  css/*.css         │     │
│                                           │  js/*.js           │     │
│                                           │  images/*          │     │
│                                           └──────────────────┘     │
│                                                                      │
│  Hexo reads MD + theme → renders EJS templates → writes static      │
│  HTML files to public/. Each MD post → one HTML page. Tags →        │
│  generated tag index pages. Theme CSS/JS copied verbatim.           │
└─────────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. **Build time:** Author pushes Markdown → Vercel's GitHub integration picks up the push → `npm ci` + `hexo generate` on Vercel → `public/` deployed and served from the edge CDN.
2. **Request time:** Reader visits URL → Vercel edge serves cached HTML → browser parses → scripts hydrate search, tag filter, theme (from `localStorage`) and render mermaid/katex when present.
3. **Interaction time:** Tag click → JS filters visible post cards (no network request). Theme toggle → JS swaps class on `<html>` + writes `localStorage` (no network request).

---

## 3. Directory Structure

```
blogs/
├── _config.yml                    # Hexo site config (title, URL, deploy settings, theme)
├── _config.landscape.yml          # Theme override config (nav links, social, pagination)
├── package.json                   # Node dependencies (hexo, hexo-server, mermaid, katex)
├── package-lock.json              # Lockfile for reproducible CI builds
├── .gitignore                     # Ignores node_modules/, public/, .deploy_git/
│
├── scaffolds/                     # Post/page template stubs (hexo new uses these)
│   ├── post.md                    # Frontmatter template for new posts
│   └── page.md                    # Frontmatter template for new pages
│
├── source/                        # All content — every file here is processed by Hexo
│   ├── _posts/                    # Blog posts
│   │   ├── 2026-05-19-hello-world.md    # Post: YAML frontmatter + Markdown body
│   │   └── ...
│   ├── about/
│   │   └── index.md               # Personal profile page
│   ├── images/                    # Local images referenced in posts
│   │   └── ...
│   └── favicon.ico                # Site favicon (optional)
│
├── themes/
│   └── landscape/                 # Custom theme — self-contained, no parent theme dependency
│       ├── _config.yml            # Theme-level defaults (overridden by _config.landscape.yml)
│       │
│       ├── layout/                # EJS templates — each renders one page type
│       │   ├── layout.ejs         # Base HTML shell: <head>, header, footer, theme toggle
│       │   ├── index.ejs          # Homepage: post list with tag filter bar
│       │   ├── post.ejs           # Post detail: full article, prev/next nav, post-footer tags
│       │   ├── page.ejs           # Static pages: renders source/about/index.md etc.
│       │   ├── tag.ejs            # Tag-filtered post listing page
│       │   └── archive.ejs        # Full post archive (optional, for future use)
│       │
│       ├── source/
│       │   ├── css/
│       │   │   ├── variables.css  # Design tokens: colors, typography, spacing, radii
│       │   │   ├── base.css       # CSS reset, typography defaults, layout scaffolding
│       │   │   ├── header.css     # Top navigation bar styles
│       │   │   ├── post-list.css  # Post card grid, tag badge, pagination
│       │   │   ├── post-detail.css# Article typography, code blocks, image handling
│       │   │   ├── about.css      # About page specific styles
│       │   │   └── theme.css      # Theme toggle button, dark mode overrides
│       │   │
│       │   └── js/
│       │       └── main.js        # 基础交互（主题/标签/TOC/进度条/复制/键盘等）
│       │       └── search-core.js # 搜索匹配纯函数（node 可单测）
│       │       └── search.js      # header 搜索框 + 下拉面板
│       │       └── mermaid-viewer.js # 图表渲染 + 拖拽/缩放/全屏（按需加载）
│       │       └── katex-render.js   # 数学公式渲染（按需加载）
│       │
│       └── scripts/               # Hexo script helpers (if needed for custom generators/helpers)
│           └── tag-cloud.js       # Example: custom tag cloud generator (future)
│
└── .github/
    └── workflows/
        └── weekly-blog.yml        # 周报内容生成自动化（非部署；部署由 Vercel 集成承担）
```

### Key File Responsibilities

| File | Purpose |
|------|---------|
| `_config.yml` | Site title, description, URL, language, timezone, pagination size, deploy config, theme name. The single source of truth for site identity. |
| `_config.landscape.yml` | Theme-specific overrides: navigation menu items, social links, footer text, post excerpt length. Keeps theme config separate from site config. |
| `source/_posts/*.md` | Each file = one blog post. Frontmatter keys: `title`, `date`, `tags`, `categories`, `excerpt`. Body is pure Markdown. |
| `source/about/index.md` | self-contained about page. Rendered as `/about/index.html` → accessible at `/about/`. |
| `layout/layout.ejs` | The single base template. Declares `<html>`, `<head>` (meta, CSS links), `<body>` (header partial, `<%- body %>` content slot, footer partial), and `<script>` for JS. Every page renders inside this shell. |
| `layout/index.ejs` | Homepage. Loops over `site.posts` data, renders each post as a card (title, date, excerpt, tag badges). Includes tag filter bar at top. |
| `layout/post.ejs` | Post detail. Renders `page.title`, `page.date`, `page.content`, post-footer tags, and prev/next navigation. |
| `layout/page.ejs` | Generic static page renderer. Used by `/about/` and any future pages. |
| `css/variables.css` | All design tokens as CSS custom properties on `:root`. Dark mode overrides on `html[data-theme="dark"]`. No other CSS file hardcodes colors. |
| `css/base.css` | Box-sizing reset, body defaults, typography scale, content max-width (720px), section spacing. |
| `js/main.js` | Two functions: `filterByTag(tag)` toggles visibility of post cards; `toggleTheme()` swaps `data-theme` on `<html>` and writes `localStorage`. On page load, reads `localStorage` and URL query param for initial state. |
| `.github/workflows/weekly-blog.yml` | 定期生成周报文章并提交（内容自动化；部署由 Vercel Git 集成在 push 时触发）。 |

---

## 4. Third-Party Dependencies

### Runtime (shipped to browser)

**None.** No external JS, no web fonts, no analytics scripts, no CDN-hosted libraries.

`main.js` is the only JavaScript on the page. All CSS is hand-written and inlined at build time via Hexo's asset pipeline.

### Build-Time (npm)

| Package | Version | Purpose | Weight |
|---------|---------|---------|--------|
| `hexo` | ^7.x | Static site generator core | ~20MB (dev only) |
| `hexo-generator-tag` | ^2.x | Generates tag index pages | Bundled with Hexo |
| `hexo-generator-archive` | ^2.x | Generates archive listing | Bundled with Hexo |
| `hexo-generator-index` | ^3.x | Generates homepage post list | Bundled with Hexo |
| `hexo-renderer-ejs` | ^2.x | EJS template compiler | Bundled with Hexo |
| `hexo-renderer-marked` | ^7.x | Markdown → HTML renderer | Bundled with Hexo |
| `hexo-server` | ^3.x | Local dev server (`hexo server`) | Dev only |
| `mermaid` | ^11 | 图表客户端渲染（构建期复制 dist 到 public） | Dev only |
| `katex` | ^0.16 | 数学公式客户端渲染（同上） | Dev only |

Total production dependency: **Hexo and its built-in plugins** — no third-party theme, no external plugin beyond what Hexo ships.

### External Services

| Service | Purpose | Free tier limit | Risk if unavailable |
|---------|---------|----------------|--------------------|
| GitHub | Source code hosting | Unlimited public repos | Cannot deploy (but code is local) |
| Vercel | Static hosting + Git integration auto-build/deploy | 100 GB bandwidth/mo | Site unavailable; migrate to GitHub Pages as fallback |
| npm registry | Package install during build | Public packages, unlimited | Build fails; packages cached in lockfile |

---

## 5. Deployment Plan

### Environment

| Aspect | Configuration |
|--------|--------------|
| Production URL | Custom domain managed by Vercel |
| Build environment | Vercel (Git integration, triggered by push to `main`) |
| Node version | 22.x LTS (matches local dev) |
| Build command | `npm ci && npx hexo generate` |
| Output directory | `public/` |

### CI/CD Pipeline (Vercel Git integration)

```
Push to main
  → Vercel picks up the push
    → npm ci
      → hexo generate
        → deploy public/
```

Expected end-to-end time: **30-60 seconds** (node_modules cached, <50 posts).

### Scaling Strategy

Static files served from Vercel's edge CDN scale automatically to any traffic volume. There is no server to scale.

Build scaling considerations (only relevant if post count exceeds ~5,000):
- Hexo incremental build (`hexo generate --force` only when full rebuild needed)
- If build time becomes a bottleneck: switch SSG to Hugo (builds 10K pages in <3 seconds)

### Monitoring

| Signal | Tool | Threshold |
|--------|------|-----------|
| Deploy success/failure | Vercel dashboard + commit status | Alert on failure |
| Site availability | Vercel analytics | Alert on 5xx spike |
| Lighthouse score | Optional: `lhci` in CI | Alert if <95 |

---

## 6. Risks and Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| **Hexo becomes unmaintained** | Low | Medium | Hexo has been stable since 2013 with consistent releases. If abandoned: migrate to Astro — content is pure Markdown, fully portable. Migration cost: rewrite 6 EJS templates to `.astro` (1-2 days). |
| **Vercel downtime** | Very low | High | Vercel has 99.9%+ uptime SLA. Fallback: GitHub Pages deployment. Switch DNS in minutes. |
| **Build time grows with post count** | Low (at personal scale) | Low | At 1,000 posts, Hexo builds in ~45 seconds. CI timeout is 6 minutes. If this becomes an issue: (a) cache `public/` between builds, (b) evaluate Hugo migration. |
| **Node version drift in CI** | Low | Low | Pin Node version in `.nvmrc` and `setup-node` action. Dependencies locked via `package-lock.json`. |
| **Vercel build quota (hobby plan)** | Very low | Medium | Personal blogging cadence is 1-2 posts/week; stays well under quota. |
| **Custom domain misconfiguration** | Medium (if adding domain) | Medium | Document DNS setup in README. Vercel handles SSL automatically. Test with default domain first. |
| **Image bloat degrading LCP** | Medium | Medium | Document image best practices: use WebP/AVIF, set explicit `width`/`height`, keep images under 200KB. Consider `hexo-image-resizer` plugin in future. |

---

## 7. Development Workflow

```bash
# Local development
npm install                    # Install dependencies (once)
npx hexo server                # Start dev server at http://localhost:4000

# Creating content
npx hexo new post "My Title"   # Creates source/_posts/my-title.md
npx hexo new page "about"      # Creates source/about/index.md

# Building
npx hexo generate              # Outputs static site to public/
npx hexo server -s             # Serve the built public/ directory for local verification

# Deployment
git add . && git commit -m "new post: my title"
git push origin main           # Vercel Git 集成自动构建部署
```

---

## 8. References

- [Hexo Documentation](https://hexo.io/docs/)
- [Hexo API Reference](https://hexo.io/api/)
- [Vercel Documentation](https://vercel.com/docs)
- [WebPageTest (performance benchmarking)](https://www.webpagetest.org/)
