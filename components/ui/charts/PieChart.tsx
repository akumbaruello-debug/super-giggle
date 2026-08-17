'use client';

import React, { useMemo } from 'react';
import { cn } from '@/lib/utils';

interface ChartDataPoint {
  key?: string;
  label: string;
  count: number;
}

interface Segment {
  label: string;
  key?: string;
  index: number;
  startAngle: number;
  endAngle: number;
  percentage: number;
  count: number;
}

interface PieChartProps {
  data: ChartDataPoint[];
  className?: string;
  title?: string;
}

const DEFAULT_STATUS_COLOR = 'var(--color-primary)';

const STATUS_COLORS: Record<string, string> = {
  OPEN: 'var(--color-info)',
  PROCESS: 'var(--color-warning)',
  DONE: 'var(--color-success)',
  REJECTED: 'var(--color-destructive)',
};

function getStatusColor(key?: string): string {
  if (!key) return DEFAULT_STATUS_COLOR;
  return STATUS_COLORS[key] ?? DEFAULT_STATUS_COLOR;
}

const PieChart: React.FC<PieChartProps> = ({ data, className, title }) => {
  const total = data.reduce((sum, d) => sum + d.count, 0);

  const segments: Segment[] = useMemo(() => {
    if (!data || data.length === 0) return [];

    const result: Segment[] = [];
    let cumulative = 0;

    for (let i = 0; i < data.length; i++) {
      const count = data[i].count;
      const percentage = total > 0 ? (count / total) * 100 : 0;
      const startAngle = cumulative * 3.6;
      const endAngle = (cumulative + percentage) * 3.6;

      result.push({
        label: data[i].label,
        key: data[i].key,
        index: i,
        startAngle,
        endAngle,
        percentage,
        count,
      });

      cumulative += percentage;
    }

    return result;
  }, [data, total]);

  if (!data || data.length === 0 || segments.length === 0) {
    return (
      <div className={cn('py-6 text-center text-sm text-muted-foreground', className)}>
        No data available
      </div>
    );
  }

  const segmentPaths = segments.map((seg) => {
    const x1 = 50 + 40 * Math.cos((Math.PI * seg.startAngle) / 180);
    const y1 = 50 + 40 * Math.sin((Math.PI * seg.startAngle) / 180);
    const x2 = 50 + 40 * Math.cos((Math.PI * seg.endAngle) / 180);
    const y2 = 50 + 40 * Math.sin((Math.PI * seg.endAngle) / 180);

    const largeArcFlag = seg.percentage > 50 ? 1 : 0;

    const pathData = `M 50 50 L ${x1} ${y1} A 40 40 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;

    const fillColor = getStatusColor(seg.key);

    return (
      <path
        key={seg.key ?? seg.label}
        d={pathData}
        fill={fillColor}
        stroke="white"
        strokeWidth="2"
        className="transition-all duration-300"
      />
    );
  });

  return (
    <div className={cn('p-5', className)}>
      <div className="flex flex-col md:flex-row items-center gap-4 md:gap-6">
        <div className="relative h-32 w-32 shrink-0">
          <svg viewBox="0 0 100 100" className="transform -rotate-90 w-full h-full">
            {segmentPaths}
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-2xl font-semibold tabular-nums text-foreground">{total}</span>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 max-h-48 w-full overflow-y-auto">
          {segments.map((seg) => {
            const color = getStatusColor(seg.key);
            return (
              <div key={seg.key ?? seg.label} className="flex items-center gap-2 text-sm">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-sm"
                  style={{ backgroundColor: color }}
                />
                <span className="flex-1 truncate text-foreground">{seg.label}</span>
                <span className="font-medium tabular-nums text-muted-foreground">{seg.count}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default PieChart;
