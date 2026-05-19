# Blog

Personal blog built with [Hexo](https://hexo.io/), deployed on Cloudflare Pages.

## Quick Start

```bash
npm install
npx hexo server
```

Visit `http://localhost:4000`.

## Create a Post

```bash
npx hexo new post "My Post Title"
# Edit source/_posts/my-post-title.md
```

## Project Structure

```
├── source/_posts/         # Markdown posts
├── source/about/          # About page
├── source/images/         # Static images
├── themes/landscape/      # Custom theme
│   ├── layout/            # EJS templates
│   └── source/
│       ├── css/           # CSS (design tokens, components)
│       └── js/            # Client-side JS
├── _config.yml            # Hexo site config
├── _config.landscape.yml  # Theme override config
└── .github/workflows/     # CI/CD
```

## Deployment

Push to `main` triggers GitHub Actions → Hexo build → Cloudflare Pages deploy.

Manual deploy:

```bash
npm run build
npm run deploy    # requires CLOUDFLARE_API_TOKEN
```

## Docs

- [PRD](docs/PRD.md) — Product requirements
- [TECH](docs/TECH.md) — Technical specification
- [PLAN](docs/PLAN.md) — Implementation plan
