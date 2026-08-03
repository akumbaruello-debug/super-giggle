'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { TicketActions } from '@/components/TicketActions';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/Avatar';
import { ScrollArea } from '@/components/ui/ScrollArea';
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

type TicketDetails = {
  id: string;
  ticket_number: string;
  title: string;
  description: string;
  creator_id: string;
  division_id: string;
  category: string;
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

export default function AdminTicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const ticketId = params.id as string;

  const [ticket, setTicket] = useState<TicketDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [adminNote, setAdminNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);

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
      setLoading(false);
    };
    loadTicket();
  }, [ticketId]);

  const handleStatusChange = async (newStatus: string) => {
    if (await updateTicketStatus(ticketId, newStatus)) {
      setTicket(prev => prev ? { ...prev, status: newStatus } : null);
    }
  };

  const handleSaveAdminNote = async () => {
    setSavingNote(true);
    const res = await fetch(`/api/tickets/${ticketId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ admin_notes: adminNote })
    });
    if (res.ok) {
      setTicket(prev => prev ? { ...prev, admin_notes: adminNote } : null);
      setSavingNote(false);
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
                <p className="text-sm text-muted-foreground">Category</p>
                <p className="mt-1">{ticket.category}</p>
              </div>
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
              category={ticket.category}
              creatorName={ticket.creator_name || ''}
              creatorEmail={ticket.creator_email || ''}
              createdAt={ticket.created_at}
              updatedAt={ticket.updated_at}
              adminNotes={ticket.admin_notes}
              resolutionNotes={ticket.resolution_notes}
              attachments={ticket.attachments?.map(a => ({ file_url: a.file_path }))}
              onStatusChange={handleStatusChange}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
