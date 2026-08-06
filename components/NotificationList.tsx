'use client';

import { useEffect, useState } from 'react';
import { fetchNotifications } from '@/lib/services/notificationClientService';
import type { Notification } from '@/lib/services/notificationClientService';
import { EmptyState } from './common/EmptyState';
import { LoadingState } from './common/LoadingState';
import { NotificationItem } from './NotificationItem';

interface NotificationListProps {
  onMarkAsRead?: (notificationId: string) => void;
}

export const NotificationList = ({
  onMarkAsRead,
}: NotificationListProps) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { notifications } = await fetchNotifications({ limit: 50 });
        setNotifications(notifications);
      } catch (error) {
        console.error('Failed to fetch notifications:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  if (isLoading) {
    return <LoadingState />;
  }

  if (notifications.length === 0) {
    return <EmptyState title="No notifications yet" />;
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
