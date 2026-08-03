'use client';

import React from 'react';
import { Button } from '@/components/ui/Button';

type UserActionsProps = {
  onInvite: () => void;
  onRefresh: () => void;
  totalCount: number;
};

export const UserActions: React.FC<UserActionsProps> = ({ onInvite, onRefresh, totalCount }) => {
  return (
    <div className="flex items-center justify-between">
      <div className="text-sm text-muted-foreground">
        Showing {totalCount} users
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRefresh}>
          Refresh
        </Button>
        <Button onClick={onInvite}>
          Invite User
        </Button>
      </div>
    </div>
  );
};
