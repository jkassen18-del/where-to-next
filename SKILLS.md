# Where To Next — skill map

The repository's reusable skill catalogue remains the source of truth. Read the complete skill and its referenced guides before specialised work.

| Work | Skill |
|---|---|
| Overall delivery loop | [engineering-workflow](.agents/skills/engineering-workflow/SKILL.md) |
| Repository and architecture analysis | [plan-codebase-analysis](skills/plan-codebase-analysis/SKILL.md), [plan-architecture](skills/plan-architecture/SKILL.md) |
| React UI and interaction | [build-frontend](skills/build-frontend/SKILL.md) |
| Hono API and request validation | [build-backend](skills/build-backend/SKILL.md) |
| D1 schema and migration safety | [build-database](skills/build-database/SKILL.md) |
| Monolith tokens and component patterns | [build-design-system](skills/build-design-system/SKILL.md) |
| Accessibility and responsive UI review | [review-ui-ux](skills/review-ui-ux/SKILL.md) |
| Test planning and verification | [plan-test-strategy](skills/plan-test-strategy/SKILL.md), [test-validation](skills/test-validation/SKILL.md) |
| Commits and pull requests | [build-commits](skills/build-commits/SKILL.md), [review-pull-request](skills/review-pull-request/SKILL.md) |
| CI/CD and Actions security | [ship-ci-cd](skills/ship-ci-cd/SKILL.md), [ship-github-actions](skills/ship-github-actions/SKILL.md) |
| Releases and promotion | [ship-release](skills/ship-release/SKILL.md), [ship-readiness](skills/ship-readiness/SKILL.md) |
| Threat review | [plan-threat-model](skills/plan-threat-model/SKILL.md), [secure-code-review](skills/secure-code-review/SKILL.md) |

## Design source

Where To Next uses the Monolith dark system with an iOS touch layer. Tokens and components live in `src/styles.css`. The Apple/red system was retired in OFF-78; see `docs/adr/0002-monolith-design-system.md`. No other design-system brand is active.
