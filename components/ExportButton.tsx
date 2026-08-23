'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ExportDialog } from '@/components/ExportDialog';

interface ExportButtonProps {
  initialDateFrom?: string;
  initialDateTo?: string;
}

export function ExportButton({ initialDateFrom, initialDateTo }: ExportButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Download className="h-4 w-4" aria-hidden="true" />
        Export
      </Button>
      <ExportDialog
        open={open}
        onClose={() => setOpen(false)}
        initialDateFrom={initialDateFrom}
        initialDateTo={initialDateTo}
      />
    </>
  );
}
