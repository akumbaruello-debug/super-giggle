'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          // Canvas .textarea: min-height 140px, vertical resize, input styling
          'textarea',
          'placeholder:text-muted-foreground placeholder:font-normal',
          'disabled:cursor-not-allowed disabled:opacity-50',
          error && 'error',
          className,
        )}
        ref={ref}
        aria-invalid={error || undefined}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';

export { Textarea };
export default Textarea;
