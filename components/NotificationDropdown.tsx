'use client';

import { useEffect, useState, useRef } from 'react';
import { getUserNotifications, markAllNotificationsAsRead } from '../lib/services/notificationService';
import { Notification } from '../lib/services/notificationService';
import { NotificationList } from './NotificationList';
import { NotificationItem } from './NotificationItem';
import { EmptyState } from './common/EmptyState';
import { LoadingState } from './common/LoadingState';
import { Button } from './ui/Button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from './ui/Sheet';

interface NotificationDropdownProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  userId: string;
  onMarkAllRead?: () => void;
}

export const NotificationDropdown = ({
  isOpen,
  onOpenChange,
  userId,
  onMarkAllRead,
}: NotificationDropdownProps) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const fetchNotifications = async () => {
        setIsLoading(true);
        try {
          const data = await getUserNotifications(userId);
          setNotifications(data);
          await markAllNotificationsAsRead(userId);
          onMarkAllRead?.();
        } catch (error) {
          console.error('Failed to fetch notifications:', error);
        } finally {
          setIsLoading(false);
        }
      };

      fetchNotifications();
    }
  }, [isOpen, userId, onMarkAllRead]);

  const handleMarkAsRead = (notificationId: string) => {
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === notificationId ? { ...n, is_read: true } : n
      )
    );
  };

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <div className="hidden" />
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:w-96">
        <SheetHeader className="border-b pb-4">
          <div className="flex items-center justify-between">
            <SheetTitle>Notifications</SheetTitle>
            {notifications.some((n) => !n.is_read) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  markAllNotificationsAsRead(userId);
                  onMarkAllRead?.();
                  setNotifications((prev) =>
                    prev.map((n) => ({ ...n, is_read: true }))
                  );
                }}
              >
                Mark all read
              </Button>
            )}
          </div>
        </SheetHeader>

        <div className="py-4">
          {isLoading ? (
            <LoadingState />
          ) : notifications.length === 0 ? (
            <EmptyState message="No notifications" />
          ) : (
            <NotificationList userId={userId} onMarkAsRead={handleMarkAsRead} />
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};
