import { NextRequest } from 'next/server';
import { successResponse, handleApiError } from '@/lib/api/responses';
import { withRole } from '@/lib/middleware/auth';
import { supabase } from '@/lib/supabase/server';

const STATUS_LABELS: Record<string, string> = {
  OPEN: 'Open',
  PROCESS: 'In Progress',
  DONE: 'Resolved',
  REJECTED: 'Rejected',
};

export async function GET(request: NextRequest) {
  return withRole(request, 'ADMIN', async () => {
    try {
      const sixMonthsAgo = getSixMonthsAgoStart();

      const { data: tickets, error: ticketsError } = await supabase
        .from('tickets')
        .select('status, category, division_id, created_at')
        .gte('created_at', sixMonthsAgo.toISOString());

      if (ticketsError) throw ticketsError;

      const ticketsByStatus = getTicketsByStatus(tickets || []);
      const ticketsByDivision = await getTicketsByDivision(tickets || []);
      const monthlyTrend = getMonthlyTrend(tickets || []);

      return successResponse({
        ticketsByStatus,
        ticketsByDivision,
        monthlyTrend,
      });
    } catch (error) {
      return handleApiError(error, 'GET /api/admin/dashboard/charts');
    }
  });
}

function getSixMonthsAgoStart(): Date {
  const now = new Date();
  const year = now.getFullYear();
  let month = now.getMonth() - 5;
  let yearAdjust = 0;
  if (month < 0) {
    month += 12;
    yearAdjust = -1;
  }
  const startDate = new Date(year + yearAdjust, month, 1);
  return startDate;
}

interface StatusDataPoint {
  key: string;
  label: string;
  count: number;
}

function getTicketsByStatus(tickets: Array<{ status?: string }>): StatusDataPoint[] {
  const statusOrder = ['OPEN', 'PROCESS', 'DONE', 'REJECTED'];
  const counts: Record<string, number> = {};

  for (const ticket of tickets) {
    const status = ticket.status || 'OPEN';
    counts[status] = (counts[status] || 0) + 1;
  }

  return statusOrder.map((status) => ({
    key: status,
    label: STATUS_LABELS[status] ?? status,
    count: counts[status] || 0,
  }));
}

interface DivisionDataPoint {
  label: string;
  count: number;
}

async function getTicketsByDivision(tickets: Array<{ division_id?: string | null }>): Promise<DivisionDataPoint[]> {
  const divisionCounts: Record<string, number> = {};

  for (const ticket of tickets) {
    const divisionId = ticket.division_id;
    if (!divisionId) {
      continue;
    }
    divisionCounts[divisionId] = (divisionCounts[divisionId] || 0) + 1;
  }

  if (Object.keys(divisionCounts).length === 0) {
    return [];
  }

  const { data: divisions, error } = await supabase
    .from('divisions')
    .select('id, name')
    .in('id', Object.keys(divisionCounts));

  if (error) {
    return Object.entries(divisionCounts)
      .map(([_, count]) => ({ label: 'Unassigned', count }))
      .sort((a, b) => b.count - a.count);
  }

  const divisionMap = new Map(
    (divisions || []).map((d: { id: string; name: string }) => [d.id, d.name])
  );

  const result: DivisionDataPoint[] = [];
  for (const [_id, count] of Object.entries(divisionCounts)) {
    const name = divisionMap.get(_id);
    result.push({ label: name ?? 'Unassigned', count });
  }

  result.sort((a, b) => b.count - a.count);

  return result;
}

interface MonthlyDataPoint {
  month: string;
  count: number;
}

function getMonthlyTrend(tickets: Array<{ created_at?: string }>): MonthlyDataPoint[] {
  const now = new Date();
  const months: string[] = [];

  for (let i = 5; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    months.push(monthKey);
  }

  const counts: Record<string, number> = {};

  for (const ticket of tickets) {
    if (!ticket.created_at) continue;
    const date = new Date(ticket.created_at);
    if (isNaN(date.getTime())) continue;
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    counts[monthKey] = (counts[monthKey] || 0) + 1;
  }

  return months.map((month) => ({
    month,
    count: counts[month] || 0,
  }));
}