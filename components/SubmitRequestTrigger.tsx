'use client';

import * as React from 'react';
import { CreateTicketDialog } from '@/components/CreateTicketDialog';

export function SubmitRequestTrigger({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group flex w-full items-center gap-3 rounded-md px-3 py-3 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
      >
        {children}
      </button>
      <CreateTicketDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
