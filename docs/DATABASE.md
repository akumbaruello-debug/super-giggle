# Database

## Overview

PostgreSQL via Supabase with Row Level Security (RLS) enabled on all tables.

## Schema

### auth.users

Managed by Supabase Auth. Stores authentication credentials and identity.

### divisions

| Column | Type | Description |
| --- | --- | --- |
| id | uuid | Primary key (gen_random_uuid()) |
| name | varchar(100) | Division name (UNIQUE) |
| description | text | Division description |
| created_at | timestamptz | Creation timestamp |
| updated_at | timestamptz | Update timestamp (auto-updated by trigger) |

Trigger: `set_updated_at_divisions` → `update_updated_at_column()`

### profiles

| Column | Type | Description |
| --- | --- | --- |
| id | uuid | Primary key |
| auth_id | uuid | FK → auth.users(id) ON DELETE CASCADE (UNIQUE) |
| full_name | varchar(255) | User full name |
| email | text | User email (UNIQUE) |
| role | text | `ADMIN` or `USER` (CHECK constraint, default `USER`) |
| division_id | uuid | FK → divisions(id) ON DELETE SET NULL |
| status | text | `ACTIVE`, `BANNED`, `PENDING_INVITATION` (CHECK constraint) |
| created_at | timestamptz | Creation timestamp |
| updated_at | timestamptz | Update timestamp |

Indexes: `idx_profiles_auth_id`, `idx_profiles_email`
Trigger: `set_updated_at_profiles`

### tickets

| Column | Type | Description |
| --- | --- | --- |
| id | uuid | Primary key |
| ticket_number | varchar(20) | Human-readable ID, format `IT-YYYY-XXXXX` (UNIQUE) |
| title | varchar(255) | Ticket title |
| description | text | Problem description |
| creator_id | uuid | FK → profiles(id) ON DELETE CASCADE |
| division_id | uuid | FK → divisions(id) ON DELETE CASCADE |
| status | text | `OPEN`, `PROCESS`, `DONE`, `REJECTED` (CHECK) |
| category | text | default `GENERAL` |
| priority | text | default `MEDIUM` |
| admin_notes | text | Internal admin notes |
| resolution_notes | text | Final resolution |
| created_by_division_id | uuid | GENERATED column from creator's division |
| created_at | timestamptz | Creation timestamp |
| updated_at | timestamptz | Update timestamp |
| completed_at | timestamptz | Set when status changes to `DONE` |

Indexes: `ticket_number`, `creator_id`, `division_id`, `status`, `created_at`, `updated_at`, `category`, `priority`

View: `tickets_with_division_access` joins tickets with creator profile and division name. Hides completed tickets from non-admin users.

### notifications

| Column | Type | Description |
| --- | --- | --- |
| id | uuid | Primary key |
| user_id | uuid | FK → profiles(id) ON DELETE CASCADE |
| ticket_id | uuid | FK → tickets(id) ON DELETE SET NULL |
| type | text | CHECK in (`STATUS_UPDATED`, `COMMENT_ADDED`, `TICKET_COMPLETED`, `INVITATION_SENT`, `TICKET_CREATED`, `TICKET_ASSIGNED`, `USER_INVITED`, `USER_BANNED`, `USER_RESTORED`, `PASSWORD_RESET`) |
| title | varchar(255) | Notification title |
| message | text | Notification message |
| is_read | boolean | Read status (default false) |
| metadata | jsonb | Additional context (default `{}`) |
| created_at | timestamptz | Creation timestamp |

Indexes: `user_id`, `ticket_id`, `type`, `is_read`, `created_at`, composite `(user_id, is_read, created_at DESC)`

### audit_logs

| Column | Type | Description |
| --- | --- | --- |
| id | uuid | Primary key |
| action | varchar(50) | Action type |
| actor_id | uuid | FK → profiles(id) ON DELETE SET NULL |
| target_user_id | uuid | FK → profiles(id) ON DELETE SET NULL |
| ip_address | inet | Client IP |
| user_agent | text | Client user agent |
| metadata | jsonb | Additional context |
| created_at | timestamptz | Creation timestamp |

Indexes: `action`, `actor_id`, `target_user_id`, `created_at DESC`

Immutable: UPDATE and DELETE policies return `false` (no one can modify).

## Helper Functions (SQL)

| Function | Returns | Purpose |
| --- | --- | --- |
| `is_admin()` | boolean | True if current auth.uid() belongs to an `ACTIVE` profile with role `ADMIN` |
| `current_user_division_id()` | uuid | Division of current authenticated user |
| `current_profile_id()` | uuid | Profile ID of current authenticated user |
| `check_file_owner(path)` | boolean | Validates ownership for storage paths |
| `notify_ticket_status_change()` | trigger | Inserts `STATUS_UPDATED` notification and sets `completed_at` |
| `update_updated_at_column()` | trigger | Sets `updated_at = NOW()` on row update |

