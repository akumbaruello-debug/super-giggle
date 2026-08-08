import { supabaseServerClient } from '@/lib/supabase/server';
import { supabaseBrowserClient } from '@/lib/supabase/browser';
import { TicketStatus, Ticket } from './ticketService';
import type { UserRole } from './userService';
import { getAdminProfiles } from '@/lib/repositories/profileRepository';

const supabaseServer = supabaseServerClient;
const supabaseBrowser = supabaseBrowserClient;

export const NOTIFICATION_TYPES = [
  'TICKET_CREATED',
  'TICKET_ASSIGNED',
  'STATUS_UPDATED',
  'COMMENT_ADDED',
  'TICKET_COMPLETED',
  'INVITATION_SENT',
  'USER_INVITED',
  'USER_BANNED',
  'USER_RESTORED',
  'PASSWORD_RESET',
] as const;

export type NotificationType = typeof NOTIFICATION_TYPES[number];

export type Notification = {
  id: string;
  user_id: string;
  ticket_id?: string;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  metadata?: Record<string, unknown>;
  created_at: string;
};

export type CreateNotificationDTO = {
  user_id: string;
  ticket_id?: string;
  type: NotificationType;
  title: string;
  message: string;
  is_read?: boolean;
  metadata?: Record<string, unknown>;
};

export type NotificationWithProfile = Notification & {
  profile?: {
    full_name?: string;
    email?: string;
    role?: UserRole;
  };
};

export const createNotification = async (
  notification: CreateNotificationDTO
): Promise<Notification | null> => {
  if (!notification.user_id) {
    throw new Error('Failed to create notification: user_id is required');
  }
  const { data, error } = await supabaseServer
    .from('notifications')
    .insert(notification)
    .select()
    .single();

  if (error) {
    console.error('Error creating notification:', error);
    throw new Error('Failed to create notification.');
  }
  return data;
};

export const getUnreadCount = async (userId: string): Promise<number> => {
  return getUnreadNotificationCount(userId);
};

export const markAsRead = async (notificationId: string): Promise<void> => {
  return markNotificationAsRead(notificationId);
};

export const markAllAsRead = async (userId: string): Promise<void> => {
  return markAllNotificationsAsRead(userId);
};

export const createNotificationIfNotExists = async (
  userId: string,
  ticketId: string | undefined,
  type: NotificationType,
  title: string,
  message: string,
  metadata?: Record<string, unknown>
): Promise<Notification | null> => {
  if (!userId) {
    throw new Error('Failed to create notification: user_id is required');
  }
  const { data: existing, error: checkError } = await supabaseServer
    .from('notifications')
    .select('id')
    .eq('user_id', userId)
    .eq('ticket_id', ticketId)
    .eq('type', type)
    .gte('created_at', new Date(Date.now() - 5 * 60000).toISOString())
    .limit(1);

  if (checkError) {
    console.error('Error checking duplicate notification:', checkError);
  }

  if (existing && existing.length > 0) {
    return null;
  }

  return createNotification({
    user_id: userId,
    ticket_id: ticketId,
    type,
    title,
    message,
    is_read: false,
    metadata,
  });
};

