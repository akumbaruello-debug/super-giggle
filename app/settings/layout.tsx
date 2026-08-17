import { redirect } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { AppHeader } from '@/components/layout/AppHeader';
import { adminNavSections, userNavSections } from '@/components/layout/nav-config';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function SettingsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/login');
  }

  const sections = user?.role === 'ADMIN' ? adminNavSections : userNavSections;

  return (
    <AppShell
      sidebar={<AppSidebar sections={sections} userRole={user?.role} />}
      header={<AppHeader user={user} userId={user?.id ?? null} sections={sections} />}
    >
      {children}
    </AppShell>
  );
}