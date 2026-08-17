'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  Plus,
  RefreshCw,
  Layers,
  Users,
  Ticket,
  CircleAlert,
  Edit,
  Trash2,
  MoreHorizontal,
  ArrowRight,
  Search,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardContent } from '@/components/ui/Card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/Dialog';
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/DropdownMenu';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { Badge } from '@/components/ui/Badge';
import { useNotification } from '@/hooks/useNotification';
import { cn } from '@/lib/utils';

type Division = {
  id: string;
  name: string;
  description?: string | null;
  created_at: string;
  updated_at: string;
  user_count: number;
  ticket_count: number;
  open_ticket_count: number;
};

type FetchResult = {
  divisions: Division[];
  total: number;
};

const fetchDivisions = async (search?: string): Promise<FetchResult> => {
  const params = new URLSearchParams();
  if (search && search.trim()) params.set('search', search.trim());
  params.set('counts', 'true');
  const res = await fetch(`/api/divisions?${params.toString()}`);
  if (!res.ok) return { divisions: [], total: 0 };
  const json = await res.json();
  return { divisions: (json.data ?? []) as Division[], total: json.count ?? 0 };
};

const createDivision = async (name: string): Promise<Division> => {
  const res = await fetch('/api/divisions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || 'Failed to create division');
  }
  return json.data as Division;
};

