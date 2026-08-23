'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Inbox, Filter, Pencil } from 'lucide-react';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/lib/utils';
import { formatDateShort, relativeTime } from '@/lib/ticketPresentation';
import { useLocale } from '@/lib/i18n/LocaleProvider';
import type {
  TicketPriority,
  TicketStatus,
} from '@/lib/ticketTypes';

type Ticket = {
  id: string;
  ticket_number: string;
  title: string;
  priority: string;
  status: string;
  created_at: string;
  updated_at: string;
  last_update_at?: string;
  last_update_message?: string;
  last_update_by?: string;
  last_update_by_email?: string;
  creator_name?: string;
  creator_email?: string;
  division_name?: string;
};

type AdminTicketTableProps = {
  tickets: Ticket[];
  onStatusChange?: (ticketId: string, status: string) => void;
  onViewDetails?: (ticketId: string) => void;
  hasFilters?: boolean;
  onClearFilters?: () => void;
  onProgressUpdate?: (ticketId: string, message: string, status: string) => Promise<void>;
};

const statusBadgeMap: Record<TicketStatus, 'open' | 'in_progress' | 'resolved' | 'closed'> = {
  OPEN: 'open',
  PROCESS: 'in_progress',
  DONE: 'resolved',
  REJECTED: 'closed',
};

const priorityBadgeMap: Record<TicketPriority, 'low' | 'medium' | 'high' | 'critical'> = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  URGENT: 'critical',
};

