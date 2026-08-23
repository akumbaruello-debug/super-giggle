'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface ChartDataPoint {
  label: string;
  count: number;
}

interface BarChartProps {
  data: ChartDataPoint[];
  className?: string;
  title?: string;
}

const BarChart: React.FC<BarChartProps> = ({ data, className }) => {
  if (!data || data.length === 0) {
    return (
      <div className={cn('py-6 text-center text-sm text-muted-foreground', className)}>
        No data available
      </div>
    );
  }

  const maxCount = Math.max(...data.map((d) => d.count), 1);

  return (
    <div className={cn('', className)}>
      <div className="space-y-3">
        {data.map((item) => {
          const percentage = (item.count / maxCount) * 100;
          return (
            <div key={item.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="max-w-[160px] truncate font-medium text-foreground">{item.label}</span>
                <span className="font-medium tabular-nums text-foreground">{item.count}</span>
              </div>
              <div
                className="h-2 w-full overflow-hidden rounded-full"
                style={{ background: 'var(--bar-track-bg)' }}
              >
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-300 ease-in-out"
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default BarChart;
