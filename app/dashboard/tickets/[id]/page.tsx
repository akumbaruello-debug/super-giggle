import { getTicketWithDetails, type Ticket } from '@/lib/services/ticketService';
import { auth } from '@/lib/auth';
import TicketDetail from '@/components/TicketDetail';
import { Card } from '@/components/ui/Card';

export default async function TicketDetailPage({ params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) {
    return <div>Unauthorized</div>;
  }

  const ticket = await getTicketWithDetails(params.id);
  if (!ticket) {
    return <div>Ticket not found</div>;
  }

  if (ticket.creator_id !== session.user.id) {
    return <div>Access denied</div>;
  }

  return (
    <div className="p-4">
      <Card title={ticket.title}>
        <TicketDetail ticket={ticket as Ticket} />
      </Card>
    </div>
  );
}
