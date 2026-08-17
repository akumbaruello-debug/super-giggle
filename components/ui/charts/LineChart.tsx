'use client';

import React from 'react';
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

const LineChart: React.FC<LineChartProps> = ({ data, className, title }) => {
  if (!data || data.length === 0) {
    return (
      <div className={cn('py-6 text-center text-sm text-muted-foreground', className)}>
        No data available
      </div>
    );
  }

  const maxValue = Math.max(...data.map(d => d.count), 1);
  const minValue = Math.min(...data.map(d => d.count), 0);
  const range = maxValue - minValue || 1;

  const width = 100;
  const height = 100;
  const padding = 10;

  const points = data.map((item, index) => {
    const x = padding + (index / (data.length - 1 || 1)) * (width - 2 * padding);
    const y = height - padding - ((item.count - minValue) / range) * (height - 2 * padding);
    return { x, y, ...item };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`;

  return (
    <div className={cn('px-5 py-4', className)}>
      <div className="relative w-full aspect-[2/1] max-h-64">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full">
          <defs>
            <linearGradient id="areaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.18" />
              <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <path d={areaPath} fill="url(#areaGradient)" />
          <path d={linePath} fill="none" stroke="var(--color-primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {points.map((point, index) => (
            <circle
              key={index}
              cx={point.x}
              cy={point.y}
              r="2"
              fill="white"
              stroke="var(--color-primary)"
              strokeWidth="1.5"
            />
          ))}
        </svg>
      </div>
      <div className="flex justify-between mt-2 text-xs text-muted-foreground">
        <span>{data[0]?.month}</span>
        <span>{data[data.length - 1]?.month}</span>
      </div>
    </div>
  );
};

export default LineChart;
