import { supabase } from '@/lib/supabase/server';

export type AuditAction =
  | 'USER_CREATED'
  | 'USER_UPDATED'
  | 'USER_DELETED'
  | 'USER_ROLE_CHANGED'
  | 'USER_DIVISION_CHANGED'
  | 'USER_STATUS_CHANGED'
  | 'USER_BANNED'
  | 'USER_UNBANNED'
  | 'USER_ACTIVATED'
  | 'USER_DEACTIVATED'
  | 'USER_INVITED'
  | 'USER_PASSWORD_RESET'
  | 'USER_RESTORED'
  | 'USER_SOFT_DELETED'
  | 'USER_LOGGED_IN'
  | 'USER_LOGGED_OUT'
  | 'DIVISION_CREATED'
  | 'DIVISION_UPDATED'
  | 'DIVISION_DELETED'
  | 'REPORT_EXPORTED';

export type AuditLogEntry = {
  id: string;
  action: AuditAction;
  actor_id: string | null;
  target_user_id: string | null;
  ip_address: string | null;
  user_agent: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
};

export type AuditLogParams = {
  action: AuditAction;
  targetUserId: string;
  metadata?: Record<string, unknown>;
};

export type AuditLogWithActorParams = {
  action: AuditAction;
  actorId: string | null;
  targetUserId: string | null;
  metadata?: Record<string, unknown>;
};

export const safeCreateAuditLog = async (params: AuditLogParams): Promise<void> => {
  try {
    await createAuditLog(params);
  } catch (auditError) {
    const message = auditError instanceof Error ? auditError.message : 'Unknown audit error';
    console.error('Audit log error:', message);
  }
};

export const safeCreateAuditLogWithActor = async (params: AuditLogWithActorParams): Promise<void> => {
  try {
    await createAuditLogWithActor(params);
  } catch (auditError) {
    const message = auditError instanceof Error ? auditError.message : 'Unknown audit error';
    console.error('Audit log error:', message);
  }
};

export const createAuditLog = async (params: AuditLogParams): Promise<void> => {
  const { error } = await supabase.from('audit_logs').insert({
    action: params.action,
    target_user_id: params.targetUserId,
    metadata: params.metadata || null
  });

  if (error) {
    console.error('Error creating audit log:', error);
  }
};

export const createAuditLogWithActor = async (params: AuditLogWithActorParams): Promise<void> => {
  const { error } = await supabase.from('audit_logs').insert({
    action: params.action,
    actor_id: params.actorId || null,
    target_user_id: params.targetUserId,
    metadata: params.metadata || null
  });

  if (error) {
    console.error('Error creating audit log with actor:', error);
  }
};

