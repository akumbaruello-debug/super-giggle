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
  Timer,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { getServerT } from '@/lib/i18n/server';
import type { Translator } from '@/lib/i18n/dictionaries';

import DashboardCards from '@/components/ui/DashboardCards';
import DashboardFilters from '@/components/admin/DashboardFilters';
import { BarChart, PieChart, LineChart } from '@/components/ui/charts';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Card } from '@/components/ui/Card';
import { RecentTicketsSection } from '@/components/RecentTicketsSection';
import { ExportButton } from '@/components/ExportButton';
import type { TicketStatus, TicketPriority } from '@/lib/ticketTypes';

interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  bannedUsers: number;
  openTickets: number;
  inProgressTickets: number;
  closedTickets: number;
}

interface StatusDataPoint {
  key: string;
  label: string;
  count: number;
}

interface DivisionDataPoint {
  label: string;
  count: number;
}

interface TrendDataPoint {
  month: string;
  count: number;
}

interface WeeklyDataPoint {
  week: string;
  label: string;
  count: number;
}

interface DivisionStatusRow {
  division: string;
  OPEN: number;
  PROCESS: number;
  DONE: number;
  REJECTED: number;
  total: number;
}

interface DashboardCharts {
  ticketsByStatus: StatusDataPoint[];
  ticketsByPriority: StatusDataPoint[];
  ticketsByDivision: DivisionDataPoint[];
  divisionByStatus: DivisionStatusRow[];
  monthlyTrend: TrendDataPoint[];
  weeklyTrend: WeeklyDataPoint[];
  avgResolutionHours: number | null;
  resolvedCount: number;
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
  ticketsByPriority: [],
  ticketsByDivision: [],
  divisionByStatus: [],
  monthlyTrend: [],
  weeklyTrend: [],
  avgResolutionHours: null,
  resolvedCount: 0,
};

const EMPTY_RECENT: DashboardRecent = {
  latestTickets: [],
  latestUsers: [],
  latestAuditLogs: [],
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

type SearchParamsInput = Record<string, string | string[] | undefined>;

interface DashboardRange {
  query: string;
  from: string | null;
  to: string | null;
}

function asDateString(value: string | string[] | undefined): string | null {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return null;
  return value;
}

function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Resolves the reporting window. Default: last 30 days.
function resolveDashboardRange(searchParams: SearchParamsInput): DashboardRange {
  if (searchParams.range === 'all') {
    return { query: 'all=1', from: null, to: null };
  }

  const from = asDateString(searchParams.from);
  const to = asDateString(searchParams.to);
  if (from && to && from <= to) {
    return { query: `date_from=${from}&date_to=${to}`, from, to };
  }

  const today = new Date();
  const start = new Date();
  start.setDate(today.getDate() - 29);
  const defaultFrom = toIsoDate(start);
  const defaultTo = toIsoDate(today);
  return { query: `date_from=${defaultFrom}&date_to=${defaultTo}`, from: defaultFrom, to: defaultTo };
}

function formatHumanDate(value: string | null): string {
  if (!value || !DATE_PATTERN.test(value)) return '';
  const [, y, m, d] = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) ?? [];
  return `${Number(d)} ${MONTH_SHORT[Number(m) - 1]} ${y}`;
}

function formatPeriodLabel(range: DashboardRange, t: Translator): string {
  if (!range.from && !range.to) return t('adminDashboard.allTime');
  const from = formatHumanDate(range.from);
  const to = formatHumanDate(range.to);
  if (from && to) return `${from} – ${to}`;
  return from || to || t('adminDashboard.allTime');
}

