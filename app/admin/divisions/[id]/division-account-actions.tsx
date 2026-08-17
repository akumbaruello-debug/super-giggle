'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Avatar, AvatarFallback } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { useNotification } from '@/hooks/useNotification';

interface SelectableUser {
  id: string;
  full_name: string | null;
  email: string;
  role: string;
  status: string;
  division_id: string | null;
  divisions?: { name: string } | null;
  created_at: string;
}

class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function assignUserToDivision(userId: string, divisionId: string) {
  const res = await fetch(`/api/users/${userId}/division`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ division_id: divisionId }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new ApiError(res.status, json.error || 'Failed to assign user', json.details);
  }
  return json;
}

async function removeUserFromDivision(userId: string) {
  const res = await fetch(`/api/users/${userId}/division`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ division_id: null }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new ApiError(res.status, json.error || 'Failed to remove user', json.details);
  }
  return json;
}

async function fetchUsers(search?: string): Promise<SelectableUser[]> {
  const params = new URLSearchParams({ limit: '100' });
  if (search) params.set('search', search);
  const res = await fetch(`/api/users?${params.toString()}`);
  const json = await res.json();
  if (!res.ok) {
    throw new ApiError(res.status, json.error || 'Failed to fetch users');
  }
  return (json.data?.users ?? []) as SelectableUser[];
}

