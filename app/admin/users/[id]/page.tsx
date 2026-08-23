'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, KeyRound, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardBody } from '@/components/ui/Card';
import { LoadingState } from '@/components/common/LoadingState';
import { ErrorState } from '@/components/ui/ErrorState';
import { formatDate } from '@/lib/ticketPresentation';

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

const ROLE_BADGE: Record<User['role'], string> = {
  ADMIN: 'role-admin',
  USER: 'role-user',
};

const ROLE_LABEL: Record<User['role'], string> = {
  ADMIN: 'Admin',
  USER: 'User',
};

const STATUS_BADGE: Record<User['status'], string> = {
  ACTIVE: 'user-active',
  BANNED: 'user-banned',
  PENDING_INVITATION: 'user-pending',
  DELETED: 'user-deleted',
};

const STATUS_LABEL: Record<User['status'], string> = {
  ACTIVE: 'Active',
  BANNED: 'Banned',
  PENDING_INVITATION: 'Pending invitation',
  DELETED: 'Deleted',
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
      <header className="flex flex-wrap items-center gap-3">
        <Button variant="outline" size="sm" onClick={handleBack} className="w-fit shrink-0">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          All users
        </Button>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold tracking-tight text-foreground">
            {user.full_name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">User profile and account information</p>
        </div>
      </header>

      <div className="detail-grid !gap-5">
        {/* Main column */}
        <div className="flex min-w-0 flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>User information</CardTitle>
              <CardDescription>Basic profile details.</CardDescription>
            </CardHeader>
            <CardBody>
              <dl className="text-sm">
                <div className="detail-row">
                  <dt>Full name</dt>
                  <dd className="text-right font-medium text-foreground">{user.full_name}</dd>
                </div>
                <div className="detail-row">
                  <dt>Email</dt>
                  <dd className="text-right text-foreground">{user.email}</dd>
                </div>
                <div className="detail-row">
                  <dt>Role</dt>
                  <dd>
                    <span className={`badge ${ROLE_BADGE[user.role] ?? 'role-user'}`}>
                      {ROLE_LABEL[user.role] ?? user.role}
                    </span>
                  </dd>
                </div>
                <div className="detail-row">
                  <dt>Division</dt>
                  <dd className="text-right font-medium text-foreground">
                    {user.division_name || (
                      <span className="font-normal text-muted-foreground">Not assigned</span>
                    )}
                  </dd>
                </div>
                <div className="detail-row">
                  <dt>Status</dt>
                  <dd>
                    <span className={`badge ${STATUS_BADGE[user.status] ?? 'user-pending'}`}>
                      {STATUS_LABEL[user.status] ?? user.status}
                    </span>
                  </dd>
                </div>
                <div className="detail-row">
                  <dt>Joined</dt>
                  <dd className="text-right font-medium tabular-nums text-foreground">
                    {formatDate(user.created_at)}
                  </dd>
                </div>
              </dl>
            </CardBody>
          </Card>
        </div>

        {/* Sidebar */}
        <aside className="flex min-w-0 flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Actions</CardTitle>
              <CardDescription>Manage this user&apos;s account.</CardDescription>
            </CardHeader>
            <CardBody className="flex flex-col gap-3">
              <Button asChild size="sm">
                <Link href={`/admin/users/${user.id}/edit`}>
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit user
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href={`/admin/users/${user.id}/edit`}>
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset password
                </Link>
              </Button>
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}

export default UserDetailPage;
