'use client';

import React from 'react';

const LoadingState = ({ message = 'Loading...' }: { message?: string }) => {
  return (
    // Canvas .loading + .spinner (primary-colored, 48px)
    <div className="loading">
      <div className="spinner" aria-hidden="true" />
      <p className="mt-4 text-sm text-muted-foreground">{message}</p>
    </div>
  );
};

export { LoadingState };
