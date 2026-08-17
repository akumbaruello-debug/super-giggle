'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import type { TicketStatus, TicketPriority } from '@/lib/ticketTypes';

interface TicketActionsProps {
  status: TicketStatus | string;
  priority?: TicketPriority | string;
  category?: string;
  creatorName?: string;
  creatorEmail?: string;
  createdAt?: string;
  updatedAt?: string;
  adminNotes?: string;
  resolutionNotes?: string;
  attachments?: { file_url: string }[];
  onStatusChange?: (status: TicketStatus) => void;
  className?: string;
}

const statusSelectOptions: { value: TicketStatus; label: string }[] = [
  { value: 'OPEN', label: 'OPEN' },
  { value: 'PROCESS', label: 'PROCESS' },
  { value: 'DONE', label: 'DONE' },
  { value: 'REJECTED', label: 'REJECTED' },
];

export const TicketActions: React.FC<TicketActionsProps> = ({
  status,
  creatorName,
  creatorEmail,
  adminNotes,
  resolutionNotes,
  attachments,
  onStatusChange,
  className = '',
}) => {
  return (
    <div className={cn('space-y-4', className)}>
      {onStatusChange && (
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Change status
          </p>
          <select
            className="mt-2 h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            value={status}
            onChange={(e) => onStatusChange(e.target.value as TicketStatus)}
          >
            {statusSelectOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {(creatorName || creatorEmail) && (
        <div className="rounded-md border border-border bg-muted/30 p-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Requester
          </p>
          <p className="mt-1.5 text-sm font-medium text-foreground">
            {creatorName || 'Unknown'}
          </p>
          {creatorEmail && (
            <p className="text-xs text-muted-foreground">{creatorEmail}</p>
          )}
        </div>
      )}

      {resolutionNotes && (
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Resolution
          </p>
          <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
            {resolutionNotes}
          </p>
        </div>
      )}

      {adminNotes && (
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Admin notes
          </p>
          <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
            {adminNotes}
          </p>
        </div>
      )}

      {attachments && attachments.length > 0 && (
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Attachments
          </p>
          <ul className="mt-2 space-y-1.5">
            {attachments.map((attachment, idx) => (
              <li key={idx}>
                <a
                  href={attachment.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-primary hover:underline"
                >
                  Download attachment
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};