'use client';

import React from 'react';
import { Button } from '@/components/ui/Button';
import { 
  Filter, 
  ChevronDown, 
  Users, 
  Shield, 
  AlertTriangle,
  CheckCircle
} from 'lucide-react';

export type FilterOption = 'ALL' | 'ACTIVE' | 'BANNED' | 'ADMIN' | 'USER' | 'PENDING';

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
};

const filterIcons: Record<FilterOption, React.ReactNode> = {
  ALL: <Users className="h-4 w-4" />,
  ACTIVE: <CheckCircle className="h-4 w-4" />,
  BANNED: <AlertTriangle className="h-4 w-4" />,
  ADMIN: <Shield className="h-4 w-4" />,
  USER: <Users className="h-4 w-4" />,
  PENDING: <AlertTriangle className="h-4 w-4" />,
};

export const UserFilter: React.FC<UserFilterProps> = ({ selectedFilter, onSelectFilter, onClear }) => {
  return (
    <div className="flex gap-2">
      <div className="relative">
        <Filter className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Button variant="outline" className="pl-9">
          {filterIcons[selectedFilter]}
          <span className="ml-2">{filterLabels[selectedFilter]}</span>
          <ChevronDown className="ml-2 h-4 w-4" />
        </Button>
        <div className="absolute top-full mt-1 w-48 rounded-md border bg-popover p-1 shadow-md z-50 hidden group-hover:block">
          {(Object.keys(filterLabels) as FilterOption[]).map((filter) => (
            <button
              key={filter}
              className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent"
              onClick={() => onSelectFilter(filter)}
            >
              {filterIcons[filter]}
              {filterLabels[filter]}
            </button>
          ))}
        </div>
      </div>
      {onClear && selectedFilter !== 'ALL' && (
        <Button variant="outline" size="sm" onClick={onClear}>
          Clear
        </Button>
      )}
    </div>
  );
};
