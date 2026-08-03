import { createClient } from '@supabase/supabase-js';
import { supabaseServerClient } from '../supabase/server';

export type UserRole = 'ADMIN' | 'USER';
export type UserStatus = 'ACTIVE' | 'BANNED' | 'INVITED';

export type User = {
  id: string;
  auth_id: string;
  role: UserRole;
  status: UserStatus;
  full_name: string;
  email: string;
  division_id?: string;
  created_at: string;
  updated_at: string;
  division_name?: string;
};

export type UpdateUserDTO = {
  role?: UserRole;
  status?: UserStatus;
  division_id?: string | null;
};

const supabase = supabaseServerClient;

export const getUsers = async (searchTerm?: string, filters?: { role?: UserRole; status?: UserStatus; division_id?: string }): Promise<User[]> => {
  let query = supabase.from('profiles').select(`
    id,
    auth_id,
    role,
    status,
    full_name,
    email,
    division_id,
    created_at,
    updated_at,
    divisions(name)
  `);

  if (searchTerm) {
    query = query.or(`full_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%`);
  }

  if (filters?.role) {
    query = query.eq('role', filters.role);
  }

  if (filters?.status) {
    query = query.eq('status', filters.status);
  }

  if (filters?.division_id) {
    query = query.eq('division_id', filters.division_id);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching users:', error);
    throw new Error('Failed to fetch users.');
  }

  return data as User[];
};

export const getUserById = async (id: string): Promise<User | null> => {
  const { data, error } = await supabase.from('profiles').select(`
    id,
    auth_id,
    role,
    status,
    full_name,
    email,
    division_id,
    created_at,
    updated_at,
    divisions(name)
  `).eq('id', id).single();

  if (error) {
    console.error('Error fetching user by ID:', error);
    throw new Error('Failed to fetch user.');
  }

  return data as User;
};

export const updateUserRole = async (userId: string, newRole: UserRole): Promise<User | null> => {
  const { data, error } = await supabase.from('profiles').update({ role: newRole }).eq('id', userId).select().single();

  if (error) {
    console.error('Error updating user role:', error);
    throw new Error('Failed to update user role.');
  }

  return data as User;
};

export const banUser = async (userId: string): Promise<User | null> => {
  const { data, error } = await supabase.from('profiles').update({ status: 'BANNED' }).eq('id', userId).select().single();

  if (error) {
    console.error('Error banning user:', error);
    throw new Error('Failed to ban user.');
  }

  return data as User;
};

export const unbanUser = async (userId: string): Promise<User | null> => {
  const { data, error } = await supabase.from('profiles').update({ status: 'ACTIVE' }).eq('id', userId).select().single();

  if (error) {
    console.error('Error unbanning user:', error);
    throw new Error('Failed to unban user.');
  }

  return data as User;
};

export const deleteUser = async (userId: string): Promise<void> => {
  const { error } = await supabase.from('profiles').delete().eq('id', userId);

  if (error) {
    console.error('Error deleting user:', error);
    throw new Error('Failed to delete user.');
  }
};

export const getDivisions = async (): Promise<{ id: string; name: string }[]> => {
  const { data, error } = await supabase.from('divisions').select('id, name');

  if (error) {
    console.error('Error fetching divisions:', error);
    throw new Error('Failed to fetch divisions.');
  }

  return data as { id: string; name: string }[];
};

export const inviteUser = async (email: string, role: UserRole, division_id?: string): Promise<User | null> => {
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { role }
  });

  if (authError && authError.code !== 'PGRST116') {
    console.error('Error creating auth user:', authError);
    throw new Error('Failed to invite user. User may already exist.');
  }

  const userId = authData.user?.id;

  if (!userId) {
    throw new Error('Failed to create user.');
  }

  const { data, error } = await supabase.from('profiles').insert({
    auth_id: userId,
    email,
    role,
    status: 'PENDING_INVITATION',
    full_name: email.split('@')[0],
    division_id: division_id || null
  }).select().single();

  if (error) {
    console.error('Error creating profile:', error);
    await supabase.auth.admin.deleteUser(userId);
    throw new Error('Failed to create user profile.');
  }

  return data as User;
};

export const checkLastAdmin = async (userId: string, newRole: UserRole): Promise<boolean> => {
  const { data: admins, error } = await supabase
    .from('profiles')
    .select('id')
    .eq('role', 'ADMIN');

  if (error) {
    console.error('Error checking last admin:', error);
    throw new Error('Failed to check admin count.');
  }

  const adminCount = admins?.length || 0;

  if (adminCount === 1 && admins[0].id === userId && newRole === 'USER') {
    return true;
  }

  return false;
};

export const sendInviteEmail = async (email: string, userId: string): Promise<void> => {
  const { error } = await supabase.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/invite?token=${userId}`
  });

  if (error) {
    console.error('Error sending invite email:', error);
    throw new Error('Failed to send invite email.');
  }
};

export const getUserByEmail = async (email: string): Promise<User | null> => {
  const { data, error } = await supabase.from('profiles').select(`
    id,
    auth_id,
    role,
    status,
    full_name,
    email,
    division_id,
    created_at,
    updated_at
  `).eq('email', email).single();

  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching user by email:', error);
    throw new Error('Failed to fetch user.');
  }

  return data as User;
};

export const createUser = async (email: string, role: UserRole, division_id?: string): Promise<User | null> => {
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { role }
  });

  if (authError) {
    console.error('Error creating auth user:', authError);
    throw new Error('Failed to create user.');
  }

  const userId = authData.user?.id;

  if (!userId) {
    throw new Error('Failed to create user.');
  }

  const { data, error } = await supabase.from('profiles').insert({
    id: userId,
    auth_id: userId,
    email,
    role,
    status: 'ACTIVE',
    full_name: email.split('@')[0],
    division_id: division_id || null
  }).select().single();

  if (error) {
    console.error('Error creating profile:', error);
    await supabase.auth.admin.deleteUser(userId);
    throw new Error('Failed to create user profile.');
  }

  return data as User;
};
