'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog';

export function SignOutButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant="destructive"
        size="sm"
        onClick={() => setOpen(true)}
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        Sign out
      </Button>
      <ConfirmationDialog
        open={open}
        onOpenChange={setOpen}
        title="Sign out of your account?"
        description="You will need to sign in again to view tickets and your profile."
        confirmLabel="Sign out"
        cancelLabel="Cancel"
        destructive
        onConfirm={async () => {
          setOpen(false);
          router.push('/logout');
        }}
      />
    </>
  );
}