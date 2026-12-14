# Project constraints

## Product slice

Where To Next helps users discover South African music events and parties. This initial test slice includes city/category/search filters, event details, shareable event links and temporary-session RSVPs.

## Hosting and runtime

Cloudflare only:
- Workers Static Assets for the PWA
- Hono for the API
- D1 for relational data

No Vercel, Pages or external frontend hosting. The PWA and API stay same-origin.

## Environments

| Environment | Worker | D1 binding | Data policy |
|---|---|---|---|
| Staging | `wtn-staging` | `wtn-staging` | Six seeded demo events; no real PII |
| Production | `wtn-production` | `wtn-production` | Schema only; never seed demo rows |

The temporary custom domains are defined in `wrangler.jsonc`; do not copy them into README.

## Design

Use the Apple source design system from `enterprise-design-systems/Apple`. WTN's semantic accent is red. Use the supplied type scale, spacing, radii, surfaces, separators, shadows, component patterns and motion tokens. Avoid generic coloured icons, unnecessary cards and unrelated brand motifs.

## Privacy and scope

The current test slice does not request geolocation or store account PII. City selection is manual. RSVP is identified by a random temporary session stored in the current browser session. It is not authenticated attendance.

Not yet implemented: user authentication, consent lifecycle, age verification, organizer/event verification, ticket issuing/payment, full wallet, friend graph, moderation/reporting UI, notifications and production privacy operations.
