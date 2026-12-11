# KABADDI PRO — League Management & Live Broadcast Scoring Platform

**ONE LEAGUE. EVERY RAID. EVERY POINT.**

A commercial-grade Kabaddi League Management System built with React, TypeScript, Vite, Tailwind CSS, Lucide Icons, Recharts, and React Router.

## Project Structure

- `src/types/kabaddi.ts` — Strongly typed domain models (`Team`, `Player`, `Match`, `MatchEvent`, `Season`, `LeagueSettings`)
- `src/services/kabaddiRepository.ts` — Persistence abstraction (`IKabaddiRepository`) decoupled from UI components
- `src/data/seedData.ts` — Realistic multi-season Kabaddi league demonstration dataset
- `src/context/LeagueContext.tsx` — Centralized state management, live match clock, scoring engine, and standings updates
- `src/components/` — Reusable UI primitives (`Layout`, `TeamCrest`, `Modal`, `ConfirmDialog`, `ToastContainer`, `EmptyState`, `SkeletonLoader`)
- `src/pages/` — Complete platform views (`OverviewPage`, `TeamsPage`, `TeamDetailPage`, `PlayersPage`, `PlayerDetailPage`, `MatchCentrePage`, `FixturesPage`, `StandingsPage`, `AnalyticsPage`, `MatchHistoryPage`, `SettingsPage`)

## Local Development Setup

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Java + JDBC + MySQL Integration Guide

All storage calls are routed through `IKabaddiRepository` in `src/services/kabaddiRepository.ts`. The prototype uses browser `localStorage` for persistence across page refreshes. To connect a Java + JDBC + MySQL backend:

1. Expose REST endpoints from your Java backend for `/teams`, `/players`, `/matches`, `/events`, and `/settings`.
2. Implement an `HttpJdbcKabaddiRepository` class conforming to `IKabaddiRepository`.
3. Swap the exported `kabaddiRepository` instance in `src/services/kabaddiRepository.ts` without modifying UI components.
