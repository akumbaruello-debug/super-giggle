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

const PRIORITY_LABELS: Record<string, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  URGENT: 'Urgent',
};

const STATUS_ORDER = ['OPEN', 'PROCESS', 'DONE', 'REJECTED'];
const PRIORITY_ORDER = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_MONTH_BUCKETS = 12;
const MAX_WEEK_BUCKETS = 12;

interface TicketSlice {
  status?: string | null;
  priority?: string | null;
  division_id?: string | null;
  created_at?: string | null;
  completed_at?: string | null;
}

interface DateRange {
  start: Date | null;
  end: Date;
}

function parseDateParam(value: string | null): Date | null {
  if (!value || !DATE_PATTERN.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return isNaN(parsed.getTime()) ? null : parsed;
}

function resolveDateRange(
  dateFrom: string | null,
  dateTo: string | null,
  allTime: boolean
): DateRange {
  const now = new Date();
  if (allTime) {
    return { start: null, end: now };
  }
  if (dateFrom && dateTo) {
    const start = parseDateParam(dateFrom);
    const endParam = parseDateParam(dateTo);
    if (start && endParam) {
      return { start, end: new Date(endParam.getTime() + 86399999) };
    }
  }
  if (dateFrom || dateTo) {
    // Partial range: treat as all-time up to the provided bound.
    if (dateFrom) {
      const start = parseDateParam(dateFrom);
      if (start) return { start, end: now };
    }
    const endParam = parseDateParam(dateTo);
    if (endParam) {
      return { start: new Date(0), end: new Date(endParam.getTime() + 86399999) };
    }
  }
  // Default window (legacy behavior): last six calendar months.
  return { start: getSixMonthsAgoStart(), end: now };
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
  return new Date(year + yearAdjust, month, 1);
}

export async function GET(request: NextRequest) {
  return withRole(request, 'ADMIN', async () => {
    try {
      const { searchParams } = new URL(request.url);
      const allTime = searchParams.get('all') === '1';
      const dateFrom = searchParams.get('date_from');
      const dateTo = searchParams.get('date_to');

      const range = resolveDateRange(dateFrom, dateTo, allTime);

      let query = supabase
        .from('tickets')
        .select(
          'status, priority, category, division_id, created_at, completed_at'
        )
        .lte('created_at', range.end.toISOString());

      if (range.start) {
        query = query.gte('created_at', range.start.toISOString());
      }

      const { data: tickets, error: ticketsError } = await query;

      if (ticketsError) throw ticketsError;

      const slices: TicketSlice[] = tickets || [];

      const ticketsByStatus = getTicketsByStatus(slices);
      const ticketsByPriority = getTicketsByPriority(slices);
      const monthlyTrend = getMonthlyTrend(slices, range);
      const weeklyTrend = getWeeklyTrend(slices, range);

      const divisionCounts = countByDivision(slices);
      const divisionStatusMatrix =
        getDivisionStatusMatrix(slices, divisionCounts);

      const nameMap = await resolveDivisionNames([
        ...Object.keys(divisionCounts),
        ...divisionStatusMatrix.map((row) => row.divisionId),
      ]);

      const ticketsByDivision = Object.entries(divisionCounts)
        .map(([id, count]) => ({ label: nameMap.get(id) ?? 'Unassigned', count }))
        .sort((a, b) => b.count - a.count);

      const divisionByStatus = divisionStatusMatrix
        .map((row) => ({
          division: nameMap.get(row.divisionId) ?? 'Unassigned',
          OPEN: row.OPEN,
          PROCESS: row.PROCESS,
          DONE: row.DONE,
          REJECTED: row.REJECTED,
          total: row.total,
        }))
        .sort((a, b) => b.total - a.total);

      const avgResolution = getAvgResolutionHours(slices);

      return successResponse({
        ticketsByStatus,
        ticketsByPriority,
        ticketsByDivision,
        divisionByStatus,
        monthlyTrend,
        weeklyTrend,
        avgResolutionHours: avgResolution.avgHours,
        resolvedCount: avgResolution.resolvedCount,
      });
    } catch (error) {
      return handleApiError(error, 'GET /api/admin/dashboard/charts');
    }
  });
}

interface StatusDataPoint {
  key: string;
  label: string;
  count: number;
}

function getTicketsByStatus(tickets: TicketSlice[]): StatusDataPoint[] {
  const counts: Record<string, number> = {};

  for (const ticket of tickets) {
    const status = ticket.status || 'OPEN';
    counts[status] = (counts[status] || 0) + 1;
  }

  return STATUS_ORDER.map((status) => ({
    key: status,
    label: STATUS_LABELS[status] ?? status,
    count: counts[status] || 0,
  }));
}

interface PriorityDataPoint {
  key: string;
  label: string;
  count: number;
}

function getTicketsByPriority(tickets: TicketSlice[]): PriorityDataPoint[] {
  const counts: Record<string, number> = {};

  for (const ticket of tickets) {
    const priority = ticket.priority || 'MEDIUM';
    counts[priority] = (counts[priority] || 0) + 1;
  }

  return PRIORITY_ORDER.map((priority) => ({
    key: priority,
    label: PRIORITY_LABELS[priority] ?? priority,
    count: counts[priority] || 0,
  }));
}

function countByDivision(tickets: TicketSlice[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const ticket of tickets) {
    if (!ticket.division_id) continue;
    counts[ticket.division_id] = (counts[ticket.division_id] || 0) + 1;
  }
  return counts;
}

async function resolveDivisionNames(
  ids: string[]
): Promise<Map<string, string>> {
  const unique = Array.from(new Set(ids)).filter(Boolean);
  if (unique.length === 0) return new Map();

  const { data: divisions, error } = await supabase
    .from('divisions')
    .select('id, name')
    .in('id', unique);

  if (error) return new Map();

  return new Map(
    (divisions || []).map((d: { id: string; name: string }) => [d.id, d.name])
  );
}

interface DivisionStatusRow {
  divisionId: string;
  OPEN: number;
  PROCESS: number;
  DONE: number;
  REJECTED: number;
  total: number;
}

function getDivisionStatusMatrix(
  tickets: TicketSlice[],
  divisionCounts: Record<string, number>
): DivisionStatusRow[] {
  const rows = new Map<string, DivisionStatusRow>();

  const ensureRow = (divisionId: string): DivisionStatusRow => {
    let row = rows.get(divisionId);
    if (!row) {
      row = {
        divisionId,
        OPEN: 0,
        PROCESS: 0,
        DONE: 0,
        REJECTED: 0,
        total: 0,
      };
      rows.set(divisionId, row);
    }
    return row;
  };

  for (const id of Object.keys(divisionCounts)) ensureRow(id);

  for (const ticket of tickets) {
    if (!ticket.division_id) continue;
    const row = ensureRow(ticket.division_id);
    const status = (ticket.status || 'OPEN') as keyof DivisionStatusRow;
    if (
      status === 'OPEN' ||
      status === 'PROCESS' ||
      status === 'DONE' ||
      status === 'REJECTED'
    ) {
      row[status] += 1;
    }
    row.total += 1;
  }

  return Array.from(rows.values());
}

interface MonthlyDataPoint {
  month: string;
  count: number;
}

function getMonthlyTrend(
  tickets: TicketSlice[],
  range: DateRange
): MonthlyDataPoint[] {
  const start = range.start ?? getSixMonthsAgoStart();
  const buckets = getMonthKeys(start, range.end, MAX_MONTH_BUCKETS);
  if (buckets.length === 0) return [];

  const counts: Record<string, number> = {};
  for (const ticket of tickets) {
    if (!ticket.created_at) continue;
    const date = new Date(ticket.created_at);
    if (isNaN(date.getTime())) continue;
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
    counts[key] = (counts[key] || 0) + 1;
  }

  return buckets.map((month) => ({ month, count: counts[month] || 0 }));
}

function getMonthKeys(start: Date, end: Date, maxBuckets: number): string[] {
  const keys: string[] = [];
  const cursor = new Date(
    Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 1)
  );
  const floor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));

  while (cursor >= floor) {
    keys.push(
      `${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, '0')}`
    );
    cursor.setUTCMonth(cursor.getUTCMonth() - 1);
    if (keys.length >= maxBuckets * 3) break; // hard stop for absurd ranges
  }

  keys.reverse();
  return keys.slice(-maxBuckets);
}

