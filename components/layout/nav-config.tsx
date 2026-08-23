export type IconName =
  | 'LayoutDashboard'
  | 'Ticket'
  | 'Users'
  | 'FileText'
  | 'LogOut'
  | 'User'
  | 'FolderOpen'
  | 'Layers';

export type NavItem = {
  title: string;
  href: string;
  icon: IconName;
  adminOnly?: boolean;
  exactMatch?: boolean;
};

export type NavSection = {
  label?: string;
  items: NavItem[];
};

export const adminNavSections: NavSection[] = [
  {
    items: [
      { title: 'Dashboard', href: '/dashboard', icon: 'LayoutDashboard', exactMatch: true },
      { title: 'My Tickets', href: '/dashboard/tickets', icon: 'Ticket' },
    ],
  },
  {
    label: 'ADMIN',
    items: [
      { title: 'Admin Overview', href: '/admin/dashboard', icon: 'LayoutDashboard', exactMatch: true },
      { title: 'Users', href: '/admin/users', icon: 'Users', adminOnly: true },
      { title: 'Divisions', href: '/admin/divisions', icon: 'Layers', adminOnly: true },
      { title: 'Tickets', href: '/admin/tickets', icon: 'Ticket', adminOnly: true },
    ],
  },
  {
    items: [
      { title: 'Logout', href: '/logout', icon: 'LogOut' },
    ],
  },
];

export const userNavSections: NavSection[] = [
  {
    items: [
      { title: 'Dashboard', href: '/dashboard', icon: 'LayoutDashboard', exactMatch: true },
      { title: 'My Tickets', href: '/dashboard/tickets', icon: 'Ticket' },
    ],
  },
  {
    items: [
      { title: 'Logout', href: '/logout', icon: 'LogOut' },
    ],
  },
];