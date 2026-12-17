# Cloudflare deployment

## Targets

| Target | Worker name | Custom domain | D1 |
|---|---|---|---|
| Staging | `wtn-staging` | `staging-wheretonext.pro` | `wtn-staging` |
| Production | `wtn-production` | `wheretonext.pro` | `wtn-production` |

Both hostnames are Worker custom domains. `wheretonext.pro` and `staging-wheretonext.pro` are separate registered domains, so each must be an active zone in the Cloudflare account in `wrangler.jsonc` before the first deploy.

## Release sequence

1. Pull-request validation installs dependencies, typechecks, tests migrations, builds the application and validates a generated Wrangler configuration with a staging dry-run.
2. After merge to `main`, the main workflow repeats verification, builds the application once, packages the Worker/client output and creates the next `Release#N` release tagged `release-N`.
3. The GitHub Release contains a **Review deployment** link with the release tag preselected.
4. The operator opens the workflow, selects staging, production or both, and may add a comment.
5. The selected release asset is downloaded and checksum-verified. No Vite build runs during deployment.
6. Staging applies versioned D1 migrations, idempotently loads the demo seed, deploys and checks `/api/health`.
7. Production can deploy alone or after successful staging when both were selected. The `production` GitHub Environment must require an independent approver.
8. The workflow summary reports the release, commit SHA, environment, operator, comment and Worker URL.

## Artifact promotion

The Cloudflare Vite plugin emits a generated Wrangler deployment config under the build output. `scripts/configure-worker-deployment.mjs` changes only the generated deployment metadata (Worker name, route, vars and D1 binding). It does not run Vite or modify the Worker/client bundle. The same release archive is promoted to each selected environment.

## GitHub configuration required

- Set repository or environment secret `CLOUDFLARE_API_TOKEN` with only the Workers Scripts, D1 and zone/custom-domain permissions needed by this app.
- Add `CLOUDFLARE_API_TOKEN` to both the `staging` and `production` GitHub Environments (environment-scoped secrets are preferred).
- Configure the `production` Environment to require a reviewer other than the deployment initiator.
- Protect `main` and require the Pull Request Validation check.
- Keep GitHub Actions default token permissions read-only.

## Rollback

Deploy the previous numbered release through the same Review Deployment workflow. Because the Worker uses versioned D1 migrations and this MVP's migrations are additive, rollback should normally be an application rollback only. Do not automatically roll back or delete data. For future destructive schema changes, use expand/contract and an explicit restore/roll-forward plan.
