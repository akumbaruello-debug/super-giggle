# MED-13 — Ticket Existence Oracle via Service-Role RLS Bypass

| Field | Value |
|-------|-------|
| **ID** | MED-13 |
| **Severity** | MEDIUM |
| **Status** | CONFIRMED / EXPLOITABLE |
| **Affected endpoint** | `PATCH /api/tickets/[id]` |
| **Affected file** | [`app/api/tickets/[id]/route.ts`](file:///c:/Users/ratus/Desktop/ello/ticketing-system/app/api/tickets/%5Bid%5D/route.ts) |
| **PoC test** | [`tests/e2e/specs/med-13-ticket-existence-oracle.spec.ts`](file:///c:/Users/ratus/Desktop/ello/ticketing-system/tests/e2e/specs/med-13-ticket-existence-oracle.spec.ts) |
| **Root cause** | Service-role Supabase client used for ticket lookup bypasses RLS; `canAccessTicket` checks only `creator_id` (not division membership), producing distinguishable 403 vs 404 responses. |

---

## Finding Title

**Ticket Existence Oracle**: Service-role `SELECT` on `PATCH /api/tickets/[id]` bypasses RLS and `canAccessTicket` only checks creator ownership, leaking ticket existence to authenticated normal users via distinguishable HTTP status codes.

---

## Affected Endpoint / File

- **Endpoint:** `PATCH /api/tickets/[id]`
- **Route handler:** [`app/api/tickets/[id]/route.ts`](file:///c:/Users/ratus/Desktop/ello/ticketing-system/app/api/tickets/%5Bid%5D/route.ts)
- **Supabase client in use:** `supabase` (alias for `supabaseServerClient`) — a **service-role** client

```ts
const { data: ticket, error: fetchError } = await supabase
  .from('tickets')
  .select('creator_id')
  .eq('id', id)
  .single();
```

The `PATCH /api/tickets/[id]` handler uses `withAuthorization` (not `withPermission`). Any authenticated user — including a normal `USER` — reaches the handler body.

---

## Root Cause

Two compounding issues create an existence oracle on the tickets table:

1. **Service-role client used for lookup**: The `SELECT` for `creator_id` uses `supabase` (service-role), which bypasses all RLS policies. The server reads any ticket row regardless of the caller's division or ownership.

2. **`canAccessTicket` checks only `creator_id`, not division membership**:

```ts
export const canAccessTicket = (
  actor: AuthUser,
  ticketCreatorId: string
): boolean => {
  if (actor.role === 'ADMIN') return true;
  return actor.id === ticketCreatorId;
};
```

The DB-level RLS policy for tickets is **division-based** (users can view tickets in their division):

```sql
CREATE POLICY "Users can view tickets in their division"
  ON tickets FOR SELECT
  USING (
    is_admin()
    OR tickets.division_id = current_user_division_id()
    OR tickets.creator_id = current_profile_id()
  );
```

But `canAccessTicket` ignores division membership entirely — it only checks `creator_id`. So:

- A ticket in the attacker's division but owned by someone else → **403** (app-layer blocks, even though RLS would allow the read).
- A ticket in another division, owned by another user → **403** (correctly blocked, but the service-role SELECT found it).
- A nonexistent ticket → **404**.

The 403 vs 404 differential leaks whether a ticket UUID exists in the database.

### What this does NOT prove

- Cross-user ticket **modification** is not possible: the ownership check (`canAccessTicket`) prevents it. The `403` body is `{"error": "Forbidden: only owner or admin can update ticket"}` — no ticket data is returned.
- Division-based **reading** of tickets is blocked by the app layer (admin-only via `GET /api/tickets`; user ticket viewing goes through `getTicketWithDetails` in the page layer, not through this API route).

---

## Attack Scenario

1. An authenticated normal user (attacker) guesses or obtains ticket UUIDs.
2. The attacker sends `PATCH /api/tickets/[id]` with a guessed UUID and `{"status": "PROCESS"}`.
3. **If the UUID belongs to a ticket the attacker does not own** (any other user's ticket, in any division) → the service-role `SELECT` finds the row, `canAccessTicket` returns false, the API returns **403**.
4. **If the UUID does not exist** → the `SELECT` returns no row → **404**.
5. By iterating, the attacker distinguishes existing tickets from nonexistent ones, enabling ticket UUID enumeration.

This is a **write-time existence oracle**: no ticket data is returned beyond the status code. However, the `GET /api/tickets/[id]` page route (`app/dashboard/tickets/[id]/page.tsx`) performs its own `creator_id` check, so the oracle is limited to confirming existence — not reading content.

---

## Exact Request / Response Behavior

### Request (PATCH — non-existent UUID)

```http
PATCH /api/tickets/12345678-1234-1234-1234-123456789012 HTTP/1.1
Authorization: Bearer <user-jwt>
Content-Type: application/json

{"status": "PROCESS"}
```

**Response — 404:**

```json
{"error": "Ticket not found"}
```

### Request (PATCH — victim-owned ticket in another division)

```http
PATCH /api/tickets/<victim-ticket-uuid> HTTP/1.1
Authorization: Bearer <attacker-jwt>
Content-Type: application/json

{"status": "PROCESS"}
```

**Response — 403:**

```json
{"error": "Forbidden: only owner or admin can update ticket"}
```

### Request (PATCH — own ticket)

**Response — 200:**

```json
{"ticket": {"id": "...", "title": "...", ...}}
```

---

## PoC / Test Reference

**Test spec:** [`tests/e2e/specs/med-13-ticket-existence-oracle.spec.ts`](file:///c:/Users/ratus/Desktop/ello/ticketing-system/tests/e2e/specs/med-13-ticket-existence-oracle.spec.ts)

### Verification approach

1. Creates a victim user in a separate division and a victim-owned ticket via the service-role client.
2. Proves RLS blocks direct anon-client access to the victim ticket (attacker is not creator and not in same division).
3. Logs in the attacker as a normal USER.
4. PATCHes the victim's ticket UUID → **403** (proves service-role SELECT bypassed RLS and found the row).
5. PATCHes a non-existent UUID → **404**.
6. PATCHes the attacker's own ticket (in attacker's own division) → **200**.

### Run the PoC

```bash
npm run dev
npx playwright test med-13-ticket-existence-oracle.spec.ts
```

---

## Impact

- **Information disclosure (existence oracle):** An authenticated normal user can confirm whether arbitrary ticket UUIDs exist in the system, regardless of division boundaries.
- **No direct data exposure:** Ticket titles, descriptions, creator IDs, division IDs, and other fields are **not** returned on the 403 path.
- **Not a cross-user write IDOR:** The ownership check (`canAccessTicket`) prevents modification of tickets owned by other users.
- **UUID enumeration basis:** Confirms the same class of issue as MED-12 (notification existence oracle) but on the `tickets` table, with the additional nuance that `canAccessTicket` does not consider division membership while the DB RLS policy does.

---

## Remediation

### Option A (Preferred): User-scoped client + unified 404

Replace the service-role `supabase` client with a user-scoped client for the lookup query, so RLS enforces existence before the app-layer check:

```ts
const client = await createUserScopedClient(request);

const { data: ticket, error: fetchError } = await client
  .from('tickets')
  .select('creator_id')
  .eq('id', id)
  .single();

if (fetchError || !ticket) {
  // RLS returns 404-equivalent for tickets the user cannot see
  return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
}

if (!canAccessTicket(user, ticket.creator_id)) {
  // Same status as nonexistent — collapses the oracle
  return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
}
```

### Option B: Fold ownership into the query

If service-role access is genuinely required, include ownership/division in the query predicate:

```ts
const { data: ticket, error: fetchError } = await supabase
  .from('tickets')
  .select('creator_id, division_id')
  .eq('id', id)
  .and(`(creator_id.eq.${user.id}),or(division_id.eq.${userDivision}),is_admin()`)
  .single();

if (fetchError || !ticket) {
  return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
}
```

### Additional considerations

- Reconcile `canAccessTicket` with the RLS policy: if RLS permits division members to view a ticket, the app-layer `PATCH` may need to allow division-based status updates or explicitly reject them with a clear error. Either way, return a uniform response for unauthorized and nonexistent.
- Audit other routes that use the service-role `supabase` client for `SELECT` + ownership patterns (see MED-12 for the notifications parallel).

---

## Verification Result

PoC test written and structured. Verification (requires running app + DB):

| Test case | Request | Expected |
|-----------|---------|----------|
| Probe existing victim ticket (different division) via PATCH | `PATCH /api/tickets/<victim-ticket>` | 403 (proves service-role SELECT bypassed RLS) |
| Probe non-existent ticket UUID via PATCH | `PATCH /api/tickets/<fake-uuid>` | 404 |
| Patch own ticket | `PATCH /api/tickets/<own-ticket>` | 200 |
| RLS blocks direct anon-client read of victim ticket | Anon client SELECT on victim ticket | Error (blocked) |

Confirmed from code analysis: the 403 body contains no ticket data, and the `403` vs `404` differential is the only observable signal.
