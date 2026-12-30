# AGENTS.md

Guidance for AI coding agents (and humans) working in this repository. This is the only instruction file; `CLAUDE.md` and `.github/copilot-instructions.md` were merged into it.

## What this repository is

A personal blog for Douglas Silva (doguskysilva) built with **Nuxt 4**. Markdown content is rendered with Nuxt Content, pages are localized with `@nuxtjs/i18n` (`pt` default, `en`), and it runs as a server-side Node app (not a static site).

## Commands

Node **26.15.1** is pinned in `mise.toml`, the `Dockerfile` and the CI workflows. The Nuxt SEO modules require `^22.22.3 || ^24.15.0 || >=26.0.0`, so do not use older 22.x.

```bash
npm ci               # install exactly what package-lock.json says
npm run dev          # dev server
npm run lint         # eslint . (flat config in eslint.config.mjs)
npm run test         # vitest run (happy-dom)
npm run test -- tests/PostDate.spec.ts
npm run build        # nuxi build -> .output/ (SSR Node server)
npm run start        # node .output/server/index.mjs (after build)
npm run generate     # static generation; not used for production
```

## Production model

- `Dockerfile` is two stages on `node:26.15.1-alpine`: `npm ci` + `npm run build` in the builder, then only `.output` is copied to the runtime stage, which runs as the `node` user and starts `node server/index.mjs` on port **3000** (`EXPOSE 3000`).
- The image is pushed to `ghcr.io/doguskysilva/doguskysilva` as `sha-<commit>`. The deploy moves the `prod` tag to it, calls the Dokploy webhook and waits until `GET /version` reports the commit (`server/routes/version.get.ts`, fed by the `VERSION` build argument). There is no staging.
- Pushes to `main` deploy to production. Treat every merge to `main` as a production release.

## Workflows (`.github/workflows/`)

- `checks.yml` is the only place lint and test are defined (reusable, `workflow_call`).
- `ci.yml` runs `checks.yml` on every pull request.
- `deploy.yml` calls the shared workflows of [doguskysilva/fabrica](https://github.com/doguskysilva/fabrica), pinned by commit SHA. On pushes to `main` it runs `checks.yml`, then releases to production (secret `DOKPLOY_DOGUSKYSILVA_WEBHOOK_URL`). Run manually, it rolls production back to an earlier commit.
- Action versions in `checks.yml` are major tags verified on GitHub: `actions/checkout@v7`, `actions/setup-node@v7`.

## Architecture

- **Content** lives in `content/`. Default-language posts are `content/YYYY/<slug>.md`; English versions are mirrored in `content/en/YYYY/<slug>.md`. `content.config.ts` defines three collections:
  - `posts`: `content/**` excluding `en/**` and dot-prefixed files.
  - `posts_en`: `content/en/**`, path prefix `/en`.
  - `authors`: `content/authors/*.yml`.
- **Drafts**: files whose names start with `.` are excluded from collections. Public queries (feed, sitemap, search) also filter `listed = true` and `draft = false`; keep those filters.
- **Frontmatter** (validated by `postSchema` in `content.config.ts`): `id`, `title`, `description`, `date`, `categories`, `tags`, `layout`, `listed`, `language`, `alternates`, `draft`, `author`, `cover`, `nocomments`, `redirect_to_domain`, `redirect_to_full_url`. `layout: home` and `listed: false` are used on special pages such as `content/index.md`.
- **Routing and paths**: `utils/postPath.ts` provides `toPublicPath()` and `toContentPath()`, which also handle legacy `/blog/...` links and old year-based paths. Reuse them instead of rewriting paths.
- **Locale** is path-based (`/pt/...`, `/en/...`, `strategy: 'prefix'`). `app.vue`, `pages/[...slug].vue`, search, canonical URLs and hreflang all branch on the `/en` prefix.
- **Layouts and components**: `layouts/` (`default`, `home`, `posts`, `tag`, `portfolio`) and `components/` (for example `Header`, `Menu`, `Listing`, `Toc`, `CommentSystem`, `LocaleSearch`, `PostDate`).
- **Site metadata**: `app.config.ts` holds identity, menu, pagination, socials and fallback authors. `nuxt.config.ts` wires modules (Nuxt Content, i18n, Tailwind, Nuxt Image, robots, sitemap, Nuxt Schema.org, VueUse, Nuxt Studio) and prerenders `/rss.xml` and `/api/__sitemap__/urls`. The public site URL comes from `BASE_URL` (default `https://dogusky.netlify.app`).
- **Authors**: `findAuthor()` in `composables/useAuthor.ts` prefers `content/authors/*.yml` and falls back to `app.config.ts`. Reuse it rather than duplicating the fallback.
- **Server routes**:
  - `server/api/search.ts` builds locale-aware search sections and keeps only `/pt|en/posts/<year>/...` URLs (regex `POSTS_PATH_RE`). Changing searchable paths means updating that regex and the normalization together.
  - `server/api/__sitemap__/urls.ts` merges both locale collections for `@nuxtjs/sitemap`, with hreflang alternates.
  - `server/routes/rss.xml.ts` builds the RSS feed from both locales.

## Tests

- Vitest specs live in `tests/` and run in `happy-dom`. Existing specs import composables and components directly (`tests/PostDate.spec.ts`, `tests/useReadingTime.spec.ts`). Follow that style for helpers and small UI pieces.

## Conventions

- Keep translated pages mirrored by path between `content/` and `content/en/`; routing, hreflang, sitemap and search assume they line up.
- `components/PostDate.vue` renders a `<time>` from a `YYYY-MM-DD` string with an optional `locale` prop (default `pt-BR`).
- Do not add, remove or edit posts under `content/` unless the owner asks for that specific change.
- Developer and deployment notes live in `docs/`. The profile page `README.md` is public and must stay limited to the owner's profile.
