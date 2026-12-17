# Where To Next

A mobile-first event discovery PWA for finding parties, music events and nights out across South Africa.

## Stack

- React, TypeScript and Vite
- Hono API on Cloudflare Workers
- Cloudflare Workers Static Assets for the PWA
- Cloudflare D1 for event, venue, RSVP and future product data
- Monolith dark design tokens with an iOS touch layer, in `src/styles.css`; Geist bundled locally

## Requirements

- Node.js 22.19.0 or newer
- npm 10.9.4 or compatible
- Python 3 for the SQLite migration tests
- A Cloudflare account for remote D1/Worker operations

## Local development

```bash
npm run setup
npm run dev
```

The Vite server runs the Worker locally through the Cloudflare Vite plugin. Local development uses the staging D1 binding by default. Do not put real personal or location data into the test databases.

## Checks

```bash
npm run typecheck
npm test
npm run build
npm run deploy:dry-run
```

The compressed npm lockfile is committed as `package-lock.json.gz`; `npm run setup` restores the standard npm lockfile and installs frozen dependencies. The migration tests use an in-memory SQLite database and never contact a remote Cloudflare database.

## Data and migrations

- Schema migrations live in `db/migrations/`.
- Demo rows live separately in `db/seeds/dev.sql` and are intended for staging only.
- Production is not seeded.
- Never edit a migration after it has been applied to a shared database. Add a new migration instead.

## Delivery

Pull requests run type checks, schema tests, a production build and a Wrangler deployment dry-run. A merge to `main` repeats verification and creates the next numbered `Release#N`. The release includes a **Review deployment** link. The operator selects staging, production or both and can add an optional deployment comment. The exact release artifact is promoted; the application is not rebuilt during deployment.

Cloudflare credentials belong in GitHub Environment secrets, never in this repository. Production must use a protected GitHub Environment with a reviewer other than the deployment initiator.

See `PROJECT.md`, `SKILLS.md` and `docs/deployment.md` for project constraints and delivery details.
