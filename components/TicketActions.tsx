'use client';

import React from 'react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { format } from 'date-fns';

type TicketStatus = 'OPEN' | 'PROCESS' | 'DONE' | 'REJECTED';

type TicketActionsProps = {
  status: TicketStatus;
  priority: string;
  category: string;
  creatorName: string;
  creatorEmail: string;
  createdAt: string;
  updatedAt: string;
  adminNotes?: string;
  resolutionNotes?: string;
  attachments?: { file_url: string }[];
  onStatusChange?: (status: TicketStatus) => void;
  className?: string;
};

const statusColors: Record<TicketStatus, string> = {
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

export const TicketActions: React.FC<TicketActionsProps> = ({
  status,
  priority,
  category,
  creatorName,
  creatorEmail,
  createdAt,
  updatedAt,
  adminNotes,
  resolutionNotes,
  attachments,
  onStatusChange,
  className = '',
}) => {
  return (
    <div className={`space-y-6 ${className}`}>
      <div className="flex flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className={`text-sm ${statusColors[status]}`}>
            {status}
          </Badge>
          <Badge variant="outline" className={`text-sm ${priorityColors[priority] || priorityColors.MEDIUM}`}>
            {priority}
          </Badge>
          <Badge variant="outline" className="text-sm">
            {category}
          </Badge>
        </div>
        {onStatusChange && (
          <select
            className="h-9 text-sm border rounded px-3 py-1 bg-background"
            value={status}
            onChange={(e) => onStatusChange(e.target.value as TicketStatus)}
          >
            <option value="OPEN">OPEN</option>
            <option value="PROCESS">PROCESS</option>
            <option value="DONE">DONE</option>
            <option value="REJECTED">REJECTED</option>
          </select>
        )}
      </div>

      <div className="border-t pt-4">
        <h3 className="font-semibold mb-2">Creator Information</h3>
        <div className="space-y-1 text-sm">
          <p><span className="text-muted-foreground">Name:</span> {creatorName}</p>
          <p><span className="text-muted-foreground">Email:</span> {creatorEmail}</p>
        </div>
      </div>

      {resolutionNotes && (
        <div className="border-t pt-4">
          <h3 className="font-semibold mb-2">Resolution Notes</h3>
          <p className="text-sm whitespace-pre-wrap">{resolutionNotes}</p>
        </div>
      )}

      {adminNotes && (
        <div className="border-t pt-4 bg-muted/30 rounded-lg p-4">
          <h3 className="font-semibold mb-2">Admin Notes</h3>
          <p className="text-sm whitespace-pre-wrap">{adminNotes}</p>
        </div>
      )}

      {attachments && attachments.length > 0 && (
        <div className="border-t pt-4">
          <h3 className="font-semibold mb-2">Attachments</h3>
          <ul className="space-y-2">
            {attachments.map((attachment, idx) => (
              <li key={idx}>
                <a
                  href={attachment.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline text-sm"
                >
                  Download attachment
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="border-t pt-4 grid grid-cols-2 gap-4 text-sm">
        <div>
          <span className="text-muted-foreground block">Created:</span>
          <span>{format(new Date(createdAt), 'MMM dd, yyyy HH:mm')}</span>
        </div>
        <div>
          <span className="text-muted-foreground block">Updated:</span>
          <span>{format(new Date(updatedAt), 'MMM dd, yyyy HH:mm')}</span>
        </div>
      </div>
    </div>
  );
};