function getUserInitials(name: string | null, fallback: string): string {
  const source = name || fallback || '';
  if (!source) return '?';
  const parts = source.split(' ').filter(Boolean);
  if (parts.length === 0) return source.charAt(0).toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// ─── AddAccountButton ───────────────────────────────────

export function AddAccountButton({
  divisionId,
  divisionName,
}: {
  divisionId: string;
  divisionName: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        + Add Account
      </Button>
      <AddAccountDialog
        open={open}
        onOpenChange={setOpen}
        divisionId={divisionId}
        divisionName={divisionName}
      />
    </>
  );
}

function AddAccountDialog({
  open,
  onOpenChange,
  divisionId,
  divisionName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  divisionId: string;
  divisionName: string;
}) {
  const router = useRouter();
  const { addNotification } = useNotification();

  const [search, setSearch] = useState('');
  const [users, setUsers] = useState<SelectableUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedUser, setSelectedUser] = useState<SelectableUser | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchUsers();
      const eligible = data.filter(
        (u) => u.status === 'ACTIVE' && u.division_id !== divisionId
      );
      setUsers(eligible);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [divisionId]);

  /* eslint-disable react-hooks/set-state-in-effect -- safe: dialog lifecycle effect */
  useEffect(() => {
    if (open) {
      void loadUsers();
    } else {
      setSearch('');
      setSelectedUser(null);
      setUsers([]);
      setError(null);
    }
  }, [open, loadUsers]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const filtered = users.filter(
    (u) =>
      !search ||
      (u.full_name || '').toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
  );

  const isReassignment = selectedUser && selectedUser.division_id !== null;

  const handleAssign = async () => {
    if (!selectedUser) return;
    setSubmitting(true);
    setError(null);
    try {
      await assignUserToDivision(selectedUser.id, divisionId);
      addNotification(
        'Success',
        `${selectedUser.full_name || selectedUser.email} was assigned to ${divisionName}.`,
        'success'
      );
      onOpenChange(false);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 403) {
          addNotification(
            'Error',
            'You do not have permission to assign users to divisions.',
            'error'
          );
          onOpenChange(false);
        } else if (err.status === 404) {
          addNotification('Error', 'User or division not found.', 'error');
        } else {
          setError(err.message || 'Failed to assign user');
        }
      } else {
        setError(err instanceof Error ? err.message : 'Failed to assign user');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Account</DialogTitle>
          <DialogDescription>
            Select an existing user to assign to {divisionName}.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Input
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* User list */}
          <div className="max-h-64 overflow-y-auto">
            {loading ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))}
              </div>
            ) : error ? (
              <div className="text-center py-4 text-sm text-destructive">
                {error}
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-4 text-sm text-muted-foreground">
                No matching users found.
              </div>
            ) : (
              <div className="space-y-1">
                {filtered.map((user) => {
                  const inOtherDivision =
                    user.division_id !== null && user.division_id !== divisionId;
                  return (
                    <button
                      key={user.id}
                      type="button"
                      className={cn(
                        'w-full rounded-md border border-border p-3 text-left transition-colors',
                        selectedUser?.id === user.id
                          ? 'border-primary bg-primary/5'
                          : 'hover:bg-muted/50'
                      )}
                      onClick={() => setSelectedUser(user)}
                    >
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="text-xs">
                            {getUserInitials(user.full_name, user.email)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium">
                            {user.full_name || user.email}
                          </div>
                          <div className="text-sm text-muted-foreground truncate">
                            {user.email}
                          </div>
                          {inOtherDivision && (
                            <div className="text-xs text-muted-foreground mt-1">
                              Already in:{' '}
                              {user.divisions?.name || 'another division'}
                            </div>
                          )}
                        </div>
                        {user.role === 'ADMIN' && (
                          <Badge variant="secondary" className="text-xs">
                            Admin
                          </Badge>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Confirmation area */}
          {selectedUser && (
            <div className="border-t pt-3 space-y-2">
              {isReassignment ? (
                <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm">
                  <span className="text-amber-600">⚠</span>
                  <div>
                    <p className="font-medium text-amber-800">
                      Reassignment warning
                    </p>
                    <p className="text-amber-700">
                      {selectedUser.full_name || selectedUser.email} is already
                      assigned to{' '}
                      {selectedUser.divisions?.name || 'another division'}. This will move
                      them to {divisionName}.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">
                  Add {selectedUser.full_name || selectedUser.email} to{' '}
                  {divisionName}?
                </div>
              )}
              {error && (
                <div className="text-sm text-destructive">{error}</div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleAssign}
            disabled={!selectedUser || submitting}
          >
            {submitting
              ? 'Saving...'
              : isReassignment
                ? 'Move'
                : 'Add'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── RemoveAccountButton ─────────────────────────────────

export function RemoveAccountButton({
  userId,
  userName,
  userEmail,
  divisionName,
}: {
  userId: string;
  userName: string | null;
  userEmail: string;
  divisionName: string;
}) {
  const [open, setOpen] = useState(false);
  const displayName = userName || userEmail;

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
      >
        Remove
      </Button>
      <RemoveAccountDialog
        open={open}
        onOpenChange={setOpen}
        userId={userId}
        displayName={displayName}
        divisionName={divisionName}
      />
    </>
  );
}

function RemoveAccountDialog({
  open,
  onOpenChange,
  userId,
  displayName,
  divisionName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  displayName: string;
  divisionName: string;
}) {
  const router = useRouter();
  const { addNotification } = useNotification();
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRemove = async () => {
    setRemoving(true);
    setError(null);
    try {
      await removeUserFromDivision(userId);
      addNotification(
        'Success',
        `${displayName} was removed from ${divisionName}.`,
        'success'
      );
      onOpenChange(false);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 403) {
          addNotification(
            'Error',
            'You do not have permission to remove users from divisions.',
            'error'
          );
          onOpenChange(false);
        } else if (err.status === 404) {
          addNotification('Error', 'User not found.', 'error');
        } else {
          setError(err.message || 'Failed to remove user');
        }
      } else {
        setError(err instanceof Error ? err.message : 'Failed to remove user');
      }
    } finally {
      setRemoving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove {displayName} from {divisionName}?</DialogTitle>
          <DialogDescription>
            This will remove the user from this division.
            The user account itself will not be deleted.
          </DialogDescription>
        </DialogHeader>
        {error && (
          <div className="text-sm text-destructive">{error}</div>
        )}
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={removing}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleRemove}
            disabled={removing}
          >
            {removing ? 'Removing...' : 'Remove'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
