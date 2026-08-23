import Link from 'next/link';
import { ArrowLeft, Calendar, Clock, Inbox } from 'lucide-react';

import { auth, getCurrentUser } from '@/lib/auth';
import { getTicketWithDetails } from '@/lib/services/ticketService';
import { Card, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge';
import { Avatar, AvatarFallback } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { AttachmentPreview } from '@/components/AttachmentPreview';
import { formatDate } from '@/lib/ticketPresentation';
import type { TicketStatus, TicketPriority } from '@/lib/ticketTypes';

export const dynamic = 'force-dynamic';

interface RouteParams {
  params: Promise<{ id: string }>;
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

export default async function TicketDetailPage({ params }: RouteParams) {
  const session = await auth();
  if (!session) return null;

  const { id } = await params;

  let ticket: Awaited<ReturnType<typeof getTicketWithDetails>> | null = null;
  let loadError: string | null = null;

  const currentUser = await getCurrentUser();

  try {
    ticket = await getTicketWithDetails(id);
  } catch {
    loadError = "We couldn't load this ticket. Please try again in a moment.";
  }

  if (!ticket) {
    return (
      <div className="space-y-4">
        <Button asChild variant="outline" size="sm" className="w-fit">
          <Link href="/dashboard/tickets">
            <ArrowLeft className="h-3.5 w-3.5" />
            My tickets
          </Link>
        </Button>
        <Card>
          <CardBody className="py-12">
            {loadError ? (
              <ErrorState title="Couldn't load ticket" message={loadError} />
            ) : (
              <EmptyState
                icon={<Inbox className="h-6 w-6" />}
                title="Ticket not available"
                description="This ticket may have been removed or you may not have access."
                action={
                  <Button asChild variant="outline" size="sm">
                    <Link href="/dashboard/tickets">Return to my tickets</Link>
                  </Button>
                }
              />
            )}
          </CardBody>
        </Card>
      </div>
    );
  }

  if (ticket.creator_id !== currentUser?.id) {
    return (
      <div className="space-y-4">
        <Button asChild variant="outline" size="sm" className="w-fit">
          <Link href="/dashboard/tickets">
            <ArrowLeft className="h-3.5 w-3.5" />
            My tickets
          </Link>
        </Button>
        <Card>
          <CardBody className="py-12">
            <ErrorState title="Access denied" message="You do not have access to this ticket." />
          </CardBody>
        </Card>
      </div>
    );
  }

  const creatorInitial = (ticket.creator_name || ticket.creator_email || '?').charAt(0).toUpperCase();

  return (
    <div>
      <section className="mb-4">
        <Button asChild variant="outline" size="sm" className="w-fit">
          <Link href="/dashboard/tickets">
            <ArrowLeft className="h-3.5 w-3.5" />
            My tickets
          </Link>
        </Button>
      </section>

      <section className="mb-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="ticket-num">{ticket.ticket_number}</span>
          <StatusBadge status={statusToBadge[ticket.status as TicketStatus]} />
          <PriorityBadge priority={priorityToBadge[ticket.priority as TicketPriority]} />
        </div>

        <h1 className="m-0 mb-2 text-2xl font-semibold tracking-[-0.015em] text-foreground">
          {ticket.title}
        </h1>

        <p className="m-0 text-sm text-muted-foreground">
          Submitted{' '}
          <span className="font-medium text-foreground/80">
            {formatDate(ticket.created_at, true)}
          </span>
          {ticket.division_name ? (
            <>
              <span className="dot-sep"> · </span>
              <span className="font-medium text-foreground/80">{ticket.division_name}</span>
            </>
          ) : null}
        </p>
      </section>

      <div className="detail-grid !gap-6">
        {/* Main column */}
        <div className="flex min-w-0 flex-col gap-8">
          <section>
            <h2 className="section-h2 mb-1">Description</h2>
            <p className="mb-3 text-xs text-muted-foreground">The full request as submitted.</p>
            <p className="m-0 whitespace-pre-wrap text-sm leading-[1.7] text-foreground">
              {ticket.description}
            </p>
          </section>

          <section>
            <h2 className="section-h2 mb-1">Attachments</h2>
            <p className="mb-3 text-xs text-muted-foreground">Files attached to this ticket.</p>
            <AttachmentPreview ticketId={ticket.id} />
          </section>
        </div>

        {/* Sidebar */}
        <aside className="flex min-w-0 flex-col gap-6">
          <div className="card">
            <div className="card-header">
              <h3>Requester</h3>
              <p>Person who raised this ticket.</p>
            </div>
            <div className="card-body flex items-center gap-3">
              <Avatar size="md" className="bg-[var(--brand-mark-bg)] text-primary">
                <AvatarFallback>{creatorInitial}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="m-0 truncate text-base font-semibold text-foreground">
                  {ticket.creator_name || 'Unknown'}
                </p>
                <p className="m-0 mt-1 truncate text-[13px] text-muted-foreground">
                  {ticket.creator_email}
                </p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3>Details</h3>
            </div>
            <div className="card-body">
              <dl className="m-0 flex flex-col gap-3">
                <div className="detail-row">
                  <dt>Status</dt>
                  <dd><StatusBadge status={statusToBadge[ticket.status as TicketStatus]} /></dd>
                </div>
                <div className="detail-row">
                  <dt>Priority</dt>
                  <dd><PriorityBadge priority={priorityToBadge[ticket.priority as TicketPriority]} /></dd>
                </div>
                {ticket.division_name && (
                  <div className="detail-row">
                    <dt>Division</dt>
                    <dd className="text-sm text-foreground">{ticket.division_name}</dd>
                  </div>
                )}
              </dl>
              <hr className="divider" />
              <dl className="m-0 flex flex-col gap-3">
                <div className="detail-row">
                  <dt>Created</dt>
                  <dd className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Calendar width={14} height={14} />
                    {formatDate(ticket.created_at, true)}
                  </dd>
                </div>
                <div className="detail-row">
                  <dt>Last updated</dt>
                  <dd className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Clock width={14} height={14} />
                    {formatDate(ticket.updated_at, true)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
