'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { TicketActions } from '@/components/TicketActions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Avatar, AvatarFallback } from '@/components/ui/Avatar';
import { format } from 'date-fns';

type TicketStatus = 'OPEN' | 'PROCESS' | 'DONE' | 'REJECTED';

const checkAdmin = async (): Promise<boolean> => {
  const res = await fetch('/api/auth/admin/check');
  if (!res.ok) return false;
  const data = await res.json();
  return data.admin || false;
};

const fetchTicket = async (id: string): Promise<TicketDetails | null> => {
  const res = await fetch('/api/tickets');
  if (!res.ok) return null;
  const data = await res.json();
  return data.tickets.find((t: TicketDetails) => t.id === id) || null;
};

const updateTicketStatus = async (id: string, status: string) => {
  const res = await fetch(`/api/tickets/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
  });
  return res.ok;
};

const fetchTicketUpdates = async (id: string): Promise<TicketUpdate[]> => {
  const res = await fetch(`/api/tickets/${id}/updates`);
  if (!res.ok) return [];
  const data = await res.json();
  return data.updates || [];
};

const submitProgressUpdate = async (
  id: string,
  message: string,
  previousStatus?: string,
  newStatus?: string
) => {
  const res = await fetch(`/api/tickets/${id}/progress-update`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, previous_status: previousStatus, new_status: newStatus }),
  });
  if (!res.ok) return null;
  return res.json();
};

type TicketDetails = {
  id: string;
  ticket_number: string;
  title: string;
  description: string;
  creator_id: string;
  division_id: string;
  priority: string;
  status: string;
  resolution_notes?: string;
  admin_notes?: string;
  created_at: string;
  updated_at: string;
  completed_at?: string;
  creator_name?: string;
  creator_email?: string;
  division_name?: string;
  attachments?: Array<{
    id: string;
    file_name: string;
    file_path: string;
    file_size: number;
    uploaded_by: string;
    created_at: string;
  }>;
};

type TicketUpdate = {
  id: string;
  ticket_id: string;
  admin_id: string;
  message: string;
  previous_status: string;
  new_status: string;
  created_at: string;
  updated_by_name: string;
  updated_by_email: string;
};

export default function AdminTicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const ticketId = params.id as string;

  const [ticket, setTicket] = useState<TicketDetails | null>(null);
  const [updates, setUpdates] = useState<TicketUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [updateMessage, setUpdateMessage] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const adminCheck = async () => {
      const isAdmin = await checkAdmin();
      if (!isAdmin) {
        router.push('/dashboard/tickets');
      }
    };
    adminCheck();
  }, [router]);

  useEffect(() => {
    const loadTicket = async () => {
      setLoading(true);
      const data = await fetchTicket(ticketId);
      setTicket(data);
      if (data) {
        const updatesData = await fetchTicketUpdates(ticketId);
        setUpdates(updatesData);
      }
      setLoading(false);
    };
    loadTicket();
  }, [ticketId]);

  const handleStatusChange = async (newStatus: string) => {
    if (await updateTicketStatus(ticketId, newStatus)) {
      setTicket(prev => prev ? { ...prev, status: newStatus } : null);
    }
  };

  const handleSubmitUpdate = async () => {
    if (!updateMessage.trim()) return;
    setSubmitting(true);
    try {
      const result = await submitProgressUpdate(ticketId, updateMessage.trim(), ticket?.status, newStatus || ticket?.status);
      if (result?.ticketUpdate) {
        setUpdates(prev => [result.ticketUpdate, ...prev]);
        setUpdateMessage('');
        setNewStatus('');
        if (ticket && newStatus && newStatus !== ticket.status) {
          setTicket(prev => prev ? { ...prev, status: newStatus } : null);
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div>Loading...</div>;
  if (!ticket) return <div>Ticket not found</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">{ticket.ticket_number}</h1>
        <Badge variant={ticket.status === 'OPEN' ? 'default' : 'secondary'}>
          {ticket.status}
        </Badge>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>{ticket.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">Description</p>
              <p className="mt-1">{ticket.description}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Priority</p>
                <p className="mt-1">{ticket.priority}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Division</p>
                <p className="mt-1">{ticket.division_name || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Created</p>
                <p className="mt-1">{format(new Date(ticket.created_at), 'PPpp')}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Updated</p>
                <p className="mt-1">{format(new Date(ticket.updated_at), 'PPpp')}</p>
              </div>
            </div>
            
            <div>
              <p className="text-sm text-muted-foreground">Creator</p>
              <div className="flex items-center gap-2 mt-1">
                <Avatar className="h-8 w-8">
                  <AvatarFallback>
                    {ticket.creator_name?.charAt(0) || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-medium">{ticket.creator_name || 'Unknown'}</p>
                  <p className="text-xs text-muted-foreground">{ticket.creator_email}</p>
                </div>
              </div>
            </div>
            
            <TicketActions
              status={ticket.status as TicketStatus}
              priority={ticket.priority}
              creatorName={ticket.creator_name || ''}
              creatorEmail={ticket.creator_email || ''}
              createdAt={ticket.created_at}
              updatedAt={ticket.updated_at}
              adminNotes={ticket.admin_notes}
              resolutionNotes={ticket.resolution_notes}
              attachments={ticket.attachments?.map(a => ({ file_url: a.file_path }))}
              onStatusChange={handleStatusChange}
            />

            <div className="space-y-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Update history
              </p>
              {updates.length === 0 ? (
                <p className="text-xs italic text-muted-foreground">No updates yet.</p>
              ) : (
                <ul className="space-y-3">
                  {updates.map((update) => (
                    <li key={update.id} className="rounded-md border border-border bg-muted/30 p-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {update.updated_by_name || 'Unknown'}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(update.created_at), 'PPpp')}
                          </p>
                        </div>
                        {update.new_status && (
                          <span className="text-[11px] font-medium text-muted-foreground">
                            {update.previous_status || '-'} → {update.new_status}
                          </span>
                        )}
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                        {update.message}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-3 rounded-md border border-border bg-muted/20 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Add progress update
              </p>
              <textarea
                value={updateMessage}
                onChange={(e) => setUpdateMessage(e.target.value)}
                placeholder="Enter progress update message..."
                className="h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              />
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm sm:w-56 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <option value="">Keep current status</option>
                  <option value="OPEN">OPEN</option>
                  <option value="PROCESS">PROCESS</option>
                  <option value="DONE">DONE</option>
                  <option value="REJECTED">REJECTED</option>
                </select>
                <button
                  type="button"
                  onClick={handleSubmitUpdate}
                  disabled={submitting || !updateMessage.trim()}
                  className="h-9 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : 'Save update'}
                </button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
