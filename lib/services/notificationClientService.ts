'use client';

import { supabaseBrowserClient } from '@/lib/supabase/browser';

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

const buildAuthHeaders = async () => {
  const { data: { session } } = await supabaseBrowserClient.auth.getSession();
  if (!session?.access_token) {
    return undefined;
  }
  return {
    Authorization: `Bearer ${session.access_token}`,
  } as Record<string, string>;
};

export const fetchNotifications = async (options?: {
  limit?: number;
  offset?: number;
  unreadOnly?: boolean;
}): Promise<{ notifications: NotificationWithProfile[] }> => {
  const headers = await buildAuthHeaders();
  if (!headers) {
    return { notifications: [] };
  }

  const params = new URLSearchParams();
  if (options?.limit) params.set('limit', options.limit.toString());
  if (options?.offset) params.set('offset', options.offset.toString());
  if (options?.unreadOnly) params.set('unreadOnly', 'true');

  const res = await fetch(`/api/notifications?${params.toString()}`, {
    headers,
  });
  if (!res.ok) {
    if (res.status === 401) { console.error('Unexpected 401 for authenticated user'); throw new Error('Unauthorized'); }
    throw new Error(`Failed to fetch notifications (${res.status})`);
  }
  return res.json();
};

export const markNotificationAsRead = async (notificationId: string): Promise<void> => {
  const headers = await buildAuthHeaders();
  if (!headers) {
    return;
  }

  const res = await fetch(`/api/notifications/${notificationId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: JSON.stringify({ is_read: true }),
  });
  if (!res.ok) throw new Error('Failed to mark notification as read');
};

export const updateNotification = async (notificationId: string, data: { is_read: boolean }): Promise<Notification> => {
  const headers = await buildAuthHeaders();
  if (!headers) {
    throw new Error('Not authenticated');
  }

  const res = await fetch(`/api/notifications/${notificationId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update notification');
  const result = await res.json();
  return result.notification;
};

export const deleteNotification = async (notificationId: string): Promise<void> => {
  const headers = await buildAuthHeaders();
  if (!headers) {
    return;
  }

  const res = await fetch(`/api/notifications/${notificationId}`, {
    method: 'DELETE',
    headers,
  });
  if (!res.ok) throw new Error('Failed to delete notification');
};

export const getUnreadCount = async (): Promise<number> => {
  const headers = await buildAuthHeaders();
  if (!headers) {
    return 0;
  }

  const res = await fetch('/api/notifications/unread-count', {
    headers,
  });
  if (!res.ok) throw new Error('Failed to fetch unread count');
  const data = await res.json();
  return data.count ?? 0;
};

export const markAllAsRead = async (): Promise<void> => {
  const headers = await buildAuthHeaders();
  if (!headers) {
    return;
  }

  const res = await fetch('/api/notifications', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: JSON.stringify({ action: 'markAllRead' }),
  });
  if (!res.ok) throw new Error('Failed to mark all notifications as read');
};

export const deleteAllNotifications = async (): Promise<void> => {
  const headers = await buildAuthHeaders();
  if (!headers) {
    return;
  }

  const res = await fetch('/api/notifications', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: JSON.stringify({ action: 'deleteAll' }),
  });
  if (!res.ok) throw new Error('Failed to delete all notifications');
};
