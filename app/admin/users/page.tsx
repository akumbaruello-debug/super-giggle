'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Plus, RefreshCw, Users, Filter } from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase/browser';
import { UserTable } from '@/components/UserTable';
import { UserSearch } from '@/components/UserSearch';
import type { RoleFilter, StatusFilter } from '@/components/UserFilter';
import { DropdownMenu, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/DropdownMenu';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select';
import { useNotification } from '@/hooks/useNotification';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/Dialog';
import {
  AdminUserEditDialog,
  AdminUserEditDialogHeader,
  AdminUserEditDialogTitle,
  AdminUserEditDialogDescription,
  AdminUserEditDialogBody,
  AdminUserEditDialogFooter,
} from '@/components/ui/AdminUserEditDialog';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog';

type User = {
  id: string;
  full_name: string;
  email: string;
  role: 'ADMIN' | 'USER';
  division_id?: string;
  status: 'ACTIVE' | 'BANNED' | 'PENDING_INVITATION' | 'DELETED';
  created_at: string;
  division_name?: string;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

type FetchUsersResult = {
  users: User[];
  pagination: Pagination;
};

type Division = {
  id: string;
  name: string;
};

export type UserForEdit = {
  id: string;
  full_name: string;
  email: string;
  role: 'ADMIN' | 'USER';
  division_id?: string | null;
  status: 'ACTIVE' | 'BANNED' | 'PENDING_INVITATION' | 'DELETED';
  division_name?: string;
  created_at: string;
};

const checkAdmin = async (): Promise<boolean> => {
  const res = await fetch('/api/auth/admin/check');
  if (!res.ok) return false;
  const data = await res.json();
  return data.admin || false;
};

const fetchUsers = async (params: {
  page: number;
  limit: number;
  search?: string;
  role?: string;
  status?: string;
  division_id?: string;
  sortBy?: string;
  sortOrder?: string;
}): Promise<FetchUsersResult> => {
  const queryParams = new URLSearchParams({
    page: params.page?.toString() || '1',
    limit: params.limit?.toString() || '10',
    ...(params.search && { search: params.search }),
    ...(params.role && { role: params.role }),
    ...(params.status && { status: params.status }),
    ...(params.division_id && { division_id: params.division_id }),
    ...(params.sortBy && { sortBy: params.sortBy }),
    ...(params.sortOrder && { sortOrder: params.sortOrder }),
  });

  const res = await fetch(`/api/users?${queryParams.toString()}`);
  if (!res.ok) {
    return { users: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 1 } };
  }
  const json = await res.json();
  return (json.data ?? json) as FetchUsersResult;
};

const fetchDivisions = async (): Promise<Division[]> => {
  const res = await fetch('/api/divisions');
  if (!res.ok) return [];
  const json = await res.json();
  return (json.data ?? []) as Division[];
};

export default function AdminUserManagementPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { addNotification } = useNotification();

  const [users, setUsers] = useState<User[]>([]);
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');
  const [currentUser, setCurrentUser] = useState<{ id: string; role: string } | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [sortBy, setSortBy] = useState<'name' | 'email' | 'role' | 'status' | 'created_at'>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [divisionFilter, setDivisionFilter] = useState<string>(
    searchParams.get('division_id') || ''
  );
  const divisionLabel = useMemo(() => {
    if (!divisionFilter) return null;
    return divisions.find((d) => d.id === divisionFilter)?.name ?? null;
  }, [divisionFilter, divisions]);

  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<string | null>(null);
  const [restoreConfirmOpen, setRestoreConfirmOpen] = useState(false);
  const [userToRestore, setUserToRestore] = useState<string | null>(null);
  const [banConfirmOpen, setBanConfirmOpen] = useState(false);
  const [userToBan, setUserToBan] = useState<User | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [userToReset, setUserToReset] = useState<User | null>(null);
  const [editUser, setEditUser] = useState<UserForEdit | null>(null);

  useEffect(() => {
    const init = async () => {
      const isAdmin = await checkAdmin();
      if (!isAdmin) {
        router.replace('/dashboard/tickets');
        return;
      }
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentUser({ id: user.id, role: user.user_metadata?.role || 'USER' });
      }
    };
    init();
  }, [router]);

  useEffect(() => {
    const loadDivisions = async () => {
      const divs = await fetchDivisions();
      setDivisions(divs);
    };
    loadDivisions();
  }, []);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchUsers({
        page,
        limit: 10,
        search: searchTerm || undefined,
        role: roleFilter !== 'ALL' ? roleFilter : undefined,
        status: statusFilter !== 'ALL' ? (statusFilter === 'PENDING' ? 'PENDING_INVITATION' : statusFilter) : undefined,
        division_id: divisionFilter || undefined,
        sortBy,
        sortOrder,
      });
      setUsers(data.users || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalCount(data.pagination?.total ?? (data.users?.length ?? 0));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [page, searchTerm, statusFilter, roleFilter, sortBy, sortOrder, divisionFilter]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadUsers();
  }, [loadUsers]);

  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const hasActiveFilters = roleFilter !== 'ALL' || statusFilter !== 'ALL' || !!divisionFilter;
  const activeFilterCount = (roleFilter !== 'ALL' ? 1 : 0) + (statusFilter !== 'ALL' ? 1 : 0) + (divisionFilter ? 1 : 0);

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  const handleRoleChange = async (userId: string, newRole: 'ADMIN' | 'USER') => {
    if (userId === currentUser?.id) {
      addNotification('Error', 'Cannot change your own role', 'error');
      return;
    }
    const res = await fetch(`/api/users/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: newRole })
    });
    if (res.ok) {
      loadUsers();
      addNotification('Success', 'User role updated', 'success');
    } else {
      addNotification('Error', 'Failed to update role', 'error');
    }
  };

  const handleBan = (userId: string) => {
    const user = users.find(u => u.id === userId);
    if (user) {
      setUserToBan(user);
      setBanConfirmOpen(true);
    }
  };

  const handleConfirmBan = async () => {
    if (!userToBan) return;
    const endpoint = userToBan.status === 'ACTIVE' ? 'ban' : 'unban';
    const res = await fetch(`/api/users/${userToBan.id}/${endpoint}`, { method: 'PUT' });
    if (res.ok) {
      loadUsers();
      addNotification('Success', userToBan.status === 'ACTIVE' ? 'User banned' : 'User unbanned', 'success');
    } else {
      addNotification('Error', 'Failed to update user status', 'error');
    }
    setBanConfirmOpen(false);
    setUserToBan(null);
  };

  const handleUnban = (userId: string) => {
    const user = users.find(u => u.id === userId);
    if (user) {
      setUserToBan(user);
      setBanConfirmOpen(true);
    }
  };

  const handleEdit = (userId: string) => {
    const user = users.find(u => u.id === userId);
    if (user) {
      setEditUser(user);
    }
  };

  const handleView = (userId: string) => {
    router.push(`/admin/users/${userId}`);
  };

  const handleDelete = (userId: string) => {
    setUserToDelete(userId);
    setDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!userToDelete) return;
    const res = await fetch(`/api/users/${userToDelete}/soft-delete`, { method: 'POST' });
    if (res.ok) {
      loadUsers();
      addNotification('Success', 'User deleted', 'success');
    } else {
      addNotification('Error', 'Failed to delete user', 'error');
    }
    setDeleteConfirmOpen(false);
    setUserToDelete(null);
  };

  const handleRestore = (userId: string) => {
    setUserToRestore(userId);
    setRestoreConfirmOpen(true);
  };

  const handleConfirmRestore = async () => {
    if (!userToRestore) return;
    const res = await fetch(`/api/users/${userToRestore}/restore`, { method: 'POST' });
    if (res.ok) {
      loadUsers();
      addNotification('Success', 'User restored', 'success');
    } else {
      addNotification('Error', 'Failed to restore user', 'error');
    }
    setRestoreConfirmOpen(false);
    setUserToRestore(null);
  };

  const handleResetPassword = async (userId: string) => {
    const user = users.find(u => u.id === userId);
    if (user) {
      setUserToReset(user);
      setResetConfirmOpen(true);
    }
  };

  const handleConfirmResetPassword = async () => {
    if (!userToReset) return;
    const res = await fetch(`/api/users/${userToReset.id}/reset-password`, { method: 'POST' });
    if (res.ok) {
      addNotification('Info', 'Password reset email sent', 'info');
    } else {
      addNotification('Error', 'Failed to send reset email', 'error');
    }
    setResetConfirmOpen(false);
    setUserToReset(null);
  };

  const handleInvite = async (email: string, role: 'ADMIN' | 'USER', divisionId?: string) => {
    const existingUser = users.find(u => u.email === email);
    if (existingUser) {
      addNotification('Error', 'User with this email already exists', 'error');
      return;
    }
    const res = await fetch('/api/users/invite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, role, division_id: divisionId })
    });
    if (res.ok) {
      setIsInviteModalOpen(false);
      loadUsers();
      addNotification('Success', 'User invited successfully', 'success');
    } else {
      let errorMessage = 'Failed to send invitation';
      try {
        const errorData = await res.json();
        if (errorData?.error) {
          errorMessage = errorData.error;
        }
      } catch {
        // keep generic fallback
      }
      addNotification('Error', errorMessage, 'error');
    }
  };

  const handleSort = (column: typeof sortBy) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setRoleFilter('ALL');
    setPage(1);
    if (divisionFilter) {
      setDivisionFilter('');
      const next = new URLSearchParams(searchParams.toString());
      next.delete('division_id');
      const qs = next.toString();
      router.replace(`/admin/users${qs ? `?${qs}` : ''}`);
    }
  };

  const clearDivision = () => {
    setDivisionFilter('');
    const next = new URLSearchParams(searchParams.toString());
    next.delete('division_id');
    const qs = next.toString();
    router.replace(`/admin/users${qs ? `?${qs}` : ''}`);
  };

  const hasFilters = searchTerm !== '' || statusFilter !== 'ALL' || !!divisionFilter;

  if (loading && users.length === 0) {
    return <LoadingState message="Loading users..." />;
  }

  if (error) {
    return (
      <div className="space-y-6 sm:space-y-8">
        <PageHeader onInvite={() => setIsInviteModalOpen(true)} />
        <div className="rounded-xl border border-border bg-card px-6 py-10">
          <ErrorState
            title="Failed to load users"
            message={error}
            onRetry={() => loadUsers()}
          />
        </div>
        <Dialog open={isInviteModalOpen} onOpenChange={setIsInviteModalOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Invite User</DialogTitle>
              <DialogDescription>Send an invitation to a new user</DialogDescription>
            </DialogHeader>
            <InviteUserForm onSubmit={handleInvite} divisions={divisions} />
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <PageHeader
        onInvite={() => setIsInviteModalOpen(true)}
        onRefresh={() => loadUsers()}
        totalCount={totalCount}
      />

      <div className="rounded-xl border border-border bg-muted/50">
        <div className="flex flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:items-center lg:gap-4">
          <UserSearch
            value={searchTerm}
            onChange={setSearchTerm}
            onSearch={() => loadUsers()}
          />
          <DropdownMenu
            open={isFilterDropdownOpen}
            onOpenChange={setIsFilterDropdownOpen}
            align="start"
            sideOffset={4}
            contentClassName="min-w-[280px] p-4"
            trigger={
              <button
                type="button"
                className={cn(
                  'inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                  hasActiveFilters
                    ? 'border-primary/30 bg-primary/10 text-primary hover:bg-primary/15'
                    : 'border-input bg-background text-muted-foreground hover:border-primary/30 hover:bg-muted hover:text-foreground'
                )}
                aria-label="Open filters"
              >
                <Filter className="h-3.5 w-3.5" />
                <span>Filter</span>
                {hasActiveFilters && (
                  <span className="ml-1 inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-medium text-primary-foreground">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            }
          >
            <DropdownMenuLabel className="px-0 py-2 text-sm font-semibold">Status</DropdownMenuLabel>
            <div className="grid grid-cols-2 gap-1.5 mb-3">
              {(['ALL', 'ACTIVE', 'PENDING', 'BANNED', 'DELETED'] as const).map((status) => (
                <DropdownMenuItem
                  key={status}
                  onClick={() => {
                    setStatusFilter(status);
                    setIsFilterDropdownOpen(false);
                  }}
                  className={cn(
                    'justify-center rounded-md',
                    statusFilter === status && 'bg-primary/10 text-primary font-semibold'
                  )}
                >
                  {status === 'ALL' ? 'All' : status.charAt(0).toUpperCase() + status.slice(1)}
                </DropdownMenuItem>
              ))}
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="px-0 py-2 text-sm font-semibold">Role</DropdownMenuLabel>
            <div className="grid grid-cols-2 gap-1.5 mb-3">
              {(['ALL', 'ADMIN', 'USER'] as const).map((role) => (
                <DropdownMenuItem
                  key={role}
                  onClick={() => {
                    setRoleFilter(role);
                    setIsFilterDropdownOpen(false);
                  }}
                  className={cn(
                    'justify-center rounded-md',
                    roleFilter === role && 'bg-primary/10 text-primary font-semibold'
                  )}
                >
                  {role === 'ALL' ? 'All' : role === 'ADMIN' ? 'Admins' : 'Users'}
                </DropdownMenuItem>
              ))}
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="px-0 py-2 text-sm font-semibold">Division</DropdownMenuLabel>
            <div className="space-y-1.5 mb-3">
              <DropdownMenuItem
                onClick={() => {
                  setDivisionFilter('');
                  setIsFilterDropdownOpen(false);
                }}
                className={cn(
                  'rounded-md',
                  !divisionFilter && 'bg-primary/10 text-primary font-semibold'
                )}
              >
                All divisions
              </DropdownMenuItem>
              {divisions.map(d => (
                <DropdownMenuItem
                  key={d.id}
                  onClick={() => {
                    setDivisionFilter(d.id);
                    setIsFilterDropdownOpen(false);
                  }}
                  className={cn(
                    'rounded-md',
                    divisionFilter === d.id && 'bg-primary/10 text-primary font-semibold'
                  )}
                >
                  {d.name}
                </DropdownMenuItem>
              ))}
            </div>
            {hasActiveFilters && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => {
                    handleClearFilters();
                    setIsFilterDropdownOpen(false);
                  }}
                  className="text-primary font-medium justify-center"
                >
                  Clear filters
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenu>
        </div>

        {hasFilters && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border bg-muted/30 px-3 py-2 sm:px-4 text-xs text-muted-foreground">
            {divisionFilter && (
              <span className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 font-medium text-foreground">
                Division: {divisionLabel ?? divisionFilter}
                <button
                  type="button"
                  onClick={clearDivision}
                  aria-label="Clear division filter"
                  className="ml-1 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  ×
                </button>
              </span>
            )}
            <span className="font-medium text-foreground">
              Showing {users.length} of {totalCount} user{totalCount === 1 ? '' : 's'}
            </span>
            <span className="hidden sm:inline" aria-hidden="true">
              ·
            </span>
            <span>Filters applied — click Clear to reset</span>
          </div>
        )}
      </div>

      {!loading && users.length === 0 ? (
        <div className="rounded-xl border border-border bg-card">
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title={hasFilters ? 'No matching users' : 'No users yet'}
            description={
              hasFilters
                ? 'Try adjusting your filters or search terms to find what you are looking for.'
                : 'Invite your first user to get started managing access.'
            }
            action={
              hasFilters ? (
                <Button variant="outline" size="sm" onClick={handleClearFilters}>
                  Reset filters
                </Button>
              ) : (
                <Button size="sm" onClick={() => setIsInviteModalOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Invite user
                </Button>
              )
            }
            className="px-6 py-14 sm:py-16"
          />
        </div>
      ) : (
        <UserTable
          users={users}
          loading={loading}
          onRoleChange={handleRoleChange}
          onBan={handleBan}
          onUnban={handleUnban}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onRestore={handleRestore}
          onResetPassword={handleResetPassword}
          onView={handleView}
          onPageChange={handlePageChange}
          page={page}
          totalPages={totalPages}
          isCurrentUserId={currentUser ? users.some(u => u.id === currentUser.id) : false}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={handleSort}
        />
      )}

      <ConfirmationDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title="Delete User"
        description="This action cannot be undone. The user will be soft-deleted and can be restored later."
        confirmLabel="Delete"
        destructive
        onConfirm={handleConfirmDelete}
      />

      <ConfirmationDialog
        open={restoreConfirmOpen}
        onOpenChange={setRestoreConfirmOpen}
        title="Restore User"
        description="Are you sure you want to restore this deleted user?"
        confirmLabel="Restore"
        onConfirm={handleConfirmRestore}
      />

      <ConfirmationDialog
        open={banConfirmOpen}
        onOpenChange={setBanConfirmOpen}
        title={userToBan?.status === 'ACTIVE' ? 'Ban User' : 'Unban User'}
        description={userToBan?.status === 'ACTIVE'
          ? 'This user will be unable to access the system until unbanned.'
          : 'This user will regain access to the system.'}
        confirmLabel={userToBan?.status === 'ACTIVE' ? 'Ban' : 'Unban'}
        destructive={userToBan?.status === 'ACTIVE'}
        onConfirm={handleConfirmBan}
      />

      <ConfirmationDialog
        open={resetConfirmOpen}
        onOpenChange={setResetConfirmOpen}
        title="Reset Password"
        description="A password reset email will be sent to this user."
        confirmLabel="Send Reset"
        onConfirm={handleConfirmResetPassword}
      />

      <Dialog open={isInviteModalOpen} onOpenChange={setIsInviteModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite user</DialogTitle>
            <DialogDescription>Send an invitation to a new user</DialogDescription>
          </DialogHeader>
          <InviteUserForm onSubmit={handleInvite} divisions={divisions} />
        </DialogContent>
      </Dialog>

      <AdminUserEditDialog
        open={!!editUser}
        onOpenChange={(open) => {
          if (!open) setEditUser(null);
        }}
      >
        <AdminUserEditDialogHeader>
          <AdminUserEditDialogTitle>Edit User</AdminUserEditDialogTitle>
          <AdminUserEditDialogDescription>
            Update user details, role, and account status
          </AdminUserEditDialogDescription>
        </AdminUserEditDialogHeader>
        <AdminUserEditDialogBody>
          {editUser && (
            <EditUserForm
              user={editUser}
              divisions={divisions}
              onSubmit={(updated) => {
                loadUsers();
                setEditUser(null);
                addNotification('Success', 'User updated successfully', 'success');
              }}
              onCancel={() => setEditUser(null)}
            />
          )}
        </AdminUserEditDialogBody>
      </AdminUserEditDialog>
    </div>
  );
}

function PageHeader({
  onInvite,
  onRefresh,
  totalCount,
}: {
  onInvite: () => void;
  onRefresh?: () => void;
  totalCount?: number;
}) {
  return (
    <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5">
        <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
          USER MANAGEMENT
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          User management
        </h1>
        <p className="max-w-xl text-sm text-muted-foreground">
          Manage user access, roles, and account status across the helpdesk.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
        {typeof totalCount === 'number' && (
          <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Total
            </span>
            <span className="text-base font-semibold tabular-nums text-foreground">
              {totalCount}
            </span>
          </div>
        )}
        {onRefresh && (
          <Button variant="outline" size="sm" onClick={onRefresh}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        )}
        <Button size="sm" onClick={onInvite}>
          <Plus className="h-4 w-4" />
          Invite user
        </Button>
      </div>
    </section>
  );
}

function InviteUserForm({ onSubmit, divisions }: {
  onSubmit: (email: string, role: 'ADMIN' | 'USER', divisionId?: string) => void;
  divisions: Division[];
}) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'ADMIN' | 'USER'>('USER');
  const [divisionId, setDivisionId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setSubmitting(true);
    await onSubmit(email, role, divisionId || undefined);
    setSubmitting(false);
    setEmail('');
    setRole('USER');
    setDivisionId('');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="invite-email" className="text-sm font-medium text-foreground">
          Email
        </label>
        <Input
          id="invite-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="user@example.com"
          required
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="invite-role" className="text-sm font-medium text-foreground">
          Role
        </label>
        <Select value={role} onValueChange={(value) => setRole(value as 'ADMIN' | 'USER')}>
          <SelectTrigger id="invite-role">
            <SelectValue placeholder="Select role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="USER">User</SelectItem>
            <SelectItem value="ADMIN">Admin</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {divisions.length > 0 && (
        <div className="space-y-1.5">
          <label htmlFor="invite-division" className="text-sm font-medium text-foreground">
            Division <span className="text-xs font-normal text-muted-foreground">(optional)</span>
          </label>
          <Select value={divisionId || 'none'} onValueChange={(value) => setDivisionId(value === 'none' ? '' : value)}>
            <SelectTrigger id="invite-division">
              <SelectValue placeholder="No division" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No division</SelectItem>
              {divisions.map(d => (
                <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
        <Button type="submit" disabled={submitting} loading={submitting}>
          {submitting ? 'Sending...' : 'Send invitation'}
        </Button>
      </div>
    </form>
  );
}

interface EditUserFormProps {
  user: UserForEdit;
  divisions: Division[];
  onSubmit: (updatedUser: UserForEdit) => void;
  onCancel: () => void;
}

function EditUserForm({ user, divisions, onSubmit, onCancel }: EditUserFormProps) {
  const { addNotification } = useNotification();
  const [fullName, setFullName] = useState(user.full_name || '');
  const [role, setRole] = useState<'ADMIN' | 'USER'>(user.role || 'USER');
  const [divisionId, setDivisionId] = useState<string>(user.division_id || '');
  const [statusValue, setStatusValue] = useState<'ACTIVE' | 'BANNED' | 'PENDING_INVITATION' | 'DELETED'>(
    user.status === 'DELETED' ? 'ACTIVE' : user.status || 'ACTIVE'
  );
  const [submitting, setSubmitting] = useState(false);
  const [saveConfirm, setSaveConfirm] = useState(false);

  const handleSave = () => {
    if (!fullName.trim()) return;
    setSaveConfirm(true);
  };

  const handleConfirmSave = async () => {
    setSaveConfirm(false);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName,
          role,
          division_id: divisionId || null,
          status: statusValue,
        }),
      });
      if (res.ok) {
        onSubmit({ ...user, full_name: fullName, role, division_id: divisionId || null, status: statusValue });
      } else {
        const data = await res.json().catch(() => ({}));
        addNotification('Error', data.message || 'Failed to update user', 'error');
      }
    } catch (err) {
      addNotification('Error', err instanceof Error ? err.message : 'Failed to update user', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitting) {
    return <LoadingState message="Saving..." />;
  }

  return (
    <>
      <div className="space-y-5">
        <div>
          <label className="text-sm font-medium">Full Name</label>
          <Input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="John Doe"
            required
          />
        </div>
        <div>
          <label className="text-sm font-medium">Email</label>
          <Input type="email" value={user.email} disabled />
        </div>
        <div>
          <label className="text-sm font-medium">Role</label>
          <Select value={role} onValueChange={(value) => setRole(value as 'ADMIN' | 'USER')}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="USER">User</SelectItem>
              <SelectItem value="ADMIN">Admin</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-sm font-medium">Status</label>
          <Select value={statusValue} onValueChange={(value) => setStatusValue(value as typeof statusValue)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="BANNED">Banned</SelectItem>
              <SelectItem value="PENDING_INVITATION">Pending Invitation</SelectItem>
              <SelectItem value="DELETED">Deleted</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-sm font-medium">Division</label>
          {divisions.length > 0 ? (
            <Select value={divisionId || 'none'} onValueChange={(value) => setDivisionId(value === 'none' ? '' : value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No Division</SelectItem>
                {divisions.map((d) => (
                  <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <p className="text-sm text-muted-foreground">No divisions configured</p>
          )}
        </div>
        <div>
          <label className="text-sm font-medium">Created</label>
          <p className="text-sm text-muted-foreground">
            {new Date(user.created_at).toLocaleDateString()}
          </p>
        </div>
      </div>

      <AdminUserEditDialogFooter>
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="outline" onClick={() => {}}>
          Reset Password
        </Button>
        <Button onClick={handleSave} disabled={submitting}>
          {submitting ? 'Saving...' : 'Save Changes'}
        </Button>
      </AdminUserEditDialogFooter>

      <ConfirmationDialog
        open={saveConfirm}
        onOpenChange={setSaveConfirm}
        title="Save Changes"
        description="Are you sure you want to save changes to this user?"
        confirmLabel="Save"
        onConfirm={handleConfirmSave}
      />
    </>
  );
}
