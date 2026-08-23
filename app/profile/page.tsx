import { redirect } from 'next/navigation';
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
    <section className="page-header">
      <div>
        <p className="eyebrow">Account</p>
        <h1>Profile</h1>
        <p>Manage your personal information and account details.</p>
      </div>
    </section>
  );
}
