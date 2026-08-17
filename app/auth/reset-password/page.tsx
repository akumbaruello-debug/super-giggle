'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';

export default function ResetPasswordCallback() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleRecoveryCallback = async () => {
      const code = searchParams.get('code');

      if (code) {
        try {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) {
            setError(
              exchangeError.message.includes('expired') || exchangeError.message.includes('invalid')
                ? 'This password reset link has expired or is invalid. Please request a new password reset.'
                : exchangeError.message
            );
            return;
          }

          const { data: { session } } = await supabase.auth.getSession();
          if (session) {
            router.replace('/auth/reset-password/set-password');
          } else {
            setError('Could not establish session. Please try again.');
          }
        } catch {
          setError('An unexpected error occurred. Please try again.');
        }
        return;
      }

      if (typeof window === 'undefined' || !window.location.hash) {
        setError('Invalid recovery link');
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
            : 'This password reset link has expired or is invalid. Please request a new password reset.'
        );
        return;
      }

      const accessToken = hashParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token');
      const hashType = hashParams.get('type');

      if (!accessToken || !refreshToken || hashType !== 'recovery') {
        setError('Invalid recovery link');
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
              ? 'This password reset link has expired or is invalid. Please request a new password reset.'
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
        router.replace('/auth/reset-password/set-password');
      } catch {
        setError('An unexpected error occurred. Please try again.');
      }
    };

    handleRecoveryCallback();
  }, [searchParams, router]);

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen bg-muted">
        <div className="w-full max-w-md bg-card p-8 rounded-lg shadow-md border">
          <h2 className="text-2xl font-semibold mb-4 text-foreground">Password Reset Error</h2>
          <p className="text-destructive mb-4">{error}</p>
          <p className="text-sm text-muted-foreground mb-4">
            Please request a new password reset from the login page.
          </p>
          <a
            href="/login"
            className="inline-flex items-center justify-center rounded-md border border-input bg-white px-4 py-2 text-sm font-medium text-foreground shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
          >
            Back to Login
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center h-screen bg-muted">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mx-auto mb-4"></div>
        <p className="text-foreground">Processing password reset...</p>
      </div>
    </div>
  );
}
