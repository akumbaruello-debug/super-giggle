import { notFound } from 'next/navigation';
import Link from 'next/link';
import {
  Users,
  Ticket,
  ArrowRight,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table';
import { Avatar, AvatarFallback } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { relativeTime, formatDate } from '@/lib/ticketPresentation';
import { getAdminSession } from '@/lib/server-admin';
import { supabase } from '@/lib/supabase/server';
import { DivisionActions } from './division-actions';
import { AddAccountButton, RemoveAccountButton } from './division-account-actions';

type TicketRow = {
  id: string;
  ticket_number: string;
  title: string;
  status: 'OPEN' | 'PROCESS' | 'DONE' | 'REJECTED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  category: string;
  updated_at: string;
  created_at: string;
  creator_id: string;
  profiles?: { full_name?: string | null; email?: string | null } | null;
};

type AccountRow = {
  id: string;
  full_name: string | null;
  email: string;
  role: 'ADMIN' | 'USER';
  status: 'ACTIVE' | 'BANNED' | 'PENDING_INVITATION' | 'DELETED';
  created_at: string;
};

type DivisionStats = {
  total_accounts: number;
  total_tickets: number;
  open_tickets: number;
  in_progress_tickets: number;
  done_tickets: number;
  rejected_tickets: number;
};

const STAT_BADGE_MAP: Record<TicketRow['status'], 'open' | 'in_progress' | 'resolved' | 'closed'> = {
  OPEN: 'open',
  PROCESS: 'in_progress',
  DONE: 'resolved',
  REJECTED: 'closed',
};

const PRIORITY_BADGE_MAP: Record<TicketRow['priority'], 'low' | 'medium' | 'high' | 'critical'> = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  URGENT: 'critical',
};

export default async function DivisionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const admin = await getAdminSession();
  if (!admin) notFound();

  const data = await loadDivisionDetail(id);
  if (!data) {
    return (
      <div className="space-y-6">
        <Card>
          <CardBody className="py-12">
            <ErrorState
              title="Division not found"
              message="The division you are looking for does not exist or has been removed."
              action={
                <Button asChild variant="outline" size="sm">
                  <Link href="/admin/divisions">Back to divisions</Link>
                </Button>
              }
            />
          </CardBody>
        </Card>
      </div>
    );
  }

  const { division, stats, recent_tickets, accounts } = data;

  return (
    <div className="space-y-6 sm:space-y-8">
      <header className="page-header mb-0">
        <div>
          <p className="eyebrow">Division management</p>
          <h1>{division.name}</h1>
          <p>Organizational division details and management</p>
        </div>
        <DivisionActions
          divisionId={division.id}
          divisionName={division.name}
          userCount={stats.total_accounts}
          ticketCount={stats.total_tickets}
          referenced={stats.total_accounts > 0 || stats.total_tickets > 0}
        />
      </header>

      <div className="detail-grid !gap-6">
        {/* Left column */}
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Division information</CardTitle>
              <CardDescription>Basic details about this division.</CardDescription>
            </CardHeader>
            <CardBody>
              <dl className="divide-y divide-border text-sm">
                <div className="detail-row">
                  <dt>Name</dt>
                  <dd className="text-right font-medium text-foreground">{division.name}</dd>
                </div>
                <div className="detail-row">
                  <dt>Description</dt>
                  <dd className="text-right text-foreground">
                    {division.description || 'Organizational division'}
                  </dd>
                </div>
              </dl>
              <hr className="divider" />
              <dl className="divide-y divide-border text-sm">
                <div className="detail-row">
                  <dt>Created</dt>
                  <dd className="text-right font-medium tabular-nums text-foreground">
                    {formatDate(division.created_at)}
                  </dd>
                </div>
                <div className="detail-row">
                  <dt>Last updated</dt>
                  <dd className="text-right font-medium tabular-nums text-foreground">
                    {formatDate(division.updated_at)}
                  </dd>
                </div>
              </dl>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Summary stats</CardTitle>
              <CardDescription>Overview of accounts and tickets in this division.</CardDescription>
            </CardHeader>
            <CardBody>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <StatTile label="Accounts" value={stats.total_accounts} />
                <StatTile label="Total tickets" value={stats.total_tickets} accent="primary" />
                <StatTile
                  label="Open tickets"
                  value={stats.open_tickets}
                  valueClass={stats.open_tickets > 0 ? 'text-warning-fg' : undefined}
                  accent={stats.open_tickets > 0 ? 'warning' : undefined}
                />
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Right column */}
        <div className="flex min-w-0 flex-col gap-6">
          <AccountsSection
            accounts={accounts}
            divisionId={division.id}
            divisionName={division.name}
          />

          <RecentTicketsSection
            tickets={recent_tickets}
            divisionId={division.id}
            totalTickets={stats.total_tickets}
          />
        </div>
      </div>
    </div>
  );
}

