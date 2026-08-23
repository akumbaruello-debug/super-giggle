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
  dashLength: number;
  dashOffset: number;
  percentage: number;
  count: number;
}

interface PieChartProps {
  data: ChartDataPoint[];
  className?: string;
  title?: string;
}

const DEFAULT_STATUS_COLOR = 'var(--color-primary)';

// Segment colors keyed by status or priority enum value.
const SEGMENT_COLORS: Record<string, string> = {
  OPEN: 'var(--color-info)',
  PROCESS: 'var(--color-warning)',
  DONE: 'var(--color-success)',
  REJECTED: 'var(--color-destructive)',
  LOW: 'var(--color-success)',
  MEDIUM: 'var(--color-info)',
  HIGH: 'var(--color-warning)',
  URGENT: 'var(--color-destructive)',
};

function getStatusColor(key?: string): string {
  if (!key) return DEFAULT_STATUS_COLOR;
  return SEGMENT_COLORS[key] ?? DEFAULT_STATUS_COLOR;
}

// Donut geometry — matches the reference design (Admin dashboard.html)
const RADIUS = 48;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const PieChart: React.FC<PieChartProps> = ({ data, className }) => {
  const total = data.reduce((sum, d) => sum + d.count, 0);

  const segments: Segment[] = useMemo(() => {
    if (!data || data.length === 0 || total === 0) return [];

    const result: Segment[] = [];
    let accumulated = 0;

    for (const point of data) {
      if (point.count <= 0) continue;
      const fraction = point.count / total;
      const dashLength = fraction * CIRCUMFERENCE;

      result.push({
        label: point.label,
        key: point.key,
        dashLength,
        // Negative offset advances clockwise from the top of the circle
        dashOffset: -accumulated,
        percentage: fraction * 100,
        count: point.count,
      });

      accumulated += dashLength;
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

  return (
    <div className={cn('', className)}>
      <div className="flex flex-col items-center gap-6 md:flex-row">
        <div className="relative h-32 w-32 shrink-0">
          <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
            {/* Background track */}
            <circle
              cx="64"
              cy="64"
              r={RADIUS}
              fill="none"
              stroke="rgb(var(--muted))"
              strokeWidth="18"
            />
            {/* Status segments */}
            {segments.map((seg) => (
              <circle
                key={seg.key ?? seg.label}
                cx="64"
                cy="64"
                r={RADIUS}
                fill="none"
                stroke={getStatusColor(seg.key)}
                strokeWidth="18"
                strokeLinecap="butt"
                strokeDasharray={`${seg.dashLength} ${CIRCUMFERENCE - seg.dashLength}`}
                strokeDashoffset={seg.dashOffset}
                className="transition-all duration-300 ease-in-out"
              />
            ))}
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-[22px] font-semibold tabular-nums text-foreground">
              {total}
            </span>
          </div>
        </div>
        <div className="pie-legend grid w-full max-w-xs grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2 md:max-w-none">
          {segments.map((seg) => {
            const color = getStatusColor(seg.key);
            return (
              <div key={seg.key ?? seg.label} className="flex items-center gap-2 text-sm">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-sm"
                  style={{ backgroundColor: color }}
                  aria-hidden="true"
                />
                <span className="flex-1 truncate text-foreground">{seg.label}</span>
                <span className="font-medium tabular-nums text-muted-foreground">
                  {seg.count}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default PieChart;
