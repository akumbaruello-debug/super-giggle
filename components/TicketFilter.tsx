'use client';

import React from 'react';
import { Badge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';

export type TicketStatusFilter = 'all' | 'OPEN' | 'PROCESS' | 'DONE' | 'REJECTED';
export type TicketPriorityFilter = 'all' | 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type TicketCategoryFilter = 'all' | 'GENERAL' | 'IT' | 'HR' | 'FINANCE' | 'ADMIN' | 'OTHER';

type TicketFilterProps = {
  statusFilter: TicketStatusFilter;
  priorityFilter: TicketPriorityFilter;
  categoryFilter: TicketCategoryFilter;
  onStatusChange?: (status: TicketStatusFilter) => void;
  onPriorityChange?: (priority: TicketPriorityFilter) => void;
  onCategoryChange?: (category: TicketCategoryFilter) => void;
};

const statusOptions: { id: TicketStatusFilter; label: string }[] = [
  { id: 'all', label: 'All Status' },
  { id: 'OPEN', label: 'Open' },
  { id: 'PROCESS', label: 'Processing' },
  { id: 'DONE', label: 'Done' },
  { id: 'REJECTED', label: 'Rejected' },
];

const priorityOptions: { id: TicketPriorityFilter; label: string }[] = [
  { id: 'all', label: 'All Priority' },
  { id: 'LOW', label: 'Low' },
  { id: 'MEDIUM', label: 'Medium' },
  { id: 'HIGH', label: 'High' },
  { id: 'URGENT', label: 'Urgent' },
];

const categoryOptions: { id: TicketCategoryFilter; label: string }[] = [
  { id: 'all', label: 'All Categories' },
  { id: 'GENERAL', label: 'General' },
  { id: 'IT', label: 'IT' },
  { id: 'HR', label: 'HR' },
  { id: 'FINANCE', label: 'Finance' },
  { id: 'ADMIN', label: 'Admin' },
  { id: 'OTHER', label: 'Other' },
];

export const TicketFilter: React.FC<TicketFilterProps> = ({
  statusFilter,
  priorityFilter,
  categoryFilter,
  onStatusChange,
  onPriorityChange,
  onCategoryChange,
}) => {
  return (
    <div className="flex flex-wrap gap-3 mb-4">
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Status:</span>
        <select
          className="h-9 text-sm border rounded px-3 py-1 bg-background"
          value={statusFilter}
          onChange={(e) => onStatusChange?.(e.target.value as TicketStatusFilter)}
        >
          {statusOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Priority:</span>
        <select
          className="h-9 text-sm border rounded px-3 py-1 bg-background"
          value={priorityFilter}
          onChange={(e) => onPriorityChange?.(e.target.value as TicketPriorityFilter)}
        >
          {priorityOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Category:</span>
        <select
          className="h-9 text-sm border rounded px-3 py-1 bg-background"
          value={categoryFilter}
          onChange={(e) => onCategoryChange?.(e.target.value as TicketCategoryFilter)}
        >
          {categoryOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {(statusFilter !== 'all' || priorityFilter !== 'all' || categoryFilter !== 'all') && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            onStatusChange?.('all');
            onPriorityChange?.('all');
            onCategoryChange?.('all');
          }}
        >
          Clear Filters
        </Button>
      )}
    </div>
  );
};
