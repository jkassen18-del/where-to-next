# ADR 0001 — Cloudflare Workers and D1

- Status: Accepted for the test build
- Date: 2026-12-14

## Context

WTN needs an installable, mobile-first discovery app with a same-origin API and relational event data. The owner selected Cloudflare-only hosting and the Apple design reference with WTN red accents.

## Decision

- React + Vite + TypeScript for the PWA.
- Hono on Cloudflare Workers for the API.
- Workers Static Assets for static PWA files.
- Separate D1 databases and Worker deployments for staging and production.
- Apple design source tokens/components, extended by WTN semantic accent tokens.
- Release-based manual deployment; exact immutable build output is promoted to the selected environments.

## Consequences

- Frontend/API remain same-origin.
- Staging can contain synthetic fixtures; production does not receive demo seed data.
- Vite-generated Wrangler output config is target-adjusted at deployment time. Worker and client bundles are not rebuilt between environments.
- D1 APAC residency is an open compliance consideration. No real personal data is permitted until reviewed.
