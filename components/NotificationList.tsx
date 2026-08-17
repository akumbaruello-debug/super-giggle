'use client';

import { Notification } from '@/lib/services/notificationClientService';
import { EmptyState } from '@/components/ui/EmptyState';
import { NotificationItem } from './NotificationItem';

interface NotificationListProps {
  notifications: Notification[];
  onMarkAsRead?: (notificationId: string) => void;
  onDelete?: (notificationId: string) => void;
}

export const NotificationList = ({
  notifications,
  onMarkAsRead,
  onDelete,
}: NotificationListProps) => {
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
          onDelete={onDelete}
        />
      ))}
    </div>
  );
};
