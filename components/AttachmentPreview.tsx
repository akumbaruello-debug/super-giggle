'use client';

import { useEffect, useState } from 'react';
import { Loader2, Paperclip, File } from 'lucide-react';
import { Button } from '@/components/ui/Button';

type FetchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'empty' }
  | { status: 'ready'; url: string; name: string; size: number; type: string; expiresIn: number }
  | { status: 'error'; message: string };

type ApiResponse =
  | { data: { attachment_path: string | null; url: string | null; expires_in?: number } | null; error: string | null }
  | { data: null; error: string };

const REFRESH_BEFORE_EXPIRY_MS = 15_000;

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

export function AttachmentPreview({ ticketId }: { ticketId: string }) {
  const [state, setState] = useState<FetchState>({ status: 'idle' });

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetch(`/api/tickets/${ticketId}/attachment`, {
          method: 'GET',
          credentials: 'same-origin',
        });
        if (cancelled) return;

        const json = (await res.json().catch(() => null)) as ApiResponse | null;

        if (!res.ok || !json || json.error) {
          setState({
            status: 'error',
            message: json?.error ?? `Could not load attachment (status ${res.status}).`,
          });
          return;
        }

        const data = json.data;
        if (!data || !data.url || !data.attachment_path) {
          setState({ status: 'empty' });
          return;
        }

        const fileName = data.attachment_path.split('/').pop() || 'attachment';
        const expiresIn = typeof data.expires_in === 'number' ? data.expires_in : 60;
        
        // We need to fetch the file size and type - for now use placeholder
        // The API should ideally return these, but we'll derive from name
        setState({ 
          status: 'ready', 
          url: data.url, 
          name: fileName, 
          size: 0, 
          type: fileName.split('.').pop()?.toLowerCase() || 'file',
          expiresIn 
        });
      } catch (err) {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : 'Could not load attachment.';
        setState({ status: 'error', message });
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [ticketId]);

  if (state.status === 'idle' || state.status === 'loading') {
    return (
      <div className="dashed-note flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card">
            <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-medium text-foreground">Loading attachment…</p>
            <p className="mt-0.5 text-xs text-muted-foreground">Please wait</p>
          </div>
        </div>
      </div>
    );
  }

  if (state.status === 'empty') {
    return (
      <div className="dashed-note flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card">
            <Paperclip className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-medium text-foreground">No attachment</p>
            <p className="mt-0.5 text-xs text-muted-foreground">No file attached to this ticket</p>
          </div>
        </div>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="dashed-note flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-md border border-destructive/30 bg-destructive/5">
            <File className="h-4 w-4 text-destructive" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-medium text-foreground">Could not load attachment</p>
            <p className="mt-0.5 text-xs text-destructive">{state.message}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashed-note flex items-center justify-between">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card">
          <File className="h-4 w-4 text-primary" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground truncate">{state.name}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {state.type.toUpperCase()} · {state.size > 0 ? formatBytes(state.size) : 'Unknown size'}
          </p>
        </div>
      </div>
      <a
        href={state.url}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-outline btn-sm"
      >
        View
      </a>
    </div>
  );
}