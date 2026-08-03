import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://your-supabase-url.supabase.co';
const supabaseKey = 'your-supabase-key';
export const supabase = createClient(supabaseUrl, supabaseKey);

export const createTicket = async (userId, ticketData, attachment) => {
  let uploadError;

  if (attachment) {
    const { data: upload, error: uploadErr } = await supabase.storage
      .from('attachments')
      .upload(`${userId}/${Date.now()}-${attachment.name}`, attachment);

    if (uploadErr) {
      uploadError = uploadErr.message;
    }

    ticketData.attachment_url = upload?.path;
  }

  if (uploadError) {
    throw new Error(`Attachment upload failed: ${uploadError}`);
  }

  const { data, error } = await supabase
    .from('tickets')
    .insert([{ user_id: userId, ...ticketData }]);

  if (error) {
    throw new Error(`Ticket creation failed: ${error.message}`);
  }

  return data;
};