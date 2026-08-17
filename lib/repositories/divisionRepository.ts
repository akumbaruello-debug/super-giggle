import { supabase } from '@/lib/supabase/server';

export type Division = {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
};

export async function getAllDivisions(search?: string) {
  let query = supabase
    .from('divisions')
    .select('id, name, description, created_at, updated_at', { count: 'exact' })
    .order('name');

  if (search && search.trim()) {
    query = query.ilike('name', `%${search.trim()}%`);
  }

  const { data, error, count } = await query;
  if (error) throw error;
  return { divisions: (data || []) as Division[], count: count || 0 };
}

export async function getDivisionById(id: string) {
  const { data, error } = await supabase
    .from('divisions')
    .select('id, name, description, created_at, updated_at')
    .eq('id', id)
    .single();

  if (error) return null;
  return data as Division | null;
}

export async function createDivision(name: string, description?: string | null) {
  const { data, error } = await supabase
    .from('divisions')
    .insert({
      name: name.trim(),
      description: description || null,
    })
    .select('id, name, description, created_at, updated_at')
    .single();

  if (error) throw error;
  return data as Division;
}

export async function updateDivision(id: string, updates: { name?: string; description?: string | null }) {
  const { data, error } = await supabase
    .from('divisions')
    .update(updates)
    .eq('id', id)
    .select('id, name, description, created_at, updated_at')
    .single();

  if (error) throw error;
  return data as Division | null;
}

export async function deleteDivision(id: string) {
  const { error } = await supabase.from('divisions').delete().eq('id', id);
  if (error) throw error;
}

export async function getDivisionUsage(id: string) {
  const { count: userCount, error: userErr } = await supabase
    .from('profiles')
    .select('*', { count: 'exact', head: true })
    .eq('division_id', id);

  const { count: ticketCount, error: ticketErr } = await supabase
    .from('tickets')
    .select('*', { count: 'exact', head: true })
    .eq('division_id', id);

  if (userErr) throw new Error('Failed to count users in division.');
  if (ticketErr) throw new Error('Failed to count tickets in division.');

  return { user_count: userCount || 0, ticket_count: ticketCount || 0 };
}
