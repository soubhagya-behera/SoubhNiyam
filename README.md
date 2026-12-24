<div align="center">

<img src="frontend/public/favicon.svg" width="112" alt="SoubhNiyam logo" />

# SoubhNiyam

### Understand what changed. Know what it means.

Privacy-policy change intelligence — track policy versions, pinpoint meaningful
changes, connect them to privacy concepts, and score the impact against your
own sensitivity settings, with a deterministic recommendation for what to do next.

![Release Candidate](https://img.shields.io/badge/Release_Candidate-locally_verified-0D0D0D?style=for-the-badge&logoColor=37CD8F)
![Java 17](https://img.shields.io/badge/Java-17-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)
![Spring Boot 4.1.1](https://img.shields.io/badge/Spring_Boot-4.1.1-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)

![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Flyway](https://img.shields.io/badge/Flyway-migrations_V1--V28-CC0200?style=for-the-badge&logo=flyway&logoColor=white)

[Overview](#overview) · [Screenshots](#screenshots) · [Pipeline](#the-deterministic-pipeline) · [Features](#features) · [Architecture](#architecture) · [Security](#security--privacy) · [Quick start](#quick-start) · [Configuration](#configuration) · [API](#api-map) · [Testing](#testing) · [Status](#status--limitations) · [Documentation](#documentation) · [License](#license)

</div>

---

## Overview

SoubhNiyam watches published policy documents — privacy policies, terms of
service, and similar pages — for changes, and explains what each change may
mean for the individual user who tracked it.

Register a policy URL once. The engine fetches it on a schedule (and on
demand), normalizes the text, fingerprints it, diffs successive versions,
matches the changes against a privacy-concept vocabulary, scores the impact
against the user's own sensitivity profile, and records a deterministic
recommendation and an in-app notification when something actionable changed.

| | |
| --- | --- |
| **Who it is for** | Individuals who rely on online services and want to know when the rules silently change — without reading every clause themselves. |
| **Core promise** | Not just *"this policy changed"* — but what changed, which privacy concepts are involved, how it relates to your settings, and what action may be appropriate. |
| **Core engine** | Fully deterministic. No LLM, embeddings, or paid AI service is required for detection, scoring, or recommendations. |
| **Optional AI** | A local-Ollama explanation layer (off by default) rephrases already-persisted assessments into plain language, with deterministic fallback. |
| **Deployment status** | Feature-complete release candidate, verified locally. **Not deployed** to a hosted production environment — see [Status](#status--limitations). |

> Assessments are informational engineering output, not legal advice and not
> a guaranteed interpretation of any policy.

### The product surface

Real screenshots of the product surface are included [below](#screenshots); the
authenticated views use a dedicated QA fixture account and clearly labelled
controlled documents. The real product is a public landing page plus an
authenticated workspace (routes verified in `frontend/src/app/AppRoutes.tsx`):

| Surface | Route | What happens there |
| --- | --- | --- |
| Landing | `/` | Animated editorial marketing page — hero stage, workflow, capabilities, product preview, security guarantees. Preview panels use clearly-labelled illustrative sample data. |
| Register / Login | `/register`, `/login` | Email/password accounts. The only sign-in path (Google Sign-In was removed in Phase 21-C). |
| Overview | `/app` | Command centre: tracked policies, impact summary, recommendations and notifications panels — each loads independently. |
| Policies | `/app/policies`, `/app/policies/:policyId` | Register URLs, manual checks, archive/reactivate, version history, check history, per-policy overview. |
| Assessments | `/app/assessments`, `/app/assessments/:assessmentId` | System vs. personalized scores, bands, and the concepts behind each new version. |
| Recommendations | `/app/recommendations`, `/app/recommendations/:recommendationId` | Deterministic next actions with evidence. |
| Privacy profile | `/app/privacy` | Per-concept sensitivity (0–5) that personalizes future assessments. |
| Activity | `/app/activity` | The hash-chained, append-only audit feed for your account. |

**User journey:** register → set privacy sensitivities → add a policy URL →
the engine snapshots it immediately → scheduled re-checks detect new versions
→ assessment + recommendation + (if actionable) notification → everything is
traceable in the audit feed.

### Screenshots

Eight real captures of the running product, taken at a 1600×900 viewport. The
authenticated views use a dedicated demo account with clearly labelled QA
fixture policies; no real customer or vendor policy data is shown.

| | |
| :--- | :--- |
| ![Landing page](docs/screenshots/01-landing.png) <br><br> **Landing page.** Product positioning, workflow preview and trust cues. | ![Dashboard overview](docs/screenshots/02-dashboard.png) <br><br> **Dashboard overview.** Tracked policies, detected changes, assessments and open recommendations at a glance. |
| ![Policies directory](docs/screenshots/03-policies.png) <br><br> **Policies directory.** Tracked documents with status, monitoring state and last-check context. | ![Policy detail with expanded version diff](docs/screenshots/04-policy-diff.png) <br><br> **Policy detail.** Expanded v1 → v2 comparison showing the four detected line changes. |
| ![Impact assessment](docs/screenshots/05-assessment.png) <br><br> **Impact assessment.** Score, CRITICAL band, scoring rationale and highest-scoring factor. | ![Recommendation detail](docs/screenshots/06-recommendation.png) <br><br> **Recommendation detail.** Deterministic guidance with rationale and concrete next steps. |
| ![Privacy profile](docs/screenshots/07-privacy-profile.png) <br><br> **Privacy profile.** Per-concept sensitivity settings (0–5) that personalize future assessments. | ![Account activity](docs/screenshots/08-activity.png) <br><br> **Account activity.** Append-only audit feed of policy registrations and privacy-preference changes. |

---

## The deterministic pipeline

This is the core differentiator. A normal change tracker tells you *that* a
policy changed. SoubhNiyam connects the change to privacy concepts, scores it
against *your* sensitivity profile, and derives a concrete action — every step
deterministic, persisted, and auditable.

```mermaid
flowchart LR
    A["Policy URL"] --> B["SSRF-guarded fetch<br/>no redirects · 1 MiB cap"]
    B --> C["Jsoup leaf-block<br/>extraction"]
    C --> D["Normalize text"]
    D --> E["SHA-256 fingerprint<br/>FIRST / UNCHANGED / NEW"]
    E --> F["Line diff<br/>ADDED · REMOVED · MODIFIED"]
    F --> G["Privacy-concept match<br/>+ verbatim evidence"]
    G --> H["System impact score"]
    H --> I["Personalize with<br/>your privacy profile 0–5"]
    I --> J["Deterministic<br/>recommendation"]
    J --> K["Notification<br/>if actionable"]
```

How each stage actually works (verified against the implementation):

- **Fetch** — JDK `HttpClient` behind an SSRF guard that resolves the host and
  rejects non-public addresses (loopback, private, link-local, CGNAT,
  TEST-NET, IPv6 ULA/documentation ranges, …). Redirects are never followed
  (`Redirect.NEVER`); connect/request timeouts are 5s/10s; the body is capped
  at 1 MiB, byte-counted before decoding, with a streaming bound so chunked
  responses cannot cause unbounded allocation.
- **Extract** — Jsoup removes `script`/`style` and emits visible body text as
  one line per leaf block element (headings, paragraphs, list items, …) in
  document order. There is no semantic "section" segmentation — lines *are*
  the comparable blocks downstream.
- **Normalize** — deterministic, idempotent text normalization (line endings,
  horizontal whitespace, blank-line collapsing) that preserves wording, case,
  and punctuation.
- **Fingerprint** — SHA-256 over the normalized UTF-8 text decides
  `FIRST_VERSION` / `UNCHANGED` / `NEW_VERSION`. A 64-bit SimHash similarity
  signal is computed for new versions only; it is never persisted and has no
  threshold — SHA-256 remains the sole exact-change authority.
- **Diff** — a pure-JDK LCS line diff. A hunk of exactly one removed + one
  added line becomes a single `MODIFIED`; every other hunk stays primitive
  `ADDED`/`REMOVED`. There is no `MOVED` change type.
- **Match** — deterministic regex concept matching over the changed text
  against a seeded 9-concept vocabulary: `LOCATION`, `THIRD_PARTY_SHARING`,
  `ADVERTISING`, `DATA_RETENTION`, `DELETION_RIGHTS`, `COOKIES`,
  `CHILDREN_DATA`, `ARBITRATION`, `LEGAL_BASIS`. Matches keep the **verbatim
  matched fragment** as evidence — at most one match per (change, concept).
- **Score, twice** — a user-independent *system* score per matched change,
  then a *personalized* score using your effective sensitivity per concept
  (explicit preference wins, including `0`; otherwise the concept default).
  Both are persisted per assessment with their rules versions.
- **Recommend** — four frozen, code-defined rules (`EXERCISE_DELETION`,
  `OPT_OUT_SHARING`, `REVIEW_SETTINGS`, `NONE_REQUIRED`) evaluated over the
  personalized results. See [Scoring & recommendation rules](#scoring--recommendation-rules).
- **Notify** — exactly one notification is emitted when a rule other than
  `REC-NONE-REQUIRED` fires for the policy owner's assessment; a lone
  `NONE_REQUIRED` closure stays silent. Fan-out is owner-scoped and idempotent.

Version + changes + concept matches + system impacts for a new version are
persisted in one short transaction (the HTTP fetch never runs inside a
database transaction); a failure mid-pipeline rolls the whole transition back
with no partial version row.

### Scoring & recommendation rules

**System score (rules v1):** `base = conceptWeight × multiplier`, where the
multiplier is `MODIFIED 1.0` / `REMOVED 0.8` / `ADDED 0.6`;
`normalized = min(100, round(base × 10))`.

**Personalized score (rules v1):** `base × effectiveSensitivity / 3.0`
(sensitivity `3` is neutral, `0` zeroes the contribution, `5` amplifies,
capped at 100). Assessment aggregate = max item score.

**Bands:** `0 → NONE` · `1–29 → LOW` · `30–54 → MEDIUM` · `55–79 → HIGH` ·
`80–100 → CRITICAL`

| Rule | Condition (personalized) | Action |
| --- | --- | --- |
| `REC-DELETION-RIGHTS-LOST` | `DELETION_RIGHTS` change is `REMOVED`/`MODIFIED` (band-less) | `EXERCISE_DELETION` |
| `REC-SHARING-OPT-OUT` | `THIRD_PARTY_SHARING` or `ADVERTISING` at `MEDIUM+` | `OPT_OUT_SHARING` |
| `REC-REVIEW-SETTINGS` | Any concept at `MEDIUM+` | `REVIEW_SETTINGS` |
| `REC-NONE-REQUIRED` | No rule above fired and aggregate band is `NONE`/`LOW` | `NONE_REQUIRED` (exactly one, assessment-level) |

---

## Features

| Area | What it does |
| --- | --- |
| **Policy monitoring** | Version history, check history, and a latest-state overview per policy. Scheduled checks (default every 24h) with atomic claiming, bounded retry/backoff for transient failures (5 attempts, 5m base ×2, 6h cap, equal jitter), stale-attempt recovery, plus archive/reactivate. |
| **Change intelligence** | **Exact SHA-256 change detection and persisted line diffs (`ADDED`/`REMOVED`/`MODIFIED`). SimHash is a similarity signal calculated only for new versions — it is not persisted, and no threshold or classification is applied; SHA-256 remains the authoritative exact-change detector.** |
| Privacy-concept matching | Deterministic keyword/phrase matching against 9 seeded privacy concepts, each match carrying the verbatim evidence fragment and pattern id. |
| **Personalized assessment** | **System scores for everyone; personalized scores for you — your 0–5 sensitivity per concept reshapes every future assessment, persisted as an auditable breakdown.** |
| Deterministic recommendations | Four frozen rules produce concrete actions — exercise deletion, opt out of sharing, review settings, or no action required — ranked and deduplicated deterministically. |
| **Notifications** | **In-app only, and only when actionable: one notification per actionable assessment, read/unread state, owner-scoped fan-out from manual and scheduled checks alike.** |
| Hash-chained audit trail | Append-only per-user audit events linked by SHA-256 chaining (ADR-023 canonical protocol), with a verification service — tamper-evidence you can re-check after the fact. |
| **Privacy profile** | **Explicit 0–5 sensitivity per concept. An explicit value always overrides the concept default — including an explicit `0` ("not sensitive to me").** |
| Authentication & sessions | Email/password with BCrypt hashing, 15-minute HS256 access JWTs (default), rotating refresh tokens (30-day default lifetime) with reuse detection and family revocation, single/all logout, per-user rate limiting. |
| **Optional local AI explanations** | **Off by default. When enabled, a local Ollama model rephrases the persisted assessment in plain language; any failure falls back to deterministic prose. The model never detects, scores, or recommends.** |

---

## Architecture

A **modular monolith** — one Spring Boot application, one deployable, package
boundaries per module. Not microservices: there is no Redis, Kafka, message
broker, or cloud service anywhere in the current implementation.

```mermaid
flowchart TD
    Browser["Browser<br/>React 19 + TypeScript + Vite<br/>dev server :5173, proxies /api"]
    Backend["Spring Boot 4.1.1 — modular monolith :8080<br/>policy · monitoring · diff · intelligence<br/>impact · recommendation · notification<br/>audit · user · ai (optional) · common"]
    DB[("PostgreSQL 16<br/>database: policypulse<br/>Flyway V1–V28 · Hibernate validate")]
    Ollama["Ollama (optional, local)<br/>Compose profile: ai — off by default"]

    Browser -->|"REST /api/v1 · Bearer JWT"| Backend
    Backend --> DB
    Backend -.->|"explanations only, user-triggered"| Ollama
```

**Design rules that shape the code** (full record in [DECISIONS.md](DECISIONS.md)):

- **Deterministic engines are plain Java** — diff, concept matcher, both
  scorers, and the recommendation engine have no Spring/DB/HTTP/clock
  dependencies, so they are unit-testable and golden-testable in isolation.
- **Immutable history** — policy versions, changes, matches, impacts,
  assessments, recommendations, notifications, and audit events are
  append-only; schema evolution happens exclusively through Flyway migrations
  (`ddl-auto=validate`, never auto-DDL).
- **Ownership everywhere** — every user-owned query filters by the
  authenticated principal; a foreign resource id is indistinguishable from a
  missing one (`404`).
- **Short transactions, no transaction across HTTP** — the fetch runs outside
  any DB transaction; persistence happens in small, owned transactions with
  database unique constraints as concurrency guards.
- **One backend replica** — rate limiting and the scheduler are per-instance
  (ADR-025/ADR-028). Do not scale past one replica without a new ADR.
- **Frontend is not in Compose** — `compose.yaml` starts PostgreSQL + backend
  only. The frontend runs separately on Vite (below); `frontend/vercel.json`
  contains only SPA rewrite rules and is not a deployment claim.

Monitoring is single-threaded and sequential per tick; a durable fan-out
reconciliation scheduler exists but is **disabled by default** — manual and
scheduled checks fan out synchronously through the same claim path either way.

---

## Deterministic core vs. optional AI

| | Deterministic core (default) | Optional local AI |
| --- | --- | --- |
| Detects changes, matches concepts | ✅ Pure Java rules | — never involved |
| Scores impact, chooses recommendations | ✅ Versioned frozen rules | — never involved |
| Plain-language explanation | Deterministic prose renderer | Ollama model rephrasing |
| Runs when unavailable | n/a — always available | Falls back to the deterministic renderer |
| Authority | Persisted facts are authoritative | Model prose is advisory only; response fields come from persisted facts |

When `AI_ENABLED=true`, a user-triggered
`POST /api/v1/me/impact-assessments/{id}/explanation` calls a local Ollama
endpoint (`POST {baseUrl}/api/chat`, temperature 0, explicit connect/request
timeouts and input/output budgets). If AI is disabled, unreachable, too slow,
malformed, empty, or over budget, the service returns the deterministic
fallback prose instead — same allowlisted facts, golden-testable output. The
model call never runs inside a database transaction, and nothing the model
writes is persisted, cached, or audited. No cloud AI provider is supported. (This endpoint is API-only: the frontend currently has no explanation UI calling it.)

---

## Security & privacy

Controls below are implemented in the current code — no certifications or
absolute guarantees are claimed.

| Area | Control |
| --- | --- |
| SSRF | Every fetch validates **all** resolved addresses before connecting and blocks non-public ranges (loopback, private, link-local, CGNAT, multicast, TEST-NET, IPv6 ULA/documentation, …). Redirects are never followed. A documented residual DNS-rebinding/TOCTOU limitation remains with the JDK HTTP client. |
| Fetch bounds | 5s connect / 10s request and body-read timeouts; 1 MiB response cap enforced by `Content-Length` pre-check plus bounded streaming — oversized responses fail entirely, never partially. |
| Authentication | Stateless Bearer JWTs (HS256, Nimbus JOSE), 15-min access tokens by default; BCrypt password hashing; generic login failures. |
| Refresh tokens | Rotating, single-use, stored hashed; reuse of a consumed token is detected and revokes the whole token family. Absolute 30-day default lifetime, no sliding renewal. Logout and logout-all revoke. |
| Authorization | Per-user ownership on every read/write; foreign ids return `404`. Deny-by-default filter chain; errors are RFC 7807 `application/problem+json`. |
| Rate limiting | In-process token buckets (auth per IP, refresh per IP, explanations per user, general API per user, anonymous per IP) returning `429` + `Retry-After`. Per-instance — one reason the backend runs as a single replica. |
| CORS | Deny-by-default: empty allow-list emits no CORS headers and cross-origin calls fail. Opt-in is exact origins only, on `/api/**` never `/actuator/**`, credentials always off. Locally, the Vite proxy keeps calls same-origin so nothing needs loosening. |
| Audit chain | SHA-256 hash-chained append-only audit events per user (canonical field order, UTC microsecond timestamps, ADR-023), with a verification service. |
| Actuator | Only `health` and `info` exposed; both authenticated (anonymous gets `401` — the Docker healthcheck asserts exactly this); details never shown. |
| Secrets | Live only in Git-ignored `.env` / `application.properties`. The JWT secret must be ≥32 UTF-8 bytes and fails fast at startup when missing/short. Templates carry placeholders only. |
| Input validation | Bean validation at every boundary, DTOs everywhere (JPA entities are never exposed), strict URL validation at registration. |

<details>
<summary><strong>Security implementation details</strong> — deeper mechanics behind the highlights above</summary>

- **Refresh rotation:** each rotation atomically consumes the presented token in one short transaction and issues its replacement; presenting an already-consumed, revoked, or racing-loser token is treated as reuse and revokes every live token in the family before the uniform error is raised. Raw tokens are never logged or stored — only SHA-256 hashes persist.
- **Rate-limit defaults (ADR-025):** per 1-minute window — auth 10/min per IP · refresh 10/min per IP · explanations 10/min per user · general API 600/min per user · anonymous 60/min per IP. Buckets are in-process; `X-Forwarded-For` is never trusted.
- **SSRF ranges blocked:** loopback, RFC-1918 private, link-local, CGNAT (`100.64.0.0/10`), unspecified, multicast, TEST-NETs (`192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24`), reserved/broadcast (`192.0.0.0/24`, `240.0.0.0/4`), and IPv6 loopback/link-local/ULA (`fc00::/7`)/documentation (`2001:db8::/32`)/NAT64 (`64:ff9b::/96`)/discard (`100::/64`)/Teredo (`2001::/32`)/6to4 (`2002::/16`)/NAT64 local-use (`64:ff9b:1::/48`)/IPv4-mapped private ranges (`::ffff:0:0/96`). Any single non-public resolved address rejects the fetch. The residual DNS-rebinding (TOCTOU) race between validation and connect is documented in `SsrfGuard` — a known limitation, not a silent gap.
- **Audit chain (ADR-023):** canonical format v1 — version, event type, actor, resource, microsecond UTC timestamp, metadata JSON, and previous hash, escaped and pipe-joined, then SHA-256 hashed (lowercase hex). Verification recomputes the chain from persisted rows.
- **Transport headers (ADR-027):** locked CSP (`default-src 'none'`), `Referrer-Policy: no-referrer`, frame denial, and HSTS on secure requests only. CORS preflight `OPTIONS /api/**` is permitted so browsers are not blocked by auth, while actual requests remain JWT-gated.

</details>

---

## Quick start

### Prerequisites

- **Docker + Docker Compose** — for PostgreSQL and the backend (the supported local path).
- **Node.js** (current LTS recommended) — for the frontend dev server.
- Java 17 + Maven wrapper in-repo — only for direct (non-Docker) backend runs and backend tests.

### 1. Clone and configure

```bash
git clone https://github.com/soubhagya-behera/SoubhNiyam.git
cd SoubhNiyam
cp .env.example .env   # then set real values — never commit .env
```

On Windows PowerShell: `Copy-Item .env.example .env`

In `.env`, set at minimum `POSTGRES_USER`, `POSTGRES_PASSWORD`, and
`SECURITY_JWT_SECRET` (at least 32 UTF-8 bytes / 256 bits; generate a fresh
random value per environment).

### 2. Start PostgreSQL + backend (Docker Compose)

```bash
docker compose up -d --build
docker compose logs -f backend
```

- Backend API: `http://localhost:8080` — authenticated API; anonymous
  `/actuator/health` returns `401` by design.
- Database: no host port is published by default; the backend reaches it as
  `db:5432` (database `policypulse`). Data survives `docker compose down` in
  the `pgdata` volume. **Never** run `docker compose down -v` against an
  environment whose data you still need.
- Run exactly **one** replica: <code>docker compose up --scale backend=2</code>
  is not supported (per-instance rate limiting and scheduler).

### 3. Start the frontend (separately, on Vite)

```bash
cd frontend
npm ci
npm run dev   # http://localhost:5173
```

The Vite dev server proxies `/api` to `http://localhost:8080`, so requests
stay same-origin and the backend's deny-by-default CORS needs no loosening.
Leave `VITE_API_BASE_URL` empty for local development. Open
`http://localhost:5173`, register an account, set your sensitivities, and add
a policy URL.

### 4. Optional: local AI explanations

```bash
docker compose --profile ai up -d
docker compose exec ollama ollama pull llama3.1
```

Then set `AI_ENABLED=true` and `AI_BASE_URL=http://ollama:11434` in `.env`
and recreate the backend (`docker compose up -d --build`). With the defaults
the backend behaves exactly as without AI and every explanation resolves to
the deterministic fallback.

### Direct backend run (no Docker)

Copy values from `backend/src/main/resources/application-example.properties`
into a Git-ignored `backend/src/main/resources/application.properties`
(placeholders only in the template), point it at a local PostgreSQL
`policypulse` database, then from `backend/`:

```bash
./mvnw spring-boot:run        # Windows PowerShell: .\mvnw.cmd spring-boot:run
```

---

## Configuration

Secrets live only in Git-ignored files (`.env`, `application.properties`) —
never commit them, never log them.

| Variable | Purpose | Required? | Default / constraint |
| --- | --- | --- | --- |
| `POSTGRES_USER` | PostgreSQL user (Compose `db` + backend datasource) | **Required** | From `.env`; Compose fails fast if unset |
| `POSTGRES_PASSWORD` | PostgreSQL password | **Required** | Use a long random value |
| `SECURITY_JWT_SECRET` | HS256 signing secret | **Required** | ≥32 UTF-8 bytes; blank/missing/short fails fast at startup |
| `APP_CORS_ALLOWED_ORIGINS` | Comma-separated exact browser origins | Optional | Empty = cross-origin denied. No wildcards/paths; applies to `/api/**` only. **Wired from `.env` into Compose `backend` `environment:`** (optional; empty default keeps CORS denied) |
| `AI_ENABLED` | Enable Ollama explanations | Optional | `false` |
| `AI_BASE_URL` | Ollama base URL | Optional | `http://localhost:11434` in Compose defaults; use `http://ollama:11434` with the `ai` profile |
| `AI_MODEL` | Ollama model name | Optional | `llama3.1` (must be pulled into the Ollama service first) |
| `VITE_API_BASE_URL` (frontend) | Absolute backend origin for deployments | Optional | Empty locally → Vite dev proxy to `:8080`; set exact origin + CORS allow-list entry for deployments |
| `MONITORING_CHECK_INTERVAL`, `RATE_LIMIT_ENABLED` | Backend environment overrides (shown **commented out** in `compose.yaml`) | Optional | Check interval default `PT24H`; rate limiting on by default. **Under Compose, uncomment/add these in `compose.yaml` backend `environment:` to apply them — putting them in `.env` alone does not reach the backend container** (only `POSTGRES_*`, `SECURITY_JWT_SECRET`, `APP_CORS_ALLOWED_ORIGINS`, and `AI_*` are wired through from `.env` by default) |

Operational tuning (retry/backoff, stale recovery timeouts, fan-out
reconciliation, rate-limit bucket sizes, JWT TTLs) lives in
`application-example.properties` — copy, don't commit real values. The
fan-out reconciliation scheduler is disabled by default; enabling it only
affects durable task replay, never the synchronous manual/scheduled paths.

Templates (placeholders only): [`.env.example`](.env.example) ·
[`backend/src/main/resources/application-example.properties`](backend/src/main/resources/application-example.properties) ·
[`frontend/.env.example`](frontend/.env.example)

---

## Tech stack

**Backend** — Java 17 · Spring Boot 4.1.1 (Web MVC, Data JPA, Security,
Validation, Actuator) · Maven · Jsoup 1.23.2 · Nimbus JOSE JWT 10.9.1

**Database** — PostgreSQL 16 (`policypulse`) · Flyway V1–V28
(`ddl-auto=validate`)

**Frontend** — React 19 · TypeScript · Vite 8 · Tailwind CSS 4 ·
React Router 7 · Framer Motion · Lucide

**Testing** — JUnit 5 + Testcontainers (real PostgreSQL) · Vitest +
Testing Library · Oxlint

---

## API map

Base path `/api/v1` (paths below are given in full). Register, login,
refresh, and single-session logout are anonymous — refresh and logout
present the refresh token in the request body instead of a Bearer token.
**Every other endpoint, including `logout-all` and Actuator, requires a
Bearer access JWT**, and every user-owned read/write is scoped to the
authenticated principal (a foreign id behaves as `404`). Errors are
RFC 7807 `application/problem+json`.

**Pagination:** list endpoints marked *paginated* accept `?page=0&size=20`
(defaults; `size` maximum 100, out-of-range values rejected with `400`)
and return a bare JSON array — no envelope, no total count. Ordering is
deterministic per feed and documented on each controller.

### Authentication and sessions

| Method | Path | Purpose | Auth |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Create an email/password account | Public |
| `POST` | `/api/v1/auth/login` | Log in; issue access + refresh tokens | Public |
| `POST` | `/api/v1/auth/refresh` | Rotate a refresh token; issue a fresh access token (reuse revokes the token family) | Public (refresh token in body) |
| `POST` | `/api/v1/auth/logout` | Revoke the presented refresh session (idempotent `204`) | Public (refresh token in body) |
| `POST` | `/api/v1/auth/logout-all` | Revoke every live refresh session of the caller (idempotent `204`) | Bearer JWT |

### Policies

| Method | Path | Purpose | Auth |
| --- | --- | --- | --- |
| `POST` | `/api/v1/policies` | Register a policy URL for the caller | Bearer JWT |
| `GET` | `/api/v1/policies` | List the caller's policies, registration order (*paginated*) | Bearer JWT |
| `GET` | `/api/v1/policies/{id}` | Get one owned policy by id | Bearer JWT |
| `DELETE` | `/api/v1/policies/{policyId}` | Archive an owned policy (`204`; repeats stay `204`) | Bearer JWT |
| `POST` | `/api/v1/policies/{policyId}/reactivate` | Reactivate an archived owned policy (`204`) | Bearer JWT |
| `GET` | `/api/v1/policies/{policyId}/overview` | Latest-state overview: policy row plus newest version, check attempt, and assessment (each `null` if absent) | Bearer JWT |

### Policy versions and changes

| Method | Path | Purpose | Auth |
| --- | --- | --- | --- |
| `GET` | `/api/v1/policies/{policyId}/versions` | Version history, version-number ascending (*paginated*) | Bearer JWT |
| `GET` | `/api/v1/policies/{policyId}/versions/{versionId}` | One version snapshot | Bearer JWT |
| `GET` | `/api/v1/policies/{policyId}/changes` | Persisted line changes in transition order (*paginated*) | Bearer JWT |
| `GET` | `/api/v1/policies/{policyId}/versions/{from}/diff/{to}` | Changes for one adjacent transition (`to` = `from` + 1; version *numbers*, not ids) | Bearer JWT |

### Monitoring and check history

| Method | Path | Purpose | Auth |
| --- | --- | --- | --- |
| `POST` | `/api/v1/policies/{policyId}/check` | Run a synchronous manual check to its terminal outcome | Bearer JWT |
| `GET` | `/api/v1/policies/{policyId}/checks` | Check-attempt history, newest first (*paginated*) | Bearer JWT |

### Assessments and impact summaries

| Method | Path | Purpose | Auth |
| --- | --- | --- | --- |
| `GET` | `/api/v1/me/impact-assessments` | Assessment summaries, newest first (*paginated*) | Bearer JWT |
| `GET` | `/api/v1/me/impact-assessments/{assessmentId}` | One assessment with its persisted score breakdown | Bearer JWT |
| `GET` | `/api/v1/me/impact-summary` | The caller's aggregate impact summary (single object, not paginated) | Bearer JWT |
| `GET` | `/api/v1/changes/{changeId}/assessment` | Assessment for one owned change (`404` if none) | Bearer JWT |

### Recommendations

| Method | Path | Purpose | Auth |
| --- | --- | --- | --- |
| `GET` | `/api/v1/me/recommendations` | Deterministic recommendations, newest first (*paginated*) | Bearer JWT |
| `GET` | `/api/v1/me/recommendations/{recommendationId}` | One recommendation with its triggering evidence | Bearer JWT |

### Privacy preferences

| Method | Path | Purpose | Auth |
| --- | --- | --- | --- |
| `GET` | `/api/v1/me/privacy-preferences` | Effective 0–5 sensitivity for every concept (explicit value or concept default) | Bearer JWT |
| `PUT` | `/api/v1/me/privacy-preferences` | Bulk-update per-concept sensitivities | Bearer JWT |

### Notifications

| Method | Path | Purpose | Auth |
| --- | --- | --- | --- |
| `GET` | `/api/v1/me/notifications` | In-app notification feed, newest first (*paginated*) | Bearer JWT |
| `GET` | `/api/v1/me/notifications/unread` | Unread notifications only (*paginated*) | Bearer JWT |
| `POST` | `/api/v1/me/notifications/{notificationId}/read` | Mark one owned notification read | Bearer JWT |

### Audit events

| Method | Path | Purpose | Auth |
| --- | --- | --- | --- |
| `GET` | `/api/v1/me/audit-events` | The caller's hash-chained audit feed, newest first (*paginated*; read-only) | Bearer JWT |

### Optional AI explanations

| Method | Path | Purpose | Auth |
| --- | --- | --- | --- |
| `POST` | `/api/v1/me/impact-assessments/{assessmentId}/explanation` | Plain-language explanation of a persisted assessment — Ollama when enabled, deterministic fallback prose otherwise (nothing persisted) | Bearer JWT |

### Health and info

| Method | Path | Purpose | Auth |
| --- | --- | --- | --- |
| `GET` | `/actuator/health` | Health status only (`show-details=never`) | Bearer JWT — anonymous gets `401` |
| `GET` | `/actuator/info` | Application info | Bearer JWT — anonymous gets `401` |

---

## Testing

```bash
# Backend — requires a running Docker daemon (Testcontainers spins up real PostgreSQL)
cd backend && ./mvnw test

# Frontend
cd frontend && npm test          # Vitest
cd frontend && npm run lint      # Oxlint
cd frontend && npm run build     # TypeScript + production build
```

Recorded baseline at the release-candidate verification (2026-12-24, see
[PROJECT_STATUS.md](PROJECT_STATUS.md)): backend `./mvnw test` —
**1,398 tests, 0 failures, 0 errors, 0 skipped**; frontend — **Vitest
203/203 (37 files)**, Oxlint clean, `tsc -b && vite build` passing. No CI
workflow is committed in this repository, so these counts are the recorded
local verification baseline — not a CI badge. Re-run the commands above to
verify on your machine.

Deterministic engines are also covered by golden/pinning tests (e.g. the
V1→V2 privacy-policy diff fixture), and end-to-end live verification against
a real backend + PostgreSQL covered registration, checks
(`FIRST_VERSION`/`UNCHANGED`/`NEW_VERSION`), archive/reactivate, persisted
preferences, genuine-zero assessments, cross-user isolation, refresh
rotation/reuse/logout, and authenticated Actuator health.

---

## Project structure

```
SoubhNiyam/
├── backend/                 # Spring Boot modular monolith (one Maven module)
│   └── src/main/java/com/soubhagya/policyimpactengine/
│       ├── policy/          # registration, versions, fetch/extract/normalize/hash
│       ├── monitoring/      # scheduler, attempts, retry/backoff, stale recovery
│       ├── diff/            # LCS line diff + SimHash signal
│       ├── intelligence/    # privacy concepts + deterministic matcher
│       ├── impact/          # system + personalized scoring, assessments
│       ├── recommendation/  # frozen recommendation rules
│       ├── notification/    # emission + owner fan-out (+ durable reconciliation)
│       ├── audit/           # hash-chained audit feed + verification
│       ├── user/            # auth, JWT/refresh rotation, privacy preferences
│       ├── ai/              # optional Ollama explanations + deterministic fallback
│       └── common/          # errors (RFC 7807), rate limiting, CORS
├── frontend/                # React + TypeScript + Vite (own dev server, not in Compose)
│   └── src/                 # landing, dashboard, policies, assessments,
│                            # recommendations, privacy, activity, auth
├── compose.yaml             # PostgreSQL + backend (+ optional Ollama profile)
├── ARCHITECTURE.md · DECISIONS.md · PROJECT_STATUS.md · DEVELOPMENT.md
└── docs/design-reference/   # measured visual-design reference (not app code)
```

---

## Status & limitations

**Current maturity: feature-complete release candidate, verified locally.**
Migrations Flyway V1–V28. Not deployed to a hosted production environment —
there is no live URL, and this repository does not claim one. The frontend
`vercel.json` contains the SPA rewrite plus production security headers
(CSP, HSTS, frame denial, nosniff, referrer and permissions policies). A
cross-origin API deployment must add its API origin to the CSP
`connect-src` directive.

Honest limitations to know before relying on or extending the system:

- **Live-trigger gap:** a concept-bearing (`score > 0`) `NEW_VERSION` via a
  *live public URL whose content changes under the same URL* was not
  live-verified (the SSRF guard rightly blocks local/private targets, and
  credential-free mutable public endpoints carry no privacy concepts). This
  path is covered by the Testcontainers integration suite (real pipeline,
  stub fetcher); actionable-notification emission and sensitivity→score
  effects are likewise proven there. Access-token expiry (15 min TTL) was
  verified by unit tests, not by waiting out the clock live.
- **Single backend replica only** — in-process rate limiting and the
  single-threaded scheduler are per-instance. Horizontal scaling needs new
  ADRs (shared rate-limit state, distributed claiming).
- **Deterministic matching has edges** — concept patterns are fixed regex
  vocabularies; wording outside them is missed, and `MODIFIED` cannot tell
  whether a clause strengthened or weakened a right (the deletion-rights
  rule treats `REMOVED`/`MODIFIED` uniformly, by documented design).
- **No semantic sections, no `MOVED` detection** — extraction is leaf-block
  lines; reordered content diffs as remove+add. SimHash is a similarity
  signal with no threshold or calibration policy.
- **SSRF TOCTOU residue** — DNS is validated at fetch time; a documented
  rebinding window remains with the JDK HTTP client.
- **Fan-out reconciliation is opt-in** — the durable replay scheduler is
  disabled by default; the synchronous manual/scheduled fan-out paths are
  always active.
- **Email/password only** — Google Sign-In was removed (Phase 21-C);
  historical Google columns/audit codes remain solely to preserve existing
  data. Do not re-enable without a new ADR.

---

## License

MIT © 2026 Soubhagya Kumar Behera. See [LICENSE](LICENSE).

---

## Documentation

| Document | Contents |
| --- | --- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Approved design (§1–§31) with later implementation updates — pipeline, modules, domain model, security, API design. Note: several sections retain original planned-design wording and are explicitly marked historical/superseded in the document's section-status table — notably §4–§5 (Section stage), §§8–9 (PolicySection), §§10–16 (registration→classification), §§17–20 and §22 (PLANNED labels), §21 (formula corrected in place), §24, §27, §29 and §31; the implemented system extracts leaf-block lines and classifies via concept matching + scoring, as documented in the phase records. |
| [DECISIONS.md](DECISIONS.md) | ADR record (ADR-001…ADR-038; ADR-037 Google Sign-In is superseded by ADR-038 recording its Phase 21-C removal): modular monolith, deterministic core, optional Ollama, claiming/retry/stale recovery, auth, rate limiting, CORS, deployment. The *why* behind every boundary above. |
| [PROJECT_STATUS.md](PROJECT_STATUS.md) | Authoritative current state (top section, 2026-12-24) plus the full phase-by-phase history, verification record, and remaining blockers. Historical “in progress” summaries in the body are superseded by the Current State section. |
| [DEVELOPMENT.md](DEVELOPMENT.md) | Engineering rules, workflow (READ → UNDERSTAND → PLAN → IMPLEMENT → TEST → REPORT → STOP), and build/test/container commands. |
| [docs/design-reference/](docs/design-reference/README.md) | Measured frontend design reference (near-black `#0D0D0D`, purple `#8A05FF`/`#D1B8FF`, green `#37CD8F`, hairline `#272727` borders, editorial grid). Reference only — never imported by the app. |

---

<div align="center">

**Understand what changed. Know what it means.**

SoubhNiyam — privacy-policy change intelligence, deterministically.

[Back to top](#soubhniyam)

</div>
