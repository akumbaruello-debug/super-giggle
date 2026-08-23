'use client';

import Image from 'next/image';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export default function ResetPasswordSetPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [passwordStrength, setPasswordStrength] = useState<'weak' | 'medium' | 'strong' | ''>('');

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/login');
      }
    };
    checkSession();
  }, [router]);

  const checkPasswordStrength = (pwd: string) => {
    if (pwd.length < 8) return 'weak';
    if (pwd.length < 12) {
      if (/[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) return 'medium';
      return 'weak';
    }
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd) && /[0-9]/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) {
      return 'strong';
    }
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd) && /[0-9]/.test(pwd)) return 'medium';
    return 'weak';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: password
      });

      if (updateError) {
        setError(updateError.message);
        setLoading(false);
        return;
      }

      router.push('/login');
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page flex-col gap-6">
      <ThemeToggle variant="floating" />
      <a href="/" aria-label="Perikanan Indonesia — home" className="block">
        <Image
          src="/company-logo.png"
          alt="Perikanan Indonesia — member of ID FOOD"
          width={200}
          height={104}
          priority
          className="h-auto w-[200px] rounded-xl shadow-sm ring-1 ring-border-strong"
        />
      </a>
      <form onSubmit={handleSubmit} className="auth-card">
        <h2 className="mb-4 text-center text-2xl font-semibold text-foreground">
          Reset Your Password
        </h2>

        <div className="mb-6 text-center">
          <p className="text-sm text-muted-foreground">
            Please enter your new password.
          </p>
        </div>

        <div className="mb-5">
          <label htmlFor="password" className="mb-1 block text-sm font-medium text-foreground">
            New Password
          </label>
          <Input
            type="password"
            id="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setPasswordStrength(checkPasswordStrength(e.target.value));
            }}
            required
            placeholder="Enter your new password"
          />
          {passwordStrength && (
            <div className="mt-1.5 text-xs">
              <span className={
                passwordStrength === 'weak' ? 'text-destructive' :
                passwordStrength === 'medium' ? 'text-muted-foreground' :
                'text-success'
              }>
                Password strength: {passwordStrength.charAt(0).toUpperCase() + passwordStrength.slice(1)}
              </span>
            </div>
          )}
        </div>

        <div className="mb-6">
          <label htmlFor="confirmPassword" className="mb-1 block text-sm font-medium text-foreground">
            Confirm New Password
          </label>
          <Input
            type="password"
            id="confirmPassword"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            placeholder="Confirm your new password"
          />
        </div>

        {error && <p role="alert" className="mb-3 rounded-md border border-destructive-border bg-destructive-bg px-3 py-2 text-sm text-destructive">{error}</p>}

        <Button type="submit" disabled={loading} loading={loading} className="w-full">
          {loading ? 'Resetting password...' : 'Reset Password'}
        </Button>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          <a href="/login" className="text-primary hover:underline">Back to login</a>
        </p>
      </form>
    </div>
  );
}
