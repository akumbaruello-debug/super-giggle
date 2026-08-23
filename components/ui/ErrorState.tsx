'use client';

import React from 'react';
import { AlertOctagon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  icon?: React.ReactNode;
  className?: string;
  action?: React.ReactNode;
}

const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Something went wrong',
  message = 'An unexpected error occurred. Please try again.',
  onRetry,
  icon,
  className,
  action,
}) => {
  return (
    <div
      role="alert"
      // Canvas .error-state + .error-state-icon (destructive-tinted icon box)
      className={cn('error-state', className)}
    >
      <div className="error-state-icon">
        {icon ?? <AlertOctagon className="h-5 w-5" />}
      </div>
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{message}</p>
      {action ? (
        <div className="actions flex items-center gap-2">{action}</div>
      ) : onRetry ? (
        <div className="actions">
          <button type="button" onClick={onRetry} className="btn btn-outline btn-sm">
            Try again
          </button>
        </div>
      ) : null}
    </div>
  );
};

export { ErrorState };
export default ErrorState;