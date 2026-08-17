import type { ComponentType } from 'react';
import {
  LayoutDashboard,
  Ticket,
  Users,
  FileText,
  LogOut,
  User,
  FolderOpen,
  Layers,
} from 'lucide-react';
import type { IconName } from './nav-config';

export const iconMap: Record<IconName, ComponentType<React.SVGProps<SVGSVGElement>>> = {
  LayoutDashboard,
  Ticket,
  Users,
  FileText,
  LogOut,
  User,
  FolderOpen,
  Layers,
};