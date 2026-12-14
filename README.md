# Patient records

React, Express and Postgres app for providers to manage their patients. Use fake data only.

## Setup

Requires Node 22+ and Docker.

```bash
cp .env.example .env
docker compose up -d
npm install
npm run dev
```

Open http://localhost:5173. The page reports whether the server and database are connected.

## Checks

```bash
npm run typecheck
npm run lint
```
