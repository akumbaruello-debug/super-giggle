import Link from 'next/link';
import { cookies } from 'next/headers';
import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import {
  ArrowRight,
  RefreshCw,
  Ticket,
  Clock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

import DashboardCards from '@/components/ui/DashboardCards';
import { BarChart, PieChart, LineChart } from '@/components/ui/charts';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Card } from '@/components/ui/Card';
import { RecentTicketsSection } from '@/components/RecentTicketsSection';
import { relativeTime } from '@/lib/ticketPresentation';
import type { TicketStatus, TicketPriority } from '@/lib/ticketTypes';

interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  bannedUsers: number;
  openTickets: number;
  inProgressTickets: number;
  closedTickets: number;
}

interface DashboardCharts {
  ticketsByStatus: Array<{ key: string; label: string; count: number }>;
  ticketsByDivision: Array<{ label: string; count: number }>;
  monthlyTrend: Array<{ month: string; count: number }>;
}

interface RecentTicket {
  id: string;
  ticket_number: string;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  updated_at: string;
  created_at: string;
  last_update_at?: string;
  last_update_message?: string;
  last_update_by?: string;
  last_update_by_email?: string;
  profiles?: { full_name?: string; email?: string } | null;
}

interface RecentUser {
  id: string;
  full_name: string;
  email: string;
  status: 'ACTIVE' | 'BANNED' | 'PENDING_INVITATION' | 'DELETED';
  role: 'ADMIN' | 'USER';
  created_at: string;
}

interface DashboardRecent {
  latestTickets: RecentTicket[];
  latestUsers: RecentUser[];
  latestAuditLogs: Array<Record<string, unknown>>;
}

interface DashboardData {
  stats: DashboardStats;
  charts: DashboardCharts;
  recent: DashboardRecent;
}

const EMPTY_STATS: DashboardStats = {
  totalUsers: 0,
  activeUsers: 0,
  bannedUsers: 0,
  openTickets: 0,
  inProgressTickets: 0,
  closedTickets: 0,
};

const EMPTY_CHARTS: DashboardCharts = {
  ticketsByStatus: [],
  ticketsByDivision: [],
  monthlyTrend: [],
};

const EMPTY_RECENT: DashboardRecent = {
  latestTickets: [],
  latestUsers: [],
  latestAuditLogs: [],
};

async function getData(): Promise<DashboardData> {
  const cookieStore = await cookies();
  const headerStore = await headers();
  const cookieHeader = cookieStore
    .getAll()
    .map(({ name, value }) => `${name}=${value}`)
    .join('; ');
  const host = headerStore.get('host') ?? 'localhost:3000';
  const protocol = headerStore.get('x-forwarded-proto') ?? 'http';
  const origin = process.env.NEXT_PUBLIC_APP_URL || `${protocol}://${host}`;

  const fetchOpts: RequestInit = {
    cache: 'no-store',
    headers: cookieHeader ? { cookie: cookieHeader } : {},
  };

  try {
    const [statsRes, chartsRes, recentRes] = await Promise.all([
      fetch(`${origin}/api/admin/dashboard/stats`, fetchOpts),
      fetch(`${origin}/api/admin/dashboard/charts`, fetchOpts),
      fetch(`${origin}/api/admin/dashboard/recent`, fetchOpts),
    ]);

    const [statsData, chartsData, recentData] = await Promise.all([
      statsRes.json().catch(() => ({})),
      chartsRes.json().catch(() => ({})),
      recentRes.json().catch(() => ({})),
    ]);

    return {
      stats: statsData?.data ?? EMPTY_STATS,
      charts: chartsData?.data ?? EMPTY_CHARTS,
      recent: recentData?.data ?? EMPTY_RECENT,
    };
  } catch {
    return { stats: EMPTY_STATS, charts: EMPTY_CHARTS, recent: EMPTY_RECENT };
  }
}

async function refreshDashboard() {
  'use server';
  revalidatePath('/admin/dashboard');
}

