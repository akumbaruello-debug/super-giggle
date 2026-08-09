import { redirect } from 'next/navigation';
import { createRequestSupabaseClient } from '@/lib/supabase/server';

export default async function Home() {
  const supabase = await createRequestSupabaseClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (session) {
    redirect('/dashboard');
  } else {
    redirect('/login');
  }
}