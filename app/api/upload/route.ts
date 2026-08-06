import { NextRequest, NextResponse } from 'next/server';
import { withPermission } from '@/lib/middleware/auth';
import { supabaseServerClient } from '@/lib/supabase/server';

type FileType = 'image/jpeg' | 'image/jpg' | 'image/png' | 'image/webp';

const bucketName = 'attachments';
const allowedTypes: FileType[] = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const maxFileSize = 5 * 1024 * 1024;

export async function POST(request: NextRequest) {
  return withPermission(request, 'upload:create', async () => {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const path = formData.get('path') as string | null;

    if (!file || !path) {
      return NextResponse.json({ error: 'Missing file or path' }, { status: 400 });
    }

    if (!allowedTypes.includes(file.type as FileType)) {
      return NextResponse.json({ error: 'Unsupported file type' }, { status: 400 });
    }

    if (file.size > maxFileSize) {
      return NextResponse.json({ error: 'File exceeds maximum allowed size' }, { status: 400 });
    }

    const { data, error } = await supabaseServerClient.storage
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
  return withPermission(request, 'upload:delete', async () => {
    const formData = await request.formData();
    const paths = formData.get('paths') as string | null;

    if (!paths) {
      return NextResponse.json({ error: 'Missing paths' }, { status: 400 });
    }

    const pathList = paths.split(',');

    const { error } = await supabaseServerClient.storage
      .from(bucketName)
      .remove(pathList);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true }, { status: 200 });
  });
}
