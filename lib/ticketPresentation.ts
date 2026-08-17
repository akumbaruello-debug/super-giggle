import type { TicketStatus, TicketPriority } from '@/lib/ticketTypes';

export const statusLabel: Record<TicketStatus, string> = {
  OPEN: 'Open',
  PROCESS: 'In Progress',
  DONE: 'Resolved',
  REJECTED: 'Closed',
};

export const priorityLabel: Record<TicketPriority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  URGENT: 'Urgent',
};

export const statusClass: Record<TicketStatus, string> = {
  OPEN: 'status-open',
  PROCESS: 'status-processing',
  DONE: 'status-done',
  REJECTED: 'status-rejected',
};

export const priorityClass: Record<TicketPriority, string> = {
  LOW: 'priority-low',
  MEDIUM: 'priority-medium',
  HIGH: 'priority-high',
  URGENT: 'priority-urgent',
};

export function getStatusClass(status: string): string {
  return statusClass[status as TicketStatus] ?? 'status-open';
}

export function getPriorityClass(priority: string): string {
  return priorityClass[priority as TicketPriority] ?? 'priority-medium';
}

export function getStatusLabel(status: string): string {
  return statusLabel[status as TicketStatus] ?? status;
}

export function getPriorityLabel(priority: string): string {
  return priorityLabel[priority as TicketPriority] ?? priority;
}

export function formatDate(value: string | Date, withTime = true): string {
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  const date = d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
  if (!withTime) return date;
  const time = d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${date} · ${time}`;
}

export function formatDateShort(value: string | Date): string {
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
}

export function relativeTime(value: string | Date): string {
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '';
  const diff = Date.now() - d.getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDateShort(d);
}
