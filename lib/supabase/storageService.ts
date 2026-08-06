import { supabase } from './browser';

const bucketName = 'attachments';

export async function uploadFile(path: string, file: File): Promise<string | null> {
  const { data, error } = await supabase.storage.from(bucketName).upload(path, file, {
    contentType: file.type,
    upsert: false
  });

  if (error) {
    throw error;
  }

  return data?.path || null;
}

export async function deleteFile(path: string): Promise<void> {
  const { error } = await supabase.storage.from(bucketName).remove([path]);

  if (error) {
    throw error;
  }
}

export async function getFileUrl(path: string): Promise<string | null> {
  const { data } = supabase.storage.from(bucketName).getPublicUrl(path);
  return data?.publicUrl || null;
}
