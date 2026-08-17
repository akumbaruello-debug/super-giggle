import { supabase, createUserScopedClient } from '../supabase/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { notifyUserOnBan, notifyUserOnRestore, notifyUserOnInvitation, notifyUserOnPasswordReset } from './notificationService';
import { AuditLogService } from './auditService';

export type UserRole = 'ADMIN' | 'USER';
export type UserStatus = 'ACTIVE' | 'BANNED' | 'INVITED' | 'PENDING_INVITATION' | 'DELETED';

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

const PROFILE_SELECT = `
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
`;

export const getUsers = async (searchTerm?: string, filters?: { role?: UserRole; status?: UserStatus; division_id?: string }): Promise<User[]> => {
  let query = supabase.from('profiles').select(PROFILE_SELECT);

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

export const updateUserRole = async (userId: string, newRole: UserRole, updatedBy?: string, client?: SupabaseClient): Promise<User | null> => {
  const db = client || supabase;

  const { data: existingUser, error: fetchError } = await db
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .single();

  if (fetchError || !existingUser) {
    console.error('Error fetching user for role update:', fetchError);
    throw new Error('Failed to fetch user before role update.');
  }

  const { data, error } = await db.from('profiles').update({ role: newRole }).eq('id', userId).select().single();

  if (error) {
    console.error('Error updating user role:', error);
    throw new Error('Failed to update user role.');
  }

  if (existingUser.role !== newRole) {
    await AuditLogService.logUserRoleChanged(userId, existingUser.role, newRole, updatedBy);
  }

  return data as User;
};

export const banUser = async (userId: string, bannedBy?: string): Promise<User | null> => {
  const { data: existingProfile, error: fetchError } = await supabase
    .from('profiles')
    .select('id, email, full_name')
    .eq('id', userId)
    .single();

  if (fetchError || !existingProfile) {
    console.error('Error fetching user for ban:', fetchError);
    throw new Error('Failed to fetch user before ban.');
  }

  const { data, error } = await supabase.from('profiles').update({ status: 'BANNED' }).eq('id', userId).select().single();

  if (error) {
    console.error('Error banning user:', error);
    throw new Error('Failed to ban user.');
  }

  const banningAdminId = bannedBy || '';
  let banningAdminName = 'System';
  if (banningAdminId) {
    const { data: adminProfile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', banningAdminId)
      .single();
    banningAdminName = adminProfile?.full_name || 'System';
  }

  await AuditLogService.logUserBanned(userId, bannedBy);

  await notifyUserOnBan(
    userId,
    existingProfile.email,
    existingProfile.full_name,
    banningAdminId,
    banningAdminName
  );

  return data as User;
};

export const unbanUser = async (userId: string, unbannedBy?: string): Promise<User | null> => {
  const { data, error } = await supabase.from('profiles').update({ status: 'ACTIVE' }).eq('id', userId).select().single();

  if (error) {
    console.error('Error unbanning user:', error);
    throw new Error('Failed to unban user.');
  }

  await AuditLogService.logUserUnbanned(userId, unbannedBy);

  return data as User;
};

export const deleteUser = async (userId: string, deletedBy?: string): Promise<void> => {
  const { error } = await supabase.from('profiles').delete().eq('id', userId);
  if (error) {
    console.error('Error deleting user:', error);
    throw new Error('Failed to delete user.');
  }

  await AuditLogService.logUserDeleted(userId, deletedBy);
};

export const softDeleteUser = async (userId: string, deletedBy?: string): Promise<void> => {
  const { error } = await supabase
    .from('profiles')
    .update({ status: 'DELETED', updated_at: new Date().toISOString() })
    .eq('id', userId);

  if (error) {
    console.error('Error soft deleting user:', error);
    throw new Error('Failed to soft delete user.');
  }

  await AuditLogService.logUserSoftDeleted(userId, deletedBy);
};

export const restoreUser = async (userId: string, restoredBy?: string): Promise<void> => {
  const { error } = await supabase
    .from('profiles')
    .update({ status: 'ACTIVE', updated_at: new Date().toISOString() })
    .eq('id', userId);

  if (error) {
    console.error('Error restoring user:', error);
    throw new Error('Failed to restore user.');
  }

  const restoringAdminId = restoredBy || '';
  let restoringAdminName = 'System';
  if (restoringAdminId) {
    const { data: adminProfile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', restoringAdminId)
      .single();
    restoringAdminName = adminProfile?.full_name || 'System';
  }

  const { data: restoredProfile } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', userId)
    .single();

  await AuditLogService.logUserRestored(userId, restoredBy);

  await notifyUserOnRestore(
    userId,
    restoredProfile?.full_name || 'User',
    restoringAdminId,
    restoringAdminName
  );
};

export const resetUserPassword = async (userId: string, password: string, resetBy?: string): Promise<void> => {
  const { error } = await supabase.auth.admin.updateUserById(userId, { password });

  if (error) {
    console.error('Error resetting password:', error);
    throw new Error('Failed to reset password.');
  }

  const adminId = resetBy || '';
  const adminName = 'System';
  const userName = 'User';
  void adminName;
  void userName;

  const { data: userProfile } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', userId)
    .single();

  if (adminId) {
    const { data: adminProfile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', adminId)
      .single();
    void adminProfile;
  }

  await AuditLogService.logUserPasswordReset(userId, resetBy);

  await notifyUserOnPasswordReset(userId, userName, adminId, adminName);
};

export const getDivisions = async (): Promise<{ id: string; name: string }[]> => {
  const { data, error } = await supabase.from('divisions').select('id, name');

  if (error) {
    console.error('Error fetching divisions:', error);
    throw new Error('Failed to fetch divisions.');
  }

  return data as { id: string; name: string }[];
};

export const updateUserDivision = async (userId: string, divisionId: string | null): Promise<User | null> => {
  const { data, error } = await supabase
    .from('profiles')
    .update({ division_id: divisionId, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select(PROFILE_SELECT)
    .single();

  if (error) {
    console.error('Error updating user division:', error);
    throw new Error('Failed to update user division.');
  }

  return data as User;
};

interface SupabaseErrorInfo {
  message: string;
  code: string;
  status: number;
}

export class InviteUserError extends Error {
  public readonly code: string;
  public readonly status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = 'InviteUserError';
    this.code = code;
    this.status = status;
  }
}

export const inviteUser = async (email: string, role: UserRole, division_id?: string): Promise<User | null> => {
  const redirectTo = `${process.env.NEXT_PUBLIC_APP_URL}/auth/invite`;

  const { data: authData, error: authError } = await supabase.auth.admin.inviteUserByEmail(email, {
    redirectTo,
    data: { role },
  });

  if (authError) {
    const errorInfo: SupabaseErrorInfo = {
      message: authError.message || 'Failed to invite user',
      code: authError.code || 'unknown_error',
      status: 'status' in authError && typeof authError.status === 'number'
        ? authError.status
        : 500,
    };
    console.error('Error inviting auth user:', authError);
    throw new InviteUserError(errorInfo.message, errorInfo.code, errorInfo.status);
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
    status: 'PENDING_INVITATION',
    full_name: email.split('@')[0],
    division_id: division_id || null
  }).select().single();

  if (error) {
    console.error('Error creating profile:', error);
    await supabase.auth.admin.deleteUser(userId);
    throw new Error('Failed to create user profile.');
  }

  await notifyUserOnInvitation(email, 'System', role);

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

export const sendPasswordResetEmail = async (email: string): Promise<void> => {
  const redirectTo = `${process.env.NEXT_PUBLIC_APP_URL || ''}/auth/reset-password`;

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo,
  });

  if (error) {
    console.error('Error sending password reset email:', error);
    throw new Error('Failed to send password reset email.');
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

export const getUsersWithPagination = async (
  searchTerm?: string,
  filters?: { role?: UserRole; status?: UserStatus; division_id?: string },
  sortBy: string = 'created_at',
  sortOrder: 'asc' | 'desc' = 'desc',
  limit: number = 10,
  offset: number = 0
): Promise<{ data: User[]; count: number | null }> => {
  let query = supabase.from('profiles').select(PROFILE_SELECT, { count: 'exact' }).range(offset, offset + limit - 1);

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

  const dbSortBy = sortBy === 'name' ? 'full_name' : sortBy;
  query = query.order(dbSortBy, { ascending: sortOrder === 'asc' });

  const { data, error, count } = await query;

  if (error) {
    console.error('Error fetching users with pagination:', error);
    throw new Error('Failed to fetch users.');
  }

  return { data: data as User[], count };
};