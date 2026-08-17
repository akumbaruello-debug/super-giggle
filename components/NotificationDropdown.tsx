'use client';

import { useEffect, useRef, useCallback } from 'react';
import { markAllAsRead } from '@/lib/services/notificationClientService';
import { useNotifications } from '@/lib/hooks/useNotifications';
import { NotificationList } from './NotificationList';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from './common/LoadingState';
import { Button } from './ui/Button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from './ui/Sheet';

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
  const effectiveUserId = isOpen ? userId : null;
  const { notifications, loading: isLoading, refetch } = useNotifications(effectiveUserId);
  const fetchDoneRef = useRef(false);
  const lastOpenUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (!isOpen || !userId) return;
    if (
      fetchDoneRef.current &&
      lastOpenUserIdRef.current === userId
    ) {
      return;
    }
    fetchDoneRef.current = true;
    lastOpenUserIdRef.current = userId;
    void refetch();
  }, [isOpen, userId, refetch]);

  useEffect(() => {
    if (!isOpen) {
      fetchDoneRef.current = false;
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !userId) return;
    if (notifications.length === 0) return;
    const hasUnread = notifications.some((n) => !n.is_read);
    if (!hasUnread) return;
    let cancelled = false;
    void (async () => {
      try {
        await markAllAsRead();
        if (!cancelled) {
          onMarkAllRead?.();
        }
      } catch (error) {
        console.error('Failed to mark all as read:', error);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen, userId, notifications, onMarkAllRead]);

  const handleMarkAsRead = useCallback((_id: string) => {
    void refetch();
  }, [refetch]);

  const handleDelete = useCallback((_id: string) => {
    void refetch();
  }, [refetch]);

  if (!isOpen || !userId) return null;

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <div className="hidden" />
      </SheetTrigger>
      <SheetContent
        side="right"
        className="w-full sm:w-96 flex flex-col gap-0 border-l border-border-strong bg-white text-foreground shadow-xl"
      >
        <SheetHeader className="border-b border-border-strong bg-blue-50/30 px-5 py-4">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-foreground">Notifications</SheetTitle>
            {notifications.some((n) => !n.is_read) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  await markAllAsRead();
                  onMarkAllRead?.();
                  void refetch();
                }}
              >
                Mark all read
              </Button>
            )}
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto bg-white px-3 py-3">
          {isLoading ? (
            <LoadingState />
          ) : notifications.length === 0 ? (
            <div className="bg-white">
              <EmptyState
                title="No notifications"
                description="You're all caught up. New updates from the IT team will appear here."
              />
            </div>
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
