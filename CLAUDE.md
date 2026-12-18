# Where To Next

Mobile-first South African event discovery PWA. Cloudflare is the only hosting and runtime platform.

@AGENTS.md

## Commands

- Install: `npm run setup` (restores the committed compressed lockfile, then runs `npm ci`)
- Dev server: `npm run dev`
- Typecheck: `npm run typecheck`
- Tests: `npm test` (Python unittest; in-memory SQLite)
- Build: `npm run build`
- Worker dry-run: `npm run deploy:dry-run`
- Remote staging migration/seed: `npm run db:migrate:staging` / `npm run db:seed:staging` (not a local verification command)
- Remote production migration: `npm run db:migrate:production` (requires explicit production approval)

## Architecture

- `src/App.tsx` — app shell, history routing (`/`, `/search`, `/events/:id`, `/plans`), tab bar and RSVP state.
- `src/pages/` — Discover, EventDetail and Plans screens.
- `src/lib/` — API client, router and pure date/price helpers.
- `src/worker/index.ts` — Hono API and D1 queries.
- `src/styles.css` — Monolith tokens and all component styles. Geist comes from `@fontsource-variable/geist`.
- `db/migrations/` — immutable D1 schema migrations.
- `db/seeds/dev.sql` — staging-only demo seed.
- `wrangler.jsonc` — Cloudflare Worker, environment, domain and D1 configuration.
- `scripts/configure-worker-deployment.mjs` — retargets only the generated deployment metadata; it must not rebuild Worker/client assets.

## Conventions and gotchas

- Hosting is Cloudflare Workers + Static Assets + D1 only. Do not add Vercel hosting, configuration or workflows.
- Use the Monolith dark system in `src/styles.css`: white is the only action colour, Geist is the only font. Do not mix in another brand system.
- Branches use `<type>/off-<issue>-short-slug`; lowercase and hyphenated.
- Commits use Conventional Commits with a lowercase scope. PRs remain draft until checks pass.
- The Cloudflare Vite plugin writes a generated Wrangler config during build. For promotion, build once, then patch only the generated deployment configuration per environment. Never use `wrangler deploy --env` to retarget a Vite-plugin build.
- Staging and production use different D1 database IDs. Verify the generated config's D1 binding before deployment.
- RSVP uses a temporary browser session only. Authentication, age verification, organizer verification and ticket sales are not implemented.
- D1 resources report APAC residency. Do not store real PII or precise location data before POPIA and cross-border transfer review.
- Temporary hostnames are deployment configuration, not README content.

## Required skills

Read `SKILLS.md` and the linked skill files before changing UI, API, schema, workflows or releases. Preserve the template's reusable skill library.
