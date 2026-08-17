'use client';

import { useEffect, useState } from 'react';
import { ExternalLink, ImageOff, Loader2, Paperclip } from 'lucide-react';

type FetchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'empty' }
  | { status: 'ready'; url: string; expiresIn: number }
  | { status: 'error'; message: string };

type ApiResponse =
  | { data: { attachment_path: string | null; url: string | null; expires_in?: number } | null; error: string | null }
  | { data: null; error: string };

const REFRESH_BEFORE_EXPIRY_MS = 15_000;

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

        const expiresIn = typeof data.expires_in === 'number' ? data.expires_in : 60;
        setState({ status: 'ready', url: data.url, expiresIn });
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
      <div className="flex items-center gap-3 rounded-md border border-dashed border-border bg-muted/20 p-4 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        <span>Loading attachment…</span>
      </div>
    );
  }

  if (state.status === 'empty') {
    return (
      <div className="flex items-center gap-3 rounded-md border border-dashed border-border bg-muted/20 p-4 text-sm text-muted-foreground">
        <Paperclip className="h-4 w-4" aria-hidden="true" />
        <span>No attachment on this ticket.</span>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="flex items-center gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
        <ImageOff className="h-4 w-4" aria-hidden="true" />
        <span>Could not load attachment preview.</span>
      </div>
    );
  }

  const refreshMs = Math.max(1, state.expiresIn) * 1000 - REFRESH_BEFORE_EXPIRY_MS;

  return (
    <SignedImage
      key={state.url}
      url={state.url}
      refreshMs={refreshMs}
      ticketId={ticketId}
    />
  );
}

function SignedImage({
  url,
  refreshMs,
  ticketId,
}: {
  url: string;
  refreshMs: number;
  ticketId: string;
}) {
  const [currentUrl, setCurrentUrl] = useState(url);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/tickets/${ticketId}/attachment`, {
          method: 'GET',
          credentials: 'same-origin',
        });
        if (!res.ok) return;
        const json = (await res.json().catch(() => null)) as ApiResponse | null;
        const next = json && 'data' in json ? json.data?.url : null;
        if (typeof next === 'string' && next.length > 0) {
          setCurrentUrl(next);
        }
      } catch {
      }
    }, refreshMs);
    return () => clearTimeout(timer);
  }, [refreshMs, ticketId, currentUrl]);

  if (errored) {
    return (
      <div className="flex items-center gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
        <ImageOff className="h-4 w-4" aria-hidden="true" />
        <span>Preview could not be displayed.</span>
      </div>
    );
  }

  return (
    <figure className="space-y-2">
      <div className="overflow-hidden rounded-md border bg-muted/30">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={currentUrl}
          alt="Ticket attachment preview"
          className="block max-h-[480px] w-full object-contain"
          onError={() => setErrored(true)}
        />
      </div>
      <figcaption className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
          Signed URL expires in ~{Math.round(refreshMs / 1000)}s
        </span>
        <a
          href={currentUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-primary hover:underline"
        >
          Open original
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </figcaption>
    </figure>
  );
}