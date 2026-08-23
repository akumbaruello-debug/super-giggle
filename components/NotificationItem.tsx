'use client';

import { formatDistanceToNow } from 'date-fns';
import { markNotificationAsRead, deleteNotification as deleteNotif } from '@/lib/services/notificationClientService';
import type { Notification } from '@/lib/services/notificationClientService';
import { cn } from '@/lib/utils';
import { Check, Trash2 } from 'lucide-react';

interface NotificationItemProps {
  notification: Notification;
  onMarkAsRead?: (notificationId: string) => void;
  onDelete?: (notificationId: string) => void;
}

const typeTagMap: Record<string, string> = {
  TICKET_CREATED: 'tag ticket-created',
  STATUS_UPDATED: 'tag status-updated',
};

export const NotificationItem = ({
  notification,
  onMarkAsRead,
  onDelete,
}: NotificationItemProps) => {
  const handleMarkAsRead = async () => {
    if (!notification.is_read) {
      try {
        await markNotificationAsRead(notification.id);
        onMarkAsRead?.(notification.id);
      } catch (error) {
        console.error('Failed to mark notification as read:', error);
      }
    }
  };

  const handleDelete = async () => {
    try {
      await deleteNotif(notification.id);
      onDelete?.(notification.id);
    } catch (error) {
      console.error('Failed to delete:', error);
    }
  };

  return (
    <div
      className={cn(
        'notification-card',
        notification.is_read ? 'read' : 'unread',
      )}
    >
      <div className="flex-1 min-w-0">
        <div className="notification-meta">
          <span className={cn('type-tag', typeTagMap[notification.type] || 'tag outline')}>
            {notification.type.replace('_', ' ')}
          </span>
          <span className="time">
            {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
          </span>
        </div>
        <h4>{notification.title}</h4>
        <p>{notification.message}</p>
      </div>
      {!notification.is_read && (
        <button
          type="button"
          onClick={handleMarkAsRead}
          aria-label="Mark as read"
          className="icon-btn"
        >
          <Check className="h-4 w-4" />
        </button>
      )}
      <button
        type="button"
        onClick={handleDelete}
        aria-label="Delete"
        className="icon-btn text-muted-foreground hover:text-destructive"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
};
