'use client';

import React, { useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/utils';

type PresetKey = '7d' | '30d' | '90d' | 'all';

const PRESETS: { key: PresetKey; label: string; days?: number }[] = [
  { key: '7d', label: 'Last 7 days', days: 7 },
  { key: '30d', label: 'Last 30 days', days: 30 },
  { key: '90d', label: 'Last 90 days', days: 90 },
  { key: 'all', label: 'All time' },
];

function toDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function presetRange(days: number): { from: string; to: string } {
  const to = new Date();
  const from = new Date();
  from.setDate(to.getDate() - (days - 1));
  return { from: toDateInputValue(from), to: toDateInputValue(to) };
}

const DashboardFilters: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const fromParam = searchParams.get('from') ?? '';
  const toParam = searchParams.get('to') ?? '';
  const isAllTime = searchParams.get('range') === 'all';

  const [customFrom, setCustomFrom] = useState(fromParam);
  const [customTo, setCustomTo] = useState(toParam);
  const [customOpen, setCustomOpen] = useState(false);

  const activeKey: PresetKey | 'custom' | null = useMemo(() => {
    if (isAllTime) return 'all';
    if (!fromParam && !toParam) return '30d';
    if (!fromParam || !toParam) return null;
    for (const preset of PRESETS) {
      if (!preset.days) continue;
      const range = presetRange(preset.days);
      if (range.from === fromParam && range.to === toParam) return preset.key;
    }
    return 'custom';
  }, [fromParam, toParam, isAllTime]);

  const applyRange = (params: { from?: string; to?: string; all?: boolean }) => {
    const next = new URLSearchParams();
    if (params.all) {
      next.set('range', 'all');
    } else if (params.from && params.to) {
      next.set('from', params.from);
      next.set('to', params.to);
    }
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  };

  const customValid =
    Boolean(customFrom) &&
    Boolean(customTo) &&
    customFrom <= customTo;

  const handleCustomApply = () => {
    if (!customValid) return;
    setCustomOpen(false);
    applyRange({ from: customFrom, to: customTo });
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Period
      </span>
      {PRESETS.map((preset) => (
        <Button
          key={preset.key}
          type="button"
          variant={activeKey === preset.key ? 'default' : 'outline'}
          size="sm"
          className="h-8 px-3 text-xs"
          onClick={() =>
            preset.days
              ? applyRange(presetRange(preset.days))
              : applyRange({ all: true })
          }
        >
          {preset.label}
        </Button>
      ))}
      <Button
        type="button"
        variant={activeKey === 'custom' ? 'default' : 'outline'}
        size="sm"
        className="h-8 px-3 text-xs"
        aria-pressed={customOpen}
        onClick={() => setCustomOpen((open) => !open)}
      >
        Custom
      </Button>

      <div
        className={cn(
          'flex w-full flex-wrap items-center gap-2 sm:w-auto',
          !customOpen && 'hidden'
        )}
      >
        <Input
          type="date"
          value={customFrom}
          max={customTo || undefined}
          onChange={(e) => setCustomFrom(e.target.value)}
          className="h-8 w-[150px] text-xs"
          aria-label="Custom start date"
        />
        <span className="text-xs text-muted-foreground" aria-hidden="true">
          –
        </span>
        <Input
          type="date"
          value={customTo}
          min={customFrom || undefined}
          onChange={(e) => setCustomTo(e.target.value)}
          className="h-8 w-[150px] text-xs"
          aria-label="Custom end date"
        />
        <Button
          type="button"
          size="sm"
          className="h-8 px-3 text-xs"
          disabled={!customValid}
          onClick={handleCustomApply}
        >
          Apply
        </Button>
      </div>
    </div>
  );
};

export default DashboardFilters;
