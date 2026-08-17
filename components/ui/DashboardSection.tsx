import React from "react";
import { cn } from "@/lib/utils";

interface DashboardSectionProps {
  title: string;
  children: React.ReactNode;
  className?: string;
}

const DashboardSection: React.FC<DashboardSectionProps> = ({
  title,
  children,
  className
}) => {
  return (
    <section className={cn("bg-card shadow border rounded-lg p-4 mb-6", className)}>
      <header className="border-b pb-2 mb-4">
        <h2 className="text-xl font-semibold text-foreground">{title}</h2>
      </header>
      <div>{children}</div>
    </section>
  );
};

export default DashboardSection;