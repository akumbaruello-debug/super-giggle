'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowUpDown, ArrowDown, ArrowUp, ChevronRight, Filter, Inbox, Search, X } from 'lucide-react';

import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge';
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
  const router = useRouter();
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
      {/* Search + filters — one cohesive control */}
      <div className="toolbar">
        <div className="toolbar-row">
          <div className="search-input">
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

          <div className="toolbar-filters">
            <div className="filter-pill-label hidden sm:inline-flex">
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
            {/* Mobile-only sort control — the desktop sort headers are unreachable below md */}
            <FilterSelect
              label="Sort tickets by"
              value={`${sortKey}:${sortDir}`}
              onChange={(v) => {
                const [key, dir] = v.split(':');
                setSortKey(key as SortKey);
                setSortDir(dir as 'asc' | 'desc');
              }}
              options={[
                { value: 'updated_at:desc', label: 'Recently updated' },
                { value: 'updated_at:asc', label: 'Oldest updates' },
                { value: 'created_at:desc', label: 'Newest first' },
                { value: 'created_at:asc', label: 'Oldest first' },
                { value: 'priority:asc', label: 'Priority (high → low)' },
                { value: 'status:asc', label: 'Status' },
              ]}
              className="md:hidden sm:min-w-[10rem]"
            />
          </div>
        </div>

        {hasFilters && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border-strong bg-muted/30 px-4 py-2 text-xs text-muted-foreground">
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
              : "You haven't submitted any IT support requests."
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
          className="card"
        />
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block">
            <div className="card">
              <table className="table">
                <thead>
                  <tr>
                    <th className="w-32">Ticket</th>
                    <th>Title</th>
                    <th className="w-36" aria-sort={sortKey === 'status' ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}>
                      <SortHeader
                        label="Status"
                        active={sortKey === 'status'}
                        dir={sortDir}
                        onClick={() => toggleSort('status')}
                      />
                    </th>
                    <th className="w-28" aria-sort={sortKey === 'priority' ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}>
                      <SortHeader
                        label="Priority"
                        active={sortKey === 'priority'}
                        dir={sortDir}
                        onClick={() => toggleSort('priority')}
                      />
                    </th>
                    <th className="w-36" aria-sort={sortKey === 'updated_at' ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}>
                      <SortHeader
                        label="Updated"
                        active={sortKey === 'updated_at'}
                        dir={sortDir}
                        onClick={() => toggleSort('updated_at')}
                      />
                    </th>
                    <th className="w-10">
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((t) => (
                    <tr
                      key={t.id}
                      className="group cursor-pointer"
                      onClick={(e) => {
                        if (
                          e.target instanceof HTMLElement &&
                          e.target.closest('a,button,select,input,textarea')
                        ) {
                          return;
                        }
                        router.push(`/dashboard/tickets/${t.id}`);
                      }}
                    >
                      <td className="py-4">
                        <span className="ticket-num">{t.ticket_number}</span>
                      </td>
                      <td className="py-4">
                        <Link
                          href={`/dashboard/tickets/${t.id}`}
                          className="block font-medium text-foreground transition-colors group-hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                        >
                          {t.title}
                        </Link>
                      </td>
                      <td className="py-4">
                        <StatusBadge status={statusBadgeMap[t.status]} />
                      </td>
                      <td className="py-4">
                        <PriorityBadge priority={priorityBadgeMap[t.priority]} />
                      </td>
                      <td className="py-4 text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(t.updated_at)}
                      </td>
                      <td className="py-4">
                        <ChevronRight
                          className="h-4 w-4 text-muted-foreground/50 transition-colors group-hover:text-primary"
                          aria-hidden="true"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile cards */}
          <ul className="space-y-2 md:hidden">
            {filtered.map((t) => (
              <li key={t.id}>
                <Link
                  href={`/dashboard/tickets/${t.id}`}
                  className="card p-4 flex items-start gap-3 transition-colors hover:border-primary/30 hover:bg-[var(--table-row-hover-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="ticket-num">{t.ticket_number}</span>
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

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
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
  const Icon = !active ? ArrowUpDown : dir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Sort by ${label}`}
      className={cn(
        'inline-flex items-center gap-1 rounded text-xs font-semibold uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        active ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      {label}
      <Icon
        className={cn('h-3 w-3 transition-transform', active && 'text-primary')}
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
    <label className={cn('filter-select-wrap', 'flex-1 min-w-0 sm:flex-auto sm:min-w-[8rem]', className)}>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className={cn('filter-select', 'w-full')}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}
