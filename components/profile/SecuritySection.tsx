'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, LogOut, ShieldCheck, Mail } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog';
import { useToast } from '@/hooks/useToast';

export function SecuritySection({
  email,
  role,
}: {
  email: string;
  role: 'ADMIN' | 'USER';
}) {
  const router = useRouter();
  const toast = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [requestResetOpen, setRequestResetOpen] = useState(false);

  const onSignOut = () => {
    setConfirmOpen(false);
    router.push('/logout');
  };

  const onRequestPasswordReset = async () => {
    const res = await fetch('/api/users/reset-password/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const message =
        (data && typeof data.error === 'string' && data.error) ||
        'Could not submit password reset request.';
      toast.error(message, 'Request failed');
      return;
    }
    toast.success(
      'Your administrator has been notified and will reset your password.',
      'Request submitted'
    );
    setRequestResetOpen(false);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Account & security</CardTitle>
        <CardDescription>
          Manage sign-in and request help with account access.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-3 rounded-md border border-border bg-muted/40 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-card text-primary">
              <KeyRound className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">Password</p>
              <p className="text-xs text-muted-foreground">
                Password changes are handled by an administrator. Submit a request to be assisted.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setRequestResetOpen(true)}
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            Request password reset
          </Button>
        </div>

        <div className="flex flex-col gap-3 rounded-md border border-border bg-muted/40 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-card text-primary">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">Role & permissions</p>
              <p className="text-xs text-muted-foreground">
                Your role is <span className="font-medium text-foreground">{role}</span>.
                Role changes can only be made by an administrator.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-destructive/30 bg-card text-destructive">
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">Sign out</p>
              <p className="text-xs text-muted-foreground">
                End your current session on this device.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => setConfirmOpen(true)}
          >
            Sign out
          </Button>
        </div>
      </CardContent>

      <ConfirmationDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Sign out of your account?"
        description="You will need to sign in again to view tickets and your profile."
        confirmLabel={'Sign out'}
        cancelLabel="Cancel"
        destructive
        onConfirm={onSignOut}
      />

      <ConfirmationDialog
        open={requestResetOpen}
        onOpenChange={setRequestResetOpen}
        title="Request password reset"
        description="An administrator will receive your request and reset your password. You will be notified once the reset is complete."
        confirmLabel="Submit request"
        cancelLabel="Cancel"
        onConfirm={onRequestPasswordReset}
      />
    </Card>
  );
}