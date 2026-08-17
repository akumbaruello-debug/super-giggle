'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronDown, Inbox, Filter } from 'lucide-react';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/lib/utils';
import { formatDateShort } from '@/lib/ticketPresentation';
import type {
  TicketPriority,
  TicketStatus,
} from '@/lib/ticketTypes';

type Ticket = {
  id: string;
  ticket_number: string;
  title: string;
  priority: string;
  status: string;
  created_at: string;
  updated_at: string;
  last_update_at?: string;
  last_update_message?: string;
  last_update_by?: string;
  last_update_by_email?: string;
  creator_name?: string;
  creator_email?: string;
};

type AdminTicketTableProps = {
  tickets: Ticket[];
  onStatusChange?: (ticketId: string, status: string) => void;
  onViewDetails?: (ticketId: string) => void;
  hasFilters?: boolean;
  onClearFilters?: () => void;
};

const statusBadgeMap: Record<TicketStatus, 'open' | 'in_progress' | 'resolved' | 'closed'> = {
  OPEN: 'open',
  PROCESS: 'in_progress',
  DONE: 'resolved',
  REJECTED: 'closed',
};

const priorityBadgeMap: Record<TicketPriority, 'low' | 'medium' | 'high' | 'critical'> = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  URGENT: 'critical',
};

