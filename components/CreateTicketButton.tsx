'use client';

import * as React from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { CreateTicketDialog } from '@/components/CreateTicketDialog';
import { useLocale } from '@/lib/i18n/LocaleProvider';

export function CreateTicketButton({
  variant = 'default',
  size = 'default',
  className,
}: {
  variant?: 'default' | 'outline';
  size?: 'default' | 'sm';
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const { t } = useLocale();

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        className={className}
        onClick={() => setOpen(true)}
      >
        <Plus className="h-4 w-4" />
        {t('createTicket.title')}
      </Button>
      <CreateTicketDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