export const AuditLogService = {
  logUserCreated: async (userId: string, createdBy?: string) => {
    await createAuditLogWithActor({
      action: 'USER_CREATED',
      actorId: createdBy || null,
      targetUserId: userId,
      metadata: {}
    });
  },

  logUserUpdated: async (userId: string, changes: Record<string, unknown>, updatedBy?: string) => {
    await createAuditLogWithActor({
      action: 'USER_UPDATED',
      actorId: updatedBy || null,
      targetUserId: userId,
      metadata: { changes }
    });
  },

  logUserDeleted: async (userId: string, deletedBy?: string) => {
    await createAuditLogWithActor({
      action: 'USER_DELETED',
      actorId: deletedBy || null,
      targetUserId: userId,
      metadata: {}
    });
  },

  logUserRoleChanged: async (userId: string, oldRole: string, newRole: string, changedBy?: string) => {
    await createAuditLogWithActor({
      action: 'USER_ROLE_CHANGED',
      actorId: changedBy || null,
      targetUserId: userId,
      metadata: { oldRole, newRole }
    });
  },

  logUserDivisionChanged: async (userId: string, oldDivisionId: string | null, newDivisionId: string | null, changedBy?: string) => {
    await createAuditLogWithActor({
      action: 'USER_DIVISION_CHANGED',
      actorId: changedBy || null,
      targetUserId: userId,
      metadata: { oldDivisionId, newDivisionId }
    });
  },

  logUserStatusChanged: async (userId: string, oldStatus: string, newStatus: string, changedBy?: string) => {
    await createAuditLogWithActor({
      action: 'USER_STATUS_CHANGED',
      actorId: changedBy || null,
      targetUserId: userId,
      metadata: { oldStatus, newStatus }
    });
  },

  logUserBanned: async (userId: string, banBy?: string) => {
    await createAuditLogWithActor({
      action: 'USER_BANNED',
      actorId: banBy || null,
      targetUserId: userId,
      metadata: {}
    });
  },

  logUserUnbanned: async (userId: string, unbannedBy?: string) => {
    await createAuditLogWithActor({
      action: 'USER_UNBANNED',
      actorId: unbannedBy || null,
      targetUserId: userId,
      metadata: {}
    });
  },

  logUserActivated: async (userId: string, activatedBy?: string) => {
    await createAuditLogWithActor({
      action: 'USER_ACTIVATED',
      actorId: activatedBy || null,
      targetUserId: userId,
      metadata: {}
    });
  },

  logUserDeactivated: async (userId: string, deactivatedBy?: string) => {
    await createAuditLogWithActor({
      action: 'USER_DEACTIVATED',
      actorId: deactivatedBy || null,
      targetUserId: userId,
      metadata: {}
    });
  },

  logUserInvited: async (userId: string, role: string, invitedBy?: string) => {
    await createAuditLogWithActor({
      action: 'USER_INVITED',
      actorId: invitedBy || null,
      targetUserId: userId,
      metadata: { role }
    });
  },

  logUserPasswordReset: async (userId: string, resetBy?: string) => {
    await createAuditLogWithActor({
      action: 'USER_PASSWORD_RESET',
      actorId: resetBy || null,
      targetUserId: userId,
      metadata: {}
    });
  },

  logUserRestored: async (userId: string, restoredBy?: string) => {
    await createAuditLogWithActor({
      action: 'USER_RESTORED',
      actorId: restoredBy || null,
      targetUserId: userId,
      metadata: {}
    });
  },

  logUserSoftDeleted: async (userId: string, deletedBy?: string) => {
    await createAuditLogWithActor({
      action: 'USER_SOFT_DELETED',
      actorId: deletedBy || null,
      targetUserId: userId,
      metadata: {}
    });
  },

  logUserLoggedIn: async (userId: string, ipAddress?: string, userAgent?: string) => {
    await createAuditLog({
      action: 'USER_LOGGED_IN',
      targetUserId: userId,
      metadata: { ipAddress, userAgent }
    });
  },

  logUserLoggedOut: async (userId: string, ipAddress?: string, userAgent?: string) => {
    await createAuditLog({
      action: 'USER_LOGGED_OUT',
      targetUserId: userId,
      metadata: { ipAddress, userAgent }
    });
  },

  logDivisionCreated: async (divisionId: string, divisionName: string, createdBy?: string) => {
    await createAuditLogWithActor({
      action: 'DIVISION_CREATED',
      actorId: createdBy || null,
      targetUserId: null,
      metadata: { divisionId, divisionName }
    });
  },

  logDivisionUpdated: async (divisionId: string, changes: Record<string, unknown>, updatedBy?: string) => {
    await createAuditLogWithActor({
      action: 'DIVISION_UPDATED',
      actorId: updatedBy || null,
      targetUserId: null,
      metadata: { divisionId, changes }
    });
  },

  logDivisionDeleted: async (divisionId: string, divisionName: string, deletedBy?: string) => {
    await createAuditLogWithActor({
      action: 'DIVISION_DELETED',
      actorId: deletedBy || null,
      targetUserId: null,
      metadata: { divisionId, divisionName }
    });
  },

  logReportExported: async (exportedBy: string | undefined, metadata: Record<string, unknown>) => {
    await createAuditLogWithActor({
      action: 'REPORT_EXPORTED',
      actorId: exportedBy || null,
      targetUserId: null,
      metadata
    });
  },

  fetchLogs: async (
    filters?: {
      action?: AuditAction;
      actorId?: string;
      targetUserId?: string;
      limit?: number;
      offset?: number;
    }
  ): Promise<AuditLogEntry[]> => {
    let query = supabase.from('audit_logs').select('*');

    if (filters?.action) {
      query = query.eq('action', filters.action);
    }
    if (filters?.actorId) {
      query = query.eq('actor_id', filters.actorId);
    }
    if (filters?.targetUserId) {
      query = query.eq('target_user_id', filters.targetUserId);
    }

    const limit = filters?.limit || 100;
    const offset = filters?.offset || 0;

    const { data, error } = await query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      console.error('Error fetching audit logs:', error);
      throw new Error('Failed to fetch audit logs.');
    }

    return data as AuditLogEntry[];
  }
};