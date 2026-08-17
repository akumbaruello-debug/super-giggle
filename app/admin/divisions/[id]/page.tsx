import { notFound } from 'next/navigation';
import Link from 'next/link';
import {
  Users,
  Ticket,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  CircleAlert,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Badge, StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table';
import { Avatar, AvatarFallback } from '@/components/ui/Avatar';
import { relativeTime } from '@/lib/ticketPresentation';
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
        <BackLink />
        <Card>
          <CardContent className="py-12">
            <ErrorState
              title="Division not found"
              message="The division you are looking for does not exist or has been removed."
              action={
                <Button asChild variant="outline" size="sm">
                  <Link href="/admin/divisions">Back to divisions</Link>
                </Button>
              }
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  const { division, stats, recent_tickets, accounts } = data;
  const referenced = stats.total_accounts > 0 || stats.total_tickets > 0;

  return (
    <div className="space-y-6 sm:space-y-8">
      <BackLink />

      <DivisionHeader
        id={division.id}
        name={division.name}
        description={division.description}
        userCount={stats.total_accounts}
        ticketCount={stats.total_tickets}
        referenced={referenced}
      />

      <SummaryStats stats={stats} />

      <RecentTicketsSection
        tickets={recent_tickets}
        divisionId={division.id}
      />

      <AccountsSection
        accounts={accounts}
        divisionId={division.id}
        divisionName={division.name}
      />
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/admin/divisions"
      className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      Divisions
    </Link>
  );
}

function DivisionHeader({
  id,
  name,
  description,
  userCount,
  ticketCount,
  referenced,
}: {
  id: string;
  name: string;
  description: string | null;
  userCount: number;
  ticketCount: number;
  referenced: boolean;
}) {
  const initials = buildInitials(name);

  return (
    <section className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex items-start gap-4">
        <div
          aria-hidden="true"
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-border bg-primary/10 text-lg font-semibold text-primary"
        >
          {initials}
        </div>
        <div className="min-w-0 space-y-1">
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
            DIVISION
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {name}
          </h1>
          {description ? (
            <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>
          ) : (
            <p className="max-w-2xl text-sm text-muted-foreground">
              Organizational division
            </p>
          )}
          <p className="text-xs text-muted-foreground tabular-nums">
            {userCount} {userCount === 1 ? 'account' : 'accounts'} · {ticketCount} {ticketCount === 1 ? 'ticket' : 'tickets'}
          </p>
        </div>
      </div>
      <DivisionActions
        divisionId={id}
        divisionName={name}
        userCount={userCount}
        ticketCount={ticketCount}
        referenced={referenced}
      />
    </section>
  );
}

function SummaryStats({ stats }: { stats: DivisionStats }) {
  const items = [
    {
      label: 'Total accounts',
      value: stats.total_accounts,
      icon: <Users className="h-4 w-4" />,
      tone: 'primary' as const,
    },
    {
      label: 'Total tickets',
      value: stats.total_tickets,
      icon: <Ticket className="h-4 w-4" />,
      tone: 'muted' as const,
    },
    {
      label: 'Open',
      value: stats.open_tickets,
      icon: <CircleAlert className="h-4 w-4" />,
      tone: 'warning' as const,
    },
    {
      label: 'In progress',
      value: stats.in_progress_tickets,
      icon: <Clock className="h-4 w-4" />,
      tone: 'info' as const,
    },
    {
      label: 'Resolved',
      value: stats.done_tickets,
      icon: <CheckCircle2 className="h-4 w-4" />,
      tone: 'success' as const,
    },
    {
      label: 'Closed',
      value: stats.rejected_tickets,
      icon: <XCircle className="h-4 w-4" />,
      tone: 'muted' as const,
    },
  ];

  return (
    <section
      aria-label="Division summary"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
    >
      {items.map((item) => (
        <Card key={item.label} className="overflow-hidden">
          <div className="flex items-start gap-3 p-4">
            <div
              className={cnToneIcon(item.tone)}
              aria-hidden="true"
            >
              {item.icon}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                {item.label}
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
                {item.value}
              </p>
            </div>
          </div>
        </Card>
      ))}
    </section>
  );
}

function cnToneIcon(tone: 'primary' | 'muted' | 'warning' | 'info' | 'success'): string {
  switch (tone) {
    case 'primary':
      return 'flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary';
    case 'warning':
      return 'flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-warning/15 text-warning-fg';
    case 'info':
      return 'flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-info/15 text-info';
    case 'success':
      return 'flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-success/15 text-success';
    default:
      return 'flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground';
  }
}

