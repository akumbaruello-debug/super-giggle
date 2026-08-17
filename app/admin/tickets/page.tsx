'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Filter, RefreshCw, Search, Ticket as TicketIcon, X, Layers } from 'lucide-react';

import { AdminTicketTable } from '@/components/AdminTicketTable';
import { TicketStatusFilter, TicketPriorityFilter } from '@/components/TicketFilter';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardContent } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { cn } from '@/lib/utils';

const checkAdmin = async (): Promise<boolean> => {
  const res = await fetch('/api/auth/admin/check');
  if (!res.ok) return false;
  const data = await res.json();
  return data.admin || false;
};

const fetchTickets = async (divisionId?: string): Promise<Ticket[]> => {
  const params = new URLSearchParams();
  if (divisionId) params.set('division_id', divisionId);
  const qs = params.toString();
  const res = await fetch(`/api/tickets${qs ? `?${qs}` : ''}`);
  if (!res.ok) return [];
  const data = await res.json();
  const tickets = data.tickets || [];
  return tickets.map((t: Ticket & { profiles?: { full_name?: string; email?: string } }) => ({
    ...t,
    creator_name: t.creator_name ?? t.profiles?.full_name ?? undefined,
    creator_email: t.creator_email ?? t.profiles?.email ?? undefined,
  }));
};

const fetchDivisionName = async (id: string): Promise<string | null> => {
  const res = await fetch(`/api/divisions/${id}`);
  if (!res.ok) return null;
  const data = await res.json();
  return data?.data?.name ?? null;
};

type Ticket = {
  id: string;
  ticket_number: string;
  title: string;
  description: string;
  creator_id: string;
  division_id: string;
  priority: string;
  status: string;
  resolution_notes?: string;
  admin_notes?: string;
  created_at: string;
  updated_at: string;
  last_update_at?: string;
  last_update_message?: string;
  last_update_by?: string;
  last_update_by_email?: string;
  completed_at?: string;
  creator_name?: string;
  creator_email?: string;
};

const PAGE_SIZE = 10;

