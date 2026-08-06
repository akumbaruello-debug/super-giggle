import { supabaseServerClient } from '@/lib/supabase/server';

const supabase = supabaseServerClient;

export const insertUser = async (email: string, password: string, role: 'ADMIN' | 'USER' = 'USER') => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        role,
        status: 'ACTIVE',
      },
    },
  });

  if (error) throw error;
  return data.user;
};

export const deleteUser = async (userId: string) => {
  const { error } = await supabase.from('profiles').delete().eq('id', userId);
  if (error) throw error;
};

export const clearTable = async (table: string) => {
  const { error } = await supabase.from(table).delete();
  if (error) throw error;
};
