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
import { useLocale } from '@/lib/i18n/LocaleProvider';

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

// Canvas tokens (globals.css .role-* / .user-*) keep light/dark consistent.
const roleBadgeClass: Record<string, string> = {
  ADMIN: 'role-admin',
  USER: 'role-user',
};

const ROLE_LABEL_KEYS: Record<string, string> = {
  ADMIN: 'users.admin',
  USER: 'users.user',
};

const statusBadgeClass: Record<string, string> = {
  ACTIVE: 'user-active',
  BANNED: 'user-banned',
  PENDING_INVITATION: 'user-pending',
  DELETED: 'user-deleted',
};

const STATUS_LABEL_KEYS: Record<string, string> = {
  ACTIVE: 'users.active',
  BANNED: 'users.banned',
  PENDING_INVITATION: 'users.pending',
  DELETED: 'users.deleted',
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
  const { t } = useLocale();

  if (loading) {
    return <LoadingState message={t('common.loading')} />;
  }

  return (
    <div className="w-full">
      <div className="overflow-hidden rounded-xl border border-border-strong bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[36%] min-w-[220px]">
                <SortHeader
                  label={t('users.name')}
                  active={sortBy === 'name'}
                  order={sortOrder}
                  onClick={() => onSort?.('name')}
                />
              </TableHead>
              <TableHead className="w-[24%] min-w-[180px]">
                <SortHeader
                  label={t('users.email')}
                  active={sortBy === 'email'}
                  order={sortOrder}
                  onClick={() => onSort?.('email')}
                />
              </TableHead>
              <TableHead className="w-[10%]">
                <SortHeader
                  label={t('users.role')}
                  active={sortBy === 'role'}
                  order={sortOrder}
                  onClick={() => onSort?.('role')}
                />
              </TableHead>
              <TableHead className="w-[12%]">{t('users.division')}</TableHead>
              <TableHead className="w-[12%]">
                <SortHeader
                  label={t('users.status')}
                  active={sortBy === 'status'}
                  order={sortOrder}
                  onClick={() => onSort?.('status')}
                />
              </TableHead>
              <TableHead className="w-[120px]">
                <SortHeader
                  label={t('users.created')}
                  active={sortBy === 'created_at'}
                  order={sortOrder}
                  onClick={() => onSort?.('created_at')}
                />
              </TableHead>
              <TableHead className="w-[64px] text-right">{t('common.actions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">
                  {t('common.noResults')}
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
                        <span title={user.full_name || undefined} className="truncate text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                          {user.full_name || '—'}
                        </span>
                        <span title={user.email} className="truncate text-xs text-muted-foreground sm:hidden">
                          {user.email}
                        </span>
                      </span>
                    </button>
                  </TableCell>
                  <TableCell className="py-3.5">
                    <span title={user.email} className="block truncate text-sm text-muted-foreground">
                      {user.email}
                    </span>
                  </TableCell>
                  <TableCell className="py-3.5">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-md border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap',
                        roleBadgeClass[user.role] || roleBadgeClass.USER,
                      )}
                    >
                      {t(ROLE_LABEL_KEYS[user.role]) || user.role}
                    </span>
                  </TableCell>
                  <TableCell className="py-3.5 text-sm text-muted-foreground">
                    <span title={user.division_name || undefined} className="block truncate">
                      {user.division_name || '—'}
                    </span>
                  </TableCell>
                  <TableCell className="py-3.5">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-md border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap',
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
                      {t(STATUS_LABEL_KEYS[user.status]) || user.status}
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
          <span className="tabular-nums">
            {t('common.pageOf', { page, total: totalPages })}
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
              {t('common.previous')}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="h-9"
            >
              {t('common.next')}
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
  const { t } = useLocale();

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
          <span className="text-xs text-muted-foreground">{t('users.noActionsAvailable')}</span>
        </DropdownMenuItem>
      )}

      {onView && (
        <DropdownMenuItem
          onClick={() => handleAction(() => onView(user.id))}
        >
          {t('users.viewDetails')}
        </DropdownMenuItem>
      )}

      {onEdit && !isCurrentUser && (
        <>
          {onView && <DropdownMenuSeparator />}
          <DropdownMenuItem
            icon={<Edit className="h-4 w-4" />}
            onClick={() => handleAction(() => onEdit(user.id))}
          >
            {t('common.edit')}
          </DropdownMenuItem>
        </>
      )}

      {onResetPassword && !isCurrentUser && (
        <DropdownMenuItem
          icon={<KeyRound className="h-4 w-4" />}
          onClick={() => handleAction(() => onResetPassword(user.id))}
        >
          {t('users.resetPasswordAction')}
        </DropdownMenuItem>
      )}

      {user.status === 'ACTIVE' && onBan && !isCurrentUser && (
        <DropdownMenuItem
          icon={<Ban className="h-4 w-4" />}
          onClick={() => handleAction(() => onBan(user.id))}
        >
          {t('users.ban')}
        </DropdownMenuItem>
      )}

      {user.status === 'BANNED' && onUnban && (
        <DropdownMenuItem
          icon={<RefreshCw className="h-4 w-4" />}
          onClick={() => handleAction(() => onUnban(user.id))}
        >
          {t('users.unban')}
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
            {t('users.delete')}
          </DropdownMenuItem>
        </>
      )}

      {onRestore && user.status === 'DELETED' && (
        <DropdownMenuItem
          icon={<RefreshCw className="h-4 w-4" />}
          onClick={() => handleAction(() => onRestore(user.id))}
        >
          {t('users.restore')}
        </DropdownMenuItem>
      )}

      {!isCurrentUser && onRoleChange && (
        <>
          <DropdownMenuSeparator />
          <div className="px-2 pt-1.5 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            {t('users.changeRole')}
          </div>
          <DropdownMenuItem
            disabled={user.role === 'USER'}
            onClick={() => handleAction(() => onRoleChange(user.id, 'USER'))}
          >
            <span className="flex w-full items-center justify-between">
              <span>{t('users.user')}</span>
              {user.role === 'USER' && (
                <span className="text-[10px] font-medium uppercase tracking-wide text-primary">
                  {t('users.current')}
                </span>
              )}
            </span>
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={user.role === 'ADMIN'}
            onClick={() => handleAction(() => onRoleChange(user.id, 'ADMIN'))}
          >
            <span className="flex w-full items-center justify-between">
              <span>{t('users.admin')}</span>
              {user.role === 'ADMIN' && (
                <span className="text-[10px] font-medium uppercase tracking-wide text-primary">
                  {t('users.current')}
                </span>
              )}
            </span>
          </DropdownMenuItem>
        </>
      )}
    </DropdownMenu>
  );
};
