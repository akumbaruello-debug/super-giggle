import { auth, getCurrentUser } from '@/lib/auth';
import { getUserTickets } from '@/lib/services/ticketService';
import { Card, CardContent } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { UserTicketQueue } from '@/components/UserTicketQueue';
import { CreateTicketButton } from '@/components/CreateTicketButton';

export const dynamic = 'force-dynamic';

export default async function UserTicketsPage() {
  const session = await auth();
  if (!session) return null;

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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
            IT Service Desk
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            My Tickets
          </h1>
          <p className="max-w-xl text-sm text-muted-foreground">
            Track, review, and manage your submitted IT support requests.
          </p>
        </div>
        <div className="sm:shrink-0">
          <CreateTicketButton size="sm" />
        </div>
      </div>

      {loadError ? (
        <Card>
          <CardContent>
            <ErrorState title="Couldn't load tickets" message={loadError} />
          </CardContent>
        </Card>
      ) : (
        <UserTicketQueue tickets={tickets} />
      )}
    </div>
  );
}