export const getUserNotifications = async (
  userId: string,
  options?: { limit?: number; offset?: number; unreadOnly?: boolean }
): Promise<NotificationWithProfile[]> => {
  let query = supabaseServer
    .from('notifications')
    .select(`
      *,
      profiles(full_name, email, role)
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (options?.unreadOnly) {
    query = query.eq('is_read', false);
  }

  if (options?.limit) {
    query = query.range(0, options.limit - 1);
  } else if (options?.offset !== undefined && options?.limit) {
    query = query.range(options.offset, options.offset + options.limit - 1);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching user notifications:', error);
    throw new Error('Failed to fetch notifications.');
  }

  return data as NotificationWithProfile[];
};

export const getUnreadNotificationCount = async (userId: string): Promise<number> => {
  const { count, error } = await supabaseServer
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_read', false);

  if (error) {
    console.error('Error fetching unread notification count:', error);
    throw new Error('Failed to fetch unread notification count.');
  }

  return count || 0;
};

export const markNotificationAsRead = async (notificationId: string): Promise<void> => {
  const { error } = await supabaseServer
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId);

  if (error) {
    console.error('Error marking notification as read:', error);
    throw new Error('Failed to mark notification as read.');
  }
};

export const markAllNotificationsAsRead = async (userId: string): Promise<void> => {
  const { error } = await supabaseServer
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId);

  if (error) {
    console.error('Error marking all notifications as read:', error);
    throw new Error('Failed to mark all notifications as read.');
  }
};

export const deleteNotification = async (notificationId: string): Promise<void> => {
  const { error } = await supabaseServer
    .from('notifications')
    .delete()
    .eq('id', notificationId);

  if (error) {
    console.error('Error deleting notification:', error);
    throw new Error('Failed to delete notification.');
  }
};

export const deleteAllNotifications = async (userId: string): Promise<void> => {
  const { error } = await supabaseServer
    .from('notifications')
    .delete()
    .eq('user_id', userId);

  if (error) {
    console.error('Error deleting all notifications:', error);
    throw new Error('Failed to delete all notifications.');
  }
};

export const deleteOldNotifications = async (days: number = 30): Promise<void> => {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);

  const { error } = await supabaseServer
    .from('notifications')
    .delete()
    .lt('created_at', cutoffDate.toISOString());

  if (error) {
    console.error('Error deleting old notifications:', error);
    throw new Error('Failed to delete old notifications.');
  }
};

export const notifyAdminOnTicketCreation = async (ticket: Ticket): Promise<void> => {
  const adminProfiles = await getAdminProfiles();

  if (adminProfiles.length > 0) {
    const notificationPromises = adminProfiles.map((admin) =>
      createNotificationIfNotExists(
        admin.id,
        ticket.id,
        'TICKET_CREATED',
        'New Ticket Created',
        `A new ticket "${ticket.title}" has been created by ${ticket.creator_name || 'Unknown'}.`,
        {
          ticket_id: ticket.id,
          ticket_title: ticket.title,
          ticket_status: ticket.status,
          ticket_priority: ticket.priority,
          creator_id: ticket.creator_id,
          creator_name: ticket.creator_name,
        }
      )
    );
    await Promise.all(notificationPromises);
  }
};

export const notifyTicketOwnerOnStatusUpdate = async (
  ticket: Ticket,
  previousStatus: TicketStatus
): Promise<void> => {
  await createNotificationIfNotExists(
    ticket.creator_id,
    ticket.id,
    'STATUS_UPDATED',
    'Ticket Status Updated',
    `Your ticket "${ticket.title}" status has been updated from ${previousStatus} to ${ticket.status}.`,
    {
      ticket_id: ticket.id,
      ticket_title: ticket.title,
      previous_status: previousStatus,
      new_status: ticket.status,
    }
  );
};

export const notifyUserOnTicketAssignment = async (
  ticket: Ticket,
  assigneeId: string
): Promise<void> => {
  const { data: assigneeProfile, error: assigneeError } = await supabaseServer
    .from('profiles')
    .select('id, email, full_name')
    .eq('id', assigneeId)
    .single();

  if (assigneeError || !assigneeProfile) {
    console.error('Error fetching assignee profile:', assigneeError);
    throw new Error('Failed to fetch assignee profile.');
  }

  await createNotificationIfNotExists(
    assigneeId,
    ticket.id,
    'TICKET_ASSIGNED',
    'Ticket Assigned to You',
    `You have been assigned to ticket "${ticket.title}".`,
    {
      ticket_id: ticket.id,
      ticket_title: ticket.title,
      ticket_status: ticket.status,
      ticket_priority: ticket.priority,
      assigned_by: ticket.creator_id,
    }
  );
};

export const notifyUserOnInvitation = async (
  invitedUserEmail: string,
  inviterName: string,
  role: UserRole
): Promise<void> => {
  const { data: invitedUser, error } = await supabaseServer
    .from('profiles')
    .select('id, email, full_name')
    .eq('email', invitedUserEmail)
    .single();

  if (error || !invitedUser) {
    console.error('Error fetching invited user profile:', error);
    throw new Error('Failed to fetch invited user profile.');
  }

  await createNotificationIfNotExists(
    invitedUser.id,
    undefined,
    'USER_INVITED',
    'You Have Been Invited',
    `${inviterName} has invited you to join as a ${role}.`,
    {
      invited_user_id: invitedUser.id,
      invited_user_email: invitedUserEmail,
      inviter_name: inviterName,
      role,
    }
  );
};

export const notifyUserOnBan = async (
  bannedUserId: string,
  bannedUserEmail: string,
  bannedUserName: string,
  banningAdminId: string,
  banningAdminName: string,
  reason?: string
): Promise<void> => {
  await createNotificationIfNotExists(
    bannedUserId,
    undefined,
    'USER_BANNED',
    'Your Account Has Been Banned',
    `Your account has been banned by ${banningAdminName}. ${reason ? `Reason: ${reason}` : ''}`,
    {
      banned_user_id: bannedUserId,
      banned_user_email: bannedUserEmail,
      banned_user_name: bannedUserName,
      banning_admin_id: banningAdminId,
      banning_admin_name: banningAdminName,
      reason,
    }
  );
};

export const notifyUserOnRestore = async (
  restoredUserId: string,
  restoredUserName: string,
  restoringAdminId: string,
  restoringAdminName: string
): Promise<void> => {
  await createNotificationIfNotExists(
    restoredUserId,
    undefined,
    'USER_RESTORED',
    'Your Account Has Been Restored',
    `Your account has been restored by ${restoringAdminName}.`,
    {
      restored_user_id: restoredUserId,
      restored_user_name: restoredUserName,
      restoring_admin_id: restoringAdminId,
      restoring_admin_name: restoringAdminName,
    }
  );
};

export const notifyUserOnPasswordReset = async (
  userId: string,
  userName: string,
  adminId: string,
  adminName: string
): Promise<void> => {
  await createNotificationIfNotExists(
    userId,
    undefined,
    'PASSWORD_RESET',
    'Your Password Has Been Reset',
    `Your password has been reset by ${adminName}.`,
    {
      user_id: userId,
      user_name: userName,
      admin_id: adminId,
      admin_name: adminName,
    }
  );
};

export type NotificationRealtimePayload = {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  new: Record<string, unknown>;
  old: Record<string, unknown>;
};

export const subscribeToNotifications = (
  userId: string,
  callback: (error: Error | null, payload?: NotificationRealtimePayload) => void
): (() => void) => {
  const channel = supabaseBrowser
    .channel(`notifications:user:${userId}`)
    .on(
      'postgres_changes' as never,
      {
        event: '*',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      (payload: NotificationRealtimePayload) => callback(null, payload)
    )
    .subscribe();

  return () => {
    supabaseBrowser.removeChannel(channel);
  };
};

export const subscribeToUnreadCount = (
  userId: string,
  callback: (count: number) => void
): (() => void) => {
  const channel = supabaseBrowser
    .channel(`notifications_count:user:${userId}`)
    .on(
      'postgres_changes' as never,
      {
        event: '*',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      async () => {
        try {
          const newCount = await getUnreadNotificationCount(userId);
          callback(newCount);
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Unknown error';
          console.error('Failed to recompute unread count:', message);
        }
      }
    )
    .subscribe();

  return () => {
    supabaseBrowser.removeChannel(channel);
  };
};