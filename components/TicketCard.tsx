import Link from 'next/link';
import TicketStatusBadge from './TicketStatusBadge';
import { PriorityBadge } from '@/components/ui/Badge';
import type { TicketStatus, TicketPriority, TicketCategory } from '@/lib/ticketTypes';

export type TicketCardProps = {
  id: string;
  ticket_number: string;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: TicketCategory;
  created_at: string;
  updated_at: string;
};

type Props = {
  ticket: TicketCardProps;
};

const priorityVariantMap: Record<TicketPriority, 'low' | 'medium' | 'high' | 'critical'> = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  URGENT: 'critical',
};

export default function TicketCard({ ticket }: Props) {
  return (
    <Link
      href={`/dashboard/tickets/${ticket.id}`}
      className="group block rounded-lg border border-border bg-card text-card-foreground no-underline transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-border bg-muted/50 px-1.5 py-0.5 font-mono text-xs font-medium text-muted-foreground">
                {ticket.ticket_number}
              </span>
              <TicketStatusBadge status={ticket.status} />
              <PriorityBadge priority={priorityVariantMap[ticket.priority]} />
            </div>
            <h3 className="font-medium text-foreground line-clamp-1">
              {ticket.title}
            </h3>
            <p className="text-xs text-muted-foreground">
              Updated{' '}
              <time dateTime={ticket.updated_at}>
                {new Date(ticket.updated_at).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: '2-digit',
                })}
              </time>
            </p>
          </div>
        </div>
      </div>
    </Link>
  );
}
