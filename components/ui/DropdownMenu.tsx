'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

interface DropdownMenuProps {
  trigger: React.ReactNode;
  children: React.ReactNode;
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  contentClassName?: string;
}

const DropdownMenu: React.FC<DropdownMenuProps> = ({
  trigger,
  children,
  align = 'end',
  sideOffset = 8,
  open,
  onOpenChange,
  contentClassName,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const controlled = open !== undefined;
  const isOpen = controlled ? open! : internalOpen;
  const triggerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);

  const toggle = useCallback((next: boolean) => {
    if (controlled) onOpenChange?.(next);
    else setInternalOpen(next);
  }, [controlled, onOpenChange]);

  useEffect(() => {
    if (!isOpen) {
      requestAnimationFrame(() => setPosition(null));
      return;
    }
    const node = triggerRef.current;
    if (!node) return;

    const rect = node.getBoundingClientRect();
    const offset = sideOffset;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const margin = 8;
    const contentWidth = contentRef.current?.offsetWidth || Math.max(node.offsetWidth, 120);
    const contentHeight = contentRef.current?.offsetHeight || 0;

    const desiredTop = rect.bottom + offset;
    const overflowsBottom = desiredTop + contentHeight > viewportHeight - margin;
    const top = overflowsBottom
      ? Math.max(margin, rect.top - contentHeight - offset)
      : desiredTop;

    let left: number;
    if (align === 'start') {
      left = rect.left;
    } else if (align === 'center') {
      left = rect.left + rect.width / 2 - contentWidth / 2;
    } else {
      left = rect.right - contentWidth;
    }

    if (left + contentWidth > viewportWidth - margin) {
      left = viewportWidth - contentWidth - margin;
    }
    if (left < margin) {
      left = margin;
    }

    const topWithScroll = top + window.scrollY;
    const leftWithScroll = left + window.scrollX;

    requestAnimationFrame(() => {
      setPosition({ top: topWithScroll, left: leftWithScroll });
    });
  }, [isOpen, sideOffset, align]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') toggle(false);
    };
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target)) return;
      if (contentRef.current?.contains(target)) return;
      toggle(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [isOpen, toggle]);

  const content = isOpen ? (
    <div
      ref={contentRef}
      className={cn(
        'fixed z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md',
        contentClassName,
      )}
      style={position ? { top: position.top, left: position.left } : undefined}
      role="menu"
      aria-orientation="vertical"
    >
      <div className="py-1">{children}</div>
    </div>
  ) : null;

  return (
    <>
      <div ref={triggerRef} onClick={() => toggle(!isOpen)} aria-haspopup="menu" aria-expanded={isOpen}>
        {trigger}
      </div>
      {typeof document !== 'undefined' && createPortal(content, document.body)}
    </>
  );
};

interface DropdownMenuItemProps {
  children: React.ReactNode;
  onClick?: () => void;
  icon?: React.ReactNode;
  destructive?: boolean;
  disabled?: boolean;
  className?: string;
}

const DropdownMenuItem = React.forwardRef<HTMLDivElement, DropdownMenuItemProps>(
  ({ children, onClick, icon, destructive, disabled, className }, ref) => {
    const handleKey = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!disabled) onClick?.();
      }
    };
    return (
      <div
        ref={ref}
        role="menuitem"
        tabIndex={disabled ? -1 : 0}
        onClick={disabled ? undefined : onClick}
        onKeyDown={handleKey}
        className={cn(
          'flex items-center gap-2 cursor-pointer px-2 py-1.5 text-sm outline-none',
          'hover:bg-accent hover:text-accent-foreground',
          'disabled:cursor-not-allowed disabled:opacity-50',
          destructive && 'text-destructive hover:bg-destructive/10',
          className,
        )}
      >
        {icon}
        {children}
      </div>
    );
  }
);
DropdownMenuItem.displayName = 'DropdownMenuItem';

const DropdownMenuLabel = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('px-2 py-1.5 text-xs font-semibold text-muted-foreground', className)}
      {...props}
    />
  ),
);
DropdownMenuLabel.displayName = 'DropdownMenuLabel';

const DropdownMenuSeparator = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('-mx-1 my-1 h-px bg-border', className)}
      {...props}
    />
  ),
);
DropdownMenuSeparator.displayName = 'DropdownMenuSeparator';

export {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
};

export default DropdownMenu;
