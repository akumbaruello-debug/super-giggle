'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/browser';
import { UserTable } from '@/components/UserTable';
import { UserSearch } from '@/components/UserSearch';
import { UserFilter, FilterOption } from '@/components/UserFilter';
import { Button } from '@/components/ui/Button';
import { useNotification } from '@/hooks/useNotification';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/Dialog';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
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
  sortBy?: string;
  sortOrder?: string;
}): Promise<FetchUsersResult> => {
  const queryParams = new URLSearchParams({
    page: params.page?.toString() || '1',
    limit: params.limit?.toString() || '10',
    ...(params.search && { search: params.search }),
    ...(params.role && { role: params.role }),
    ...(params.status && { status: params.status }),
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
  return res.json();
};

export default function AdminUserManagementPage() {
  const router = useRouter();
  const { addNotification } = useNotification();

  const [users, setUsers] = useState<User[]>([]);
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterOption>('ALL');
  const [currentUser, setCurrentUser] = useState<{ id: string; role: string } | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sortBy, setSortBy] = useState<'name' | 'email' | 'role' | 'status' | 'created_at'>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<string | null>(null);
  const [restoreConfirmOpen, setRestoreConfirmOpen] = useState(false);
  const [userToRestore, setUserToRestore] = useState<string | null>(null);
  const [banConfirmOpen, setBanConfirmOpen] = useState(false);
  const [userToBan, setUserToBan] = useState<User | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [userToReset, setUserToReset] = useState<User | null>(null);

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
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        sortBy,
        sortOrder,
      });
      setUsers(data.users || []);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [page, searchTerm, statusFilter, sortBy, sortOrder]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadUsers();
  }, [loadUsers]);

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
    router.push(`/admin/users/${userId}/edit`);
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
      addNotification('Error', 'Failed to send invitation', 'error');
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
    setPage(1);
  };

  if (loading && users.length === 0) {
    return <LoadingState message="Loading users..." />;
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">User Management</h1>
          <Button onClick={() => setIsInviteModalOpen(true)}>Invite User</Button>
        </div>

        <ErrorState
          message={error}
          onRetry={() => loadUsers()}
        />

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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">User Management</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => loadUsers()}>
            Refresh
          </Button>
          <Button onClick={() => setIsInviteModalOpen(true)}>
            Invite User
          </Button>
        </div>
      </div>

      <div className="grid gap-4">
        <UserSearch
          value={searchTerm}
          onChange={setSearchTerm}
          onSearch={() => loadUsers()}
        />

        <div className="flex items-center justify-between">
          <UserFilter
            selectedFilter={statusFilter}
            onSelectFilter={setStatusFilter}
            onClear={handleClearFilters}
          />
        </div>
      </div>

      {!loading && users.length === 0 ? (
        <EmptyState
          title="No users found"
          description="Try adjusting your search or filter criteria"
          actionLabel="Clear filters"
          onAction={handleClearFilters}
        />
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
            <DialogTitle>Invite User</DialogTitle>
            <DialogDescription>Send an invitation to a new user</DialogDescription>
          </DialogHeader>
          <InviteUserForm onSubmit={handleInvite} divisions={divisions} />
        </DialogContent>
      </Dialog>
    </div>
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
      <div>
        <label className="text-sm font-medium">Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="user@example.com"
          className="mt-1 w-full rounded-md border px-3 py-2"
          required
        />
      </div>
      <div>
        <label className="text-sm font-medium">Role</label>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as 'ADMIN' | 'USER')}
          className="mt-1 w-full rounded-md border px-3 py-2 bg-background"
        >
          <option value="USER">User</option>
          <option value="ADMIN">Admin</option>
        </select>
      </div>
      {divisions.length > 0 && (
        <div>
          <label className="text-sm font-medium">Division (optional)</label>
          <select
            value={divisionId}
            onChange={(e) => setDivisionId(e.target.value)}
            className="mt-1 w-full rounded-md border px-3 py-2 bg-background"
          >
            <option value="">None</option>
            {divisions.map(d => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </div>
      )}
      <Button type="submit" disabled={submitting}>
        {submitting ? 'Sending...' : 'Send Invitation'}
      </Button>
    </form>
  );
}
