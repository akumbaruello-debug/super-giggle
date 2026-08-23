'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, Image as ImageIcon, Plus, UploadCloud, X } from 'lucide-react';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { VALID_PRIORITIES, type TicketPriority } from '@/lib/ticketTypes';
import { cn } from '@/lib/utils';
import { useLocale } from '@/lib/i18n/LocaleProvider';

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const PNG_MAX_BYTES = 5 * 1024 * 1024;
const PNG_MAX_LABEL = '5 MB';

type CreateTicketDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type FieldErrors = {
  name?: string;
  subject?: string;
  description?: string;
  priority?: string;
  attachment?: string;
};

type CreatedTicket = {
  id: string;
  ticket_number: string;
  title: string;
};

const PRIORITY_HELPER_KEYS: Record<TicketPriority, string> = {
  LOW: 'createTicket.priorityHelper',
  MEDIUM: 'createTicket.priorityHelperMedium',
  HIGH: 'createTicket.priorityHelperHigh',
  URGENT: 'createTicket.priorityHelperUrgent',
};

const isPngBuffer = (bytes: Uint8Array): boolean => {
  if (bytes.length < PNG_MAGIC.length) return false;
  for (let i = 0; i < PNG_MAGIC.length; i++) {
    if (bytes[i] !== PNG_MAGIC[i]) return false;
  }
  return true;
};

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export function CreateTicketDialog({ open, onOpenChange }: CreateTicketDialogProps) {
  const router = useRouter();
  const { t } = useLocale();
  const [name, setName] = React.useState('');
  const [namePrefilled, setNamePrefilled] = React.useState(false);
  const [subject, setSubject] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [priority, setPriority] = React.useState<TicketPriority>('MEDIUM');
  const [attachment, setAttachment] = React.useState<File | null>(null);
  const [attachmentPreview, setAttachmentPreview] = React.useState<string | null>(null);
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [created, setCreated] = React.useState<CreatedTicket | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (!open) {
      const t = setTimeout(() => {
        setName('');
        setNamePrefilled(false);
        setSubject('');
        setDescription('');
        setPriority('MEDIUM');
        setAttachment(null);
        if (attachmentPreview) URL.revokeObjectURL(attachmentPreview);
        setAttachmentPreview(null);
        setErrors({});
        setSubmitError(null);
        setCreated(null);
        setSubmitting(false);
      }, 200);
      return () => clearTimeout(t);
    }
    if (!namePrefilled) {
      const controller = new AbortController();
      fetch('/api/users/profile', { signal: controller.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          const fullName = json?.profile?.full_name;
          if (typeof fullName === 'string' && fullName.trim().length > 0) {
            setName(fullName.trim());
            setNamePrefilled(true);
          }
        })
        .catch(() => null);
      return () => controller.abort();
    }
    return undefined;
  }, [open, namePrefilled, attachmentPreview]);

  const handleFile = async (file: File | null) => {
    setErrors((prev) => ({ ...prev, attachment: undefined }));

    if (!file) {
      setAttachment(null);
      if (attachmentPreview) URL.revokeObjectURL(attachmentPreview);
      setAttachmentPreview(null);
      return;
    }

    if (file.size > PNG_MAX_BYTES) {
      setErrors((prev) => ({ ...prev, attachment: `File exceeds ${PNG_MAX_LABEL} limit` }));
      return;
    }
    if (file.size === 0) {
      setErrors((prev) => ({ ...prev, attachment: 'Empty file' }));
      return;
    }

    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      if (!isPngBuffer(buf)) {
        setErrors((prev) => ({ ...prev, attachment: 'Only PNG images are accepted' }));
        return;
      }
      setAttachment(file);
      if (attachmentPreview) URL.revokeObjectURL(attachmentPreview);
      setAttachmentPreview(URL.createObjectURL(file));
    } catch {
      setErrors((prev) => ({ ...prev, attachment: 'Unable to read file' }));
    }
  };

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    const trimmedName = name.trim();
    const trimmedSubject = subject.trim();
    if (!trimmedName) next.name = t('createTicket.nameRequired');
    else if (trimmedName.length > 255) next.name = t('createTicket.nameTooLong');
    if (!trimmedSubject) next.subject = t('createTicket.subjectRequired');
    else if (trimmedSubject.length > 255) next.subject = t('createTicket.subjectTooLong');
    if (!description.trim()) next.description = t('createTicket.descriptionRequired');
    if (!priority) next.priority = t('createTicket.priorityRequired');
    return next;
  };

  const handleClose = () => {
    if (submitting) return;
    onOpenChange(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError(null);

    const v = validate();
    setErrors(v);
    if (Object.keys(v).length > 0) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: subject.trim(),
          description: description.trim(),
          priority,
        }),
      });

      const json = (await res.json().catch(() => null)) as
        | { data: CreatedTicket | null; error: string | null; details?: Record<string, string> }
        | null;

      if (!res.ok || !json || json.error) {
        if (json?.details) {
          setErrors({
            name: json.details.name,
            subject: json.details.subject ?? json.details.title,
            description: json.details.description,
            priority: json.details.priority,
          });
        }
        setSubmitError(json?.error ?? `Request failed with status ${res.status}`);
        return;
      }

      if (!json.data) {
        setSubmitError('Unexpected response from server.');
        return;
      }

      const createdTicket = json.data;

      if (attachment) {
        const fd = new FormData();
        fd.append('file', attachment, attachment.name || 'screenshot.png');
        const uploadRes = await fetch(`/api/tickets/${createdTicket.id}/attachment`, {
          method: 'POST',
          body: fd,
        });
        if (!uploadRes.ok) {
          const uploadJson = (await uploadRes.json().catch(() => null)) as
            | { error?: string }
            | null;
          setSubmitError(
            uploadJson?.error ??
              `Ticket was created but the screenshot was rejected (status ${uploadRes.status}).`,
          );
          setCreated(createdTicket);
          return;
        }
      }

      setCreated(createdTicket);
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unexpected error';
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewTicket = () => {
    if (!created) return;
    onOpenChange(false);
    router.push(`/dashboard/tickets/${created.id}`);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-xl flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0">
        {created ? (
          <SuccessPanel ticket={created} onView={handleViewTicket} onClose={handleClose} t={t} />
        ) : (
          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col" noValidate>
            <DialogHeader className="space-y-2 border-b border-border-strong bg-[var(--surface-dialog-header)] px-6 py-4">
              <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
                {t('createTicket.newRequest')}
              </p>
              <DialogTitle className="text-xl text-foreground">{t('createTicket.title')}</DialogTitle>
              <DialogDescription className="text-muted-foreground">
                {t('createTicket.description')}
              </DialogDescription>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              <div className="space-y-5">
                <Field
                  label={t('createTicket.name')}
                  required
                  htmlFor="ticket-name"
                  error={errors.name}
                  helper={t('createTicket.nameHelper')}
                >
                  <Input
                    id="ticket-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Alex Tan"
                    maxLength={255}
                    error={!!errors.name}
                    disabled={submitting}
                    autoFocus
                    autoComplete="name"
                  />
                </Field>

                <Field
                  label={t('createTicket.subject')}
                  required
                  htmlFor="ticket-subject"
                  error={errors.subject}
                  helper={t('createTicket.subjectHelper')}
                >
                  <Input
                    id="ticket-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Laptop won't connect to office Wi-Fi"
                    maxLength={255}
                    error={!!errors.subject}
                    disabled={submitting}
                  />
                </Field>

                <Field
                  label={t('createTicket.priority')}
                  required
                  htmlFor="ticket-priority"
                  error={errors.priority}
                  helper={t(PRIORITY_HELPER_KEYS[priority])}
                >
                  <Select
                    value={priority}
                    onValueChange={(v) => setPriority(v as TicketPriority)}
                    disabled={submitting}
                  >
                    <SelectTrigger
                      id="ticket-priority"
                      aria-invalid={!!errors.priority || undefined}
                      className={cn(errors.priority && 'border-destructive focus:ring-destructive')}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {VALID_PRIORITIES.map((p) => (
                        <SelectItem key={p} value={p}>
                          {t(`tickets.${p.toLowerCase()}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>

                <Field
                  label={t('createTicket.descriptionField')}
                  required
                  htmlFor="ticket-description"
                  error={errors.description}
                  helper={t('createTicket.descriptionHelper')}
                >
                  <Textarea
                    id="ticket-description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="What's going on..."
                    rows={6}
                    error={!!errors.description}
                    disabled={submitting}
                    className="min-h-[140px]"
                  />
                </Field>

                <Field
                  label={t('createTicket.screenshot')}
                  htmlFor="ticket-attachment"
                  error={errors.attachment}
                  helper={t('createTicket.screenshotHelper')}
                >
                  <AttachmentPicker
                    attachment={attachment}
                    previewUrl={attachmentPreview}
                    error={!!errors.attachment}
                    disabled={submitting}
                    onPick={() => fileInputRef.current?.click()}
                    onClear={() => handleFile(null)}
                    inputRef={fileInputRef}
                    onChange={(f) => handleFile(f)}
                    t={t}
                  />
                </Field>

                {submitError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <p>{submitError}</p>
                  </div>
                )}
              </div>
            </div>

            <DialogFooter className="gap-2 border-t border-border-strong bg-[var(--surface-dialog-footer)] px-6 py-3 sm:gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={submitting}
              >
                {t('common.cancel')}
              </Button>
              <Button type="submit" loading={submitting} disabled={submitting}>
                <Plus className="h-4 w-4" />
                {t('createTicket.submitTicket')}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function AttachmentPicker({
  attachment,
  previewUrl,
  error,
  disabled,
  onPick,
  onClear,
  onChange,
  inputRef,
  t,
}: {
  attachment: File | null;
  previewUrl: string | null;
  error: boolean;
  disabled: boolean;
  onPick: () => void;
  onClear: () => void;
  onChange: (file: File | null) => void;
  inputRef: React.MutableRefObject<HTMLInputElement | null>;
  t: (key: string, params?: Record<string, string | number>) => string;
}) {
  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        id="ticket-attachment"
        type="file"
        accept="image/png,.png"
        className="sr-only"
        onChange={(e) => onChange(e.target.files?.[0] ?? null)}
        disabled={disabled}
      />
      <div
        className={cn(
          'flex items-center justify-between gap-3 rounded-md border border-dashed border-primary/30 bg-primary/5 px-3 py-3',
          error && 'border-destructive',
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-card text-primary ring-1 ring-primary/20">
            <UploadCloud className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">
              {attachment ? attachment.name : t('createTicket.noFileSelected')}
            </p>
            <p className="text-xs text-muted-foreground">
              {attachment
                ? `${attachment.type || 'image/png'} · ${formatBytes(attachment.size)}`
                : t('createTicket.pngOnly')}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {!attachment ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onPick}
                disabled={disabled}
              >
                <ImageIcon className="h-4 w-4" />
                {t('createTicket.uploadPng')}
              </Button>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onPick}
                  disabled={disabled}
                >
                  {t('createTicket.replace')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={onClear}
                  disabled={disabled}
                  aria-label={t('createTicket.removeAttachment')}
                >
                <X className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>
      </div>
      {previewUrl && (
        <div className="overflow-hidden rounded-md border bg-muted/30">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Selected screenshot preview"
            className="block max-h-40 w-full object-contain"
          />
        </div>
      )}
    </div>
  );
}

function Field({
  label,
  required,
  htmlFor,
  error,
  helper,
  children,
}: {
  label: string;
  required?: boolean;
  htmlFor: string;
  error?: string;
  helper?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={htmlFor} className="text-sm font-medium text-[color:var(--color-gray-900)]">
          {label}
          {required && (
            <span aria-hidden="true" className="ml-1 text-destructive">
              *
            </span>
          )}
        </label>
        {error && (
          <span className="text-xs font-medium text-destructive" role="alert">
            {error}
          </span>
        )}
      </div>
      {children}
      {!error && helper && <p className="text-xs text-muted-foreground">{helper}</p>}
    </div>
  );
}

function SuccessPanel({
  ticket,
  onView,
  onClose,
  t,
}: {
  ticket: CreatedTicket;
  onView: () => void;
  onClose: () => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}) {
  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <DialogTitle className="text-xl">{t('createTicket.ticketSubmitted')}</DialogTitle>
          <DialogDescription>
            {t('createTicket.ticketSubmittedDesc')}
          </DialogDescription>
        </div>
      </div>

      <div className="rounded-lg border border-border-strong bg-primary/5 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {t('createTicket.referenceNumber')}
        </p>
        <p className="mt-1 font-mono text-sm font-medium text-foreground">
          {ticket.ticket_number}
        </p>
        <p className="mt-3 text-sm text-foreground">{ticket.title}</p>
      </div>

      <DialogFooter className="gap-2 sm:gap-2">
        <Button type="button" variant="outline" onClick={onClose}>
          {t('common.close')}
        </Button>
        <Button type="button" onClick={onView}>
          {t('common.viewDetails')}
        </Button>
      </DialogFooter>
    </div>
  );
}
