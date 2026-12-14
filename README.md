# Patient records

A web app for healthcare providers to manage their patients. Each provider sees only their own.

**Use fake data only.** This project is not HIPAA compliant.

## Stack

TypeScript, React, Express, Drizzle and PostgreSQL, with Zod validation shared between client and server.

## Setup

Requires Node 22+ and Docker Desktop (running).

```bash
cp .env.example .env
docker compose up -d
npm install
npm run db:migrate -w server
npm run db:seed -w server
npm run dev
```

The app runs at http://localhost:5173 and the API at http://localhost:3001.

## Demo data

```bash
npm run db:seed -w server
```

This creates two providers with 30 fake patients each. Running it again resets those two accounts and their patients.

| Email | Password |
|---|---|
| provider.a@example.com | demo-password-123 |
| provider.b@example.com | demo-password-123 |

## Browse the database

```bash
npm run db:studio -w server
```

Open the link it prints (usually https://local.drizzle.studio). Press Ctrl+C to stop. If Safari won't connect, try Chrome.

## Changing the schema

Edit `server/src/db/schema.ts`, then:

```bash
npm run db:generate -w server
npm run db:migrate -w server
```

Commit the generated files in `server/drizzle/`.

## Tests and checks

```bash
npm test -w client
npm test -w server
npm run typecheck
npm run lint
```

Client tests run in jsdom and don't need Docker. Server integration tests need Docker Desktop running; they use a separate `patient_app_test` database and leave demo data alone. `npm test` is also available as a shortcut for the server tests.

## API

All patient routes require login.

| Endpoint | Purpose |
|---|---|
| `POST /api/auth/login` | Log in |
| `POST /api/auth/logout` | Log out |
| `GET /api/auth/me` | Current provider |
| `GET /api/patients` | List, with `search`, `status`, `sort`, `order`, `page`, `pageSize` |
| `POST /api/patients` | Add a patient |
| `GET /api/patients/:id` | View a patient |
| `PATCH /api/patients/:id` | Edit a patient |

## Decisions

- **REST over GraphQL:** one main resource and one client. I'd reconsider with more related data or clients.
- **Sessions over JWTs:** logout and revocation take effect immediately.
- **Page numbers over cursor pagination:** each provider currently has a small patient list, so page-number pagination is simple and supports direct navigation to numbered pages. I'd reconsider cursor pagination if lists grow large, later pages become slow, or inserts during browsing cause confusing repeats or skips. A cursor should include the selected sort value and patient ID as a stable tie-breaker.
- **Access control on the server:** every patient query is scoped to the logged-in provider. Another provider's patient returns 404.
- **No delete:** the `churned` status covers patients who leave.

## Limitations and next steps

- No signup, password reset or multi-factor authentication
- Each patient belongs to one provider; care teams would need a join table
- No audit logging
- Login rate limiting is held in memory, so it isn't shared between servers

## Troubleshooting

If you see missing tables or authentication errors, another Postgres may be using port 5432. Change the port in `docker-compose.yml` (for example to `127.0.0.1:5433:5432`) and in `DATABASE_URL`.
