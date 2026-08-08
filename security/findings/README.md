# Security Findings

Confirmed vulnerabilities and their PoCs. Each finding has a dedicated markdown file in this directory and an executable Playwright test in [`tests/e2e/specs/`](file:///c:/Users/ratus/Desktop/ello/ticketing-system/tests/e2e/specs).

## Findings

| ID | Severity | Title | Status | File |
|----|----------|-------|--------|------|
| MED-12 | MEDIUM | Notification Existence Oracle via Service-Role RLS Bypass | CONFIRMED / EXPLOITABLE | [MED-12-notification-existence-oracle.md](./MED-12-notification-existence-oracle.md) |
| MED-13 | MEDIUM | Ticket Existence Oracle via Service-Role RLS Bypass | CONFIRMED / EXPLOITABLE | [MED-13-ticket-existence-oracle.md](./MED-13-ticket-existence-oracle.md) |
| MED-14 | MEDIUM | Audit Log Forgery via Admin-Controlled userId / ipAddress / userAgent | CONFIRMED / EXPLOITABLE | [MED-14-audit-log-forgery.md](./MED-14-audit-log-forgery.md) |

## Finding IDs referenced by existing PoC specs

The PoC spec naming follows the issue IDs already present in the codebase:

| Spec file | Finding ID(s) | Category |
|-----------|---------------|----------|
| `high-7-notification-uuid-escalation.spec.ts` | HIGH-7 | Notification UUID validation |
| `high-8-storage-bypass-*.spec.ts` | HIGH-8 | Storage RLS bypass |
| `high-9-user-profile-idor.spec.ts` | HIGH-9 | Profile IDOR (confirmed) |
| `high-10-division-escalation.spec.ts` | HIGH-10 | Division self-assignment (confirmed) |
| `high-11-self-status-mutation.spec.ts` | HIGH-11 | Self status mutation (confirmed) |
| `high-12-notification-idor.spec.ts` | HIGH-12 / MED-12 | Notification existence oracle (confirmed, downgraded from HIGH to MEDIUM) |
| `med-13-ticket-existence-oracle.spec.ts` | MED-13 | Ticket existence oracle |
| `med-14-audit-log-forgery.spec.ts` | MED-14 | Audit log forgery |

## Convention

Each finding file documents:

1. Finding title
2. Severity
3. Affected endpoint/file
4. Root cause
5. Attack scenario
6. Exact request/response behavior
7. PoC/test reference
8. Impact
9. Remediation
10. Verification result

## Running PoC tests

```bash
npm run dev
npx playwright test med-12  # or med-13, med-14, high-*
```
