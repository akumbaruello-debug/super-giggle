# MED-14 — Audit Log Forgery via Admin-Controlled userId / ipAddress / userAgent in Request Body

| Field | Value |
|-------|-------|
| **ID** | MED-14 |
| **Severity** | MEDIUM |
| **Status** | CONFIRMED / EXPLOITABLE |
| **Affected endpoint** | `POST /api/auth/log-login` and `POST /api/auth/log-logout` |
| **Affected files** | [`app/api/auth/log-login/route.ts`](file:///c:/Users/ratus/Desktop/ello/ticketing-system/app/api/auth/log-login/route.ts), [`app/api/auth/log-logout/route.ts`](file:///c:/Users/ratus/Desktop/ello/ticketing-system/app/api/auth/log-logout/route.ts) |
| **PoC test** | [`tests/e2e/specs/med-14-audit-log-forgery.spec.ts`](file:///c:/Users/ratus/Desktop/ello/ticketing-system/tests/e2e/specs/med-14-audit-log-forgery.spec.ts) |

---

## Finding Title

**Audit Log Forgery**: The `/api/auth/log-login` and `/api/auth/log-logout` endpoints accept `userId`, `ipAddress`, and `userAgent` from the request body and write them directly to the immutable `audit_logs` table, allowing an admin to forge audit trail entries for arbitrary users.

---

## Affected Endpoint / Files

- `POST /api/auth/log-login` → [`app/api/auth/log-login/route.ts`](file:///c:/Users/ratus/Desktop/ello/ticketing-system/app/api/auth/log-login/route.ts)
- `POST /api/auth/log-logout` → [`app/api/auth/log-logout/route.ts`](file:///c:/Users/ratus/Desktop/ello/ticketing-system/app/api/auth/log-logout/route.ts)
- **Audit log table**: `audit_logs` in Supabase — defined in [`supabase/migrations/00008_create_audit_logs_table.sql`](file:///c:/Users/ratus/Desktop/ello/ticketing-system/supabase/migrations/00008_create_audit_logs_table.sql)

---

## Root Cause

Both endpoints require an admin session (`getAdminSession()`), but then read `userId`, `ipAddress`, and `userAgent` **directly from the request body** and pass them untouched into the audit log:

```ts
export async function POST(request: NextRequest) {
  try {
    const adminUser = await getAdminSession();  // ← only checks admin session
    if (!adminUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { userId, ipAddress, userAgent } = body;  // ← attacker-controlled

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    await AuditLogService.logUserLoggedIn(userId, ipAddress, userAgent);
    return NextResponse.json({ success: true });
  }
}
```

The audit log insert (`createAuditLog`) uses the service-role `supabase` client and writes:

```ts
await supabase.from('audit_logs').insert({
  action: 'USER_LOGGED_IN',
  target_user_id: userId,       // ← from request body, not from session
  metadata: { ipAddress, userAgent }  // ← from request body, not from request headers
});
```

The `audit_logs` table is **immutable** (no UPDATE/DELETE policies — `USING (false)`) and **RLS-gated** to admins only for SELECT. This means forged entries **cannot be removed** without the service-role key.

### Key gap

The `userId` is not validated to correspond to the admin making the request. The `ipAddress` and `userAgent` are not derived from the actual request headers (`getClientIp` / `getUserAgent` from `lib/auditHelpers.ts` exist but are not used by these endpoints). The helper functions `getClientIp(request)` and `getUserAgent(request)` are imported but **not invoked** — the body values are used directly.

---

## Attack Scenario

1. An admin (or someone who has compromised an admin session) sends a `POST /api/auth/log-login` request.
2. In the body, they specify:
   - `userId`: the profile ID of any user (not just themselves)
   - `ipAddress`: any IP string (e.g., `127.0.0.1`, `10.0.0.99`)
   - `userAgent`: any string (e.g., `Mozilla/5.0 ...`, a browser they want to impersonate)
3. The server writes a `USER_LOGGED_IN` audit entry with the spoofed `userId`, `ipAddress`, and `userAgent` into the immutable `audit_logs` table.
4. If an admin is later accused of unauthorized activity, or if a SOC analyst reviews login events, the forged audit entries create false attribution — e.g., making it appear that a victim user logged in from a specific IP, or that a legitimate user logged in/out at a specific time.

### Privilege boundary

- **Requires admin session** — a normal `USER` is blocked at `getAdminSession()` → 401. This limits the blast radius but does not eliminate the risk.
- Admin-level audit forgery is a **trust-boundary violation**: audit trails are expected to be authoritative. Forged entries can obstruct investigations, create false alibis, or incriminate others.

---

## Exact Request / Response Behavior

### Request (admin forging login for victim user)

```http
POST /api/auth/log-login HTTP/1.1
Content-Type: application/json
Cookie: admin_session=<admin-jwt>

{
  "userId": "<victim-profile-id>",
  "ipAddress": "10.0.0.99",
  "userAgent": "Med-14-Forged-Browser/1.0"
}
```

**Response — 200:**

```json
{"success": true}
```

### Request (normal USER attempts same)

```http
POST /api/auth/log-login HTTP/1.1
Authorization: Bearer <user-jwt>
Content-Type: application/json

{
  "userId": "<victim-profile-id>",
  "ipAddress": "1.2.3.4",
  "userAgent": "forged"
}
```

**Response — 401:**

```json
{"error": "Unauthorized"}
```

---

## PoC / Test Reference

**Test spec:** [`tests/e2e/specs/med-14-audit-log-forgery.spec.ts`](file:///c:/Users/ratus/Desktop/ello/ticketing-system/tests/e2e/specs/med-14-audit-log-forgery.spec.ts)

Two tests under the `MED-14` describe block:

1. **Admin forges login audit entry for victim** — Logs in as admin, POSTs to `/api/auth/log-login` with victim `userId` + spoofed IP/UA. Queries `audit_logs` via service-role client and verifies the forged entry exists with the attacker-controlled `ip_address` and `user_agent`. Cleans up after.

2. **Normal USER is blocked** — Logs in as a normal USER, attempts the same POST. Expects 401.

### Run the PoC

```bash
npm run dev
npx playwright test med-14-audit-log-forgery.spec.ts
```

---

## Impact

- **Audit trail integrity**: Admins can insert arbitrary `USER_LOGGED_IN` / `USER_LOGGED_OUT` events for any user with any IP or user-agent. Since audit logs are immutable (`USING (false)` on UPDATE and DELETE), forged entries **cannot be removed** through normal channels.
- **False attribution**: An admin can frame another user for logging in from an unexpected location, or create a false alibi (fake login/logout timeline).
- **Investigation obstruction**: SOC/IR teams relying on audit logs for incident reconstruction may be misled by forged entries.
- **Compliance risk**: Depending on regulatory regime, forged audit records may constitute a compliance violation.

### Limitation

- Exploitation **requires admin-level access**. A normal authenticated user cannot reach these endpoints.
- The forged entry shows `actor_id: null` in the audit log (since `createAuditLog` does not set `actor_id`), so the entry is not directly attributed to the admin who forged it — which actually **amplifies** the deception risk.

---

## Remediation

### Option A (Preferred): Derive values from the authenticated request

Remove `userId`, `ipAddress`, and `userAgent` from the request body. Instead:

- **`userId`**: Derive from the admin's own session. If the admin is logging an event *on behalf of* a user, that use-case should be a separate, explicitly-auditable action (e.g., `user:audit:impersonate`).
- **`ipAddress`**: Use `getClientIp(request)` from `lib/auditHelpers.ts`.
- **`userAgent`**: Use `getUserAgent(request)` from `lib/auditHelpers.ts`.

```ts
import { getClientIp, getUserAgent } from '@/lib/auditHelpers';

// Remove the body parse for userId / ipAddress / userAgent
// Use the admin's own profile ID:
await AuditLogService.logUserLoggedIn(
  adminUser.id,
  getClientIp(request),      // ← from request, not body
  getUserAgent(request)      // ← from request, not body
);
```

### Option B: If logging on behalf of other users is a legitimate feature

1. Validate that `userId` corresponds to a real profile.
2. Set `actor_id` to the admin who initiated the event (not null), so the audit trail records **who** logged the event.
3. Never accept `ipAddress` or `userAgent` from the request body — always derive from the HTTP request.
4. Add a dedicated audit action like `ADMIN_LOGGED_LOGIN_FOR_USER` that makes the impersonation explicit.

### Additional hardening

- Consider deprecating `/api/auth/log-login` and `/api/auth/log-logout` entirely in favor of trigger-based audit logging (e.g., a Postgres trigger on auth.users or a `before login` hook that records real sessions).
- Review all other audit log insertion paths for similar body-controlled field injection.
