# Service Status Tracker — Backend API

Multi-tenant SaaS backend API for **Service Status Tracker**, built with **NestJS 12 (ESM)**, **Prisma**, and **MySQL**.

Service Status Tracker bridges repair workshops/service providers (phone repair shops, print shops, tailors, auto garages) and their customers by enabling 1-click order status tracking via unique tracking codes (`SRV-XXX`) and QR codes — without requiring customers to create an account.

- **Developer**: Karim Othman
- **Architecture**: 3-Tier (Angular + Tailwind CSS -> NestJS API -> MySQL)
- **Delivery Plan**: 3 Sprints × 1 Week (US-01 to US-14)

---

## Tech Stack

- **Framework**: NestJS 12 (`@nestjs/core`, `@nestjs/config`, `@nestjs/platform-express`)
- **Language**: TypeScript 6 (ESM `"type": "module"`, `"moduleResolution": "nodenext"`)
- **Database / ORM**: MySQL + Prisma 6 (`prisma/schema.prisma`)
- **Auth & Security**: `@nestjs/jwt`, `@nestjs/passport`, `passport-jwt`, `bcryptjs`, `class-validator`
- **Testing & Quality**: Vitest 4, Supertest, `oxlint`, Prettier
- **Observability**: `@nestjs/observe`

---

## Project Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables in .env
# PORT=3000
# DATABASE_URL="mysql://USER:PASSWORD@localhost:3306/service_status_tracker"
# JWT_SECRET="your-32-byte-minimum-secret"
# JWT_EXPIRES_IN="7d"

# 3. Generate Prisma client (@prisma/client)
npx prisma generate

# 4. Run database migrations
npx prisma migrate dev
```

---

## Running the App

```bash
# Development (watch mode)
npm run start:dev

# Standard start
npm run start

# Production build & run
npm run build
npm run start:prod
```

---

## Testing & Code Quality

```bash
# Unit tests (Vitest)
npm test

# Watch mode
npm run test:watch

# Coverage
npm run test:cov

# End-to-end tests (Vitest + Supertest)
npm run test:e2e

# Type-aware lint
npm run lint

# Format code
npm run format
```

---

## Documentation & Specs

| Document | Purpose |
| :--- | :--- |
| [`docs/architecture.md`](docs/architecture.md) | 3-tier architecture, ER/UML mapping, API routes, sequence flows |
| [`docs/product/overview.md`](docs/product/overview.md) | Product vision, personas, workflow, and 3-sprint roadmap |
| [`docs/product/features.md`](docs/product/features.md) | Functional requirements (`F-01`–`F-12`) & user stories (`US-01`–`US-14`) |
| [`docs/specs/`](docs/specs/_template.md) | Feature specs (`auth-tenant.md`, `tickets-tracking.md`, `public-tracking-whatsapp.md`, `saas-plans-quotas.md`) |
| [`.agents/rules/`](.agents/rules/architecture.md) | Architecture, state/transaction, and testing rules |
| [`docs/ai/`](docs/ai/ecosystem.md) | AI workflow, MCP setup, installed NestJS skills, and tool setup |
| [`docs/prompts/`](docs/prompts/01-bootstrap.md) | Reusable prompts for bootstrapping, spec writing, implementation, and review |

---

## Observability (NestJS Observe)

This project is pre-instrumented with `@nestjs/observe` in `src/app.module.ts` and `src/main.ts`. To connect telemetry in development, run:

```bash
npx @nestjs/observe link
```

Approve the code at [observe.nestjs.com/link](https://observe.nestjs.com/link) to write `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` into `.env`.