function RecentTicketsSection({
  tickets,
  divisionId,
}: {
  tickets: TicketRow[];
  divisionId: string;
}) {
  return (
    <section aria-labelledby="recent-tickets-heading" className="space-y-4">
      <SectionHeading
        eyebrow="ACTIVITY"
        title="Recent tickets"
        description="Most recently updated tickets in this division."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href={`/admin/tickets?division_id=${divisionId}`}>
              View all tickets
            </Link>
          </Button>
        }
      />
      <Card className="overflow-hidden">
        {tickets.length === 0 ? (
          <EmptyState
            icon={<Ticket className="h-5 w-5" />}
            title="No tickets yet"
            description="Tickets raised by accounts in this division will appear here."
            className="px-6 py-12"
          />
        ) : (
          <>
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-40">Ticket</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead className="w-32">Status</TableHead>
                    <TableHead className="w-28">Priority</TableHead>
                    <TableHead className="w-28 text-right">Updated</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tickets.map((ticket) => (
                    <TableRow key={ticket.id}>
                      <TableCell className="py-3">
                        <span className="inline-flex items-center rounded-md border border-border bg-muted/40 px-2 py-0.5 font-mono text-[11px] font-medium text-foreground/80">
                          {ticket.ticket_number}
                        </span>
                      </TableCell>
                      <TableCell className="py-3">
                        <Link
                          href={`/admin/tickets/${ticket.id}`}
                          className="line-clamp-1 text-sm font-medium text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                        >
                          {ticket.title}
                        </Link>
                        {ticket.profiles?.full_name ? (
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {ticket.profiles.full_name}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="py-3">
                        <StatusBadge status={STAT_BADGE_MAP[ticket.status]} />
                      </TableCell>
                      <TableCell className="py-3">
                        <PriorityBadge priority={PRIORITY_BADGE_MAP[ticket.priority]} />
                      </TableCell>
                      <TableCell className="py-3 text-right text-xs text-muted-foreground whitespace-nowrap">
                        {relativeTime(ticket.updated_at)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <ul className="space-y-2 p-3 md:hidden">
              {tickets.map((ticket) => (
                <li key={ticket.id}>
                  <Link
                    href={`/admin/tickets/${ticket.id}`}
                    className="block rounded-lg border border-border bg-card p-3 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center rounded-md border border-border bg-muted/40 px-2 py-0.5 font-mono text-[11px] font-medium text-foreground/80">
                        {ticket.ticket_number}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {relativeTime(ticket.updated_at)}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-semibold leading-snug text-foreground line-clamp-2">
                      {ticket.title}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={STAT_BADGE_MAP[ticket.status]} />
                      <PriorityBadge priority={PRIORITY_BADGE_MAP[ticket.priority]} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </section>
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
    <section aria-labelledby="accounts-heading" className="space-y-4">
      <SectionHeading
        eyebrow="PEOPLE"
        title={`Accounts (${accounts.length})`}
        description="Helpdesk accounts associated with this division."
        action={<AddAccountButton divisionId={divisionId} divisionName={divisionName} />}
      />
      <Card className="overflow-hidden">
        {accounts.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="No accounts assigned to this division."
            description="Assign helpdesk accounts to this division using the button below."
            action={<AddAccountButton divisionId={divisionId} divisionName={divisionName} />}
            className="px-6 py-12"
          />
        ) : (
          <>
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Account</TableHead>
                    <TableHead className="w-40">Email</TableHead>
                    <TableHead className="w-28">Role</TableHead>
                    <TableHead className="w-32">Status</TableHead>
                    <TableHead className="w-32 text-right">Added</TableHead>
                    <TableHead className="w-28 text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {accounts.map((account) => {
                    const initials = buildInitials(account.full_name || account.email);
                    return (
                      <TableRow key={account.id}>
                        <TableCell className="py-3">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="text-[11px] font-semibold text-muted-foreground">
                                {initials}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-sm font-medium text-foreground">
                              {account.full_name || account.email}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="py-3 text-xs text-muted-foreground">
                          {account.email}
                        </TableCell>
                        <TableCell className="py-3">
                          <Badge variant={account.role === 'ADMIN' ? 'default' : 'outline'}>
                            {account.role === 'ADMIN' ? 'Admin' : 'User'}
                          </Badge>
                        </TableCell>
                        <TableCell className="py-3">
                          <AccountStatusBadge status={account.status} />
                        </TableCell>
                        <TableCell className="py-3 text-right text-xs text-muted-foreground whitespace-nowrap">
                          {relativeTime(account.created_at)}
                        </TableCell>
                        <TableCell className="py-3 text-center">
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
                    <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
                      <Avatar className="h-9 w-9">
                        <AvatarFallback className="text-[11px] font-semibold text-muted-foreground">
                          {initials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {account.full_name || account.email}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">{account.email}</p>
                        <AccountStatusBadge status={account.status} />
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
    </section>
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
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${entry.className}`}
    >
      {entry.label}
    </span>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5">
        <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
          {eyebrow}
        </p>
        <h2 className="text-lg font-semibold tracking-tight text-foreground">{title}</h2>
        {description && (
          <p className="max-w-xl text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {action}
    </div>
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
