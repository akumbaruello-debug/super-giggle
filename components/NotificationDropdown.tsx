'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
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

  // Intentionally no auto mark-all-as-read on open — the user must
  // explicitly click "Mark all read" to avoid losing unread state.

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
        className="w-full sm:w-96 flex flex-col gap-0 border-l border-border-strong bg-popover text-foreground shadow-xl"
      >
        <SheetHeader className="border-b border-border-strong bg-[var(--surface-dialog-header)] px-5 py-4">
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

        <div className="flex-1 overflow-y-auto bg-popover px-3 py-3">
          {isLoading ? (
            <LoadingState />
          ) : notifications.length === 0 ? (
            <div>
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
        <div className="border-t border-border-strong px-4 py-3 text-center">
          <Button asChild variant="ghost" size="sm" className="w-full justify-center gap-1">
            <Link href="/dashboard/notifications" onClick={() => onOpenChange(false)}>
              View all notifications
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
};
