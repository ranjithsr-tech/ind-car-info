import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Brand } from '@/types';
import { getBrandUrl, monogram } from '@/utils/carHelpers';
import { pluralise } from '@/utils/format';

/** Brand logo if a licensed URL exists, otherwise a monogram. */
export const BrandMark: React.FC<{ brand: Brand; size?: 'sm' | 'lg' }> = ({ brand, size = 'sm' }) => {
  const [broken, setBroken] = useState(false);
  const dim = size === 'lg' ? 'h-20 w-20 text-2xl' : 'h-12 w-12 text-base';
  if (brand.logoUrl && !broken) {
    return <img src={brand.logoUrl} alt={`${brand.name} logo`} loading="lazy" onError={() => setBroken(true)} className={`${dim} object-contain`} />;
  }
  return (
    <span aria-hidden="true" className={`${dim} flex items-center justify-center rounded-full bg-primary-900 font-bold tracking-wide text-white`}>
      {monogram(brand.name)}
    </span>
  );
};

const BrandTile: React.FC<{ brand: Brand; modelCount: number }> = ({ brand, modelCount }) => (
  <Link to={getBrandUrl(brand.slug)} className="group flex flex-col items-center gap-2 rounded-xl border border-border bg-white p-4 text-center transition hover:border-accent hover:shadow-card">
    <BrandMark brand={brand} />
    <span className="text-sm font-semibold leading-tight text-text-primary group-hover:text-accent">{brand.name}</span>
    <span className="text-xs text-text-muted">{pluralise(modelCount, 'model')}</span>
  </Link>
);

export default BrandTile;
