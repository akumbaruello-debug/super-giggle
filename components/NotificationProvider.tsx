'use client';

import { useEffect, useState } from 'react';
import { supabaseBrowserClient } from '@/lib/supabase/browser';
import { NotificationBell } from './NotificationBell';

interface NotificationProviderProps {
  children: React.ReactNode;
}

export const NotificationProvider = ({ children }: NotificationProviderProps) => {
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabaseBrowserClient.auth.getUser();
      setUserId(user?.id ?? null);
    };

    getUser();

    const { data: authListener } = supabaseBrowserClient.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user?.id ?? null);
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  if (!userId) {
    return <>{children}</>;
  }

  return (
    <>
      {children}
      <div className="fixed bottom-4 right-4 z-50">
        <NotificationBell userId={userId} />
      </div>
    </>
  );
};
