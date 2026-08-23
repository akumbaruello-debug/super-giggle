import { NextRequest, NextResponse } from 'next/server';
import { errorResponse, handleApiError } from '@/lib/api/responses';
import { withRole } from '@/lib/middleware/auth';
import { supabase } from '@/lib/supabase/server';
import {
  generateExcelReport,
  generatePdfReport,
  generateCsvReport,
  assertExportLimit,
  type TicketExportRow,
} from '@/lib/services/exportService';
import { AuditLogService } from '@/lib/services/auditService';
import { VALID_STATUSES, type TicketStatus } from '@/lib/ticketTypes';

export const maxDuration = 30;

const RATE_LIMIT_MS = 60 * 1000;
const rateLimitMap = new Map<string, number>();

function isRateLimited(userId: string): boolean {
  const now = Date.now();
  const lastRequest = rateLimitMap.get(userId);
  if (lastRequest && now - lastRequest < RATE_LIMIT_MS) {
    return true;
  }
  rateLimitMap.set(userId, now);

  if (rateLimitMap.size > 1000) {
    const cutoff = now - RATE_LIMIT_MS;
    for (const [key, timestamp] of rateLimitMap) {
      if (timestamp < cutoff) rateLimitMap.delete(key);
    }
  }
  return false;
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function validateDateParam(value: string | null): string | null | 'invalid' {
  if (!value) return null;
  if (!DATE_PATTERN.test(value)) return 'invalid';
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (isNaN(parsed.getTime())) return 'invalid';
  return value;
}

type JoinedRow = { full_name?: string; name?: string } | null | undefined;

function pickJoined(value: unknown): { full_name?: string; name?: string } | null {
  if (Array.isArray(value)) return (value[0] as JoinedRow) ?? null;
  return (value as JoinedRow) ?? null;
}

export async function GET(request: NextRequest) {
  return withRole(request, 'ADMIN', async (user) => {
    try {
      if (isRateLimited(user.id)) {
        return NextResponse.json(
          { data: null, error: 'Too many exports. Please wait a minute before trying again.' },
          { status: 429, headers: { 'Retry-After': '60' } }
        );
      }

      const { searchParams } = new URL(request.url);
      const format = searchParams.get('format');
      if (format !== 'excel' && format !== 'pdf' && format !== 'csv') {
        return errorResponse('format must be "excel", "pdf", or "csv"', 400);
      }

      const dateFrom = validateDateParam(searchParams.get('date_from'));
      if (dateFrom === 'invalid') {
        return errorResponse('date_from must be a valid YYYY-MM-DD date', 400);
      }
      const dateTo = validateDateParam(searchParams.get('date_to'));
      if (dateTo === 'invalid') {
        return errorResponse('date_to must be a valid YYYY-MM-DD date', 400);
      }
      if (dateFrom && dateTo && dateFrom > dateTo) {
        return errorResponse('date_from must be before or equal to date_to', 400);
      }

      const status = searchParams.get('status');
      if (status && !VALID_STATUSES.includes(status as TicketStatus)) {
        return errorResponse(
          `status must be one of: ${VALID_STATUSES.join(', ')}`,
          400
        );
      }

      const divisionId = searchParams.get('division_id') || null;
      if (divisionId && !UUID_PATTERN.test(divisionId)) {
        return errorResponse('division_id must be a valid UUID', 400);
      }

      let query = supabase
        .from('tickets')
        .select(`
          ticket_number,
          title,
          status,
          priority,
          created_at,
          completed_at,
          profiles!tickets_creator_id_fkey(full_name),
          divisions!tickets_division_id_fkey(name)
        `)
        .order('created_at', { ascending: false });

      if (dateFrom) {
        query = query.gte('created_at', `${dateFrom}T00:00:00.000Z`);
      }
      if (dateTo) {
        query = query.lte('created_at', `${dateTo}T23:59:59.999Z`);
      }
      if (status) {
        query = query.eq('status', status);
      }
      if (divisionId) {
        query = query.eq('division_id', divisionId);
      }

      const { data: tickets, error } = await query;

      if (error) {
        console.error('Error fetching tickets for export:', error);
        return errorResponse('Failed to fetch tickets for export.', 500);
      }

      try {
        assertExportLimit((tickets ?? []).length);
      } catch (limitError) {
        return errorResponse(
          limitError instanceof Error ? limitError.message : 'Export limit exceeded.',
          400
        );
      }

      const rows: TicketExportRow[] = (tickets ?? []).map((t) => ({
        ticket_number: t.ticket_number,
        title: t.title,
        creator_name: pickJoined(t.profiles)?.full_name ?? null,
        division_name: pickJoined(t.divisions)?.name ?? null,
        status: t.status,
        priority: t.priority,
        created_at: t.created_at,
        completed_at: t.completed_at ?? null,
      }));

      const exportOptions = {
        dateFrom: dateFrom ?? undefined,
        dateTo: dateTo ?? undefined,
        status: (status as TicketStatus) || undefined,
      };

      let divisionName: string | undefined;
      if (divisionId && format === 'pdf') {
        const { data: division } = await supabase
          .from('divisions')
          .select('name')
          .eq('id', divisionId)
          .single();
        divisionName = division?.name ?? undefined;
      }

      const today = new Date().toISOString().slice(0, 10);
      let body: BodyInit;
      let contentType: string;
      let filename: string;

      if (format === 'excel') {
        const buffer = await generateExcelReport(rows);
        body = new Uint8Array(buffer);
        contentType =
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
        filename = `tickets-export-${today}.xlsx`;
      } else if (format === 'csv') {
        body = generateCsvReport(rows);
        contentType = 'text/csv; charset=utf-8';
        filename = `tickets-export-${today}.csv`;
      } else {
        const pdfBytes = await generatePdfReport(rows, {
          ...exportOptions,
          divisionName,
        });
        body = new Uint8Array(pdfBytes as unknown as ArrayBuffer);
        contentType = 'application/pdf';
        filename = `tickets-export-${today}.pdf`;
      }

      void AuditLogService.logReportExported(user.id, {
        format,
        rowCount: rows.length,
        dateFrom: exportOptions.dateFrom ?? null,
        dateTo: exportOptions.dateTo ?? null,
        status: exportOptions.status ?? null,
        divisionId,
      });

      return new NextResponse(body, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Content-Disposition': `attachment; filename="${filename}"`,
          'Cache-Control': 'no-store',
        },
      });
    } catch (error) {
      return handleApiError(error, 'GET /api/admin/export');
    }
  });
}
