import Link from 'next/link';
import { ArrowLeft, Calendar, Clock, Inbox } from 'lucide-react';

import { auth, getCurrentUser } from '@/lib/auth';
import { getTicketWithDetails } from '@/lib/services/ticketService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge';
import { Avatar, AvatarFallback } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { TicketActions } from '@/components/TicketActions';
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
        <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
          <Link href="/dashboard/tickets">
            <ArrowLeft className="h-4 w-4" />
            Back to my tickets
          </Link>
        </Button>
        <Card>
          <CardContent>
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
          </CardContent>
        </Card>
      </div>
    );
  }

  if (ticket.creator_id !== currentUser?.id) {
    return (
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
          <Link href="/dashboard/tickets">
            <ArrowLeft className="h-4 w-4" />
            Back to my tickets
          </Link>
        </Button>
        <Card>
          <CardContent>
            <ErrorState title="Access denied" message="You do not have access to this ticket." />
          </CardContent>
        </Card>
      </div>
    );
  }

  const creatorInitial = (ticket.creator_name || ticket.creator_email || '?').charAt(0).toUpperCase();

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="space-y-4">
        <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit text-muted-foreground hover:text-foreground">
          <Link href="/dashboard/tickets">
            <ArrowLeft className="h-4 w-4" />
            My tickets
          </Link>
        </Button>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded border border-border bg-muted/50 px-1.5 py-0.5 font-mono text-xs font-medium text-muted-foreground">
              {ticket.ticket_number}
            </span>
            <StatusBadge status={statusToBadge[ticket.status as TicketStatus]} />
            <PriorityBadge priority={priorityToBadge[ticket.priority as TicketPriority]} />
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {ticket.title}
          </h1>

          <p className="text-sm text-muted-foreground">
            Submitted{' '}
            <time dateTime={ticket.created_at} className="text-foreground/80">
              {formatDate(ticket.created_at)}
            </time>
            {ticket.division_name ? (
              <>
                {' · '}
                <span className="text-foreground/80">{ticket.division_name}</span>
              </>
            ) : null}
          </p>
        </div>
      </header>

      {/* Body */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main */}
        <div className="space-y-8 lg:col-span-2">
          <Section title="Description" description="The full request as submitted.">
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
              {ticket.description}
            </p>
          </Section>

          {ticket.resolution_notes && (
            <Section
              title="Resolution notes"
              description="Notes from the support team."
            >
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                {ticket.resolution_notes}
              </p>
            </Section>
          )}

          {ticket.admin_notes && (
            <Section
              title="Admin notes"
              description="Internal notes for the team."
            >
              <div className="rounded-md border border-dashed border-border bg-muted/30 p-4">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                  {ticket.admin_notes}
                </p>
              </div>
            </Section>
          )}

          <Section title="Attachments" description="Files attached to this ticket.">
            <AttachmentPreview ticketId={ticket.id} />
          </Section>
        </div>

        {/* Sidebar */}
        <aside className="space-y-6">
          <SectionCard title="Requester" description="Person who raised this ticket.">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarFallback>{creatorInitial}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">
                  {ticket.creator_name || 'Unknown'}
                </p>
                <p className="truncate text-xs text-muted-foreground">{ticket.creator_email}</p>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Details">
            <dl className="space-y-3 text-sm">
              <DetailRow label="Status">
                <StatusBadge status={statusToBadge[ticket.status as TicketStatus]} />
              </DetailRow>
              <DetailRow label="Priority">
                <PriorityBadge priority={priorityToBadge[ticket.priority as TicketPriority]} />
              </DetailRow>
              {ticket.division_name && (
                <DetailRow label="Division">
                  <span className="text-sm text-foreground">{ticket.division_name}</span>
                </DetailRow>
              )}
              <div className="border-t border-border pt-3 space-y-3">
                <DetailRow label="Created">
                  <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDate(ticket.created_at)}
                  </span>
                </DetailRow>
                <DetailRow label="Last updated">
                  <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDate(ticket.updated_at)}
                  </span>
                </DetailRow>
              </div>
            </dl>
          </SectionCard>

          <TicketActions
            status={ticket.status}
            priority={ticket.priority}
            creatorName={ticket.creator_name ?? ''}
            creatorEmail={ticket.creator_email ?? ''}
            createdAt={ticket.created_at}
            updatedAt={ticket.updated_at}
            adminNotes={ticket.admin_notes}
            resolutionNotes={ticket.resolution_notes}
          />
        </aside>
      </div>
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-3">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        {description && (
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      <div className="text-sm">{children}</div>
    </section>
  );
}

function SectionCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">{title}</CardTitle>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
      </CardHeader>
      <CardContent className="pt-0">{children}</CardContent>
    </Card>
  );
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}
