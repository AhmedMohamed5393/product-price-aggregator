# product-price-aggregator
It is a backend service for aggregating product prices from various sources.
Implemented using Node.js, Nest.js, PostgreSQL and Prisma ORM.

# Build and run the project in development mode
To build and run the application use
docker-compose up -d --build

# To run all tests use
npm run test

# Prisma commands
npm run prisma:generate
npm run prisma:migrate:dev -- --name init
npm run prisma:studio

# To open swagger documentation use
http://localhost:3000/api

# Features

# Prerequisites
1. Docker & Docker Compose installed
2. Node.js >= 18.x (if running locally without Docker)
3. Redis & PostgreSQL running (handled automatically by Docker Compose)
