import { getUserTickets } from '@/lib/services/ticketService';
import { auth } from '@/lib/auth';
import TicketCard from '@/components/TicketCard';
import { TicketFilter } from '@/components/TicketFilter';
import { Card } from '@/components/ui/Card';
import { Ticket as TicketType } from '@/lib/services/ticketService';

export default async function UserTicketsPage() {
  const session = await auth();
  if (!session) {
    return <div>Unauthorized</div>;
  }

  const tickets = await getUserTickets(session.user.id);

  const filterParams = new URLSearchParams();
  filterParams.set('user_id', session.user.id);

  const filteredTickets = tickets;

  return (
    <div className="p-4">
      <Card title="My Tickets">
        <TicketFilter statusFilter="all" priorityFilter="all" categoryFilter="all" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTickets.map((ticket) => (
            <TicketCard key={ticket.id} ticket={ticket as TicketType} />
          ))}
        </div>
      </Card>
    </div>
  );
}
