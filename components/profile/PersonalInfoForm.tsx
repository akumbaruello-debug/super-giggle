'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Save } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { useToast } from '@/hooks/useToast';

type FieldErrors = {
  full_name?: string;
};

const FULL_NAME_MAX = 255;

export function PersonalInfoForm({
  initialFullName,
  initialEmail,
}: {
  initialFullName: string;
  initialEmail: string;
}) {
  const router = useRouter();
  const toast = useToast();

  const [fullName, setFullName] = useState(initialFullName ?? '');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const isDirty = fullName !== (initialFullName ?? '');

  const validate = (): boolean => {
    const next: FieldErrors = {};
    const trimmed = fullName.trim();
    if (!trimmed) {
      next.full_name = 'Full name is required.';
    } else if (trimmed.length > FULL_NAME_MAX) {
      next.full_name = `Full name must be ${FULL_NAME_MAX} characters or fewer.`;
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving) return;
    if (!validate()) return;

    setSaving(true);
    setApiError(null);

    try {
      const res = await fetch('/api/users/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full_name: fullName.trim() }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const message =
          (data && typeof data.error === 'string' && data.error) ||
          (res.status === 401
            ? 'Your session has expired. Please sign in again.'
            : res.status === 403
              ? 'You do not have permission to update this profile.'
              : 'Failed to save changes. Please try again.');
        setApiError(message);
        toast.error(message, 'Update failed');
        return;
      }

      const nextName = data?.profile?.full_name ?? fullName.trim();
      setFullName(nextName);
      setSavedAt(Date.now());
      toast.success('Your profile has been updated.', 'Profile saved');
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Network error. Please try again.';
      setApiError(message);
      toast.error(message, 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const onReset = () => {
    setFullName(initialFullName ?? '');
    setErrors({});
    setApiError(null);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Personal information</CardTitle>
        <CardDescription>
          Update your name. Other profile fields are managed by your administrator.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={onSubmit} noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="profile-full-name"
                className="text-sm font-medium text-foreground"
              >
                Full name
              </label>
              <Input
                id="profile-full-name"
                name="full_name"
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errors.full_name) setErrors((prev) => ({ ...prev, full_name: undefined }));
                }}
                placeholder="e.g. Alex Morgan"
                maxLength={FULL_NAME_MAX}
                autoComplete="name"
                error={Boolean(errors.full_name)}
                errorId={errors.full_name ? 'profile-full-name-error' : undefined}
                disabled={saving}
                aria-describedby={errors.full_name ? 'profile-full-name-error' : undefined}
              />
              {errors.full_name && (
                <p
                  id="profile-full-name-error"
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.full_name}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-email"
                className="text-sm font-medium text-foreground"
              >
                Email
              </label>
              <Input
                id="profile-email"
                name="email"
                type="email"
                value={initialEmail}
                readOnly
                aria-readonly="true"
                disabled
              />
              <p className="text-xs text-muted-foreground">
                Contact an administrator to change your email address.
              </p>
            </div>
          </div>

          {apiError && (
            <div
              role="alert"
              className="rounded-md border border-destructive-border bg-destructive-bg px-3 py-2 text-sm text-destructive-fg"
            >
              {apiError}
            </div>
          )}

          {savedAt && !apiError && (
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Changes saved.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onReset}
              disabled={saving || !isDirty}
            >
              Discard
            </Button>
            <Button
              type="submit"
              loading={saving}
              disabled={saving || !isDirty}
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              Save changes
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}