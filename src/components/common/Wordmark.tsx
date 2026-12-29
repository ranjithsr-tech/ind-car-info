import React from 'react';
import { BRAND_PARTS } from '@/constants/brand';

/** Brand wordmark: "Car" + accent-coloured "Loverz". Inherits font size/weight from className. */
const Wordmark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={className}>
    {BRAND_PARTS[0]}
    <span className="text-accent">{BRAND_PARTS[1]}</span>
  </span>
);

export default Wordmark;
