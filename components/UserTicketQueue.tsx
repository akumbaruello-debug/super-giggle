'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowUpDown, ChevronDown, ChevronRight, Filter, Inbox, Search, X } from 'lucide-react';

import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/Table';
import { EmptyState } from '@/components/ui/EmptyState';
import { CreateTicketButton } from '@/components/CreateTicketButton';
import { cn } from '@/lib/utils';
import { formatDate, relativeTime } from '@/lib/ticketPresentation';
import type {
  TicketPriority,
  TicketStatus,
} from '@/lib/ticketTypes';

type Ticket = {
  id: string;
  ticket_number: string;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  created_at: string;
  updated_at: string;
};

type SortKey = 'created_at' | 'updated_at' | 'priority' | 'status';

const statusOrder: Record<TicketStatus, number> = {
  OPEN: 0,
  PROCESS: 1,
  REJECTED: 2,
  DONE: 3,
};

const priorityOrder: Record<TicketPriority, number> = {
  URGENT: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

function matchesSearch(t: Ticket, q: string): boolean {
  if (!q) return true;
  const needle = q.toLowerCase();
  return (
    t.title.toLowerCase().includes(needle) ||
    t.ticket_number.toLowerCase().includes(needle)
  );
}

interface UserTicketQueueProps {
  tickets: Ticket[];
}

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

export function UserTicketQueue({ tickets }: UserTicketQueueProps) {
  const [query, setQuery] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<'ALL' | TicketStatus>('ALL');
  const [priorityFilter, setPriorityFilter] = React.useState<'ALL' | TicketPriority>('ALL');
  const [sortKey, setSortKey] = React.useState<SortKey>('updated_at');
  const [sortDir, setSortDir] = React.useState<'asc' | 'desc'>('desc');

  const filtered = React.useMemo(() => {
    const list = tickets.filter((t) => {
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
      if (!matchesSearch(t, query)) return false;
      return true;
    });

    const sorted = [...list].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'priority') cmp = priorityOrder[a.priority] - priorityOrder[b.priority];
      else if (sortKey === 'status') cmp = statusOrder[a.status] - statusOrder[b.status];
      else cmp = new Date(a[sortKey]).getTime() - new Date(b[sortKey]).getTime();
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return sorted;
  }, [tickets, query, statusFilter, priorityFilter, sortKey, sortDir]);

  const clearFilters = () => {
    setQuery('');
    setStatusFilter('ALL');
    setPriorityFilter('ALL');
  };

  const hasFilters =
    query !== '' || statusFilter !== 'ALL' || priorityFilter !== 'ALL';

  const toggleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  return (
    <div className="space-y-5">
      {/* Filter / search toolbar — one cohesive control */}
      <div className="rounded-xl border border-border-strong bg-card shadow-sm">
        <div className="flex flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:items-center lg:gap-4">
          <div className="relative flex-1 min-w-0">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title or ticket number"
              className="h-10 rounded-md border-input bg-background pl-9 pr-9 text-sm shadow-none focus-visible:border-primary/40"
              aria-label="Search tickets"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-1.5 lg:flex-nowrap lg:justify-end">
            <div className="hidden items-center gap-1.5 self-start pr-0 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground sm:flex">
              <Filter className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Filters</span>
            </div>
            <FilterSelect
              label="Status"
              value={statusFilter}
              onChange={(v) => setStatusFilter(v as 'ALL' | TicketStatus)}
              options={[
                { value: 'ALL', label: 'All statuses' },
                { value: 'OPEN', label: 'Open' },
                { value: 'PROCESS', label: 'In progress' },
                { value: 'DONE', label: 'Resolved' },
                { value: 'REJECTED', label: 'Closed' },
              ]}
              className="h-9 w-full sm:min-w-[8rem]"
            />
            <FilterSelect
              label="Priority"
              value={priorityFilter}
              onChange={(v) => setPriorityFilter(v as 'ALL' | TicketPriority)}
              options={[
                { value: 'ALL', label: 'All priorities' },
                { value: 'URGENT', label: 'Urgent' },
                { value: 'HIGH', label: 'High' },
                { value: 'MEDIUM', label: 'Medium' },
                { value: 'LOW', label: 'Low' },
              ]}
              className="h-9 w-full sm:min-w-[8rem]"
            />
            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="h-9 text-primary hover:bg-primary/10 hover:text-primary"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </Button>
            )}
          </div>
        </div>

        {hasFilters && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border-strong bg-muted/30 px-3 py-2 sm:px-4 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">
              {filtered.length} of {tickets.length} ticket{tickets.length === 1 ? '' : 's'}
            </span>
            <span className="hidden sm:inline" aria-hidden="true">
              ·
            </span>
            <span>Filters applied — click Clear to reset</span>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={hasFilters ? <Filter className="h-6 w-6" /> : <Inbox className="h-6 w-6" />}
          title={hasFilters ? 'No matching tickets' : 'No tickets yet'}
          description={
            hasFilters
              ? 'Try adjusting your filters or search terms to find what you are looking for.'
              : 'You haven\u2019t submitted any IT support requests.'
          }
          action={
            hasFilters ? (
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Reset filters
              </Button>
            ) : (
              <CreateTicketButton size="sm" />
            )
          }
          className="rounded-xl border border-border-strong bg-card px-6 py-14 shadow-sm sm:py-16"
        />
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block">
            <div className="overflow-hidden rounded-xl border border-border-strong bg-card shadow-sm">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-32">Ticket</TableHead>
                    <TableHead className="flex-1">Title</TableHead>
                    <TableHead className="w-32">
                      <SortHeader
                        label="Status"
                        active={sortKey === 'status'}
                        dir={sortDir}
                        onClick={() => toggleSort('status')}
                      />
                    </TableHead>
                    <TableHead className="w-28">
                      <SortHeader
                        label="Priority"
                        active={sortKey === 'priority'}
                        dir={sortDir}
                        onClick={() => toggleSort('priority')}
                      />
                    </TableHead>
                    <TableHead className="w-36">
                      <SortHeader
                        label="Updated"
                        active={sortKey === 'updated_at'}
                        dir={sortDir}
                        onClick={() => toggleSort('updated_at')}
                      />
                    </TableHead>
                    <TableHead className="w-10">
                      <span className="sr-only">Open</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((t) => (
                    <TableRow
                      key={t.id}
                      className="group cursor-pointer"
                      onClick={(e) => {
                        if (
                          e.target instanceof HTMLElement &&
                          e.target.closest('a,button,select,input,textarea')
                        ) {
                          return;
                        }
                        window.location.href = `/dashboard/tickets/${t.id}`;
                      }}
                    >
                      <TableCell className="py-3.5">
                        <span className="inline-flex items-center rounded border border-border bg-muted/30 px-2 py-0.5 font-mono text-[11px] font-medium text-foreground/70">
                          {t.ticket_number}
                        </span>
                      </TableCell>
                      <TableCell className="py-3.5">
                        <Link
                          href={`/dashboard/tickets/${t.id}`}
                          className="block font-medium text-foreground transition-colors group-hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                        >
                          {t.title}
                        </Link>
                      </TableCell>
                      <TableCell className="py-3.5">
                        <StatusBadge status={statusBadgeMap[t.status]} />
                      </TableCell>
                      <TableCell className="py-3.5">
                        <PriorityBadge priority={priorityBadgeMap[t.priority]} />
                      </TableCell>
                      <TableCell className="py-3.5 text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(t.updated_at)}
                      </TableCell>
                      <TableCell className="py-3.5">
                        <ChevronRight
                          className="h-4 w-4 text-muted-foreground/50 transition-colors group-hover:text-primary"
                          aria-hidden="true"
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* Mobile cards */}
          <ul className="space-y-2 md:hidden">
            {filtered.map((t) => (
              <li key={t.id}>
                <Link
                  href={`/dashboard/tickets/${t.id}`}
                  className="flex items-start gap-3 rounded-xl border border-border-strong bg-card p-4 shadow-sm transition-colors hover:border-primary/30 hover:bg-blue-50/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center rounded border border-border bg-muted/30 px-2 py-0.5 font-mono text-[11px] font-medium text-foreground/70">
                        {t.ticket_number}
                      </span>
                      <span className="text-[11px] tabular-nums text-muted-foreground">
                        {relativeTime(t.updated_at)}
                      </span>
                    </div>

                    <p className="text-sm font-semibold leading-snug text-foreground">
                      {t.title}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={statusBadgeMap[t.status]} />
                      <PriorityBadge priority={priorityBadgeMap[t.priority]} />
                    </div>
                  </div>
                  <ChevronRight
                    className="mt-1 h-4 w-4 shrink-0 text-muted-foreground/60"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-strong pt-3 text-xs text-muted-foreground">
        <span>
          Showing {filtered.length} of {tickets.length} ticket
          {tickets.length === 1 ? '' : 's'}
        </span>
        <span className="hidden sm:inline">Click any row to view ticket details</span>
      </div>
    </div>
  );
}

interface SortHeaderProps {
  label: string;
  active: boolean;
  dir: 'asc' | 'desc';
  onClick: () => void;
}

function SortHeader({ label, active, dir, onClick }: SortHeaderProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide transition-colors',
        active ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      {label}
      <ArrowUpDown
        className={cn('h-3 w-3 transition-transform', active && dir === 'asc' && 'rotate-180')}
        aria-hidden="true"
      />
    </button>
  );
}

interface FilterSelectProps<T extends string> {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  className?: string;
}

function FilterSelect<T extends string>({ label, value, onChange, options, className }: FilterSelectProps<T>) {
  return (
    <label className="relative">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className={cn(
          'appearance-none rounded-md border border-input bg-background pl-3 pr-9 text-sm font-medium text-foreground shadow-sm transition-colors',
          'hover:border-primary/40 focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:ring-offset-1',
          className,
        )}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
    </label>
  );
}
