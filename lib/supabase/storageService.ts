import { supabaseServerClient } from './server';

type FileType = 'image/jpeg' | 'image/jpg' | 'image/png' | 'image/webp';

const bucketName = 'attachments';
const allowedTypes: FileType[] = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const maxFileSize = 5 * 1024 * 1024;

export async function uploadFile(path: string, file: File): Promise<string | null> {
  if (!allowedTypes.includes(file.type as FileType)) {
    throw new Error('Unsupported file type');
  }

  if (file.size > maxFileSize) {
    throw new Error('File exceeds maximum allowed size');
  }

  const { data: { user } } = await supabaseServerClient.auth.getUser();
  if (!user) {
    throw new Error('Unauthorized');
  }

  const { data, error } = await supabaseServerClient.storage.from(bucketName).upload(path, file, {
    contentType: file.type,
    upsert: false
  });

  if (error) {
    throw error;
  }

  return data?.path || null;
}

export async function deleteFile(path: string): Promise<void> {
  const { data: { user } } = await supabaseServerClient.auth.getUser();
  if (!user) {
    throw new Error('Unauthorized');
  }

  const { error } = await supabaseServerClient.storage.from(bucketName).remove([path]);

  if (error) {
    throw error;
  }
}

export async function getFileUrl(path: string): Promise<string | null> {
  const { data: { user } } = await supabaseServerClient.auth.getUser();
  if (!user) {
    throw new Error('Unauthorized');
  }

  const { data } = supabaseServerClient.storage.from(bucketName).getPublicUrl(path);
  return data?.publicUrl || null;
}
