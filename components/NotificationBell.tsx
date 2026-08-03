'use client';

import { useState, useEffect } from 'react';
import { Bell } from 'lucide-react';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import { NotificationDropdown } from './NotificationDropdown';
import { getUnreadNotificationCount } from '../lib/services/notificationService';
import { Notification } from '../lib/services/notificationService';

export const NotificationBell = ({ userId }: { userId: string }) => {
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  useEffect(() => {
    const fetchUnreadCount = async () => {
      try {
        const count = await getUnreadNotificationCount(userId);
        setUnreadCount(count);
      } catch (error) {
        console.error('Failed to fetch unread notification count:', error);
      }
    };

    fetchUnreadCount();
  }, [userId]);

  const handleMarkAllRead = async () => {
    setUnreadCount(0);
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
        userId={userId}
        onMarkAllRead={handleMarkAllRead}
      />
    </div>
  );
};
