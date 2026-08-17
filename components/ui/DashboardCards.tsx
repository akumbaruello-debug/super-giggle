'use client';

import React from 'react';
import StatisticCard from './StatisticCard';
import type { AccentTone } from './StatisticCard';

interface DashboardCard {
  title: string;
  value: number;
  description?: string;
  icon?: React.ReactNode;
  accent?: AccentTone;
}

interface DashboardCardsProps {
  cards: DashboardCard[];
}

const DashboardCards: React.FC<DashboardCardsProps> = ({ cards }) => {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-6">
      {cards.map((card, index) => (
        <StatisticCard
          key={`${card.title}-${index}`}
          title={card.title}
          description={card.description}
          value={card.value}
          icon={card.icon}
          accent={card.accent ?? 'primary'}
        />
      ))}
    </div>
  );
};

export default DashboardCards;