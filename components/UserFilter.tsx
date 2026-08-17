'use client';

import React from 'react';
import { Filter, Users, Shield, AlertTriangle, CheckCircle, Trash, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type RoleFilter = 'ALL' | 'ADMIN' | 'USER';
export type StatusFilter = 'ALL' | 'ACTIVE' | 'BANNED' | 'PENDING' | 'DELETED';

type UserFilterProps = {
  selectedRoleFilter: RoleFilter;
  onSelectRoleFilter: (filter: RoleFilter) => void;
  selectedStatusFilter: StatusFilter;
  onSelectStatusFilter: (filter: StatusFilter) => void;
  onClear?: () => void;
};

const roleLabels: Record<RoleFilter, string> = {
  ALL: 'All roles',
  ADMIN: 'Admins',
  USER: 'Users',
};

const roleIcons: Record<RoleFilter, React.ReactNode> = {
  ALL: <Users className="h-3.5 w-3.5" />,
  ADMIN: <Shield className="h-3.5 w-3.5" />,
  USER: <Users className="h-3.5 w-3.5" />,
};

const statusLabels: Record<StatusFilter, string> = {
  ALL: 'All statuses',
  ACTIVE: 'Active',
  BANNED: 'Banned',
  PENDING: 'Pending',
  DELETED: 'Deleted',
};

const statusIcons: Record<StatusFilter, React.ReactNode> = {
  ALL: <Users className="h-3.5 w-3.5" />,
  ACTIVE: <CheckCircle className="h-3.5 w-3.5" />,
  BANNED: <AlertTriangle className="h-3.5 w-3.5" />,
  PENDING: <AlertTriangle className="h-3.5 w-3.5" />,
  DELETED: <Trash className="h-3.5 w-3.5" />,
};

export const UserFilter: React.FC<UserFilterProps> = ({
  selectedRoleFilter,
  onSelectRoleFilter,
  selectedStatusFilter,
  onSelectStatusFilter,
  onClear,
}) => {
  const hasActiveFilter = selectedRoleFilter !== 'ALL' || selectedStatusFilter !== 'ALL';
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <div className="hidden items-center gap-1.5 pr-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground sm:flex">
        <Filter className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Filters</span>
      </div>
      {(Object.keys(roleLabels) as RoleFilter[]).map((filter) => {
        const isActive = selectedRoleFilter === filter;
        return (
          <button
            key={`role-${filter}`}
            type="button"
            onClick={() => onSelectRoleFilter(filter)}
            aria-pressed={isActive}
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              isActive
                ? 'border-primary/30 bg-primary/10 text-primary hover:bg-primary/15'
                : 'border-input bg-background text-muted-foreground hover:border-primary/30 hover:bg-muted hover:text-foreground',
            )}
          >
            {roleIcons[filter]}
            {roleLabels[filter]}
          </button>
        );
      })}
      <span className="text-border sm:hidden" aria-hidden="true">
        |
      </span>
      {(Object.keys(statusLabels) as StatusFilter[]).map((filter) => {
        const isActive = selectedStatusFilter === filter;
        return (
          <button
            key={`status-${filter}`}
            type="button"
            onClick={() => onSelectStatusFilter(filter)}
            aria-pressed={isActive}
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              isActive
                ? 'border-primary/30 bg-primary/10 text-primary hover:bg-primary/15'
                : 'border-input bg-background text-muted-foreground hover:border-primary/30 hover:bg-muted hover:text-foreground',
            )}
          >
            {statusIcons[filter]}
            {statusLabels[filter]}
          </button>
        );
      })}
      {onClear && hasActiveFilter && (
        <button
          type="button"
          onClick={onClear}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="h-3.5 w-3.5" />
          Clear
        </button>
      )}
    </div>
  );
};
