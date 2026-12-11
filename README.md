# SoubhNiyam

SoubhNiyam (repository: `policy-impact-engine`) watches published policy
documents — privacy policies, terms of service, and similar pages — for
changes, and explains what each change may mean for the individual user who
tracked it.

Register a policy URL once. The engine fetches it on a schedule (and on
demand), normalizes the text, fingerprints it, diffs successive versions,
matches the changes against a privacy-concept vocabulary (location,
third-party sharing, advertising, retention, deletion rights, cookies,
children's data, arbitration, legal basis), scores the impact against the
user's own sensitivity profile, and records a deterministic recommendation
and an in-app notification when something actionable changed. Every step is
deterministic and auditable: no LLM or paid AI service is required for the
core pipeline (an optional local-Ollama explanation layer exists and is off
by default).

## Features

- **Authentication & sessions** — email/password registration and login,
  HS256 access JWTs (15 min default), rotating refresh tokens with
  reuse detection and family revocation, single/all logout, per-user
  rate limiting. Google Sign-In was removed in Phase 21-C; email/password
  is the only sign-in path (historical Google columns/audit codes remain
  only to preserve existing data).
- **Policy management** — register a URL (SSRF-guarded fetching, redirects
  never followed, 1 MiB response cap), manual checks, scheduled monitoring
  with retry/backoff and stale-attempt recovery, archive and reactivate,
  version history, check history, and a latest-state overview per policy.
- **Change intelligence** — exact SHA-256 change detection, line diffs,
  SimHash similarity signal, concept matching with verbatim evidence, and
  system + personalized impact scoring persisted per assessment.
- **Recommendations** — deterministic rules (`EXERCISE_DELETION`,
  `OPT_OUT_SHARING`, `REVIEW_SETTINGS`, `NONE_REQUIRED`) with plain-language
  guidance in the UI.
- **Privacy profile** — per-concept sensitivity (0–5) preferences that
  personalize future assessments; explicit values override concept defaults.
- **Notifications & audit** — notifications only for actionable
  assessments (exactly one `NONE_REQUIRED` closure stays silent), read/unread
  state, and a hash-chained append-only audit feed per user.
- **Frontend** — Overview dashboard, Policies, Assessments, Recommendations,
  Privacy Profile, and Activity pages sharing one dark-emerald design system;
  panels load independently so one failing feed does not blank the rest.

## Architecture & stack

Modular monolith: one Spring Boot application, one Maven module, package
boundaries per module (see [ARCHITECTURE.md](ARCHITECTURE.md); decisions in
[DECISIONS.md](DECISIONS.md)).

| Layer | Technology |
| --- | --- |
| Backend | Java 17, Spring Boot 4.1.1 (Web MVC, Data JPA, Security, Validation), Maven |
| Database | PostgreSQL (`policypulse`), Flyway migrations V1–V28, Hibernate `validate` |
| Fetching/parsing | JDK `HttpClient` (SSRF guard, no redirects), Jsoup |
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 7 |
| Tests | JUnit 5 + Testcontainers (backend); Vitest + Testing Library (frontend) |
| Local infra | Docker Compose: PostgreSQL + backend (optional Ollama profile, off by default) |

The frontend is **not** part of `compose.yaml`; run it with Vite locally
(below). No cloud deployment is configured or claimed by this repository —
`frontend/vercel.json` only contains SPA rewrite rules.

## Run locally with Docker Compose (backend + database)

```bash
cp .env.example .env   # then set real values (never commit .env)
docker compose up -d --build
docker compose logs -f backend
```

- Backend: <http://localhost:8080> (authenticated API; anonymous
  `/actuator/health` returns 401 by design — the Docker healthcheck asserts
  exactly that posture).
- Database: no host port is published by default; the backend reaches it as
  `db:5432`. Data survives `docker compose down` in the `pgdata` volume.
  Never run `docker compose down -v` against an environment whose data you
  still need.
- Optional: `docker compose --profile ai up -d` adds a local Ollama service
  for AI explanations (still off unless `AI_ENABLED=true` in `.env`).
- Run exactly **one** backend replica: rate limiting and the scheduler are
  per-instance (see ADR-025/ADR-028).

## Run the frontend locally

```bash
cd frontend
npm ci
npm run dev   # http://localhost:5173
```

The Vite dev server proxies `/api` to `http://localhost:8080` (same-origin,
so the backend's deny-by-default CORS needs no loosening). Leave
`VITE_API_BASE_URL` empty for local development (see `frontend/.env.example`);
set it to an absolute backend origin only for deployments that allow it,
and add that exact frontend origin to the backend's CORS allow-list.

Direct (non-Docker) backend runs: copy `backend/src/main/resources/application-example.properties`
values into a Git-ignored `application.properties` (or environment
variables), then run `./mvnw spring-boot:run` from `backend/` against a
local PostgreSQL `policypulse` database.

## Environment variables & secrets

Secrets live only in Git-ignored files (`.env`, `application.properties`) —
never commit them, and never print them in logs or reports.

| Variable | Purpose |
| --- | --- |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` | PostgreSQL user/password (Compose `db` + backend datasource) |
| `SECURITY_JWT_SECRET` | HS256 secret, at least 32 UTF-8 bytes; blank/missing/short fails fast at startup |
| `APP_CORS_ALLOWED_ORIGINS` | Optional comma-separated exact browser origins; empty = cross-origin denied |
| `AI_ENABLED`, `AI_BASE_URL`, `AI_MODEL` | Optional local-Ollama explanations (off by default) |
| `VITE_API_BASE_URL` (frontend) | Absolute backend origin for deployments; empty locally (dev proxy) |

Templates with placeholders only: [`.env.example`](.env.example),
[`backend/src/main/resources/application-example.properties`](backend/src/main/resources/application-example.properties),
[`frontend/.env.example`](frontend/.env.example).

## Tests

```bash
# Backend (requires a running Docker daemon for Testcontainers)
cd backend && ./mvnw test        # 1,375 tests at the release-candidate baseline

# Frontend
cd frontend && npm test          # Vitest
cd frontend && npm run lint      # Oxlint
cd frontend && npm run build     # TypeScript + production build
```

## Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md) — approved design and implementation status
- [DECISIONS.md](DECISIONS.md) — ADR record (ADR-001…ADR-037+)
- [PROJECT_STATUS.md](PROJECT_STATUS.md) — phase-by-phase implementation history and current state
- [DEVELOPMENT.md](DEVELOPMENT.md) — engineering rules and workflow

## Status

Feature-complete release candidate, verified locally against a real backend
+ PostgreSQL (see PROJECT_STATUS.md "Current State" for the exact
verification performed, test totals, and remaining known blockers). Not yet
deployed to a hosted production environment.
