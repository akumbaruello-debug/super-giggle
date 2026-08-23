'use client';

import React, { useMemo } from 'react';
import { cn } from '@/lib/utils';

interface ChartDataPoint {
  month: string;
  count: number;
}

interface LineChartProps {
  data: ChartDataPoint[];
  className?: string;
  title?: string;
}

// Chart geometry — matches the reference design (Admin dashboard.html)
const WIDTH = 700;
const HEIGHT = 220;
const PADDING_X = 30;
const BASELINE_Y = 190;
const TOP_MARGIN = 20;

const GRIDLINE_YS = [40, 90, 140];

const GRADIENT_ID = 'line-chart-area-gradient';

const LineChart: React.FC<LineChartProps> = ({ data, className }) => {
  const points = useMemo(() => {
    if (!data || data.length === 0) return [];

    const maxCount = Math.max(...data.map((d) => d.count), 1);
    const minCount = Math.min(...data.map((d) => d.count), 0);
    const range = maxCount - minCount || 1;

    return data.map((item, index) => ({
      ...item,
      x:
        PADDING_X +
        (index / Math.max(data.length - 1, 1)) *
          (WIDTH - PADDING_X * 2),
      y:
        BASELINE_Y -
        TOP_MARGIN / 2 -
        ((item.count - minCount) / range) * (BASELINE_Y - TOP_MARGIN * 2),
    }));
  }, [data]);

  if (!data || data.length === 0 || points.length === 0) {
    return (
      <div className={cn('py-6 text-center text-sm text-muted-foreground', className)}>
        No data available
      </div>
    );
  }

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
    .join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${BASELINE_Y} L ${points[0].x} ${BASELINE_Y} Z`;

  return (
    <div className={cn('', className)}>
      <div className="relative w-full">
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="h-auto w-full">
          <defs>
            <linearGradient id={GRADIENT_ID} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.22" />
              <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Y-axis gridlines */}
          {GRIDLINE_YS.map((y) => (
            <line
              key={y}
              x1="0"
              y1={y}
              x2={WIDTH}
              y2={y}
              stroke="rgb(var(--border))"
              strokeWidth="1"
            />
          ))}
          {/* Baseline */}
          <line
            x1="0"
            y1={BASELINE_Y}
            x2={WIDTH}
            y2={BASELINE_Y}
            stroke="rgb(var(--border-strong))"
            strokeWidth="1"
          />

          {/* Area fill */}
          <path d={areaPath} fill={`url(#${GRADIENT_ID})`} />

          {/* Trend line */}
          <path
            d={linePath}
            fill="none"
            stroke="var(--color-primary)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Data point dots */}
          {points.map((point) => (
            <circle
              key={`${point.month}-${point.x}`}
              cx={point.x}
              cy={point.y}
              r="4"
              fill="var(--chart-dot-fill)"
              stroke="var(--color-primary)"
              strokeWidth="2"
            />
          ))}
        </svg>

        {/* X-axis labels centered under each point */}
        <div className="relative mt-2 h-4 text-[11px] text-muted-foreground">
          {points.map((point) => (
            <span
              key={`${point.month}-label-${point.x}`}
              className="absolute -translate-x-1/2 whitespace-nowrap"
              style={{ left: `${(point.x / WIDTH) * 100}%` }}
            >
              {point.month}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default LineChart;
