import { Badge } from '@/components/ui/Badge';

type ServiceStatus = 'OPEN' | 'PROCESS' | 'DONE' | 'REJECTED';
type ComponentStatus = 'open' | 'in_progress' | 'completed' | 'rejected';

const statusMap: Record<ServiceStatus, ComponentStatus> = {
  OPEN: 'open',
  PROCESS: 'in_progress',
  DONE: 'completed',
  REJECTED: 'rejected',
};

export default function TicketStatusBadge({ status }: { status: ServiceStatus }) {
  const componentStatus = statusMap[status];
  const colors = {
    open: 'bg-var(--color-primary-light) text-var(--color-primary-dark)',
    in_progress: 'bg-yellow-100 text-yellow-800',
    completed: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
  };

  const labels = {
    open: 'Open',
    in_progress: 'Processing',
    completed: 'Completed',
    rejected: 'Rejected',
  };

  return (
    <Badge className={colors[componentStatus]}>
      {labels[componentStatus]}
    </Badge>
  );
}
