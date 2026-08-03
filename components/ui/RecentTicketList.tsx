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
    <ul className={`divide-y divide-gray-200 rounded-lg bg-white shadow overflow-hidden ${className}`}>
      {tickets.map((ticket) => (
        <li
          key={ticket.id}
          className="p-4 hover:bg-gray-50 cursor-pointer"
          onClick={() => onTicketClick?.(ticket.id)}
        >
          <div className="text-lg font-medium text-gray-800">{ticket.title}</div>
          <div className="text-sm text-gray-500">Created: {new Date(ticket.createdAt).toLocaleDateString()}</div>
        </li>
      ))}
    </ul>
  );
};

export default RecentTicketList;