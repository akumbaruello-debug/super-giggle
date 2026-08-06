'use client';

import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';

interface ChartDataPoint {
  month: string;
  count: number;
}

interface LineChartProps {
  data: ChartDataPoint[];
  title: string;
  className?: string;
}

const LineChart: React.FC<LineChartProps> = ({ data, title, className }) => {
  if (!data || data.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">No data available</div>
        </CardContent>
      </Card>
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
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="relative w-full aspect-square max-h-64">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full">
            <defs>
              <linearGradient id="areaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="rgb(59 130 246)" stopOpacity="0.3" />
                <stop offset="100%" stopColor="rgb(59 130 246)" stopOpacity="0.05" />
              </linearGradient>
            </defs>
            <path d={areaPath} fill="url(#areaGradient)" />
            <path d={linePath} fill="none" stroke="rgb(59 130 246)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            {points.map((point, index) => (
              <circle
                key={index}
                cx={point.x}
                cy={point.y}
                r="3"
                fill="white"
                stroke="rgb(59 130 246)"
                strokeWidth="2"
              />
            ))}
          </svg>
        </div>
        <div className="flex justify-between mt-2 text-xs text-muted-foreground">
          <span>{data[0]?.month}</span>
          <span>{data[data.length - 1]?.month}</span>
        </div>
      </CardContent>
    </Card>
  );
};

export default LineChart;