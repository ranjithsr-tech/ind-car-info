import React, { useMemo } from 'react';
import type { Brand, BrandSegment } from '@/types';
import { brandRepository } from '@/repositories/BrandRepository';
import { usePageMeta } from '@/hooks/usePageMeta';
import Breadcrumb from '@/components/common/Breadcrumb';
import BrandTile from '@/components/car/BrandTile';

const SEGMENT_ORDER: BrandSegment[] = ['Mass market', 'Premium', 'EV', 'EV premium', 'Utility', 'Luxury', 'Other'];

const BrandsPage: React.FC = () => {
  usePageMeta('Car brands in India', 'All car manufacturers in our India catalogue, from mass-market brands to luxury and EV makers.');
  const counts = brandRepository.getModelCounts();
  const groups = useMemo(() => {
    const by = new Map<BrandSegment, Brand[]>();
    for (const b of brandRepository.getAllBrands()) {
      if (!by.has(b.segment)) by.set(b.segment, []);
      by.get(b.segment)!.push(b);
    }
    return SEGMENT_ORDER.filter(s => by.has(s)).map(s => ({ segment: s, brands: by.get(s)!.sort((a, b) => a.name.localeCompare(b.name)) }));
  }, []);
  const total = groups.reduce((n, g) => n + g.brands.length, 0);

  return (
    <div className="py-6">
      <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Brands' }]} />
      <h1 className="mt-3 text-2xl font-bold sm:text-3xl">Car brands in India</h1>
      <p className="mt-1 text-sm text-text-secondary">{total} manufacturers. Model counts reflect our catalogue; each brand's current line-up is being verified.</p>

      {groups.map(g => (
        <section key={g.segment} aria-labelledby={`seg-${g.segment}`} className="mt-8">
          <h2 id={`seg-${g.segment}`} className="mb-3 text-sm font-semibold uppercase tracking-wide text-text-muted">{g.segment}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {g.brands.map(b => <BrandTile key={b.id} brand={b} modelCount={counts.get(b.id) ?? 0} />)}
          </div>
        </section>
      ))}
    </div>
  );
};

export default BrandsPage;
