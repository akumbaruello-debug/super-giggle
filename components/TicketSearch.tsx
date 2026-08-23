'use client';

import React from 'react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useLocale } from '@/lib/i18n/LocaleProvider';

type TicketSearchProps = {
  value: string;
  onChange: (value: string) => void;
  onSearch: () => void;
  placeholder?: string;
  className?: string;
};

export const TicketSearch: React.FC<TicketSearchProps> = ({
  value,
  onChange,
  onSearch,
  placeholder,
  className = '',
}) => {
  const { t } = useLocale();
  return (
    <div className={`flex gap-2 ${className}`}>
      <Input
        type="text"
        placeholder={placeholder ?? t('common.search')}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1"
      />
      <Button onClick={onSearch}>{t('common.search')}</Button>
    </div>
  );
};
