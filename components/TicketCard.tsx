import Link from 'next/link';
import TicketStatusBadge from './TicketStatusBadge';

type TicketStatus = 'OPEN' | 'PROCESS' | 'DONE' | 'REJECTED';
type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
type TicketCategory = 'GENERAL' | 'IT' | 'HR' | 'FINANCE' | 'ADMIN' | 'OTHER';

type TicketCardProps = {
  id: string;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: TicketCategory;
  created_at: string;
  updated_at: string;
};

export default function TicketCard({ ticket }: { ticket: TicketCardProps }) {
  const dateOptions: Intl.DateTimeFormatOptions = { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  };

  return (
    <div className="border rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-2">
        <h3 className="font-semibold text-lg">{ticket.title}</h3>
        <TicketStatusBadge status={ticket.status} />
      </div>
      <div className="text-sm text-gray-500 space-y-1">
        <p>Category: {ticket.category}</p>
        <p>Priority: {ticket.priority}</p>
        <p>Created: {new Date(ticket.created_at).toLocaleString('id-ID', dateOptions)}</p>
        {ticket.updated_at !== ticket.created_at && (
          <p>Updated: {new Date(ticket.updated_at).toLocaleString('id-ID', dateOptions)}</p>
        )}
      </div>
      <Link href={`/dashboard/tickets/${ticket.id}`} className="mt-3 block">
        View Details
      </Link>
    </div>
  );
}