function formatDuration(hours: number): string {
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))}m`;
  if (hours < 48) return `${Math.round(hours * 10) / 10}h`;
  const days = Math.floor(hours / 24);
  const remHours = Math.round(hours % 24);
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}

async function getData(range: DashboardRange): Promise<DashboardData> {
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
      fetch(`${origin}/api/admin/dashboard/stats?${range.query}`, fetchOpts),
      fetch(`${origin}/api/admin/dashboard/charts?${range.query}`, fetchOpts),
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

interface DashboardPageProps {
  searchParams?: Promise<SearchParamsInput>;
}

async function DashboardPage({ searchParams }: DashboardPageProps) {
  const resolvedParams = (await searchParams) ?? {};
  const range = resolveDashboardRange(resolvedParams);
  const [{ t }, data] = await Promise.all([getServerT(), getData(range)]);
  const stats = data.stats;

  const totalTickets = stats.openTickets + stats.inProgressTickets + stats.closedTickets;
  const period = formatPeriodLabel(range, t);

  const cards = [
    {
      title: t('adminDashboard.totalTickets'),
      value: totalTickets,
      description: t('adminDashboard.ticketsInPeriod'),
      accent: 'primary' as const,
      icon: <Ticket className="h-4 w-4" />,
    },
    {
      title: t('adminDashboard.openTickets'),
      value: stats.openTickets,
      description: t('adminDashboard.awaitingReview'),
      accent: 'info' as const,
      icon: <Ticket className="h-4 w-4" />,
    },
    {
      title: t('adminDashboard.inProgress'),
      value: stats.inProgressTickets,
      description: t('adminDashboard.beingWorked'),
      accent: 'warning' as const,
      icon: <Clock className="h-4 w-4" />,
    },
    {
      title: t('adminDashboard.resolved'),
      value: stats.closedTickets,
      description: t('adminDashboard.markedDone'),
      accent: 'success' as const,
      icon: <CheckCircle2 className="h-4 w-4" />,
    },
  ];

  const recentTickets = data.recent.latestTickets.slice(0, 6);

  return (
    <div className="space-y-6">
      <PageHeader refreshAction={refreshDashboard} range={range} t={t} period={period} />

      <div className="flex justify-start lg:justify-end">
        <DashboardFilters />
      </div>

      <KpiSection cards={cards} />

      <section aria-labelledby="admin-charts-heading" className="space-y-4">
        <SectionHeader
          eyebrow={t('adminDashboard.ticketOverview')}
          title={t('adminDashboard.ticketAnalytics')}
          description={t('adminDashboard.distributionDesc', { period })}
        />
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <ChartCard t={t} title={t('adminDashboard.ticketsByStatus')} empty={isEmpty(data.charts.ticketsByStatus)}>
            <PieChart data={data.charts.ticketsByStatus} title={t('adminDashboard.ticketsByStatus')} />
          </ChartCard>
          <ChartCard t={t} title={t('adminDashboard.ticketsByDivision')} empty={isEmpty(data.charts.ticketsByDivision)}>
            <BarChart data={data.charts.ticketsByDivision} title={t('adminDashboard.ticketsByDivision')} />
          </ChartCard>
          <ChartCard t={t} title={t('adminDashboard.monthlyTrend')} empty={isEmpty(data.charts.monthlyTrend)} className="lg:col-span-2">
            <LineChart data={data.charts.monthlyTrend} title={t('adminDashboard.monthlyTrend')} />
          </ChartCard>
        </div>
      </section>

      <section aria-labelledby="reporting-insights-heading" className="space-y-4">
        <SectionHeader
          eyebrow={t('adminDashboard.reportingInsights')}
          title={t('adminDashboard.servicePerformance')}
          description={t('adminDashboard.serviceDesc')}
        />
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <ChartCard t={t} title={t('adminDashboard.priorityBreakdown')} empty={isEmpty(data.charts.ticketsByPriority)}>
            <PieChart data={data.charts.ticketsByPriority} title={t('adminDashboard.priorityBreakdown')} />
          </ChartCard>
          <ChartCard
            t={t}
            title={t('adminDashboard.avgResolution')}
            empty={data.charts.resolvedCount === 0 || data.charts.avgResolutionHours === null}
          >
            <AvgResolutionContent
              avgHours={data.charts.avgResolutionHours}
              resolvedCount={data.charts.resolvedCount}
              t={t}
            />
          </ChartCard>
          <ChartCard
            t={t}
            title={t('adminDashboard.divisionStatus')}
            empty={
              data.charts.divisionByStatus.length === 0 ||
              data.charts.divisionByStatus.every((row) => row.total === 0)
            }
            className="lg:col-span-2"
          >
            <DivisionStatusTable rows={data.charts.divisionByStatus} t={t} />
          </ChartCard>
          <ChartCard t={t} title={t('adminDashboard.weeklyTrend')} empty={isEmpty(data.charts.weeklyTrend)} className="lg:col-span-2">
            <LineChart
              data={data.charts.weeklyTrend.map((week) => ({
                month: week.label,
                count: week.count,
              }))}
              title={t('adminDashboard.weeklyTrend')}
            />
          </ChartCard>
        </div>
      </section>

      <RecentTicketsSection tickets={recentTickets} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <UserOverviewCard stats={stats} latestUsers={data.recent.latestUsers} t={t} />
        <QuickActionsCard t={t} />
        <StatusBreakdownCard
          open={stats.openTickets}
          inProgress={stats.inProgressTickets}
          closed={stats.closedTickets}
          t={t}
        />
      </div>
    </div>
  );
}

export default DashboardPage;

function AvgResolutionContent({
  avgHours,
  resolvedCount,
  t,
}: {
  avgHours: number | null;
  resolvedCount: number;
  t: Translator;
}) {
  return (
    <div className="flex flex-col items-center gap-1 py-4 text-center">
      <Timer className="mb-2 h-6 w-6 text-primary" aria-hidden="true" />
      <p className="text-3xl font-semibold tabular-nums text-foreground">
        {avgHours !== null ? formatDuration(avgHours) : '—'}
      </p>
      <p className="text-sm text-muted-foreground">
        {t('adminDashboard.avgResolutionDesc')}
      </p>
      <p className="text-xs text-muted-foreground">
        {t('adminDashboard.basedOnResolved', { count: resolvedCount })}
      </p>
    </div>
  );
}

const STATUS_TONES: Record<string, string> = {
  OPEN: 'bg-status-open',
  PROCESS: 'bg-status-processing',
  DONE: 'bg-status-done',
  REJECTED: 'bg-status-rejected',
};

function DivisionStatusTable({ rows, t }: { rows: DivisionStatusRow[]; t: Translator }) {
  const columns: { key: 'OPEN' | 'PROCESS' | 'DONE' | 'REJECTED'; label: string }[] = [
    { key: 'OPEN', label: t('tickets.open') },
    { key: 'PROCESS', label: t('adminDashboard.inProgress') },
    { key: 'DONE', label: t('dashboard.resolved') },
    { key: 'REJECTED', label: t('tickets.rejected') },
  ];

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-sm">
        <thead>
          <tr className="border-b border-border-strong text-left">
            <th scope="col" className="py-2 pr-4 font-medium text-muted-foreground">
              {t('users.division')}
            </th>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className="px-3 py-2 text-right font-medium text-muted-foreground"
              >
                <span className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                  <span
                    className={cn('h-2 w-2 rounded-full', STATUS_TONES[column.key])}
                    aria-hidden="true"
                  />
                  {column.label}
                </span>
              </th>
            ))}
            <th scope="col" className="py-2 pl-4 text-right font-medium text-muted-foreground">
              {t('dashboard.total')}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border-strong/70">
          {rows.map((row) => (
            <tr key={row.division} className="transition-colors hover:bg-[var(--table-row-hover-bg)]">
              <td className="max-w-[200px] truncate py-2.5 pr-4 font-medium text-foreground">
                {row.division}
              </td>
              {columns.map((column) => (
                <td key={column.key} className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">
                  {row[column.key]}
                </td>
              ))}
              <td className="py-2.5 pl-4 text-right font-semibold tabular-nums text-foreground">
                {row.total}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PageHeader({
  refreshAction,
  range,
  t,
  period,
}: {
  refreshAction: () => Promise<void>;
  range: DashboardRange;
  t: Translator;
  period: string;
}) {
  return (
    <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5">
        <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
          {t('adminDashboard.eyebrow')}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {t('adminDashboard.title')}
        </h1>
        <p className="max-w-xl text-sm text-muted-foreground">
          {t('adminDashboard.subtitle', { period })}
        </p>
      </div>
      <div className="flex flex-wrap gap-2 sm:shrink-0">
        <form action={refreshAction}>
          <Button type="submit" variant="outline" size="sm">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {t('common.refresh')}
          </Button>
        </form>
        <ExportButton initialDateFrom={range.from ?? ''} initialDateTo={range.to ?? ''} />
        <Button asChild variant="default" size="sm">
          <Link href="/admin/tickets">
            {t('navigation.tickets')}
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
  className,
  children,
  t,
}: {
  title: string;
  empty: boolean;
  className?: string;
  children: React.ReactNode;
  t?: Translator;
}) {
  return (
    <Card className={cn("overflow-hidden", className)}>
      <div className="border-b border-border-strong px-5 py-4">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      </div>
      <div className="p-5">
        {empty ? (
          <EmptyState
            title={t ? t('adminDashboard.noData') : 'No data yet'}
            description={t ? t('adminDashboard.noDataChart') : 'There are no tickets to chart yet.'}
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
  t,
}: {
  stats: DashboardStats;
  latestUsers: RecentUser[];
  t: Translator;
}) {
  const recent = latestUsers.slice(0, 4);
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-border-strong px-5 py-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">{t('adminDashboard.userOverview')}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t('adminDashboard.userOverviewDesc', {
              total: stats.totalUsers,
              active: stats.activeUsers,
              banned: stats.bannedUsers,
            })}
          </p>
        </div>
        <Button asChild variant="ghost" size="sm" className="h-8 px-2.5 text-primary hover:bg-primary/10">
          <Link href="/admin/users">
            {t('adminDashboard.manage')}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Button>
      </div>
      <div className="p-5">
        {recent.length === 0 ? (
          <EmptyState
            title={t('adminDashboard.noUsersYet')}
            description={t('adminDashboard.noUsersYetDesc')}
            className="px-4 py-8"
          />
        ) : (
          <ul className="divide-y divide-border-strong/70">
            {recent.map((user) => (
              <li key={user.id}>
                <div className="flex items-start gap-3 rounded-md px-3 py-3 transition-colors hover:bg-[var(--table-row-hover-bg)]">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {user.full_name || user.email}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{user.email}</p>
                  </div>
                  <UserStatusPill status={user.status} t={t} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

function UserStatusPill({ status, t }: { status: RecentUser['status']; t: Translator }) {
  const map: Record<
    RecentUser['status'],
    { labelKey: string; className: string }
  > = {
    ACTIVE: { labelKey: 'users.active', className: 'user-active' },
    BANNED: { labelKey: 'users.banned', className: 'user-banned' },
    PENDING_INVITATION: { labelKey: 'users.pending', className: 'user-pending' },
    DELETED: { labelKey: 'users.deleted', className: 'user-deleted' },
  };
  const entry = map[status] ?? map.ACTIVE;
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap mt-1.5 ${entry.className}`}
    >
      {t(entry.labelKey)}
    </span>
  );
}

