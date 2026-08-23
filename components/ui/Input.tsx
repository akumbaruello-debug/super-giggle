'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  error?: boolean;
  errorId?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, error, errorId, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          // Canvas .input: block, full width, surface/border/radius, focus outline
          'input',
          'placeholder:text-muted-foreground placeholder:font-normal',
          'disabled:cursor-not-allowed disabled:opacity-50',
          'file:border-0 file:bg-transparent file:text-sm file:font-medium',
          error && 'error',
          className,
        )}
        ref={ref}
        aria-invalid={error || undefined}
        aria-describedby={errorId}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

export { Input };
export default Input;