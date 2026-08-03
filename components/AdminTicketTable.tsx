'use client';

import React from 'react';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { format } from 'date-fns';

type Ticket = {
  id: string;
  ticket_number: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  created_at: string;
  updated_at: string;
  creator_name?: string;
  creator_email?: string;
};

type AdminTicketTableProps = {
  tickets: Ticket[];
  onStatusChange?: (ticketId: string, status: string) => void;
  onViewDetails?: (ticketId: string) => void;
};

const statusColors: Record<string, string> = {
  OPEN: 'bg-blue-100 text-blue-800',
  PROCESS: 'bg-yellow-100 text-yellow-800',
  DONE: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
};

const priorityColors: Record<string, string> = {
  LOW: 'bg-gray-100 text-gray-800',
  MEDIUM: 'bg-blue-100 text-blue-800',
  HIGH: 'bg-orange-100 text-orange-800',
  URGENT: 'bg-red-100 text-red-800',
};

export const AdminTicketTable: React.FC<AdminTicketTableProps> = ({ tickets, onStatusChange, onViewDetails }) => {
  return (
    <div className="w-full overflow-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Ticket #</TableHead>
            <TableHead>Title</TableHead>
            <TableHead>Creator</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Priority</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Created</TableHead>
            <TableHead>Updated</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tickets.length === 0 ? (
            <TableRow>
              <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                No tickets found
              </TableCell>
            </TableRow>
          ) : (
            tickets.map((ticket) => (
              <TableRow key={ticket.id}>
                <TableCell className="font-mono">{ticket.ticket_number}</TableCell>
                <TableCell className="font-medium">{ticket.title}</TableCell>
                <TableCell>
                  <div className="flex flex-col">
                    <span>{ticket.creator_name || 'Unknown'}</span>
                    <span className="text-xs text-muted-foreground">{ticket.creator_email}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="text-xs">
                    {ticket.category}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={`text-xs ${priorityColors[ticket.priority] || priorityColors.MEDIUM}`}>
                    {ticket.priority}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={`text-xs ${statusColors[ticket.status] || statusColors.OPEN}`}>
                    {ticket.status}
                  </Badge>
                </TableCell>
                <TableCell>{format(new Date(ticket.created_at), 'MMM dd, yyyy')}</TableCell>
                <TableCell>{format(new Date(ticket.updated_at), 'MMM dd, yyyy')}</TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onViewDetails?.(ticket.id)}
                    >
                      View
                    </Button>
                    {onStatusChange && (
                      <select
                        className="h-8 text-xs border rounded px-2 py-1 bg-background"
                        value={ticket.status}
                        onChange={(e) => onStatusChange(ticket.id, e.target.value)}
                      >
                        <option value="OPEN">OPEN</option>
                        <option value="PROCESS">PROCESS</option>
                        <option value="DONE">DONE</option>
                        <option value="REJECTED">REJECTED</option>
                      </select>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
};
