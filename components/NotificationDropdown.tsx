'use client';

import { useEffect, useState, useRef } from 'react';
import { fetchNotifications, markAllAsRead } from '@/lib/services/notificationClientService';
import { NotificationList } from './NotificationList';
import { EmptyState } from './common/EmptyState';
import { LoadingState } from './common/LoadingState';
import { Button } from './ui/Button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from './ui/Sheet';
import type { Notification } from '@/lib/services/notificationClientService';

interface NotificationDropdownProps {
  userId: string | null;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onMarkAllRead?: () => void;
}

export const NotificationDropdown = ({
  userId,
  isOpen,
  onOpenChange,
  onMarkAllRead,
}: NotificationDropdownProps) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const fetchDoneRef = useRef(false);

  useEffect(() => {
    if (!isOpen || !userId || fetchDoneRef.current) return;
    fetchDoneRef.current = true;

    const fetchNotificationsData = async () => {
      setIsLoading(true);
      try {
        const { notifications: data } = await fetchNotifications({ limit: 50 });
        setNotifications(data);
        await markAllAsRead();
        onMarkAllRead?.();
      } catch (error) {
        console.error('Failed to fetch notifications:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchNotificationsData();
  }, [isOpen, userId, onMarkAllRead]);

  useEffect(() => {
    if (!isOpen) {
      fetchDoneRef.current = false;
    }
  }, [isOpen]);

  const handleMarkAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
  };

  const handleDelete = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  if (!isOpen || !userId) return null;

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
                onClick={async () => {
                  await markAllAsRead();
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
            <EmptyState title="No notifications" />
          ) : (
            <NotificationList
              notifications={notifications}
              onMarkAsRead={handleMarkAsRead}
              onDelete={handleDelete}
            />
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};
