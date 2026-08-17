'use client';

import { formatDistanceToNow } from 'date-fns';
import { markNotificationAsRead, deleteNotification as deleteNotif } from '@/lib/services/notificationClientService';
import type { Notification } from '@/lib/services/notificationClientService';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import { cn } from '@/lib/utils';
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
    TICKET_CREATED: 'bg-info-bg text-info-fg',
    STATUS_UPDATED: 'bg-warning-bg text-warning-fg',
  };

  return (
    <div
      className={cn(
        'flex items-start gap-3 p-3 rounded-lg border',
        notification.is_read
          ? 'border-border bg-white'
          : 'border-primary/25 bg-blue-50/30 shadow-sm'
      )}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <Badge
            variant="outline"
            className={cn('text-xs px-2 py-0.5', typeColors[notification.type] || 'bg-muted text-muted-foreground')}
          >
            {notification.type.replace('_', ' ')}
          </Badge>
          <span className="text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
          </span>
        </div>
        <h4 className="font-medium text-sm text-foreground">
          {notification.title}
        </h4>
        <p className="text-sm text-muted-foreground mt-1">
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
        className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
};
