import Link from 'next/link';

interface AppSidebarHeaderProps {
  userRole?: 'ADMIN' | 'USER';
}

export function AppSidebarHeader({ userRole }: AppSidebarHeaderProps) {
  return (
    <div className="sidebar-header">
      <div className="min-w-0 flex-1 overflow-hidden">
        <Link href="/" className="brand-title block truncate">
          IT Helpdesk
        </Link>
      </div>
      {userRole === 'ADMIN' && (
        <span className="admin-pill">Admin</span>
      )}
    </div>
  );
}
