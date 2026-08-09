'use client';

import { useState } from 'react';
import { useUnreadNotificationCount } from '@/lib/hooks/useNotifications';
import { supabaseBrowserClient } from '@/lib/supabase/browser';
import { markAllAsRead } from '@/lib/services/notificationClientService';
import { Bell } from 'lucide-react';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import { NotificationDropdown } from './NotificationDropdown';

export const NotificationBell = () => {
  const { user: userId } = supabaseBrowserClient.auth;
  const { count: unreadCount } = useUnreadNotificationCount(userId?.id);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead();
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  };

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        className="relative"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <Badge
            variant="destructive"
            className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0"
          >
            {unreadCount}
          </Badge>
        )}
      </Button>
      <NotificationDropdown
        isOpen={isDropdownOpen}
        onOpenChange={setIsDropdownOpen}
        onMarkAllRead={handleMarkAllRead}
      />
    </div>
  );
};