export const AdminTicketTable: React.FC<AdminTicketTableProps> = ({
  tickets,
  onStatusChange,
  onViewDetails,
  hasFilters,
  onClearFilters,
  onProgressUpdate,
}) => {
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [editMessage, setEditMessage] = useState('');
  const [editStatus, setEditStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const { t } = useLocale();

  const startEdit = (ticket: Ticket) => {
    if (!onProgressUpdate || saving) return;
    setEditingRowId(ticket.id);
    setEditMessage(ticket.last_update_message || '');
    setEditStatus(ticket.status);
    setSaveError(null);
  };

  const cancelEdit = () => {
    setEditingRowId(null);
    setEditMessage('');
    setEditStatus('');
    setSaveError(null);
  };

  const saveEdit = async (ticket: Ticket) => {
    if (!editMessage.trim()) {
      setSaveError(t('tickets.updateMessageEmpty'));
      return;
    }
    if (!onProgressUpdate) return;

    setSaving(true);
    setSaveError(null);
    try {
      // Parent persists via /progress-update, then re-fetches authoritative
      // ticket rows so trigger-maintained last_update_* fields are displayed.
      await onProgressUpdate(ticket.id, editMessage.trim(), editStatus);
      cancelEdit();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save update');
    } finally {
      setSaving(false);
    }
  };

  if (tickets.length === 0) {
    return (
      <EmptyState
        icon={hasFilters ? <Filter className="h-5 w-5" /> : <Inbox className="h-5 w-5" />}
        title={hasFilters ? t('tickets.noMatching') : t('tickets.noTicketsFound')}
        description={
          hasFilters
            ? t('tickets.noMatchingDesc')
            : t('tickets.noTicketsFoundDesc')
        }
        action={
          hasFilters && onClearFilters ? (
            <Button variant="outline" size="sm" onClick={onClearFilters}>
              {t('common.resetFilters')}
            </Button>
          ) : undefined
        }
        className="card px-6 py-14 sm:py-16"
      />
    );
  }

  return (
    <>
      {/* Desktop table */}
      <div className="hidden md:block">
        <div className="card">
          {/* All eight columns preserved; fixed widths are tuned so the table
              only scrolls below ~960px instead of ~1050px. Title stays fluid. */}
          <Table className="min-w-[880px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[110px]">{t('tickets.ticket')}</TableHead>
                <TableHead>{t('tickets.titleLabel')}</TableHead>
                <TableHead className="w-[150px]">{t('tickets.creator')}</TableHead>
                <TableHead className="w-[170px]">{t('tickets.lastUpdate')}</TableHead>
                <TableHead className="w-[105px]">{t('tickets.status')}</TableHead>
                <TableHead className="w-[95px]">{t('tickets.priority')}</TableHead>
                <TableHead className="w-[100px]">{t('tickets.updated')}</TableHead>
                <TableHead className="w-[150px] text-right">{t('common.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tickets.map((ticket) => {
                const isEditing = editingRowId === ticket.id;
                return (
                  <TableRow
                    key={ticket.id}
                    className={cn('group transition-colors', onViewDetails && 'cursor-pointer')}
                    onClick={() => onViewDetails?.(ticket.id)}
                  >
                    <TableCell className="py-4">
                      <span className="ticket-num">{ticket.ticket_number}</span>
                    </TableCell>
                    <TableCell className="py-4">
                      <div className="flex flex-col gap-0.5">
                        {onViewDetails ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onViewDetails(ticket.id);
                            }}
                            className="text-left text-[13px] font-semibold text-foreground leading-[1.3] transition-colors group-hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                          >
                            {ticket.title}
                          </button>
                        ) : (
                          <Link
                            href={`/admin/tickets/${ticket.id}`}
                            className="text-[13px] font-semibold text-foreground leading-[1.3] transition-colors group-hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                          >
                            {ticket.title}
                          </Link>
                        )}
                        {ticket.division_name && (
                          <span className="text-[11px] text-muted-foreground leading-[1.3]">
                            {ticket.division_name} · {t('tickets.submitted')} {relativeTime(ticket.created_at)}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="py-4">
                      <div className="flex flex-col leading-tight">
                        <span className="text-[13px] text-foreground">
                          {ticket.creator_name || t('tickets.unknown')}
                        </span>
                        {ticket.creator_email && (
                          <span className="text-[11px] text-muted-foreground">
                            {ticket.creator_email}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    {/* Entire Last Update cell is the clickable target (update-cell-clickable) */}
                    <TableCell className="py-4 align-top">
                      {isEditing ? (
                        <div className="flex flex-col gap-1">
                          <textarea
                            value={editMessage}
                            onChange={(e) => setEditMessage(e.target.value)}
                            className="block h-[60px] w-full max-w-[170px] resize-y rounded-md border border-input bg-background px-2 py-1 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30"
                            placeholder={t('tickets.enterUpdateNote')}
                            autoFocus
                            disabled={saving}
                            aria-invalid={!!saveError || undefined}
                            aria-label={t('tickets.enterUpdateNote')}
                          />
                          {saveError && (
                            <p role="alert" className="max-w-[170px] text-[10px] leading-tight text-destructive">
                              {saveError}
                            </p>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          aria-label={
                            ticket.last_update_message
                              ? `${t('tickets.editLastUpdate')}: ${ticket.last_update_message}`
                              : t('tickets.editLastUpdate')
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onProgressUpdate) startEdit(ticket);
                          }}
                          className="group/edit -mx-1 flex w-full items-start gap-1 rounded px-1 py-0.5 text-left transition-colors hover:bg-[var(--table-row-hover-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <span
                            className="block max-w-[136px] truncate text-xs text-muted-foreground"
                            title={ticket.last_update_message || undefined}
                          >
                            {ticket.last_update_message || t('tickets.noUpdateYet')}
                          </span>
                          {onProgressUpdate && (
                            <Pencil
                              className="mt-0.5 h-3 w-3 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-70 group-focus-visible:opacity-70"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      )}
                    </TableCell>
                    <TableCell className="py-4">
                      <StatusBadge status={statusBadgeMap[ticket.status as TicketStatus] ?? 'open'} />
                    </TableCell>
                    <TableCell className="py-4">
                      <PriorityBadge priority={priorityBadgeMap[ticket.priority as TicketPriority] ?? 'medium'} />
                    </TableCell>
                    <TableCell className="py-4 text-xs text-muted-foreground whitespace-nowrap">
                      {formatDateShort(ticket.updated_at)}
                    </TableCell>
                    <TableCell className="py-4">
                      <div
                        className="row-actions justify-end"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {isEditing ? (
                          <>
                            {onProgressUpdate && (
                              <StatusSelect
                                ariaLabel={t('tickets.changeStatus')}
                                value={editStatus}
                                onChange={(v) => setEditStatus(v)}
                                disabled={saving}
                                t={t}
                              />
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 text-xs"
                              onClick={cancelEdit}
                              disabled={saving}
                            >
                              {t('common.cancel')}
                            </Button>
                            <Button
                              size="sm"
                              className="h-8 text-xs"
                              onClick={() => saveEdit(ticket)}
                              disabled={saving || !editMessage.trim()}
                              loading={saving}
                            >
                              {t('common.save')}
                            </Button>
                          </>
                        ) : (
                          onStatusChange && (
                            <StatusSelect
                              value={ticket.status}
                              onChange={(v) => onStatusChange(ticket.id, v)}
                              t={t}
                            />
                          )
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Mobile cards */}
      <ul className="space-y-2 md:hidden">
        {tickets.map((ticket) => (
          <li key={ticket.id}>
            <div className="card p-4 transition-colors hover:bg-muted/50">
              <div className="flex items-start justify-between gap-3">
                <span className="inline-flex items-center rounded-md border border-border bg-muted/40 px-2 py-0.5 font-mono text-[11px] font-medium text-foreground/80">
                  {ticket.ticket_number}
                </span>
                <span className="text-[11px] uppercase tracking-wide text-muted-foreground whitespace-nowrap">
                  {formatDateShort(ticket.updated_at)}
                </span>
              </div>

              {onViewDetails ? (
                <button
                  type="button"
                  onClick={() => onViewDetails(ticket.id)}
                  className="mt-2 block w-full text-left text-sm font-semibold leading-snug text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                >
                  {ticket.title}
                </button>
              ) : (
                <Link
                  href={`/admin/tickets/${ticket.id}`}
                  className="mt-2 block text-sm font-semibold leading-snug text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                >
                  {ticket.title}
                </Link>
              )}

              <div className="mt-3 space-y-1 text-xs">
                <p className="flex gap-1 truncate">
                  <span className="shrink-0 font-medium uppercase tracking-wide text-muted-foreground/80">
                    {t('tickets.requester')}
                  </span>
                  <span className="truncate text-muted-foreground">
                    {ticket.creator_name || t('tickets.unknown')}
                  </span>
                </p>
                <p className="flex gap-1">
                  <span className="shrink-0 font-medium uppercase tracking-wide text-muted-foreground/80">
                    {t('tickets.lastUpdate')}
                  </span>
                  <span className="truncate text-muted-foreground">
                    {ticket.last_update_message || t('tickets.noUpdateYet')}
                  </span>
                </p>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <StatusBadge status={statusBadgeMap[ticket.status as TicketStatus] ?? 'open'} />
                <PriorityBadge priority={priorityBadgeMap[ticket.priority as TicketPriority] ?? 'medium'} />
              </div>

              <div className="mt-4 flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 flex-1"
                  onClick={() => onViewDetails?.(ticket.id)}
                >
                  {t('common.viewDetails')}
                </Button>
                {onStatusChange && (
                  <StatusSelect
                    className="h-9 flex-1"
                    value={ticket.status}
                    onChange={(v) => onStatusChange(ticket.id, v)}
                    t={t}
                  />
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
};

interface StatusSelectProps {
  value: string;
  onChange: (v: string) => void;
  className?: string;
  disabled?: boolean;
  ariaLabel?: string;
}

function StatusSelect({
  value,
  onChange,
  className,
  disabled,
  ariaLabel,
  t,
}: StatusSelectProps & { t: (key: string, params?: Record<string, string | number>) => string }) {
  return (
    <div className={cn('filter-select-wrap', className)}>
      <span className="sr-only">{ariaLabel ?? t('tickets.changeStatus')}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="filter-select h-8 text-xs"
        disabled={disabled}
      >
        <option value="OPEN">{t('tickets.open')}</option>
        <option value="PROCESS">{t('tickets.process')}</option>
        <option value="DONE">{t('tickets.done')}</option>
        <option value="REJECTED">{t('tickets.rejected')}</option>
      </select>
    </div>
  );
}
