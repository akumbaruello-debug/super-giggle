'use client';

import { useState } from 'react';
import { useUnreadNotificationCount } from '@/lib/hooks/useNotifications';
import { markAllAsRead } from '@/lib/services/notificationClientService';
import { Bell } from 'lucide-react';
import { NotificationDropdown } from './NotificationDropdown';

export const NotificationBell = ({ userId }: { userId: string | null }) => {
  const { count: unreadCount } = useUnreadNotificationCount(userId);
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
      <button
        className="bell icon-btn"
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="bell-badge">{unreadCount}</span>
        )}
      </button>
      <NotificationDropdown
        userId={userId}
        isOpen={isDropdownOpen}
        onOpenChange={setIsDropdownOpen}
        onMarkAllRead={handleMarkAllRead}
      />
    </div>
  );
};
