import React from 'react';
import type { FuelType } from '@/types';

interface FuelBadgeProps {
  fuelType: FuelType;
  size?: 'sm' | 'md';
}

const colourMap: Record<FuelType, string> = {
  Petrol:      'bg-blue-100 text-blue-800',
  Diesel:      'bg-amber-100 text-amber-800',
  Electric:    'bg-green-100 text-green-800',
  CNG:         'bg-orange-100 text-orange-800',
  'Strong Hybrid': 'bg-teal-100 text-teal-800',
};

const sizeMap = {
  sm: 'px-1.5 py-0.5 text-xs',
  md: 'px-2.5 py-1 text-xs',
};

const FuelBadge: React.FC<FuelBadgeProps> = ({ fuelType, size = 'md' }) => {
  const colour = colourMap[fuelType] ?? 'bg-gray-100 text-gray-700';
  return (
    <span
      className={`inline-flex items-center rounded-full font-medium leading-none ${colour} ${sizeMap[size]}`}
    >
      {fuelType}
    </span>
  );
};

export default FuelBadge;
