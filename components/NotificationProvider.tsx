'use client';

import { useEffect, useState } from 'react';
import { supabaseBrowserClient } from '@/lib/supabase/browser';
import { NotificationBell } from './NotificationBell';
import { ToastContainer, Toast } from './Toast';
import { useNotifications } from '@/lib/hooks/useNotifications';
import type { NotificationWithProfile } from '@/lib/services/notificationClientService';

interface NotificationProviderProps {
  children: React.ReactNode;
}

export const NotificationProvider = ({ children }: NotificationProviderProps) => {
  const [authState, setAuthState] = useState<'loading' | 'authenticated' | 'unauthenticated'>('loading');
  const [userId, setUserId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [previousNotifications, setPreviousNotifications] = useState<Set<string>>(new Set());
  const { notifications } = useNotifications(authState === 'authenticated' ? userId : null);

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabaseBrowserClient.auth.getUser();
      if (user?.id) {
        setAuthState('authenticated');
        setUserId(user.id);
      } else {
        setAuthState('unauthenticated');
      }
    };

    void getUser();

    const { data: authListener } = supabaseBrowserClient.auth.onAuthStateChange((_event, session) => {
      if (session?.user?.id) {
        setAuthState('authenticated');
        setUserId(session.user.id);
      } else {
        setAuthState('unauthenticated');
        setUserId(null);
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (notifications.length === 0) return;

    notifications.forEach((notification) => {
      if (!previousNotifications.has(notification.id) && !notification.is_read) {
        const toast: Toast = {
          id: notification.id,
          title: notification.title,
          message: notification.message,
          type: 'info',
        };
        setToasts((prev) => [...prev, toast]);
        setPreviousNotifications((prev) => new Set(prev).add(notification.id));
      }
    });
  }, [notifications, previousNotifications]);

  const handleCloseToast = (id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  };

  useEffect(() => {
    const handler = (event: CustomEvent) => {
      const detail = event.detail;
      if (!detail?.id) return;
      setToasts((prev) => [...prev.filter((t) => t.id !== detail.id), {
        id: detail.id,
        title: detail.title,
        message: detail.message,
        type: detail.type || 'info',
      }]);
    };
    window.addEventListener('app-notification', handler as EventListener);
    return () => window.removeEventListener('app-notification', handler as EventListener);
  }, []);

  if (authState === 'loading') {
    return null;
  }
  if (authState === 'unauthenticated') {
    return <>{children}</>;
  }

  return (
    <>
      {children}
      <div className="fixed bottom-4 right-4 z-50">
        <NotificationBell userId={userId} />
      </div>
      <ToastContainer toasts={toasts} onClose={handleCloseToast} />
    </>
  );
};