async function DashboardPage() {
  const data = await getData();
  const stats = data.stats;

  const totalTickets = stats.openTickets + stats.inProgressTickets + stats.closedTickets;

  const cards = [
    {
      title: 'Total Tickets',
      value: totalTickets,
      description: 'All tickets in the system',
      accent: 'primary' as const,
      icon: <Ticket className="h-4 w-4" />,
    },
    {
      title: 'Open Tickets',
      value: stats.openTickets,
      description: 'New tickets awaiting review',
      accent: 'info' as const,
      icon: <Ticket className="h-4 w-4" />,
    },
    {
      title: 'In Progress',
      value: stats.inProgressTickets,
      description: 'Tickets being worked on',
      accent: 'warning' as const,
      icon: <Clock className="h-4 w-4" />,
    },
    {
      title: 'Resolved',
      value: stats.closedTickets,
      description: 'Tickets marked done',
      accent: 'success' as const,
      icon: <CheckCircle2 className="h-4 w-4" />,
    },
  ];

  const needsAttention = stats.openTickets + stats.inProgressTickets;
  const recentTickets = data.recent.latestTickets.slice(0, 6);

  return (
    <div className="space-y-8 md:space-y-10">
      <PageHeader refreshAction={refreshDashboard} needsAttention={needsAttention} />

      <KpiSection cards={cards} />

      <NeedsAttentionBanner count={needsAttention} />

      <section aria-labelledby="admin-charts-heading" className="space-y-4">
        <SectionHeader
          eyebrow="TICKET OVERVIEW"
          title="Ticket analytics"
          description="Distribution of tickets across statuses, divisions, and time."
        />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <ChartCard title="Tickets by status" empty={isEmpty(data.charts.ticketsByStatus)}>
            <PieChart data={data.charts.ticketsByStatus} title="Tickets by status" />
          </ChartCard>
          <ChartCard title="Tickets by division" empty={isEmpty(data.charts.ticketsByDivision)}>
            <BarChart data={data.charts.ticketsByDivision} title="Tickets by division" />
          </ChartCard>
          <ChartCard title="Monthly ticket trend" empty={isEmpty(data.charts.monthlyTrend)}>
            <LineChart data={data.charts.monthlyTrend} title="Monthly ticket trend" />
          </ChartCard>
        </div>
      </section>

      <RecentTicketsSection tickets={recentTickets} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <UserOverviewCard stats={stats} latestUsers={data.recent.latestUsers} />
        <QuickActionsCard />
        <StatusBreakdownCard
          open={stats.openTickets}
          inProgress={stats.inProgressTickets}
          closed={stats.closedTickets}
        />
      </div>
    </div>
  );
}

export default DashboardPage;

function PageHeader({
  refreshAction,
  needsAttention,
}: {
  refreshAction: () => Promise<void>;
  needsAttention: number;
}) {
  return (
    <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5">
        <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
          ADMIN OVERVIEW
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Admin overview
        </h1>
        <p className="max-w-xl text-sm text-muted-foreground">
          Operational snapshot of tickets, users, and platform health.
          {needsAttention > 0
            ? ` ${needsAttention} ticket${needsAttention === 1 ? '' : 's'} need attention.`
            : ''}
        </p>
      </div>
      <div className="flex flex-wrap gap-2 sm:shrink-0">
        <form action={refreshAction}>
          <Button type="submit" variant="outline" size="sm">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </Button>
        </form>
        <Button asChild variant="default" size="sm">
          <Link href="/admin/tickets">
            View tickets
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </section>
  );
}

interface KpiCard {
  title: string;
  value: number;
  description: string;
  accent: 'primary' | 'success' | 'danger' | 'info' | 'warning' | 'muted';
  icon: React.ReactNode;
}

function KpiSection({ cards }: { cards: KpiCard[] }) {
  return (
    <section aria-labelledby="admin-stats-heading">
      <h2 id="admin-stats-heading" className="sr-only">
        Platform statistics
      </h2>
      <DashboardCards cards={cards} />
    </section>
  );
}

function NeedsAttentionBanner({ count }: { count: number }) {
  if (count === 0) {
    return (
      <section className="flex items-start gap-3 rounded-xl border border-success-border bg-success-bg px-4 py-3.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-success/15 text-success">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">All clear</p>
          <p className="text-xs text-muted-foreground">No open or in-progress tickets right now.</p>
        </div>
      </section>
    );
  }
  return (
    <section className="flex flex-col gap-3 rounded-xl border border-warning-border bg-warning-bg px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-warning/15 text-warning-fg">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">
            {count} ticket{count === 1 ? '' : 's'} need{count === 1 ? 's' : ''} attention
          </p>
          <p className="text-xs text-muted-foreground">
            Open and in-progress tickets that may require review or assignment.
          </p>
        </div>
      </div>
      <Button asChild variant="outline" size="sm" className="sm:shrink-0">
        <Link href="/admin/tickets?status=OPEN">
          Review now
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </Button>
    </section>
  );
}

