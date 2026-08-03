'use client';

import React from 'react';

const LoadingState = ({ message = 'Loading...' }: { message?: string }) => {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-current" />
      <p className="mt-4 text-sm text-muted-foreground">{message}</p>
    </div>
  );
};

export { LoadingState };
