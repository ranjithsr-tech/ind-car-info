import React from 'react';

type BadgeVariant = 'fuel' | 'body' | 'status' | 'info' | 'success' | 'warning' | 'default';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
}

// Fuel type colours
const fuelColours: Record<string, string> = {
  Petrol: 'bg-blue-100 text-blue-800',
  'Petrol+CNG': 'bg-blue-100 text-blue-800',
  Diesel: 'bg-yellow-100 text-yellow-800',
  Electric: 'bg-green-100 text-green-800',
  CNG: 'bg-orange-100 text-orange-800',
  Hybrid: 'bg-teal-100 text-teal-800',
};

// Availability / launch status colours
const statusColours: Record<string, string> = {
  Available: 'bg-green-100 text-green-800',
  Discontinued: 'bg-red-100 text-red-800',
  Upcoming: 'bg-blue-100 text-blue-800',
  Confirmed: 'bg-green-100 text-green-800',
  Expected: 'bg-yellow-100 text-yellow-800',
  Rumoured: 'bg-gray-100 text-gray-700',
  Spied: 'bg-gray-100 text-gray-700',
};

// Fixed-variant colours
const variantColours: Record<BadgeVariant, string> = {
  fuel: 'bg-blue-100 text-blue-800',
  body: 'bg-gray-100 text-gray-700',
  status: 'bg-gray-100 text-gray-700',
  info: 'bg-blue-100 text-blue-800',
  success: 'bg-green-100 text-green-800',
  warning: 'bg-yellow-100 text-yellow-800',
  default: 'bg-gray-100 text-gray-700',
};

function resolveColour(label: string, variant: BadgeVariant): string {
  if (variant === 'fuel') {
    return fuelColours[label] ?? 'bg-blue-100 text-blue-800';
  }
  if (variant === 'body') {
    return 'bg-gray-100 text-gray-700';
  }
  if (variant === 'status') {
    return statusColours[label] ?? 'bg-gray-100 text-gray-700';
  }
  return variantColours[variant];
}

const Badge: React.FC<BadgeProps> = ({ label, variant = 'default' }) => {
  const colourClasses = resolveColour(label, variant);

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium leading-none ${colourClasses}`}
    >
      {label}
    </span>
  );
};

export default Badge;
