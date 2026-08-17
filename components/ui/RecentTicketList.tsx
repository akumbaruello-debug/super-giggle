import React from "react";

interface Ticket {
  id: string;
  title: string;
  createdAt: string;
}

interface RecentTicketListProps {
  tickets: Ticket[];
  onTicketClick?: (ticketId: string) => void;
  className?: string;
}

const RecentTicketList: React.FC<RecentTicketListProps> = ({ tickets, onTicketClick, className }) => {
  return (
    <ul className={`divide-y divide-border rounded-lg bg-card shadow overflow-hidden ${className}`}>
      {tickets.map((ticket) => (
        <li
          key={ticket.id}
          className="p-4 hover:bg-muted/50 cursor-pointer"
          onClick={() => onTicketClick?.(ticket.id)}
        >
          <div className="text-lg font-medium text-foreground">{ticket.title}</div>
          <div className="text-sm text-muted-foreground">Created: {new Date(ticket.createdAt).toLocaleDateString()}</div>
        </li>
      ))}
    </ul>
  );
};

export default RecentTicketList;