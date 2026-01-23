# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

WhereIsMyMusic is a personal dashboard for Israeli music artists to view their works and royalties aggregated from ACUM and IFPI. This is **not** a public search tool—it's a personal data platform where registered artists see their own creations.

## Commands

```bash
pnpm install          # Install all dependencies
pnpm dev              # Run both frontend (3000) and backend (3001)
pnpm dev:api          # Run only API
pnpm dev:web          # Run only frontend
pnpm build            # Build all packages (builds shared first)
pnpm lint             # Lint all packages
```

**Database (requires Docker):**
```bash
docker-compose up -d                      # Start PostgreSQL
pnpm --filter api prisma:generate         # Generate Prisma client
pnpm --filter api prisma:migrate          # Run migrations
pnpm --filter api prisma:studio           # Open Prisma Studio GUI
```

## Architecture

**Monorepo Structure:**
- `apps/api` - NestJS backend (port 3001)
- `apps/web` - Next.js 14 App Router frontend (port 3000)
- `packages/shared` - Shared TypeScript types (@whereismymusic/shared)

**Key Backend Patterns:**

The `ArtistRepository` (`apps/api/src/dashboard/artist.repository.ts`) abstracts data fetching. Currently calls external APIs (ACUM, IFPI) but designed to be swapped for database access later. Artist ID mappings are hardcoded in this file for now.

Authentication uses JWT with access tokens (15m) and refresh tokens (7d). Protected routes use `JwtAuthGuard` and the `@CurrentUser()` decorator extracts the user from JWT.

**Data Sources:**
- **ACUM** (אקו"ם): Israeli performing rights org - works, creators, royalty pools. API client in `apps/api/src/clients/acum.client.ts`
- **IFPI**: Recording industry - recordings, albums, performers. Scraped via Cheerio in `apps/api/src/clients/ifpi.client.ts`

**API Endpoints (all require JWT auth):**
- `GET /api/dashboard` - Full dashboard with stats
- `GET /api/dashboard/works` - Artist's works from ACUM
- `GET /api/dashboard/recordings` - Artist's recordings from IFPI
- `POST /api/auth/*` - Registration, login, logout, email verification
- `POST /api/onboarding/*` - Profile setup, ACUM/IFPI linking

**Frontend Structure:**
- `app/(auth)/` - Auth routes (login, signup, verify-email)
- `app/dashboard/` - Main dashboard (protected, requires completed onboarding)
- `app/onboarding/` - Multi-step wizard: profile → ACUM linking → IFPI variants
- `components/ui/` - Shadcn-style primitives
- `lib/auth-context.tsx` - Auth state management via React context
- `lib/api.ts` - All API calls with credentials

## Language

The app UI is in Hebrew (RTL). All user-facing text should be in Hebrew.
