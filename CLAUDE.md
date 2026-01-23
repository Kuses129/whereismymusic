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
```

## Architecture

**Monorepo Structure:**
- `apps/api` - NestJS backend (port 3001)
- `apps/web` - Next.js 14 App Router frontend (port 3000)
- `packages/shared` - Shared TypeScript types (@whereismymusic/shared)

**Key Backend Pattern:**
The `ArtistRepository` (`apps/api/src/dashboard/artist.repository.ts`) abstracts data fetching. Currently calls external APIs (ACUM, IFPI) but designed to be swapped for database access later. Artist ID mappings are hardcoded in this file for now.

**Data Sources:**
- **ACUM** (אקו"ם): Israeli performing rights org - works, creators, royalty pools
- **IFPI**: Recording industry - recordings, albums, performers

**API Endpoints:**
- `GET /api/dashboard` - Full dashboard with stats
- `GET /api/dashboard/works` - Artist's works from ACUM
- `GET /api/dashboard/recordings` - Artist's recordings from IFPI

## Language

The app UI is in Hebrew (RTL). All user-facing text should be in Hebrew.