export default function AdminTicketManagementPage() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const divisionId = searchParams.get('division_id') || '';

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState<TicketStatusFilter>('all');
  const [priorityFilter, setPriorityFilter] = useState<TicketPriorityFilter>('all');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [divisionName, setDivisionName] = useState<string | null>(null);

  useEffect(() => {
    const adminCheck = async () => {
      const isAdmin = await checkAdmin();
      if (!isAdmin) {
        router.push('/dashboard/tickets');
      }
    };
    adminCheck();
  }, [router]);

  useEffect(() => {
    let cancelled = false;
    if (!divisionId) {
      return;
    }
    fetchDivisionName(divisionId).then((name) => {
      if (!cancelled) setDivisionName(name);
    });
    return () => {
      cancelled = true;
    };
  }, [divisionId]);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchTickets(divisionId || undefined);
      setTickets(data);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "We couldn't load tickets. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [divisionId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadTickets();
  }, [loadTickets, refreshTrigger]);

  const clearDivisionFilter = () => {
    const next = new URLSearchParams(searchParams.toString());
    next.delete('division_id');
    const qs = next.toString();
    router.push(`/admin/tickets${qs ? `?${qs}` : ''}`);
  };

  const handleStatusChange = async (ticketId: string, newStatus: string) => {
    const res = await fetch(`/api/tickets/${ticketId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    });
    if (res.ok) {
      setRefreshTrigger((prev) => prev + 1);
    }
  };

  const handleViewDetails = (ticketId: string) => {
    router.push(`/admin/tickets/${ticketId}`);
  };

  const hasFilters =
    searchTerm !== '' ||
    statusFilter !== 'all' ||
    priorityFilter !== 'all' ||
    divisionId !== '';

  const clearFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setPage(1);
    if (divisionId) clearDivisionFilter();
  };

  const filteredTickets = useMemo(() => {
    const needle = searchTerm.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (!needle) return true;
      return (
        t.title.toLowerCase().includes(needle) ||
        t.ticket_number.toLowerCase().includes(needle) ||
        (t.creator_name ?? '').toLowerCase().includes(needle) ||
        (t.creator_email ?? '').toLowerCase().includes(needle)
      );
    });
  }, [tickets, searchTerm, statusFilter, priorityFilter]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(1);
  }, [searchTerm, statusFilter, priorityFilter, divisionId]);

  const totalPages = Math.max(1, Math.ceil(filteredTickets.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = filteredTickets.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const pageEnd = Math.min(safePage * PAGE_SIZE, filteredTickets.length);
  const pagedTickets = useMemo(
    () => filteredTickets.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredTickets, safePage],
  );

  const stats = useMemo(() => {
    return {
      total: tickets.length,
      open: tickets.filter((t) => t.status === 'OPEN').length,
      processing: tickets.filter((t) => t.status === 'PROCESS').length,
      done: tickets.filter((t) => t.status === 'DONE').length,
      rejected: tickets.filter((t) => t.status === 'REJECTED').length,
    };
  }, [tickets]);

  if (loadError && tickets.length === 0) {
    return (
      <div className="space-y-6 sm:space-y-8">
        <PageHeader
          stats={stats}
          onRefresh={() => setRefreshTrigger((prev) => prev + 1)}
          loading={loading}
          divisionLabel={divisionName ? `Tickets · ${divisionName}` : undefined}
          onClearDivision={divisionId ? clearDivisionFilter : undefined}
        />
        <Card>
          <CardContent>
            <ErrorState
              title="Couldn't load tickets"
              message={loadError}
              onRetry={() => setRefreshTrigger((prev) => prev + 1)}
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <PageHeader
        stats={stats}
        onRefresh={() => setRefreshTrigger((prev) => prev + 1)}
        loading={loading}
        divisionLabel={divisionName ? `Tickets · ${divisionName}` : undefined}
        onClearDivision={divisionId ? clearDivisionFilter : undefined}
      />

      <Toolbar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        statusFilter={statusFilter}
        priorityFilter={priorityFilter}
        onStatusChange={setStatusFilter}
        onPriorityChange={setPriorityFilter}
        filteredCount={filteredTickets.length}
        totalCount={tickets.length}
        onClearFilters={clearFilters}
        divisionLabel={divisionName ?? null}
        onClearDivision={divisionId ? clearDivisionFilter : undefined}
      />

      {loading ? (
        <LoadingState message="Loading tickets..." />
      ) : (
        <>
          <AdminTicketTable
            tickets={pagedTickets}
            onStatusChange={handleStatusChange}
            onViewDetails={handleViewDetails}
            hasFilters={hasFilters}
            onClearFilters={clearFilters}
          />

          <PaginationFooter
            page={safePage}
            totalPages={totalPages}
            onPageChange={setPage}
            pageStart={pageStart}
            pageEnd={pageEnd}
            totalCount={filteredTickets.length}
          />
        </>
      )}
    </div>
  );
}

interface PageHeaderProps {
  stats: { total: number; open: number; processing: number; done: number; rejected: number };
  onRefresh: () => void;
  loading: boolean;
  divisionLabel?: string;
  onClearDivision?: () => void;
}

function PageHeader({ stats, onRefresh, loading, divisionLabel, onClearDivision }: PageHeaderProps) {
  return (
    <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5">
        <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
          ADMIN · TICKETS
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {divisionLabel ?? 'Ticket management'}
        </h1>
        <p className="max-w-xl text-sm text-muted-foreground">
          Review, triage, and update tickets raised by users across the organization.
        </p>
        {onClearDivision && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClearDivision}
            className="mt-1 h-7 px-2 text-xs text-primary hover:bg-primary/10"
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            Clear division filter
          </Button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
        <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
          <TicketIcon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Total
          </span>
          <span className="text-base font-semibold tabular-nums text-foreground">
            {stats.total}
          </span>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={loading}
          aria-label="Refresh tickets"
        >
          <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} aria-hidden="true" />
          Refresh
        </Button>
      </div>
    </section>
  );
}

interface ToolbarProps {
  searchTerm: string;
  onSearchChange: (v: string) => void;
  statusFilter: TicketStatusFilter;
  priorityFilter: TicketPriorityFilter;
  onStatusChange: (v: TicketStatusFilter) => void;
  onPriorityChange: (v: TicketPriorityFilter) => void;
  filteredCount: number;
  totalCount: number;
  onClearFilters: () => void;
  divisionLabel: string | null;
  onClearDivision?: () => void;
}

function Toolbar({
  searchTerm,
  onSearchChange,
  statusFilter,
  priorityFilter,
  onStatusChange,
  onPriorityChange,
  filteredCount,
  totalCount,
  onClearFilters,
  divisionLabel,
  onClearDivision,
}: ToolbarProps) {
  const hasFilters =
    searchTerm !== '' ||
    statusFilter !== 'all' ||
    priorityFilter !== 'all' ||
    Boolean(divisionLabel);

  return (
    <div className="border border-border bg-muted/50">
      <div className="flex flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:items-center lg:gap-4">
        <div className="relative flex-1 min-w-0">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by title, ticket number, or creator"
            className="h-10 rounded-lg border-input bg-background pl-9 pr-9 text-sm shadow-none focus-visible:border-primary/40"
            aria-label="Search tickets"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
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
          <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-1.5">
            <FilterSelect
              label="Status"
              value={statusFilter}
              onChange={(v) => onStatusChange(v as TicketStatusFilter)}
              options={[
                { value: 'all', label: 'All statuses' },
                { value: 'OPEN', label: 'Open' },
                { value: 'PROCESS', label: 'In progress' },
                { value: 'DONE', label: 'Resolved' },
                { value: 'REJECTED', label: 'Closed' },
              ]}
              className="h-9 w-full sm:min-w-[8.5rem]"
            />
            <FilterSelect
              label="Priority"
              value={priorityFilter}
              onChange={(v) => onPriorityChange(v as TicketPriorityFilter)}
              options={[
                { value: 'all', label: 'All priorities' },
                { value: 'URGENT', label: 'Urgent' },
                { value: 'HIGH', label: 'High' },
                { value: 'MEDIUM', label: 'Medium' },
                { value: 'LOW', label: 'Low' },
              ]}
              className="h-9 w-full sm:min-w-[8.5rem]"
            />
          </div>
          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClearFilters}
              className="h-9 text-primary hover:bg-primary/10 hover:text-primary"
            >
              <X className="h-3.5 w-3.5" />
              Clear
            </Button>
          )}
        </div>
      </div>

      {hasFilters && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border bg-muted/30 px-3 py-2 sm:px-4 text-xs text-muted-foreground">
          {divisionLabel && onClearDivision && (
            <span className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 font-medium text-foreground">
              <Layers className="h-3 w-3" aria-hidden="true" />
              {divisionLabel}
              <button
                type="button"
                onClick={onClearDivision}
                aria-label="Clear division filter"
                className="ml-1 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
          <span className="font-medium text-foreground">
            {filteredCount} of {totalCount} ticket{totalCount === 1 ? '' : 's'}
          </span>
          <span className="hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span>Filters applied — click Clear to reset</span>
        </div>
      )}
    </div>
  );
}

interface FilterSelectProps<T extends string> {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  className?: string;
}

function FilterSelect<T extends string>({
  label,
  value,
  onChange,
  options,
  className,
}: FilterSelectProps<T>) {
  return (
    <label className={cn('relative block', className)}>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className={cn(
          'h-9 w-full appearance-none rounded-lg border border-input bg-background pl-3 pr-9 text-sm font-medium text-foreground transition-colors',
          'hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        )}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        fill="none"
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
      >
        <path
          d="m6 8 4 4 4-4"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </label>
  );
}

interface PaginationFooterProps {
  page: number;
  totalPages: number;
  onPageChange: (p: number) => void;
  pageStart: number;
  pageEnd: number;
  totalCount: number;
}

function PaginationFooter({
  page,
  totalPages,
  onPageChange,
  pageStart,
  pageEnd,
  totalCount,
}: PaginationFooterProps) {
  if (totalCount === 0) return null;
  const canPrev = page > 1;
  const canNext = page < totalPages;

  return (
    <div className="flex flex-col gap-3 border-t border-border pt-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      <span>
        Showing <span className="font-medium text-foreground">{pageStart}</span>
        {' – '}
        <span className="font-medium text-foreground">{pageEnd}</span> of{' '}
        <span className="font-medium text-foreground">{totalCount}</span> ticket
        {totalCount === 1 ? '' : 's'}
      </span>
      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          className="h-8"
          disabled={!canPrev}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <span className="px-2 text-xs tabular-nums text-muted-foreground">
          Page {page} of {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          className="h-8"
          disabled={!canNext}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
