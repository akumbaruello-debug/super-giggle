# Architecture Overview

## System Architecture

This is a full-stack web application built with Next.js 16 (App Router), TypeScript, Tailwind CSS 4, and Supabase.

## Technology Stack

| Layer | Technology | Version |
| --- | --- | --- |
| Framework | Next.js | 16.2.12 |
| Language | TypeScript | 5.x |
| UI Library | React | 19.2.4 |
| Styling | Tailwind CSS | 4.x |
| UI Components | Radix UI | Various |
| State Management | TanStack Query | (via @tanstack/react-query) |
| Backend | Supabase | 2.112.0 |
| Database | PostgreSQL | (via Supabase) |
| Auth | Supabase Auth | (built-in) |
| Storage | Supabase Storage | (built-in) |
| Deployment | Vercel | - |
| Package Manager | npm | - |

## Architecture Layers

```
┌─────────────────────────────────────┐
│         Browser (Client)            │
│   - React Components                │
│   - TanStack Query (cache/state)    │
│   - Supabase Client (auth/realtime) │
└─────────────────┬───────────────────┘
                  │
                  │ HTTP/WebSocket
                  │
┌─────────────────▼───────────────────┐
│      Next.js App (Server + SSR)     │
│   - App Router (RSC)                │
│   - API Routes                      │
│   - Server Actions                  │
│   - Middleware (auth check)         │
└─────────────────┬───────────────────┘
                  │
                  │ REST API / SDK
                  │
┌─────────────────▼───────────────────┐
│           Supabase Platform         │
│   ┌─────────────────────────────┐   │
│   │  PostgreSQL (data + RLS)    │   │
│   ├─────────────────────────────┤   │
│   │  Auth (JWT tokens)          │   │
│   ├─────────────────────────────┤   │
│   │  Storage (attachments)      │   │
│   └─────────────────────────────┘   │
└─────────────────────────────────────┘
```

## Folder Structure

```
ticketing-system/
├── app/                          # Next.js App Router
│   ├── (auth)/                   # Auth routes group
│   │   ├── login/
│   │   └── setup/
│   ├── (dashboard)/              # Dashboard routes group
│   │   ├── admin/
│   │   ├── tickets/
│   │   └── users/
│   ├── api/                      # API routes
│   │   ├── auth/
│   │   ├── tickets/
│   │   ├── users/
│   │   └── upload/
│   ├── layout.tsx                # Root layout
│   ├── page.tsx                  # Home page
│   └── globals.css               # Global styles
├── components/                   # React components
│   ├── common/                   # Shared utilities
│   ├── layout/                   # Layout wrappers
│   ├── ui/                       # UI primitives
│   └── [feature].tsx             # Feature components
├── lib/                          # Utilities and services
│   ├── api/                      # API helpers
│   ├── middleware/               # Auth middleware
│   ├── services/                 # Business logic
│   ├── supabase/                 # Supabase clients
│   └── utils.ts                  # Utility functions
├── hooks/                        # Custom React hooks
├── types/                        # TypeScript types
├── public/                       # Static assets
├── supabase/                     # Supabase configuration
│   └── migrations/               # SQL migrations
└── docs/                         # Documentation
```

## Data Flow Patterns

### Server-Side Rendering (SSR)

```
User Request
    ↓
Next.js Server Component
    ↓
Supabase Server Client (with cookies)
    ↓
PostgreSQL (RLS enforced)
    ↓
Rendered HTML sent to browser
```

### Client-Side Interaction

```
User Action (button click)
    ↓
Client Component Handler
    ↓
TanStack Query Mutation
    ↓
API Route (POST /api/tickets)
    ↓
Service Layer (lib/services/)
    ↓
Supabase SDK
    ↓
PostgreSQL (RLS enforced)
    ↓
Response → Query Cache Update → UI Re-render
```

### Authentication Flow

```
Login Form
    ↓
Supabase Auth (signInWithPassword)
    ↓
Session Token (JWT) stored in cookies
    ↓
Middleware validates on each request
    ↓
Route access granted/denied
```

## Key Design Patterns

### Separation of Concerns

