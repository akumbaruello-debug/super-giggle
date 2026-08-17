'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { supabaseBrowserClient } from '@/lib/supabase/browser';
import {
  fetchNotifications,
  markAllAsRead,
  markNotificationAsRead,
  deleteNotification as deleteNotificationService,
} from '@/lib/services/notificationClientService';
import type { NotificationWithProfile } from '@/lib/services/notificationClientService';

export function useUnreadNotificationCount(userId: string | null) {
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const isMountedRef = useRef(true);

  const refresh = useCallback(async () => {
    if (!userId) {
      if (isMountedRef.current) {
        setCount(0);
        setLoading(false);
      }
      return;
    }
    const { data: { session } } = await supabaseBrowserClient.auth.getSession();
    if (!session) {
      if (isMountedRef.current) {
        setCount(0);
        setLoading(false);
      }
      return;
    }
    try {
      const result = await fetchNotifications({ limit: 50, unreadOnly: true });
      if (isMountedRef.current) {
        setCount(result.notifications.length);
      }
    } catch (error) {
      console.error('Failed to fetch unread count:', error);
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, [userId]);

  useEffect(() => {
    isMountedRef.current = true;
    const timer = window.setTimeout(() => {
      void refresh();
    }, 0);
    return () => {
      window.clearTimeout(timer);
      isMountedRef.current = false;
    };
  }, [refresh]);

  return { count, loading, refresh };
}

export function useNotifications(userId: string | null) {
  const [notifications, setNotifications] = useState<NotificationWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const isMountedRef = useRef(true);

  const refetch = useCallback(async (): Promise<NotificationWithProfile[]> => {
    if (!userId) {
      if (isMountedRef.current) {
        setNotifications([]);
        setLoading(false);
      }
      return [];
    }
    const { data: { session } } = await supabaseBrowserClient.auth.getSession();
    if (!session) {
      if (isMountedRef.current) {
        setNotifications([]);
        setLoading(false);
      }
      return [];
    }
    try {
      const { notifications: data } = await fetchNotifications({ limit: 50 });
      if (isMountedRef.current) {
        setNotifications(data);
      }
      return data;
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
      return [];
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, [userId]);

  useEffect(() => {
    isMountedRef.current = true;
    const timer = window.setTimeout(() => {
      void refetch();
    }, 0);
    return () => {
      window.clearTimeout(timer);
      isMountedRef.current = false;
    };
  }, [refetch]);

  return { notifications, loading, refetch };
}

export function useNotificationActions() {
  const handleMarkAsRead = useCallback(async (notificationId: string) => {
    try {
      await markNotificationAsRead(notificationId);
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
      throw error;
    }
  }, []);

  const handleMarkAllAsRead = useCallback(async () => {
    try {
      await markAllAsRead();
    } catch (error) {
      console.error('Failed to mark all as read:', error);
      throw error;
    }
  }, []);

  const handleDelete = useCallback(async (notificationId: string) => {
    try {
      await deleteNotificationService(notificationId);
    } catch (error) {
      console.error('Failed to delete notification:', error);
      throw error;
    }
  }, []);

  return {
    markAsRead: handleMarkAsRead,
    markAllAsRead: handleMarkAllAsRead,
    deleteNotification: handleDelete,
  };
}
