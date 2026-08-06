'use client';

import React from 'react';
import { EmptyState } from '@/components/common/EmptyState';

interface RecentActivityProps {
  className?: string;
}

interface Ticket {
  id: string;
  title?: string;
  status: string;
  category?: string;
  created_at: string;
}

interface User {
  id: string;
  name?: string;
  email: string;
  created_at: string;
}

interface AuditLog {
  id: string;
  action_type?: string;
  action?: string;
  user_id: string;
  created_at: string;
  metadata?: { details?: string };
}

const RecentActivity: React.FC<RecentActivityProps> = ({ className }) => {
  const [tickets, setTickets] = React.useState<Ticket[]>([]);
  const [users, setUsers] = React.useState<User[]>([]);
  const [auditLogs, setAuditLogs] = React.useState<AuditLog[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const fetchRecentActivity = async () => {
      try {
        const response = await fetch('/api/admin/dashboard/recent');
        const data = await response.json();
        if (data.data) {
          setTickets(data.data.latestTickets || []);
          setUsers(data.data.latestUsers || []);
          setAuditLogs(data.data.latestAuditLogs || []);
        } else {
          setError(data.error || 'Failed to fetch recent activity');
        }
      } catch {
        setError('Failed to fetch recent activity');
      } finally {
        setLoading(false);
      }
    };

    fetchRecentActivity();
  }, []);

  if (loading) {
    return (
      <div className={className}>
        <h2 className="text-2xl font-bold mb-6">Recent Activity</h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, index) => (
            <div key={index} className="animate-pulse">
              <div className="bg-gray-200 h-64 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={className}>
        <h2 className="text-2xl font-bold mb-6">Recent Activity</h2>
        <div className="text-center py-8 text-red-500">
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      <h2 className="text-2xl font-bold mb-6">Recent Activity</h2>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <LatestTickets tickets={tickets} />
        <LatestUsers users={users} />
        <LatestAuditLogs auditLogs={auditLogs} />
      </div>
    </div>
  );
};

const LatestTickets: React.FC<{ tickets: Ticket[] }> = ({ tickets }) => {
  return (
    <div className="bg-card rounded-lg border shadow-sm">
      <div className="p-6 border-b">
        <h3 className="text-lg font-semibold">Latest Tickets</h3>
      </div>
      <div className="p-6">
        {tickets.length === 0 ? (
          <EmptyState title="No tickets" description="No tickets found" />
        ) : (
          <div className="space-y-4">
            {tickets.map((ticket, index) => (
              <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-gray-50">
                <div className="flex-1">
                  <div className="font-medium">{ticket.title || ticket.id}</div>
                  <div className="text-sm text-muted-foreground">
                    {ticket.status} • {ticket.category || 'General'}
                  </div>
                </div>
                <div className="text-sm text-muted-foreground">
                  {new Date(ticket.created_at).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const LatestUsers: React.FC<{ users: User[] }> = ({ users }) => {
  return (
    <div className="bg-card rounded-lg border shadow-sm">
      <div className="p-6 border-b">
        <h3 className="text-lg font-semibold">Latest Users</h3>
      </div>
      <div className="p-6">
        {users.length === 0 ? (
          <EmptyState title="No users" description="No users found" />
        ) : (
          <div className="space-y-4">
            {users.map((user, index) => (
              <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-gray-50">
                <div className="flex-1">
                  <div className="font-medium">{user.name || user.email}</div>
                  <div className="text-sm text-muted-foreground">
                    {user.email}
                  </div>
                </div>
                <div className="text-sm text-muted-foreground">
                  {new Date(user.created_at).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const LatestAuditLogs: React.FC<{ auditLogs: AuditLog[] }> = ({ auditLogs }) => {
  return (
    <div className="bg-card rounded-lg border shadow-sm">
      <div className="p-6 border-b">
        <h3 className="text-lg font-semibold">Latest Audit Logs</h3>
      </div>
      <div className="p-6">
        {auditLogs.length === 0 ? (
          <EmptyState title="No audit logs" description="No audit logs found" />
        ) : (
          <div className="space-y-4">
            {auditLogs.map((log, index) => (
              <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-gray-50">
                <div className="flex-1">
                  <div className="font-medium">
                    {log.action_type || log.action}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    User: {log.user_id} • 
                    {log.metadata?.details || 'No details'}
                  </div>
                </div>
                <div className="text-sm text-muted-foreground">
                  {new Date(log.created_at).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default RecentActivity;