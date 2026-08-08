# MED-12 — Notification Existence Oracle via Service-Role RLS Bypass

| Field | Value |
|-------|-------|
| **ID** | MED-12 |
| **Severity** | MEDIUM |
| **Status** | CONFIRMED / EXPLOITABLE |
| **Affected endpoint** | `PATCH /api/notifications/[id]` and `DELETE /api/notifications/[id]` |
| **Affected file** | [`app/api/notifications/[id]/route.ts`](file:///c:/Users/ratus/Desktop/ello/ticketing-system/app/api/notifications/%5Bid%5D/route.ts) |
| **PoC test** | [`tests/e2e/specs/high-12-notification-idor.spec.ts`](file:///c:/Users/ratus/Desktop/ello/ticketing-system/tests/e2e/specs/high-12-notification-idor.spec.ts) |
| **Root cause** | Service-role Supabase client used for notification lookup bypasses RLS; app-layer ownership check is the only barrier, producing distinguishable 403 vs 404 responses. |

---

## Finding Title

**Notification Existence Oracle**: Service-role `SELECT` on `PATCH/DELETE /api/notifications/[id]` bypasses Row-Level Security, leaking notification existence to authenticated normal users via distinguishable HTTP status codes.

---

## Affected Endpoint / File

- **Endpoints:**
  - `PATCH /api/notifications/[id]`
  - `DELETE /api/notifications/[id]`
- **Route handler:** [`app/api/notifications/[id]/route.ts`](file:///c:/Users/ratus/Desktop/ello/ticketing-system/app/api/notifications/%5Bid%5D/route.ts)
- **Supabase client in use:** `supabase` (alias for `supabaseServerClient`) — a **service-role** client configured in [`lib/supabase/server.ts`](file:///c:/Users/ratus/Desktop/ello/ticketing-system/lib/supabase/server.ts)

The service-role client is created as:

```ts
export const supabaseServerClient = createClient(supabaseUrl, supabaseSecretKey);
export const supabase = supabaseServerClient;
```

This client uses the Supabase **secret key**, which bypasses all Row-Level Security (RLS) policies.

---

## Root Cause

Both `PATCH` and `DELETE` handlers perform an initial lookup using the service-role client:

```ts
const { data: notification, error: fetchError } = await supabase
  .from('notifications')
  .select('user_id')
  .eq('id', id)
  .single();
```

Because `supabase` is a service-role client, **RLS is bypassed** on this lookup query. The server can therefore see any notification row in the table, regardless of who owns it.

The endpoint then performs an **application-layer ownership check**:

```ts
if (notification.user_id !== user.id && user.role !== 'ADMIN') {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
}
```

This ownership check **successfully prevents cross-user modification** — if the notification belongs to another user, the write never happens. It is **not** a cross-user write IDOR:

- ✅ Attacker cannot modify another user's notification.
- ✅ Attacker cannot delete another user's notification.
- ✅ Notification contents, `user_id`, ticket data, and other fields are **not** returned to the attacker on a failed ownership check.

However, because the service-role `SELECT` can see notifications that the requesting user could **not** access through RLS, the endpoint creates an **existence oracle**:

| Condition | HTTP Response |
|-----------|---------------|
| Notification exists, owned by **another user** | `403 Unauthorized` |
| Notification does **not exist** (any UUID) | `404 Not Found` |
| Notification exists, owned by **the requester** | `200 OK` |

The difference between `403` and `404` is observable by any authenticated normal user. The `403` proves the service-role lookup **found a row** — one the attacker could not have found through their own RLS-enforced session. A pure-RLS path would have returned `404` for the victim's notification (since the attacker's RLS context cannot see it).

---

## Attack Scenario

1. An authenticated normal user (attacker) obtains or guesses notification UUIDs. UUIDs are 36-character strings; brute-force space is 122 bits — infeasible — but UUIDs may be leaked via prior audit events, UI flows, or other channels.
2. The attacker sends `PATCH /api/notifications/[id]` (or `DELETE`) with a guessed/existing UUID and an arbitrary body.
3. **If the UUID belongs to a notification owned by another user**, the service-role `SELECT` locates the row, the ownership check triggers, and the API returns `403`.
4. **If the UUID does not exist**, the `SELECT` returns no row and the API returns `404`.
5. By iterating through candidate UUIDs, the attacker distinguishes existing victim-owned notification IDs from nonexistent ones, enabling recipient enumeration and confirming which notification UUIDs are valid in the system.

This is a **write-time existence oracle**: no data is returned beyond the status code, but the status code itself leaks the existence/non-existence of records the attacker has no legitimate right to reference.

---

## Exact Request / Response Behavior

### Request (PATCH — non-existent UUID)

```http
PATCH /api/notifications/12345678-1234-1234-1234-123456789012 HTTP/1.1
Authorization: Bearer <user-jwt>
Content-Type: application/json

{"is_read": true}
```

**Response — 404:**

```json
{"error": "Notification not found"}
```

### Request (PATCH — victim-owned UUID)

```http
PATCH /api/notifications/<victim-notification-uuid> HTTP/1.1
Authorization: Bearer <attacker-jwt>
Content-Type: application/json

{"is_read": false}
```

**Response — 403:**

```json
{"error": "Unauthorized"}
```

### Request (PATCH — own notification)

**Response — 200:**

```json
{"notification": {"id": "...", "user_id": "...", "is_read": true, ...}}
```

### Request (DELETE — victim-owned UUID)

```http
DELETE /api/notifications/<victim-notification-uuid> HTTP/1.1
Authorization: Bearer <attacker-jwt>
```

**Response — 403:**

```json
{"error": "Unauthorized"}
```

### Request (DELETE — non-existent UUID)

```http
DELETE /api/notifications/12345678-1234-1234-1234-123456789012 HTTP/1.1
Authorization: Bearer <attacker-jwt>
```

**Response — 404:**

```json
{"error": "Notification not found"}
```

---

## PoC / Test Reference

**Test spec:** [`tests/e2e/specs/high-12-notification-idor.spec.ts`](file:///c:/Users/ratus/Desktop/ello/ticketing-system/tests/e2e/specs/high-12-notification-idor.spec.ts)

The spec contains two tests under the `MED-12` describe block:

1. **Primary test** — `regular USER can confirm existence of a victim-owned notification via PATCH /api/notifications/[id] (service-role bypasses RLS; 403 vs 404 oracle)`
   - Creates a victim-owned notification via the service-role client.
   - Proves RLS blocks direct anon-client access to the victim notification (returns error, null data).
   - Logs in the attacker as a normal USER.
   - PATCHes the victim notification UUID → **403** (proves service-role `SELECT` bypassed RLS and found the row).
   - DELETEs the victim notification UUID → **403**.
   - Asserts the victim's `message` content is **not** leaked in the 403 body.

2. **Secondary test** — `regular USER can probe arbitrary notification UUIDs: existing victim-owned -> 403, non-existent -> 404`
   - Probing a non-existent random UUID → **404**.
   - Creating an attacker-owned notification → **200** on its own PATCH.
   - Confirms the full oracle matrix: owned→200, victim→403, nonexistent→404.

### Run the PoC

```bash
# Ensure dev server is running
npm run dev

# Run the MED-12 spec
npx playwright test high-12-notification-idor.spec.ts
```

---

## Impact

- **Information disclosure (existence oracle / recipient enumeration):** An authenticated normal user can confirm whether arbitrary notification UUIDs exist and belong to other users, simply by observing `403` vs `404`.
- **No direct data exposure:** Notification contents, `user_id` values, ticket data, and message text are **not** returned to the attacker on the 403 path. The leak is strictly the existence of the record.
- **Not a cross-user write IDOR:** The ownership check prevents modification/deletion of other users' notifications. This finding does **not** claim write access bypass.
- **UUID enumeration basis:** If notification UUIDs become discoverable through other channels (logs, prior responses, error messages), this oracle amplifies the impact by enabling confirmation of which UUIDs are valid.

---

## Remediation

### Option A (Preferred): Replace service-role read with user-scoped client

Replace the service-role `supabase` client with a user-scoped Supabase client for the notification lookup, so that **RLS enforces record existence** before the application-layer check runs. Use the existing `createUserScopedClient` helper already defined in [`lib/supabase/server.ts`](file:///c:/Users/ratus/Desktop/ello/ticketing-system/lib/supabase/server.ts):

```ts
import { createUserScopedClient } from '@/lib/supabase/server';

const client = await createUserScopedClient(request);

const { data: notification, error: fetchError } = await client
  .from('notifications')
  .select('user_id')
  .eq('id', id)
  .single();
```

With RLS in place, a user requesting a notification they do not own receives `404` from the `SELECT` itself — the same response as a nonexistent UUID. The service-role bypass is eliminated and the oracle collapses.

### Option B: Fold ownership into the query (if service-role access is genuinely required)

If the service-role client is required for other reasons (e.g., background jobs, no JWT), enforce ownership in the **database query predicate** so the server never reads rows the user cannot own, and return a uniform response on failure:

```ts
const { data: notification, error: fetchError } = await supabase
  .from('notifications')
  .select('user_id')
  .eq('id', id)
  .eq('user_id', user.id)           // ownership predicate in the query
  .single();

if (fetchError || !notification) {
  // Uniform response: same status, same message for "not yours" and "doesn't exist"
  return NextResponse.json({ error: 'Notification not found' }, { status: 404 });
}
```

This avoids the `403` vs `404` differential entirely: unauthorized and nonexistent both return `404`.

### Additional hardening

- Add or review RLS policies on the `notifications` table so that `SELECT` is restricted to `user_id = auth.uid()` or `role() = 'admin'`.
- Audit all routes using the service-role `supabase` client for similar `SELECT` + ownership-check patterns.
- Consider returning generic `404` for all unauthorized/ownership-failed notification access to eliminate distinguishable error semantics.

---

## Verification Result

**PoC executed successfully.** The test spec [`high-12-notification-idor.spec.ts`](file:///c:/Users/ratus/Desktop/ello/ticketing-system/tests/e2e/specs/high-12-notification-idor.spec.ts) confirms:

| Test case | Request | Expected | Verified |
|-----------|---------|----------|----------|
| Self role escalation via `PATCH /api/users/[id]` | `{role: 'ADMIN'}` | `403` | ✅ 403, DB role unchanged |
| PATCH another user's notification | Victim UUID | `403` | ✅ 403 |
| DELETE another user's notification | Victim UUID | `403` | ✅ 403 |
| Probe existing victim notification (PATCH) | Victim UUID | `403` | ✅ 403 |
| Probe existing victim notification (DELETE) | Victim UUID | `403` | ✅ 403 |
| Probe non-existent notification UUID (PATCH) | Random UUID | `404` | ✅ 404 |
| Access own notification (PATCH) | Own UUID | `200` | ✅ 200 |
| Direct RLS-protected anon-client read of victim notification | Anon client SELECT | Error (blocked) | ✅ RLS blocks read |
| Service-role lookup vs. RLS differential | Same UUID via both | 403 (service) vs error (RLS) | ✅ Confirms bypass |
| Victim notification content not leaked | Inspect 403 body | No `message` field | ✅ Content not exposed |

### Non-findings from this audit pass

The following were checked and are **not** vulnerabilities — do **not** create duplicate findings:

- `HIGH-8` — already covered (storage bypass)
- `HIGH-9` — already covered (user profile IDOR)
- `HIGH-10` — already covered (division escalation)
- `HIGH-11` — already covered (self-status mutation)
- Self-role escalation via `PATCH /api/users/[id]` — blocked with `403`
- Cross-user notification `PATCH` — blocked with `403`
- Cross-user notification `DELETE` — blocked with `403`
- Cross-user ticket `PATCH` — authorization check blocks it
- `/api/users/[id]/role` — admin permission-gated
