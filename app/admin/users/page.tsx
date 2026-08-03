'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/browser';
import { UserTable } from '@/components/UserTable';
import { UserSearch } from '@/components/UserSearch';
import { UserFilter, FilterOption } from '@/components/UserFilter';
import { UserActions } from '@/components/UserActions';
import { InviteUserModal } from '@/components/InviteUserModal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useNotification } from '@/hooks/useNotification';
import { UserStatus } from '@/lib/services/userService';

const checkAdmin = async (): Promise<boolean> => {
  const res = await fetch('/api/auth/admin/check');
  if (!res.ok) return false;
  const data = await res.json();
  return data.admin || false;
};

const fetchUsers = async (): Promise<User[]> => {
  const res = await fetch('/api/users');
  if (!res.ok) return [];
  const data = await res.json();
  return data.users || [];
};

const updateUser = async (id: string, updates: { role?: string; is_active?: boolean }) => {
  const res = await fetch(`/api/users/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates)
  });
  return res.ok;
};

const inviteUser = async (email: string, full_name: string, role: string, division: string | null) => {
  const res = await fetch('/api/users/invite', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, full_name, role, division })
  });
  return res.ok;
};

type User = {
  id: string;
  full_name: string;
  email: string;
  role: 'ADMIN' | 'USER';
  division_id?: string;
  status: 'ACTIVE' | 'BANNED' | 'PENDING_INVITATION';
  created_at: string;
  division_name?: string;
};

export default function AdminUserManagementPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { addNotification } = useNotification();

  const showNotification = (type: 'success' | 'error' | 'info', message: string) => {
    addNotification(type === 'success' ? 'Success' : type === 'error' ? 'Error' : 'Info', message, type);
  };
  
  const [users, setUsers] = useState<User[]>([]);
  const [divisions, setDivisions] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState<FilterOption>('ALL');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<{ id: string; role: string } | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    const init = async () => {
      const isAdmin = await checkAdmin();
      if (!isAdmin) {
        router.push('/dashboard/tickets');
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
    const loadUsers = async () => {
      setLoading(true);
      const data = await fetchUsers();
      setUsers(data);
      setLoading(false);
    };
    loadUsers();
  }, [refreshTrigger]);

  const handleRoleChange = async (userId: string, newRole: string) => {
    if (await updateUser(userId, { role: newRole })) {
      setRefreshTrigger(prev => prev + 1);
      showNotification('success', 'Updated user role');
    }
  };

  const handleBan = (userId: string) => {
    const user = users.find(u => u.id === userId);
    if (user) {
      handleBanUser(userId, user.status === 'ACTIVE');
    }
  };

  const handleBanUser = async (userId: string, isBanned: boolean) => {
    if (await updateUser(userId, { is_active: !isBanned })) {
      setRefreshTrigger(prev => prev + 1);
      showNotification('success', isBanned ? 'User unbanned' : 'User banned');
    }
  };

  const handleInvite = async (email: string, role: 'ADMIN' | 'USER', divisionId?: string) => {
    const user = users.find(u => u.email === email);
    const fullName = user ? user.full_name : email.split('@')[0];
    const division = divisionId || null;
    if (await inviteUser(email, fullName, role, division)) {
      setIsInviteModalOpen(false);
      setRefreshTrigger(prev => prev + 1);
      showNotification('success', 'User invited successfully');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">User Management</h1>
        <div className="flex gap-2">
          <Button onClick={() => setRefreshTrigger(prev => prev + 1)}>
            Refresh
          </Button>
          <Button onClick={() => setIsInviteModalOpen(true)}>
            Invite User
          </Button>
        </div>
      </div>
      
      <UserSearch value={searchTerm} onChange={setSearchTerm} onSearch={() => {}} />
      
      <UserFilter
        selectedFilter={statusFilter}
        onSelectFilter={setStatusFilter}
      />
      
      <UserTable
        users={users}
        onRoleChange={handleRoleChange}
        onBan={handleBan}
        isCurrentUserId={currentUser ? users.find(u => u.id === currentUser.id) !== undefined : false}
      />
      
      <InviteUserModal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        onSubmit={handleInvite}
        divisions={divisions}
      />
    </div>
  );
}
