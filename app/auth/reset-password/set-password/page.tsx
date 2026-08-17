'use client';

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
    <div className="flex items-center justify-center min-h-screen bg-muted">
      <form onSubmit={handleSubmit} className="w-full max-w-md bg-card p-8 rounded-lg shadow-md border">
        <h2 className="text-2xl font-semibold mb-6 text-foreground text-center">
          Reset Your Password
        </h2>

        <div className="mb-6 text-center">
          <p className="text-muted-foreground text-sm">
            Please enter your new password.
          </p>
        </div>

        <div className="mb-4">
          <label htmlFor="password" className="block text-sm font-medium text-foreground mb-1">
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
            <div className="mt-1 text-xs">
              <span className={
                passwordStrength === 'weak' ? 'text-destructive' :
                passwordStrength === 'medium' ? 'text-muted-foreground' :
                'text-green-600'
              }>
                Password strength: {passwordStrength.charAt(0).toUpperCase() + passwordStrength.slice(1)}
              </span>
            </div>
          )}
        </div>

        <div className="mb-6">
          <label htmlFor="confirmPassword" className="block text-sm font-medium text-foreground mb-1">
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

        {error && <p className="text-sm text-destructive mb-2">{error}</p>}

        <Button type="submit" disabled={loading} className="w-full">
          {loading ? 'Resetting password...' : 'Reset Password'}
        </Button>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          <a href="/login" className="text-primary hover:underline">Back to login</a>
        </p>
      </form>
    </div>
  );
}
