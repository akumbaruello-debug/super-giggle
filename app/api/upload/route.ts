import { NextRequest, NextResponse } from 'next/server';
import { withPermission } from '@/lib/middleware/auth';
import { supabaseServerClient } from '@/lib/supabase/server';
import { createUserScopedClient } from '@/lib/supabase/server';
import type { AuthUser } from '@/lib/permissions';

type FileType = 'image/jpeg' | 'image/jpg' | 'image/png' | 'image/webp';

const bucketName = 'attachments';
const allowedTypes: FileType[] = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const maxFileSize = 5 * 1024 * 1024;

const TICKET_ATTACHMENT_PATH_PATTERN = /^tickets\/([0-9a-fA-F-]{36})\/[^/]+$/;

/**
 * Parse and validate a storage path of the form `tickets/{ticketId}/{filename}`.
 * Returns null when the path is malformed or empty.
 */
const parseTicketAttachmentPath = (
  rawPath: string | null
): { ticketId: string; filename: string } | null => {
  if (!rawPath || typeof rawPath !== 'string') return null;
  const trimmed = rawPath.trim();
  if (!trimmed) return null;
  if (trimmed.includes('..') || trimmed.startsWith('/')) return null;
  const match = trimmed.match(TICKET_ATTACHMENT_PATH_PATTERN);
  if (!match) return null;
  return { ticketId: match[1], filename: trimmed.slice(`tickets/${match[1]}/`.length) };
};

/**
 * Verify the authenticated user is allowed to attach files to the given ticket.
 * Mirrors the application's existing ticket access model:
 *   - ADMIN may attach to any ticket
 *   - USER may attach only to tickets they created
 *
 * Uses the application server client for the ticket lookup; storage operations
 * use a user-scoped client so storage RLS remains effective.
 */
const canAttachToTicket = async (
  user: AuthUser,
  ticketId: string
): Promise<boolean> => {
  if (user.role === 'ADMIN') return true;
  const { data: ticket, error } = await supabaseServerClient
    .from('tickets')
    .select('id, creator_id')
    .eq('id', ticketId)
    .single();
  if (error || !ticket) return false;
  return ticket.creator_id === user.id;
};

/**
 * Verify the authenticated user is allowed to delete attachments from the given ticket.
 * Same model as `canAttachToTicket`: creator for USER, anyone for ADMIN.
 */
const canManageTicketAttachments = async (
  user: AuthUser,
  ticketId: string
): Promise<boolean> => {
  if (user.role === 'ADMIN') return true;
  const { data: ticket, error } = await supabaseServerClient
    .from('tickets')
    .select('id, creator_id')
    .eq('id', ticketId)
    .single();
  if (error || !ticket) return false;
  return ticket.creator_id === user.id;
};

export async function POST(request: NextRequest) {
  return withPermission(request, 'upload:create', async (user) => {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const path = formData.get('path') as string | null;

    if (!file || !path) {
      return NextResponse.json({ error: 'Missing file or path' }, { status: 400 });
    }

    const parsed = parseTicketAttachmentPath(path);
    if (!parsed) {
      return NextResponse.json(
        { error: 'Invalid path. Expected tickets/{ticketId}/{filename}.' },
        { status: 400 }
      );
    }

    if (!allowedTypes.includes(file.type as FileType)) {
      return NextResponse.json({ error: 'Unsupported file type' }, { status: 400 });
    }

    if (file.size > maxFileSize) {
      return NextResponse.json({ error: 'File exceeds maximum allowed size' }, { status: 400 });
    }

    const allowed = await canAttachToTicket(user, parsed.ticketId);
    if (!allowed) {
      return NextResponse.json(
        { error: 'Forbidden — not authorized to attach files to this ticket' },
        { status: 403 }
      );
    }

    const userScopedClient = await createUserScopedClient(request);
    const { data, error } = await userScopedClient.storage
      .from(bucketName)
      .upload(path, file, {
        contentType: file.type,
        upsert: false
      });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ path: data?.path }, { status: 200 });
  });
}

export async function DELETE(request: NextRequest) {
  return withPermission(request, 'upload:delete', async (user) => {
    const formData = await request.formData();
    const pathsRaw = formData.get('paths');
    const paths = Array.isArray(pathsRaw) ? pathsRaw.join(',') : pathsRaw as string | null;

    if (!paths) {
      return NextResponse.json({ error: 'Missing paths' }, { status: 400 });
    }

    const pathList = paths.split(',').map((p) => p.trim()).filter(Boolean);

    if (pathList.length === 0) {
      return NextResponse.json({ error: 'Missing paths' }, { status: 400 });
    }

    for (const path of pathList) {
      const parsed = parseTicketAttachmentPath(path);
      if (!parsed) {
        return NextResponse.json(
          { error: 'Invalid path. Expected tickets/{ticketId}/{filename}.' },
          { status: 400 }
        );
      }
      const allowed = await canManageTicketAttachments(user, parsed.ticketId);
      if (!allowed) {
        return NextResponse.json(
          { error: 'Unauthorized to delete this file' },
          { status: 403 }
        );
      }
    }

    const userScopedClient = await createUserScopedClient(request);
    const { error } = await userScopedClient.storage
      .from(bucketName)
      .remove(pathList);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true }, { status: 200 });
  });
}