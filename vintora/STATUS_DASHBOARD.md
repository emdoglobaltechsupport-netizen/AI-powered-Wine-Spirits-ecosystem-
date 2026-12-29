# Vintora Status Dashboard — Static Phase 1 View

> **Prototype mode — no real orders are placed. NO-GO for public launch.** Machine authority: [`config/status-dashboard.json`](./config/status-dashboard.json); checked by `npm run status:check`. This is a repository status register, not a running status page, metrics endpoint or hosted CI badge.

## 1. Overall status

| Field | Value |
|---|---|
| Scope | Phase 1 gates only |
| Verdict | NO-GO |
| Prototype mode | true |
| Public launch | false |
| Last reviewed | 2026-11-25 |
| External status page | `null` — none attached |

## 2. Check register

| ID | Gate | Command | Result evidence |
|---|---|---|---|
| verify | API typecheck and shared tests | `npm run verify` | [45814305700](https://github.com/emdoglobaltechsupport-netizen/AI-powered-Wine-Spirits-ecosystem-/actions/runs/45814305700) |
| migrations | Migration contract | `npm run db:migrations:test` | [45814306192](https://github.com/emdoglobaltechsupport-netizen/AI-powered-Wine-Spirits-ecosystem-/actions/runs/45814306192) |
| domain | Offline domain selftests | `npm run catalogue:selftest && npm run accessories:selftest && npm run africa:selftest` | [45814305700](https://github.com/emdoglobaltechsupport-netizen/AI-powered-Wine-Spirits-ecosystem-/actions/runs/45814305700) |
| api | API smoke suite (requires live API) | `npm run test:smoke` | [45814305700](https://github.com/emdoglobaltechsupport-netizen/AI-powered-Wine-Spirits-ecosystem-/actions/runs/45814305700) |
| aggregate | Aggregate Phase 1 verification | `npm run ci:verify` | [45814305696](https://github.com/emdoglobaltechsupport-netizen/AI-powered-Wine-Spirits-ecosystem-/actions/runs/45814305696) |
| build | Build and SBOM parity | `npm run ci:build` | [45814305790](https://github.com/emdoglobaltechsupport-netizen/AI-powered-Wine-Spirits-ecosystem-/actions/runs/45814305790) |

## 3. Health checks

- Database: `npm run db:health` checks connectivity, required extensions and recorded embedding mode.
- API: `npm run api:health` checks `GET /health`, database status, runtime profile and embedding consistency.
- Combined live-stack check: `npm run health:check` runs both database and API health checks; it requires a running local stack and is not part of the offline gates.
- Container health checks are defined in [`docker-compose.yml`](./docker-compose.yml) for db, redis and api.
- No hosted metrics, uptime history, `/ready` or `/live` endpoint is attached; see [`API_POLICY.md`](./API_POLICY.md) for required release design.

## 4. Measurement boundary

Hosted Phase 1 CI run URLs are attached for commit `b7bdf75` as gate-parity evidence only. SLO pipeline, error-budget measurement, deployment history, uptime history, and p95/p99 by route remain not implemented/attached. Capacity figures in [`CAPACITY_AND_RELIABILITY.md`](./CAPACITY_AND_RELIABILITY.md) are targets only. GitHub branch protection is enabled on `main` with 15 required Phase 1 check contexts, and code scanning is enabled through Vintora-managed advanced CodeQL/Trivy workflows with blocking SARIF uploads; GitHub default setup is disabled to avoid conflicting analyses. `enforce_admins`, `required_signatures`, secret scanning and push protection are enabled on `main`, so direct unsigned or unreviewed admin pushes are blocked. A GitHub DCO app, signing-key provisioning and an independent reviewer are still unconfigured; DCO sign-off remains a CI policy check only. Release stages and evidence refs are listed in [`RELEASE_GATES.md`](./RELEASE_GATES.md).

## 5. Review

The Release Manager reviews this dashboard at each gate change and quarterly. A green check proves Phase 1 gate parity only and never changes the NO-GO verdict.
