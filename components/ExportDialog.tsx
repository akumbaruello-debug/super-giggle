'use client';

import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { Modal, ModalContent, ModalHeader, ModalTitle, ModalFooter, ModalBody } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select';
import { cn } from '@/lib/utils';

type ExportFormat = 'excel' | 'pdf' | 'csv';

type ExportDialogProps = {
  open: boolean;
  onClose: () => void;
  initialDateFrom?: string;
  initialDateTo?: string;
};

function toDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function applyPreset(preset: 'today' | 'week' | 'month'): { from: string; to: string } {
  const now = new Date();
  if (preset === 'today') {
    const value = toDateInputValue(now);
    return { from: value, to: value };
  }
  if (preset === 'week') {
    const start = new Date(now);
    const day = now.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    start.setDate(now.getDate() + diffToMonday);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return { from: toDateInputValue(start), to: toDateInputValue(end) };
  }
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return { from: toDateInputValue(start), to: toDateInputValue(end) };
}

export function ExportDialog({ open, onClose, initialDateFrom = '', initialDateTo = '' }: ExportDialogProps) {
  const [dateFrom, setDateFrom] = useState(initialDateFrom);
  const [dateTo, setDateTo] = useState(initialDateTo);
  const [status, setStatus] = useState('all');
  const [divisionId, setDivisionId] = useState('all');
  const [format, setFormat] = useState<ExportFormat>('excel');
  const [divisions, setDivisions] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setDateFrom(initialDateFrom);
    setDateTo(initialDateTo);
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open || divisions.length > 0) return;
    let cancelled = false;
    fetch('/api/divisions')
      .then((res) => (res.ok ? res.json() : { data: [] }))
      .then((data) => {
        if (!cancelled) setDivisions(data?.data ?? []);
      })
      .catch(() => {
        if (!cancelled) setDivisions([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open, divisions.length]);

  const handlePreset = (preset: 'today' | 'week' | 'month') => {
    const range = applyPreset(preset);
    setDateFrom(range.from);
    setDateTo(range.to);
  };

  const validate = (): string | null => {
    if ((dateFrom && !dateTo) || (!dateFrom && dateTo)) {
      return 'Please select both start and end dates, or clear both.';
    }
    if (dateFrom && dateTo && dateFrom > dateTo) {
      return 'Start date must be before or equal to end date.';
    }
    return null;
  };

  const handleGenerate = async () => {
    setError(null);
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams({ format });
      if (dateFrom) params.set('date_from', dateFrom);
      if (dateTo) params.set('date_to', dateTo);
      if (status !== 'all') params.set('status', status);
      if (divisionId !== 'all') params.set('division_id', divisionId);

      const res = await fetch(`/api/admin/export?${params.toString()}`);

      if (!res.ok) {
        let message = 'Failed to generate export. Please try again.';
        try {
          const data = await res.json();
          if (data?.error) message = data.error;
        } catch {
        }
        throw new Error(message);
      }

      const blob = await res.blob();
      const disposition = res.headers.get('Content-Disposition') ?? '';
      const match = disposition.match(/filename="(.+?)"/);
      const extension = format === 'excel' ? 'xlsx' : format === 'csv' ? 'csv' : 'pdf';
      const filename = match ? match[1] : `tickets-export.${extension}`;

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);

      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate export.');
    } finally {
      setLoading(false);
    }
  };

  const formatOptions: { value: ExportFormat; label: string; hint: string }[] = [
    { value: 'excel', label: 'Excel', hint: '.xlsx' },
    { value: 'pdf', label: 'PDF', hint: '.pdf' },
    { value: 'csv', label: 'CSV', hint: '.csv' },
  ];

  return (
    <Modal open={open} onOpenChange={onClose}>
      <ModalContent>
        <ModalHeader>
          <ModalTitle>Export report</ModalTitle>
        </ModalHeader>
        <ModalBody>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Date range</label>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  type="date"
                  value={dateFrom}
                  max={dateTo || undefined}
                  onChange={(e) => setDateFrom(e.target.value)}
                  aria-label="Start date"
                />
                <Input
                  type="date"
                  value={dateTo}
                  min={dateFrom || undefined}
                  onChange={(e) => setDateTo(e.target.value)}
                  aria-label="End date"
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Button type="button" variant="outline" size="sm" className="h-7 px-2.5 text-xs" onClick={() => handlePreset('today')}>
                  Today
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 px-2.5 text-xs" onClick={() => handlePreset('week')}>
                  This week
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 px-2.5 text-xs" onClick={() => handlePreset('month')}>
                  This month
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium mb-1">Status</label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All statuses</SelectItem>
                    <SelectItem value="OPEN">Open</SelectItem>
                    <SelectItem value="PROCESS">In progress</SelectItem>
                    <SelectItem value="DONE">Resolved</SelectItem>
                    <SelectItem value="REJECTED">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Division</label>
                <Select value={divisionId} onValueChange={setDivisionId}>
                  <SelectTrigger>
                    <SelectValue placeholder="All divisions" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All divisions</SelectItem>
                    {divisions.map((division) => (
                      <SelectItem key={division.id} value={division.id}>
                        {division.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Format</label>
              <div className="grid grid-cols-3 gap-2">
                {formatOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setFormat(option.value)}
                    className={cn(
                      'flex items-center justify-between rounded-lg border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      format === option.value
                        ? 'border-primary bg-primary/5'
                        : 'border-border bg-card hover:border-primary/40 hover:bg-primary/5'
                    )}
                    aria-pressed={format === option.value}
                  >
                    <span
                      className={cn(
                        'text-sm font-medium',
                        format === option.value ? 'text-primary' : 'text-foreground'
                      )}
                    >
                      {option.label}
                    </span>
                    <span className="text-xs text-muted-foreground">{option.hint}</span>
                  </button>
                ))}
              </div>
            </div>

            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleGenerate} disabled={loading} loading={loading}>
            {!loading && <Download className="h-4 w-4" aria-hidden="true" />}
            Generate
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
