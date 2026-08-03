import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { supabase } from './supabase/server';
import { type User } from './shared';

export const getAdminSession = async (): Promise<User | null> => {
  const cookieStore = await cookies();
  const { data: { session }, error } = await supabase.auth.getSession();
  
  if (error || !session) {
    return null;
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, role, full_name, email, division_id, status')
    .eq('auth_id', session.user.id)
    .single();

  if (profileError || !profile) {
    return null;
  }

  if (profile.role !== 'ADMIN') {
    return null;
  }

  return {
    id: profile.id,
    role: profile.role,
    full_name: profile.full_name,
    email: profile.email,
    division_id: profile.division_id,
    status: profile.status,
  };
};

export const requireAdmin = async (): Promise<User> => {
  const user = await getAdminSession();
  
  if (!user) {
    redirect('/dashboard/tickets');
  }
  
  return user;
};

export const isAdmin = async (): Promise<boolean> => {
  const user = await getAdminSession();
  return user !== null;
};
