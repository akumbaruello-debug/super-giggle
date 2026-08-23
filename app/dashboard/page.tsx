import Link from 'next/link';
import { ArrowRight, FileText, Ticket as TicketIcon, LayoutGrid, Clock, CheckCircle2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';

import { auth, getCurrentUser } from '@/lib/auth';
import { getUserTickets } from '@/lib/services/ticketService';
import { getServerT } from '@/lib/i18n/server';
import { createTranslator } from '@/lib/i18n/dictionaries';
import StatisticCard from '@/components/ui/StatisticCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import { relativeTime } from '@/lib/ticketPresentation';
import { CreateTicketButton } from '@/components/CreateTicketButton';
import type { TicketStatus, TicketPriority } from '@/lib/ticketTypes';

export const dynamic = 'force-dynamic';

async function loadDashboardData() {
  const session = await auth();
  if (!session) return null;
  try {
    const currentUser = await getCurrentUser();
    const profileId = currentUser?.id ?? session.user.id;
    const tickets = await getUserTickets(profileId);
    return { tickets, error: false };
  } catch {
    return { tickets: [], error: true };
  }
}

const statusToBadge: Record<TicketStatus, 'open' | 'in_progress' | 'resolved' | 'closed'> = {
  OPEN: 'open',
  PROCESS: 'in_progress',
  DONE: 'resolved',
  REJECTED: 'closed',
};

const priorityToBadge: Record<TicketPriority, 'low' | 'medium' | 'high' | 'critical'> = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  URGENT: 'critical',
};

type Ticket = {
  id: string;
  ticket_number: string;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  updated_at: string;
};

export default async function DashboardHomePage() {
  const session = await auth();
  if (!session) redirect('/login');

  const data = await loadDashboardData();
  if (!data) redirect('/login');

  const tickets = data.tickets;
  const error = data.error;

  return (
    <DashboardShell tickets={tickets} error={error} />
  );
}

async function DashboardShell({ tickets, error }: { tickets: Ticket[]; error: boolean }) {
  const { t } = await getServerT();
  const total = tickets.length;
  const openCount = tickets.filter((t) => t.status === 'OPEN').length;
  const inProgressCount = tickets.filter((t) => t.status === 'PROCESS').length;
  const resolvedCount = tickets.filter((t) => t.status === 'DONE' || t.status === 'REJECTED').length;
  const recent = [...tickets]
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .slice(0, 5);

  return (
    <div className="space-y-6 md:space-y-8">
      <DashboardHeader t={t} />

      <StatsSection
        total={total}
        open={openCount}
        inProgress={inProgressCount}
        resolved={resolvedCount}
        t={t}
      />

      <RecentTicketsSection tickets={tickets} recent={recent} error={error} t={t} />
    </div>
  );
}

type TFn = ReturnType<typeof createTranslator>;

function DashboardHeader({ t }: { t: TFn }) {
  return (
    <section className="page-header">
      <div>
        <p className="eyebrow">{t('dashboard.eyebrow')}</p>
        <h1>{t('dashboard.title')}</h1>
        <p>{t('dashboard.subtitle')}</p>
      </div>
      <div>
        <CreateTicketButton size="sm" />
      </div>
    </section>
  );
}

function StatsSection({
  total,
  open,
  inProgress,
  resolved,
  t,
}: {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  t: TFn;
}) {
  const cards: {
    label: string;
    value: number;
    description: string;
    icon: ReactNode;
    accent: 'primary' | 'info' | 'warning' | 'success';
  }[] = [
    { label: t('dashboard.total'), value: total, description: t('dashboard.allRequests'), icon: <LayoutGrid className="h-4 w-4" />, accent: 'primary' },
    { label: t('dashboard.open'), value: open, description: t('dashboard.awaitingPickup'), icon: <TicketIcon className="h-4 w-4" />, accent: 'info' },
    { label: t('dashboard.inProgress'), value: inProgress, description: t('dashboard.currentlyWorked'), icon: <Clock className="h-4 w-4" />, accent: 'warning' },
    { label: t('dashboard.resolved'), value: resolved, description: t('dashboard.completedOrClosed'), icon: <CheckCircle2 className="h-4 w-4" />, accent: 'success' },
  ];

  return (
    <section aria-labelledby="overview-heading">
      <h2 id="overview-heading" className="sr-only">
        Ticket overview statistics
      </h2>
      <div className="kpi-grid">
        {cards.map((c) => (
          <StatisticCard
            key={c.label}
            title={c.label}
            value={c.value}
            description={c.description}
            icon={c.icon}
            accent={c.accent}
          />
        ))}
      </div>
    </section>
  );
}

function RecentTicketsSection({
  tickets,
  recent,
  error,
  t,
}: {
  tickets: Ticket[];
  recent: Ticket[];
  error: boolean;
  t: TFn;
}) {
  return (
    <section className="section">
      <div className="section-head">
        <div className="left">
          <h2 className="section-title">{t('dashboard.recentTickets')}</h2>
        </div>
        <Button asChild variant="ghost" size="sm" className="text-primary">
          <Link href="/dashboard/tickets">
            {t('common.viewAll')}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>

      <div className="card">
        <div className="card-content">
          {error ? (
            <ErrorState title={t('dashboard.couldntLoad')} message={t('dashboard.tryAgain')} />
          ) : tickets.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title={t('dashboard.noTicketsYet')}
              description={t('dashboard.noTicketsDesc')}
              action={
                <CreateTicketButton size="sm" />
              }
              className="py-8"
            />
          ) : (
            <ul className="divide">
              {recent.map((ticket) => (
                <li key={ticket.id}>
                  <Link
                    href={`/dashboard/tickets/${ticket.id}`}
                    className="recent-link"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {ticket.title}
                      </p>
                      <div className="mt-1 flex items-center gap-2 flex-wrap">
                        <span className="recent-meta">
                          {ticket.ticket_number}
                        </span>
                        <span className="dot-sep" aria-hidden="true">
                          ·
                        </span>
                        <StatusBadge status={statusToBadge[ticket.status as TicketStatus]} />
                        <PriorityBadge priority={priorityToBadge[ticket.priority as TicketPriority]} />
                        <span className="dot-sep" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {t('tickets.updated')} {relativeTime(ticket.updated_at)}
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
