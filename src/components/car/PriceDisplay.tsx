import React from 'react';
import { formatPrice, formatPriceRange } from '@/utils/format';

interface PriceDisplayProps {
  min: number | null;
  max: number | null;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}

const sizeMap = {
  sm: 'text-sm font-semibold',
  md: 'text-base font-semibold',
  lg: 'text-xl font-bold',
};

const labelSizeMap = {
  sm: 'text-xs',
  md: 'text-xs',
  lg: 'text-sm',
};

function getPriceText(min: number | null, max: number | null): string {
  if (min === null && max === null) return 'Price TBA';
  if (max === null) return `${formatPrice(min)} onwards`;
  if (min === null) return `Up to ${formatPrice(max)}`;
  if (min === max) return formatPrice(min);
  return formatPriceRange(min, max);
}

const PriceDisplay: React.FC<PriceDisplayProps> = ({
  min,
  max,
  label,
  size = 'md',
}) => {
  return (
    <div className="flex flex-col gap-0.5">
      {label && (
        <span className={`text-gray-500 ${labelSizeMap[size]}`}>{label}</span>
      )}
      <span className={`text-gray-900 ${sizeMap[size]}`}>
        {getPriceText(min, max)}
      </span>
    </div>
  );
};

export default PriceDisplay;
