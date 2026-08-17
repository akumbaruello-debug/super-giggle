import React from 'react';
import { cn } from '@/lib/utils';

export type AccentTone = 'primary' | 'success' | 'danger' | 'info' | 'warning' | 'muted';

interface StatisticCardProps {
  title: string;
  description?: string;
  value: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  valueClassName?: string;
  accent?: AccentTone;
  icon?: React.ReactNode;
}

const accentBar: Record<AccentTone, string> = {
  primary: 'bg-primary',
  success: 'bg-status-done',
  danger: 'bg-status-rejected',
  info: 'bg-status-open',
  warning: 'bg-status-processing',
  muted: 'bg-muted-foreground/60',
};

const accentIconTile: Record<AccentTone, string> = {
  primary: 'bg-primary/10 text-primary',
  success: 'bg-status-done/10 text-status-done',
  danger: 'bg-status-rejected/10 text-status-rejected',
  info: 'bg-status-open/10 text-status-open',
  warning: 'bg-status-processing/10 text-status-processing',
  muted: 'bg-muted text-muted-foreground',
};

const StatisticCard: React.FC<StatisticCardProps> = ({
  title,
  description,
  value,
  footer,
  className,
  valueClassName,
  accent = 'primary',
  icon,
}) => {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-border-strong',
        className
      )}
    >
      <span aria-hidden="true" className={cn('absolute inset-y-0 left-0 w-1', accentBar[accent])} />
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
            {title}
          </p>
          {icon && (
            <span
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-md ring-1 ring-inset',
                accentIconTile[accent]
              )}
              aria-hidden="true"
            >
              {icon}
            </span>
          )}
        </div>
        <p className={cn('mt-2 text-2xl font-semibold tabular-nums text-foreground sm:text-3xl', valueClassName)}>
          {value}
        </p>
        {description && (
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        )}
        {footer && <div className="mt-3 border-t border-border-strong/70 pt-3 text-xs text-muted-foreground">{footer}</div>}
      </div>
    </div>
  );
};

export default StatisticCard;