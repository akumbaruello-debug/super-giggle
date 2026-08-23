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

const toneClass: Record<AccentTone, string> = {
  primary: 'stat-card primary',
  info: 'stat-card info',
  warning: 'stat-card warning',
  success: 'stat-card success',
  danger: 'stat-card primary',
  muted: 'stat-card info',
};

const iconToneClass: Record<AccentTone, string> = {
  primary: 'stat-icon primary',
  info: 'stat-icon info',
  warning: 'stat-icon warning',
  success: 'stat-icon success',
  danger: 'stat-icon warning',
  muted: 'stat-icon info',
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
      className={cn(toneClass[accent], className)}
      aria-label={title}
    >
      <div className="stat-card-head">
        <p>{title}</p>
        {icon && (
          <span className={iconToneClass[accent]} aria-hidden="true">
            {icon}
          </span>
        )}
      </div>
      <p className={cn('stat-value', valueClassName)}>
        {value}
      </p>
      {description && (
        <p className="stat-desc">{description}</p>
      )}
      {footer && <div className="mt-3 border-t border-border-strong/70 pt-3 text-xs text-muted-foreground">{footer}</div>}
    </div>
  );
};

export default StatisticCard;