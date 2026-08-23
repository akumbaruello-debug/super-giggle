'use client';

import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { useLocale } from '@/lib/i18n/LocaleProvider';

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

// Canvas .badge base: pill layout, dot via ::before, .no-dot disables it.
// Semantic color classes (status-*, priority-*) come from globals.css.
const statusBadgeVariants = cva('badge whitespace-nowrap', {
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
});

const priorityBadgeVariants = cva('badge whitespace-nowrap', {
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
});

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

const STATUS_LABEL_KEYS = {
  open: 'tickets.open',
  in_progress: 'tickets.inProgress',
  resolved: 'dashboard.resolved',
  closed: 'tickets.closed',
} as const;

const PRIORITY_LABEL_KEYS = {
  low: 'tickets.low',
  medium: 'tickets.medium',
  high: 'tickets.high',
  critical: 'tickets.urgent',
} as const;

const StatusBadge = ({
  status,
  className,
  dot = true,
}: {
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  className?: string;
  dot?: boolean;
}) => {
  const { t } = useLocale();
  const label = t(STATUS_LABEL_KEYS[status]);
  return (
    <span className={cn(statusBadgeVariants({ status }), !dot && 'no-dot', className)}>
      {label}
    </span>
  );
};

const PriorityBadge = ({
  priority,
  className,
  dot = true,
}: {
  priority: 'low' | 'medium' | 'high' | 'critical';
  className?: string;
  dot?: boolean;
}) => {
  const { t } = useLocale();
  const label = t(PRIORITY_LABEL_KEYS[priority]);
  return (
    <span className={cn(priorityBadgeVariants({ priority }), !dot && 'no-dot', className)}>
      {label}
    </span>
  );
};

export { Badge, badgeVariants, StatusBadge, PriorityBadge };
export default Badge;
