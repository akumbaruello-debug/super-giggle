import { redirect } from 'next/navigation';
import { LogOut, User2 } from 'lucide-react';
import { getCurrentProfile } from '@/lib/profile';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { SignOutButton } from '@/components/settings/SignOutButton';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const profile = await getCurrentProfile();

  if (!profile) {
    redirect('/login');
  }

  return (
    <div className="space-y-6 md:space-y-8">
      <header className="page-header">
        <div>
          <p className="eyebrow">Preferences</p>
          <h1>Settings</h1>
          <p>Manage your sign-in session and appearance preferences.</p>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5">
        <SessionCard email={profile.email} fullName={profile.full_name} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>
            Quick actions for your current session. To update personal information, visit your profile.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="quick-action flex-col items-stretch sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-card text-primary">
                <User2 className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="label">Profile</p>
                <p className="sub">Update your name and review your account details.</p>
              </div>
            </div>
            <Button asChild variant="outline" size="sm" className="w-fit shrink-0">
              <a href="/profile">Open profile</a>
            </Button>
          </div>

          <div className="flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-destructive/30 bg-card text-destructive">
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">Sign out</p>
                <p className="sub">End your session on this device.</p>
              </div>
            </div>
            <SignOutButton />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SessionCard({ email, fullName }: { email: string; fullName: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Current session</CardTitle>
        <CardDescription>
          Information about your active sign-in.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Signed in as</dt>
            <dd className="font-medium text-foreground text-right">
              <span className="block">{fullName || '—'}</span>
              <span className="block text-xs font-normal text-muted-foreground">{email}</span>
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}