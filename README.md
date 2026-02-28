# Product Price Aggregator (NestJS + Prisma)

Minimal MVP for a technical assignment: aggregate digital product price/availability from simulated providers, normalize and store with Prisma/PostgreSQL, and expose query APIs.

## Overview

This service provides:

- 3 simulated external providers with different payload structures.
- Periodic concurrent data aggregation with retry handling.
- Data normalization into a unified `Product` model.
- PostgreSQL persistence with Prisma upsert strategy.
- Price/availability change history tracking.
- Stale data marking when product updates are old.
- REST APIs for products, details, and recent changes.
- Swagger docs at `/api`.
- Optional SSE stream and simple HTML stream page.

## Tech stack

- NestJS (TypeScript)
- Prisma ORM
- PostgreSQL
- Jest
- Docker / Docker Compose

## Project structure (key parts)

- `src/modules/providers`: simulated external APIs
- `src/modules/products`: aggregation scheduler + product endpoints
- `prisma/schema.prisma`: data model
- `prisma/migrations/20260227110000_product_aggregation_mvp`: migration files

## Data model

### `Product`

- Provider + external ID unique key (`provider`, `externalId`)
- Current normalized product data (name, description, price, currency, availability)
- Provider update timestamp (`providerUpdated`)
- Sync timestamp (`lastSyncedAt`)
- Stale flag (`isStale`)

### `ProductHistory`

- One row per detected price/availability change
- Stores changed `price`, `availability`, and timestamps

## Setup

### Prerequisites

1. Docker & Docker Compose
2. Node.js 20+ (if running outside Docker)

### Environment

Copy env file:

```bash
cp .env.example .env
```

Important variables:

- `DATABASE_URL`
- `PORT`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `AUTH_EMAIL`
- `AUTH_PASSWORD` (used when `AUTH_PASSWORD_HASH` is not set)
- `AUTH_PASSWORD_HASH` (optional, preferred for non-plain credentials)
- `FETCH_INTERVAL_MS` (default scheduler interval)
- `STALE_AFTER_SECONDS` (stale threshold)
- `PROVIDER_A_URL`, `PROVIDER_B_URL`, `PROVIDER_C_URL` (optional overrides)
- `AGGREGATOR_BASE_URL` (default `http://localhost:3000`)

## Run with Docker (recommended)

```bash
docker-compose up -d --build
```

## Run locally

```bash
npm install
npm run prisma:generate
npm run prisma:migrate:dev -- --name product_aggregation_mvp
npm run start:dev
```

## Prisma commands

```bash
npm run prisma:generate
npm run prisma:migrate:dev -- --name product_aggregation_mvp
npm run prisma:migrate:deploy
npm run prisma:studio
```

## API documentation (Swagger)

- `http://localhost:3000/api`

## API endpoints

### Simulated providers

- `GET /external/provider-a/products`
- `GET /external/provider-b/products`
- `GET /external/provider-c/products`

These payloads intentionally differ to demonstrate normalization.

### Aggregated products

All `/products` endpoints require a Bearer JWT token.

- `GET /products`
	- Query params:
		- `page`, `limit`
		- `name`
		- `minPrice`, `maxPrice`
		- `availability`
		- `provider`

- `GET /products/:id`
	- Returns product details + price history

- `GET /products/changes?fromMinutes=60`
	- Returns products changed in a time window

### Optional realtime (SSE)

- `GET /products/stream`
- `GET /products/stream/view` (unstyled HTML monitor)

### Authentication

- `POST /auth/login`
	- Body:
		- `email`
		- `password`
	- Returns JWT access token

- `GET /auth/me`
	- Requires Bearer token
	- Returns decoded authenticated user payload

### Authorization quickstart

1. Open Swagger at `http://localhost:3000/api`
2. Call `POST /auth/login` with:

```json
{
	"email": "admin@example.com",
	"password": "admin123"
}
```

3. Copy `accessToken` from the response.
4. Click **Authorize** in Swagger and paste:

```text
Bearer <accessToken>
```

5. Call any protected endpoint (for example `GET /products`).

Curl example:

```bash
TOKEN=$(curl -s -X POST http://localhost:3000/auth/login \
	-H 'Content-Type: application/json' \
	-d '{"email":"admin@example.com","password":"admin123"}' | jq -r '.data.accessToken')

curl -H "Authorization: Bearer $TOKEN" http://localhost:3000/products
```

## Testing

```bash
npm run test
```

## Concurrency and resilience decisions

- Uses periodic scheduler in `ProductsService` (`setInterval` + immediate first sync)
- Fetches providers concurrently via `Promise.allSettled`
- Retries provider calls with small backoff (`fetchWithRetry`)
- Logs provider failures and continues processing others

## Trade-offs (MVP)

- In-process scheduler (not distributed/leader-elected)
- Provider simulation is in-memory (resets on restart)
- Basic retry logic and logging (no advanced circuit-breaker)
- SSE is simple and minimal by design

## Submission checklist mapping

- ✅ NestJS + Prisma + PostgreSQL
- ✅ 3 simulated providers (minimum requirement of 2 met)
- ✅ Concurrent aggregation + retries
- ✅ Normalization + upsert storage
- ✅ Data freshness (`isStale` flag)
- ✅ Required product endpoints
- ✅ Price history tracking
- ✅ Swagger docs
- ✅ Dockerfile + docker-compose