function StatTile({
  label,
  value,
  valueClass,
  accent,
}: {
  label: string;
  value: number;
  valueClass?: string;
  accent?: 'primary' | 'warning';
}) {
  return (
    <div className={`stat-card cursor-default ${accent ?? ''}`.trim()}>
      <p className="stat-label">{label}</p>
      <p className={`stat-value ${valueClass ?? ''}`.trim()}>{value}</p>
    </div>
  );
}

function RecentTicketsSection({
  tickets,
  divisionId,
  totalTickets,
}: {
  tickets: TicketRow[];
  divisionId: string;
  totalTickets: number;
}) {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
        <div className="min-w-0 space-y-1">
          <CardTitle className="text-sm">Recent tickets ({totalTickets})</CardTitle>
          <CardDescription className="text-xs">Latest ticket activity for this division.</CardDescription>
        </div>
        <Link
          href={`/admin/tickets?division_id=${divisionId}`}
          className="shrink-0 rounded text-xs font-medium text-primary transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          View all
        </Link>
      </CardHeader>
      {tickets.length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-5 w-5" />}
          title="No tickets yet"
          description="Tickets raised by accounts in this division will appear here."
          className="px-6 py-12"
        />
      ) : (
        <div className="max-h-[520px] overflow-y-auto">
          <ul className="divide">
            {tickets.map((ticket) => (
              <li key={ticket.id}>
                <Link
                  href={`/admin/tickets/${ticket.id}`}
                  className="recent-link"
                >
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {ticket.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                      <span className="recent-meta">{ticket.ticket_number}</span>
                      <span className="dot-sep" aria-hidden="true">
                        ·
                      </span>
                      <StatusBadge status={STAT_BADGE_MAP[ticket.status]} />
                      <PriorityBadge priority={PRIORITY_BADGE_MAP[ticket.priority]} />
                      <span className="dot-sep" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-muted-foreground">
                        {ticket.profiles?.full_name || ticket.profiles?.email || 'Unknown'}
                      </span>
                      <span className="dot-sep" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-muted-foreground">{relativeTime(ticket.created_at)}</span>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground/60" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

function AccountsSection({
  accounts,
  divisionId,
  divisionName,
}: {
  accounts: AccountRow[];
  divisionId: string;
  divisionName: string;
}) {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
        <div className="min-w-0 space-y-1">
          <CardTitle className="text-sm">Members ({accounts.length})</CardTitle>
          <CardDescription className="text-xs">Active accounts in this division.</CardDescription>
        </div>
        <AddAccountButton divisionId={divisionId} divisionName={divisionName} />
      </CardHeader>
      {accounts.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No accounts assigned to this division."
          description="Assign helpdesk accounts to this division using the button above."
          action={<AddAccountButton divisionId={divisionId} divisionName={divisionName} />}
          className="px-6 py-12"
        />
      ) : (
        <>
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>User</TableHead>
                  <TableHead className="w-24">Role</TableHead>
                  <TableHead className="w-28">Status</TableHead>
                  <TableHead className="w-32 text-right">Added</TableHead>
                  <TableHead className="w-24 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accounts.map((account) => {
                  const initials = buildInitials(account.full_name || account.email);
                  return (
                    <TableRow key={account.id}>
                      <TableCell className="py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar size="sm">
                            <AvatarFallback className="text-[11px] font-semibold text-muted-foreground">
                              {initials}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-medium text-foreground">
                              {account.full_name || account.email}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">{account.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="py-3">
                        <span className={`badge ${account.role === 'ADMIN' ? 'role-admin' : 'role-user'}`}>
                          {account.role === 'ADMIN' ? 'Admin' : 'User'}
                        </span>
                      </TableCell>
                      <TableCell className="py-3">
                        <AccountStatusBadge status={account.status} />
                      </TableCell>
                      <TableCell className="py-3 text-right text-xs tabular-nums text-muted-foreground whitespace-nowrap">
                        {relativeTime(account.created_at)}
                      </TableCell>
                      <TableCell className="py-3 text-right">
                        <RemoveAccountButton
                          userId={account.id}
                          userName={account.full_name}
                          userEmail={account.email}
                          divisionName={divisionName}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <ul className="space-y-2 p-3 md:hidden">
            {accounts.map((account) => {
              const initials = buildInitials(account.full_name || account.email);
              return (
                <li key={account.id}>
                  <div className="card flex items-center gap-3 p-3">
                    <Avatar size="sm">
                      <AvatarFallback className="text-[11px] font-semibold text-muted-foreground">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {account.full_name || account.email}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{account.email}</p>
                      <div className="mt-1 flex items-center gap-1.5">
                        <span className={`badge ${account.role === 'ADMIN' ? 'role-admin' : 'role-user'}`}>
                          {account.role === 'ADMIN' ? 'Admin' : 'User'}
                        </span>
                        <AccountStatusBadge status={account.status} />
                      </div>
                    </div>
                    <RemoveAccountButton
                      userId={account.id}
                      userName={account.full_name}
                      userEmail={account.email}
                      divisionName={divisionName}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Card>
  );
}

function AccountStatusBadge({ status }: { status: AccountRow['status'] }) {
  const map: Record<AccountRow['status'], { label: string; className: string }> = {
    ACTIVE: { label: 'Active', className: 'user-active' },
    BANNED: { label: 'Banned', className: 'user-banned' },
    PENDING_INVITATION: { label: 'Pending', className: 'user-pending' },
    DELETED: { label: 'Deleted', className: 'user-deleted' },
  };
  const entry = map[status] ?? map.ACTIVE;
  return (
    <span className={`badge ${entry.className} whitespace-nowrap`}>{entry.label}</span>
  );
}

function buildInitials(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '—';
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '—';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

async function loadDivisionDetail(id: string): Promise<{
  division: { id: string; name: string; description: string | null; created_at: string; updated_at: string };
  stats: DivisionStats;
  recent_tickets: TicketRow[];
  accounts: AccountRow[];
} | null> {
  const [
    divisionRes,
    totalAccountsRes,
    totalTicketsRes,
    openRes,
    inProgressRes,
    doneRes,
    rejectedRes,
    recentTicketsRes,
    accountsRes,
  ] = await Promise.all([
    supabase
      .from('divisions')
      .select('id, name, description, created_at, updated_at')
      .eq('id', id)
      .single(),
    supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('division_id', id),
    supabase
      .from('tickets')
      .select('id', { count: 'exact', head: true })
      .eq('division_id', id),
    supabase
      .from('tickets')
      .select('id', { count: 'exact', head: true })
      .eq('division_id', id)
      .eq('status', 'OPEN'),
    supabase
      .from('tickets')
      .select('id', { count: 'exact', head: true })
      .eq('division_id', id)
      .eq('status', 'PROCESS'),
    supabase
      .from('tickets')
      .select('id', { count: 'exact', head: true })
      .eq('division_id', id)
      .eq('status', 'DONE'),
    supabase
      .from('tickets')
      .select('id', { count: 'exact', head: true })
      .eq('division_id', id)
      .eq('status', 'REJECTED'),
    supabase
      .from('tickets')
      .select(
        'id, ticket_number, title, status, priority, category, updated_at, created_at, creator_id, profiles!tickets_creator_id_fkey(full_name, email)'
      )
      .eq('division_id', id)
      .order('updated_at', { ascending: false })
      .limit(5),
    supabase
      .from('profiles')
      .select('id, full_name, email, role, status, created_at')
      .eq('division_id', id)
      .order('created_at', { ascending: false })
      .limit(10),
  ]);

  if (divisionRes.error || !divisionRes.data) {
    return null;
  }

  return {
    division: divisionRes.data,
    stats: {
      total_accounts: totalAccountsRes.count || 0,
      total_tickets: totalTicketsRes.count || 0,
      open_tickets: openRes.count || 0,
      in_progress_tickets: inProgressRes.count || 0,
      done_tickets: doneRes.count || 0,
      rejected_tickets: rejectedRes.count || 0,
    },
    recent_tickets: (recentTicketsRes.data ?? []) as TicketRow[],
    accounts: (accountsRes.data ?? []) as AccountRow[],
  };
}
