import { auth, getCurrentUser } from '@/lib/auth';
import NotificationCenter from '@/components/NotificationCenter';

export const dynamic = 'force-dynamic';

export default async function NotificationsPage() {
  const session = await auth();
  if (!session) return null;

  const currentUser = await getCurrentUser();
  const userId = currentUser?.id ?? session.user.id;

  return (
    <div className="mx-auto max-w-3xl py-6">
      <NotificationsClient userId={userId} />
    </div>
  );
}

function NotificationsClient({ userId }: { userId: string }) {
  return <NotificationCenter userId={userId} />;
}
