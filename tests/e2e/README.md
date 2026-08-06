# E2E Test Suite

Production-ready Playwright E2E tests for the Ticketing System.

## Prerequisites

- Node.js 18+
- npm
- Supabase project with service role key
- Application running at `http://localhost:3000`

## Setup

1. Copy `.env.example` to `.env`:
```bash
cp .env.example .env.local
```

2. Fill in your Supabase credentials:
   - `NEXT_PUBLIC_SUPABASE_URL` — your Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — anon/public key
   - `SUPABASE_SERVICE_ROLE_KEY` — service role key (for test data cleanup)
   - `PLAYWRIGHT_BASE_URL` — base URL (defaults to `http://localhost:3000`)

3. Install dependencies (if not already done):
```bash
npm install -D @playwright/test
npx playwright install chromium
```

4. Ensure the dev server is running:
```bash
npm run dev
```

## Running Tests

### Run all tests
```bash
npx playwright test
```

### Run a specific spec file
```bash
npx playwright test 01-authentication.spec.ts
```

### Run with UI mode
```bash
npx playwright test --ui
```

### Run in CI mode (headless, with retries)
```bash
CI=true npx playwright test
```

### View HTML report
```bash
npx playwright show-report
```

### Run with trace viewer (for debugging failures)
```bash
npx playwright show-trace tests/e2e/test-results/.../trace.zip
```

## Test Structure

```
tests/e2e/
├── 01-authentication.spec.ts       # Login, logout, session persistence
├── 02-admin-users-crud.spec.ts     # User list, search, filters, pagination
├── 03-admin-user-actions.spec.ts  # Ban, unban, role changes, more
├── 04-general-tests.spec.ts        # Protected routes, responsive layout
├── fixtures/
│   └── test-users.ts               # Test user personas
├── helpers/
│   └── database.helper.ts          # DB setup/cleanup utilities
└── page-objects/
    ├── login.page.ts
    ├── dashboard.page.ts
    ├── admin-users.page.ts
    └── admin-users-edit.page.ts
```

## Test Categories & Coverage

| Spec File | Tests | Category |
|-----------|-------|----------|
| 01-authentication.spec.ts | 12 | Authentication |
| 02-admin-users-crud.spec.ts | 18 | Admin User Management (CRUD) |
| 03-admin-user-actions.spec.ts | 10 | Admin User Actions |
| 04-general-tests.spec.ts | 21 | General (Protected routes + Responsive) |

## Test Design Principles

- **Independent tests**: Each test sets up its own data and cleans up afterward
- **Stable selectors**: Uses `data-testid`, text selectors, and role-based selectors
- **No flaky tests**: `workers: 1`, serial execution for shared-resource tests
- **Page objects**: Encapsulate UI interactions for maintainability
- **Database helper**: Uses Supabase service role for reliable test data setup and teardown

## Environment

Tests run against `http://localhost:3000` by default. Set `PLAYWRIGHT_BASE_URL` to override.
