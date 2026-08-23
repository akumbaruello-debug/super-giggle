'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardHeader, CardTitle, CardDescription, CardBody } from '@/components/ui/Card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select';
import { LoadingState } from '@/components/common/LoadingState';
import { ErrorState } from '@/components/ui/ErrorState';
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog';
import { useNotification } from '@/hooks/useNotification';

type User = {
  id: string;
  full_name: string;
  email: string;
  role: 'ADMIN' | 'USER';
  division_id?: string | null;
  status: 'ACTIVE' | 'BANNED' | 'PENDING_INVITATION' | 'DELETED';
  division_name?: string;
  created_at: string;
};

type Division = {
  id: string;
  name: string;
};

function EditUserPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { addNotification } = useNotification();

  const [user, setUser] = useState<User | null>(null);
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'ADMIN' | 'USER'>('USER');
  const [divisionId, setDivisionId] = useState<string>('');
  const [statusValue, setStatusValue] = useState<'ACTIVE' | 'BANNED' | 'PENDING_INVITATION'>('ACTIVE');

  const [submitting, setSubmitting] = useState(false);
  const [resetPasswordConfirm, setResetPasswordConfirm] = useState(false);
  const [saveChangesConfirm, setSaveChangesConfirm] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [userRes, divisionsRes] = await Promise.all([
          fetch(`/api/users/${id}`),
          fetch('/api/divisions')
        ]);

        if (!userRes.ok) throw new Error('Failed to fetch user details');
        const userData = await userRes.json();
        if (!active) return;
        setUser(userData);

        setFullName(userData.full_name || '');
        setEmail(userData.email || '');
        setRole(userData.role || 'USER');
        setDivisionId(userData.division_id || '');
        setStatusValue(userData.status === 'DELETED' ? 'ACTIVE' : userData.status || 'ACTIVE');

        if (divisionsRes.ok) {
          const divData = await divisionsRes.json();
          setDivisions(Array.isArray(divData?.data) ? divData.data : []);
        }
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchData();
    return () => {
      active = false;
    };
  }, [id]);

  const handleSave = () => {
    if (!fullName.trim()) {
      addNotification('Error', 'Full name is required', 'error');
      return;
    }
    setSaveChangesConfirm(true);
  };

  const handleConfirmSave = async () => {
    setSaveChangesConfirm(false);
    setSubmitting(true);

    try {
      const res = await fetch(`/api/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName,
          role,
          division_id: divisionId || null,
          status: statusValue,
        })
      });

      if (res.ok) {
        addNotification('Success', 'User updated successfully', 'success');
        router.push(`/admin/users/${id}`);
      } else {
        const data = await res.json().catch(() => ({}));
        addNotification('Error', data.message || 'Failed to update user', 'error');
      }
    } catch (err) {
      addNotification('Error', err instanceof Error ? err.message : 'Failed to update user', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = () => {
    setResetPasswordConfirm(true);
  };

  const handleConfirmResetPassword = async () => {
    setResetPasswordConfirm(false);
    try {
      const res = await fetch(`/api/users/${id}/reset-password`, { method: 'POST' });
      if (res.ok) {
        addNotification('Success', 'Password reset email sent', 'success');
      } else {
        addNotification('Error', 'Failed to send reset email', 'error');
      }
    } catch {
      addNotification('Error', 'Failed to send reset email', 'error');
    }
  };

  const handleBan = async () => {
    const newStatus = statusValue === 'BANNED' ? 'ACTIVE' : 'BANNED';
    const endpoint = newStatus === 'BANNED' ? 'ban' : 'unban';
    try {
      const res = await fetch(`/api/users/${id}/${endpoint}`, { method: 'PUT' });
      if (res.ok) {
        setStatusValue(newStatus);
        addNotification('Success', newStatus === 'BANNED' ? 'User banned' : 'User unbanned', 'success');
      } else {
        addNotification('Error', 'Failed to update ban status', 'error');
      }
    } catch {
      addNotification('Error', 'Failed to update ban status', 'error');
    }
  };

  const handleBack = () => {
    router.push('/admin/users');
  };

  const handleBackToDetail = () => {
    router.push(`/admin/users/${id}`);
  };

  if (loading) {
    return <LoadingState message="Loading user details..." />;
  }

  if (error) {
    return <ErrorState message={`Error: ${error}`} onRetry={handleBack} />;
  }

  if (!user) {
    return <ErrorState message="User Not Found: The user you are looking for does not exist." onRetry={handleBack} />;
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center gap-3">
        <Button variant="outline" size="sm" onClick={handleBack} className="w-fit shrink-0">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All users
        </Button>
        <Button variant="outline" size="sm" onClick={handleBackToDetail} className="w-fit shrink-0">
          View details
        </Button>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold tracking-tight text-foreground">
            {user.full_name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Edit user account information and permissions
          </p>
        </div>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>User information</CardTitle>
          <CardDescription>Update user profile details and access permissions.</CardDescription>
        </CardHeader>
        <CardBody>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
            <div className="space-y-1.5">
              <label htmlFor="edit-user-full-name" className="text-sm font-medium">Full name</label>
              <Input
                id="edit-user-full-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. John Smith"
                maxLength={255}
                autoComplete="name"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-user-email" className="text-sm font-medium">Email</label>
              <Input id="edit-user-email" type="email" value={email} disabled readOnly />
              <p className="text-xs text-muted-foreground">Email cannot be changed from here.</p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-user-role" className="text-sm font-medium">Role</label>
              <Select value={role} onValueChange={(value) => setRole(value as 'ADMIN' | 'USER')}>
                <SelectTrigger id="edit-user-role">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ADMIN">Administrator</SelectItem>
                  <SelectItem value="USER">User</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-user-status" className="text-sm font-medium">Account status</label>
              <Select
                value={statusValue}
                onValueChange={(value) => setStatusValue(value as 'ACTIVE' | 'BANNED' | 'PENDING_INVITATION')}
              >
                <SelectTrigger id="edit-user-status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="BANNED">Banned</SelectItem>
                  <SelectItem value="PENDING_INVITATION">Pending invitation</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-user-division" className="text-sm font-medium">Division</label>
              {divisions.length > 0 ? (
                <Select value={divisionId || 'none'} onValueChange={(value) => setDivisionId(value === 'none' ? '' : value)}>
                  <SelectTrigger id="edit-user-division">
                    <SelectValue placeholder="Not assigned" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Not assigned</SelectItem>
                    {divisions.map((d) => (
                      <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <p className="text-sm text-muted-foreground">No divisions configured</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-user-created" className="text-sm font-medium">Joined date</label>
              <Input id="edit-user-created" type="text" value={new Date(user.created_at).toLocaleDateString()} disabled readOnly />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-border-strong pt-5">
            <Button variant="outline" onClick={handleBack} disabled={submitting}>
              Cancel
            </Button>
            <Button variant="outline" onClick={handleResetPassword}>
              Reset Password
            </Button>
            <Button
              variant={statusValue === 'BANNED' ? 'default' : 'destructive'}
              onClick={handleBan}
            >
              {statusValue === 'BANNED' ? 'Unban User' : 'Ban User'}
            </Button>
            <Button onClick={handleSave} disabled={submitting} loading={submitting}>
              Save changes
            </Button>
          </div>
        </CardBody>
      </Card>

      <ConfirmationDialog
        open={saveChangesConfirm}
        onOpenChange={setSaveChangesConfirm}
        title="Save Changes"
        description="Are you sure you want to save changes to this user?"
        confirmLabel="Save"
        onConfirm={handleConfirmSave}
      />

      <ConfirmationDialog
        open={resetPasswordConfirm}
        onOpenChange={setResetPasswordConfirm}
        title="Reset Password"
        description="A password reset email will be sent to this user."
        confirmLabel="Send Reset"
        onConfirm={handleConfirmResetPassword}
      />
    </div>
  );
}

export default EditUserPage;