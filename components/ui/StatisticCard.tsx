import React from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "./Card";

interface StatisticCardProps {
  title: string;
  description?: string;
  value: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

const StatisticCard: React.FC<StatisticCardProps> = ({
  title,
  description,
  value,
  footer,
  className
}) => {
  return (
    <Card className={`bg-light-blue text-dark ${className}`}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        <div className="text-4xl font-bold">{value}</div>
      </CardContent>
      {footer && <div className="p-4 border-t">{footer}</div>}
    </Card>
  );
};

export default StatisticCard;