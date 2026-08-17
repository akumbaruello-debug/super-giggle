import { NextRequest } from 'next/server';
import { withAuthorization } from '@/lib/middleware/auth';
import { createRequestSupabaseClient } from '@/lib/supabase/server';
import { successResponse, errorResponse, handleApiError } from '@/lib/api/responses';

const bucketName = 'attachments';
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const MAX_PNG_BYTES = 5 * 1024 * 1024;
const SIGNED_URL_TTL_SECONDS = 60;

const isPngMagic = (bytes: Uint8Array): boolean => {
  if (bytes.length < PNG_MAGIC.length) return false;
  for (let i = 0; i < PNG_MAGIC.length; i++) {
    if (bytes[i] !== PNG_MAGIC[i]) return false;
  }
  return true;
};

const sanitizeFilename = (raw: string): string => {
  const trimmed = raw.replace(/[^A-Za-z0-9._-]/g, '_');
  return trimmed.length > 0 ? trimmed : 'screenshot.png';
};

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    return await withAuthorization(request, async (user) => {
      const { id } = await params;

      const sb = await createRequestSupabaseClient();

      const { data: ticket, error: ticketError } = await sb
        .from('tickets')
        .select('id, creator_id, division_id')
        .eq('id', id)
        .single();

      if (ticketError || !ticket) {
        return errorResponse('Ticket not found', 404);
      }

      if (ticket.creator_id !== user.id) {
        return errorResponse('Forbidden: only the ticket creator can attach files', 403);
      }

      let formData: FormData;
      try {
        formData = await request.formData();
      } catch {
        return errorResponse('Expected multipart/form-data with a "file" field', 400);
      }

      const file = formData.get('file');
      if (!(file instanceof File)) {
        return errorResponse('Missing file', 400);
      }

      if (file.size > MAX_PNG_BYTES) {
        return errorResponse('File exceeds 5 MB limit', 400);
      }
      if (file.size === 0) {
        return errorResponse('Empty file', 400);
      }

      const buf = new Uint8Array(await file.arrayBuffer());
      if (!isPngMagic(buf)) {
        return errorResponse('Only PNG images are accepted', 400);
      }

      const safeName = sanitizeFilename(file.name || 'screenshot.png');
      const objectPath = `tickets/${ticket.id}/${crypto.randomUUID()}-${safeName}`;

      const { error: uploadError } = await sb.storage
        .from(bucketName)
        .upload(objectPath, buf, {
          contentType: 'image/png',
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) {
        return errorResponse(uploadError.message ?? 'Upload failed', 500);
      }

      const { data: updated, error: updateError } = await sb
        .from('tickets')
        .update({ attachment_path: objectPath })
        .eq('id', ticket.id)
        .select()
        .single();

      if (updateError || !updated) {
        await sb.storage.from(bucketName).remove([objectPath]).catch(() => null);
        return errorResponse(updateError?.message ?? 'Failed to link attachment', 500);
      }

      return successResponse({ attachment_path: objectPath, ticket: updated }, { status: 201 });
    });
  } catch (error) {
    return handleApiError(error, 'POST /api/tickets/[id]/attachment');
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    return await withAuthorization(request, async (user) => {
      const { id } = await params;

      const sb = await createRequestSupabaseClient();

      const { data: ticket, error: ticketError } = await sb
        .from('tickets')
        .select('id, creator_id, attachment_path')
        .eq('id', id)
        .single();

      if (ticketError || !ticket) {
        return errorResponse('Ticket not found', 404);
      }

      const isCreator = ticket.creator_id === user.id;
      const isAdminUser = user.role === 'ADMIN';
      if (!isCreator && !isAdminUser) {
        return errorResponse('Forbidden', 403);
      }

      const objectPath = ticket.attachment_path;
      if (!objectPath || typeof objectPath !== 'string') {
        return successResponse({ attachment_path: null, url: null }, { status: 200 });
      }

      const { data: signed, error: signedError } = await sb.storage
        .from(bucketName)
        .createSignedUrl(objectPath, SIGNED_URL_TTL_SECONDS);

      if (signedError || !signed?.signedUrl) {
        return errorResponse(signedError?.message ?? 'Failed to create signed URL', 500);
      }

      return successResponse(
        { attachment_path: objectPath, url: signed.signedUrl, expires_in: SIGNED_URL_TTL_SECONDS },
        { status: 200 }
      );
    });
  } catch (error) {
    return handleApiError(error, 'GET /api/tickets/[id]/attachment');
  }
}
