'use client';

export type Notification = {
  id: string;
  user_id: string;
  ticket_id?: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  metadata?: Record<string, unknown>;
  created_at: string;
  profile?: {
    full_name?: string;
    email?: string;
    role?: string;
  };
};

export type NotificationWithProfile = Notification & {
  profile?: {
    full_name?: string;
    email?: string;
    role?: string;
  };
};

export const fetchNotifications = async (options?: {
  limit?: number;
  offset?: number;
  unreadOnly?: boolean;
}): Promise<{ notifications: NotificationWithProfile[] }> => {
  const params = new URLSearchParams();
  if (options?.limit) params.set('limit', options.limit.toString());
  if (options?.offset) params.set('offset', options.offset.toString());
  if (options?.unreadOnly) params.set('unreadOnly', 'true');

  const res = await fetch(`/api/notifications?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch notifications');
  return res.json();
};

export const markNotificationAsRead = async (notificationId: string): Promise<void> => {
  const res = await fetch(`/api/notifications/${notificationId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ is_read: true }),
  });
  if (!res.ok) throw new Error('Failed to mark notification as read');
};

export const updateNotification = async (notificationId: string, data: { is_read: boolean }): Promise<Notification> => {
  const res = await fetch(`/api/notifications/${notificationId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update notification');
  const result = await res.json();
  return result.notification;
};

export const deleteNotification = async (notificationId: string): Promise<void> => {
  const res = await fetch(`/api/notifications/${notificationId}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to delete notification');
};

export const getUnreadCount = async (): Promise<number> => {
  const res = await fetch('/api/notifications/unread-count');
  if (!res.ok) throw new Error('Failed to fetch unread count');
  const data = await res.json();
  return data.count ?? 0;
};

export const markAllAsRead = async (): Promise<void> => {
  const res = await fetch('/api/notifications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'markAllRead' }),
  });
  if (!res.ok) throw new Error('Failed to mark all notifications as read');
};

export const deleteAllNotifications = async (): Promise<void> => {
  const res = await fetch('/api/notifications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'deleteAll' }),
  });
  if (!res.ok) throw new Error('Failed to delete all notifications');
};