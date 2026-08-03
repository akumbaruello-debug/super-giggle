import React from "react";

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
    <section className={`bg-white shadow p-4 mb-6 rounded ${className}`}>
      <header className="border-b pb-2 mb-4">
        <h2 className="text-xl font-semibold text-gray-800">{title}</h2>
      </header>
      <div>{children}</div>
    </section>
  );
};

export default DashboardSection;