- **Presentation**: React components (components/)
- **Business Logic**: Service layer (lib/services/)
- **Data Access**: Supabase clients (lib/supabase/)
- **API Layer**: Next.js API routes (app/api/)
- **Authorization**: RLS policies + middleware

### Service Layer Pattern

All database operations go through service modules:

- `lib/services/ticketService.ts` — ticket CRUD
- `lib/services/userService.ts` — user management
- `lib/services/auditService.ts` — audit logging
- `lib/services/notificationService.ts` — notifications

Benefits:

- Centralized business logic
- Reusable across API routes and server actions
- Easier to test
- Consistent error handling

### Middleware Authorization

`lib/middleware/auth.ts` provides:

- `requireAuth()` — ensures user is authenticated
- `requireAdmin()` — ensures user is admin
- Used in all admin-only API routes

### Row Level Security (RLS)

Database-level access control:

- Users see only their division's tickets
- Admins bypass division restrictions
- Notifications are user-scoped
- Audit logs are admin-only

This means even if API authorization is bypassed, the database itself enforces rules.

## Security Architecture

### Defense in Depth

1. **Client-side**: UI hides unauthorized actions
2. **API routes**: Middleware checks role/permissions
3. **Service layer**: Validates business rules
4. **Database RLS**: Final enforcement layer

### Authentication

- Supabase Auth manages credentials
- JWT tokens stored in HTTP-only cookies
- Session validated on every request
- No passwords in application database

### Authorization

- Role-Based Access Control (RBAC): `ADMIN` vs `USER`
- Division-Based Access Control: users see only their division's data
- RLS policies enforce at database level

### Data Protection

- Environment variables for secrets
- Service role key never exposed to client
- Signed URLs for file access (not public)
- Input validation at API layer
- Parameterized queries (via Supabase SDK)

## State Management

### Server State (TanStack Query)

- API data cached client-side
- Automatic background refetch
- Optimistic updates for mutations
- Used for tickets, users, notifications

### UI State (React useState/Context)

- Form inputs
- Modal open/close
- Notification context (NotificationProvider)

### Auth State (Supabase)

- Session managed by Supabase
- Accessed via `supabase.auth.getUser()`
- Synchronized across tabs

## Performance Considerations

### Server Components (RSC)

- Default to Server Components where possible
- Reduces JavaScript bundle size
- Faster initial page load

### Client Components

- Only when interactivity needed (forms, modals, dropdowns)
- Marked with `'use client'` directive

### Database Indexing

- All foreign keys indexed
- Composite index on `(user_id, is_read, created_at)` for notifications
- Full-text search on ticket title/description (if implemented)

### Caching

- TanStack Query caches API responses
- Next.js caches Server Components
- Supabase Auth caches session

## Deployment Architecture

```
GitHub Repository
    ↓ (git push)
Vercel CI/CD
    ↓ (build & deploy)
Vercel Edge Network (global CDN)
    ↓
Next.js Application (serverless functions)
    ↓
Supabase Cloud (managed Postgres + Auth + Storage)
```

## Scalability

### Horizontal Scaling

- Vercel automatically scales serverless functions
- Supabase scales database connections via pooling

### Database Optimization

- Proper indexing on high-traffic queries
- RLS policies optimized for performance
- Pagination for large result sets

### Future Considerations

- Read replicas for reporting queries
- CDN for static assets
- Redis for session caching (if needed)
- Separate microservices for heavy operations

## Monitoring and Observability

- Vercel Analytics for frontend performance
- Supabase Dashboard for database metrics
- Error tracking via Sentry (recommended)
- Audit logs for security events

## Development Workflow

```
Local Development
    ↓
npm run dev (Next.js dev server)
    ↓
.env.local (local Supabase project or remote)
    ↓
Hot reload on file changes
```

## Testing Strategy

- Unit tests: service layer functions
- Integration tests: API routes
- E2E tests: Playwright (installed)
- Manual QA: critical user flows

## Constraints

- Single database instance (no sharding yet)
- Single admin model (no multi-tenancy)
- File uploads limited to 5MB
- No offline support
- No mobile app (responsive web only)