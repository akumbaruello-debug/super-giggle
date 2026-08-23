'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Edit, Trash2, MoreHorizontal, CircleAlert, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/Dialog';
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/DropdownMenu';
import { Input } from '@/components/ui/Input';
import { useNotification } from '@/hooks/useNotification';
import { cn } from '@/lib/utils';

const updateDivision = async (id: string, name: string) => {
  const res = await fetch(`/api/divisions/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || 'Failed to update division');
  }
  return json.data as { id: string; name: string };
};

const deleteDivision = async (id: string) => {
  const res = await fetch(`/api/divisions/${id}`, { method: 'DELETE' });
  const json = await res.json();
  if (!res.ok) {
    const err = new Error(json.error || 'Failed to delete division') as Error & {
      code?: string;
      details?: { user_count: number; ticket_count: number };
    };
    err.code = json.code;
    err.details = json.details;
    throw err;
  }
};

const fetchExistingDivisions = async (excludeId: string) => {
  const res = await fetch('/api/divisions?counts=false');
  if (!res.ok) return [];
  const json = await res.json();
  return ((json.data ?? []) as Array<{ id: string; name: string }>).filter(
    (d) => d.id !== excludeId
  );
};

export function DivisionActions({
  divisionId,
  divisionName,
  userCount,
  ticketCount,
  referenced,
}: {
  divisionId: string;
  divisionName: string;
  userCount: number;
  ticketCount: number;
  referenced: boolean;
}) {
  const router = useRouter();
  const { addNotification } = useNotification();
  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <div className="flex flex-wrap items-center justify-end gap-3 sm:shrink-0">
      <Button asChild variant="outline" size="sm">
        <Link href="/admin/divisions">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All divisions
        </Link>
      </Button>
      <Button size="sm" onClick={() => setEditOpen(true)}>
        <Edit className="h-4 w-4" aria-hidden="true" />
        Edit division
      </Button>
      <DropdownMenu
        align="end"
        trigger={
          <button
            type="button"
            aria-label="More actions"
            className={cn(
              'inline-flex h-9 w-9 items-center justify-center rounded-md border border-input bg-card text-muted-foreground transition-colors',
              'hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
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
            setEditOpen(true);
          }}
        >
          Edit
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          icon={<Trash2 className="h-4 w-4" />}
          destructive
          disabled={referenced}
          onClick={() => {
            if (referenced) return;
            setMenuOpen(false);
            setDeleteOpen(true);
          }}
        >
          Delete
        </DropdownMenuItem>
      </DropdownMenu>

      <EditDivisionDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        divisionId={divisionId}
        initialName={divisionName}
        onSaved={() => {
          addNotification('Success', `Division renamed to "${divisionName}"`, 'success');
          setEditOpen(false);
          router.refresh();
        }}
      />

      <DeleteDivisionDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        divisionId={divisionId}
        divisionName={divisionName}
        userCount={userCount}
        ticketCount={ticketCount}
        onDeleted={() => {
          addNotification('Success', `Division "${divisionName}" deleted`, 'success');
          setDeleteOpen(false);
          router.push('/admin/divisions');
        }}
        onError={(message) => addNotification('Error', message, 'error')}
      />
    </div>
  );
}

function EditDivisionDialog({
  open,
  onOpenChange,
  divisionId,
  initialName,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  divisionId: string;
  initialName: string;
  onSaved: (name: string) => void;
}) {
  const [name, setName] = useState(initialName);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [existing, setExisting] = useState<Array<{ id: string; name: string }>>([]);

  const handleOpen = async (next: boolean) => {
    if (next && existing.length === 0) {
      try {
        const data = await fetchExistingDivisions(divisionId);
        setExisting(data);
      } catch {
        setExisting([]);
      }
    }
    if (next) {
      setName(initialName);
      setError(null);
    }
    onOpenChange(next);
  };

  const trimmed = name.trim();
  const normalized = trimmed.toLowerCase();
  const duplicate = existing.find(
    (d) => d.name.trim().toLowerCase() === normalized
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmed) {
      setError('Division name is required.');
      return;
    }
    if (trimmed.length > 100) {
      setError('Name must be 100 characters or fewer.');
      return;
    }
    if (duplicate) {
      setError(`A division named "${duplicate.name}" already exists.`);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const updated = await updateDivision(divisionId, trimmed);
      onSaved(updated.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update division');
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit division</DialogTitle>
          <DialogDescription>
            Update the name of this division. Existing accounts and tickets keep their reference.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="edit-division-name" className="text-sm font-medium text-foreground">
              Division name
            </label>
            <Input
              id="edit-division-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              maxLength={100}
              required
              aria-invalid={!!error || !!duplicate}
            />
            {duplicate && !error && (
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
          {existing.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Existing divisions
              </p>
              <ul
                className="max-h-40 space-y-1 overflow-y-auto rounded-md border border-border bg-muted/30 p-2 text-sm"
                aria-label="Existing divisions"
              >
                {existing.slice(0, 8).map((d) => {
                  const isDup = normalized && d.name.trim().toLowerCase() === normalized;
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
                        <span className="text-[10px] font-semibold uppercase tracking-wide">
                          Duplicate
                        </span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              loading={submitting}
              disabled={!trimmed || (!!duplicate && !error)}
            >
              Save changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteDivisionDialog({
  open,
  onOpenChange,
  divisionId,
  divisionName,
  userCount,
  ticketCount,
  onDeleted,
  onError,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  divisionId: string;
  divisionName: string;
  userCount: number;
  ticketCount: number;
  onDeleted: () => void;
  onError: (message: string) => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const referenced = userCount > 0 || ticketCount > 0;

  const handleDelete = async () => {
    setSubmitting(true);
    try {
      await deleteDivision(divisionId);
      onDeleted();
    } catch (err) {
      const e = err as Error & { code?: string; details?: { user_count: number; ticket_count: number } };
      if (e.code === 'FOREIGN_KEY_VIOLATION') {
        const u = e.details?.user_count ?? 0;
        const t = e.details?.ticket_count ?? 0;
        const parts: string[] = [];
        if (u > 0) parts.push(`${u} account${u === 1 ? '' : 's'}`);
        if (t > 0) parts.push(`${t} ticket${t === 1 ? '' : 's'}`);
        onError(
          `"${divisionName}" is currently assigned to ${parts.join(' and ')}. Move those records to another division before deleting.`
        );
        onOpenChange(false);
      } else {
        onError(e.message || 'Failed to delete division');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Delete division</DialogTitle>
          {referenced ? (
            <>
              <DialogDescription>
                <span className="block text-foreground">
                  This division can&rsquo;t be deleted.
                </span>
              </DialogDescription>
              <DialogDescription>
                {userCount} account{userCount === 1 ? '' : 's'} and {ticketCount} ticket{ticketCount === 1 ? '' : 's'} are currently associated with this division. Move those records to another division before deleting it.
              </DialogDescription>
            </>
          ) : (
            <DialogDescription>
              Are you sure you want to permanently delete <span className="font-semibold text-foreground">{divisionName}</span>? This action cannot be undone.
            </DialogDescription>
          )}
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
            {referenced ? 'Close' : 'Cancel'}
          </Button>
          {!referenced && (
            <Button variant="destructive" loading={submitting} onClick={handleDelete}>
              Delete division
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
