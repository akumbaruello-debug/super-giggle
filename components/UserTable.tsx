'use client';

import React from 'react';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { format } from 'date-fns';

type User = {
  id: string;
  full_name: string;
  email: string;
  role: 'ADMIN' | 'USER';
  division_id?: string;
  status: 'ACTIVE' | 'BANNED' | 'PENDING_INVITATION';
  created_at: string;
  division_name?: string;
};

type UserTableProps = {
  users: User[];
  onRoleChange?: (userId: string, role: 'ADMIN' | 'USER') => void;
  onBan?: (userId: string) => void;
  onUnban?: (userId: string) => void;
  onEdit?: (userId: string) => void;
  isCurrentUserId?: boolean;
};

const roleColors: Record<string, string> = {
  ADMIN: 'bg-purple-100 text-purple-800',
  USER: 'bg-blue-100 text-blue-800',
};

const statusColors: Record<string, string> = {
  ACTIVE: 'bg-green-100 text-green-800',
  BANNED: 'bg-red-100 text-red-800',
  PENDING_INVITATION: 'bg-yellow-100 text-yellow-800',
};

export const UserTable: React.FC<UserTableProps> = ({ users, onRoleChange, onBan, onUnban, onEdit, isCurrentUserId }) => {
  return (
    <div className="w-full overflow-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Division</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Created</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                No users found
              </TableCell>
            </TableRow>
          ) : (
            users.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="font-medium">{user.full_name}</TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>
                  <Badge variant="outline" className={`text-xs ${roleColors[user.role] || roleColors.USER}`}>
                    {user.role}
                  </Badge>
                </TableCell>
                <TableCell>{user.division_name || 'N/A'}</TableCell>
                <TableCell>
                  <Badge variant="outline" className={`text-xs ${statusColors[user.status] || statusColors.PENDING_INVITATION}`}>
                    {user.status}
                  </Badge>
                </TableCell>
                <TableCell>{format(new Date(user.created_at), 'MMM dd, yyyy')}</TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    {onEdit && (
                      <Button variant="ghost" size="sm" onClick={() => onEdit(user.id)}>
                        Edit
                      </Button>
                    )}
                    {user.status === 'ACTIVE' && onBan && !isCurrentUserId && (
                      <Button variant="ghost" size="sm" onClick={() => onBan(user.id)}>
                        Ban
                      </Button>
                    )}
                    {user.status === 'BANNED' && onUnban && !isCurrentUserId && (
                      <Button variant="ghost" size="sm" onClick={() => onUnban(user.id)}>
                        Unban
                      </Button>
                    )}
                    {onRoleChange && !isCurrentUserId && (
                      <select
                        className="h-8 text-xs border rounded px-2 py-1 bg-background"
                        value={user.role}
                        onChange={(e) => onRoleChange(user.id, e.target.value as 'ADMIN' | 'USER')}
                      >
                        <option value="USER">USER</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
};
