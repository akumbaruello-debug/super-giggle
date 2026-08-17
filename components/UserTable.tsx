'use client';

import React, { useState } from 'react';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/DropdownMenu';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Edit,
  Ban,
  Trash2,
  RefreshCw,
  KeyRound,
} from 'lucide-react';
import { LoadingState } from '@/components/common/LoadingState';
import { Avatar, AvatarFallback } from '@/components/ui/Avatar';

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

const roleBadgeClass: Record<string, string> = {
  ADMIN: 'bg-primary/10 text-primary border-primary/20',
  USER: 'bg-muted text-muted-foreground border-border',
};

const roleLabel: Record<string, string> = {
  ADMIN: 'Admin',
  USER: 'User',
};

const statusBadgeClass: Record<string, string> = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  BANNED: 'bg-red-50 text-red-700 border-red-200',
  PENDING_INVITATION: 'bg-amber-50 text-amber-700 border-amber-200',
  DELETED: 'bg-muted text-muted-foreground border-border',
};

const statusLabel: Record<string, string> = {
  ACTIVE: 'Active',
  BANNED: 'Banned',
  PENDING_INVITATION: 'Pending',
  DELETED: 'Deleted',
};

const statusDotClass: Record<string, string> = {
  ACTIVE: 'bg-emerald-500',
  BANNED: 'bg-red-500',
  PENDING_INVITATION: 'bg-amber-500',
  DELETED: 'bg-muted-foreground',
};

function getInitials(name?: string): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

interface SortHeaderProps {
  label: string;
  active: boolean;
  order: 'asc' | 'desc';
  onClick: () => void;
  className?: string;
}

