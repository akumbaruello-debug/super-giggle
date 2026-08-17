'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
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
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Edit User</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleBackToDetail}>
            View Details
          </Button>
          <Button variant="outline" onClick={handleBack}>
            Back
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="text-sm font-medium">Full Name</label>
          <Input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="John Doe"
            required
          />
        </div>

        <div>
          <label className="text-sm font-medium">Email</label>
          <Input
            type="email"
            value={email}
            disabled
          />
        </div>

        <div>
          <label className="text-sm font-medium">Role</label>
          <Select value={role} onValueChange={(value) => setRole(value as 'ADMIN' | 'USER')}>
            <SelectTrigger>
              <SelectValue placeholder="Select role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="USER">User</SelectItem>
              <SelectItem value="ADMIN">Admin</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-sm font-medium">Status</label>
          <Select
            value={statusValue}
            onValueChange={(value) => setStatusValue(value as 'ACTIVE' | 'BANNED' | 'PENDING_INVITATION')}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="BANNED">Banned</SelectItem>
              <SelectItem value="PENDING_INVITATION">Pending Invitation</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-sm font-medium">Division</label>
          {divisions.length > 0 ? (
            <Select value={divisionId || 'none'} onValueChange={(value) => setDivisionId(value === 'none' ? '' : value)}>
              <SelectTrigger>
                <SelectValue placeholder="No Division" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No Division</SelectItem>
                {divisions.map((d) => (
                  <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <p className="text-sm text-muted-foreground">No divisions configured</p>
          )}
        </div>

        <div>
          <label className="text-sm font-medium">Created</label>
          <p className="text-sm text-muted-foreground">
            {new Date(user.created_at).toLocaleDateString()}
          </p>
        </div>
      </div>

      <div className="flex gap-4 pt-4 border-t">
        <Button onClick={handleSave} disabled={submitting}>
          {submitting ? 'Saving...' : 'Save Changes'}
        </Button>
        <Button variant="outline" onClick={handleResetPassword}>
          Reset Password
        </Button>
        <Button variant={statusValue === 'BANNED' ? 'default' : 'destructive'} onClick={handleBan}>
          {statusValue === 'BANNED' ? 'Unban User' : 'Ban User'}
        </Button>
      </div>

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