'use client';

import React from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

const EmptyState: React.FC<EmptyStateProps> = ({
  title = 'No items found',
  description,
  action,
  icon,
  className,
}) => {
  return (
    <div
      role="status"
      // Canvas .empty: centered column, padding, h3/p/actions typography
      className={cn('empty', className)}
    >
      <div className="empty-icon">{icon ?? <Inbox className="h-5 w-5" />}</div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action && <div className="actions">{action}</div>}
    </div>
  );
};

export { EmptyState };
export default EmptyState;