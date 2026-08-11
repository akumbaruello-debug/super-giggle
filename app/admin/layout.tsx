import { requireAdmin } from '@/lib/server-admin';
import { AppShell } from '@/components/layout/AppShell';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { AppHeader } from '@/components/layout/AppHeader';
import { adminNavSections } from '@/components/layout/nav-config';
import { getCurrentUser } from '@/lib/auth';

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireAdmin();

  const user = await getCurrentUser();

  return (
    <AppShell
      sidebar={<AppSidebar sections={adminNavSections} userRole={user?.role} />}
      header={<AppHeader user={user} userId={user?.id ?? null} sections={adminNavSections} />}
    >
      {children}
    </AppShell>
  );
}