export const AdminTicketTable: React.FC<AdminTicketTableProps> = ({
  tickets,
  onStatusChange,
  onViewDetails,
  hasFilters,
  onClearFilters,
}) => {
  if (tickets.length === 0) {
    return (
      <EmptyState
        icon={hasFilters ? <Filter className="h-5 w-5" /> : <Inbox className="h-5 w-5" />}
        title={hasFilters ? 'No matching tickets' : 'No tickets found'}
        description={
          hasFilters
            ? 'Try adjusting your filters or search terms to find what you are looking for.'
            : 'Tickets raised by users will appear here for review and triage.'
        }
        action={
          hasFilters && onClearFilters ? (
            <Button variant="outline" size="sm" onClick={onClearFilters}>
              Reset filters
            </Button>
          ) : undefined
        }
        className="rounded-xl border border-border bg-card px-6 py-14 sm:py-16"
      />
    );
  }

  return (
    <>
      {/* Desktop table */}
      <div className="hidden md:block">
        <div className="overflow-hidden rounded-xl border border-border-strong bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-36">Ticket</TableHead>
                <TableHead>Title</TableHead>
                <TableHead className="w-52">Creator</TableHead>
                <TableHead className="w-52">Update / Process</TableHead>
                <TableHead className="w-32">Status</TableHead>
                <TableHead className="w-28">Priority</TableHead>
                <TableHead className="w-32">Updated</TableHead>
                <TableHead className="w-44 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tickets.map((ticket) => (
                <TableRow
                  key={ticket.id}
                  className="group transition-colors hover:bg-muted/50"
                >
                  <TableCell className="py-3.5">
                    <span className="inline-flex items-center rounded-md border border-border bg-muted/40 px-2 py-0.5 font-mono text-[11px] font-medium text-foreground/80">
                      {ticket.ticket_number}
                    </span>
                  </TableCell>
                  <TableCell className="py-3.5">
                    {onViewDetails ? (
                      <button
                        type="button"
                        onClick={() => onViewDetails(ticket.id)}
                        className="line-clamp-2 text-left font-medium text-foreground transition-colors group-hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                      >
                        {ticket.title}
                      </button>
                    ) : (
                      <Link
                        href={`/admin/tickets/${ticket.id}`}
                        className="line-clamp-2 font-medium text-foreground transition-colors group-hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                      >
                        {ticket.title}
                      </Link>
                    )}
                  </TableCell>
                  <TableCell className="py-3.5">
                    <div className="flex flex-col leading-tight">
                      <span className="text-sm text-foreground">
                        {ticket.creator_name || 'Unknown'}
                      </span>
                      {ticket.creator_email && (
                        <span className="text-xs text-muted-foreground">
                          {ticket.creator_email}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="py-3.5">
                    {ticket.last_update_message ? (
                      <span className="block max-w-[16rem] truncate text-xs text-foreground" title={ticket.last_update_message}>
                        {ticket.last_update_message}
                      </span>
                    ) : (
                      <span className="text-xs italic text-muted-foreground">No update yet</span>
                    )}
                  </TableCell>
                  <TableCell className="py-3.5">
                    <StatusBadge status={statusBadgeMap[ticket.status as TicketStatus] ?? 'open'} />
                  </TableCell>
                  <TableCell className="py-3.5">
                    <PriorityBadge priority={priorityBadgeMap[ticket.priority as TicketPriority] ?? 'medium'} />
                  </TableCell>
                  <TableCell className="py-3.5 text-xs text-muted-foreground whitespace-nowrap">
                    {formatDateShort(ticket.updated_at)}
                  </TableCell>
                  <TableCell className="py-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2.5 text-primary hover:bg-primary/10 hover:text-primary"
                        onClick={() => onViewDetails?.(ticket.id)}
                      >
                        View
                      </Button>
                      {onStatusChange && (
                        <StatusSelect
                          value={ticket.status}
                          onChange={(v) => onStatusChange(ticket.id, v)}
                        />
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Mobile cards */}
      <ul className="space-y-2 md:hidden">
        {tickets.map((ticket) => (
          <li key={ticket.id}>
            <div className="rounded-xl border border-border bg-card p-4 transition-colors hover:bg-muted/50">
              <div className="flex items-start justify-between gap-3">
                <span className="inline-flex items-center rounded-md border border-border bg-muted/40 px-2 py-0.5 font-mono text-[11px] font-medium text-foreground/80">
                  {ticket.ticket_number}
                </span>
                <span className="text-[11px] uppercase tracking-wide text-muted-foreground whitespace-nowrap">
                  {formatDateShort(ticket.updated_at)}
                </span>
              </div>

              {onViewDetails ? (
                <button
                  type="button"
                  onClick={() => onViewDetails(ticket.id)}
                  className="mt-2 block w-full text-left text-sm font-semibold leading-snug text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                >
                  {ticket.title}
                </button>
              ) : (
                <Link
                  href={`/admin/tickets/${ticket.id}`}
                  className="mt-2 block text-sm font-semibold leading-snug text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                >
                  {ticket.title}
                </Link>
              )}

              <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                <span className="truncate">
                  {ticket.creator_name || 'Unknown'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">
                  {ticket.last_update_message || 'No update yet'}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <StatusBadge status={statusBadgeMap[ticket.status as TicketStatus] ?? 'open'} />
                <PriorityBadge priority={priorityBadgeMap[ticket.priority as TicketPriority] ?? 'medium'} />
              </div>

              <div className="mt-4 flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 flex-1"
                  onClick={() => onViewDetails?.(ticket.id)}
                >
                  View details
                </Button>
                {onStatusChange && (
                  <StatusSelect
                    className="h-9 flex-1"
                    value={ticket.status}
                    onChange={(v) => onStatusChange(ticket.id, v)}
                  />
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
};

interface StatusSelectProps {
  value: string;
  onChange: (v: string) => void;
  className?: string;
}

function StatusSelect({ value, onChange, className }: StatusSelectProps) {
  return (
    <label className={cn('relative', className)}>
      <span className="sr-only">Change status</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'h-8 w-full appearance-none rounded-md border border-input bg-background px-2.5 pr-7 text-xs font-medium text-foreground transition-colors',
          'hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        )}
      >
        <option value="OPEN">Open</option>
        <option value="PROCESS">Process</option>
        <option value="DONE">Done</option>
        <option value="REJECTED">Rejected</option>
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
    </label>
  );
}
