# ADR 0002 — Monolith design system and wheretonext.pro domains

- Status: Accepted
- Date: 2026-12-17
- Issue: OFF-78
- Supersedes: the design part of ADR 0001 (Apple reference with red accents)

## Context

The owner approved the Monolith mocks for Where To Next. Monolith is a dark system derived from Vercel's, combined with Apple's touch patterns. The mocks were first drawn for Groovsta, which is now renamed to Where To Next. The owner chose to keep the existing Cloudflare stack: Workers, Hono, D1 and release promotion. The owner also moved the product to its own domains.

## Decision

- Replace the Apple/red style layer with one stylesheet, `src/styles.css`. It defines:
  - Monolith tokens: black background, `#111`/`#1a1a1a`/`#222` surfaces, `#222`/`#333`/`#444` borders, and `#8f8f8f` secondary text.
  - An iOS touch layer: capsule buttons, a segmented control, chips, and frosted "chrome" material for the tab bar and photo controls.
- White is the only action colour. Green marks status words only, such as Going and Tonight.
- Geist is the only font. It is bundled from `@fontsource-variable/geist`, so no third-party font request is made at runtime.
- Routes are `/`, `/search`, `/events/:id` and `/plans`. They use the History API, and the Worker's single-page-application fallback serves them. Old `/?event=<id>` share links redirect to `/events/<id>`.
- Custom domains:
  - Production: `wheretonext.pro`
  - Staging: `staging-wheretonext.pro`
- Product scope is unchanged from PROJECT.md. There are no accounts, payment, geolocation or notifications. RSVP stays a temporary browser session.

## Consequences

- `src/styles/apple/` and `src/styles/wtn-theme.css` are removed.
- Both domains must be active zones in the Cloudflare account before the first deploy. Each custom domain is a separate registered domain, not a subdomain of the other.
- Event cards use `events.cover_image_url` when it is set. Otherwise they show a typographic placeholder built from the event's first category.
