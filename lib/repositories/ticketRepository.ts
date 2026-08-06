import { supabaseServerClient } from '@/lib/supabase/server';
import type { Ticket, TicketStatus } from '../services/ticketService';

const TICKET_SELECT = `
  id,
  ticket_number,
  title,
  description,
  creator_id,
  division_id,
  category,
  priority,
  status,
  resolution_notes,
  admin_notes,
  created_at,
  updated_at,
  completed_at,
  profiles!tickets_created_by_fkey (
    full_name,
    email
  ),
  divisions(name)
`;

export async function getTicketById(id: string) {
  const { data, error } = await supabaseServerClient
    .from('tickets')
    .select(TICKET_SELECT)
    .eq('id', id)
    .single();

  if (error) return null;
  return data as Ticket | null;
}

export async function getTicketsByStatus(status: TicketStatus) {
  const { data, error } = await supabaseServerClient
    .from('tickets')
    .select(TICKET_SELECT)
    .eq('status', status)
    .order('created_at', { ascending: false });

  if (error) return [];
  return (data ?? []) as Ticket[];
}

export async function getTicketCountByStatus(status: TicketStatus) {
  const { count, error } = await supabaseServerClient
    .from('tickets')
    .select('*', { count: 'exact', head: true })
    .eq('status', status);

  if (error) return 0;
  return count ?? 0;
}

export async function getTicketsForCharts() {
  const { data, error } = await supabaseServerClient
    .from('tickets')
    .select('status, category, division_id, created_at');

  if (error) return { ticketsByStatus: [], ticketsByCategory: [], ticketsByDivision: [], monthlyTrend: [] };
  return data ?? [];
}