const updateDivision = async (id: string, name: string): Promise<Division> => {
  const res = await fetch(`/api/divisions/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || 'Failed to update division');
  }
  return json.data as Division;
};

type DeleteError = Error & { code?: string; details?: { user_count: number; ticket_count: number } };

const deleteDivision = async (id: string): Promise<void> => {
  const res = await fetch(`/api/divisions/${id}`, { method: 'DELETE' });
  const json = await res.json();
  if (!res.ok) {
    const err = new Error(json.error || 'Failed to delete division') as DeleteError;
    err.code = json.code;
    err.details = json.details;
    throw err;
  }
};

export default function AdminDivisionsPage() {
  const { addNotification } = useNotification();

  const [divisions, setDivisions] = useState<Division[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Division | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Division | null>(null);

  const load = useCallback(async (search?: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchDivisions(search);
      setDivisions(result.divisions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load divisions');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void load(searchTerm);
    }, 200);
    return () => clearTimeout(t);
  }, [searchTerm, load]);

  const handleCreate = async (name: string) => {
    const created = await createDivision(name);
    addNotification('Success', `Division "${created.name}" created`, 'success');
    setCreateOpen(false);
    setSearchTerm('');
    await load('');
  };

  const handleEdit = async (id: string, name: string) => {
    const updated = await updateDivision(id, name);
    addNotification('Success', `Division renamed to "${updated.name}"`, 'success');
    setEditTarget(null);
    await load(searchTerm);
  };

  const handleDelete = async (division: Division) => {
    try {
      await deleteDivision(division.id);
      addNotification('Success', `Division "${division.name}" deleted`, 'success');
      setDeleteTarget(null);
      await load(searchTerm);
    } catch (err) {
      const e = err as DeleteError;
      if (e.code === 'FOREIGN_KEY_VIOLATION') {
        setDeleteTarget(null);
        const userCount = e.details?.user_count ?? 0;
        const ticketCount = e.details?.ticket_count ?? 0;
        const parts: string[] = [];
        if (userCount > 0) parts.push(`${userCount} account${userCount === 1 ? '' : 's'}`);
        if (ticketCount > 0) parts.push(`${ticketCount} ticket${ticketCount === 1 ? '' : 's'}`);
        addNotification(
          'Cannot delete division',
          `"${division.name}" is currently assigned to ${parts.join(' and ')}. Move those records to another division before deleting.`,
          'error',
        );
      } else {
        addNotification('Error', e.message || 'Failed to delete division', 'error');
      }
    }
  };

  // referenced is computed in DivisionOverviewCard; here we just open the dialog
  const handleDeleteClick = (division: Division) => {
    setDeleteTarget(division);
  };

  const hasSearch = searchTerm.trim().length > 0;
  const isInitialLoading = loading && divisions.length === 0 && !error;

  return (
    <div className="space-y-6 sm:space-y-8">
      <PageHeader
        onCreate={() => setCreateOpen(true)}
        onRefresh={() => load(searchTerm)}
        loading={loading}
      />

      <SearchBar
        value={searchTerm}
        onChange={setSearchTerm}
        placeholder="Search divisions"
      />

      {error ? (
        <Card>
          <CardContent>
            <ErrorState
              title="Failed to load divisions"
              message={error}
              onRetry={() => load(searchTerm)}
            />
          </CardContent>
        </Card>
      ) : isInitialLoading ? (
        <DivisionsSkeleton />
      ) : divisions.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Layers className="h-5 w-5" />}
            title={hasSearch ? `No divisions match "${searchTerm.trim()}"` : 'No divisions yet'}
            description={
              hasSearch
                ? 'Try a different search term.'
                : 'Create your first division to organize accounts and tickets.'
            }
            action={
              hasSearch ? (
                <Button variant="outline" size="sm" onClick={() => setSearchTerm('')}>
                  Clear search
                </Button>
              ) : (
                <Button size="sm" onClick={() => setCreateOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Create division
                </Button>
              )
            }
            className="px-6 py-14 sm:py-16"
          />
        </Card>
      ) : (
        <DivisionGrid
          divisions={divisions}
          onEdit={setEditTarget}
          onDelete={handleDeleteClick}
        />
      )}

      <CreateDivisionDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        existing={divisions}
        onSubmit={handleCreate}
      />

      <EditDivisionDialog
        division={editTarget}
        existing={divisions}
        onClose={() => setEditTarget(null)}
        onSubmit={handleEdit}
      />

      <DeleteDivisionDialog
        division={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

function PageHeader({
  onCreate,
  onRefresh,
  loading,
}: {
  onCreate: () => void;
  onRefresh: () => void;
  loading: boolean;
}) {
  return (
    <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5">
        <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
          DIVISION MANAGEMENT
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Divisions
        </h1>
        <p className="max-w-xl text-sm text-muted-foreground">
          Manage the organizational divisions used across the helpdesk to group accounts and tickets.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
        <Button variant="outline" size="sm" onClick={onRefresh} disabled={loading} aria-label="Refresh divisions">
          <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} aria-hidden="true" />
          Refresh
        </Button>
        <Button size="sm" onClick={onCreate}>
          <Plus className="h-4 w-4" />
          Create division
        </Button>
      </div>
    </section>
  );
}

function SearchBar({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-muted/50">
      <div className="flex flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:items-center lg:gap-4">
        <div className="relative flex-1 min-w-0">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="h-10 rounded-lg border-input bg-background pl-9 pr-9 text-sm shadow-none focus-visible:border-primary/40"
            aria-label={placeholder || 'Search'}
          />
          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function DivisionGrid({
  divisions,
  onEdit,
  onDelete,
}: {
  divisions: Division[];
  onEdit: (d: Division) => void;
  onDelete: (d: Division) => void;
}) {
  return (
    <div
      data-testid="divisions-grid"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      {divisions.map((division) => (
        <DivisionOverviewCard
          key={division.id}
          division={division}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}

function DivisionOverviewCard({
  division,
  onEdit,
  onDelete,
}: {
  division: Division;
  onEdit: (d: Division) => void;
  onDelete: (d: Division) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const referenced = division.user_count > 0 || division.ticket_count > 0;
  const initials = useMemo(() => buildInitials(division.name), [division.name]);

  return (
    <Card className="group relative flex flex-col overflow-hidden transition-shadow hover:shadow-md">
      <div className="flex items-start gap-3 px-5 pt-5">
        <div
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border bg-primary/10 text-sm font-semibold text-primary"
        >
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <Link
            href={`/admin/divisions/${division.id}`}
            className="block truncate text-base font-semibold text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
          >
            {division.name}
          </Link>
          {division.description ? (
            <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
              {division.description}
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-muted-foreground">Organizational division</p>
          )}
        </div>
        <div className="-mr-1 -mt-1">
          <DropdownMenu
            align="end"
            trigger={
              <button
                type="button"
                aria-label={`Actions for ${division.name}`}
                className={cn(
                  'inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors',
                  'hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
                  menuOpen && 'bg-muted text-foreground'
                )}
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            }
            open={menuOpen}
            onOpenChange={setMenuOpen}
          >
            <DropdownMenuItem
              icon={<Edit className="h-4 w-4" />}
              onClick={() => {
                setMenuOpen(false);
                onEdit(division);
              }}
            >
              Edit
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
          icon={<Trash2 className="h-4 w-4" />}
          destructive
          onClick={() => {
            setMenuOpen(false);
            onDelete(division);
          }}
        >
          Delete
        </DropdownMenuItem>
          </DropdownMenu>
        </div>
      </div>

      <div className="mx-5 mt-4 grid grid-cols-3 gap-2 rounded-lg border border-border bg-muted/30 p-2.5">
        <Stat
          label="Accounts"
          value={division.user_count}
          icon={<Users className="h-3.5 w-3.5" />}
        />
        <Stat
          label="Tickets"
          value={division.ticket_count}
          icon={<Ticket className="h-3.5 w-3.5" />}
        />
        <Stat
          label="Open"
          value={division.open_ticket_count}
          tone={division.open_ticket_count > 0 ? 'warning' : 'muted'}
          icon={<CircleAlert className="h-3.5 w-3.5" />}
        />
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-border px-5 py-3 text-xs text-muted-foreground">
        {referenced ? (
          <Badge variant="outline" className="text-[10px] font-medium uppercase tracking-wide">
            In use
          </Badge>
        ) : (
          <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            Unused
          </span>
        )}
        <Link
          href={`/admin/divisions/${division.id}`}
          className="inline-flex items-center gap-1 font-medium text-primary transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
        >
          View division
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
}

function Stat({
  label,
  value,
  icon,
  tone = 'default',
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone?: 'default' | 'warning' | 'muted';
}) {
  const valueClass = cn(
    'mt-0.5 text-base font-semibold tabular-nums',
    tone === 'warning' && 'text-warning-fg',
    tone === 'muted' && 'text-muted-foreground',
    tone === 'default' && 'text-foreground'
  );
  return (
    <div className="rounded-md bg-card px-2 py-1.5">
      <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
        {icon}
        {label}
      </p>
      <p className={valueClass}>{value}</p>
    </div>
  );
}

function buildInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '—';
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '—';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function DivisionsSkeleton() {
  return (
    <div
      data-testid="divisions-grid-skeleton"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      {[...Array(6)].map((_, i) => (
        <Card key={i} className="overflow-hidden">
          <div className="space-y-4 px-5 py-5">
            <div className="flex items-start gap-3">
              <Skeleton className="h-11 w-11 rounded-md" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/5" />
                <Skeleton className="h-3 w-4/5" />
              </div>
              <Skeleton className="h-8 w-8 rounded-md" />
            </div>
            <Skeleton className="h-16 w-full rounded-lg" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </Card>
      ))}
    </div>
  );
}

function DivisionFormDialog({
  open,
  onOpenChange,
  title,
  description,
  initialName,
  submitLabel,
  existing,
  excludeId,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  initialName?: string;
  submitLabel: string;
  existing: Division[];
  excludeId?: string;
  onSubmit: (name: string) => Promise<void>;
}) {
  const [name, setName] = useState(initialName ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmed = name.trim();
  const normalized = trimmed.toLowerCase();
  const duplicate = useMemo(() => {
    if (!normalized) return null;
    return (
      existing.find(
        (d) => d.id !== excludeId && d.name.trim().toLowerCase() === normalized
      ) ?? null
    );
  }, [existing, excludeId, normalized]);

  const handle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmed) {
      setError('Division name is required.');
      return;
    }
    if (trimmed.length > 100) {
      setError('Name must be 100 characters or fewer.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(trimmed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed');
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <form onSubmit={handle} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="division-name" className="text-sm font-medium text-foreground">
              Division name
            </label>
            <Input
              id="division-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              maxLength={100}
              placeholder="e.g. IT Support"
              required
              aria-invalid={!!error || !!duplicate}
            />
            {duplicate && (
              <p
                role="alert"
                data-testid="duplicate-warning"
                className="flex items-start gap-1.5 text-xs text-warning-fg"
              >
                <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                A division named &ldquo;{duplicate.name}&rdquo; already exists.
              </p>
            )}
            {error && (
              <p role="alert" className="text-xs text-destructive">
                {error}
              </p>
            )}
          </div>
          <ExistingDivisionList
            existing={existing}
            excludeId={excludeId}
            highlight={trimmed}
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              loading={submitting}
              disabled={!trimmed || (!!duplicate && !error)}
            >
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ExistingDivisionList({
  existing,
  excludeId,
  highlight,
}: {
  existing: Division[];
  excludeId?: string;
  highlight: string;
}) {
  const filtered = useMemo(
    () => existing.filter((d) => d.id !== excludeId).slice(0, 8),
    [existing, excludeId]
  );
  if (filtered.length === 0) return null;
  const normalizedHighlight = highlight.trim().toLowerCase();

  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Existing divisions
      </p>
      <ul
        className="max-h-40 space-y-1 overflow-y-auto rounded-md border border-border bg-muted/30 p-2 text-sm"
        aria-label="Existing divisions"
      >
        {filtered.map((d) => {
          const isDup = normalizedHighlight && d.name.trim().toLowerCase() === normalizedHighlight;
          return (
            <li
              key={d.id}
              className={cn(
                'flex items-center justify-between gap-2 rounded px-2 py-1 text-xs',
                isDup ? 'bg-warning/10 text-warning-fg' : 'text-foreground/80'
              )}
            >
              <span className="truncate">{d.name}</span>
              {isDup ? (
                <span className="text-[10px] font-semibold uppercase tracking-wide">Duplicate</span>
              ) : null}
            </li>
          );
        })}
      </ul>
      {existing.length > filtered.length && (
        <p className="text-[11px] text-muted-foreground">
          Showing {filtered.length} of {existing.length - (excludeId ? 1 : 0)} divisions
        </p>
      )}
    </div>
  );
}

function CreateDivisionDialog({
  open,
  onOpenChange,
  existing,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existing: Division[];
  onSubmit: (name: string) => Promise<void>;
}) {
  return (
    <DivisionFormDialog
      key={`create-${String(open)}`}
      open={open}
      onOpenChange={onOpenChange}
      title="Create division"
      description="Add a new division to organize accounts and tickets."
      submitLabel="Create division"
      existing={existing}
      onSubmit={onSubmit}
    />
  );
}

function EditDivisionDialog({
  division,
  existing,
  onClose,
  onSubmit,
}: {
  division: Division | null;
  existing: Division[];
  onClose: () => void;
  onSubmit: (id: string, name: string) => Promise<void>;
}) {
  return (
    <DivisionFormDialog
      key={`edit-${division?.id ?? 'closed'}`}
      open={division !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Edit division"
      description="Update the name of this division. Existing accounts and tickets keep their reference."
      initialName={division?.name ?? ''}
      submitLabel="Save changes"
      existing={existing}
      excludeId={division?.id}
      onSubmit={async (name) => {
        if (!division) return;
        await onSubmit(division.id, name);
      }}
    />
  );
}

function DeleteDivisionDialog({
  division,
  onClose,
  onConfirm,
}: {
  division: Division | null;
  onClose: () => void;
  onConfirm: (d: Division) => Promise<void>;
}) {
  const open = division !== null;
  const referenced = !!division && (division.user_count > 0 || division.ticket_count > 0);
  const [confirming, setConfirming] = useState(false);
  const divisionId = division?.id ?? 'closed';

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-md" key={divisionId}>
        <DialogHeader>
          <DialogTitle>Delete division</DialogTitle>
          {referenced && division ? (
            <>
              <DialogDescription>
                <span className="block text-foreground">
                  This division can&rsquo;t be deleted.
                </span>
              </DialogDescription>
              <DialogDescription>
                {division.user_count} account{division.user_count === 1 ? '' : 's'} and {division.ticket_count} ticket{division.ticket_count === 1 ? '' : 's'} are currently associated with this division. Move those records to another division before deleting it.
              </DialogDescription>
            </>
          ) : (
            <DialogDescription>
              Are you sure you want to permanently delete <span className="font-semibold text-foreground">{division?.name}</span>? This action cannot be undone.
            </DialogDescription>
          )}
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {referenced ? 'Close' : 'Cancel'}
          </Button>
          {!referenced && (
            <Button
              variant="destructive"
              loading={confirming}
              onClick={async () => {
                if (!division) return;
                setConfirming(true);
                await onConfirm(division);
                setConfirming(false);
              }}
            >
              Delete division
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
