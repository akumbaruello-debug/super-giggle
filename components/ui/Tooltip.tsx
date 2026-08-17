'use client';

import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

interface TooltipProviderProps {
  children: React.ReactNode;
}

const TooltipProvider: React.FC<TooltipProviderProps> = ({ children }) => {
  return <>{children}</>;
};

interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactElement;
  placement?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
  delayMs?: number;
}

const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  placement = 'top',
  className,
  delayMs = 400,
}) => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const showTimer = useRef<NodeJS.Timeout | null>(null);
  const hideTimer = useRef<NodeJS.Timeout | null>(null);
  const CONTENT_WIDTH = 200;

  const scheduleOpen = () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    showTimer.current = setTimeout(() => setOpen(true), delayMs);
  };
  const scheduleClose = () => {
    if (showTimer.current) clearTimeout(showTimer.current);
    hideTimer.current = setTimeout(() => setOpen(false), 150);
  };

  useEffect(() => {
    return () => {
      if (showTimer.current) clearTimeout(showTimer.current);
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      requestAnimationFrame(() => setPosition(null));
      return;
    }
    const node = triggerRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const offset = 8;
    const pos: { top: number; left: number } = { top: 0, left: 0 };
    switch (placement) {
      case 'top':
        pos.top = rect.top - offset + window.scrollY;
        pos.left = rect.left + rect.width / 2 - CONTENT_WIDTH / 2 + window.scrollX;
        break;
      case 'bottom':
        pos.top = rect.bottom + offset + window.scrollY;
        pos.left = rect.left + rect.width / 2 - CONTENT_WIDTH / 2 + window.scrollX;
        break;
      case 'left':
        pos.top = rect.top + rect.height / 2 + window.scrollY;
        pos.left = rect.left - CONTENT_WIDTH - offset + window.scrollX;
        break;
      case 'right':
        pos.top = rect.top + rect.height / 2 + window.scrollY;
        pos.left = rect.right + offset + window.scrollX;
        break;
    }
    requestAnimationFrame(() => setPosition(pos));
  }, [open, placement]);

  const tooltip = open && position ? (
    <div
      id="tooltip-content"
      role="tooltip"
      className={cn(
        'fixed z-50 overflow-hidden rounded-md bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md border',
        className,
      )}
      style={{ top: position.top, left: position.left, width: CONTENT_WIDTH }}
    >
      {content}
    </div>
  ) : null;

  return (
    <>
      <div
        ref={triggerRef}
        className="inline-block cursor-pointer"
        onMouseEnter={scheduleOpen}
        onMouseLeave={scheduleClose}
        onFocus={scheduleOpen}
        onBlur={scheduleClose}
        aria-describedby={open ? 'tooltip-content' : undefined}
      >
        {children}
      </div>
      {typeof document !== 'undefined' && createPortal(tooltip, document.body)}
    </>
  );
};

const TooltipTrigger = ({ children }: { children: React.ReactElement }) => children;

const TooltipContent = ({ children }: { children: React.ReactNode }) => <>{children}</>;

export { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent };
export default Tooltip;
