import { requireAdmin } from '@/lib/server-admin';
import { redirect } from 'next/navigation';
import { Sidebar } from '@/components/AdminSidebar';

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  try {
    await requireAdmin();
  } catch (error) {
    redirect('/dashboard/tickets');
  }

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
