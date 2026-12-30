# Deployment notes

Developer notes on how the blog is built, containerized and deployed. The profile page (`README.md`) stays free of these details.

## Runtime versions

- Node **26.15.1** (current LTS line) is pinned in `mise.toml`, in both stages of the `Dockerfile` (`node:26.15.1-alpine`), in `docker-compose.yml` (dev service) and in `.github/workflows/checks.yml`. Change them together.
- The Nuxt SEO modules (`@nuxtjs/robots` 7, `@nuxtjs/sitemap` 9, `nuxt-schema-org` 7) require Node `^22.22.3 || ^24.15.0 || >=26.0.0`. Do not go back to older 22.x releases.

## Production image

The `Dockerfile` has two stages:

1. **builder** (`node:26.15.1-alpine`): installs `apk` build tools (`python3 make g++`) because `better-sqlite3` is compiled from source on this platform, runs `npm ci` and `npm run build`, which writes the Nitro server to `.output/`.
2. **production** (`node:26.15.1-alpine`): copies only `.output/`, creates `.data/content` for the Nuxt Content SQLite database, runs as the `node` user and starts `node server/index.mjs`.

The server listens on **port 3000** (`EXPOSE 3000`, Nitro default). The Dokploy service must route to container port 3000.

Local check of the same image:

```sh
podman build -t blog:local .
podman run --rm -p 3000:3000 blog:local
curl -I http://localhost:3000/pt
```

Nuxt Content builds its database on the first request and keeps it under `/app/.data/content`. The first requests after a container start are slower than later ones.

## Workflows

- `.github/workflows/checks.yml`: reusable workflow with the only `lint` and `test` jobs.
- `.github/workflows/ci.yml`: runs `checks.yml` on pull requests.
- `.github/workflows/deploy.yml`: calls the shared workflows of [doguskysilva/fabrica](https://github.com/doguskysilva/fabrica), pinned by commit SHA.
  - On pushes to `main`: runs `checks.yml`, builds the image as `ghcr.io/doguskysilva/doguskysilva:sha-<commit>`, moves the `prod` tag to it, calls the Dokploy webhook and waits until `https://blog.dogusky.cloud/version` reports the commit. The result is published as the `deploy/prod` commit status. There is no staging.
  - Run manually with a commit SHA: rolls production back to that commit's image. Only commits released by this workflow can be rolled back to.

Dokploy must pull `ghcr.io/doguskysilva/doguskysilva:prod`.

Action versions in `checks.yml` (major tags, verified on GitHub): `actions/checkout@v7`, `actions/setup-node@v7`.

Required repository secrets: `DOKPLOY_DOGUSKYSILVA_WEBHOOK_URL`. `GITHUB_TOKEN` is provided by GitHub. The optional repository variable `PROD_URL` overrides the production URL.

## Environment

- `BASE_URL`: public canonical URL used by the sitemap, RSS and SEO metadata. It defaults to `https://blog.dogusky.cloud`, so set it in the deployment environment to the real production domain.
- Nuxt Studio (optional): `STUDIO_GITHUB_CLIENT_ID`, `STUDIO_GITHUB_CLIENT_SECRET`, and the repository overrides listed in `.env.example`.

See `docs/nuxt-studio-integration.md` for the Studio OAuth setup.