const SortHeader: React.FC<SortHeaderProps> = ({ label, active, order, onClick, className }) => (
  <button
    type="button"
    onClick={onClick}
    className={cn(
      'inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded',
      active ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
      className,
    )}
  >
    {label}
    <ArrowUpDown
      className={cn('h-3 w-3 transition-transform', active && order === 'asc' && 'rotate-180')}
      aria-hidden="true"
    />
  </button>
);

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
      <div className="overflow-hidden rounded-xl border border-border-strong bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[36%] min-w-[220px]">
                <SortHeader
                  label="Name"
                  active={sortBy === 'name'}
                  order={sortOrder}
                  onClick={() => onSort?.('name')}
                />
              </TableHead>
              <TableHead className="w-[24%] min-w-[180px]">
                <SortHeader
                  label="Email"
                  active={sortBy === 'email'}
                  order={sortOrder}
                  onClick={() => onSort?.('email')}
                />
              </TableHead>
              <TableHead className="w-[10%]">
                <SortHeader
                  label="Role"
                  active={sortBy === 'role'}
                  order={sortOrder}
                  onClick={() => onSort?.('role')}
                />
              </TableHead>
              <TableHead className="w-[12%]">Division</TableHead>
              <TableHead className="w-[12%]">
                <SortHeader
                  label="Status"
                  active={sortBy === 'status'}
                  order={sortOrder}
                  onClick={() => onSort?.('status')}
                />
              </TableHead>
              <TableHead className="w-[120px]">
                <SortHeader
                  label="Created"
                  active={sortBy === 'created_at'}
                  order={sortOrder}
                  onClick={() => onSort?.('created_at')}
                />
              </TableHead>
              <TableHead className="w-[64px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">
                  No users found
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => (
                <TableRow key={user.id} className="group">
                  <TableCell className="py-3.5">
                    <button
                      type="button"
                      onClick={() => onView?.(user.id)}
                      className="flex items-center gap-3 text-left rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Avatar className="h-9 w-9 border border-border bg-muted">
                        <AvatarFallback className="bg-muted text-xs font-semibold text-muted-foreground">
                          {getInitials(user.full_name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                          {user.full_name || '—'}
                        </span>
                        <span className="truncate text-xs text-muted-foreground sm:hidden">
                          {user.email}
                        </span>
                      </span>
                    </button>
                  </TableCell>
                  <TableCell className="py-3.5">
                    <span className="truncate text-sm text-muted-foreground">{user.email}</span>
                  </TableCell>
                  <TableCell className="py-3.5">
                    <span
                      className={cn(
                        'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
                        roleBadgeClass[user.role] || roleBadgeClass.USER,
                      )}
                    >
                      {roleLabel[user.role] || user.role}
                    </span>
                  </TableCell>
                  <TableCell className="py-3.5 text-sm text-muted-foreground">
                    {user.division_name || '—'}
                  </TableCell>
                  <TableCell className="py-3.5">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
                        statusBadgeClass[user.status] || statusBadgeClass.PENDING_INVITATION,
                      )}
                    >
                      <span
                        className={cn(
                          'h-1.5 w-1.5 rounded-full',
                          statusDotClass[user.status] || statusDotClass.PENDING_INVITATION,
                        )}
                        aria-hidden="true"
                      />
                      {statusLabel[user.status] || user.status}
                    </span>
                  </TableCell>
                  <TableCell className="py-3.5 text-xs text-muted-foreground whitespace-nowrap tabular-nums">
                    {format(new Date(user.created_at), 'MMM dd, yyyy')}
                  </TableCell>
                  <TableCell className="py-3.5 text-right">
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
                        onView={onView}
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
        <div className="mt-4 flex flex-col-reverse items-center justify-between gap-3 border-t border-border pt-3 text-xs text-muted-foreground sm:flex-row">
          <span>
            Page <span className="font-medium text-foreground tabular-nums">{page}</span> of{' '}
            <span className="font-medium text-foreground tabular-nums">{totalPages}</span>
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              className="h-9"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="h-9"
            >
              Next
              <ChevronRight className="h-4 w-4" />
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
  onView?: (userId: string) => void;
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
  onView,
  isOpen,
  onToggle,
}) => {
  const handleAction = (action: () => void) => {
    action();
    onToggle(false);
  };

  const hasAnyAction =
    (onEdit && !isCurrentUser) ||
    (user.status === 'ACTIVE' && onBan && !isCurrentUser) ||
    (user.status === 'BANNED' && onUnban) ||
    (onResetPassword && !isCurrentUser) ||
    (onDelete && user.status !== 'DELETED' && !isCurrentUser) ||
    (onRestore && user.status === 'DELETED') ||
    (!isCurrentUser && onRoleChange);

  return (
    <DropdownMenu
      align="end"
      trigger={
        <button
          type="button"
          aria-label="User actions"
          className={cn(
            'inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors',
            'hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
            isOpen && 'bg-muted text-foreground',
          )}
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      }
      open={isOpen}
      onOpenChange={onToggle}
    >
      {!hasAnyAction && (
        <DropdownMenuItem disabled>
          <span className="text-xs text-muted-foreground">No actions available</span>
        </DropdownMenuItem>
      )}

      {onView && (
        <DropdownMenuItem
          onClick={() => handleAction(() => onView(user.id))}
        >
          View details
        </DropdownMenuItem>
      )}

      {onEdit && !isCurrentUser && (
        <>
          {onView && <DropdownMenuSeparator />}
          <DropdownMenuItem
            icon={<Edit className="h-4 w-4" />}
            onClick={() => handleAction(() => onEdit(user.id))}
          >
            Edit
          </DropdownMenuItem>
        </>
      )}

      {onResetPassword && !isCurrentUser && (
        <DropdownMenuItem
          icon={<KeyRound className="h-4 w-4" />}
          onClick={() => handleAction(() => onResetPassword(user.id))}
        >
          Reset password
        </DropdownMenuItem>
      )}

      {user.status === 'ACTIVE' && onBan && !isCurrentUser && (
        <DropdownMenuItem
          icon={<Ban className="h-4 w-4" />}
          onClick={() => handleAction(() => onBan(user.id))}
        >
          Ban user
        </DropdownMenuItem>
      )}

      {user.status === 'BANNED' && onUnban && (
        <DropdownMenuItem
          icon={<RefreshCw className="h-4 w-4" />}
          onClick={() => handleAction(() => onUnban(user.id))}
        >
          Unban
        </DropdownMenuItem>
      )}

      {onDelete && user.status !== 'DELETED' && !isCurrentUser && (
        <>
          {(onEdit || onResetPassword || onBan) && <DropdownMenuSeparator />}
          <DropdownMenuItem
            icon={<Trash2 className="h-4 w-4" />}
            destructive
            onClick={() => handleAction(() => onDelete(user.id))}
          >
            Delete
          </DropdownMenuItem>
        </>
      )}

      {onRestore && user.status === 'DELETED' && (
        <DropdownMenuItem
          icon={<RefreshCw className="h-4 w-4" />}
          onClick={() => handleAction(() => onRestore(user.id))}
        >
          Restore
        </DropdownMenuItem>
      )}

      {!isCurrentUser && onRoleChange && (
        <>
          <DropdownMenuSeparator />
          <div className="px-2 pt-1.5 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Change role
          </div>
          <DropdownMenuItem
            disabled={user.role === 'USER'}
            onClick={() => handleAction(() => onRoleChange(user.id, 'USER'))}
          >
            <span className="flex w-full items-center justify-between">
              <span>User</span>
              {user.role === 'USER' && (
                <span className="text-[10px] font-medium uppercase tracking-wide text-primary">
                  Current
                </span>
              )}
            </span>
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={user.role === 'ADMIN'}
            onClick={() => handleAction(() => onRoleChange(user.id, 'ADMIN'))}
          >
            <span className="flex w-full items-center justify-between">
              <span>Admin</span>
              {user.role === 'ADMIN' && (
                <span className="text-[10px] font-medium uppercase tracking-wide text-primary">
                  Current
                </span>
              )}
            </span>
          </DropdownMenuItem>
        </>
      )}
    </DropdownMenu>
  );
};
