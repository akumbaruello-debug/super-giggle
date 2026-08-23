'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/ui/EmptyState';

interface RecentActivityProps {
  className?: string;
}

interface Ticket {
  id: string;
  title?: string;
  status: string;
  category?: string;
  created_at: string;
}

interface User {
  id: string;
  name?: string;
  email: string;
  created_at: string;
}

interface AuditLog {
  id: string;
  action_type?: string;
  action?: string;
  user_id: string;
  created_at: string;
  metadata?: { details?: string };
}

const RecentActivity: React.FC<RecentActivityProps> = ({ className }) => {
  const [tickets, setTickets] = React.useState<Ticket[]>([]);
  const [users, setUsers] = React.useState<User[]>([]);
  const [auditLogs, setAuditLogs] = React.useState<AuditLog[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const fetchRecentActivity = async () => {
      try {
        const response = await fetch('/api/admin/dashboard/recent');
        const data = await response.json();
        if (data.data) {
          setTickets(data.data.latestTickets || []);
          setUsers(data.data.latestUsers || []);
          setAuditLogs(data.data.latestAuditLogs || []);
        } else {
          setError(data.error || 'Failed to fetch recent activity');
        }
      } catch {
        setError('Failed to fetch recent activity');
      } finally {
        setLoading(false);
      }
    };

    fetchRecentActivity();
  }, []);

  if (loading) {
    return (
      <section className={cn('space-y-4', className)} aria-labelledby="recent-activity-heading">
        <div className="space-y-1.5">
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
            RECENT ACTIVITY
          </p>
          <h2 id="recent-activity-heading" className="text-lg font-semibold tracking-tight text-foreground">
            Recent activity
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {[...Array(3)].map((_, index) => (
            <div key={index} className="animate-pulse rounded-xl border border-border bg-card">
              <div className="h-12 rounded-t-xl bg-muted" />
              <div className="space-y-2 p-4">
                <div className="h-3 w-1/2 rounded bg-muted" />
                <div className="h-3 w-2/3 rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className={cn('space-y-4', className)} aria-labelledby="recent-activity-heading">
        <div className="space-y-1.5">
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
            RECENT ACTIVITY
          </p>
          <h2 id="recent-activity-heading" className="text-lg font-semibold tracking-tight text-foreground">
            Recent activity
          </h2>
        </div>
        <div className="rounded-xl border border-border bg-card px-6 py-10 text-center">
          <p className="text-sm font-medium text-foreground">Couldn&apos;t load recent activity</p>
          <p className="mt-1 text-sm text-muted-foreground">{error}</p>
        </div>
      </section>
    );
  }

  return (
    <section className={cn('space-y-4', className)} aria-labelledby="recent-activity-heading">
      <div className="space-y-1.5">
        <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
          RECENT ACTIVITY
        </p>
        <h2 id="recent-activity-heading" className="text-lg font-semibold tracking-tight text-foreground">
          Recent activity
        </h2>
        <p className="max-w-xl text-sm text-muted-foreground">
          The latest tickets, users, and audit log entries across the platform.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <LatestTickets tickets={tickets} />
        <LatestUsers users={users} />
        <LatestAuditLogs auditLogs={auditLogs} />
      </div>
    </section>
  );
};

const LatestTickets: React.FC<{ tickets: Ticket[] }> = ({ tickets }) => {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="border-b border-border-strong bg-[var(--surface-dialog-header)] px-5 py-4">
        <h3 className="text-sm font-semibold text-foreground">Latest tickets</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">Most recently created.</p>
      </div>
      <div className="px-2 py-2">
        {tickets.length === 0 ? (
          <EmptyState title="No tickets" description="No tickets found" />
        ) : (
          <ul className="divide-y divide-border-strong/70">
            {tickets.map((ticket, index) => (
              <li key={`${ticket.id}-${index}`}>
                <div className="flex items-start gap-3 rounded-md px-3 py-3 transition-colors hover:bg-[var(--table-row-hover-bg)]">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {ticket.title || ticket.id}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {ticket.status} {ticket.category ? `• ${ticket.category}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {new Date(ticket.created_at).toLocaleDateString()}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

const LatestUsers: React.FC<{ users: User[] }> = ({ users }) => {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="border-b border-border-strong bg-[var(--surface-dialog-header)] px-5 py-4">
        <h3 className="text-sm font-semibold text-foreground">Latest users</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">Newest registered accounts.</p>
      </div>
      <div className="px-2 py-2">
        {users.length === 0 ? (
          <EmptyState title="No users" description="No users found" />
        ) : (
          <ul className="divide-y divide-border-strong/70">
            {users.map((user, index) => (
              <li key={`${user.id}-${index}`}>
                <div className="flex items-start gap-3 rounded-md px-3 py-3 transition-colors hover:bg-[var(--table-row-hover-bg)]">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {user.name || user.email}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{user.email}</p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {new Date(user.created_at).toLocaleDateString()}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

const LatestAuditLogs: React.FC<{ auditLogs: AuditLog[] }> = ({ auditLogs }) => {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="border-b border-border-strong bg-[var(--surface-dialog-header)] px-5 py-4">
        <h3 className="text-sm font-semibold text-foreground">Latest audit logs</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">Most recent admin actions.</p>
      </div>
      <div className="px-2 py-2">
        {auditLogs.length === 0 ? (
          <EmptyState title="No audit logs" description="No audit logs found" />
        ) : (
          <ul className="divide-y divide-border-strong/70">
            {auditLogs.map((log, index) => (
              <li key={`${log.id}-${index}`}>
                <div className="flex items-start gap-3 rounded-md px-3 py-3 transition-colors hover:bg-[var(--table-row-hover-bg)]">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {log.action_type || log.action}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      User {log.user_id} {log.metadata?.details ? `• ${log.metadata.details}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {new Date(log.created_at).toLocaleDateString()}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default RecentActivity;