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

const BarChart: React.FC<BarChartProps> = ({ data, className, title }) => {
  if (!data || data.length === 0) {
    return (
      <div className={cn('py-6 text-center text-sm text-muted-foreground', className)}>
        No data available
      </div>
    );
  }

  const maxCount = Math.max(...data.map((d) => d.count), 1);

  return (
    <div className={cn('px-5 py-4', className)}>
      <div className="space-y-3">
        {data.map((item) => {
          const percentage = (item.count / maxCount) * 100;
          return (
            <div key={item.label} className="space-y-1.5">
              <div className="flex justify-between items-center text-sm">
                <span className="font-medium text-foreground truncate max-w-[120px]">{item.label}</span>
                <span className="tabular-nums font-medium text-foreground">{item.count}</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300 bg-primary"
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