function QuickActionsCard({ t }: { t: Translator }) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border-strong px-5 py-4">
        <h3 className="text-sm font-semibold text-foreground">{t('adminDashboard.quickActions')}</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {t('adminDashboard.quickActionsDesc')}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-2 p-5">
        <QuickActionLink
          href="/admin/tickets"
          label={t('adminDashboard.manageTickets')}
          sub={t('adminDashboard.reviewUpdateQueue')}
        />
        <QuickActionLink
          href="/admin/users"
          label={t('adminDashboard.manageUsers')}
          sub={t('adminDashboard.inviteEditAccess')}
        />
        <QuickActionLink
          href="/admin/tickets?status=OPEN"
          label={t('adminDashboard.openQueue')}
          sub={t('adminDashboard.awaitingReviewQueue')}
        />
        <QuickActionLink
          href="/admin/tickets?status=PROCESS"
          label={t('adminDashboard.inProgressQueue')}
          sub={t('adminDashboard.currentlyWorkedQueue')}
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
  t,
}: {
  open: number;
  inProgress: number;
  closed: number;
  t: Translator;
}) {
  const total = open + inProgress + closed;
  const segments = [
    { label: t('tickets.open'), value: open, tone: 'bg-status-open' },
    { label: t('adminDashboard.inProgress'), value: inProgress, tone: 'bg-status-processing' },
    { label: t('dashboard.resolved'), value: closed, tone: 'bg-status-done' },
  ];
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border-strong px-5 py-4">
        <h3 className="text-sm font-semibold text-foreground">{t('adminDashboard.statusBreakdown')}</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">{t('adminDashboard.statusBreakdownDesc')}</p>
      </div>
      <div className="space-y-4 p-5">
        {total === 0 ? (
          <EmptyState
            title={t('adminDashboard.noTickets')}
            description={t('adminDashboard.noTicketsDesc')}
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
