import React from 'react';

interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`gl-shimmer rounded-2xl bg-card2 border border-line ${className}`}
  />
);

export const DashboardSkeleton: React.FC = () => (
  <div
    aria-busy="true"
    aria-label="Loading dashboard"
    className="space-y-4 w-full max-w-[1600px] mx-auto px-1 sm:px-2 pb-12"
  >
    {/* Hero card placeholder */}
    <Skeleton className="h-44 sm:h-48 w-full rounded-3xl" />
    {/* Net worth card placeholder */}
    <Skeleton className="h-32 w-full rounded-3xl" />
    {/* Accounts card placeholder */}
    <Skeleton className="h-40 w-full rounded-3xl" />
  </div>
);

export const PageSkeleton: React.FC = () => (
  <div className="space-y-5 p-2 sm:p-4">
    <Skeleton className="h-7 w-48 rounded-xl" />
    <Skeleton className="h-40 rounded-card" />
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <Skeleton className="h-28 rounded-card" />
      <Skeleton className="h-28 rounded-card" />
      <Skeleton className="h-28 rounded-card" />
    </div>
    <Skeleton className="h-64 rounded-card" />
  </div>
);
