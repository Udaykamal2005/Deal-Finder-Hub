# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Contains a full-stack Coupon Sharing & Discovery Platform with Product Price Comparison.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + Tailwind CSS
- **Auth**: JWT (stored in localStorage, injected via setAuthTokenGetter)

## Application: Coupon Sharing & Discovery Platform (DealHunt)

### Frontend (artifacts/coupon-app)
- **URL**: / (root)
- **Pages**: /login, /register, /dashboard, /discover, /add-coupon, /coupon/:id, /deals, /leaderboard
- **Auth**: JWT stored in localStorage, set via setAuthTokenGetter from @workspace/api-client-react

### Backend (artifacts/api-server)
- **URL**: /api
- **Routes**:
  - /api/auth/register — POST register
  - /api/auth/login — POST login
  - /api/auth/logout — POST logout
  - /api/auth/me — GET current user
  - /api/coupons — GET (with search/filter) / POST create
  - /api/coupons/:id — GET / PUT / DELETE
  - /api/coupons/:id/save — POST (toggle save)
  - /api/coupons/:id/use — POST (mark used, increment count)
  - /api/coupons/my/uploaded — GET my uploaded coupons
  - /api/coupons/my/saved — GET my saved coupons
  - /api/products/search?query=... — GET price comparison
  - /api/users/dashboard — GET dashboard stats
  - /api/users/leaderboard — GET top users
  - /api/users/profile — PUT update profile

### Database Schema
- **users**: id, name, email, password, points, badges[], createdAt
- **coupons**: id, brand, code, description, expiryDate, noExpiry, isExpired, source, usageCount, uploadedBy, createdAt
- **saved_coupons**: id, userId, couponId, createdAt
- **coupon_usage**: id, userId, couponId, createdAt

### Rewards System
- Uploading a coupon: +10 points
- Badges: "First Share" (1 upload), "Deal Hunter" (5 uploads), "Coupon King" (10 uploads), "Master Saver" (25 uploads)

### Product Comparison
- In-memory cached mock results (15 min TTL)
- Platforms: Amazon, Flipkart, Reliance Digital, Croma
- Smart price estimation from keywords
- "Best Deal" badge on cheapest in-stock item

### Demo Accounts
- priya@demo.com / password123 (250 points, Deal Hunter)
- arjun@demo.com / password123 (180 points, First Share)
- sneha@demo.com / password123 (420 points, Coupon King)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
