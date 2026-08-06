'use client';

import React, { useState } from 'react';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { format } from 'date-fns';
import { ChevronUp, ChevronDown, MoreHorizontal, Edit, Ban, Trash2, RefreshCw, KeyRound } from 'lucide-react';
import { LoadingState } from '@/components/common/LoadingState';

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

type UserTableProps = {
  users: User[];
  loading?: boolean;
  onRoleChange?: (userId: string, role: 'ADMIN' | 'USER') => void;
  onBan?: (userId: string) => void;
  onUnban?: (userId: string) => void;
  onEdit?: (userId: string) => void;
  onDelete?: (userId: string) => void;
  onRestore?: (userId: string) => void;
  onResetPassword?: (userId: string) => void;
  onView?: (userId: string) => void;
  onPageChange?: (page: number) => void;
  page: number;
  totalPages: number;
  isCurrentUserId?: boolean;
  sortBy?: 'name' | 'email' | 'role' | 'status' | 'created_at';
  sortOrder?: 'asc' | 'desc';
  onSort?: (column: 'name' | 'email' | 'role' | 'status' | 'created_at') => void;
};

const roleColors: Record<string, string> = {
  ADMIN: 'bg-purple-100 text-purple-800',
  USER: 'bg-blue-100 text-blue-800',
};

const statusColors: Record<string, string> = {
  ACTIVE: 'bg-green-100 text-green-800',
  BANNED: 'bg-red-100 text-red-800',
  PENDING_INVITATION: 'bg-yellow-100 text-yellow-800',
  DELETED: 'bg-gray-200 text-gray-700',
};

const SortIcon: React.FC<{ active: boolean; order: 'asc' | 'desc' }> = ({ active, order }) => {
  if (!active) return <ChevronUp className="h-3 w-3 opacity-30" />;
  return order === 'asc' ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />;
};

