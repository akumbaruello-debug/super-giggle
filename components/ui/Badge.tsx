'use client';

import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  cn(
    'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
    'transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
  ),
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground hover:bg-primary-hover',
        secondary: 'border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80',
        destructive: 'border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80',
        outline: 'border-border text-foreground',
        success: 'border-transparent bg-success text-success-foreground hover:bg-success/90',
        warning: 'border-transparent bg-warning text-warning-foreground hover:bg-warning/90',
        info: 'border-transparent bg-info text-info-foreground hover:bg-info/90',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

const statusBadgeVariants = cva(
  cn(
    'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium',
    'transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
  ),
  {
    variants: {
      status: {
        open: 'status-open',
        in_progress: 'status-processing',
        resolved: 'status-done',
        closed: 'status-rejected',
      },
    },
    defaultVariants: {
      status: 'open',
    },
  },
);

const priorityBadgeVariants = cva(
  cn(
    'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
    'transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
  ),
  {
    variants: {
      priority: {
        low: 'priority-low',
        medium: 'priority-medium',
        high: 'priority-high',
        critical: 'priority-urgent',
      },
    },
    defaultVariants: {
      priority: 'low',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

const StatusBadge = ({
  status,
  className,
  dot = true,
}: {
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  className?: string;
  dot?: boolean;
}) => {
  const labelMap = {
    open: 'Open',
    in_progress: 'In Progress',
    resolved: 'Resolved',
    closed: 'Closed',
  };
  const label = labelMap[status];
  return (
    <span className={cn(statusBadgeVariants({ status }), 'whitespace-nowrap', className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />}
      {label}
    </span>
  );
};

const PriorityBadge = ({
  priority,
  className,
}: {
  priority: 'low' | 'medium' | 'high' | 'critical';
  className?: string;
}) => {
  const labelMap = {
    low: 'Low',
    medium: 'Medium',
    high: 'High',
    critical: 'Critical',
  };
  const label = labelMap[priority];
  return (
    <span className={cn(priorityBadgeVariants({ priority }), 'whitespace-nowrap', className)}>
      {label}
    </span>
  );
};

export { Badge, badgeVariants, StatusBadge, PriorityBadge };
export default Badge;
