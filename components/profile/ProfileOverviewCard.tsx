'use client';

import { format } from 'date-fns';
import { Avatar, AvatarFallback } from '@/components/ui/Avatar';
import type { CurrentProfile } from '@/lib/profile';

function getInitials(name?: string): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const roleBadgeClass: Record<string, string> = {
  ADMIN: 'role-admin',
  USER: 'role-user',
};

const roleLabel: Record<string, string> = {
  ADMIN: 'Administrator',
  USER: 'User',
};

const statusBadgeClass: Record<string, string> = {
  ACTIVE: 'user-active',
  BANNED: 'user-banned',
  PENDING_INVITATION: 'user-pending',
  DELETED: 'user-deleted',
};

const statusLabel: Record<string, string> = {
  ACTIVE: 'Active',
  BANNED: 'Banned',
  PENDING_INVITATION: 'Pending',
  DELETED: 'Deleted',
};

const statusDotClass: Record<string, string> = {
  ACTIVE: 'bg-emerald-500',
  BANNED: 'bg-red-500',
  PENDING_INVITATION: 'bg-amber-500',
  DELETED: 'bg-muted-foreground',
};

export function ProfileOverviewCard({ profile }: { profile: CurrentProfile }) {
  return (
    <section
      aria-labelledby="profile-overview-heading"
      className="rounded-xl border border-border bg-card text-card-foreground shadow-sm"
    >
      <div className="flex flex-col space-y-1 p-6 pb-4">
        <h2
          id="profile-overview-heading"
          className="text-base font-semibold leading-none tracking-tight"
        >
          Account overview
        </h2>
        <p className="text-sm text-muted-foreground">
          Your identity and current status in the helpdesk.
        </p>
      </div>
      <div className="p-6 pt-0">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16 border border-border bg-muted">
            <AvatarFallback className="bg-muted text-base font-semibold text-muted-foreground">
              {getInitials(profile.full_name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="truncate text-base font-semibold text-foreground">
              {profile.full_name || '—'}
            </p>
            <p className="truncate text-sm text-muted-foreground">{profile.email}</p>
          </div>
        </div>

        <dl className="mt-6 space-y-3 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Role</dt>
            <dd>
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${
                  roleBadgeClass[profile.role] || roleBadgeClass.USER
                }`}
              >
                {roleLabel[profile.role] || profile.role}
              </span>
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Division</dt>
            <dd className="font-medium text-foreground">
              {profile.division_name || (
                <span className="font-normal text-muted-foreground">Not assigned</span>
              )}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Status</dt>
            <dd>
              <span
                className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${
                  statusBadgeClass[profile.status] || statusBadgeClass.PENDING_INVITATION
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    statusDotClass[profile.status] || statusDotClass.PENDING_INVITATION
                  }`}
                  aria-hidden="true"
                />
                {statusLabel[profile.status] || profile.status}
              </span>
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Joined</dt>
            <dd className="font-medium text-foreground tabular-nums">
              {format(new Date(profile.created_at), 'MMM dd, yyyy')}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}