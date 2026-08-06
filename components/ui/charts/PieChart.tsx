'use client';

import React, { useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';

interface ChartDataPoint {
  label: string;
  count: number;
}

interface Segment {
  label: string;
  index: number;
  startAngle: number;
  endAngle: number;
  percentage: number;
  count: number;
}

interface PieChartProps {
  data: ChartDataPoint[];
  title: string;
  className?: string;
}

const PieChart: React.FC<PieChartProps> = ({ data, title, className }) => {
  const total = data.reduce((sum, d) => sum + d.count, 0);

  const colors = [
    'bg-blue-500',
    'bg-green-500',
    'bg-red-500',
    'bg-yellow-500',
    'bg-purple-500',
    'bg-pink-500',
    'bg-indigo-500',
    'bg-orange-500'
  ];

  const segments: Segment[] = useMemo(() => {
    if (!data || data.length === 0) return [];

    const result: Segment[] = [];
    let cumulative = 0;

    for (let i = 0; i < data.length; i++) {
      const percentage = (data[i].count / total) * 100;
      const startAngle = cumulative * 3.6;
      const endAngle = (cumulative + percentage) * 3.6;

      result.push({
        label: data[i].label,
        index: i,
        startAngle,
        endAngle,
        percentage,
        count: data[i].count
      });

      cumulative += percentage;
    }

    return result;
  }, [data, total]);

  if (!data || data.length === 0 || segments.length === 0) {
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

  const segmentPaths = segments.map((seg) => {
    const x1 = 50 + 40 * Math.cos((Math.PI * seg.startAngle) / 180);
    const y1 = 50 + 40 * Math.sin((Math.PI * seg.startAngle) / 180);
    const x2 = 50 + 40 * Math.cos((Math.PI * seg.endAngle) / 180);
    const y2 = 50 + 40 * Math.sin((Math.PI * seg.endAngle) / 180);

    const largeArcFlag = seg.percentage > 50 ? 1 : 0;

    const pathData = `M 50 50 L ${x1} ${y1} A 40 40 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;

    return (
      <path
        key={seg.label}
        d={pathData}
        className={`${colors[seg.index % colors.length]} transition-all duration-300`}
        stroke="white"
        strokeWidth="2"
      />
    );
  });

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col md:flex-row items-center space-y-4 md:space-y-0 md:space-x-6">
          <div className="relative w-32 h-32">
            <svg viewBox="0 0 100 100" className="transform -rotate-90 w-full h-full">
              {segmentPaths}
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-2xl font-bold">{total}</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
            {segments.map((seg) => (
              <div key={seg.label} className="flex items-center space-x-2 text-sm">
                <div className={`w-3 h-3 rounded-full ${colors[seg.index % colors.length]}`} />
                <span className="flex-1 truncate">{seg.label}</span>
                <span className="font-medium">{seg.count}</span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default PieChart;