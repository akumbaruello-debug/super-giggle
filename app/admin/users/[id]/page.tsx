'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { LoadingState } from '@/components/common/LoadingState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Badge } from '@/components/ui/Badge';

type User = {
  id: string;
  full_name: string;
  email: string;
  role: 'ADMIN' | 'USER';
  division_id?: string;
  status: 'ACTIVE' | 'BANNED' | 'PENDING_INVITATION' | 'DELETED';
  division_name?: string;
  created_at: string;
};

function UserDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/users/${id}`);
        if (!res.ok) {
          throw new Error('Failed to fetch user details');
        }
        const data = await res.json();
        setUser(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch user');
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [id]);

  const handleBack = () => {
    router.push('/admin/users');
  };

  const handleRetry = () => {
    window.location.reload();
  };

  if (loading) {
    return <LoadingState message="Loading user details..." />;
  }

  if (error) {
    return <ErrorState message={`Error: ${error}`} onRetry={handleRetry} />;
  }

  if (!user) {
    return <ErrorState message="User Not Found: The user you are looking for does not exist." onRetry={handleBack} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">User Details</h1>
        <Button variant="outline" onClick={handleBack}>
          Back
        </Button>
      </div>

      <div className="grid gap-4">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium uppercase">Name</span>
          <p className="text-lg font-semibold">{user.full_name}</p>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium uppercase">Email</span>
          <p className="text-lg font-semibold">{user.email}</p>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium uppercase">Role</span>
          <Badge variant="outline" className={`text-xs ${user.role === 'ADMIN' ? 'role-admin' : 'role-user'}`}>{user.role}</Badge>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium uppercase">Status</span>
          <Badge variant="outline" className={`text-xs ${getStatusColor(user.status)}`}>{user.status}</Badge>
        </div>

        {user.division_name && (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium uppercase">Division</span>
            <p className="text-lg font-semibold">{user.division_name}</p>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium uppercase">Created At</span>
          <p className="text-lg font-semibold">{new Date(user.created_at).toLocaleDateString()}</p>
        </div>
      </div>
    </div>
  );
}

function getStatusColor(status: string) {
  switch (status) {
    case 'ACTIVE':
      return 'user-active';
    case 'BANNED':
      return 'user-banned';
    case 'DELETED':
      return 'user-deleted';
    default:
      return 'user-pending';
  }
}

export default UserDetailPage;