All functions are `SECURITY DEFINER` so they bypass RLS as the function owner.

## Triggers

| Trigger | Table | Event | Function |
| --- | --- | --- | --- |
| `set_updated_at_divisions` | divisions | BEFORE UPDATE | update_updated_at_column() |
| `set_updated_at_profiles` | profiles | BEFORE UPDATE | update_updated_at_column() |
| `set_updated_at_tickets` | tickets | BEFORE UPDATE | update_updated_at_column() |
| `trigger_notify_ticket_status_change` | tickets | AFTER UPDATE | notify_ticket_status_change() |

## Row Level Security Policies

### divisions

| Operation | Policy | Rule |
| --- | --- | --- |
| SELECT | Divisions are viewable by everyone | `true` |
| INSERT | Only admins can insert divisions | `is_admin()` |
| UPDATE | Only admins can update divisions | `is_admin()` |
| DELETE | Only admins can delete divisions | `is_admin()` |

### profiles

| Operation | Policy | Rule |
| --- | --- | --- |
| SELECT | Users can view profiles in their division | `is_admin()` OR own OR same division |
| UPDATE | Users can update their own profile | own OR `is_admin()` |
| INSERT | Only admins can insert profiles | `is_admin()` OR own row |
| DELETE | Only admins can delete profiles | `is_admin()` |

### tickets

| Operation | Policy | Rule |
| --- | --- | --- |
| SELECT | Users can view tickets in their division | `is_admin()` OR same division OR own |
| INSERT | Users can create tickets in their division | own creator_id AND (same division OR admin) |
| UPDATE | Users can update tickets in their division | admin OR (same division AND status != DONE) |
| DELETE | Only admins can delete tickets | `is_admin()` |

### notifications

| Operation | Policy | Rule |
| --- | --- | --- |
| SELECT | Users can view their own notifications | own user_id |
| UPDATE | Users can update their own notifications | own user_id |
| INSERT | System can insert notifications | `true` |
| DELETE | Users can delete their own notifications | own user_id |

### audit_logs

| Operation | Policy | Rule |
| --- | --- | --- |
| SELECT | Only admins can view audit logs | `is_admin()` |
| INSERT | System can insert audit logs | `true` |
| UPDATE | Audit logs are immutable | `false` |
| DELETE | Audit logs cannot be deleted | `false` |

### Storage (`storage.objects` for `attachments` bucket)

| Operation | Policy | Rule |
| --- | --- | --- |
| INSERT | Authenticated users can upload files | `bucket_id = 'attachments'` AND authenticated |
| SELECT | Users can read own files and division tickets | `check_file_owner(name)` OR owner |
| UPDATE | Users can update their own files | `check_file_owner(name)` |
| DELETE | Users can delete their own files | `check_file_owner(name)` |

## Storage Bucket: attachments

- Allowed MIME types: `image/jpeg`, `image/jpg`, `image/png`, `image/webp`
- Max file size: 5MB
- Public access: No (signed URLs only)
- Path convention: `tickets/{ticket_id}/{filename}`

## Migrations

Located in `supabase/migrations/` (apply in order):

1. `00001_create_divisions_table.sql` — divisions + updated_at trigger function
2. `00002_create_profiles_table.sql` — profiles + indexes + trigger
3. `00003_create_tickets_table.sql` — tickets + indexes + view
4. `00004_create_notifications_table.sql` — notifications + indexes
5. `00005_setup_helper_functions_and_rls.sql` — RLS policies + helpers + status-change trigger
6. `00006_update_tickets_schema.sql` — category, priority, admin_notes; status migration `PENDING→OPEN`, `ON_PROGRESS→PROCESS`; new CHECK values
7. `00007_setup_storage_bucket_rls.sql` — storage RLS for `attachments`
8. `00008_create_audit_logs_table.sql` — audit_logs + RLS (immutable)

## Relationships

```
auth.users (1) → (1) profiles.auth_id
divisions (1) → (N) profiles.division_id
divisions (1) → (N) tickets.division_id
profiles (1) → (N) tickets.creator_id
profiles (1) → (N) notifications.user_id
tickets (1) → (N) notifications.ticket_id
profiles (1) → (N) audit_logs.actor_id
profiles (1) → (N) audit_logs.target_user_id
```

## Status State Machine (tickets)

```
OPEN ──→ PROCESS ──→ DONE
 │         │
 │         └─→ REJECTED
 └─→ REJECTED
```

Transitions enforced by application logic; DB only validates current value is in the allowed set.