import type { UserRole } from './shared';

export type AuthUser = {
  id: string;
  auth_id: string;
  role: UserRole;
  status?: string;
  email?: string;
  full_name?: string;
};

export type Permission =
  | 'user:read'
  | 'user:create'
  | 'user:update'
  | 'user:delete'
  | 'user:ban'
  | 'user:restore'
  | 'user:role:change'
  | 'user:division:change'
  | 'user:password:reset'
  | 'user:invite'
  | 'user:self:update'
  | 'ticket:read:any'
  | 'ticket:read:own'
  | 'ticket:create'
  | 'ticket:update:status'
  | 'ticket:admin-note'
  | 'admin:check'
  | 'upload:create'
  | 'upload:delete';

const ADMIN_PERMISSIONS: Permission[] = [
  'user:read',
  'user:create',
  'user:update',
  'user:delete',
  'user:ban',
  'user:restore',
  'user:role:change',
  'user:division:change',
  'user:password:reset',
  'user:invite',
  'ticket:read:any',
  'ticket:read:own',
  'ticket:update:status',
  'ticket:admin-note',
  'admin:check',
  'upload:create',
  'upload:delete',
];

const USER_PERMISSIONS: Permission[] = [
  'ticket:read:own',
  'ticket:create',
  'user:self:update',
  'upload:create',
  'upload:delete',
];

export const hasPermission = (user: AuthUser | null, permission: Permission): boolean => {
  if (!user) return false;
  if (user.status && user.status === 'BANNED') return false;
  if (user.role === 'ADMIN') return ADMIN_PERMISSIONS.includes(permission);
  return USER_PERMISSIONS.includes(permission);
};

export const hasAnyPermission = (user: AuthUser | null, permissions: Permission[]): boolean => {
  return permissions.some((p) => hasPermission(user, p));
};

export const hasAllPermissions = (user: AuthUser | null, permissions: Permission[]): boolean => {
  return permissions.every((p) => hasPermission(user, p));
};

export const canModifyUser = (actor: AuthUser, targetUserId: string): boolean => {
  if (actor.role !== 'ADMIN') {
    return actor.id === targetUserId;
  }
  return true;
};

export const canChangeOwnRole = (actor: AuthUser, targetUserId: string): boolean => {
  return actor.id === targetUserId;
};

export const canDeleteUser = async (
  actor: AuthUser,
  targetUserId: string
): Promise<{ allowed: boolean; reason?: string }> => {
  if (actor.role !== 'ADMIN') {
    return { allowed: false, reason: 'Only admins can delete users' };
  }
  if (actor.id === targetUserId) {
    return { allowed: false, reason: 'Cannot delete your own account' };
  }
  return { allowed: true };
};

export const canBanUser = (
  actor: AuthUser,
  targetUserId: string,
  targetRole?: UserRole
): { allowed: boolean; reason?: string } => {
  if (actor.role !== 'ADMIN') {
    return { allowed: false, reason: 'Only admins can ban users' };
  }
  if (actor.id === targetUserId) {
    return { allowed: false, reason: 'Cannot ban yourself' };
  }
  if (targetRole === 'ADMIN') {
    return { allowed: false, reason: 'Cannot ban another admin' };
  }
  return { allowed: true };
};

export const canChangeRole = (
  actor: AuthUser,
  targetUserId: string,
  targetCurrentRole?: UserRole
): { allowed: boolean; reason?: string } => {
  if (actor.role !== 'ADMIN') {
    return { allowed: false, reason: 'Only admins can change roles' };
  }
  if (actor.id === targetUserId) {
    return { allowed: false, reason: 'Cannot modify your own role' };
  }
  if (targetCurrentRole === 'ADMIN') {
    return { allowed: false, reason: 'Cannot demote another admin directly' };
  }
  return { allowed: true };
};

export const canResetPassword = (
  actor: AuthUser,
  _targetUserId: string
): { allowed: boolean; reason?: string } => {
  if (actor.role !== 'ADMIN') {
    return { allowed: false, reason: 'Only admins can reset passwords' };
  }
  return { allowed: true };
};

export const canAccessFile = (
  actor: AuthUser,
  fileOwnerId: string
): boolean => {
  if (actor.role === 'ADMIN') return true;
  return actor.id === fileOwnerId;
};

export const PERMISSION_MATRIX: Record<UserRole, Permission[]> = {
  ADMIN: ADMIN_PERMISSIONS,
  USER: USER_PERMISSIONS,
};