import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY || '';

export const supabaseServerClient = createClient(supabaseUrl, supabaseSecretKey);
export const supabase = supabaseServerClient;
