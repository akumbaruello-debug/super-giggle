'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Calendar, Clock, FileText } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import { Avatar, AvatarFallback } from '@/components/ui/Avatar';
import { Textarea } from '@/components/ui/Textarea';
import { LoadingState } from '@/components/common/LoadingState';
import { ErrorState } from '@/components/ui/ErrorState';
import { cn } from '@/lib/utils';
import { formatDate, relativeTime } from '@/lib/ticketPresentation';

type TicketStatus = 'OPEN' | 'PROCESS' | 'DONE' | 'REJECTED';
type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

const statusToBadge: Record<TicketStatus, 'open' | 'in_progress' | 'resolved' | 'closed'> = {
  OPEN: 'open',
  PROCESS: 'in_progress',
  DONE: 'resolved',
  REJECTED: 'closed',
};

const priorityToBadge: Record<TicketPriority, 'low' | 'medium' | 'high' | 'critical'> = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  URGENT: 'critical',
};

const statusLabelMap: Record<string, string> = {
  OPEN: 'Open',
  PROCESS: 'In progress',
  DONE: 'Resolved',
  REJECTED: 'Closed',
};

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

  if (loading) return <LoadingState message="Loading ticket..." />;
  if (!ticket) {
    return (
      <Card>
        <CardBody className="py-12">
          <ErrorState
            title="Ticket not found"
            message="The ticket you are looking for does not exist or has been removed."
            action={
              <Button asChild variant="outline" size="sm">
                <Link href="/admin/tickets">Back to ticket list</Link>
              </Button>
            }
          />
        </CardBody>
      </Card>
    );
  }

  const creatorInitial = (ticket.creator_name || ticket.creator_email || '?').charAt(0).toUpperCase();

  return (
    <div className="space-y-6">
      <header className="space-y-4">
        <div>
          <Button asChild variant="outline" size="sm" className="w-fit shrink-0">
            <Link href="/admin/tickets">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All tickets
            </Link>
          </Button>
        </div>
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="ticket-num">{ticket.ticket_number}</span>
            <StatusBadge status={statusToBadge[ticket.status as TicketStatus] ?? 'open'} />
            <PriorityBadge priority={priorityToBadge[ticket.priority as TicketPriority] ?? 'medium'} />
          </div>
          <h1 className="m-0 mb-2 text-2xl font-semibold tracking-[-0.015em] text-foreground">
            {ticket.title}
          </h1>
          <p className="m-0 text-sm text-muted-foreground">
            Submitted{' '}
            <span className="font-medium text-foreground/80">{formatDate(ticket.created_at)}</span>
            {relativeTime(ticket.updated_at) && (
              <>
                <span className="dot-sep"> · </span>
                Updated {relativeTime(ticket.updated_at)}
              </>
            )}
          </p>
        </div>
      </header>

      <div className="detail-grid !gap-6">
        {/* Main column */}
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Description</CardTitle>
              <CardDescription>The full request as submitted.</CardDescription>
            </CardHeader>
            <CardBody>
              <p className="m-0 whitespace-pre-wrap text-sm leading-[1.7] text-foreground">
                {ticket.description}
              </p>
            </CardBody>
          </Card>

          {(ticket.attachments?.length ?? 0) > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Attachments</CardTitle>
                <CardDescription>Files attached to this ticket.</CardDescription>
              </CardHeader>
              <CardBody>
                <ul className="m-0 list-none space-y-2 p-0">
                  {ticket.attachments!.map((a, idx) => (
                    <li key={a.id ?? idx}>
                      <a
                        href={a.file_path}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-2 text-sm text-primary transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">Download attachment</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Update history</CardTitle>
              <CardDescription>Progress updates posted by administrators.</CardDescription>
            </CardHeader>
            <CardBody>
              {updates.length === 0 ? (
                <p className="text-xs italic text-muted-foreground">No updates yet.</p>
              ) : (
                <ol className="timeline m-0 list-none p-0">
                  {updates.map((update) => {
                    const statusChanged =
                      update.new_status && update.new_status !== update.previous_status;
                    return (
                      <li
                        key={update.id}
                        className={cn('timeline-item', statusChanged && 'status-change')}
                      >
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <p className="m-0 truncate text-sm font-medium text-foreground">
                            {update.updated_by_name || 'Unknown'}
                          </p>
                          <span className="dot-sep" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {formatDate(update.created_at)}
                          </span>
                          {statusChanged && (
                            <span className="badge no-dot status-open ml-auto shrink-0">
                              {statusLabelMap[update.previous_status] || update.previous_status || '—'}
                              {' → '}
                              {statusLabelMap[update.new_status] || update.new_status}
                            </span>
                          )}
                        </div>
                        <p className="mb-0 mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                          {update.message}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Add progress update</CardTitle>
              <CardDescription>Optionally move the ticket to a new status.</CardDescription>
            </CardHeader>
            <CardBody className="space-y-3">
              <Textarea
                value={updateMessage}
                onChange={(e) => setUpdateMessage(e.target.value)}
                placeholder="Enter progress update message..."
                aria-label="Progress update message"
              />
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  aria-label="New status"
                  className="filter-select w-full sm:w-56"
                >
                  <option value="">Keep current status</option>
                  <option value="OPEN">Open</option>
                  <option value="PROCESS">In progress</option>
                  <option value="DONE">Resolved</option>
                  <option value="REJECTED">Closed</option>
                </select>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleSubmitUpdate}
                  disabled={submitting || !updateMessage.trim()}
                  loading={submitting}
                >
                  Save update
                </Button>
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Sidebar */}
        <aside className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Requester</CardTitle>
              <CardDescription>Person who raised this ticket.</CardDescription>
            </CardHeader>
            <CardBody className="flex items-center gap-3">
              <Avatar size="md" className="bg-[var(--brand-mark-bg)] text-primary">
                <AvatarFallback>{creatorInitial}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-foreground">
                  {ticket.creator_name || 'Unknown'}
                </p>
                <p className="truncate text-[13px] text-muted-foreground">{ticket.creator_email}</p>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Status</CardTitle>
              <CardDescription>Move this ticket through the workflow.</CardDescription>
            </CardHeader>
            <CardBody className="space-y-4">
              <div>
                <label htmlFor="detail-status-select" className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Change status
                </label>
                <select
                  id="detail-status-select"
                  aria-label="Change ticket status"
                  value={ticket.status}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="mt-2 h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <option value="OPEN">Open</option>
                  <option value="PROCESS">In progress</option>
                  <option value="DONE">Resolved</option>
                  <option value="REJECTED">Closed</option>
                </select>
              </div>
              {ticket.resolution_notes && (
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Resolution
                  </p>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                    {ticket.resolution_notes}
                  </p>
                </div>
              )}
              {ticket.admin_notes && (
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Admin notes
                  </p>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                    {ticket.admin_notes}
                  </p>
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardBody>
              <dl className="m-0">
                <div className="detail-row">
                  <dt>Status</dt>
                  <dd><StatusBadge status={statusToBadge[ticket.status as TicketStatus] ?? 'open'} /></dd>
                </div>
                <div className="detail-row">
                  <dt>Priority</dt>
                  <dd><PriorityBadge priority={priorityToBadge[ticket.priority as TicketPriority] ?? 'medium'} /></dd>
                </div>
                <div className="detail-row">
                  <dt>Division</dt>
                  <dd className="text-sm text-foreground">{ticket.division_name || 'N/A'}</dd>
                </div>
              </dl>
              <hr className="divider" />
              <dl className="m-0">
                <div className="detail-row">
                  <dt>Created</dt>
                  <dd className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Calendar width={14} height={14} aria-hidden="true" />
                    {formatDate(ticket.created_at)}
                  </dd>
                </div>
                <div className="detail-row">
                  <dt>Last updated</dt>
                  <dd className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Clock width={14} height={14} aria-hidden="true" />
                    {formatDate(ticket.updated_at)}
                  </dd>
                </div>
              </dl>
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}
