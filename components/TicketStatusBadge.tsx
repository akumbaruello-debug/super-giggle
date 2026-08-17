'use client';

import { StatusBadge } from '@/components/ui/Badge';

type ServiceStatus = 'OPEN' | 'PROCESS' | 'DONE' | 'REJECTED';

const statusMap: Record<ServiceStatus, 'open' | 'in_progress' | 'resolved' | 'closed'> = {
  OPEN: 'open',
  PROCESS: 'in_progress',
  DONE: 'resolved',
  REJECTED: 'closed',
};

export default function TicketStatusBadge({ status }: { status: ServiceStatus }) {
  const componentStatus = statusMap[status];
  return <StatusBadge status={componentStatus} />;
}
