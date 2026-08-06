'use client';

import React from 'react';
import { Button } from '@/components/ui/Button';
import { 
  Users, 
  Shield, 
  AlertTriangle,
  CheckCircle,
  Trash
} from 'lucide-react';

export type FilterOption = 'ALL' | 'ACTIVE' | 'BANNED' | 'ADMIN' | 'USER' | 'PENDING' | 'DELETED';

type UserFilterProps = {
  selectedFilter: FilterOption;
  onSelectFilter: (filter: FilterOption) => void;
  onClear?: () => void;
};

const filterLabels: Record<FilterOption, string> = {
  ALL: 'All Users',
  ACTIVE: 'Active',
  BANNED: 'Banned',
  ADMIN: 'Admins',
  USER: 'Users',
  PENDING: 'Pending',
  DELETED: 'Deleted',
};

const filterIcons: Record<FilterOption, React.ReactNode> = {
  ALL: <Users className="h-4 w-4" />,
  ACTIVE: <CheckCircle className="h-4 w-4" />,
  BANNED: <AlertTriangle className="h-4 w-4" />,
  ADMIN: <Shield className="h-4 w-4" />,
  USER: <Users className="h-4 w-4" />,
  PENDING: <AlertTriangle className="h-4 w-4" />,
  DELETED: <Trash className="h-4 w-4" />,
};

export const UserFilter: React.FC<UserFilterProps> = ({ selectedFilter, onSelectFilter, onClear }) => {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {(Object.keys(filterLabels) as FilterOption[]).map((filter) => (
        <Button
          key={filter}
          variant={selectedFilter === filter ? 'default' : 'outline'}
          size="sm"
          className="flex items-center gap-2"
          onClick={() => onSelectFilter(filter)}
        >
          {filterIcons[filter]}
          {filterLabels[filter]}
        </Button>
      ))}
      {onClear && selectedFilter !== 'ALL' && (
        <Button variant="outline" size="sm" onClick={onClear}>
          Clear filters
        </Button>
      )}
    </div>
  );
};
