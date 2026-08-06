# Contributing

## Getting Started

### Prerequisites

- Node.js 18+
- npm or bun
- Git
- Supabase CLI (optional, for local development)

### Setup

1. **Fork and clone**

```bash
git clone https://github.com/<your-username>/ticketing-system.git
cd ticketing-system
```

2. **Install dependencies**

```bash
npm install
```

3. **Environment variables**

Copy `.env` to `.env.local` and fill in your Supabase credentials:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

For local development, set up Supabase locally:

```bash
supabase init
supabase start
```

4. **Run database migrations**

Apply migrations from `supabase/migrations/` to your database.

5. **Start development server**

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Project Conventions

### Naming Conventions

| Type | Style | Example |
| --- | --- | --- |
| Files | kebab-case | `create-ticket-dialog.tsx` |
| Components | PascalCase | `TicketCard` |
| Variables/Functions | camelCase | `fetchTickets`, `updateStatus` |
| Database | snake_case | `created_at`, `division_id` |
| Constants | UPPER_SNAKE_CASE | `ADMIN_ROLE` |

### Code Style

- TypeScript with strict mode enabled
- ESLint + Prettier configured
- No comments unless explicitly requested
- One component per file
- Use functional components with hooks

### Component Structure

```tsx
'use client'

interface Props {
  prop1: string
  prop2?: number
}

export default function ComponentName({ prop1, prop2 = 0 }: Props) {
  return (
    <div>
      {/* Component content */}
    </div>
  )
}
```

## Directory Guidelines

### Components

- Reusable components go in `components/ui/`
- Feature-specific components go in `components/`
- Shared utilities in `components/common/`
- Layout wrappers in `components/layout/`

### API Routes

- Group related routes in subdirectories
- Use HTTP method as file name: `route.ts`
- Keep logic in service layer (lib/services/)

### Services

Each service handles a domain:

- `ticketService.ts` — ticket CRUD and business logic
- `userService.ts` — user management
- `auditService.ts` — audit logging
- `notificationService.ts` — notification generation

### Supabase

- Client configuration in `lib/supabase/`
- Browser client for client components
- Server client for API routes and server components
- Migrations in `supabase/migrations/`

## Pull Request Process

### Before Submitting

1. Run linter:

```bash
npm run lint
```

2. Run build:

```bash
npm run build
```

3. Test changes manually

4. Update documentation if needed

### PR Template

Title (under 70 chars):

```
feat: add create ticket form
```

Description:

```markdown
- Summary of changes
- How to test
- Related issues
```

### Review Criteria

- Code follows project conventions
- Type-safe TypeScript
- No console errors or warnings
- RLS and authorization enforced
- Documentation updated if needed

## Documentation Updates

Update docs in `docs/` when:

- Adding new API endpoints
- Changing database schema
- Modifying component props or behavior
- Updating environment variables

## Environment Variables

### Public (Prefix: NEXT_PUBLIC)

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### Server-Only

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_SECRET_KEY`
- `SUPABASE_JWKS_URL`

Never expose server-only variables to the client.

## Database Changes

1. Create migration file in `supabase/migrations/`
2. Use descriptive name: `YYYYMMDD_description.sql`
3. Apply locally first
4. Test RLS policies
5. Update DATABASE.md if schema changes

## Security Practices

- Never commit secrets or keys
- Validate all user input
- Check authorization in service layer
- RLS is last line of defense
- Use Supabase SDK (not raw SQL)

## Testing

```bash
# Run linter
npm run lint

# Build
npm run build

# Test (if configured)
npm test

# E2E test
npx playwright test
```

## Getting Help

- Check existing documentation in `docs/`
- Review similar components or services
- Consult Supabase documentation for platform-specific issues

## Code Review Checklist

- [ ] Linter passes
- [ ] Build succeeds
- [ ] No runtime errors
- [ ] RLS policies correct
- [ ] Authorization enforced
- [ ] Type-safe
- [ ] No console errors
- [ ] Documentation updated
- [ ] Migration added if DB changed
- [ ] Manual test passed

## Deployment Checklist

- [ ] Environment variables set in Vercel
- [ ] Database migrations applied
- [ ] Supabase storage bucket configured
- [ ] RLS policies reviewed
- [ ] Build succeeds
- [ ] Deployed to staging first
- [ ] Staging tests passed
- [ ] Production deployment scheduled