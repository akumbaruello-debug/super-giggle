type TicketDetailProps = {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  category: string;
  created_at: string;
  updated_at: string;
  creator_id: string;
};

export default function TicketDetail({ ticket }: { ticket: TicketDetailProps }) {
  const dateOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  };

  return (
    <div className="space-y-4">
      <div>
        <h4 className="font-semibold text-lg mb-2">Description</h4>
        <p className="text-gray-700 whitespace-pre-wrap">{ticket.description}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <p className="text-sm font-semibold">Status</p>
          <p className="text-gray-700">{ticket.status}</p>
        </div>
        <div>
          <p className="text-sm font-semibold">Priority</p>
          <p className="text-gray-700">{ticket.priority}</p>
        </div>
        <div>
          <p className="text-sm font-semibold">Category</p>
          <p className="text-gray-700">{ticket.category}</p>
        </div>
        <div>
          <p className="text-sm font-semibold">Ticket ID</p>
          <p className="text-gray-700 font-mono">{ticket.id}</p>
        </div>
      </div>

      <div className="border-t pt-4">
        <p className="text-sm font-semibold mb-2">Metadata</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-600">
          <div>
            <span className="font-medium">Created:</span>{' '}
            {new Date(ticket.created_at).toLocaleString('id-ID', dateOptions)}
          </div>
          <div>
            <span className="font-medium">Last Updated:</span>{' '}
            {new Date(ticket.updated_at).toLocaleString('id-ID', dateOptions)}
          </div>
        </div>
      </div>

      <div className="border-t pt-4">
        <p className="text-sm font-semibold mb-2">Attachments</p>
        <p className="text-sm text-gray-500 italic">Attachments preview not implemented yet</p>
      </div>
    </div>
  );
}
