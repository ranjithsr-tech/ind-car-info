import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import type { BodyType } from '@/types';
import { brandRepository } from '@/repositories/BrandRepository';
import { carRepository } from '@/repositories/CarRepository';
import { upcomingCarRepository } from '@/repositories/UpcomingCarRepository';
import { usePageMeta } from '@/hooks/usePageMeta';
import { BODY_TYPES, ROUTES } from '@/constants';
import { getMinPrice } from '@/utils/carHelpers';
import { formatPrice, pluralise } from '@/utils/format';
import Breadcrumb from '@/components/common/Breadcrumb';
import EmptyState from '@/components/common/EmptyState';
import CarCard from '@/components/car/CarCard';
import FuelBadge from '@/components/car/FuelBadge';
import { BrandMark } from '@/components/car/BrandTile';

const BrandDetailPage: React.FC = () => {
  const { brandSlug = '' } = useParams();
  const navigate = useNavigate();
  const brand = brandRepository.getBrandBySlug(brandSlug);
  const cars = useMemo(() => (brand ? carRepository.sortCars(carRepository.getCarsByBrand(brand.id), 'name-asc') : []), [brand]);
  const [body, setBody] = useState<BodyType | 'all'>('all');

  usePageMeta(
    brand ? `${brand.name} cars in India` : 'Brand not found',
    brand ? `${brand.name}: ${pluralise(cars.length, 'model')} in India. Compare body types, fuel options and variants.` : 'This brand is not in our catalogue.',
  );

  if (!brand) {
    return <div className="py-16"><EmptyState title="Brand not found" description="We don't have this manufacturer in our catalogue." action={{ label: 'See all brands', onClick: () => navigate(ROUTES.BRANDS) }} /></div>;
  }

  const bodyTypes = BODY_TYPES.filter(t => cars.some(c => c.bodyType === t));
  const fuels = [...new Set(cars.flatMap(c => c.fuelTypes))];
  const prices = cars.map(getMinPrice).filter((p): p is number => p !== null);
  const visible = body === 'all' ? cars : cars.filter(c => c.bodyType === body);
  const upcoming = upcomingCarRepository.getUpcomingCarsByBrand(brand.id);

  return (
    <div className="py-6">
      <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Brands', href: ROUTES.BRANDS }, { label: brand.name }]} />

      <header className="mt-4 flex flex-col gap-5 rounded-card border border-border bg-white p-6 shadow-card sm:flex-row sm:items-center">
        <BrandMark brand={brand} size="lg" />
        <div className="flex-1">
          <h1 className="text-2xl font-bold sm:text-3xl">{brand.name}</h1>
          <p className="mt-1 text-sm text-text-secondary">{brand.segment} · {pluralise(cars.length, 'model')} in catalogue</p>
          <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-sm">
            <div><dt className="text-xs text-text-muted">Starting price</dt><dd className="font-semibold">{prices.length ? `${formatPrice(Math.min(...prices))} onwards` : <span className="font-normal italic text-text-muted">Not verified yet</span>}</dd></div>
            <div><dt className="text-xs text-text-muted">Body types</dt><dd className="font-semibold">{bodyTypes.join(', ') || '—'}</dd></div>
            <div><dt className="text-xs text-text-muted">Fuel options</dt><dd className="mt-0.5 flex flex-wrap gap-1">{fuels.map(f => <FuelBadge key={f} fuelType={f} size="sm" />)}</dd></div>
          </dl>
        </div>
        {brand.officialWebsite && (
          <a href={brand.officialWebsite} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 self-start text-sm font-medium text-primary-600 hover:underline">
            Official website<ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        )}
      </header>

      {bodyTypes.length > 1 && (
        <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Filter models by body type">
          {(['all', ...bodyTypes] as const).map(t => {
            const n = t === 'all' ? cars.length : cars.filter(c => c.bodyType === t).length;
            return (
              <button key={t} type="button" role="tab" aria-selected={body === t} onClick={() => setBody(t)}
                className={`rounded-full border px-4 py-1.5 text-sm font-medium ${body === t ? 'border-primary-900 bg-primary-900 text-white' : 'border-border bg-white text-text-secondary hover:border-primary-900'}`}>
                {t === 'all' ? 'All models' : t} ({n})
              </button>
            );
          })}
        </div>
      )}

      {visible.length > 0 ? (
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map(car => <CarCard key={car.id} car={car} />)}
        </div>
      ) : (
        <div className="mt-8"><EmptyState title="No models listed" description={`We don't have any ${brand.name} models in the catalogue yet.`} /></div>
      )}

      {upcoming.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-bold">Upcoming from {brand.name}</h2>
          <ul className="space-y-2 text-sm">{upcoming.map(u => <li key={u.id}>{u.model} — {u.announcementType}, {u.expectedLaunch ?? 'date TBA'}</li>)}</ul>
        </section>
      )}
    </div>
  );
};

export default BrandDetailPage;
