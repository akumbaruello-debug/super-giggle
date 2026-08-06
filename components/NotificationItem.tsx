'use client';

import { formatDistanceToNow } from 'date-fns';
import { markNotificationAsRead, deleteNotification as deleteNotif } from '@/lib/services/notificationClientService';
import type { Notification } from '@/lib/services/notificationClientService';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import { Trash2 } from 'lucide-react';

interface NotificationItemProps {
  notification: Notification;
  onMarkAsRead?: (notificationId: string) => void;
  onDelete?: (notificationId: string) => void;
}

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
      console.error('Failed to delete notification:', error);
    }
  };

  const typeColors: Record<string, string> = {
    TICKET_CREATED: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
    STATUS_UPDATED: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
  };

  return (
    <div
      className={`flex items-start gap-3 p-3 rounded-lg ${
        notification.is_read ? 'bg-gray-50 dark:bg-gray-800/50' : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700'
      }`}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <Badge
            variant="outline"
            className={`text-xs px-2 py-0.5 ${typeColors[notification.type] || 'bg-gray-100 text-gray-800'}`}
          >
            {notification.type.replace('_', ' ')}
          </Badge>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
          </span>
        </div>
        <h4 className="font-medium text-sm text-gray-900 dark:text-gray-100">
          {notification.title}
        </h4>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          {notification.message}
        </p>
      </div>
      {!notification.is_read && (
        <Button
          variant="ghost"
          size="sm"
          onClick={handleMarkAsRead}
          className="h-8 w-8 p-0"
        >
          ✓
        </Button>
      )}
      <Button
        variant="ghost"
        size="sm"
        onClick={handleDelete}
        className="h-8 w-8 p-0 text-gray-400 hover:text-red-500"
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
};