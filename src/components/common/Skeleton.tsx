import React from 'react';

interface SkeletonProps {
  className?: string;
  width?: string | number;
  height?: string | number;
  rounded?: boolean;
}

const Skeleton: React.FC<SkeletonProps> = ({
  className = '',
  width,
  height,
  rounded = false,
}) => {
  const style: React.CSSProperties = {
    width: typeof width === 'number' ? `${width}px` : width,
    height: typeof height === 'number' ? `${height}px` : height,
  };

  return (
    <div
      className={`animate-pulse bg-gray-200 ${rounded ? 'rounded-full' : 'rounded-md'} ${className}`}
      style={style}
      aria-hidden="true"
    />
  );
};

export const SkeletonCard: React.FC = () => (
  <div className="bg-surface rounded-card shadow-card overflow-hidden" aria-hidden="true">
    {/* Image area */}
    <Skeleton className="w-full" height={200} rounded={false} />

    <div className="p-4 space-y-3">
      {/* Brand + badge row */}
      <div className="flex items-center justify-between">
        <Skeleton width={80} height={16} />
        <Skeleton width={56} height={20} rounded />
      </div>

      {/* Model name */}
      <Skeleton width="70%" height={22} />

      {/* Two detail lines */}
      <div className="space-y-2">
        <Skeleton width="90%" height={14} />
        <Skeleton width="60%" height={14} />
      </div>

      {/* Price + button row */}
      <div className="flex items-center justify-between pt-1">
        <Skeleton width={100} height={20} />
        <Skeleton width={80} height={36} />
      </div>
    </div>
  </div>
);

export default Skeleton;
