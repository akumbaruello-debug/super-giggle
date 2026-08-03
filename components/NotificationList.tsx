'use client';

import { useEffect, useState } from 'react';
import { getUserNotifications } from '../lib/services/notificationService';
import { Notification } from '../lib/services/notificationService';
import { EmptyState } from './common/EmptyState';
import { LoadingState } from './common/LoadingState';
import { NotificationItem } from './NotificationItem';

interface NotificationListProps {
  userId: string;
  onMarkAsRead?: (notificationId: string) => void;
}

export const NotificationList = ({
  userId,
  onMarkAsRead,
}: NotificationListProps) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const data = await getUserNotifications(userId);
        setNotifications(data);
      } catch (error) {
        console.error('Failed to fetch notifications:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchNotifications();
  }, [userId]);

  if (isLoading) {
    return <LoadingState />;
  }

  if (notifications.length === 0) {
    return <EmptyState message="No notifications yet" />;
  }

  return (
    <div className="space-y-2">
      {notifications.map((notification) => (
        <NotificationItem
          key={notification.id}
          notification={notification}
          onMarkAsRead={onMarkAsRead}
        />
      ))}
    </div>
  );
};