function SectionHeader({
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

function ChartCard({
  title,
  empty,
  children,
}: {
  title: string;
  empty: boolean;
  children: React.ReactNode;
}) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border-strong px-5 py-4">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      </div>
      <div className="p-4 sm:p-5">
        {empty ? (
          <EmptyState
            title="No data yet"
            description="There are no tickets to chart yet."
            className="py-6"
          />
        ) : (
          children
        )}
      </div>
    </Card>
  );
}

function UserOverviewCard({
  stats,
  latestUsers,
}: {
  stats: DashboardStats;
  latestUsers: RecentUser[];
}) {
  const recent = latestUsers.slice(0, 4);
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-border-strong px-5 py-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">User overview</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {stats.totalUsers} total · {stats.activeUsers} active · {stats.bannedUsers} banned
          </p>
        </div>
        <Button asChild variant="ghost" size="sm" className="h-8 px-2.5 text-primary hover:bg-primary/10">
          <Link href="/admin/users">
            Manage
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Button>
      </div>
      <div className="px-2 py-2">
        {recent.length === 0 ? (
          <EmptyState
            title="No users yet"
            description="New users will appear here once invited."
            className="px-4 py-8"
          />
        ) : (
          <ul className="divide-y divide-border-strong/70">
            {recent.map((user) => (
              <li key={user.id}>
                <div className="flex items-start gap-3 rounded-md px-3 py-3 transition-colors hover:bg-blue-50/30">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {user.full_name || user.email}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{user.email}</p>
                  </div>
                  <UserStatusPill status={user.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

function UserStatusPill({ status }: { status: RecentUser['status'] }) {
  const map: Record<
    RecentUser['status'],
    { label: string; className: string }
  > = {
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

function QuickActionsCard() {
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border-strong px-5 py-4">
        <h3 className="text-sm font-semibold text-foreground">Quick actions</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Jump straight to common admin tasks.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-2 p-3">
        <QuickActionLink
          href="/admin/tickets"
          label="Manage tickets"
          sub="Review and update ticket queue"
        />
        <QuickActionLink
          href="/admin/users"
          label="Manage users"
          sub="Invite, edit, or change access"
        />
        <QuickActionLink
          href="/admin/tickets?status=OPEN"
          label="Open ticket queue"
          sub="Tickets awaiting review"
        />
        <QuickActionLink
          href="/admin/tickets?status=PROCESS"
          label="In-progress queue"
          sub="Tickets currently being worked on"
        />
      </div>
    </Card>
  );
}

function QuickActionLink({
  href,
  label,
  sub,
}: {
  href: string;
  label: string;
  sub: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-3 transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground group-hover:text-primary">{label}</p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">{sub}</p>
      </div>
      <ArrowRight
        className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary"
        aria-hidden="true"
      />
    </Link>
  );
}

function StatusBreakdownCard({
  open,
  inProgress,
  closed,
}: {
  open: number;
  inProgress: number;
  closed: number;
}) {
  const total = open + inProgress + closed;
  const segments = [
    { label: 'Open', value: open, tone: 'bg-status-open' },
    { label: 'In Progress', value: inProgress, tone: 'bg-status-processing' },
    { label: 'Resolved', value: closed, tone: 'bg-status-done' },
  ];
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border-strong px-5 py-4">
        <h3 className="text-sm font-semibold text-foreground">Status breakdown</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">Share of tickets by status.</p>
      </div>
      <div className="space-y-4 p-5">
        {total === 0 ? (
          <EmptyState
            title="No tickets"
            description="No ticket data to display."
            className="py-6"
          />
        ) : (
          <>
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
              {segments.map((s) => (
                <div
                  key={s.label}
                  className={s.tone}
                  style={{ width: `${(s.value / total) * 100}%` }}
                  aria-hidden="true"
                />
              ))}
            </div>
            <ul className="space-y-2">
              {segments.map((s) => (
                <li key={s.label} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <span className={`h-2 w-2 rounded-full ${s.tone}`} aria-hidden="true" />
                    {s.label}
                  </span>
                  <span className="tabular-nums font-medium text-foreground">
                    {s.value}
                    <span className="ml-1 text-xs text-muted-foreground">
                      ({Math.round((s.value / total) * 100)}%)
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Card>
  );
}

function isEmpty(arr: Array<{ count: number }>): boolean {
  return arr.length === 0 || arr.every((entry) => entry.count === 0);
}