export const UserTable: React.FC<UserTableProps> = ({
  users,
  loading = false,
  onRoleChange,
  onBan,
  onUnban,
  onEdit,
  onDelete,
  onRestore,
  onResetPassword,
  onView,
  onPageChange,
  page,
  totalPages,
  isCurrentUserId,
  sortBy = 'created_at',
  sortOrder = 'desc',
  onSort,
}) => {
  const [openActionId, setOpenActionId] = useState<string | null>(null);

  if (loading) {
    return <LoadingState message="Loading users..." />;
  }

  return (
    <div className="w-full">
      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead
                className="cursor-pointer select-none"
                onClick={() => onSort?.('name')}
              >
                <div className="flex items-center gap-1">
                  Name
                  <SortIcon active={sortBy === 'name'} order={sortOrder} />
                </div>
              </TableHead>
              <TableHead
                className="cursor-pointer select-none"
                onClick={() => onSort?.('email')}
              >
                <div className="flex items-center gap-1">
                  Email
                  <SortIcon active={sortBy === 'email'} order={sortOrder} />
                </div>
              </TableHead>
              <TableHead
                className="cursor-pointer select-none"
                onClick={() => onSort?.('role')}
              >
                <div className="flex items-center gap-1">
                  Role
                  <SortIcon active={sortBy === 'role'} order={sortOrder} />
                </div>
              </TableHead>
              <TableHead>Division</TableHead>
              <TableHead
                className="cursor-pointer select-none"
                onClick={() => onSort?.('status')}
              >
                <div className="flex items-center gap-1">
                  Status
                  <SortIcon active={sortBy === 'status'} order={sortOrder} />
                </div>
              </TableHead>
              <TableHead
                className="cursor-pointer select-none"
                onClick={() => onSort?.('created_at')}
              >
                <div className="flex items-center gap-1">
                  Created
                  <SortIcon active={sortBy === 'created_at'} order={sortOrder} />
                </div>
              </TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  No users found
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell
                    className="font-medium cursor-pointer hover:underline"
                    onClick={() => onView?.(user.id)}
                  >
                    {user.full_name}
                  </TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={`text-xs ${roleColors[user.role] || roleColors.USER}`}>
                      {user.role}
                    </Badge>
                  </TableCell>
                  <TableCell>{user.division_name || '—'}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={`text-xs ${statusColors[user.status] || statusColors.PENDING_INVITATION}`}>
                      {user.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{format(new Date(user.created_at), 'MMM dd, yyyy')}</TableCell>
                  <TableCell>
                    <div className="flex justify-end">
                      <UserActionsMenu
                        user={user}
                        isCurrentUser={isCurrentUserId || false}
                        onEdit={onEdit}
                        onBan={onBan}
                        onUnban={onUnban}
                        onDelete={onDelete}
                        onRestore={onRestore}
                        onResetPassword={onResetPassword}
                        onRoleChange={onRoleChange}
                        isOpen={openActionId === user.id}
                        onToggle={(open) => setOpenActionId(open ? user.id : null)}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {onPageChange && totalPages > 0 && (
        <div className="flex items-center justify-between mt-4">
          <div className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

type UserActionsMenuProps = {
  user: User;
  isCurrentUser: boolean;
  onEdit?: (userId: string) => void;
  onBan?: (userId: string) => void;
  onUnban?: (userId: string) => void;
  onDelete?: (userId: string) => void;
  onRestore?: (userId: string) => void;
  onResetPassword?: (userId: string) => void;
  onRoleChange?: (userId: string, role: 'ADMIN' | 'USER') => void;
  isOpen: boolean;
  onToggle: (open: boolean) => void;
};

const UserActionsMenu: React.FC<UserActionsMenuProps> = ({
  user,
  isCurrentUser,
  onEdit,
  onBan,
  onUnban,
  onDelete,
  onRestore,
  onResetPassword,
  onRoleChange,
  isOpen,
  onToggle,
}) => {
  const handleAction = (action: () => void) => {
    action();
    onToggle(false);
  };

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onToggle(!isOpen)}
        aria-label="User actions"
      >
        <MoreHorizontal className="h-4 w-4" />
      </Button>
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => onToggle(false)}
          />
          <div className="absolute right-0 mt-1 w-48 rounded-md border bg-popover p-1 shadow-md z-50">
            {onEdit && !isCurrentUser && (
              <button
                className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent"
                onClick={() => handleAction(() => onEdit(user.id))}
              >
                <Edit className="h-4 w-4" />
                Edit
              </button>
            )}
            {user.status === 'ACTIVE' && onBan && !isCurrentUser && (
              <button
                className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent text-orange-600"
                onClick={() => handleAction(() => onBan(user.id))}
              >
                <Ban className="h-4 w-4" />
                Ban
              </button>
            )}
            {user.status === 'BANNED' && onUnban && (
              <button
                className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent"
                onClick={() => handleAction(() => onUnban(user.id))}
              >
                <RefreshCw className="h-4 w-4" />
                Unban
              </button>
            )}
            {onResetPassword && !isCurrentUser && (
              <button
                className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent"
                onClick={() => handleAction(() => onResetPassword(user.id))}
              >
                <KeyRound className="h-4 w-4" />
                Reset password
              </button>
            )}
            {onDelete && user.status !== 'DELETED' && !isCurrentUser && (
              <button
                className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent text-red-600"
                onClick={() => handleAction(() => onDelete(user.id))}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            )}
            {onRestore && user.status === 'DELETED' && (
              <button
                className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent"
                onClick={() => handleAction(() => onRestore(user.id))}
              >
                <RefreshCw className="h-4 w-4" />
                Restore
              </button>
            )}
            {!isCurrentUser && onRoleChange && (
              <div className="border-t mt-1 pt-1">
                <div className="px-2 py-1 text-xs text-muted-foreground">Change role</div>
                <button
                  className={`flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent ${user.role === 'USER' ? 'bg-accent' : ''}`}
                  onClick={() => handleAction(() => onRoleChange(user.id, 'USER'))}
                  disabled={user.role === 'USER'}
                >
                  USER
                </button>
                <button
                  className={`flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent ${user.role === 'ADMIN' ? 'bg-accent' : ''}`}
                  onClick={() => handleAction(() => onRoleChange(user.id, 'ADMIN'))}
                  disabled={user.role === 'ADMIN'}
                >
                  ADMIN
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};