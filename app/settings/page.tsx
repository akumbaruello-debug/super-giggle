import { redirect } from 'next/navigation';
import { LogOut, Settings as SettingsIcon, User2 } from 'lucide-react';
import { getCurrentProfile } from '@/lib/profile';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { SignOutButton } from '@/components/settings/SignOutButton';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const profile = await getCurrentProfile();

  if (!profile) {
    redirect('/login');
  }

  return (
    <div className="space-y-6 md:space-y-8">
      <header className="flex flex-col gap-1.5">
        <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
          Preferences
        </p>
        <div className="flex items-center gap-2.5">
          <SettingsIcon className="h-6 w-6 text-foreground" aria-hidden="true" />
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Settings
          </h1>
        </div>
        <p className="max-w-xl text-sm text-muted-foreground">
          Manage your sign-in session and appearance preferences.
        </p>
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
        <CardContent>
          <div className="flex flex-col gap-3 rounded-md border border-border bg-muted/40 p-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-card text-primary">
                <User2 className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">Profile</p>
                <p className="text-xs text-muted-foreground">
                  Update your name and review your account details.
                </p>
              </div>
            </div>
            <a
              href="/profile"
              className="inline-flex h-9 items-center justify-center rounded-md border border-input bg-white px-4 text-sm font-medium text-foreground shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Open profile
            </a>
          </div>

          <div className="mt-3 flex flex-col gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-destructive/30 bg-card text-destructive">
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">Sign out</p>
                <p className="text-xs text-muted-foreground">
                  End your session on this device.
                </p>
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