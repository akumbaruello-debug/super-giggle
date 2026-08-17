'use client';

import React from 'react';
import { X } from 'lucide-react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { cn } from '@/lib/utils';

interface AdminUserEditDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}

const AdminUserEditDialog = React.forwardRef<HTMLDivElement, AdminUserEditDialogProps>(
  ({ open = false, onOpenChange, children }, ref) => {
    return (
      <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay
            className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 transition-all duration-200"
          />
          <DialogPrimitive.Content
            ref={ref}
            className={cn(
              'fixed left-1/2 top-1/2 z-[101] w-full transform-gpu',
              'max-h-[85vh] w-full max-w-2xl',
              'border border-border-strong bg-card text-foreground shadow-2xl',
              'rounded-xl',
              'overflow-hidden',
              'duration-200',
              'data-[state=open]:animate-in data-[state=closed]:animate-out',
              'data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
              'data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
              'data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%]',
              'data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%]',
              'sm:rounded-2xl',
            )}
            style={{
              transform: 'translate(-50%, -50%)',
              willChange: 'transform',
            }}
          >
            {children}
            <DialogPrimitive.Close
              className="absolute right-4 top-4 z-10 rounded-full bg-background/80 p-2 text-muted-foreground opacity-80 ring-offset-background transition-all duration-200 hover:opacity-100 hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none"
            >
              <X className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </DialogPrimitive.Close>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    );
  },
);

AdminUserEditDialog.displayName = 'AdminUserEditDialog';

const AdminUserEditDialogHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('flex flex-col space-y-2 p-6 pb-4 text-left', className)}
      {...props}
    />
  ),
);

AdminUserEditDialogHeader.displayName = 'AdminUserEditDialogHeader';

const AdminUserEditDialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn('text-xl font-semibold leading-none tracking-tight', className)}
    {...props}
  />
));

AdminUserEditDialogTitle.displayName = 'AdminUserEditDialogTitle';

const AdminUserEditDialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn('text-sm text-muted-foreground', className)}
    {...props}
  />
));

AdminUserEditDialogDescription.displayName = 'AdminUserEditDialogDescription';

const AdminUserEditDialogBody = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('flex-1 overflow-y-auto p-6', className)} {...props} />
  ),
);

AdminUserEditDialogBody.displayName = 'AdminUserEditDialogBody';

const AdminUserEditDialogFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('flex flex-col-reverse gap-3 p-6 pt-4 sm:flex-row sm:justify-end', className)}
      {...props}
    />
  ),
);

AdminUserEditDialogFooter.displayName = 'AdminUserEditDialogFooter';

export {
  AdminUserEditDialog,
  AdminUserEditDialogHeader,
  AdminUserEditDialogTitle,
  AdminUserEditDialogDescription,
  AdminUserEditDialogBody,
  AdminUserEditDialogFooter,
};