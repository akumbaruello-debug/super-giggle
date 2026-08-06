'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase/client';
import type { User } from '@/lib/services/userService';

type NotificationType = 'success' | 'error' | 'info' | 'warning';

export function useNotification() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('auth_id', user.id)
          .single();
        setUser(profile as User | null);
      }
      setLoading(false);
    };
    getUser();
  }, []);

  const addNotification = useCallback((title: string, message: string, type: NotificationType = 'info') => {
    if (typeof window === 'undefined') return;
    const event = new CustomEvent('app-notification', {
      detail: { title, message, type, id: crypto.randomUUID() }
    });
    window.dispatchEvent(event);
  }, []);

  return { user, loading, addNotification };
}
