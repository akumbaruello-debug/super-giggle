'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';

export default function InvitePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Client-side detection of URL fragment/hash
    let hasHash = false;
    if (typeof window !== 'undefined') {
      hasHash = !!window.location.hash;
    }

    const paramKeys = Array.from(searchParams.keys());

    console.log('INVITE CALLBACK DEBUG', JSON.stringify({
      pathname: '/auth/invite',
      searchParams: paramKeys,
      has_code: searchParams.has('code'),
      has_token_hash: searchParams.has('token_hash'),
      has_type: searchParams.has('type'),
      has_error: searchParams.has('error'),
      has_error_description: searchParams.has('error_description'),
      has_hash: hasHash,
    }));

    // Temporary diagnostic: inspect window.location.hash fragment params.
    // Logs only parameter names + boolean presence flags. Never raw hash or values.
    if (typeof window !== 'undefined' && window.location.hash) {
      const rawHash = window.location.hash.startsWith('#')
        ? window.location.hash.slice(1)
        : window.location.hash;
      const hashParams = new URLSearchParams(rawHash);
      const hashKeys = Array.from(hashParams.keys());
      const presence = {
        access_token: hashParams.has('access_token'),
        refresh_token: hashParams.has('refresh_token'),
        expires_in: hashParams.has('expires_in'),
        expires_at: hashParams.has('expires_at'),
        type: hashParams.has('type'),
        error: hashParams.has('error'),
        error_description: hashParams.has('error_description'),
        token_type: hashParams.has('token_type'),
      };
      console.log('INVITE HASH DIAGNOSTIC', JSON.stringify({
        source: 'window.location.hash',
        hashParamNames: hashKeys,
        presence,
      }));
    }

    const handleInviteCallback = async () => {
      const code = searchParams.get('code');

      if (code) {
        try {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) {
            setError(exchangeError.message.includes('expired') || exchangeError.message.includes('invalid')
              ? 'This invitation link has expired or is invalid. Please request a new invitation.'
              : exchangeError.message);
            return;
          }

          router.push('/auth/invite/set-password');
          return;
        } catch (err) {
          console.error('Error during invite session exchange:', err);
          setError('An unexpected error occurred. Please try again.');
          return;
        }
      }

      if (typeof window === 'undefined' || !window.location.hash) {
        setError('Invalid invitation link - missing code parameter');
        return;
      }

      const rawHash = window.location.hash.startsWith('#')
        ? window.location.hash.slice(1)
        : window.location.hash;
      const hashParams = new URLSearchParams(rawHash);

      const hashError = hashParams.get('error');
      const hashErrorDescription = hashParams.get('error_description');
      if (hashError) {
        setError(
          hashErrorDescription
            ? `${hashErrorDescription} (${hashError})`
            : 'This invitation link has expired or is invalid. Please request a new invitation.'
        );
        return;
      }

      const accessToken = hashParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token');
      const hashType = hashParams.get('type');

      if (!accessToken || !refreshToken || hashType !== 'invite') {
        setError('Invalid invitation link - missing code parameter');
        return;
      }

      try {
        const { error: setSessionError } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (setSessionError) {
          setError(
            setSessionError.message.includes('expired') || setSessionError.message.includes('invalid')
              ? 'This invitation link has expired or is invalid. Please request a new invitation.'
              : setSessionError.message
          );
          return;
        }

        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          setError('Could not establish session. Please try again.');
          return;
        }

        window.history.replaceState(null, '', window.location.pathname);
        router.replace('/auth/invite/set-password');
      } catch (err) {
        console.error('Error during invite session exchange:', err);
        setError('An unexpected error occurred. Please try again.');
      }
    };

    handleInviteCallback();
  }, [searchParams, router]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-muted">
      <div className="w-full max-w-md bg-card p-8 rounded-lg shadow-md border">
        <h2 className="text-2xl font-semibold mb-4 text-foreground">
          {error ? 'Invitation Error' : 'Verifying Invitation...'}
        </h2>
        {error ? (
          <>
            <p className="text-destructive mb-4">{error}</p>
            <p className="text-sm text-muted-foreground mb-4">
              Please contact your administrator to send a new invitation.
            </p>
            <a
              href="/login"
              className="inline-flex items-center justify-center rounded-md border border-input bg-white px-4 py-2 text-sm font-medium text-foreground shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
            >
              Back to Login
            </a>
          </>
        ) : (
          <div className="flex flex-col items-center gap-4 py-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <p className="text-muted-foreground">Setting up your secure session...</p>
          </div>
        )}
      </div>
    </div>
  );
}