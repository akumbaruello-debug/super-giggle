'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { AdminTicketTable } from '@/components/AdminTicketTable';
import { TicketSearch } from '@/components/TicketSearch';
import { TicketFilter, TicketStatusFilter, TicketPriorityFilter, TicketCategoryFilter } from '@/components/TicketFilter';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

const checkAdmin = async (): Promise<boolean> => {
  const res = await fetch('/api/auth/admin/check');
  if (!res.ok) return false;
  const data = await res.json();
  return data.admin || false;
};

const fetchTickets = async (): Promise<Ticket[]> => {
  const res = await fetch('/api/tickets');
  if (!res.ok) return [];
  const data = await res.json();
  return data.tickets || [];
};

type Ticket = {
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
};

type SortField = 'created_at' | 'updated_at' | 'title';
type SortOrder = 'asc' | 'desc';

export default function AdminTicketManagementPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState<TicketStatusFilter>('all');
  const [priorityFilter, setPriorityFilter] = useState<TicketPriorityFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<TicketCategoryFilter>('all');
  const [sortBy, setSortBy] = useState<SortField>('created_at');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [refreshTrigger, setRefreshTrigger] = useState(0);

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
    const loadTickets = async () => {
      setLoading(true);
      const data = await fetchTickets();
      setTickets(data);
      setLoading(false);
    };
    loadTickets();
  }, [refreshTrigger]);

  const handleStatusChange = async (ticketId: string, newStatus: string) => {
    const res = await fetch(`/api/tickets/${ticketId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus })
    });
    if (res.ok) {
      setRefreshTrigger(prev => prev + 1);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Ticket Management</h1>
        <Button onClick={() => setRefreshTrigger(prev => prev + 1)}>
          Refresh
        </Button>
      </div>
      
      <TicketSearch
        value={searchTerm}
        onChange={setSearchTerm}
        onSearch={() => {}}
      />
      
      <TicketFilter
        statusFilter={statusFilter}
        priorityFilter={priorityFilter}
        categoryFilter={categoryFilter}
        onStatusChange={setStatusFilter}
        onPriorityChange={setPriorityFilter}
        onCategoryChange={setCategoryFilter}
      />
      
      <AdminTicketTable
        tickets={tickets}
        onStatusChange={handleStatusChange}
      />
    </div>
  );
}
