'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/Table';
import { StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import { relativeTime } from '@/lib/ticketPresentation';
import { useMediaQuery } from '@/lib/hooks/useMediaQuery';
import type { TicketStatus, TicketPriority } from '@/lib/ticketTypes';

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

export function RecentTicketsSection({ tickets }: { tickets: RecentTicket[] }) {
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const isHydrated = useMediaQuery('(min-width: 0px)');

  return (
    <section className="space-y-4" aria-labelledby="recent-tickets-heading">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
            RECENT TICKETS
          </p>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">Latest ticket activity</h2>
          <p className="max-w-xl text-sm text-muted-foreground">
            Most recently updated tickets across the helpdesk.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/tickets">
            View all tickets
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
      <Card className="overflow-hidden">
        <h2 id="recent-tickets-heading" className="sr-only">
          Recent tickets
        </h2>
        {tickets.length === 0 ? (
          <EmptyState
            title="No recent tickets"
            description="Tickets raised by users will appear here once activity starts."
            className="px-6 py-12"
          />
        ) : !isHydrated ? null : isDesktop ? (
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-36">Ticket</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead className="w-36">Update / Process</TableHead>
                  <TableHead className="w-32">Status</TableHead>
                  <TableHead className="w-28">Priority</TableHead>
                  <TableHead className="w-32">Updated</TableHead>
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
                        className="line-clamp-2 text-sm font-medium text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                      >
                        {ticket.title}
                      </Link>
                      {ticket.profiles?.full_name && (
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {ticket.profiles.full_name}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="py-3">
                      {ticket.last_update_message ? (
                        <span className="block max-w-[12rem] truncate text-xs text-foreground" title={ticket.last_update_message}>
                          {ticket.last_update_message}
                        </span>
                      ) : (
                        <span className="text-xs italic text-muted-foreground">No update yet</span>
                      )}
                    </TableCell>
                    <TableCell className="py-3">
                      <StatusBadge status={toBadgeStatus(ticket.status)} />
                    </TableCell>
                    <TableCell className="py-3">
                      <PriorityBadge priority={toBadgePriority(ticket.priority)} />
                    </TableCell>
                    <TableCell className="py-3 text-xs text-muted-foreground whitespace-nowrap">
                      {relativeTime(ticket.updated_at)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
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
                  <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="truncate">
                      {ticket.profiles?.full_name || ticket.profiles?.email || 'Unknown'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">
                      {ticket.last_update_message || 'No update yet'}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={toBadgeStatus(ticket.status)} />
                    <PriorityBadge priority={toBadgePriority(ticket.priority)} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </section>
  );
}

function toBadgeStatus(status: TicketStatus): 'open' | 'in_progress' | 'resolved' | 'closed' {
  switch (status) {
    case 'OPEN':
      return 'open';
    case 'PROCESS':
      return 'in_progress';
    case 'DONE':
      return 'resolved';
    case 'REJECTED':
      return 'closed';
    default:
      return 'open';
  }
}

function toBadgePriority(
  priority: TicketPriority,
): 'low' | 'medium' | 'high' | 'critical' {
  switch (priority) {
    case 'LOW':
      return 'low';
    case 'MEDIUM':
      return 'medium';
    case 'HIGH':
      return 'high';
    case 'URGENT':
      return 'critical';
    default:
      return 'medium';
  }
}
