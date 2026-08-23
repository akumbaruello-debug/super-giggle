import { auth, getCurrentUser } from '@/lib/auth';
import { getUserTickets } from '@/lib/services/ticketService';
import { getServerT } from '@/lib/i18n/server';
import { ErrorState } from '@/components/ui/ErrorState';
import { UserTicketQueue } from '@/components/UserTicketQueue';
import { CreateTicketButton } from '@/components/CreateTicketButton';

export const dynamic = 'force-dynamic';

export default async function UserTicketsPage() {
  const session = await auth();
  if (!session) return null;

  const { t } = await getServerT();

  const currentUser = await getCurrentUser();
  const profileId = currentUser?.id ?? session.user.id;

  let tickets: Awaited<ReturnType<typeof getUserTickets>> = [];
  let loadError: string | null = null;

  try {
    tickets = await getUserTickets(profileId);
  } catch {
    loadError = "We couldn't load your tickets. Please try again in a moment.";
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <section className="page-header">
        <div>
          <p className="eyebrow">{t('dashboard.eyebrow')}</p>
          <h1>
            {t('tickets.title')}
          </h1>
          <p>
            {t('tickets.subtitle')}
          </p>
        </div>
        <div>
          <CreateTicketButton size="sm" />
        </div>
      </section>

      {loadError ? (
        <div className="card">
          <div className="card-content">
            <ErrorState title={t('dashboard.couldntLoad')} message={loadError} />
          </div>
        </div>
      ) : (
        <UserTicketQueue tickets={tickets} />
      )}
    </div>
  );
}
