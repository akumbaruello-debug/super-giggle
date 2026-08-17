import { redirect } from 'next/navigation';
import { User2 } from 'lucide-react';
import { getCurrentProfile, type CurrentProfile } from '@/lib/profile';
import { ProfileOverviewCard } from '@/components/profile/ProfileOverviewCard';
import { PersonalInfoForm } from '@/components/profile/PersonalInfoForm';
import { SecuritySection } from '@/components/profile/SecuritySection';

export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  const profile = await getCurrentProfile();

  if (!profile) {
    redirect('/login');
  }

  return <ProfileView profile={profile} />;
}

function ProfileView({ profile }: { profile: CurrentProfile }) {
  return (
    <div className="space-y-6 md:space-y-8">
      <PageHeader />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <ProfileOverviewCard profile={profile} />
        </div>

        <div className="space-y-5 lg:col-span-2">
          <PersonalInfoForm
            initialFullName={profile.full_name}
            initialEmail={profile.email}
          />

          <SecuritySection email={profile.email} role={profile.role} />
        </div>
      </div>
    </div>
  );
}

function PageHeader() {
  return (
    <section className="flex flex-col gap-1.5">
      <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
        <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
        Account
      </p>
      <div className="flex items-center gap-2.5">
        <User2 className="h-6 w-6 text-foreground" aria-hidden="true" />
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Profile
        </h1>
      </div>
      <p className="max-w-xl text-sm text-muted-foreground">
        Manage your personal information and account details.
      </p>
    </section>
  );
}
