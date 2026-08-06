import React from 'react';

export default function TicketsLayout({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col lg:flex-row">{children}</div>;
}
