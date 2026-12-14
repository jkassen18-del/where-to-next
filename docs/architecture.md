# Architecture

## Runtime

The browser loads the React/Vite PWA from Cloudflare Workers Static Assets. Requests under `/api/*` are routed to a Hono Worker. The Worker uses the D1 binding named `DB`.

```mermaid
flowchart TD
  Browser[Mobile or desktop browser] --> Static[Cloudflare Workers Static Assets]
  Browser --> API[Hono API on Cloudflare Worker]
  API --> D1[(Environment-specific D1)]
  Static --> PWA[React PWA]
```

## Data ownership

D1 is the source of truth for events, venues, interests and RSVP records. The browser holds only presentation state and a random temporary RSVP session identifier in session storage. No precise location is collected by this test slice.

## Environments

Both Workers expose the same API contract and source bundle. A deployment-time configuration step changes the Worker name, custom domain, `APP_ENV` and D1 binding. The Worker bundle and client assets remain identical across environments.

## Failure behaviour

- API health checks test the D1 connection and return 503 when the database is unavailable.
- Event loading presents a retry state.
- An RSVP failure leaves the previous state intact and displays a message.
- Event-share links return a not-found message when the event is no longer published.
- API calls are not cached by the PWA service worker. Only the app shell and static resources are cached.
