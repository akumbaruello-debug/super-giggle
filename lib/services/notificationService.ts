import { createClient } from '@supabase/supabase-js';
import { supabaseServerClient } from '../supabase/server';

import { TicketStatus, Ticket } from './ticketService';

export type NotificationType = 'STATUS_UPDATED' | 'TICKET_CREATED';

export type Notification = {
  id: string;
  user_id: string;
  ticket_id: string | null;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  metadata: Record<string, unknown>;
};

type CreateNotificationDTO = Omit<Notification, 'id' | 'created_at'> & {
  metadata?: Record<string, unknown>;
};

const supabase = supabaseServerClient;

export const createNotification = async (notification: CreateNotificationDTO): Promise<Notification | null> => {
  const { data, error } = await supabase.from('notifications').insert(notification).select().single();
  if (error) {
    console.error('Error creating notification:', error);
    throw new Error('Failed to create notification.');
  }
  return data;
};

export const getUserNotifications = async (userId: string): Promise<Notification[]> => {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) {
    console.error('Error fetching user notifications:', error);
    throw new Error('Failed to fetch notifications.');
  }
  return data as Notification[];
};

export const getUnreadNotificationCount = async (userId: string): Promise<number> => {
  const { count, error } = await supabase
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
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId);
  if (error) {
    console.error('Error marking notification as read:', error);
    throw new Error('Failed to mark notification as read.');
  }
};

export const markAllNotificationsAsRead = async (userId: string): Promise<void> => {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId);
  if (error) {
    console.error('Error marking all notifications as read:', error);
    throw new Error('Failed to mark all notifications as read.');
  }
};

export const deleteNotification = async (notificationId: string): Promise<void> => {
  const { error } = await supabase.from('notifications').delete().eq('id', notificationId);
  if (error) {
    console.error('Error deleting notification:', error);
    throw new Error('Failed to delete notification.');
  }
};

export const notifyAdminOnTicketCreation = async (ticket: Ticket): Promise<void> => {
  const { data: adminProfiles, error: profilesError } = await supabase
    .from('profiles')
    .select('id')
    .eq('role', 'ADMIN');
  
  if (profilesError) {
    console.error('Error fetching admin profiles:', profilesError);
    throw new Error('Failed to fetch admin profiles for notification.');
  }

  if (adminProfiles && adminProfiles.length > 0) {
    const notificationPromises = adminProfiles.map((admin: { id: string }) =>
      createNotification({
        user_id: admin.id,
        ticket_id: ticket.id,
        type: 'TICKET_CREATED',
        title: 'New Ticket Created',
        message: `A new ticket "${ticket.title}" has been created.`,
        is_read: false,
        metadata: {
          ticket_id: ticket.id,
          ticket_title: ticket.title,
          ticket_status: ticket.status,
        },
      })
    );

    await Promise.all(notificationPromises);
  }
};

export const notifyTicketOwnerOnStatusUpdate = async (ticket: Ticket, previousStatus: TicketStatus): Promise<void> => {
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, full_name, email')
    .eq('id', ticket.creator_id)
    .single();
  
  if (profileError) {
    console.error('Error fetching ticket creator profile:', profileError);
    throw new Error('Failed to fetch ticket creator profile for notification.');
  }

  await createNotification({
    user_id: ticket.creator_id,
    ticket_id: ticket.id,
    type: 'STATUS_UPDATED',
    title: 'Ticket Status Updated',
    message: `Your ticket "${ticket.title}" status has been updated from ${previousStatus} to ${ticket.status}.`,
    is_read: false,
    metadata: {
      ticket_id: ticket.id,
      ticket_title: ticket.title,
      previous_status: previousStatus,
      new_status: ticket.status,
    },
  });
};
