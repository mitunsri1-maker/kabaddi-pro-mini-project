import React from 'react';

export const DashboardSkeleton: React.FC = () => {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-16 rounded-xl bg-[#151E29] border border-white/[0.06]" />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-24 rounded-xl bg-[#151E29] border border-white/[0.06]" />
        ))}
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 h-72 rounded-xl bg-[#151E29] border border-white/[0.06]" />
        <div className="h-72 rounded-xl bg-[#151E29] border border-white/[0.06]" />
      </div>
    </div>
  );
};
