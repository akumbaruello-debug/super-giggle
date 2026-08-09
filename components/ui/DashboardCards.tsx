'use client';

import React from 'react';
import StatisticCard from './StatisticCard';

interface DashboardCard {
  title: string;
  value: number;
  description?: string;
  className?: string;
}

interface DashboardCardsProps {
  cards: DashboardCard[];
}

const DashboardCards: React.FC<DashboardCardsProps> = ({ cards }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {cards.map((card, index) => (
        <StatisticCard
          key={index}
          title={card.title}
          description={card.description}
          value={card.value}
          className={card.className}
        />
      ))}
    </div>
  );
};

export default DashboardCards;