interface WeeklyDataPoint {
  week: string;
  label: string;
  count: number;
}

function getWeeklyTrend(
  tickets: TicketSlice[],
  range: DateRange
): WeeklyDataPoint[] {
  const weekStarts = getWeekStarts(range.start, range.end, MAX_WEEK_BUCKETS);
  if (weekStarts.length === 0) return [];

  const counts: Record<string, number> = {};
  for (const ticket of tickets) {
    if (!ticket.created_at) continue;
    const date = new Date(ticket.created_at);
    if (isNaN(date.getTime())) continue;
    const monday = getWeekStartUTC(date);
    const key = formatDateKey(monday);
    counts[key] = (counts[key] || 0) + 1;
  }

  return weekStarts.map((monday) => {
    const key = formatDateKey(monday);
    return {
      week: key,
      label: `${monday.getUTCDate()} ${MONTH_SHORT[monday.getUTCMonth()]}`,
      count: counts[key] || 0,
    };
  });
}

function getWeekStartUTC(date: Date): Date {
  const day = (date.getUTCDay() + 6) % 7;
  const monday = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
  monday.setUTCDate(monday.getUTCDate() - day);
  return monday;
}

function formatDateKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getWeekStarts(
  start: Date | null,
  end: Date,
  maxBuckets: number
): Date[] {
  const lastWeekStart = getWeekStartUTC(end);
  const earliest =
    start !== null ? getWeekStartUTC(new Date(Math.max(start.getTime(), 0))) : null;

  const weekStarts: Date[] = [];
  const cursor = new Date(lastWeekStart);
  while (weekStarts.length < maxBuckets * 2) {
    if (earliest && cursor < earliest) break;
    weekStarts.push(new Date(cursor));
    cursor.setUTCDate(cursor.getUTCDate() - 7);
    if (cursor.getFullYear() < 2000) break;
  }

  weekStarts.reverse();
  return weekStarts.slice(-maxBuckets);
}

function getAvgResolutionHours(tickets: TicketSlice[]): {
  avgHours: number | null;
  resolvedCount: number;
} {
  let totalHours = 0;
  let resolvedCount = 0;

  for (const ticket of tickets) {
    if (ticket.status !== 'DONE' || !ticket.completed_at || !ticket.created_at) {
      continue;
    }
    const created = new Date(ticket.created_at).getTime();
    const completed = new Date(ticket.completed_at).getTime();
    if (isNaN(created) || isNaN(completed) || completed < created) continue;
    totalHours += (completed - created) / 3600000;
    resolvedCount += 1;
  }

  if (resolvedCount === 0) {
    return { avgHours: null, resolvedCount: 0 };
  }

  return {
    avgHours: Math.round((totalHours / resolvedCount) * 10) / 10,
    resolvedCount,
  };
}
