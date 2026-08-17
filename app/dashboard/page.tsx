import Link from 'next/link';
import { ArrowRight, FileText, Ticket as TicketIcon, LayoutGrid, Clock, CheckCircle2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';

import { auth, getCurrentUser } from '@/lib/auth';
import { getUserTickets } from '@/lib/services/ticketService';
import StatisticCard from '@/components/ui/StatisticCard';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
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

function DashboardShell({ tickets, error }: { tickets: Ticket[]; error: boolean }) {
  const total = tickets.length;
  const openCount = tickets.filter((t) => t.status === 'OPEN').length;
  const inProgressCount = tickets.filter((t) => t.status === 'PROCESS').length;
  const resolvedCount = tickets.filter((t) => t.status === 'DONE' || t.status === 'REJECTED').length;
  const recent = [...tickets]
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .slice(0, 5);

  return (
    <div className="space-y-6 md:space-y-8">
      <DashboardHeader />

      <StatsSection
        total={total}
        open={openCount}
        inProgress={inProgressCount}
        resolved={resolvedCount}
      />

      <RecentTicketsSection tickets={tickets} recent={recent} error={error} />
    </div>
  );
}

function DashboardHeader() {
  return (
    <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5">
        <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
          IT Service Desk
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Dashboard
        </h1>
        <p className="max-w-xl text-sm text-muted-foreground">
          View your ticket workload and get to your most recent requests quickly.
        </p>
      </div>
      <div className="sm:shrink-0">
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
}: {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
}) {
  const cards: {
    label: string;
    value: number;
    icon: ReactNode;
    accent: 'primary' | 'info' | 'warning' | 'success';
  }[] = [
    { label: 'Total', value: total, icon: <LayoutGrid className="h-4 w-4" />, accent: 'primary' },
    { label: 'Open', value: open, icon: <TicketIcon className="h-4 w-4" />, accent: 'info' },
    { label: 'In progress', value: inProgress, icon: <Clock className="h-4 w-4" />, accent: 'warning' },
    { label: 'Resolved', value: resolved, icon: <CheckCircle2 className="h-4 w-4" />, accent: 'success' },
  ];

  return (
    <section aria-labelledby="overview-heading">
      <h2 id="overview-heading" className="sr-only">
        Ticket overview statistics
      </h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <StatisticCard
            key={c.label}
            title={c.label}
            value={c.value}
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
}: {
  tickets: Ticket[];
  recent: Ticket[];
  error: boolean;
}) {
  return (
    <section aria-labelledby="recent-heading" className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 id="recent-heading" className="text-lg font-semibold text-foreground">
          Recent tickets
        </h2>
        <Button asChild variant="ghost" size="sm" className="text-primary hover:text-primary">
          <Link href="/dashboard/tickets">
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>

      <Card className="border-border-strong shadow-sm">
        <CardContent className="p-2 sm:p-3">
          {error ? (
            <ErrorState title="Couldn't load tickets" message="Please try again in a moment." />
          ) : tickets.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title="You don't have any tickets yet"
              description="When you create a ticket, it will appear here for quick access."
              action={
                <CreateTicketButton size="sm" />
              }
              className="py-8"
            />
          ) : (
            <ul className="divide-y divide-border-strong">
              {recent.map((ticket) => (
                <li key={ticket.id}>
                  <Link
                    href={`/dashboard/tickets/${ticket.id}`}
                    className="group flex items-center gap-3 rounded-md px-3 py-3 text-left transition-colors hover:bg-blue-50/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-muted-foreground">
                          {ticket.ticket_number}
                        </span>
                        <span className="text-muted-foreground" aria-hidden="true">
                          ·
                        </span>
                        <StatusBadge status={statusToBadge[ticket.status as TicketStatus]} />
                        <PriorityBadge priority={priorityToBadge[ticket.priority as TicketPriority]} />
                      </div>
                      <p className="mt-1 truncate text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                        {ticket.title}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Updated {relativeTime(ticket.updated_at)}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground/60 group-hover:text-primary transition-colors" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
